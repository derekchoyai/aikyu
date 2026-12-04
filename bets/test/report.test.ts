import { test } from "node:test";
import assert from "node:assert/strict";
import { brier, buildReport, median } from "../src/report/calibration.js";
import { renderReport } from "../src/report/render.js";
import type { Bet, Outcome } from "../src/model/types.js";
import { makeBet } from "./helpers.js";

const sess = (cost: number) => ({ s: { calls: 1, input_tokens: 0, output_tokens: 0, cache_write_tokens: 0, cache_read_tokens: 0, cost_usd: cost, active_minutes: 0, first: "2026-11-02T00:00:00Z", last: "2026-11-02T00:00:00Z", models: [], unpriced_models: [] } });

function resolved(id: string, p: number, outcome: Outcome, decision: "keep" | "iterate" | "kill", rec: "keep" | "iterate" | "kill", cost: number, decidedOn: string, reviewedOn = "2026-11-30"): Bet {
  return makeBet({
    id, prediction: p, status: "decided", review_date: "2026-11-30",
    reviews: [{ at: `${reviewedOn}T10:00:00Z`, due: "2026-11-30", outcome, reasons: [], recommendation: rec, recommendation_reasons: [], file: "" }],
    decision: { value: decision, why: "w", by: "derek", at: `${decidedOn}T10:00:00Z`, human_hours: null, recommendation: rec },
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
