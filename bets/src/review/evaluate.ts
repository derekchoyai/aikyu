// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Deterministic outcome and recommendation. No model involved: the same inputs always give
// the same answer, and every input is written to the review file so anyone can recompute it.

import type { Bet, DecisionValue, Evidence, Outcome, Policy } from "../model/types.js";
import { wilson } from "./wilson.js";
import { DEMAND_SPENT_SHARE, adSpend, demandLift } from "../demand/bet.js";
import { isDemandHit } from "../demand/demand.js";

export function addDays(date: string, days: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Latest numeric reading for a metric (notes are ignored). */
export function latestEvidence(bet: Bet, metric: string): Evidence | null {
  const list = bet.evidence.filter((e) => e.metric === metric && e.note === undefined);
  return list.length ? list[list.length - 1]! : null;
}

export { wilson } from "./wilson.js";

export interface Evaluation {
  outcome: Outcome;
  reasons: string[];
  caveats: string[];
  kill_rule_met: boolean;
  inputs: {
    evaluated_on: string;
    min_sample: number;
    window_ends: string | null;
    primary: { name: string; direction: string; threshold: number; kill_threshold: number; value: number | null; baseline: number | null; n: number | null; method: string | null; interval_95: [number, number] | null };
    guardrail: { name: string; direction: string; limit: number | null; tolerance: number | null; value: number | null; baseline: number | null; n: number | null; method: string | null; relative_change: number | null };
  };
}

const meets = (v: number, t: number, dir: string) => (dir === "increase" ? v >= t : v <= t);

export function evaluate(bet: Bet, policy: Pick<Policy, "min_sample">, on: string = today()): Evaluation {
  const pm = bet.primary_metric;
  const g = bet.guardrail;
  const pe = latestEvidence(bet, pm.name);
  const ge = latestEvidence(bet, g.name);
  const windowEnds = bet.live_at ? addDays(bet.live_at, bet.window_days) : null;
  const reasons: string[] = [];
  const caveats: string[] = [];
  for (const e of [pe, ge]) for (const c of e?.caveats ?? []) if (!caveats.includes(c)) caveats.push(c);

  const isDemand = bet.stage === "demand";
  const dl = isDemand ? demandLift(bet) : null;
  let interval: [number, number] | null = null;
  if (dl) {
    if (dl.high !== null) interval = [dl.low, dl.high];
    caveats.push(`The lift is ${dl.lift}× (95% interval ${dl.low}× to ${dl.high === null ? "unbounded" : `${dl.high}×`}; one-sided p = ${dl.p_value}) from ${dl.signups} signups on $${dl.spend_usd} of ads.`);
  } else if (pm.kind === "rate" && pe?.value != null && pe.n != null && pe.n > 0 && pe.value >= 0 && pe.value <= 1) {
    interval = wilson(pe.value, pe.n);
    if (pm.threshold >= interval[0] && pm.threshold <= interval[1]) {
      caveats.push(`The threshold ${pm.threshold} is inside the 95% interval for this reading (${interval[0].toFixed(3)} to ${interval[1].toFixed(3)}), so a result this close could be noise.`);
    }
  }
  let relChange: number | null = null;
  if (ge?.value != null && ge.baseline != null && ge.baseline !== 0) relChange = (ge.value - ge.baseline) / Math.abs(ge.baseline);

  const inputs: Evaluation["inputs"] = {
    evaluated_on: on,
    min_sample: policy.min_sample,
    window_ends: windowEnds,
    primary: { name: pm.name, direction: pm.direction, threshold: pm.threshold, kill_threshold: pm.kill_threshold, value: pe?.value ?? null, baseline: pe?.baseline ?? null, n: pe?.n ?? null, method: pe?.method ?? null, interval_95: interval },
    guardrail: { name: g.name, direction: g.direction, limit: g.limit ?? null, tolerance: g.tolerance ?? null, value: ge?.value ?? null, baseline: ge?.baseline ?? null, n: ge?.n ?? null, method: ge?.method ?? null, relative_change: relChange },
  };

  const killMet = pe?.value != null && (pm.direction === "increase" ? pe.value < pm.kill_threshold : pe.value > pm.kill_threshold);
  const done = (outcome: Outcome): Evaluation => ({ outcome, reasons, caveats, kill_rule_met: outcome !== "inconclusive" && killMet, inputs });

  // 1. Inconclusive: not live, window not over, evidence missing, or sample too small.
  if (!bet.live_at) reasons.push("The bet has not gone live (run `aikyu-bets live`).");
  else if (windowEnds && on < windowEnds) reasons.push(`The measurement window has not ended (ends ${windowEnds}).`);
  if (!pe || pe.value == null) reasons.push(`No reading for the primary metric ${pm.name}.`);
  else if (isDemand) {
    // A demand test stops when its budget is spent, as fixed at open, not when the result looks good.
    const spent = adSpend(bet), budget = bet.demand!.budget_usd;
    if (spent < budget * DEMAND_SPENT_SHARE) reasons.push(`Only $${spent} of the $${budget} ad budget is spent. The test ends when the budget is spent, as set before it started.`);
    if (!dl) reasons.push("The control has no signups yet, so there's nothing to compare against. Check tracking on the control's links.");
  }
  else if (pe.n == null || pe.n < policy.min_sample) reasons.push(`Primary metric sample n=${pe.n ?? "unknown"} is below the minimum of ${policy.min_sample}.`);
  if (!ge || ge.value == null) reasons.push(`No reading for the guardrail ${g.name}.`);
  else {
    if (!isDemand && (ge.n == null || ge.n < policy.min_sample)) reasons.push(`Guardrail sample n=${ge.n ?? "unknown"} is below the minimum of ${policy.min_sample}.`);
    if (g.tolerance != null && relChange === null) reasons.push(`The guardrail has a tolerance but no usable baseline to compare against.`);
  }
  if (reasons.length) return done("inconclusive");

  // 2. Guardrail breach: crossing the absolute limit, or moving the wrong way past tolerance.
  const gv = ge!.value!;
  if (g.limit != null && !meets(gv, g.limit, g.direction)) {
    reasons.push(`Guardrail ${g.name} is ${gv}, past its limit of ${g.limit} (good direction: ${g.direction}).`);
  }
  if (g.tolerance != null && relChange !== null) {
    const wrongWay = g.direction === "increase" ? -relChange : relChange;
    if (wrongWay > g.tolerance) reasons.push(`Guardrail ${g.name} moved ${(Math.abs(relChange) * 100).toFixed(1)}% the wrong way from its baseline ${ge!.baseline}, more than the ${(g.tolerance * 100).toFixed(1)}% tolerance.`);
  }
  if (reasons.length) return done("guardrail_breach");

  // 3. Hit or miss against the threshold.
  const pv = pe!.value!;
  if (isDemand) {
    const r = bet.demand!.readings.at(-1)!;
    if (isDemandHit(r.feature.signups, r.control.signups, r.feature.spend_usd, r.control.spend_usd, pm.threshold)) {
      reasons.push(`The feature ads brought ${pv}× the control's signups per dollar, at least the ${pm.threshold}× bar, and the 95% interval starts above 1× (at ${dl!.low}×).`);
      return done("hit");
    }
    if (meets(pv, pm.threshold, pm.direction)) {
      reasons.push(`The feature ads reached ${pv}× the control's signups per dollar, but the 95% interval starts at ${dl!.low}×: at this spend it can't be told apart from the control.`);
      return done("inconclusive");
    }
  }
  if (meets(pv, pm.threshold, pm.direction)) {
    reasons.push(`${pm.name} is ${pv}, which meets the threshold of ${pm.threshold} (${pm.direction}).`);
    return done("hit");
  }
  reasons.push(`${pm.name} is ${pv}, which misses the threshold of ${pm.threshold} (${pm.direction}).`);
  return done("miss");
}

export interface Recommendation { value: DecisionValue | null; reasons: string[] }

export function recommend(bet: Bet, ev: Evaluation, policy: Pick<Policy, "max_extends_without_force">): Recommendation {
  const r: string[] = [];
  switch (ev.outcome) {
    case "inconclusive": {
      if (!bet.live_at || (ev.inputs.window_ends && ev.inputs.evaluated_on < ev.inputs.window_ends)) {
        return { value: null, reasons: ["Not due yet: come back when the window has ended."] };
      }
      if (bet.extends < policy.max_extends_without_force) {
        r.push("The reading can't decide the bet yet. Give it more time once, with a new review date.");
        return { value: "extend", reasons: r };
      }
      r.push(`Still inconclusive after ${bet.extends} extension(s). At this traffic the metric may never be readable: decide on the qualitative evidence, or make a bigger change that would show up.`);
      return { value: "iterate", reasons: r };
    }
    case "guardrail_breach":
      r.push("A guardrail was breached, so the feature is doing harm it was not allowed to do.");
      if (ev.kill_rule_met) { r.push(`The kill rule is also met: ${bet.kill_rule}`); return { value: "kill", reasons: r }; }
      r.push("The primary metric did not cross the kill line, so fixing the harm may be worth trying first.");
      return { value: "iterate", reasons: r };
    case "hit":
      r.push("The primary metric met the threshold without breaching the guardrail.");
      return { value: "keep", reasons: r };
    case "miss":
      if (ev.kill_rule_met) { r.push(`The kill rule is met: ${bet.kill_rule}`); return { value: "kill", reasons: r }; }
      r.push("It missed the threshold but did not cross the kill line, so there is something to iterate on.");
      return { value: "iterate", reasons: r };
  }
}
