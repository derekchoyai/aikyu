import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate, recommend, wilson } from "../src/review/evaluate.js";
import type { Bet, Evidence } from "../src/model/types.js";
import { makeBet, reading } from "./helpers.js";

const policy = { min_sample: 100, max_extends_without_force: 1 };
const ON = "2026-11-30"; // live 2026-11-05 + 21 days = window ends 2026-11-26
const tolGuard = { name: "len", kind: "mean" as const, direction: "increase" as const, tolerance: 0.1 };

const cases: { name: string; bet?: Partial<Bet>; ev: Evidence[]; on?: string; outcome: string; rec: string | null; why?: RegExp }[] = [
  { name: "hit", ev: [reading("conv", 0.3, 500), reading("harm", 0.1, 500)], outcome: "hit", rec: "keep" },
  { name: "hit exactly at threshold", ev: [reading("conv", 0.25, 500), reading("harm", 0.2, 500)], outcome: "hit", rec: "keep" },
  { name: "miss above kill line → iterate", ev: [reading("conv", 0.2, 500), reading("harm", 0.1, 500)], outcome: "miss", rec: "iterate" },
  { name: "miss below kill line → kill", ev: [reading("conv", 0.1, 500), reading("harm", 0.1, 500)], outcome: "miss", rec: "kill" },
  { name: "guardrail limit breached beats a hit", ev: [reading("conv", 0.4, 500), reading("harm", 0.25, 500)], outcome: "guardrail_breach", rec: "iterate", why: /past its limit/ },
  { name: "guardrail breach plus kill line → kill", ev: [reading("conv", 0.1, 500), reading("harm", 0.25, 500)], outcome: "guardrail_breach", rec: "kill" },
  { name: "tolerance breach (increase guardrail dropped 20%)", bet: { guardrail: tolGuard }, ev: [reading("conv", 0.3, 500), reading("len", 80, 500, 100)], outcome: "guardrail_breach", rec: "iterate", why: /wrong way/ },
  { name: "tolerance kept (dropped 5%)", bet: { guardrail: tolGuard }, ev: [reading("conv", 0.3, 500), reading("len", 95, 500, 100)], outcome: "hit", rec: "keep" },
  { name: "decrease metric hit", bet: { primary_metric: { name: "conv", kind: "mean", direction: "decrease", threshold: 3, kill_threshold: 5 } }, ev: [reading("conv", 2.5, 500), reading("harm", 0.1, 500)], outcome: "hit", rec: "keep" },
  { name: "decrease metric past kill line", bet: { primary_metric: { name: "conv", kind: "mean", direction: "decrease", threshold: 3, kill_threshold: 5 } }, ev: [reading("conv", 6, 500), reading("harm", 0.1, 500)], outcome: "miss", rec: "kill" },
  // every inconclusive path
  { name: "not live", bet: { live_at: null }, ev: [reading("conv", 0.3, 500), reading("harm", 0.1, 500)], outcome: "inconclusive", rec: null, why: /not gone live/ },
  { name: "window not over", on: "2026-11-20", ev: [reading("conv", 0.3, 500), reading("harm", 0.1, 500)], outcome: "inconclusive", rec: null, why: /window has not ended/ },
  { name: "no primary reading", ev: [reading("harm", 0.1, 500)], outcome: "inconclusive", rec: "extend", why: /No reading for the primary/ },
  { name: "primary value null", ev: [reading("conv", null, 500), reading("harm", 0.1, 500)], outcome: "inconclusive", rec: "extend" },
  { name: "primary sample too small", ev: [reading("conv", 0.9, 40), reading("harm", 0.1, 500)], outcome: "inconclusive", rec: "extend", why: /below the minimum/ },
  { name: "primary n unknown", ev: [reading("conv", 0.9, null), reading("harm", 0.1, 500)], outcome: "inconclusive", rec: "extend" },
  { name: "no guardrail reading", ev: [reading("conv", 0.3, 500)], outcome: "inconclusive", rec: "extend", why: /guardrail/ },
  { name: "guardrail sample too small", ev: [reading("conv", 0.3, 500), reading("harm", 0.1, 10)], outcome: "inconclusive", rec: "extend" },
  { name: "tolerance without baseline", bet: { guardrail: tolGuard }, ev: [reading("conv", 0.3, 500), reading("len", 95, 500)], outcome: "inconclusive", rec: "extend", why: /no usable baseline/ },
  { name: "inconclusive after an extension → iterate", bet: { extends: 1 }, ev: [reading("conv", 0.3, 20), reading("harm", 0.1, 20)], outcome: "inconclusive", rec: "iterate", why: /below the minimum/ },
];

for (const c of cases) {
  test(`evaluate: ${c.name}`, () => {
    const bet = makeBet({ ...c.bet, evidence: c.ev });
    const ev = evaluate(bet, policy, c.on ?? ON);
    assert.equal(ev.outcome, c.outcome, ev.reasons.join(" | "));
    assert.equal(recommend(bet, ev, policy).value, c.rec);
    if (c.why) assert.match(ev.reasons.join(" "), c.why);
  });
}

test("the latest reading for a metric wins; notes are ignored", () => {
  const note = { ...reading("conv", null, null), note: "users love it" };
  const bet = makeBet({ evidence: [reading("conv", 0.1, 500), reading("conv", 0.3, 500), note, reading("harm", 0.1, 500)] });
  assert.equal(evaluate(bet, policy, ON).outcome, "hit");
});

test("every input that produced the outcome is recorded", () => {
  const ev = evaluate(makeBet({ evidence: [reading("conv", 0.3, 500, 0.2), reading("harm", 0.1, 500)] }), policy, ON);
  assert.equal(ev.inputs.window_ends, "2026-11-26");
  assert.equal(ev.inputs.primary.baseline, 0.2);
  assert.equal(ev.inputs.min_sample, 100);
});

test("Wilson interval, and a caveat when the threshold sits inside it", () => {
  const [lo, hi] = wilson(0.3, 100);
  assert.equal(lo.toFixed(4), "0.2189");
  assert.equal(hi.toFixed(4), "0.3959");
  const ev = evaluate(makeBet({ evidence: [reading("conv", 0.3, 100), reading("harm", 0.1, 500)] }), policy, ON);
  assert.equal(ev.outcome, "hit");
  assert.match(ev.caveats.join(" "), /inside the 95% interval/);
});
