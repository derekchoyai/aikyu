// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Demand tests: before building a feature, run ads for it next to ads for the product's
// current pitch (the control), at the same budget, and compare signups per dollar.
//
// Why per dollar, not per visitor: the question is whether the feature brings people in more
// cheaply than what you already say, and that includes whether the ad gets clicked at all.
// Spend is the exposure, so the comparison is a ratio of two Poisson rates. Conditioned on the
// total number of signups k, the feature's share is Binomial(k, π) with
//   π = λ·sF / (λ·sF + sC),  λ = (signups per dollar, feature) / (signups per dollar, control).
// That gives an exact one-sided test of λ <= 1, and an interval for λ from a Wilson interval
// for π.
//
// The decision rule (see isDemandHit) is: the lift reaches the bar you set AND its 95% interval
// sits above 1×. The planner computes the chance of a hit under exactly that rule, by summing
// over the Poisson signup counts, rather than with a textbook approximation. A consequence the
// planner makes visible: if the real lift equals your bar, you get a hit only about half the
// time, however much you spend. The bar is the smallest lift worth building; the planner says
// how big a real lift a budget catches reliably.

import { wilson } from "../review/wilson.js";

export interface Arm { signups: number; spend_usd: number; visitors?: number | null }

export interface Lift {
  /** Feature signups per dollar ÷ control signups per dollar. */
  lift: number;
  /** 95% interval for the lift (Wilson on the feature's share of signups, mapped back). Null upper bound means unbounded. */
  low: number;
  high: number | null;
  /** One-sided exact p-value for "the feature is no better than the control". */
  p_value: number;
  signups: number;
  spend_usd: number;
  cost_per_signup: { feature: number | null; control: number | null };
}

/** P(X >= k) for X ~ Binomial(n, p). */
export function binomUpperTail(k: number, n: number, p: number): number {
  if (k <= 0) return 1;
  if (k > n) return 0;
  let logC = 0;
  for (let i = 1; i <= k; i++) logC += Math.log(n - k + i) - Math.log(i);
  let t = 0;
  for (let i = k; i <= n; i++) {
    t += Math.exp(logC + i * Math.log(p) + (n - i) * Math.log1p(-p));
    logC += Math.log(n - i) - Math.log(i + 1);
  }
  return Math.min(1, t);
}

/** The lift's 95% interval, unrounded: [low, high], high null when unbounded. */
function interval(kF: number, kC: number, sF: number, sC: number): [number, number | null] {
  const k = kF + kC;
  const [lo, hi] = wilson(kF / k, k);
  const toLift = (pi: number) => (pi / (1 - pi)) * (sC / sF);
  return [toLift(lo), hi >= 1 ? null : toLift(hi)];
}

/** The rule a demand test is judged by: the lift reaches the bar, and the interval clears 1×. */
export function isDemandHit(kF: number, kC: number, sF: number, sC: number, bar: number): boolean {
  if (kC === 0 || kF === 0) return false;
  return (kF / sF) / (kC / sC) >= bar && interval(kF, kC, sF, sC)[0] > 1;
}

export function liftOf(feature: Arm, control: Arm): Lift {
  for (const [name, a] of [["feature", feature], ["control", control]] as const) {
    if (!(a.spend_usd > 0)) throw new RangeError(`${name} spend must be above 0`);
    if (!Number.isInteger(a.signups) || a.signups < 0) throw new RangeError(`${name} signups must be a whole number, 0 or more`);
  }
  if (control.signups === 0) throw new RangeError("The control got no signups, so there's nothing to compare against. Check tracking, or the control needs more budget.");
  const sF = feature.spend_usd, sC = control.spend_usd;
  const [lo, hi] = interval(feature.signups, control.signups, sF, sC);
  const r = (x: number) => Math.round(x * 1000) / 1000;
  return {
    lift: r((feature.signups / sF) / (control.signups / sC)),
    low: r(lo), high: hi === null ? null : r(hi),
    p_value: r(binomUpperTail(feature.signups, feature.signups + control.signups, sF / (sF + sC))),
    signups: feature.signups + control.signups, spend_usd: Math.round((sF + sC) * 100) / 100,
    cost_per_signup: { feature: feature.signups ? Math.round((sF / feature.signups) * 100) / 100 : null, control: Math.round((sC / control.signups) * 100) / 100 },
  };
}

/** Poisson probabilities 0..max for mean m, built in log space so large means don't underflow. */
function poisson(m: number, max: number): number[] {
  const out: number[] = [];
  let lp = -m;
  for (let k = 0; k <= max; k++) { if (k > 0) lp += Math.log(m) - Math.log(k); out.push(Math.exp(lp)); }
  return out;
}

/**
 * Chance a demand test ends in a hit, by the rule above, with equal spend per arm. Control
 * signups ~ Poisson(spend/cpa), feature signups ~ Poisson(lift·spend/cpa). Exact up to the
 * truncation of each Poisson at mean + 10 sd.
 */
export function hitChance({ control_cpa, lift, bar, spend_per_arm }: { control_cpa: number; lift: number; bar: number; spend_per_arm: number }): number {
  const mC = spend_per_arm / control_cpa, mF = lift * mC;
  const maxC = Math.ceil(mC + 10 * Math.sqrt(mC) + 10), maxF = Math.ceil(mF + 10 * Math.sqrt(mF) + 10);
  const pC = poisson(mC, maxC), pF = poisson(mF, maxF);
  const tailF: number[] = new Array(maxF + 2).fill(0);
  for (let k = maxF; k >= 0; k--) tailF[k] = tailF[k + 1]! + pF[k]!;
  let p = 0;
  for (let kC = 1; kC <= maxC; kC++) {
    // A hit is monotone in feature signups: find the fewest that make one.
    let kF = Math.max(1, Math.ceil(bar * kC));
    while (kF <= maxF && !isDemandHit(kF, kC, spend_per_arm, spend_per_arm, bar)) kF++;
    if (kF <= maxF) p += pC[kC]! * tailF[kF]!;
  }
  return p;
}

export interface Plan {
  control_cpa: number;
  /** The real lift the budget is sized to catch. */
  lift: number;
  /** The bar: the smallest lift worth building, as set on the bet. */
  bar: number;
  power: number;
  spend_per_arm_usd: number;
  total_usd: number;
  expected_signups: { control: number; feature: number };
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/** Spend per arm so a real lift of `lift` ends in a hit with probability `power`. Null if it can't (lift too close to the bar). */
export function plan({ control_cpa, lift, bar, power = 0.8 }: { control_cpa: number; lift: number; bar: number; power?: number }): Plan | null {
  if (!(control_cpa > 0)) throw new RangeError("control_cpa must be above 0");
  if (!(bar > 1)) throw new RangeError("the bar must be above 1: the test asks whether the feature does better than the control");
  if (!(lift > bar)) return null;
  const chance = (s: number) => hitChance({ control_cpa, lift, bar, spend_per_arm: s });
  // Grow until the target is reached, giving up past 2,000 control signups' worth of spend.
  let hi = control_cpa * 5;
  while (chance(hi) < power) { hi *= 2; if (hi > control_cpa * 2000) return null; }
  let lo = 0;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (chance(mid) >= power) hi = mid; else lo = mid; }
  return {
    control_cpa, lift, bar, power,
    spend_per_arm_usd: r2(hi), total_usd: r2(2 * hi),
    expected_signups: { control: r2(hi / control_cpa), feature: r2((lift * hi) / control_cpa) },
  };
}

/** The smallest real lift a total budget catches with probability `power`, given the bar. Null if more than 20×. */
export function detectableLift({ control_cpa, total_usd, bar, power = 0.8 }: { control_cpa: number; total_usd: number; bar: number; power?: number }): number | null {
  const chance = (l: number) => hitChance({ control_cpa, lift: l, bar, spend_per_arm: total_usd / 2 });
  if (chance(20) < power) return null;
  let lo = bar, hi = 20;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (chance(mid) >= power) hi = mid; else lo = mid; }
  return Math.round(hi * 100) / 100;
}
