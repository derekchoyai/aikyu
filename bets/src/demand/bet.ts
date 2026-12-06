// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// How a demand test sits on a bet: a fixed primary metric (the lift) and a fixed guardrail
// (the budget), so the decision rule is set before any ad runs and can't drift afterwards.

import type { Bet } from "../model/types.js";
import { liftOf, type Lift } from "./demand.js";

export const DEMAND_METRIC = "signups_per_dollar_vs_control";
export const DEMAND_GUARDRAIL = "ad_spend_usd";
/** The test is over once this share of the budget is spent. */
export const DEMAND_SPENT_SHARE = 0.9;

/** Ad spend so far: the latest cumulative reading, both arms. */
export function adSpend(bet: Bet): number {
  const r = bet.demand?.readings.at(-1);
  return r ? Math.round((r.feature.spend_usd + r.control.spend_usd) * 100) / 100 : 0;
}

/** The lift and its interval from the latest reading, or null if there isn't a usable one. */
export function demandLift(bet: Bet): Lift | null {
  const r = bet.demand?.readings.at(-1);
  if (!r) return null;
  try { return liftOf(r.feature, r.control); } catch { return null; }
}
