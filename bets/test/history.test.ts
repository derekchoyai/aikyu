import { test } from "node:test";
import assert from "node:assert/strict";
import { AI_MARK, buildHistory, parseMerge, prNumber, type GitCommit } from "../src/history/history.js";
import type { ApiCall } from "../src/effort/claude-code.js";
import type { Pricing } from "../src/model/types.js";

// Output costs $10 per million tokens, everything else is free, so 100,000 output tokens = $1.00.
const pricing: Pricing = { as_of: "2026-11-01", currency: "USD", models: { m: { input: 0, output: 10, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0 } } };
let k = 0;
const call = (iso: string, branch: string | null, usd: number, session = "s1"): ApiCall => ({
  key: `k${k++}`, session, ts: Date.parse(iso), cwd: "/repo", branch, sidechain: false, model: "m", speed: null,
  input: 0, output: usd * 100_000, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0,
});
const commit = (sha: string, date: string, subject: string, lines: number, body = "", parents = ["p"]): GitCommit => ({
  sha: sha.padEnd(40, "0"), parents, date, subject, body: `${subject}\n\n${body}`, insertions: lines, deletions: 0,
});
const CLAUDE = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";

// Worked example, by hand:
//   c0  Oct 1   1,000 lines, no AI trailer, before transcripts      → no estimate (other commits carry trailers)
//   c1  Oct 5     200 lines, Claude trailer, before transcripts    → estimate 200 × rate
//   m1  Nov 10    100 lines, merge of feat/search, $2 on branch    → $0.02/line
//   s1-s4 Nov 12-15, 100 lines each, $1 $2 $3 $4 between commits  → $0.01 $0.02 $0.03 $0.04 /line
//   rates sorted [.01 .02 .02 .03 .04]: median .02, 25th pct .02, 75th pct .03
//   c1 estimate: 200 × .02 = $4.00, range $4.00 to $6.00
//   A main-branch call on Nov 20 has no later commit → unassigned. feat/wip ($0.50) never merged.
const commits = [
  commit("c0", "2026-10-01T12:00:00Z", "Initial app", 1000),
  commit("c1", "2026-10-05T12:00:00Z", "Add CSV export (#3)", 200, CLAUDE),
  commit("m1", "2026-11-10T12:00:00Z", "Merge pull request #12 from me/feat/search", 100, "Search box for cards", ["p", "q"]),
  commit("s1", "2026-11-12T12:00:00Z", "Bulk send (#13)", 100, CLAUDE),
  commit("s2", "2026-11-13T12:00:00Z", "Reminders (#14)", 100, CLAUDE),
  commit("s3", "2026-11-14T12:00:00Z", "Dark mode", 100, CLAUDE),
  commit("s4", "2026-11-15T12:00:00Z", "Confetti (#16)", 100, CLAUDE),
];
const calls = [
  call("2026-11-09T10:00:00Z", "feat/search", 1.5, "a"), call("2026-11-09T10:01:00Z", "feat/search", 0.5, "a"),
  call("2026-11-12T11:00:00Z", "main", 1, "b"),
  call("2026-11-13T11:00:00Z", "main", 2, "b"),
  call("2026-11-14T11:00:00Z", "main", 3, "c"),
  call("2026-11-15T11:00:00Z", null, 4, "c"),
  call("2026-11-20T11:00:00Z", "main", 9, "d"),
  call("2026-11-21T11:00:00Z", "feat/wip", 0.5, "e"),
];
const h = buildHistory(commits, calls, { ref: "main", since: null, pricing, idleGapMinutes: 5, betBranches: new Map([["feat/search", ["search"]]]) });
// Test shas are short names padded with zeros; match commit units by prefix.
const unit = (id: string) => h.units.find((u) => u.id === id || (id.startsWith("commit:") && u.kind === "commit" && u.commits[0]!.startsWith(id.slice(7))))!;

test("merge commits become branch units, measured from that branch's sessions", () => {
  const u = unit("branch:feat/search");
  assert.equal(u.title, "Search box for cards");
  assert.equal(u.pr, 12);
  assert.equal(u.shipped_at, "2026-11-10");
  assert.equal(u.effort.method, "branch");
  assert.equal(u.effort.cost_usd, 2);
  assert.deepEqual(u.bets, ["search"]);
  assert.deepEqual(Object.keys(u.effort.sessions), ["a@branch:feat/search"]);
});

test("default-branch calls go to the next commit that lands within 72 hours", () => {
  assert.equal(unit("commit:s1").effort.cost_usd, 1);
  assert.equal(unit("commit:s1").effort.method, "between_commits");
  assert.equal(unit("commit:s1").pr, 13);
  assert.equal(unit("commit:s2").effort.cost_usd, 2);
  assert.equal(unit("commit:s3").pr, null);
  assert.equal(unit("commit:s4").effort.cost_usd, 4); // a call with no branch counts as default-branch work
  assert.equal(unit("commit:s1").id, "commit:s100000");
  assert.equal(h.totals.unassigned_main_calls, 1);
});

test("your own $/line estimates older AI-marked work, as a range", () => {
  assert.deepEqual(h.rate, { usd_per_line: 0.02, low: 0.02, high: 0.03, basis_units: 5 });
  assert.equal(unit("commit:c1").ai_marked, true);
  assert.deepEqual({ ...unit("commit:c1").estimate!, basis: "" }, { cost_usd: 4, low_usd: 4, high_usd: 6, basis: "" });
  assert.equal(unit("commit:c0").estimate, null, "unmarked commits are not estimated when others carry trailers");
  assert.equal(unit("commit:s1").estimate, null, "measured units are never estimated");
  assert.deepEqual([h.totals.measured, h.totals.estimated, h.totals.unknown], [6, 1, 1]);
  assert.equal(h.totals.measured_usd, 12.5);
  assert.equal(h.transcripts_from, "2026-11-09T10:00:00.000Z");
});

test("unmerged branches show up with their cost and no ship date", () => {
  const u = unit("branch:feat/wip");
  assert.equal(u.shipped_at, null);
  assert.equal(u.effort.cost_usd, 0.5);
});

test("no estimate without at least 5 measured units", () => {
  const few = buildHistory(commits.slice(0, 3), calls.slice(0, 2), { ref: "main", since: null, pricing, idleGapMinutes: 5, betBranches: new Map() });
  assert.equal(few.rate, null);
  assert.equal(few.totals.estimated, 0);
  assert.ok(few.caveats.some((c) => /Fewer than 5 measured units/.test(c)));
});

test("merge subjects and PR numbers parse across hosts", () => {
  assert.deepEqual(parseMerge("Merge pull request #7 from acme/feat/a-b"), { pr: 7, branch: "feat/a-b" });
  assert.deepEqual(parseMerge("Merge branch 'feat/x'"), { pr: null, branch: "feat/x" });
  assert.deepEqual(parseMerge("Merge branch 'feat/x' into 'main'"), { pr: null, branch: "feat/x" });
  assert.deepEqual(parseMerge("Merge remote-tracking branch 'origin/feat/y'"), { pr: null, branch: "feat/y" });
  assert.deepEqual(parseMerge("Merged in feat/z (pull request #9)"), { pr: 9, branch: "feat/z" });
  assert.deepEqual(parseMerge("Fix typo"), { pr: null, branch: null });
  assert.equal(prNumber("Add export (#42)"), 42);
  assert.equal(prNumber("Add export"), null);
});

test("AI trailers are recognized; human co-authors are not", () => {
  assert.ok(AI_MARK.test(CLAUDE));
  assert.ok(AI_MARK.test("Co-authored-by: Copilot <copilot@github.com>"));
  assert.ok(AI_MARK.test("🤖 Generated with [Claude Code](https://claude.com/claude-code)"));
  assert.ok(!AI_MARK.test("Co-authored-by: Jane Doe <jane@example.com>"));
});
