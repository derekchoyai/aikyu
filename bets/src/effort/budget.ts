// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Agent budgets. A budget is the builder's own estimate of what a feature is worth spending in
// agent time, stated before building. The tool never picks the number. It shows what past work
// cost, from the builder's own history and earlier bets, because estimates anchored on your own
// past work beat estimates from nothing. Later it shows how far off the budgets were.

export interface Spread {
  n: number;
  median_usd: number;
  /** The middle half: 25th to 75th percentile. */
  p25_usd: number;
  p75_usd: number;
  low_usd: number;
  high_usd: number;
}

const round2 = (x: number) => Math.round(x * 100) / 100;

/** Linear-interpolated quantile of sorted values (q in 0..1). */
function quantile(sorted: number[], q: number): number {
  const i = (sorted.length - 1) * q;
  const lo = Math.floor(i), hi = Math.ceil(i);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (i - lo);
}

/** Median, middle half and range of costs above zero; null if there are none. */
export function spread(costs: number[]): Spread | null {
  const s = costs.filter((c) => Number.isFinite(c) && c > 0).sort((a, b) => a - b);
  if (!s.length) return null;
  return {
    n: s.length,
    median_usd: round2(quantile(s, 0.5)),
    p25_usd: round2(quantile(s, 0.25)),
    p75_usd: round2(quantile(s, 0.75)),
    low_usd: round2(s[0]!),
    high_usd: round2(s.at(-1)!),
  };
}

export function spreadLine(s: Spread): string {
  return s.n === 1
    ? `$${s.median_usd.toFixed(2)}`
    : `median $${s.median_usd.toFixed(2)}, middle half $${s.p25_usd.toFixed(2)} to $${s.p75_usd.toFixed(2)}, range $${s.low_usd.toFixed(2)} to $${s.high_usd.toFixed(2)}`;
}

/** Share of the budget spent so far, e.g. 0.7. */
export function budgetUsed(spentUsd: number, budgetUsd: number): number {
  return Math.round((spentUsd / budgetUsd) * 100) / 100;
}

/** Spending past this multiple of the budget is the cost tripwire: stop and decide. */
export const BUDGET_TRIPWIRE = 2;

/** One line on a bet's spend against its budget, with a warning once it's over. */
export function budgetLine(spentUsd: number, budgetUsd: number): string {
  const used = budgetUsd > 0 ? spentUsd / budgetUsd : 0;
  const base = `Agent budget: $${budgetUsd.toFixed(2)} · spent $${spentUsd.toFixed(2)} (${Math.round(used * 100)}%)`;
  if (used >= BUDGET_TRIPWIRE) return `${base}. Past ${BUDGET_TRIPWIRE}× its budget: stop and decide whether it's still worth building.`;
  if (used > 1) return `${base}. Over budget.`;
  return base;
}

export interface BudgetRecord {
  /** Decided bets that had a budget. */
  bets: number;
  within: number;
  /** Median of spent ÷ budget. Above 1 means budgets run short. */
  median_ratio: number | null;
  /** The furthest over, if any went over. */
  worst: { id: string; ratio: number } | null;
}

/** How decided bets' agent spend compared with their budgets. */
export function budgetRecord(rows: { id: string; spent_usd: number; budget_usd: number }[]): BudgetRecord {
  const ratios = rows.map((r) => ({ id: r.id, ratio: r.spent_usd / r.budget_usd })).sort((a, b) => a.ratio - b.ratio);
  const over = ratios.filter((r) => r.ratio > 1);
  return {
    bets: rows.length,
    within: ratios.length - over.length,
    median_ratio: ratios.length ? round2(quantile(ratios.map((r) => r.ratio), 0.5)) : null,
    worst: over.length ? { id: over.at(-1)!.id, ratio: round2(over.at(-1)!.ratio) } : null,
  };
}
