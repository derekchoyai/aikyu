import { test } from "node:test";
import assert from "node:assert/strict";
import { binomUpperTail, detectableLift, hitChance, isDemandHit, liftOf, plan } from "../src/demand/demand.js";
import { evaluate, recommend } from "../src/review/evaluate.js";
import { buildReport } from "../src/report/calibration.js";
import { validateBet } from "../src/model/validate.js";
import type { Bet } from "../src/model/types.js";
import { makeBet } from "./helpers.js";

test("lift: signups per dollar against the control, with an exact one-sided p and a Wilson interval", () => {
  // Feature 22 signups on $150, control 8 on $150. Lift = (22/150)/(8/150) = 2.75.
  // Feature share of 30 signups = 22/30; Wilson 95% = [0.5555, 0.8582] → lift [1.2498, 6.0509].
  // P(X >= 22 | Binomial(30, 1/2)) = 0.00806. (Each figure checked by hand in Python.)
  const l = liftOf({ signups: 22, spend_usd: 150 }, { signups: 8, spend_usd: 150 });
  assert.deepEqual([l.lift, l.low, l.high, l.p_value, l.signups, l.spend_usd], [2.75, 1.25, 6.051, 0.008, 30, 300]);
  assert.deepEqual(l.cost_per_signup, { feature: 6.82, control: 18.75 });
  // 12 vs 8: a 1.5× lift that can't be told from the control (interval starts at 0.63×, p = 0.252).
  const m = liftOf({ signups: 12, spend_usd: 150 }, { signups: 8, spend_usd: 150 });
  assert.deepEqual([m.lift, m.low, m.p_value], [1.5, 0.63, 0.252]);
  // Unequal spend is allowed for: 20 per $100 against 10 per $200 is 4×.
  assert.equal(liftOf({ signups: 20, spend_usd: 100 }, { signups: 10, spend_usd: 200 }).lift, 4);
  assert.throws(() => liftOf({ signups: 5, spend_usd: 100 }, { signups: 0, spend_usd: 100 }), /control got no signups/);
  assert.ok(Math.abs(binomUpperTail(22, 30, 0.5) - 0.0080624) < 1e-6);
});

test("a hit needs the bar AND an interval above 1×", () => {
  assert.equal(isDemandHit(22, 8, 150, 150, 2), true);
  assert.equal(isDemandHit(22, 8, 150, 150, 3), false, "2.75× is under a 3× bar");
  assert.equal(isDemandHit(12, 8, 150, 150, 1.5), false, "meets 1.5× but the interval starts at 0.63×");
  assert.equal(isDemandHit(3, 0, 150, 150, 1.5), false);
});

test("the planner uses the same rule, exactly (checked against a 200,000-run simulation)", () => {
  // $10 per signup, bar 1.5×, real lift 2×, $150 per arm: simulated 0.6149, exact 0.6155.
  assert.ok(Math.abs(hitChance({ control_cpa: 10, lift: 2, bar: 1.5, spend_per_arm: 150 }) - 0.6155) < 0.001);
  // A real lift right at the bar is a coin flip, however much you spend (simulated 0.4984).
  assert.ok(Math.abs(hitChance({ control_cpa: 10, lift: 1.5, bar: 1.5, spend_per_arm: 400 }) - 0.4937) < 0.001);
  const p = plan({ control_cpa: 10, lift: 3, bar: 1.5 })!;
  assert.equal(p.total_usd, 145.94);
  assert.ok(hitChance({ control_cpa: 10, lift: 3, bar: 1.5, spend_per_arm: p.spend_per_arm_usd }) >= 0.8 - 1e-6);
  assert.ok(hitChance({ control_cpa: 10, lift: 3, bar: 1.5, spend_per_arm: p.spend_per_arm_usd * 0.95 }) < 0.8);
  assert.equal(plan({ control_cpa: 10, lift: 1.5, bar: 1.5 }), null, "a lift at the bar can't reach 80%");
  // $300 at $10 a signup with a 1.5× bar reliably catches about 2.29× and up.
  const d = detectableLift({ control_cpa: 10, total_usd: 300, bar: 1.5 })!;
  assert.equal(d, 2.29);
  assert.ok(Math.abs(plan({ control_cpa: 10, lift: d, bar: 1.5 })!.total_usd - 300) < 3);
  assert.equal(detectableLift({ control_cpa: 10, total_usd: 20, bar: 1.5 }), null);
});

function demandBet(over: Partial<Bet> & { readings?: NonNullable<Bet["demand"]>["readings"] } = {}): Bet {
  const { readings = [], ...rest } = over;
  const bet = makeBet({
    stage: "demand", live_at: "2026-11-01", window_days: 7,
    primary_metric: { name: "signups_per_dollar_vs_control", kind: "custom", direction: "increase", threshold: 2, kill_threshold: 1 },
    guardrail: { name: "ad_spend_usd", kind: "custom", direction: "decrease", limit: 330 },
    demand: { control: "Send a thank-you card in a minute", budget_usd: 300, plan: null, readings },
    ...rest,
  });
  const r = readings.at(-1);
  if (r) {
    const l = liftOf(r.feature, r.control);
    const w = { from: "2026-11-01", to: "2026-11-08" };
    bet.evidence.push({ metric: "signups_per_dollar_vs_control", value: l.lift, baseline: 1, n: l.signups, method: "ad_test", window: w, caveats: [], source: "t", fetched_at: "2026-11-08T00:00:00Z" });
    bet.evidence.push({ metric: "ad_spend_usd", value: l.spend_usd, baseline: null, n: l.signups, method: "ad_test", window: w, caveats: [], source: "t", fetched_at: "2026-11-08T00:00:00Z" });
  }
  return bet;
}
const arm = (signups: number, spend_usd: number) => ({ signups, spend_usd, visitors: null });
const reading = (f: [number, number], c: [number, number]) => ({ at: "2026-11-08T00:00:00Z", from: "2026-11-01", to: "2026-11-08", feature: arm(...f), control: arm(...c), source: "t" });
const policy = { min_sample: 100, max_extends_without_force: 1 };

test("a demand test is read once its budget is spent, by the pre-set rule", () => {
  const on = "2026-11-09";
  // Half the budget spent: not over yet, however good it looks.
  const early = evaluate(demandBet({ readings: [reading([22, 75], [4, 75])] }), policy, on);
  assert.equal(early.outcome, "inconclusive");
  assert.match(early.reasons.join(" "), /Only \$150 of the \$300 ad budget is spent/);
  // Spent: 2.75× with the interval above 1× clears a 2× bar. n = 30 signups is fine: min_sample doesn't apply.
  const hit = evaluate(demandBet({ readings: [reading([22, 150], [8, 150])] }), policy, on);
  assert.equal(hit.outcome, "hit");
  assert.match(hit.caveats.join(" "), /The lift is 2\.75× \(95% interval 1\.25× to 6\.051×; one-sided p = 0\.008\)/);
  // Reaches the bar but can't be told apart from the control: inconclusive, not a hit.
  const noisy = evaluate(demandBet({ readings: [reading([4, 150], [1, 150])] }), policy, on);
  assert.equal(noisy.outcome, "inconclusive");
  assert.match(noisy.reasons.join(" "), /can't be told apart from the control/);
  // Below the control: miss, and the kill line (1×) is crossed, so don't build it.
  const worse = demandBet({ readings: [reading([6, 150], [10, 150])] });
  const ev = evaluate(worse, policy, on);
  assert.equal(ev.outcome, "miss");
  assert.equal(recommend(worse, ev, policy).value, "kill");
  // Overspending the budget by more than 10% is a guardrail breach.
  assert.equal(evaluate(demandBet({ readings: [reading([22, 200], [8, 200])] }), policy, on).outcome, "guardrail_breach");
});

test("demand bets validate, and the report asks whether demand predicted the built feature", () => {
  assert.throws(() => validateBet(JSON.parse(JSON.stringify(demandBet({ primary_metric: { name: "x", kind: "custom", direction: "increase", threshold: 1, kill_threshold: 1 } })))), /lift over the control/);
  assert.throws(() => validateBet(JSON.parse(JSON.stringify(makeBet({ demand: { control: "c", budget_usd: 1, plan: null, readings: [] } })))), /only for bets with stage: demand/);
  const reviewed = (b: Bet, outcome: "hit" | "miss"): Bet => ({ ...b, reviews: [{ at: "2026-11-09T00:00:00Z", due: "2026-11-09", outcome, recommendation: outcome === "hit" ? "keep" : "kill", file: "r.md" } as Bet["reviews"][number]] });
  const d1 = reviewed(demandBet({ id: "d1", readings: [reading([22, 150], [8, 150])] }), "hit");
  const d2 = reviewed(demandBet({ id: "d2", readings: [reading([6, 150], [10, 150])] }), "miss");
  const keep: NonNullable<Bet["decision"]> = { value: "keep", why: "w", by: "sam", at: "2026-11-10T00:00:00Z", human_hours: null, recommendation: "keep", reasoning_held: null };
  const d1Kept = { ...d1, decision: keep, decided_at: keep.at, status: "decided" as const };
  const b1 = reviewed(makeBet({ id: "b1", links: { branches: [], sessions: [], flag: null, experiment: null, follows: "d1" } }), "hit");
  const b2 = reviewed(makeBet({ id: "b2", links: { branches: [], sessions: [], flag: null, experiment: null, follows: "d2" } }), "hit");
  const b1Kept = { ...b1, decision: keep, decided_at: keep.at, status: "decided" as const };
  const r = buildReport([d1Kept, d2, b1Kept, b2], { today: "2026-12-01" });
  assert.deepEqual([r.demand.tests, r.demand.resolved, r.demand.hits, r.demand.ad_spend_usd], [2, 2, 1, 600]);
  assert.deepEqual(r.demand.followed, { pairs: 2, demand_hit_build_hit: 1, demand_hit_build_miss: 0, demand_miss_build_hit: 1, demand_miss_build_miss: 0 });
  // The demand test's "keep" means "build it": only b1 counts as a kept feature. All-in = (0 agent + $600 ads) / 1.
  assert.equal(r.decided.keep, 1);
  assert.equal(r.demand.all_in_cost_per_kept_usd, 600);
  assert.deepEqual(r.records.missing.sort(), ["b1", "b2"], "nothing is built in a demand test, so it needs no feature record");
});
