// One end-to-end run of the real CLI in a temp repo:
// init → open → live → record → review (memo checked) → decide → report.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync, execFileSync } from "node:child_process";
import YAML from "yaml";
import { FIX, PKG } from "./helpers.js";

const CLI = join(PKG, "dist", "cli.js");
const repo = mkdtempSync(join(tmpdir(), "bets-e2e-"));
const home = mkdtempSync(join(tmpdir(), "bets-home-"));

function run(args: string[], today: string, expect = 0): string {
  const r = spawnSync(process.execPath, [CLI, ...args], {
    cwd: repo, encoding: "utf8",
    env: { ...process.env, AIKYU_BETS_TODAY: today, AIKYU_HOME: home, AIKYU_BETS_TRANSCRIPTS: join(FIX, "transcripts") },
  });
  assert.equal(r.status, expect, `aikyu-bets ${args.join(" ")}\nstdout: ${r.stdout}\nstderr: ${r.stderr}`);
  return r.stdout + r.stderr;
}

test("full loop through the CLI", () => {
  assert.ok(existsSync(CLI), "build first: npm run build");
  execFileSync("git", ["init", "-q", "-b", "feat/x"], { cwd: repo });
  run(["init", "--owner", "derek"], "2026-11-01");
  // Transcripts in the fixture were recorded at /repo/app: tell the config this repo lived there.
  const cfgPath = join(repo, ".bets", "config.yaml");
  writeFileSync(cfgPath, readFileSync(cfgPath, "utf8").replace("repo_paths: []", "repo_paths: [/repo/app]"));
  writeFileSync(join(repo, ".bets", "pricing.yaml"), readFileSync(join(FIX, "pricing.test.yaml")));

  const openArgs = ["open", "--id", "x", "--title", "Private reaction recording", "--hypothesis", "Recipients who can react will thank more.",
    "--metric", "thank_you_rate_7d", "--threshold", "0.25", "--kill-at", "0.15", "--guardrail", "public_share_rate", "--limit", "0.2",
    "--review", "2026-11-30", "--p", "0.6"];
  // Policy must be confirmed rule by rule.
  assert.match(run(openArgs, "2026-11-01", 1), /--policy-ok consent,regulated-claims/);
  // If a never-test rule applies, the bet cannot open.
  assert.match(run([...openArgs, "--policy-applies", "consent", "--policy-ok", "regulated-claims"], "2026-11-01", 1), /can't open/);
  assert.match(run([...openArgs, "--policy-ok", "consent,regulated-claims"], "2026-11-01"), /Opened bet x.*Branch feat\/x is linked/s);
  // Blind AI forecast: the brief never carries the owner's number; the CLI never prints the AI's.
  const brief = JSON.parse(run(["brief", "x"], "2026-11-01"));
  assert.equal(brief.hypothesis, "Recipients who can react will thank more.");
  assert.equal("prediction" in brief || "ai_prediction" in brief || "owner" in brief, false);
  assert.doesNotMatch(JSON.stringify(brief), /0\.6\b/);
  const sealed = run(["ai-predict", "x", "--p", "0.35", "--model", "model-x", "--why", "Most new features miss."], "2026-11-01");
  assert.match(sealed, /Sealed an AI forecast/);
  assert.doesNotMatch(sealed, /0\.35|35%/);
  assert.match(run(["ai-predict", "x", "--p", "0.5", "--model", "model-y"], "2026-11-01", 1), /recorded once/);
  assert.match(run(["show", "x", "--no-refresh"], "2026-11-01"), /AI prediction: sealed until review \(model-x\)/);
  assert.equal(JSON.parse(run(["show", "x", "--json", "--no-refresh"], "2026-11-01")).ai_prediction, "sealed until review");

  // Reviewing before it's live is allowed but inconclusive; deciding needs a review first.
  assert.match(run(["decide", "x", "keep", "--why", "eager"], "2026-11-02", 1), /Review x first/);
  // An early, not-due review does not unseal the forecast.
  run(["review", "x", "--no-memo"], "2026-11-02");
  assert.match(run(["show", "x", "--no-refresh"], "2026-11-02"), /sealed until review/);

  run(["live", "x", "--date", "2026-11-05", "--flag", "reactions-v1"], "2026-11-05");
  assert.match(run(["status"], "2026-11-06"), /\$0\.56 \+ unpriced: model-unpriced · .* · 6 active min · 2 session\(s\)/);

  run(["record", "x", "--metric", "thank_you_rate_7d", "--value", "0.31", "--baseline", "0.2", "--n", "412", "--method", "flag_comparison", "--source", "posthog-mcp"], "2026-11-30");
  run(["record", "x", "--metric", "public_share_rate", "--value", "0.08", "--n", "300", "--method", "flag_comparison"], "2026-11-30");
  run(["note", "x", "Two recipients said the private reaction felt special."], "2026-11-30");
  assert.match(run(["record", "x", "--metric", "made_up", "--value", "1", "--method", "manual"], "2026-11-30", 1), /no metric "made_up"/);

  // A skill-written memo with an invented number is refused; a clean one is accepted.
  const bad = join(repo, "bad.md");
  writeFileSync(bad, "Thank-you rate hit 31% against 25%, a 3x lift from 900 users.");
  assert.match(run(["review", "x", "--memo-file", bad], "2026-11-30", 1), /not in the review facts: 900/);
  const good = join(repo, "good.md");
  writeFileSync(good, "Thank-you rate reached 31% against a 25% target (baseline 20%, n = 412). Public sharing stayed at 8%, under the 20% limit. Agent cost $0.56. Keep it.");
  const out = run(["review", "x", "--memo-file", good], "2026-11-30");
  assert.match(out, /HIT → recommends keep/);

  const reviewFile = "x-2026-11-30.md";
  assert.ok(readdirSync(join(repo, ".bets", "reviews")).includes(reviewFile));
  const review = readFileSync(join(repo, ".bets", "reviews", reviewFile), "utf8");
  const front = YAML.parse(review.split("---")[1]!);
  assert.equal(front.outcome, "hit");
  assert.equal(front.inputs.primary.value, 0.31);
  assert.equal(front.memo_source, "skill (numbers checked)");
  assert.deepEqual(front.ai_prediction, { p: 0.35, model: "model-x", rationale: "Most new features miss." });
  assert.match(review, /blind AI forecast, model-x: 35%/);

  run(["decide", "x", "keep", "--why", "It hit and people like it.", "--human-hours", "3", "--by", "derek"], "2026-12-01");
  assert.match(run(["decide", "x", "kill", "--why", "changed mind"], "2026-12-02", 1), /already decided/);
  const bet = YAML.parse(readFileSync(join(repo, ".bets", "bets", "x.yaml"), "utf8"));
  assert.equal(bet.decision.value, "keep");
  assert.equal(bet.decision.recommendation, "keep");
  assert.equal(bet.status, "decided");
  assert.equal(Object.keys(bet.effort.sessions).length, 2);

  const report = JSON.parse(run(["report", "--format", "json"], "2026-12-01"));
  assert.equal(report.resolved, 1);
  assert.equal(report.hit_rate, 1);
  assert.equal(report.brier, 0.16);
  assert.equal(report.cost_per_kept_bet_usd, 0.56);
  assert.deepEqual([report.vs_ai.paired, report.vs_ai.your_brier, report.vs_ai.ai_brier, report.vs_ai.you_closer], [1, 0.16, 0.4225, 1]);

  const events = readFileSync(join(repo, ".bets", "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l).type);
  assert.deepEqual(events, ["init", "open_refused", "open", "ai_predict", "review", "live", "record", "record", "note", "review", "decide"]);
  // Privacy: nothing from transcripts beyond counts, times, ids and model names.
  assert.doesNotMatch(readFileSync(join(repo, ".bets", "bets", "x.yaml"), "utf8"), /synthetic/);
});

test("extend once, then a second extension needs --force", () => {
  const r2 = mkdtempSync(join(tmpdir(), "bets-ext-"));
  const go = (args: string[], today: string, expect = 0) => {
    const r = spawnSync(process.execPath, [CLI, ...args], { cwd: r2, encoding: "utf8", env: { ...process.env, AIKYU_BETS_TODAY: today, AIKYU_HOME: home, AIKYU_BETS_TRANSCRIPTS: join(FIX, "none") } });
    assert.equal(r.status, expect, r.stdout + r.stderr);
    return r.stdout + r.stderr;
  };
  execFileSync("git", ["init", "-q", "-b", "feat/y"], { cwd: r2 });
  go(["init"], "2026-11-01");
  go(["open", "--id", "y", "--title", "Y", "--hypothesis", "h", "--metric", "m", "--threshold", "0.3", "--kill-at", "0.1", "--guardrail", "g", "--tolerance", "0.1", "--review", "2026-11-30", "--p", "0.5", "--policy-ok", "consent,regulated-claims"], "2026-11-01");
  go(["live", "y", "--date", "2026-11-05"], "2026-11-05");
  assert.match(go(["ai-predict", "y", "--p", "0.5", "--model", "m"], "2026-11-06", 1), /before `aikyu-bets live`/);
  assert.match(go(["review", "y"], "2026-11-30"), /INCONCLUSIVE → recommends extend/);
  go(["decide", "y", "extend", "--review", "2026-12-21", "--why", "low traffic"], "2026-11-30");
  assert.match(go(["review", "y"], "2026-12-21"), /INCONCLUSIVE → recommends iterate/);
  assert.match(go(["decide", "y", "extend", "--review", "2027-01-15", "--why", "again"], "2026-12-21", 1), /--force/);
  go(["decide", "y", "extend", "--review", "2027-01-15", "--why", "holiday traffic will tell us", "--force"], "2026-12-21");
});
