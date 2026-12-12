// Several sessions, machines and people on one bet, consolidated through git.
// A laptop session and two cloud sessions each work in their own clone and see only their own
// transcripts. Their cost files merge through git without conflicts, and the report adds up all
// three, each session once, by person and by environment.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import YAML from "yaml";
import { createRequire } from "node:module";
import { BASE_ENV, FIX, PKG } from "./helpers.js";
import { applyReceipts, asReceipt, currentBet, effortBy, receiptProblems, segments, withoutReceipted, type Receipt } from "../src/effort/receipts.js";
import type { SessionEffort } from "../src/model/types.js";

const CLI = join(PKG, "dist", "cli.js");
const HOOK = join(PKG, "hooks", "before-commit.mjs");

const eff = (calls: number, cost: number): SessionEffort => ({
  calls, input_tokens: 0, output_tokens: 0, cache_write_tokens: 0, cache_read_tokens: 0, cost_usd: cost, active_minutes: 1,
  first: "2026-12-02T10:00:00.000Z", last: "2026-12-02T11:00:00.000Z", models: ["model-a"], unpriced_models: [],
});
const receipt = (session: string, bet: string, e: SessionEffort | null, who: string | null = "Sam", where = "cloud"): Receipt =>
  ({ version: 3, session, cloud_session: null, who, where, branch: null, updated_at: "2026-12-03T00:00:00.000Z", claims: [{ bet, from: "2026-12-01T00:00:00.000Z" }], effort: { [bet]: e }, spans: [], record: null });

test("cost files: the bigger copy wins, another bet's claim removes the session, YAML keeps only what they lack", () => {
  const rs = new Map([["s1", receipt("s1", "x", eff(5, 1))], ["s2", receipt("s2", "y", eff(2, 0.5))], ["s4", receipt("s4", "x", null)]]);
  const stored = { s1: eff(3, 0.6), s2: eff(2, 0.5), s3: eff(1, 0.2), s4: eff(1, 0.2) };
  const got = applyReceipts("x", stored, rs);
  assert.deepEqual(Object.keys(got).sort(), ["s1", "s3", "s4"], "s2 counts toward y, not x");
  assert.equal(got.s1!.calls, 5);
  assert.equal(got.s1!.who, "Sam");
  assert.equal(got.s3!.who, undefined, "no cost file: who is not recorded");
  assert.equal(got.s4!.calls, 1, "a claim with no calls yet keeps the stored copy");
  // A local copy longer than its cost file stays in the YAML; the rest come from cost files.
  assert.deepEqual(Object.keys(withoutReceipted("x", { ...got, s1: eff(7, 1.4) }, rs)).sort(), ["s1", "s3", "s4"]);
  assert.deepEqual(Object.keys(withoutReceipted("x", got, rs)).sort(), ["s3", "s4"]);
  const by = effortBy(Object.entries({ a: { ...eff(1, 1), who: "Sam" }, b: { ...eff(1, 2), who: null }, c: eff(1, 0.5) }), "who");
  assert.deepEqual(by.map((g) => [g.name, g.cost_usd]), [["unknown", 2], ["Sam", 1], [null, 0.5]]);
  assert.deepEqual(receiptProblems({ ...receipt("s", "x", eff(1, 1)), version: 4 }), ["version must be 1, 2 or 3"]);
  assert.deepEqual(receiptProblems(receipt("s", "x", null, null)), []);
  assert.deepEqual(receiptProblems({ ...receipt("s", "x", null), claims: [{ bet: "x", from: "2026-12-02T00:00:00Z" }, { bet: "y", from: "2026-12-01T00:00:00Z" }] }), ["claims[1] is earlier than the claim before it"]);
});

test("cost files: a version 1 file reads as one claim; a session moves between bets by claim", () => {
  const v1 = { version: 1, session: "s", bet: "x", who: "Sam", where: "local", branch: null, updated_at: "2026-12-03T00:00:00.000Z", effort: eff(2, 0.4) };
  assert.deepEqual(receiptProblems(v1), []);
  const r1 = asReceipt(v1);
  assert.equal(r1.version, 3);
  assert.equal(currentBet(r1), "x");
  assert.deepEqual(segments(r1, "x"), [[0, Infinity]]);
  assert.equal(applyReceipts("x", {}, new Map([["s", r1]])).s!.calls, 2);
  // Claimed for x, then y, then x again: each bet gets only its own stretches, and both keep their share.
  const t = (h: number) => `2026-12-02T${String(h).padStart(2, "0")}:00:00.000Z`;
  const r: Receipt = { ...receipt("s", "x", eff(3, 0.6)), claims: [{ bet: "x", from: t(1) }, { bet: "y", from: t(5) }, { bet: "x", from: t(9) }], effort: { x: eff(3, 0.6), y: eff(2, 0.4) } };
  assert.equal(currentBet(r), "x");
  assert.deepEqual(segments(r, "x"), [[Date.parse(t(1)), Date.parse(t(5))], [Date.parse(t(9)), Infinity]]);
  assert.deepEqual(segments(r, "y"), [[Date.parse(t(5)), Date.parse(t(9))]]);
  const rs = new Map([["s", r]]);
  assert.equal(applyReceipts("x", {}, rs).s!.cost_usd, 0.6);
  assert.equal(applyReceipts("y", {}, rs).s!.cost_usd, 0.4);
  assert.deepEqual(applyReceipts("z", { s: eff(9, 9) }, rs), {}, "a bet the session never claimed gets none of it");
  // Across bets, one session's shares add up and it still counts as one session.
  const by = effortBy([["x/s", { ...eff(3, 0.6), who: "Sam" }], ["y/s", { ...eff(2, 0.4), who: "Sam" }]], "who");
  assert.deepEqual(by, [{ name: "Sam", sessions: 1, cost_usd: 1, active_minutes: 2 }]);
});

/** A transcript with n calls of 100k input + 10k output tokens: $0.20 each at the test prices. */
function transcript(dir: string, session: string, n: number, branch: string, opts: { sub?: number } = {}): string {
  const proj = join(dir, "-proj");
  mkdirSync(proj, { recursive: true });
  const line = (i: number, side = false) => JSON.stringify({
    type: "assistant", sessionId: session, isSidechain: side, cwd: "/elsewhere", gitBranch: branch,
    timestamp: `2026-12-02T10:${String(i).padStart(2, "0")}:00.000Z`,
    message: { id: `${session}-${side ? "sub-" : ""}${i}`, model: "model-a", usage: { input_tokens: 100_000, output_tokens: 10_000 } },
  });
  const path = join(proj, `${session}.jsonl`);
  writeFileSync(path, Array.from({ length: n }, (_, i) => line(i)).join("\n") + "\n");
  if (opts.sub) {
    mkdirSync(join(proj, session, "subagents"), { recursive: true });
    writeFileSync(join(proj, session, "subagents", "agent-1.jsonl"), Array.from({ length: opts.sub }, (_, i) => line(i + 30, true)).join("\n") + "\n");
  }
  return path;
}

test("three sessions, two people, laptop and cloud: one bet, one total, no merge conflicts", () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "bets-multi-")));
  const home = join(base, "home");
  const origin = join(base, "origin.git");
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", origin]);
  const sh = (cwd: string, args: string[]) => execFileSync("git", args, { cwd, env: BASE_ENV, stdio: ["ignore", "pipe", "pipe"] }).toString();
  const clone = (name: string, user: string) => {
    const dir = join(base, name);
    execFileSync("git", ["clone", "-q", origin, dir], { env: BASE_ENV, stdio: "ignore" });
    sh(dir, ["config", "user.name", user]);
    sh(dir, ["config", "user.email", `${name}@example.com`]);
    return dir;
  };
  const tx = (name: string) => join(base, `tx-${name}`);
  const cli = (cwd: string, args: string[], env: Record<string, string>) => {
    const r = spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: "utf8", env: { ...BASE_ENV, AIKYU_HOME: home, AIKYU_BETS_TODAY: "2026-12-03", AIKYU_BETS_NO_CACHE: "1", ...env } });
    assert.equal(r.status, 0, `aikyu-bets ${args.join(" ")}\n${r.stdout}${r.stderr}`);
    return r.stdout;
  };
  const sync = (dir: string, msg: string) => {
    sh(dir, ["commit", "-q", "-m", msg]);
    if (sh(dir, ["ls-remote", "--heads", "origin", "main"]).trim()) sh(dir, ["pull", "-q", "--no-rebase", "--no-edit", "origin", "main"]); // fails on a conflict
    sh(dir, ["push", "-q", "origin", "HEAD:main"]);
  };

  // Laptop: Dana sets up and opens the bet inside session A, which counts toward it from then on.
  const mac = clone("mac", "Dana");
  sh(mac, ["checkout", "-q", "-b", "main"]);
  transcript(tx("mac"), "sess-a", 3, "feat/search");
  const macEnv = { AIKYU_BETS_TRANSCRIPTS: tx("mac"), CLAUDE_CODE_SESSION_ID: "sess-a" };
  cli(mac, ["init", "--owner", "dana"], macEnv);
  writeFileSync(join(mac, ".bets", "pricing.yaml"), readFileSync(join(FIX, "pricing.test.yaml")));
  // Transcript times are 2026-12-02; the bet's effort window starts the day before.
  const opened = cli(mac, ["open", "--id", "search", "--title", "Search", "--hypothesis", "Search finds more.", "--why", "People ask for it.", "--evidence", "observed",
    "--metric", "found_rate", "--threshold", "0.5", "--kill-at", "0.3", "--guardrail", "errors", "--limit", "0.1", "--review", "2027-01-15", "--p", "0.6",
    "--branch", "feat/search", "--effort-from", "2026-12-01", "--policy-ok", "consent,regulated-claims"], macEnv);
  assert.match(opened, /This session counts toward it/);
  sh(mac, ["add", "-A"]);
  sync(mac, "open search bet");

  // Two cloud sessions start from the same commit, on branches named for the session, not the bet.
  const c1 = clone("cloud1", "Claude");
  const c2 = clone("cloud2", "Claude");
  const t1 = transcript(tx("c1"), "sess-b", 2, "claude/fix-ranking-x1");
  const t2 = transcript(tx("c2"), "sess-c", 5, "claude/search-ui-y2", { sub: 1 });
  // Cloud 1: Sam's session says which bet it is for.
  const c1Env = { AIKYU_BETS_TRANSCRIPTS: tx("c1"), CLAUDE_CODE_REMOTE: "true", AIKYU_BETS_WHO: "Sam" };
  assert.match(cli(c1, ["claim", "search", "--session", "sess-b"], c1Env), /now counts toward search: \$0\.40/);
  // Cloud 2: nobody claimed it, its branch isn't linked, and its calls ran outside this clone, so a commit records nothing...
  const commitHook = (cwd: string, session: string, path: string, env: Record<string, string>) => {
    const r = spawnSync(process.execPath, [HOOK], {
      cwd, encoding: "utf8", env: { ...BASE_ENV, AIKYU_HOME: home, AIKYU_BETS_TODAY: "2026-12-03", AIKYU_BETS_NO_CACHE: "1", ...env },
      input: JSON.stringify({ session_id: session, transcript_path: path, cwd, hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "git add -A && git commit -m 'work'" } }),
    });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  const c2Env = { AIKYU_BETS_TRANSCRIPTS: tx("c2"), CLAUDE_CODE_REMOTE: "true" };
  assert.equal(commitHook(c2, "sess-c", t2, c2Env), "");
  // ...until it is claimed. From then on, each commit refreshes and stages its cost file.
  cli(c2, ["claim", "search", "--session", "sess-c"], c2Env);
  writeFileSync(join(c2, "ui.txt"), "search box\n");
  const said = JSON.parse(commitHook(c2, "sess-c", t2, c2Env));
  assert.match(said.hookSpecificOutput.additionalContext, /staged \.bets\/effort\/sess-c\.json.*bet search \(\$1\.20 so far\)/);
  assert.match(sh(c2, ["diff", "--cached", "--name-only"]), /\.bets\/effort\/sess-c\.json/);
  assert.equal(commitHook(c2, "sess-c", t2, { ...c2Env }).length > 0, true);
  assert.equal(spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ session_id: "sess-c", cwd: c2, tool_input: { command: "git status" } }), encoding: "utf8" }).stdout, "", "only on commit");
  sh(c2, ["add", "-A"]);
  // Cloud 1 commits through the hook too, after cloud 2 has pushed: git merges the two cost files.
  sync(c2, "search ui");
  writeFileSync(join(c1, "rank.txt"), "rank\n");
  commitHook(c1, "sess-b", t1, c1Env);
  sh(c1, ["add", "-A"]); // the work, plus claim's line in events.jsonl
  sync(c1, "ranking fix");
  assert.deepEqual(readdirSync(join(c1, ".bets", "effort")).sort(), ["sess-a.json", "sess-b.json", "sess-c.json"]);
  // Every cost file the CLI writes matches the published schema.
  const Ajv2020 = createRequire(import.meta.url)("ajv/dist/2020").default;
  const check = new Ajv2020({ strict: false }).compile(JSON.parse(readFileSync(join(PKG, "schema", "effort.schema.json"), "utf8")));
  for (const f of readdirSync(join(c1, ".bets", "effort"))) assert.equal(check(JSON.parse(readFileSync(join(c1, ".bets", "effort", f), "utf8"))), true, `${f}: ${JSON.stringify(check.errors)}`);
  const events = readFileSync(join(c1, ".bets", "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l).type);
  assert.deepEqual(events.filter((t) => t === "claim").length, 2, "both claims kept: events.jsonl merges as a union");

  // Back on the laptop: one total from all three sessions, each counted once.
  sh(mac, ["pull", "-q", "--no-rebase", "--no-edit", "origin", "main"]);
  const show = cli(mac, ["show", "search"], macEnv); // refreshes session A from the laptop's transcript too
  assert.match(show, /Agent effort: \$2\.20 · .* · 3 session\(s\)/);
  assert.match(show, /By person: unknown \$1\.20 \(1 session\) · Dana \$0\.60 \(1 session\) · Sam \$0\.40 \(1 session\)/);
  assert.match(show, /By environment: cloud \$1\.60 \(2 sessions\) · local \$0\.60 \(1 session\)/);
  const r = JSON.parse(cli(mac, ["report", "--format", "json"], macEnv));
  assert.equal(r.total_agent_cost_usd, 2.2);
  assert.deepEqual(r.effort_by.who.map((g: { name: string; cost_usd: number }) => [g.name, g.cost_usd]), [["unknown", 1.2], ["Dana", 0.6], ["Sam", 0.4]]);
  assert.match(cli(mac, ["report"], macEnv), /\| Sam \| \$0\.40 \| 1 \|/);
  // The bet's YAML holds no session that a cost file already holds, so people don't edit the same lines.
  const yaml = YAML.parse(readFileSync(join(mac, ".bets", "bets", "search.yaml"), "utf8"));
  assert.deepEqual(yaml.effort.sessions, {});
  assert.equal(cli(mac, ["status", "--json"], macEnv).includes('"uncommitted_cost_files": []'), true);
});

test("one session, several bets over time: each claim counts from then on, earlier work stays", () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "bets-switch-")));
  const repo = join(base, "repo");
  mkdirSync(repo);
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: repo, env: BASE_ENV });
  const tx = join(base, "tx");
  mkdirSync(join(tx, "-proj"), { recursive: true });
  const path = join(tx, "-proj", "sess-m.jsonl");
  let n = 0;
  /** Calls at hh:mm on a day, $0.20 each at the test prices, on a branch linked to neither bet. */
  const work = (day: string, hour: number, calls: number) => {
    const lines = Array.from({ length: calls }, (_, i) => JSON.stringify({
      type: "assistant", sessionId: "sess-m", isSidechain: false, cwd: repo, gitBranch: "claude/long-session",
      timestamp: `${day}T${String(hour).padStart(2, "0")}:${String(i).padStart(2, "0")}:00.000Z`,
      message: { id: `m-${n++}`, model: "model-a", usage: { input_tokens: 100_000, output_tokens: 10_000 } },
    }));
    writeFileSync(path, lines.join("\n") + "\n", { flag: "a" });
  };
  const cli = (today: string, args: string[]) => {
    const r = spawnSync(process.execPath, [CLI, ...args], { cwd: repo, encoding: "utf8", env: { ...BASE_ENV, AIKYU_HOME: join(base, "home"), AIKYU_BETS_TODAY: today, AIKYU_BETS_NO_CACHE: "1", AIKYU_BETS_TRANSCRIPTS: tx, CLAUDE_CODE_SESSION_ID: "sess-m", AIKYU_BETS_WHO: "Dana" } });
    assert.equal(r.status, 0, `aikyu-bets ${args.join(" ")}\n${r.stdout}${r.stderr}`);
    return r.stdout;
  };
  const open = (today: string, id: string) => cli(today, ["open", "--id", id, "--title", id, "--hypothesis", "It helps.", "--why", "Asked for.", "--evidence", "observed",
    "--metric", "m", "--threshold", "0.5", "--kill-at", "0.3", "--guardrail", "errors", "--limit", "0.1", "--review", "2027-01-15", "--p", "0.6",
    "--effort-from", "2026-12-01", "--policy-ok", "consent,regulated-claims"]);
  const cost = (today: string, id: string) => JSON.parse(cli(today, ["show", id, "--json"])).effort_totals.cost_usd;

  cli("2026-12-02", ["init", "--owner", "dana"]);
  writeFileSync(join(repo, ".bets", "pricing.yaml"), readFileSync(join(FIX, "pricing.test.yaml")));
  work("2026-12-02", 9, 1);
  assert.match(open("2026-12-02", "search"), /This session counts toward it\./);
  work("2026-12-02", 13, 2);
  // Next day, the same session moves on to a second feature. Bet b's window starts on the 1st too,
  // but the session's earlier calls were claimed for search, so they stay there.
  assert.match(open("2026-12-03", "export"), /from now on; its earlier work stays with search/);
  work("2026-12-03", 13, 4);
  assert.equal(cost("2026-12-03", "search"), 0.6);
  assert.equal(cost("2026-12-03", "export"), 0.8);
  // And back again: claim counts from now on, without taking export's share.
  assert.match(cli("2026-12-04", ["claim", "search"]), /now counts toward search from now on\. Its earlier work stays with export \(\$0\.80\)/);
  work("2026-12-04", 13, 1);
  assert.equal(cost("2026-12-04", "search"), 0.8);
  assert.equal(cost("2026-12-04", "export"), 0.8);
  const f = JSON.parse(readFileSync(join(repo, ".bets", "effort", "sess-m.json"), "utf8"));
  assert.deepEqual(f.claims.map((c: { bet: string }) => c.bet), ["search", "export", "search"]);
  // The commit hook refreshes the file for the bet the session is on now; both shares stay.
  const status = JSON.parse(cli("2026-12-04", ["status", "--json"]));
  assert.equal(status.session_bet, "search");
  const capture = JSON.parse(cli("2026-12-04", ["capture", "--json"]));
  assert.equal(capture.bet, "search");
  assert.deepEqual(Object.fromEntries(Object.entries(capture.receipt.effort).map(([k, v]) => [k, (v as SessionEffort).cost_usd])), { search: 0.8, export: 0.8 });
  // The report adds both shares once: $1.60, one session, one person.
  const r = JSON.parse(cli("2026-12-04", ["report", "--format", "json"]));
  assert.equal(r.total_agent_cost_usd, 1.6);
  assert.deepEqual(r.effort_by.who, [{ name: "Dana", sessions: 1, cost_usd: 1.6, active_minutes: r.effort_by.who[0].active_minutes }]);
  const Ajv2020 = createRequire(import.meta.url)("ajv/dist/2020").default;
  const check = new Ajv2020({ strict: false }).compile(JSON.parse(readFileSync(join(PKG, "schema", "effort.schema.json"), "utf8")));
  assert.equal(check(f), true, JSON.stringify(check.errors));
});

test("session start puts the bundled CLI on PATH where it isn't installed, and it runs", () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "bets-envfile-")));
  const envFile = join(dir, "env.sh");
  writeFileSync(envFile, "");
  const start = (path: string) => spawnSync(process.execPath, [join(PKG, "hooks", "session-start.mjs")], {
    cwd: dir, encoding: "utf8", input: JSON.stringify({ session_id: "s", cwd: dir, source: "startup" }),
    env: { ...BASE_ENV, PATH: path, CLAUDE_ENV_FILE: envFile },
  });
  const r = start(dir);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "", "silent outside a repo with .bets/");
  assert.equal(readFileSync(envFile, "utf8"), `export PATH="$PATH:${join(PKG, "cli")}"\n`);
  // Already on PATH: leaves the environment alone.
  writeFileSync(envFile, "");
  start(`${join(PKG, "cli")}`);
  assert.equal(readFileSync(envFile, "utf8"), "");
  const v = spawnSync(join(PKG, "cli", "aikyu-bets"), ["--version"], { encoding: "utf8" });
  assert.equal(v.stdout.trim(), JSON.parse(readFileSync(join(PKG, "package.json"), "utf8")).version);
});
