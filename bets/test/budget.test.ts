// Agent budgets: the owner states what a feature is worth in agent spend before building,
// anchored on what past work cost; spend is tracked against it; the report shows how far off
// budgets ran.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { BASE_ENV, FIX, PKG, makeBet } from "./helpers.js";
import { budgetLine, budgetRecord, rateOf, spread } from "../src/effort/budget.js";
import type { ApiCall } from "../src/effort/claude-code.js";
import type { Pricing } from "../src/model/types.js";
import { validateBet } from "../src/model/validate.js";

test("spread: median, middle half and range of positive costs", () => {
  assert.equal(spread([]), null);
  assert.equal(spread([0, 0]), null, "work with no measured cost isn't an anchor");
  assert.deepEqual(spread([4, 1, 3, 2, 0]), { n: 4, median_usd: 2.5, p25_usd: 1.75, p75_usd: 3.25, low_usd: 1, high_usd: 4 });
  assert.equal(spread([7.123])!.median_usd, 7.12);
});

test("rate: cost per active day and per active hour", () => {
  const pricing = { as_of: "2026-11-01", currency: "USD", models: { m: { input: 1, output: 10, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0 } } } as unknown as Pricing;
  const call = (iso: string, model = "m"): ApiCall => ({ key: iso + model, session: "s", ts: Date.parse(iso), cwd: "/r", branch: null, sidechain: false, model, speed: null,
    input: 1_000_000, output: 0, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0 });
  assert.equal(rateOf([], pricing, 5), null);
  // $1 per call; day one has three calls a minute apart (2 active minutes), day two one priced call and, 30 seconds later, one unpriced (2.5 active minutes in all).
  const r = rateOf([call("2026-12-01T10:00:00Z"), call("2026-12-01T10:01:00Z"), call("2026-12-01T10:02:00Z"), call("2026-12-02T09:00:00Z"), call("2026-12-02T09:00:30Z", "other")], pricing, 5)!;
  assert.deepEqual(r, { active_days: 2, cost_usd: 4, usd_per_active_day: 2, usd_per_active_hour: 96, unpriced_models: ["other"] });
});

test("budget line: over budget, then the 2× tripwire", () => {
  assert.equal(budgetLine(28.1, 40), "Agent budget: $40.00 · spent $28.10 (70%)");
  assert.match(budgetLine(50, 40), /\(125%\)\. Over budget\.$/);
  assert.match(budgetLine(80, 40), /\(200%\)\. Past 2× its budget: stop and decide/);
});

test("budget record: how far off decided bets' budgets ran", () => {
  assert.deepEqual(budgetRecord([]), { bets: 0, within: 0, median_ratio: null, worst: null });
  const r = budgetRecord([{ id: "a", spent_usd: 10, budget_usd: 20 }, { id: "b", spent_usd: 30, budget_usd: 20 }, { id: "c", spent_usd: 60, budget_usd: 20 }]);
  assert.deepEqual(r, { bets: 3, within: 1, median_ratio: 1.5, worst: { id: "c", ratio: 3 } });
});

test("a budget must be above 0, and a retro bet has none", () => {
  assert.throws(() => validateBet(JSON.parse(JSON.stringify(makeBet({ agent_budget_usd: 0 })))), /agent_budget_usd must be a number above 0/);
  assert.throws(() => validateBet(JSON.parse(JSON.stringify(makeBet({ agent_budget_usd: 10, origin: "retro", prediction: null, retro: { units: ["branch:x"], shipped_at: "2026-06-01", lines_changed: null, ai_marked: false, estimate: null } })))), /retro bet has no agent budget/);
  assert.equal(validateBet(JSON.parse(JSON.stringify(makeBet({ agent_budget_usd: 12.5 })))).agent_budget_usd, 12.5);
});

test("through the CLI: anchor, budget at open, tracked, in the memo and the report", () => {
  const repo = realpathSync(mkdtempSync(join(tmpdir(), "bets-budget-")));
  const tx = join(repo, "..", `${repo.split("/").pop()}-tx`, "-proj");
  mkdirSync(tx, { recursive: true });
  const home = mkdtempSync(join(tmpdir(), "bets-budget-home-"));
  // Session s1 on feat/search: 6 calls at $0.20 = $1.20 at the test prices.
  writeFileSync(join(tx, "s1.jsonl"), Array.from({ length: 6 }, (_, i) => JSON.stringify({
    type: "assistant", sessionId: "s1", cwd: repo, gitBranch: "feat/search", timestamp: `2026-12-02T10:0${i}:00.000Z`,
    message: { id: `m${i}`, model: "model-a", usage: { input_tokens: 100_000, output_tokens: 10_000 } },
  })).join("\n") + "\n");
  const go = (args: string[], today: string, expect = 0) => {
    const r = spawnSync(process.execPath, [join(PKG, "dist", "cli.js"), ...args], { cwd: repo, encoding: "utf8", env: { ...BASE_ENV, AIKYU_HOME: home, AIKYU_BETS_TODAY: today, AIKYU_BETS_TRANSCRIPTS: join(tx, ".."), AIKYU_BETS_NO_CACHE: "1" } });
    assert.equal(r.status, expect, `aikyu-bets ${args.join(" ")}\n${r.stdout}${r.stderr}`);
    return r.stdout + r.stderr;
  };
  execFileSync("git", ["init", "-q", "-b", "feat/search"], { cwd: repo });
  go(["init", "--owner", "dana"], "2026-12-01");
  writeFileSync(join(repo, ".bets", "pricing.yaml"), readFileSync(join(FIX, "pricing.test.yaml")));
  const first = go(["anchor", "search box", "--work-days", "3"], "2026-12-01");
  assert.match(first, /Nothing like it to compare with yet/);
  // s1: $1.20 on one day, over 5 active minutes.
  assert.match(first, /Your rate, last 30 days in this repo: \$1\.20 per active day \(1 day\), \$14\.40 per active hour\./);
  assert.match(first, /3 active days of agent work at your rate is about \$3\.60\./);
  assert.match(go(["anchor", "x", "--work-days", "0"], "2026-12-01", 1), /--work-days must be above 0/);

  const open = (id: string, extra: string[], expect = 0) => go(["open", "--id", id, "--title", `Search ${id}`, "--hypothesis", "A search box finds more.", "--why", "People ask for search.",
    "--evidence", "observed", "--metric", "found_rate", "--threshold", "0.5", "--kill-at", "0.3", "--guardrail", "errors", "--limit", "0.1",
    "--review", "2026-12-20", "--p", "0.6", "--effort-from", "2026-12-01", "--policy-ok", "consent,regulated-claims", ...extra], "2026-12-01", expect);
  assert.match(open("search", ["--agent-budget", "0"], 1), /--agent-budget must be above 0/);
  assert.match(open("search", ["--agent-budget", "0.5"]), /Agent budget: \$0\.50\..*past 2× it, they say stop/);

  assert.match(go(["show", "search"], "2026-12-03"), /Agent budget: \$0\.50 · spent \$1\.20 \(240%\)\. Past 2× its budget: stop and decide/);
  assert.equal(JSON.parse(go(["status", "--json"], "2026-12-03")).bets[0].budget_used, 2.4);

  go(["live", "search", "--date", "2026-12-04"], "2026-12-04");
  go(["record", "search", "--metric", "found_rate", "--value", "0.2", "--n", "400", "--method", "before_after"], "2026-12-20");
  go(["record", "search", "--metric", "errors", "--value", "0.01", "--n", "400", "--method", "before_after"], "2026-12-20");
  const facts = JSON.parse(go(["review", "search", "--json", "--no-memo"], "2026-12-20"));
  assert.deepEqual(facts.agent_budget, { usd: 0.5, used: 2.4 });
  assert.match(go(["review", "search"], "2026-12-20"), /Agent budget: \$0\.50, of which it spent 240%/);
  go(["decide", "search", "kill", "--why", "Nobody used it.", "--reasoning", "wrong"], "2026-12-21");

  const r = JSON.parse(go(["report", "--format", "json"], "2026-12-21"));
  assert.deepEqual(r.agent_budgets, { bets: 1, within: 0, median_ratio: 2.4, worst: { id: "search", ratio: 2.4 } });
  assert.match(go(["report"], "2026-12-21"), /Decided bets that stayed within their agent budget \| 0 of 1/);
  go(["report", "--out", "r.html"], "2026-12-21");
  assert.match(readFileSync(join(repo, "r.html"), "utf8"), /Against the agent budget/);

  // The next idea gets anchors from what this one cost.
  const a = go(["anchor", "a search box that finds orders when you ask"], "2026-12-21");
  assert.match(a, /Decided bets: 1, \$1\.20/);
  assert.match(a, /Like this idea: search, \$1\.20 against a \$0\.50 budget, kill/);
  assert.equal(JSON.parse(go(["anchor", "search", "--json"], "2026-12-21")).decided_bets.median_usd, 1.2);
  assert.match(open("orders", []), /No agent budget\. Next time, `aikyu-bets anchor/);
});

test("a branch fast-forwarded into main: its cost is split across its own commits, and anchor sees each", () => {
  const repo = realpathSync(mkdtempSync(join(tmpdir(), "bets-ff-")));
  const tx = mkdtempSync(join(tmpdir(), "bets-ff-tx-"));
  mkdirSync(join(tx, "-p"));
  // One session, one branch, three features' worth of work: 3 calls, commit, 2 calls, commit, 1 call not committed.
  // Plus one call on claude/idle, a branch that never committed anything.
  const at = [["10:00", "claude/build-x"], ["10:01", "claude/build-x"], ["10:02", "claude/build-x"], ["12:00", "claude/build-x"], ["12:01", "claude/build-x"], ["14:00", "claude/build-x"], ["15:00", "claude/idle"]];
  writeFileSync(join(tx, "-p", "s.jsonl"), at.map(([t, branch], i) => JSON.stringify({
    type: "assistant", sessionId: "s", cwd: repo, gitBranch: branch, timestamp: `2026-12-02T${t}:00.000Z`,
    message: { id: `m${i}`, model: "model-a", usage: { input_tokens: 100_000, output_tokens: 10_000 } },
  })).join("\n") + "\n");
  const git = (args: string[], when: string) => execFileSync("git", args, { cwd: repo, env: { ...BASE_ENV, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com" } }).toString();
  git(["init", "-q", "-b", "main"], "2026-12-01T09:00:00Z");
  writeFileSync(join(repo, "a.txt"), "a\n");
  git(["add", "."], "2026-12-01T09:00:00Z");
  git(["commit", "-q", "-m", "start"], "2026-12-01T09:00:00Z");
  git(["branch", "claude/idle"], "2026-12-01T09:00:00Z");
  git(["checkout", "-q", "-b", "claude/build-x"], "2026-12-02T09:00:00Z");
  writeFileSync(join(repo, "x.txt"), "x\n");
  git(["add", "."], "2026-12-02T11:00:00Z");
  git(["commit", "-q", "-m", "build x"], "2026-12-02T11:00:00Z");
  writeFileSync(join(repo, "y.txt"), "y\n");
  git(["add", "."], "2026-12-02T13:00:00Z");
  git(["commit", "-q", "-m", "build y"], "2026-12-02T13:00:00Z");
  git(["checkout", "-q", "main"], "2026-12-02T13:00:00Z");
  git(["merge", "-q", "--ff-only", "claude/build-x"], "2026-12-02T13:00:00Z");
  const ffHome = mkdtempSync(join(tmpdir(), "bets-ff-home-"));
  writeFileSync(join(ffHome, "bets-pricing.yaml"), readFileSync(join(FIX, "pricing.test.yaml")));
  const env = { ...BASE_ENV, AIKYU_HOME: ffHome, AIKYU_BETS_TODAY: "2026-12-05", AIKYU_BETS_TRANSCRIPTS: tx, AIKYU_BETS_NO_CACHE: "1" };
  const run = (args: string[]) => spawnSync(process.execPath, [join(PKG, "dist", "cli.js"), ...args], { cwd: repo, encoding: "utf8", env }).stdout;
  type U = { id: string; title: string; shipped_at: string | null; effort: { cost_usd: number; calls: number } };
  const units: U[] = JSON.parse(run(["history", "--json"])).units;
  const by = (title: string) => units.find((u) => u.title === title)!;
  assert.deepEqual([by("build x").shipped_at, by("build x").effort.cost_usd], ["2026-12-02", 0.6]);
  assert.deepEqual([by("build y").shipped_at, by("build y").effort.cost_usd], ["2026-12-02", 0.4]);
  // Work after the last commit hasn't shipped; it stays with the branch.
  assert.deepEqual([by("claude/build-x").shipped_at, by("claude/build-x").effort.cost_usd], [null, 0.2]);
  // A branch whose tip is on main but that never committed after its work began isn't shipped.
  assert.equal(by("claude/idle").shipped_at, null);
  assert.equal(units.reduce((t, u) => t + u.effort.calls, 0), 7, "every call counted once");
  assert.match(run(["anchor", "x"]), /Shipped work, last 180 days: 2 piece\(s\), median \$0\.50, middle half \$0\.45 to \$0\.55, range \$0\.40 to \$0\.60/);
  // With no sessions to read, the published per-day figure stands in, labelled as someone else's.
  const none = spawnSync(process.execPath, [join(PKG, "dist", "cli.js"), "anchor", "x", "--work-days", "2", "--json"], { cwd: repo, encoding: "utf8", env: { ...env, AIKYU_BETS_TRANSCRIPTS: join(tx, "none") } }).stdout;
  const j = JSON.parse(none);
  assert.equal(j.rate, null);
  assert.equal(j.published_rate.usd_per_active_day, 13);
  assert.equal(j.work_days_usd, 26);
});
