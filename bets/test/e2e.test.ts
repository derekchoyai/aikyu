// One end-to-end run of the real CLI in a temp repo:
// init → open → live → record → review (memo checked) → decide → report.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, writeFileSync, readdirSync, existsSync } from "node:fs";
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
  // The why is the person's, and required; so is saying what it rests on.
  assert.match(run([...openArgs, "--policy-ok", "consent,regulated-claims"], "2026-11-01", 1), /--why is required/);
  openArgs.push("--why", "Recipients already reply with emoji in support chats.");
  assert.match(run([...openArgs, "--policy-ok", "consent,regulated-claims"], "2026-11-01", 1), /--evidence observed\|assumed is required/);
  openArgs.push("--evidence", "observed", "--premortem", "People never find the react button.");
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
  // Nor the owner's reasons: they would anchor the forecaster.
  assert.doesNotMatch(JSON.stringify(brief), /emoji|react button|observed/);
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

  assert.match(run(["decide", "x", "keep", "--why", "It hit and people like it."], "2026-12-01", 1), /Did your reason hold\?.*emoji in support chats/s);
  run(["decide", "x", "keep", "--why", "It hit and people like it.", "--human-hours", "3", "--by", "derek", "--reasoning", "held"], "2026-12-01");
  assert.match(run(["decide", "x", "kill", "--why", "changed mind"], "2026-12-02", 1), /already decided/);
  const bet = YAML.parse(readFileSync(join(repo, ".bets", "bets", "x.yaml"), "utf8"));
  assert.equal(bet.decision.value, "keep");
  assert.equal(bet.decision.reasoning_held, "held");
  assert.deepEqual(bet.reasoning, { why: "Recipients already reply with emoji in support chats.", evidence: "observed", riskiest_assumption: null, premortem: "People never find the react button.", sharpened: false, ai_challenges: [] });

  // Feature record: the skill's version is checked; the template always passes.
  assert.match(run(["list"], "2026-12-01"), /\bx\b.*missing/);
  const facts = JSON.parse(run(["doc", "x"], "2026-12-01"));
  assert.equal(facts.bet.reasoning.why, "Recipients already reply with emoji in support chats.");
  assert.equal(facts.result.decision.reasoning_held, "held");
  const rec = (body: string) => { const f = join(repo, "rec.md"); writeFileSync(f, body); return f; };
  const sections = (intent: string) => `## What it's for\n\n${intent}\n\n## What was built\n\nA react button in \`src/react.ts\`.\n\n## How it's measured\n\nthank_you_rate_7d.\n\n## What it cost\n\n$0.56.\n\n## How it turned out\n\nHit at 31%.\n`;
  const refused = run(["doc", "x", "--write", rec(sections("> Recipients like reacting.\n\nThey reply with emoji. It lifted thanks 40%."))], "2026-12-01", 1);
  assert.match(refused, /quote the hypothesis word for word/);
  assert.match(refused, /quote the owner's why word for word/);
  assert.match(refused, /isn't in this feature's changes or the repo: src\/react\.ts|aren't in this feature's changes or the repo: src\/react\.ts/);
  assert.match(refused, /not in the facts: 40%/);
  mkdirSync(join(repo, "src"), { recursive: true });
  writeFileSync(join(repo, "src", "react.ts"), "export {};\n");
  assert.match(run(["doc", "x", "--write", rec(sections("> Recipients who can react will thank more.\n\n> Recipients already reply with emoji in support chats."))], "2026-12-01"), /Wrote .*features\/x\.md \(checked\)/);
  assert.match(run(["list"], "2026-12-01"), /\bx\b.*\byes\b/);
  assert.match(run(["doc", "x", "--template"], "2026-12-01"), /\(template\)/);
  const saved = readFileSync(join(repo, ".bets", "features", "x.md"), "utf8");
  assert.match(saved, /^---\nbet: x\n/);
  assert.match(saved, /> Recipients already reply with emoji in support chats\./);
  assert.match(saved, /Did the reason hold\? Yes/);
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
  assert.deepEqual(events, ["init", "open_refused", "open", "ai_predict", "review", "live", "record", "record", "note", "review", "decide", "doc", "doc"]);

  const html = run(["report", "--format", "html"], "2026-12-01");
  assert.match(html, /What your reasons tell you/);
  assert.match(html, /Feature catalogue/);
  assert.match(html, /<blockquote>Recipients already reply with emoji in support chats\.<\/blockquote>/);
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
  go(["open", "--id", "y", "--title", "Y", "--hypothesis", "h", "--metric", "m", "--threshold", "0.3", "--kill-at", "0.1", "--guardrail", "g", "--tolerance", "0.1", "--review", "2026-11-30", "--p", "0.5", "--why", "w", "--evidence", "assumed", "--policy-ok", "consent,regulated-claims"], "2026-11-01");
  go(["live", "y", "--date", "2026-11-05"], "2026-11-05");
  assert.match(go(["ai-predict", "y", "--p", "0.5", "--model", "m"], "2026-11-06", 1), /before `aikyu-bets live`/);
  assert.match(go(["review", "y"], "2026-11-30"), /INCONCLUSIVE → recommends extend/);
  go(["decide", "y", "extend", "--review", "2026-12-21", "--why", "low traffic"], "2026-11-30");
  assert.match(go(["review", "y"], "2026-12-21"), /INCONCLUSIVE → recommends iterate/);
  assert.match(go(["decide", "y", "extend", "--review", "2027-01-15", "--why", "again"], "2026-12-21", 1), /--force/);
  go(["decide", "y", "extend", "--review", "2027-01-15", "--why", "holiday traffic will tell us", "--force"], "2026-12-21");
});

test("backfill: history finds shipped work and its cost; a retro bet reviews it without touching calibration", () => {
  const r3 = realpathSync(mkdtempSync(join(tmpdir(), "bets-retro-")));
  const tx = mkdtempSync(join(tmpdir(), "bets-retro-tx-"));
  const go = (args: string[], today: string, expect = 0) => {
    const r = spawnSync(process.execPath, [CLI, ...args], { cwd: r3, encoding: "utf8", env: { ...process.env, AIKYU_BETS_TODAY: today, AIKYU_HOME: home, AIKYU_BETS_TRANSCRIPTS: tx, AIKYU_BETS_NO_CACHE: "1" } });
    assert.equal(r.status, expect, `aikyu-bets ${args.join(" ")}\n${r.stdout}${r.stderr}`);
    return r.stdout + r.stderr;
  };
  const git = (args: string[], when: string) => execFileSync("git", args, { cwd: r3, env: { ...process.env, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com" } });
  git(["init", "-q", "-b", "main"], "2026-10-01T12:00:00Z");
  writeFileSync(join(r3, "app.txt"), "a\n");
  git(["add", "."], "2026-10-01T12:00:00Z");
  git(["commit", "-qm", "Initial"], "2026-10-01T12:00:00Z");
  git(["checkout", "-qb", "feat/search"], "2026-11-09T12:00:00Z");
  writeFileSync(join(r3, "search.txt"), "s\n".repeat(30));
  git(["add", "."], "2026-11-09T12:00:00Z");
  git(["commit", "-qm", "Search box"], "2026-11-09T12:00:00Z");
  git(["checkout", "-q", "main"], "2026-11-10T12:00:00Z");
  git(["merge", "-q", "--no-ff", "feat/search", "-m", "Merge branch 'feat/search'"], "2026-11-10T12:00:00Z");
  // One session on the branch: 2 calls, 100,000 output tokens each at the test price of $10/M = $2.00.
  mkdirSync(join(tx, "-r3"));
  const line = (i: number) => JSON.stringify({ type: "assistant", timestamp: `2026-11-09T10:0${i}:00.000Z`, sessionId: "srch", cwd: r3, gitBranch: "feat/search", isSidechain: false, uuid: `u${i}`, requestId: `r${i}`, message: { id: `m${i}`, model: "model-a", role: "assistant", content: [{ type: "text" }], usage: { input_tokens: 0, output_tokens: 100000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } });
  writeFileSync(join(tx, "-r3", "srch.jsonl"), [line(0), line(1)].join("\n") + "\n");
  go(["init"], "2026-12-05");
  writeFileSync(join(r3, ".bets", "pricing.yaml"), readFileSync(join(FIX, "pricing.test.yaml")));
  const h = JSON.parse(go(["history", "--json", "--days", "400"], "2026-12-05"));
  const u = h.units.find((x: { id: string }) => x.id === "branch:feat/search");
  assert.equal(u.shipped_at, "2026-11-10");
  assert.equal(u.lines_changed, 30);
  assert.equal(u.effort.cost_usd, 2);
  assert.match(go(["history", "--days", "400"], "2026-12-05"), /branch:feat\/search\s+2026-11-10\s+Search box\s+30\s+\$2\.00/);

  const base = ["open", "--retro", "--id", "search", "--title", "Search", "--hypothesis", "People find cards faster.", "--metric", "search_users_7d",
    "--kind", "count", "--threshold", "50", "--kill-at", "10", "--guardrail", "p75_ms", "--guardrail-kind", "mean", "--limit", "800", "--policy-ok", "consent,regulated-claims"];
  assert.match(go([...base, "--from", "branch:feat/search", "--p", "0.5"], "2026-12-05", 1), /no prediction/);
  assert.match(go([...base, "--from", "branch:nope"], "2026-12-05", 1), /No history unit "branch:nope"/);
  assert.match(go([...base, "--from", "branch:feat/search"], "2026-12-05"), /Opened retro bet search for work shipped 2026-11-10.*\$2\.00/s);
  assert.match(go([...base, "--id", "search2", "--from", "branch:feat/search"], "2026-12-05", 1), /Already in a retro bet: search/);
  assert.match(go(["ai-predict", "search", "--p", "0.4", "--model", "m"], "2026-12-05", 1), /retro bet/);
  assert.match(go(["show", "search"], "2026-12-05"), /retro bet \(shipped 2026-11-10, from branch:feat\/search\), no prediction.*\$2\.00/s);
  const bet = YAML.parse(readFileSync(join(r3, ".bets", "bets", "search.yaml"), "utf8"));
  assert.deepEqual([bet.origin, bet.prediction, bet.status, bet.live_at, bet.links.branches], ["retro", null, "live", "2026-11-10", []]);

  go(["record", "search", "--metric", "search_users_7d", "--value", "4", "--n", "300", "--method", "manual", "--from", "2026-11-28"], "2026-12-05");
  go(["record", "search", "--metric", "p75_ms", "--value", "420", "--n", "300", "--method", "manual", "--from", "2026-11-28"], "2026-12-05");
  const review = go(["review", "search"], "2026-12-05");
  assert.match(review, /MISS → recommends kill/);
  assert.match(readFileSync(join(r3, ".bets", "reviews", "search-2026-12-05.md"), "utf8"), /Retro bet: opened after the feature shipped/);
  go(["decide", "search", "kill", "--why", "Nobody searches."], "2026-12-05");
  // A retro bet's record is built from the history units: the files the merge changed.
  go(["doc", "search", "--template"], "2026-12-05");
  const searchRec = readFileSync(join(r3, ".bets", "features", "search.md"), "utf8");
  assert.match(searchRec, /`search\.txt` \(added\)/);
  assert.match(searchRec, /opened after the feature shipped/);

  // The record is read back: by file (for an agent about to edit it) and by idea (before a new bet).
  assert.match(searchRec, /^files:\n  - search\.txt$/m);
  const ctx = JSON.parse(go(["context", "search.txt", "--json"], "2026-12-05"));
  assert.deepEqual(ctx.bets, ["search"]);
  assert.match(ctx.note, /search\.txt is part of the feature "Search" \(bet search, decided: kill\)/);
  assert.match(ctx.note, /removing it is expected/);
  assert.equal(JSON.parse(go(["context", "app.txt", "--json"], "2026-12-05")).note, null);
  assert.equal(JSON.parse(go(["context", "search.txt", "--json", "--skip", "search"], "2026-12-05")).note, null);
  assert.match(go(["similar", "a search box so people can find old cards"], "2026-12-05"), /search: Search\s+kill\s+search, find, card\s+"Nobody searches\."/);
  assert.match(go(["similar", "dark mode"], "2026-12-05"), /No earlier bet looks like this/);
  const opened = go(["open", "--id", "find2", "--title", "Search again", "--hypothesis", "A better search box helps people find cards faster.", "--why", "Support still gets where-is-my-card tickets.", "--evidence", "observed",
    "--metric", "search_users_7d", "--kind", "count", "--threshold", "50", "--kill-at", "10", "--guardrail", "p75_ms", "--guardrail-kind", "mean", "--limit", "800", "--p", "0.4", "--review", "2027-01-15", "--policy-ok", "consent,regulated-claims"], "2026-12-05");
  assert.match(opened, /Looks like earlier bets: search \(kill: "Nobody searches\."\)/);

  // The PreToolUse hook: tells the agent once per session, stays silent otherwise, never fails.
  const bin = mkdtempSync(join(tmpdir(), "bets-bin-"));
  writeFileSync(join(bin, "aikyu-bets"), `#!/bin/sh\nexec "${process.execPath}" "${CLI}" "$@"\n`, { mode: 0o755 });
  const hook = (file: string, session: string) => {
    const r = spawnSync(process.execPath, [join(PKG, "hooks", "before-edit.mjs")], {
      input: JSON.stringify({ session_id: session, cwd: r3, hook_event_name: "PreToolUse", tool_name: "Edit", tool_input: { file_path: file } }),
      encoding: "utf8", env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, AIKYU_HOME: home, AIKYU_BETS_TODAY: "2026-12-05", AIKYU_BETS_TRANSCRIPTS: tx },
    });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  const first = JSON.parse(hook(join(r3, "search.txt"), "s1"));
  assert.equal(first.hookSpecificOutput.hookEventName, "PreToolUse");
  assert.match(first.hookSpecificOutput.additionalContext, /part of the feature "Search"/);
  assert.equal("permissionDecision" in first.hookSpecificOutput, false);
  assert.equal(hook(join(r3, "search.txt"), "s1"), "", "once per session");
  assert.match(hook(join(r3, "search.txt"), "s2"), /part of the feature/);
  assert.equal(hook(join(r3, "app.txt"), "s3"), "");
  assert.equal(hook(join(tmpdir(), "elsewhere.txt"), "s3"), "");

  const report = JSON.parse(go(["report", "--format", "json"], "2026-12-05"));
  assert.deepEqual([report.resolved, report.brier, report.spend_on_killed_usd], [0, null, 2]);
  assert.deepEqual(report.retro, { bets: 1, measured_cost_usd: 2, estimated_cost_usd: 0, estimated_low_usd: 0, estimated_high_usd: 0 });
  assert.match(go(["report", "--out", "r.html"], "2026-12-05"), /Wrote r\.html/);
  const html = readFileSync(join(r3, "r.html"), "utf8");
  assert.match(html, /↺ Search/);
  assert.doesNotMatch(html, /<script[^>]+src=|<link |https?:\/\/(?!github)/);
});

test("demand test: plan the budget, run ads against the current pitch, then build only what pulls", () => {
  const r4 = mkdtempSync(join(tmpdir(), "bets-demand-"));
  const go = (args: string[], today: string, expect = 0) => {
    const r = spawnSync(process.execPath, [CLI, ...args], { cwd: r4, encoding: "utf8", env: { ...process.env, AIKYU_BETS_TODAY: today, AIKYU_HOME: home, AIKYU_BETS_TRANSCRIPTS: join(FIX, "none") } });
    assert.equal(r.status, expect, `aikyu-bets ${args.join(" ")}\n${r.stdout}${r.stderr}`);
    return r.stdout + r.stderr;
  };
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: r4 });
  go(["init"], "2026-11-01");

  // Before spending anything: what can $300 catch at $10 a signup?
  const budget = go(["budget", "--cpa", "10", "--budget", "300"], "2026-11-01");
  assert.match(budget, /3×\s+\$145\.94\s+\$72\.97\s+7 \/ 22/);
  assert.match(budget, /With \$300 in total, a real lift of about 2\.29× or more shows up as a hit 80% of the time/);
  assert.match(go(["budget", "--cpa", "10", "--bar", "2", "--lift", "2"], "2026-11-01", 1), /above the bar/);

  const base = ["open", "--stage", "demand", "--id", "group-gift-ads", "--title", "Group gifts", "--hypothesis", "Ads about chipping in for a group gift bring signups more cheaply than our usual pitch.",
    "--why", "Teams already split gift costs over chat.", "--evidence", "observed", "--control", "Send a thank-you card in a minute", "--review", "2026-11-12", "--p", "0.3", "--policy-ok", "consent,regulated-claims"];
  assert.match(go([...base, "--threshold", "1.5", "--budget", "300", "--metric", "x"], "2026-11-01", 1), /metric and guardrail are fixed/);
  assert.match(go([...base, "--threshold", "1", "--budget", "300"], "2026-11-01", 1), /must be above 1/);
  assert.match(go([...base, "--threshold", "1.5"], "2026-11-01", 1), /--budget is required/);
  const opened = go([...base, "--threshold", "1.5", "--budget", "300", "--cpa", "10"], "2026-11-01");
  assert.match(opened, /Opened demand test group-gift-ads/);
  assert.match(opened, /catches a real lift of about 2\.29× or more 80% of the time/);
  assert.match(opened, /utm_campaign=bet-group-gift-ads/);
  const bet = YAML.parse(readFileSync(join(r4, ".bets", "bets", "group-gift-ads.yaml"), "utf8"));
  assert.deepEqual([bet.stage, bet.primary_metric.name, bet.primary_metric.kill_threshold, bet.guardrail.name, bet.guardrail.limit, bet.window_days], ["demand", "signups_per_dollar_vs_control", 1, "ad_spend_usd", 330, 7]);
  assert.match(go(["brief", "group-gift-ads"], "2026-11-01"), /signups_per_dollar_vs_control/);

  go(["live", "group-gift-ads", "--date", "2026-11-03"], "2026-11-03");
  assert.match(go(["record", "group-gift-ads", "--metric", "ad_spend_usd", "--value", "1", "--n", "1", "--method", "manual"], "2026-11-05", 1), /record the ad results with `aikyu-bets demand/);
  assert.match(go(["demand", "group-gift-ads", "--feature-signups", "9", "--feature-spend", "70", "--control-signups", "3", "--control-spend", "70"], "2026-11-06"), /Keep going: the result is read once the budget is spent/);
  assert.match(go(["demand", "group-gift-ads", "--feature-signups", "8", "--feature-spend", "150", "--control-signups", "8", "--control-spend", "150"], "2026-11-10", 1), /running totals/);
  const rec = go(["demand", "group-gift-ads", "--feature-signups", "22", "--feature-spend", "150", "--control-signups", "8", "--control-spend", "150", "--source", "ads manager export"], "2026-11-10");
  assert.match(rec, /Lift: 2\.75× the control's signups per dollar \(95% interval 1\.25× to 6\.051×\)/);
  assert.match(rec, /Budget spent\. Run `aikyu-bets review group-gift-ads`/);
  const review = go(["review", "group-gift-ads"], "2026-11-12");
  assert.match(review, /HIT → recommends keep/);
  go(["decide", "group-gift-ads", "keep", "--why", "Clearly pulls new people in. Build the thin version.", "--reasoning", "held"], "2026-11-12");

  // Build it as its own bet, following the demand test.
  execFileSync("git", ["checkout", "-qb", "feat/group-gifts"], { cwd: r4 });
  go(["open", "--id", "group-gifts", "--title", "Group gifts (build)", "--hypothesis", "People who came for group gifts use them.", "--why", "The ads pulled.", "--evidence", "observed",
    "--follows", "group-gift-ads", "--metric", "gift_attach_rate", "--threshold", "0.08", "--kill-at", "0.03", "--guardrail", "refund_rate", "--limit", "0.05", "--review", "2026-12-15", "--p", "0.5", "--policy-ok", "consent,regulated-claims"], "2026-11-13");
  go(["live", "group-gifts", "--date", "2026-11-20"], "2026-11-20");
  go(["record", "group-gifts", "--metric", "gift_attach_rate", "--value", "0.1", "--n", "400", "--method", "manual"], "2026-12-15");
  go(["record", "group-gifts", "--metric", "refund_rate", "--value", "0.01", "--n", "400", "--method", "manual"], "2026-12-15");
  assert.match(go(["review", "group-gifts"], "2026-12-15"), /HIT/);
  go(["decide", "group-gifts", "keep", "--why", "Used.", "--reasoning", "held"], "2026-12-15");

  const r = JSON.parse(go(["report", "--format", "json"], "2026-12-15"));
  assert.deepEqual([r.demand.tests, r.demand.hits, r.demand.ad_spend_usd, r.demand.all_in_cost_per_kept_usd, r.decided.keep], [1, 1, 300, 300, 1]);
  assert.deepEqual(r.demand.followed, { pairs: 1, demand_hit_build_hit: 1, demand_hit_build_miss: 0, demand_miss_build_hit: 0, demand_miss_build_miss: 0 });
  assert.match(go(["report"], "2026-12-15"), /## Demand tests[\s\S]*Did the demand test predict the built feature\?/);
  assert.match(go(["report", "--out", "r.html"], "2026-12-15"), /Wrote/);
  assert.match(readFileSync(join(r4, "r.html"), "utf8"), /<h2>Demand tests<\/h2>[\s\S]*Demand test: Group gifts[\s\S]*\$300\.00 of ads/);
});
