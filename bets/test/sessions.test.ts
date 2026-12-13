// Every session's cost, bet or not, survives the session: spans written at each commit, and
// claude.ai's session records imported for sessions from before that. Each session counts once.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { BASE_ENV, FIX, PKG } from "./helpers.js";
import { newSpans } from "../src/effort/spans.js";
import { sessionCosts } from "../src/history/sessions.js";
import { buildHistory, resolveRef, type GitCommit } from "../src/history/history.js";
import type { ApiCall } from "../src/effort/claude-code.js";
import type { Receipt } from "../src/effort/receipts.js";
import type { Pricing } from "../src/model/types.js";

const CLI = join(PKG, "dist", "cli.js");
const HOOK = join(PKG, "hooks", "before-commit.mjs");
const PRICING: Pricing = { models: { "model-a": { input: 1, output: 10, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0 } } } as unknown as Pricing;
const at = (hm: string) => Date.parse(`2026-12-02T${hm}:00.000Z`);
const call = (session: string, hm: string, branch: string | null, extra: Partial<ApiCall> = {}): ApiCall => ({
  key: `${session}-${hm}-${branch}`, session, ts: at(hm), cwd: "/repo", branch, sidechain: false, model: "model-a", speed: null,
  input: 100_000, output: 10_000, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0, ...extra,
});
const receipt = (session: string, cloud: string | null, extra: Partial<Receipt> = {}): Receipt => ({
  version: 3, session, cloud_session: cloud, who: "Sam", where: "cloud", branch: null, updated_at: "2026-12-03T00:00:00.000Z",
  claims: [], effort: {}, spans: [], record: null, ...extra,
});

test("spans: one per branch between commits, each call once", () => {
  const spans = newSpans([call("s", "10:00", "a"), call("s", "10:05", "a"), call("s", "10:20", "a"), call("s", "10:21", "b")], [at("10:10")], PRICING);
  assert.deepEqual(spans.map((s) => [s.branch, s.calls, s.cost_usd, s.to.slice(11, 16)]), [["a", 2, 0.4, "10:05"], ["a", 1, 0.2, "10:20"], ["b", 1, 0.2, "10:21"]]);
  // A call at the commit's own time belongs before it.
  assert.equal(newSpans([call("s", "10:10", "a")], [at("10:10")], PRICING)[0]!.to.slice(11, 16), "10:10");
});

test("sessions: each counted once, from the source with the most cost; the cloud id joins them", () => {
  const span = { branch: "a", from: "2026-12-02T10:00:00.000Z", to: "2026-12-02T10:30:00.000Z", calls: 3, cost_usd: 0.6, unpriced_models: [] };
  const record = { read_at: "2026-12-05T00:00:00.000Z", title: "Feature A", branch: "a", from: "2026-12-02T09:00:00.000Z", to: "2026-12-02T12:00:00.000Z", model: "model-a", cost_usd: 0.9, input_tokens: 1, output_tokens: 1, cache_write_tokens: 0, cache_read_tokens: 0 };
  const files = [
    receipt("t1", "session_1", { spans: [span] }), // its hook's file
    receipt("session_1", "session_1", { record }), // its import, keyed by the cloud id
    receipt("t2", null, { spans: [{ ...span, cost_usd: 0.1, calls: 1 }] }),
  ];
  // t1's transcript is still here, with 2 calls ($0.40); t2's has 4 ($0.80); t3 has no file.
  const calls = [call("t1", "10:00", "a"), call("t1", "10:01", "a"), ...["10:00", "10:01", "10:02", "10:03"].map((t) => call("t2", t, "b")), call("t3", "11:00", null)];
  const got = sessionCosts(calls, files, PRICING, "/repo", { who: "Dana", where: "local" });
  const by = Object.fromEntries(got.map((s) => [s.key, s]));
  assert.deepEqual(Object.keys(by).sort(), ["session_1", "t2", "t3"]);
  assert.equal(by.session_1!.source, "session record");
  assert.equal(by.session_1!.cost_usd, 0.9);
  assert.equal(by.session_1!.title, "Feature A");
  assert.deepEqual(by.session_1!.also, [{ source: "transcript", cost_usd: 0.4 }, { source: "cost file", cost_usd: 0.6 }]);
  assert.equal(by.t2!.source, "transcript");
  assert.equal(by.t2!.cost_usd, 0.8);
  assert.equal(by.t2!.who, "Sam");
  assert.deepEqual([by.t3!.who, by.t3!.where, by.t3!.source], ["Dana", "local", "transcript"]);
  assert.equal(got.reduce((s, x) => s + x.calls.reduce((t, c) => t + (c.usd ?? 0.2), 0), 0).toFixed(2), "1.90", "counted once each");
});

test("history: an imported total on a fast-forwarded branch goes to the branch's last commit", () => {
  const commit = (sha: string, hm: string): GitCommit => ({ sha, parents: ["p"], date: `2026-12-02T${hm}:00.000Z`, subject: sha, body: "", insertions: 10, deletions: 0 });
  const lump = { ...call("s", "15:00", "b"), usd: 3, n: 1, lump: true };
  const h = buildHistory([commit("c1", "10:00"), commit("c2", "12:00")], [call("t", "09:00", "b"), lump], {
    ref: "main", since: null, pricing: PRICING, idleGapMinutes: 5, betBranches: new Map(), fastForwarded: new Map([["b", new Set(["c1", "c2"])]]),
  });
  assert.deepEqual(h.units.map((u) => [u.id, u.effort.cost_usd]), [["commit:c2", 3], ["commit:c1", 0.2]]);
});

test("a session on no bet records its cost at each commit; after it ends, history still counts it, and imports count once", () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "bets-sessions-")));
  const repo = join(base, "repo");
  mkdirSync(repo);
  const git = (args: string[], when?: string) => execFileSync("git", args, { cwd: repo, env: { ...BASE_ENV, ...(when ? { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when } : {}) }, stdio: ["ignore", "pipe", "pipe"] }).toString();
  git(["init", "-q", "-b", "main"]);
  git(["config", "user.name", "Dana"]);
  git(["config", "user.email", "dana@example.com"]);
  git(["remote", "add", "origin", "https://github.com/Acme/shop.git"]);
  const tx = join(base, "tx");
  mkdirSync(join(tx, "-proj"), { recursive: true });
  const path = join(tx, "-proj", "sess-x.jsonl");
  let n = 0;
  const work = (hm: string[], branch: string) => writeFileSync(path, hm.map((t) => JSON.stringify({
    type: "assistant", sessionId: "sess-x", isSidechain: false, cwd: repo, gitBranch: branch, timestamp: `2026-12-02T${t}:00.000Z`,
    message: { id: `x-${n++}`, model: "model-a", usage: { input_tokens: 100_000, output_tokens: 10_000 } },
  })).join("\n") + "\n", { flag: "a" });
  const env = { ...BASE_ENV, AIKYU_HOME: join(base, "home"), AIKYU_BETS_TODAY: "2026-12-03", AIKYU_BETS_NO_CACHE: "1", AIKYU_BETS_TRANSCRIPTS: tx, CLAUDE_CODE_SESSION_ID: "sess-x", CLAUDE_CODE_REMOTE_SESSION_ID: "cse_abc", CLAUDE_CODE_REMOTE: "true", AIKYU_BETS_WHO: "Dana" };
  const cli = (args: string[]) => {
    const r = spawnSync(process.execPath, [CLI, ...args], { cwd: repo, encoding: "utf8", env });
    assert.equal(r.status, 0, `aikyu-bets ${args.join(" ")}\n${r.stdout}${r.stderr}`);
    return r.stdout;
  };
  const hook = () => {
    const r = spawnSync(process.execPath, [HOOK], { cwd: repo, encoding: "utf8", env, input: JSON.stringify({ session_id: "sess-x", transcript_path: path, cwd: repo, hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "git commit -m work" } }) });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };

  cli(["init", "--owner", "dana"]);
  writeFileSync(join(repo, ".bets", "pricing.yaml"), readFileSync(join(FIX, "pricing.test.yaml")));
  git(["add", "-A"]);
  git(["commit", "-q", "-m", "set up bets"], "2026-12-02T09:00:00Z");
  git(["checkout", "-q", "-b", "claude/feature-x"]);

  // Five calls, then a commit: the hook records them, though the session is on no bet.
  work(["10:00", "10:01", "10:02", "10:03", "10:04"], "claude/feature-x");
  const said = JSON.parse(hook());
  assert.match(said.hookSpecificOutput.additionalContext, /staged \.bets\/effort\/sess-x\.json: this session's agent cost in this repo \(\$1\.00 so far; it isn't on a bet\)/);
  writeFileSync(join(repo, "x.txt"), "x\n");
  git(["add", "-A"]);
  git(["commit", "-q", "-m", "feature x"], "2026-12-02T10:10:00Z");
  // Two more calls after that commit become a second span, cut at it.
  work(["10:20", "10:21"], "claude/feature-x");
  hook();
  git(["commit", "-q", "-am", "feature x, more"], "2026-12-02T10:30:00Z");
  const file = JSON.parse(readFileSync(join(repo, ".bets", "effort", "sess-x.json"), "utf8"));
  assert.equal(file.cloud_session, "session_abc");
  assert.deepEqual(file.claims, []);
  assert.deepEqual(file.spans.map((s: { calls: number; cost_usd: number }) => [s.calls, s.cost_usd]), [[5, 1], [2, 0.4]]);
  git(["checkout", "-q", "main"]);
  git(["merge", "-q", "--no-ff", "-m", "Merge pull request #7 from acme/claude/feature-x", "claude/feature-x"], "2026-12-02T11:00:00Z");

  // The cloud container is gone, and its transcript with it. The cost file is what's left.
  rmSync(tx, { recursive: true });
  mkdirSync(tx);
  let s = JSON.parse(cli(["sessions", "--json"]));
  assert.deepEqual(s.map((x: { key: string; source: string; cost_usd: number }) => [x.key, x.source, x.cost_usd]), [["session_abc", "cost file", 1.4]]);
  let h = JSON.parse(cli(["history", "--json"]));
  const unit = (id: string) => h.units.find((u: { id: string }) => u.id === id);
  assert.equal(unit("branch:claude/feature-x").effort.cost_usd, 1.4);
  assert.equal(unit("branch:claude/feature-x").shipped_at, "2026-12-02");

  // Import claude.ai's records: this session's total (bigger: it includes calls after the last
  // commit), an older session with no cost file that also worked in another repo, and one for
  // another repo only.
  const item = (id: string, title: string, repos: string[], branch: string, cost: number, from: string, to: string) => ({
    cloud_session: id, transcript_session: null, title, created_at: from, updated_at: to, environment_kind: "anthropic_cloud", repos, branch, model: "model-a",
    usage: { cost_usd: cost, input_tokens: 1, output_tokens: 1, cache_write_tokens: 0, cache_read_tokens: 0 },
  });
  const items = join(base, "sessions.json");
  writeFileSync(items, JSON.stringify([
    item("session_abc", "Feature X", ["acme/shop"], "claude/feature-x", 1.5, "2026-12-02T09:55:00Z", "2026-12-02T10:40:00Z"),
    item("session_old", "Old thread", ["Acme/Shop", "acme/other"], "claude/old", 2, "2026-11-20T10:00:00Z", "2026-11-21T10:00:00Z"),
    item("session_zzz", "Elsewhere", ["acme/other"], "main", 9, "2026-11-20T10:00:00Z", "2026-11-21T10:00:00Z"),
  ]));
  const out = cli(["import-sessions", "--file", items]);
  assert.match(out, /2 session\(s\) for acme\/shop: \$3\.50/);
  assert.match(out, /Skipped 1 session\(s\) for other repos: Elsewhere \(acme\/other\)/);
  assert.match(out, /\$2\.00\*/, "a session shared with another repo is marked");
  assert.match(out, /\* 1 session\(s\) also worked in other repos: \$2\.00 of the total is their whole cost/);
  assert.deepEqual(JSON.parse(readFileSync(join(repo, ".bets", "effort", "session_old.json"), "utf8")).record.repos, ["Acme/Shop", "acme/other"]);
  assert.deepEqual(readdirSync(join(repo, ".bets", "effort")).sort(), ["sess-x.json", "session_old.json"], "the record joins the session's own file");
  s = JSON.parse(cli(["sessions", "--json"]));
  assert.deepEqual(s.map((x: { key: string; source: string; cost_usd: number; title: string }) => [x.key, x.source, x.cost_usd, x.title]), [
    ["session_abc", "session record", 1.5, "Feature X"],
    ["session_old", "session record", 2, "Old thread"],
  ]);
  assert.deepEqual(s.map((x: { repos: string[] }) => x.repos), [["acme/shop"], ["Acme/Shop", "acme/other"]]);
  const listed = cli(["sessions"]);
  assert.match(listed, /2 session\(s\): \$3\.50\. From transcripts: 0; from cost files: 0; from claude\.ai session records: 2\./);
  assert.match(listed, /\* 1 session\(s\) also worked in other repos: \$2\.00/);
  h = JSON.parse(cli(["history", "--json"]));
  assert.equal(unit("branch:claude/feature-x").effort.cost_usd, 1.5, "counted once, not 1.40 + 1.50");
  assert.equal(unit("branch:claude/old").effort.cost_usd, 2);
  assert.equal(unit("branch:claude/old").shipped_at, null);
  assert.ok(h.caveats.some((c: string) => /\(1 of them also worked in other repos\)/.test(c)), JSON.stringify(h.caveats));
  // Importing again changes nothing; a smaller record never replaces a bigger one.
  assert.match(cli(["import-sessions", "--file", items]), / 0 cost file\(s\) written/);

  const Ajv2020 = createRequire(import.meta.url)("ajv/dist/2020").default;
  const check = new Ajv2020({ strict: false }).compile(JSON.parse(readFileSync(join(PKG, "schema", "effort.schema.json"), "utf8")));
  for (const f of readdirSync(join(repo, ".bets", "effort"))) assert.equal(check(JSON.parse(readFileSync(join(repo, ".bets", "effort", f), "utf8"))), true, `${f}: ${JSON.stringify(check.errors)}`);
  assert.match(cli(["doctor"]), /2 session cost file\(s\) valid/);
});

test("history reads origin's copy of the default branch when the local one is behind", () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "bets-ref-")));
  const sh = (cwd: string, args: string[]) => execFileSync("git", args, { cwd, env: BASE_ENV, stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
  sh(base, ["init", "-q", "--bare", "-b", "main", "origin.git"]);
  sh(base, ["clone", "-q", "origin.git", "a"]);
  const a = join(base, "a");
  sh(a, ["config", "user.name", "Dana"]);
  sh(a, ["config", "user.email", "dana@example.com"]);
  sh(a, ["commit", "-q", "--allow-empty", "-m", "one"]);
  sh(a, ["push", "-q", "origin", "HEAD:main"]);
  assert.equal(resolveRef(a, "main"), "origin/main", "equal counts as behind-or-equal: origin's copy");
  // Work pushed from a branch straight to origin's main, as cloud sessions do: local main is behind.
  sh(a, ["checkout", "-q", "-b", "claude/x"]);
  sh(a, ["commit", "-q", "--allow-empty", "-m", "two"]);
  sh(a, ["push", "-q", "origin", "HEAD:main"]);
  assert.equal(resolveRef(a, "main"), "origin/main");
  // Local main ahead of origin (not pushed yet): read the local one.
  sh(a, ["checkout", "-q", "main"]);
  sh(a, ["merge", "-q", "--ff-only", "claude/x"]);
  sh(a, ["commit", "-q", "--allow-empty", "-m", "three"]);
  assert.equal(resolveRef(a, "main"), "main");
  assert.equal(resolveRef(a, "trunk"), "trunk", "no such branch anywhere: left as named");
});
