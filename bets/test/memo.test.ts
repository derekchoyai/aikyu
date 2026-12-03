import { test } from "node:test";
import assert from "node:assert/strict";
import { checkMemoNumbers, templateMemo } from "../src/review/memo.js";
import { evaluate, recommend } from "../src/review/evaluate.js";
import { totals } from "../src/effort/rollup.js";
import { makeBet, reading } from "./helpers.js";

const facts = { inputs: { primary: { value: 0.182, threshold: 0.25, n: 412, baseline: 0.12 } }, effort: { cost_usd: 14.2731, active_minutes: 96.4 }, prediction: 0.6 };

test("a memo that cites only provided numbers passes", () => {
  const memo = "The thank-you rate reached 18.2% against a 25% target (baseline 12%, n = 412). The agent cost $14.27 over 96 active minutes. You predicted 60%. Two reasons:";
  assert.deepEqual(checkMemoNumbers(memo, facts), []);
});

test("an invented number is caught", () => {
  const memo = "The rate reached 18.2%, up 52% on last month, from 900 users.";
  assert.deepEqual(checkMemoNumbers(memo, facts), ["52%", "900"]);
});

test("dates and bet ids are not treated as claims", () => {
  assert.deepEqual(checkMemoNumbers("Review lfa-reactions-v2 on 2027-01-15.", facts), []);
});

test("the template memo is itself number-clean (stub model check)", () => {
  const bet = makeBet({ evidence: [reading("conv", 0.18, 412, 0.12), reading("harm", 0.05, 300)] });
  const ev = evaluate(bet, { min_sample: 100 }, "2026-11-30");
  const rec = recommend(bet, ev, { max_extends_without_force: 1 });
  const effort = totals({});
  const memo = templateMemo(bet, ev, rec, effort, null);
  assert.match(memo, /Recommendation: iterate/);
  const f = { inputs: ev.inputs, reasons: ev.reasons, caveats: ev.caveats, effort, prediction: bet.prediction, kill_rule: bet.kill_rule, window_days: bet.window_days };
  assert.deepEqual(checkMemoNumbers(memo, f), []);
});
