// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Track record. Formulas (README "How the numbers work"):
//   resolved      = bets whose latest review outcome is hit, miss or guardrail_breach
//   hit rate      = hits / resolved
//   Brier         = mean((p - o)^2), o = 1 for hit else 0. Always saying 50% scores 0.25.
//   base-rate ref = h(1-h): what always predicting your own hit rate h would score
//   overconfidence= mean(p) - hit rate (positive = overconfident)
//   buckets       = [0.05,0.35) [0.35,0.65) [0.65,0.95]: mean p vs actual hit rate
//   cost per kept = total agent cost of every bet in scope / bets decided keep
//   time to decide= median days from review date to decision
//   discipline    = share of reviews done within 7 days of the review date then in force
//   agreement     = share of decisions that matched the recommendation on record
//   you vs AI     = over resolved bets that also have a blind AI forecast: each side's Brier
//                   score, and who was closer per bet (|p - o|, ties counted separately)

import type { Bet } from "../model/types.js";
import { addDays } from "../review/evaluate.js";
import { totals } from "../effort/rollup.js";

export interface Bucket { range: string; n: number; mean_prediction: number | null; hit_rate: number | null }

export interface VsAi {
  paired: number;
  your_brier: number | null;
  ai_brier: number | null;
  you_closer: number;
  ai_closer: number;
  ties: number;
  by_model: { model: string; n: number; brier: number | null }[];
}

export interface Report {
  generated_on: string;
  filters: { since: string | null; owner: string | null };
  bets: number;
  resolved: number;
  inconclusive: number;
  early_signal: boolean;
  hit_rate: number | null;
  brier: number | null;
  brier_base_rate_reference: number | null;
  overconfidence: number | null;
  buckets: Bucket[];
  decided: { keep: number; iterate: number; kill: number };
  total_agent_cost_usd: number;
  cost_per_kept_bet_usd: number | null;
  spend_on_killed_usd: number;
  unpriced_models: string[];
  median_days_to_decision: number | null;
  review_discipline: { reviews: number; on_time: number; share: number | null; overdue: string[] };
  decision_agreement: { decisions: number; matched: number; share: number | null };
  vs_ai: VsAi;
}

export function vsAi(resolved: { prediction: number; ai: { p: number; model: string } | null; hit: boolean }[]): VsAi {
  const paired = resolved.filter((r) => r.ai !== null);
  let you = 0, ai = 0, ties = 0;
  for (const r of paired) {
    const o = r.hit ? 1 : 0;
    const dy = Math.abs(r.prediction - o), da = Math.abs(r.ai!.p - o);
    if (Math.abs(dy - da) < 1e-9) ties++;
    else if (dy < da) you++;
    else ai++;
  }
  const models = [...new Set(paired.map((r) => r.ai!.model))].sort();
  return {
    paired: paired.length,
    your_brier: brier(paired.map((r) => ({ p: r.prediction, hit: r.hit }))),
    ai_brier: brier(paired.map((r) => ({ p: r.ai!.p, hit: r.hit }))),
    you_closer: you, ai_closer: ai, ties,
    by_model: models.map((m) => {
      const rs = paired.filter((r) => r.ai!.model === m);
      return { model: m, n: rs.length, brier: brier(rs.map((r) => ({ p: r.ai!.p, hit: r.hit }))) };
    }),
  };
}

const round = (x: number, d = 3) => Math.round(x * 10 ** d) / 10 ** d;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const days = (a: string, b: string) => Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 86_400_000);

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

export function brier(pairs: { p: number; hit: boolean }[]): number | null {
  const m = mean(pairs.map(({ p, hit }) => (p - (hit ? 1 : 0)) ** 2));
  return m == null ? null : round(m, 4);
}

export function buildReport(all: Bet[], opts: { today: string; since?: string | null; owner?: string | null }): Report {
  const bets = all.filter((b) => (!opts.since || b.created_at.slice(0, 10) >= opts.since) && (!opts.owner || b.owner === opts.owner));
  const latest = (b: Bet) => b.reviews[b.reviews.length - 1];
  const resolved = bets.filter((b) => { const o = latest(b)?.outcome; return o === "hit" || o === "miss" || o === "guardrail_breach"; });
  const pairs = resolved.map((b) => ({ p: b.prediction, hit: latest(b)!.outcome === "hit" }));
  const hits = pairs.filter((x) => x.hit).length;
  const hitRate = resolved.length ? hits / resolved.length : null;

  const ranges: [number, number, string][] = [[0.05, 0.35, "5-34%"], [0.35, 0.65, "35-64%"], [0.65, 0.951, "65-95%"]];
  const buckets: Bucket[] = ranges.map(([lo, hi, label]) => {
    const inB = pairs.filter((x) => x.p >= lo && x.p < hi);
    const mp = mean(inB.map((x) => x.p));
    return { range: label, n: inB.length, mean_prediction: mp == null ? null : round(mp), hit_rate: inB.length ? round(inB.filter((x) => x.hit).length / inB.length) : null };
  });

  const cost = (b: Bet) => totals(b.effort.sessions).cost_usd;
  const unpriced = new Set<string>();
  bets.forEach((b) => totals(b.effort.sessions).unpriced_models.forEach((m) => unpriced.add(m)));
  const decidedAs = (v: string) => bets.filter((b) => b.decision?.value === v);
  const totalCost = bets.reduce((s, b) => s + cost(b), 0);
  const kept = decidedAs("keep").length;

  const decided = bets.filter((b) => b.decision && b.decided_at);
  const reviews = bets.flatMap((b) => b.reviews.filter((r) => r.due).map((r) => ({ at: r.at, due: r.due! })));
  const onTime = reviews.filter((r) => r.at.slice(0, 10) <= addDays(r.due, 7)).length;
  const overdue = bets
    .filter((b) => !b.decision && b.status !== "draft" && opts.today > addDays(b.review_date, 7))
    .map((b) => b.id);
  const withRec = decided.filter((b) => b.decision!.recommendation != null);
  const matched = withRec.filter((b) => b.decision!.value === b.decision!.recommendation).length;

  return {
    generated_on: opts.today,
    filters: { since: opts.since ?? null, owner: opts.owner ?? null },
    bets: bets.length,
    resolved: resolved.length,
    inconclusive: bets.filter((b) => latest(b)?.outcome === "inconclusive").length,
    early_signal: resolved.length < 10,
    hit_rate: hitRate == null ? null : round(hitRate),
    brier: brier(pairs),
    brier_base_rate_reference: hitRate == null ? null : round(hitRate * (1 - hitRate), 4),
    overconfidence: hitRate == null ? null : round(mean(pairs.map((x) => x.p))! - hitRate),
    buckets,
    decided: { keep: kept, iterate: decidedAs("iterate").length, kill: decidedAs("kill").length },
    total_agent_cost_usd: round(totalCost, 2),
    cost_per_kept_bet_usd: kept ? round(totalCost / kept, 2) : null,
    spend_on_killed_usd: round(decidedAs("kill").reduce((s, b) => s + cost(b), 0), 2),
    unpriced_models: [...unpriced].sort(),
    median_days_to_decision: median(decided.map((b) => days(b.review_date, b.decided_at!))),
    review_discipline: { reviews: reviews.length, on_time: onTime, share: reviews.length ? round(onTime / reviews.length) : null, overdue },
    decision_agreement: { decisions: withRec.length, matched, share: withRec.length ? round(matched / withRec.length) : null },
    vs_ai: vsAi(resolved.map((b) => ({ prediction: b.prediction, ai: b.ai_prediction ?? null, hit: latest(b)!.outcome === "hit" }))),
  };
}
