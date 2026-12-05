// Rebuilds examples/demo/.bets by driving the real CLI. Everything here is SYNTHETIC:
// "Kudos Cards" is a made-up product, and the readings and agent effort are invented to
// show what a few months of bets look like. Run from bets/: node examples/demo/build-demo.mjs

import { spawnSync, execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const here = dirname(fileURLToPath(import.meta.url));
const CLI = join(here, "..", "..", "dist", "cli.js");
const repo = realpathSync(mkdtempSync(join(tmpdir(), "kudos-")));
const home = mkdtempSync(join(tmpdir(), "kudos-home-"));
const tx = mkdtempSync(join(tmpdir(), "kudos-tx-"));

// A feature that shipped before Kudos Cards used bets: a merged branch, plus the agent sessions
// that built it (synthetic transcripts: 12 calls × 100,000 output tokens on demo-model).
const git = (args, when) => execFileSync("git", args, { cwd: repo, env: { ...process.env, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when, GIT_AUTHOR_NAME: "sam", GIT_AUTHOR_EMAIL: "sam@example.com", GIT_COMMITTER_NAME: "sam", GIT_COMMITTER_EMAIL: "sam@example.com" } });
git(["init", "-q", "-b", "main"], "2026-06-01T12:00:00Z");
writeFileSync(join(repo, "app.txt"), "kudos\n");
git(["add", "."], "2026-06-01T12:00:00Z");
git(["commit", "-qm", "Kudos Cards v1"], "2026-06-01T12:00:00Z");
git(["checkout", "-qb", "feat/gift-wrap"], "2026-07-14T12:00:00Z");
writeFileSync(join(repo, "gift-wrap.txt"), "unwrap\n".repeat(640));
git(["add", "."], "2026-07-14T12:00:00Z");
git(["commit", "-qm", "Animated gift wrap when a card is opened\n\nCo-Authored-By: Claude <noreply@anthropic.com>"], "2026-07-14T12:00:00Z");
git(["checkout", "-q", "main"], "2026-07-20T12:00:00Z");
git(["merge", "-q", "--no-ff", "feat/gift-wrap", "-m", "Merge branch 'feat/gift-wrap'"], "2026-07-20T12:00:00Z");
mkdirSync(join(tx, "-kudos"));
writeFileSync(join(tx, "-kudos", "gift-wrap-session.jsonl"), Array.from({ length: 12 }, (_, i) => JSON.stringify({
  type: "assistant", timestamp: `2026-07-1${4 + Math.floor(i / 4)}T10:${String(i * 3).padStart(2, "0")}:00.000Z`, sessionId: "demo-gift-wrap", cwd: repo, gitBranch: "feat/gift-wrap",
  isSidechain: false, uuid: `gw${i}`, requestId: `gwr${i}`, message: { id: `gwm${i}`, model: "demo-model", role: "assistant", content: [{ type: "text" }], usage: { input_tokens: 0, output_tokens: 100000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } },
})).join("\n") + "\n");

function cli(today, ...args) {
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd: repo, encoding: "utf8", env: { ...process.env, AIKYU_BETS_TODAY: today, AIKYU_HOME: home, AIKYU_BETS_TRANSCRIPTS: tx, AIKYU_BETS_NO_CACHE: "1" } });
  if (r.status !== 0) throw new Error(`${args.join(" ")}\n${r.stdout}${r.stderr}`);
  return r.stdout;
}

function effort(id, cost, minutes, sessions) {
  const p = join(repo, ".bets", "bets", `${id}.yaml`);
  const bet = YAML.parse(readFileSync(p, "utf8"));
  const per = (x) => Math.round((x / sessions) * 100) / 100;
  for (let i = 0; i < sessions; i++) {
    const day = bet.created_at.slice(0, 10);
    bet.effort.sessions[`demo-${id}-${i + 1}`] = {
      calls: 40, input_tokens: 9000, output_tokens: Math.round(cost * 9000 / sessions), cache_write_tokens: 120000, cache_read_tokens: Math.round(cost * 180000 / sessions),
      cost_usd: per(cost), active_minutes: per(minutes), first: `${day}T10:00:00.000Z`, last: `${day}T12:00:00.000Z`, models: ["demo-model"], unpriced_models: [],
    };
  }
  bet.effort.updated_at = `${bet.created_at.slice(0, 10)}T18:00:00.000Z`;
  writeFileSync(p, YAML.stringify(bet, { lineWidth: 100 }));
}

cli("2026-08-01", "init", "--owner", "sam");
// The demo's made-up model, priced like a large model ($20 per million output tokens).
const pricingPath = join(repo, ".bets", "pricing.yaml");
const pricing = YAML.parse(readFileSync(pricingPath, "utf8"));
pricing.models["demo-model"] = { input: 4, output: 20, cache_write_5m: 5, cache_write_1h: 8, cache_read: 0.4 };
writeFileSync(pricingPath, YAML.stringify(pricing));
const ok = ["--policy-ok", "consent,regulated-claims"];

// [id, title, hypothesis, metric, threshold, kill, guardrail, limit, p, open, live, review, readings, decision, why, cost, minutes, sessions]
const bets = [
  ["bulk-send", "Send one card to a whole team", "Managers who can send to a whole team at once will send more cards.", "cards_per_sender_30d", 3, 1.5, "unsubscribe_rate", 0.02, 0.7,
    "2026-08-03", "2026-08-08", "2026-09-01", [[3.6, 820, 2.4], [0.011, 820]], "keep", "Clear win and unsubscribes stayed flat.", 18.4, 142, 4],
  ["ai-message-draft", "Draft the card message with AI", "Senders stuck on a blank card will finish more cards if we draft a message for them.", "card_completion_rate", 0.6, 0.45, "avg_message_chars", 60, 0.8,
    "2026-08-05", "2026-08-12", "2026-09-05", [[0.63, 1410, 0.52], [41, 1410]], "iterate", "More cards finished, but they got generic. Fix the drafts before keeping.", 31.7, 260, 6, "increase"],
  ["confetti", "Confetti when a card is opened", "A celebration animation will make recipients reply more often.", "reply_rate_7d", 0.2, 0.12, "load_time_p75_s", 2.5, 0.6,
    "2026-08-10", "2026-08-14", "2026-09-07", [[0.11, 950, 0.12], [2.1, 950]], "kill", "No lift, and it was a guess dressed as a feature.", 6.2, 48, 2],
  ["group-gifts", "Chip in for a group gift", "Letting a group pool money for a gift card will raise revenue per card.", "gift_attach_rate", 0.08, 0.03, "refund_rate", 0.05, 0.4,
    "2026-08-18", "2026-08-25", "2026-09-22", [[0.035, 640, 0.0], [0.03, 120]], "kill", "Barely used and payments support cost was real.", 64.9, 510, 11],
  ["reminders", "Birthday reminders", "A reminder 3 days before a teammate's birthday will raise cards sent.", "cards_per_sender_30d", 3.2, 2, "unsubscribe_rate", 0.02, 0.75,
    "2026-09-02", "2026-09-06", "2026-10-01", [[3.5, 1100, 2.9], [0.034, 1100]], "iterate", "Works, but too many people unsubscribed. Make reminders opt-in.", 12.3, 95, 3],
  ["dark-mode", "Dark mode", "Dark mode will raise weekly active senders.", "weekly_active_senders", 900, 700, "crash_rate", 0.01, 0.3,
    "2026-09-08", "2026-09-10", "2026-10-05", [[880, 4000, 870], [0.004, 4000]], "iterate", "Flat. People asked for it, but it doesn't change behaviour. Leave it in, stop investing.", 9.8, 70, 2],
  ["slack-share", "Share a card to Slack", "Cards shared to Slack will bring in new senders.", "new_senders_from_share_30d", 40, 10, "spam_reports", 3, 0.55,
    "2026-09-15", "2026-09-20", "2026-10-15", [[46, 46, 0], [1, 46]], null],
  ["video-cards", "Record a video card", "A short video will make cards feel more personal and raise replies.", "reply_rate_7d", 0.2, 0.12, "upload_fail_rate", 0.05, 0.65,
    "2026-10-20", null, "2026-12-20", [], null],
];

// What each builder believed and why, in their own words (synthetic), and whether it held.
// [why, evidence, pre-mortem, sharpened, held at decision]
const WHY = {
  "bulk-send": ["Managers keep asking support how to thank a whole team at once.", "observed", "Managers send one generic card instead of several personal ones.", true, "held"],
  "ai-message-draft": ["Half of the cards people start are abandoned at the message step.", "observed", "Drafts sound generic and recipients notice.", false, "partly"],
  confetti: ["Celebration makes people feel good, and people who feel good reply.", "assumed", null, false, "wrong"],
  "group-gifts": ["A few customers asked whether they could add a gift card.", "observed", "Paying together is too much friction for a thank-you.", true, "wrong"],
  reminders: ["People forget birthdays, so a nudge means more cards.", "assumed", "Too many reminders and people unsubscribe.", false, "partly"],
  "dark-mode": ["It is the most-voted request on our feedback board.", "observed", null, false, "wrong"],
  "slack-share": ["Teams already paste screenshots of cards into Slack.", "observed", "Shares get seen but nobody clicks through.", false, null],
  "video-cards": ["A video feels more personal than text.", "assumed", "People don't like being on camera at work.", true, null],
};
const CHALLENGES = {
  "bulk-send": ["Bulk sends often replace personal notes rather than add to them; watch cards per recipient, not just per sender."],
  "group-gifts": ["Group payment features usually see low completion: each extra payer is a drop-off point.", "Gift cards add refunds and support load that a thank-you app may not want."],
  "video-cards": ["Workplace video features tend to have low recording rates because people dislike being on camera.", "Upload failures on mobile networks are a common reason video features get pulled."],
};

const AI = { "bulk-send": 0.55, "ai-message-draft": 0.45, confetti: 0.25, "group-gifts": 0.2, reminders: 0.5, "dark-mode": 0.25, "slack-share": 0.4, "video-cards": 0.45 };

// Each feature ships as a merged branch, so its feature record has real commits and files.
function ship(id, title, opened, live, lines) {
  git(["checkout", "-qb", `feat/${id}`], `${opened}T12:00:00Z`);
  mkdirSync(join(repo, "src"), { recursive: true });
  writeFileSync(join(repo, "src", `${id}.ts`), `// ${title}\n`.repeat(lines));
  git(["add", "src"], `${opened}T12:00:00Z`);
  git(["commit", "-qm", `${title}\n\nCo-Authored-By: Claude <noreply@anthropic.com>`], `${opened}T12:00:00Z`);
  git(["checkout", "-q", "main"], `${live}T12:00:00Z`);
  git(["merge", "-q", "--no-ff", `feat/${id}`, "-m", `Merge branch 'feat/${id}'`], `${live}T12:00:00Z`);
}

for (const [id, title, hyp, metric, threshold, kill, guard, limit, p, opened, live, review, readings, decision, why, cost, minutes, sessions, gdir] of bets) {
  const [reason, evidence, premortem, sharpened] = WHY[id];
  const reasonArgs = ["--why", reason, "--evidence", evidence, ...(premortem ? ["--premortem", premortem] : []), ...(sharpened ? ["--sharpened"] : []), ...(CHALLENGES[id] ?? []).flatMap((c) => ["--challenge", c])];
  cli(opened, "open", "--id", id, "--title", title, "--hypothesis", hyp, ...reasonArgs, "--metric", metric, "--threshold", String(threshold), "--kill-at", String(kill),
    "--guardrail", guard, "--limit", String(limit), "--guardrail-direction", gdir ?? "decrease", "--review", review, "--p", String(p), "--branch", `feat/${id}`, ...ok,
    "--kind", metric.includes("_per_") ? "mean" : threshold >= 1 ? "count" : "rate",
    "--guardrail-kind", limit >= 1 ? "mean" : "rate");
  // Synthetic blind AI forecast, sealed before launch.
  cli(opened, "ai-predict", id, "--p", String(AI[id]), "--model", "demo-model", "--why", "Synthetic demo forecast.");
  if (cost) effort(id, cost, minutes, sessions);
  if (!live) continue;
  ship(id, title, opened, live, Math.round(cost * 9));
  cli(live, "live", id, "--date", live, "--flag", id);
  if (!readings.length) continue;
  const [[v, n, base], [gv, gn]] = readings;
  cli(review, "record", id, "--metric", metric, "--value", String(v), "--n", String(n), "--baseline", String(base), "--method", "flag_comparison", "--source", "demo (synthetic)");
  cli(review, "record", id, "--metric", guard, "--value", String(gv), "--n", String(gn), "--method", "flag_comparison", "--source", "demo (synthetic)");
  cli(review, "review", id);
  if (decision) cli(review, "decide", id, decision, "--why", why, "--by", "sam", "--reasoning", WHY[id][4]);
  else cli(review, "decide", id, "extend", "--review", "2026-11-15", "--why", "Only 46 new senders; give it until mid-November.", "--by", "sam");
}
effort("slack-share", 14.1, 120, 3);
effort("video-cards", 22.5, 180, 4);
cli("2026-11-20", "note", "slack-share", "Two customers asked for Teams sharing instead of Slack.");

// Backfill: review a feature that shipped before bets, from git history plus the transcripts left.
console.log(cli("2026-12-01", "history", "--days", "365"));
cli("2026-12-01", "open", "--retro", "--id", "gift-wrap", "--from", "branch:feat/gift-wrap", "--title", "Animated gift wrap",
  "--hypothesis", "An unwrap animation makes getting a card feel special, so more recipients reply.",
  "--metric", "reply_rate_7d", "--threshold", "0.2", "--kill-at", "0.12", "--guardrail", "load_time_p75_s", "--guardrail-kind", "mean", "--limit", "2.5", ...ok);
cli("2026-12-01", "record", "gift-wrap", "--metric", "reply_rate_7d", "--value", "0.11", "--n", "900", "--baseline", "0.12", "--method", "before_after", "--from", "2026-11-01", "--source", "demo (synthetic)");
cli("2026-12-01", "record", "gift-wrap", "--metric", "load_time_p75_s", "--value", "2.9", "--n", "900", "--method", "before_after", "--from", "2026-11-01", "--source", "demo (synthetic)");
cli("2026-12-01", "review", "gift-wrap");
cli("2026-12-01", "decide", "gift-wrap", "kill", "--why", "Cards open slower and nobody replies more. It was fun to build.", "--by", "sam");

// Feature records for everything that shipped (the plain template; in Claude Code the skill writes them).
for (const id of [...bets.filter((b) => b[10]).map((b) => b[0]), "gift-wrap"]) cli("2026-12-03", "doc", id, "--template");

const out = join(here, ".bets");
rmSync(out, { recursive: true, force: true });
cpSync(join(repo, ".bets"), out, { recursive: true });
writeFileSync(join(here, "report.md"), cli("2026-12-03", "report"));
cli("2026-12-03", "report", "--out", join(here, "report.html"));
console.log(cli("2026-12-03", "list"));
console.log(readFileSync(join(here, "report.md"), "utf8"));
