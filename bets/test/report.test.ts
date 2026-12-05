import { test } from "node:test";
import assert from "node:assert/strict";
import { brier, buildReport, median, vsAi } from "../src/report/calibration.js";
import { renderReport } from "../src/report/render.js";
import type { Bet, Outcome } from "../src/model/types.js";
import { makeBet } from "./helpers.js";

const sess = (cost: number) => ({ s: { calls: 1, input_tokens: 0, output_tokens: 0, cache_write_tokens: 0, cache_read_tokens: 0, cost_usd: cost, active_minutes: 0, first: "2026-11-02T00:00:00Z", last: "2026-11-02T00:00:00Z", models: [], unpriced_models: [] } });

function resolved(id: string, p: number, outcome: Outcome, decision: "keep" | "iterate" | "kill", rec: "keep" | "iterate" | "kill", cost: number, decidedOn: string, reviewedOn = "2026-11-30"): Bet {
  return makeBet({
    id, prediction: p, status: "decided", review_date: "2026-11-30",
    reviews: [{ at: `${reviewedOn}T10:00:00Z`, due: "2026-11-30", outcome, reasons: [], recommendation: rec, recommendation_reasons: [], file: "" }],
    decision: { value: decision, why: "w", by: "derek", at: `${decidedOn}T10:00:00Z`, human_hours: null, recommendation: rec, reasoning_held: null },
    decided_at: `${decidedOn}T10:00:00Z`, effort: { updated_at: null, sessions: sess(cost) },
  });
}

// Worked example, by hand:
//   a: p 0.8, hit  → (0.8-1)^2 = 0.04
//   b: p 0.6, miss → (0.6-0)^2 = 0.36
//   c: p 0.3, miss → (0.3-0)^2 = 0.09
//   d: p 0.9, hit  → (0.9-1)^2 = 0.01
//   Brier = (0.04+0.36+0.09+0.01)/4 = 0.125. Hit rate 2/4 = 0.5. Mean p = 0.65, overconfidence +0.15.
//   Base-rate reference 0.5 × 0.5 = 0.25.
//   Costs 10 + 20 + 30 + 40 + 5 (open bet) = 105; kept = a, d → cost per kept 52.5; killed = b, c → 50.
const bets = [
  resolved("a", 0.8, "hit", "keep", "keep", 10, "2026-12-01"),
  resolved("b", 0.6, "miss", "kill", "kill", 20, "2026-12-03"),
  resolved("c", 0.3, "miss", "kill", "iterate", 30, "2026-12-05", "2026-12-10"),
  resolved("d", 0.9, "guardrail_breach", "keep", "iterate", 40, "2026-12-02"),
  makeBet({ id: "e", review_date: "2026-11-01", effort: { updated_at: null, sessions: sess(5) } }),
];
bets[3]!.reviews[0]!.outcome = "hit";

test("Brier score matches the hand-worked example", () => {
  assert.equal(brier([{ p: 0.8, hit: true }, { p: 0.6, hit: false }, { p: 0.3, hit: false }, { p: 0.9, hit: true }]), 0.125);
});

test("report formulas match the worked example", () => {
  const r = buildReport(bets, { today: "2026-12-12" });
  assert.equal(r.resolved, 4);
  assert.equal(r.hit_rate, 0.5);
  assert.equal(r.brier, 0.125);
  assert.equal(r.brier_base_rate_reference, 0.25);
  assert.equal(r.overconfidence, 0.15);
  assert.deepEqual(r.buckets.map((b) => [b.n, b.mean_prediction, b.hit_rate]), [[1, 0.3, 0], [1, 0.6, 0], [2, 0.85, 1]]);
  assert.equal(r.total_agent_cost_usd, 105);
  assert.equal(r.cost_per_kept_bet_usd, 52.5);
  assert.equal(r.spend_on_killed_usd, 50);
  assert.equal(r.median_days_to_decision, 2.5); // 1, 3, 5, 2 days
  assert.deepEqual(r.review_discipline, { reviews: 4, on_time: 3, share: 0.75, overdue: ["e"] });
  assert.deepEqual(r.decision_agreement, { decisions: 4, matched: 2, share: 0.5 });
  assert.equal(r.early_signal, true);
});

test("inconclusive bets are counted separately, not as misses", () => {
  const inc = makeBet({ id: "f", reviews: [{ at: "2026-11-30T00:00:00Z", due: "2026-11-30", outcome: "inconclusive", reasons: [], recommendation: "extend", recommendation_reasons: [], file: "" }] });
  const r = buildReport([...bets, inc], { today: "2026-12-12" });
  assert.equal(r.resolved, 4);
  assert.equal(r.inconclusive, 1);
});

test("owner and since filters", () => {
  const other = makeBet({ id: "g", owner: "sam", created_at: "2026-12-01T00:00:00Z" });
  assert.equal(buildReport([...bets, other], { today: "2026-12-12", owner: "sam" }).bets, 1);
  assert.equal(buildReport([...bets, other], { today: "2026-12-12", since: "2026-11-15" }).bets, 1);
});

test("median", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([]), null);
});

test("rendered report shows sample sizes and the early-signal warning", () => {
  const md = renderReport(buildReport(bets, { today: "2026-12-12" }));
  assert.match(md, /Fewer than 10 resolved bets/);
  assert.match(md, /\(n=4\)/);
  assert.match(md, /does not change any AIKyu AI-Q score/);
});

// You vs the AI, by hand, on the same four bets with blind AI forecasts 0.5, 0.3, 0.2, 0.6:
//   AI Brier = (0.25 + 0.09 + 0.04 + 0.16) / 4 = 0.135; yours = 0.125.
//   Closer per bet: a you (0.2 vs 0.5), b AI (0.6 vs 0.3), c AI (0.3 vs 0.2), d you (0.1 vs 0.4).
test("you vs the AI matches the hand-worked example", () => {
  const ai = { a: 0.5, b: 0.3, c: 0.2, d: 0.6 } as Record<string, number>;
  const withAi = bets.map((b) => (ai[b.id] ? { ...b, ai_prediction: { p: ai[b.id]!, model: "model-x", rationale: null, at: "2026-11-01T00:00:00Z" } } : b));
  const r = buildReport(withAi, { today: "2026-12-12" });
  assert.deepEqual(r.vs_ai, { paired: 4, your_brier: 0.125, ai_brier: 0.135, you_closer: 2, ai_closer: 2, ties: 0, by_model: [{ model: "model-x", n: 4, brier: 0.135 }] });
  assert.match(renderReport(r), /## You vs the AI/);
});

test("vs AI: ties, unpaired bets ignored, models split", () => {
  const v = vsAi([
    { prediction: 0.7, ai: { p: 0.7, model: "m1" }, hit: true },
    { prediction: 0.4, ai: { p: 0.8, model: "m2" }, hit: false },
    { prediction: 0.9, ai: null, hit: true },
  ]);
  assert.equal(v.paired, 2);
  assert.equal(v.ties, 1);
  assert.equal(v.you_closer, 1);
  assert.deepEqual(v.by_model.map((m) => m.model), ["m1", "m2"]);
});

test("no AI section without paired bets", () => {
  assert.doesNotMatch(renderReport(buildReport(bets, { today: "2026-12-12" })), /You vs the AI/);
});

test("HTML report: self-contained, escapes titles, never shows a sealed AI forecast", async () => {
  const { renderHtml } = await import("../src/report/html.js");
  const sealed = makeBet({ id: "s", title: "<img src=x onerror=alert(1)>", ai_prediction: { p: 0.123, model: "model-z", rationale: null, at: "2026-11-01T00:00:00Z" }, effort: { updated_at: null, sessions: sess(7) } });
  const r = buildReport([...bets, sealed], { today: "2026-12-10" });
  assert.equal(r.rows.find((x) => x.id === "s")!.ai_prediction, null);
  assert.equal(r.rows.find((x) => x.id === "s")!.ai_sealed, true);
  const html = renderHtml(r, { version: "test" });
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.doesNotMatch(html, /12%|0\.123|model-z/);
  assert.doesNotMatch(html, /<script[^>]+src=|<link |@import|url\(/);
  assert.match(html, /Content-Security-Policy/);
  // Every chart has a table twin.
  assert.equal((html.match(/<details class="table-view">/g) ?? []).length, 3);
});

test("retro bets count toward cost but never toward calibration", () => {
  const retro = resolved("r", 0.5, "miss", "kill", "kill", 100, "2026-12-04");
  retro.origin = "retro";
  retro.prediction = null;
  retro.retro = { units: ["branch:feat/r"], shipped_at: "2026-06-01", lines_changed: 400, ai_marked: true, estimate: { cost_usd: 8, low_usd: 6, high_usd: 12, basis: "b" } };
  const r = buildReport([...bets, retro], { today: "2026-12-10" });
  assert.equal(r.resolved, 4);
  assert.equal(r.brier, 0.125);
  assert.equal(r.total_agent_cost_usd, 205);
  assert.equal(r.spend_on_killed_usd, 150);
  assert.deepEqual(r.retro, { bets: 1, measured_cost_usd: 100, estimated_cost_usd: 8, estimated_low_usd: 6, estimated_high_usd: 12 });
  assert.match(renderReport(r), /1 retro bet\(s\).*\$100\.00 measured, plus an estimated \$8\.00 \(range \$6\.00 to \$12\.00\)/);
});

test("reasons: hit rate by evidence and sharpening, and the reasoning check", () => {
  // Worked example:
  //   o1 observed, sharpened, p 0.8, hit,  reason held
  //   o2 observed,            p 0.6, miss, reason wrong
  //   a1 assumed,  sharpened, p 0.7, miss, reason held     (a sound call that didn't land)
  //   a2 assumed,             p 0.4, hit,  reason wrong    (lucky)
  //   observed: hit rate 1/2, Brier ((0.8-1)^2 + 0.6^2)/2 = (0.04+0.36)/2 = 0.2
  //   assumed:  hit rate 1/2, Brier (0.7^2 + (0.4-1)^2)/2 = (0.49+0.36)/2 = 0.425
  //   sharpened (o1, a1): Brier (0.04+0.49)/2 = 0.265; not sharpened (o2, a2): (0.36+0.36)/2 = 0.36
  const mk = (id: string, ev: "observed" | "assumed", sharp: boolean, p: number, outcome: Outcome, held: "held" | "wrong") => {
    const b = resolved(id, p, outcome, "keep", "keep", 1, "2026-12-01");
    b.reasoning = { why: `why ${id}`, evidence: ev, riskiest_assumption: null, premortem: null, sharpened: sharp, ai_challenges: [] };
    b.decision!.reasoning_held = held;
    return b;
  };
  const r = buildReport([mk("o1", "observed", true, 0.8, "hit", "held"), mk("o2", "observed", false, 0.6, "miss", "wrong"), mk("a1", "assumed", true, 0.7, "miss", "held"), mk("a2", "assumed", false, 0.4, "hit", "wrong"), ...bets], { today: "2026-12-10" });
  assert.deepEqual(r.reasons.by_evidence, { observed: { n: 2, hit_rate: 0.5, brier: 0.2 }, assumed: { n: 2, hit_rate: 0.5, brier: 0.425 } });
  assert.deepEqual(r.reasons.by_sharpening, { sharpened: { n: 2, hit_rate: 0.5, brier: 0.265 }, not_sharpened: { n: 2, hit_rate: 0.5, brier: 0.36 } });
  assert.deepEqual(r.reasons.reasoning_check, { checked: 4, hit_held: 1, hit_partly: 0, hit_wrong: 1, miss_held: 1, miss_partly: 0, miss_wrong: 1 });
  assert.equal(r.reasons.without_reasoning, 4);
  assert.deepEqual(r.records, { needed: 9, written: 0, missing: ["o1", "o2", "a1", "a2", "a", "b", "c", "d", "e"] });
  const md = renderReport(r);
  assert.match(md, /## What your reasons tell you/);
  assert.match(md, /\| Observed \(you'd seen users do or ask for it\) \| 2 \| 50% \| 0\.2 \|/);
  assert.match(md, /\| Hit \| 1 \| 0 \| 1 \|/);
});
