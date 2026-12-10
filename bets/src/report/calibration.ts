// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Track record. Formulas (README "How the numbers work"):
//   resolved      = bets whose latest review outcome is hit, miss or guardrail_breach
//   hit rate      = hits / resolved
//   Brier         = mean((p - o)^2), o = 1 for hit else 0. Always saying 50% scores 0.25.
//   base-rate ref = h(1-h): what always predicting your own hit rate h would score
//   overconfidence= mean(p) - hit rate (positive = overconfident)
//   buckets       = [0.05,0.35) [0.35,0.65) [0.65,0.95]: mean p vs actual hit rate
//   cost per kept = total measured agent cost of every bet in scope / bets decided keep
//   retro bets    = backfilled for shipped features: their measured cost counts above, their
//                   estimated cost is reported separately, and they never enter calibration
//   time to decide= median days from review date to decision
//   discipline    = share of reviews done within 7 days of the review date then in force
//   agreement     = share of decisions that matched the recommendation on record
//   reasons       = over resolved forward bets with a recorded why: hit rate and Brier split by
//                   evidence (observed / assumed) and by sharpened or not
//   reason check  = over decided bets with a reasoning check: outcome (hit or not) × whether the
//                   owner says the reason held. Hit + held = right for the right reason;
//                   hit + wrong = lucky; miss + held = a sound call that didn't land
//   records       = build bets past open (live, in review, decided) that have a feature record
//   demand tests  = bets with stage demand (ads for the feature vs the current pitch). They are
//                   forecasts, so they count in calibration; their decisions aren't features, so
//                   keep/iterate/kill counts and cost per kept bet use build bets only.
//   demand → build= over build bets that follow a demand test (links.follows), both resolved:
//                   demand outcome (hit or not) × build outcome (hit or not). Does interest from
//                   ads predict that the built feature works?
//   all-in cost   = (agent cost + ad spend) / build bets decided keep
//   you vs AI     = over resolved bets that also have a blind AI forecast: each side's Brier
//                   score, and who was closer per bet (|p - o|, ties counted separately)

import type { Bet, DecisionValue, Outcome, Status } from "../model/types.js";
import { addDays } from "../review/evaluate.js";
import { totals } from "../effort/rollup.js";
import { adSpend } from "../demand/bet.js";
import { effortBy, type ByWhom } from "../effort/receipts.js";
import { budgetRecord, type BudgetRecord } from "../effort/budget.js";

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

/** One line per bet. The AI forecast appears only once it has been revealed by a due review. */
export interface BetRow {
  id: string;
  title: string;
  status: Status;
  origin: "forward" | "retro";
  stage: "build" | "demand";
  review_date: string;
  prediction: number | null;
  ai_prediction: { p: number; model: string } | null;
  ai_sealed: boolean;
  outcome: Outcome | null;
  decision: DecisionValue | null;
  why: string | null;
  evidence: "observed" | "assumed" | null;
  sharpened: boolean;
  reasoning_held: "held" | "partly" | "wrong" | null;
  record: string | null;
  cost_usd: number;
  /** Demand tests only: ad spend so far, both arms. Not in cost_usd, which is agent cost. */
  ad_usd: number | null;
  /** Retro bets only: estimated cost of work whose transcripts were gone. Not in cost_usd. */
  estimated_usd: number | null;
  unpriced_models: string[];
}

/** Revealed by the first review that was due (an early "not due yet" review doesn't count), or a decision. */
export function aiRevealed(bet: Bet): boolean {
  return bet.reviews.some((r) => r.recommendation !== null) || bet.decision !== null;
}

export interface Split { n: number; hit_rate: number | null; brier: number | null }

export interface Reasons {
  with_reasoning: number;
  without_reasoning: number;
  by_evidence: { observed: Split; assumed: Split };
  by_sharpening: { sharpened: Split; not_sharpened: Split };
  reasoning_check: { checked: number; hit_held: number; hit_partly: number; hit_wrong: number; miss_held: number; miss_partly: number; miss_wrong: number };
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
  /** Bets backfilled for features that already shipped. Their cost counts; they never count toward calibration. */
  retro: { bets: number; measured_cost_usd: number; estimated_cost_usd: number; estimated_low_usd: number; estimated_high_usd: number };
  reasons: Reasons;
  records: { needed: number; written: number; missing: string[] };
  demand: {
    tests: number; resolved: number; hits: number; ad_spend_usd: number;
    /** Build bets that followed a demand test, both resolved. */
    followed: { pairs: number; demand_hit_build_hit: number; demand_hit_build_miss: number; demand_miss_build_hit: number; demand_miss_build_miss: number };
    all_in_cost_per_kept_usd: number | null;
  };
  /** Decided bets' agent spend against the budget stated when they opened. */
  agent_budgets: BudgetRecord;
  /** Agent cost by who ran the sessions and where, from session cost files. Null when there are none. */
  effort_by: { who: ByWhom[]; where: ByWhom[] } | null;
  rows: BetRow[];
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
  // Retro bets have no prediction made before the outcome, so calibration uses forward bets only.
  const resolved = bets.filter((b) => { const o = latest(b)?.outcome; return b.origin !== "retro" && b.prediction !== null && (o === "hit" || o === "miss" || o === "guardrail_breach"); });
  const pairs = resolved.map((b) => ({ p: b.prediction!, hit: latest(b)!.outcome === "hit" }));
  const retro = bets.filter((b) => b.origin === "retro");
  const est = (k: "cost_usd" | "low_usd" | "high_usd") => round(retro.reduce((s, b) => s + (b.retro?.estimate?.[k] ?? 0), 0), 2);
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
  // A demand test decided "keep" means "build it", not a kept feature.
  const decidedAs = (v: string) => bets.filter((b) => b.stage !== "demand" && b.decision?.value === v);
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

  const split = (bs: Bet[]): Split => {
    const ps = bs.map((b) => ({ p: b.prediction!, hit: latest(b)!.outcome === "hit" }));
    return { n: ps.length, hit_rate: ps.length ? round(ps.filter((x) => x.hit).length / ps.length) : null, brier: brier(ps) };
  };
  const reasoned = resolved.filter((b) => b.reasoning);
  const checked = bets.filter((b) => b.decision?.reasoning_held && ["hit", "miss", "guardrail_breach"].includes(latest(b)?.outcome ?? ""));
  const cell = (hit: boolean, held: string) => checked.filter((b) => (latest(b)!.outcome === "hit") === hit && b.decision!.reasoning_held === held).length;
  const pastOpen = bets.filter((b) => b.stage !== "demand" && (b.status === "live" || b.status === "in_review" || b.status === "decided"));
  const demandBets = bets.filter((b) => b.stage === "demand");
  const isResolved = (b: Bet) => ["hit", "miss", "guardrail_breach"].includes(latest(b)?.outcome ?? "");
  const isHit = (b: Bet) => latest(b)?.outcome === "hit";
  const adTotal = demandBets.reduce((s, b) => s + adSpend(b), 0);
  const pairsDB = bets.flatMap((b) => {
    const d = b.links.follows ? all.find((x) => x.id === b.links.follows && x.stage === "demand") : undefined;
    return b.stage !== "demand" && d && isResolved(d) && isResolved(b) ? [{ d: isHit(d), b: isHit(b) }] : [];
  });
  const countDB = (d: boolean, b: boolean) => pairsDB.filter((x) => x.d === d && x.b === b).length;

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
    vs_ai: vsAi(resolved.map((b) => ({ prediction: b.prediction!, ai: b.ai_prediction ?? null, hit: latest(b)!.outcome === "hit" }))),
    retro: { bets: retro.length, measured_cost_usd: round(retro.reduce((s, b) => s + cost(b), 0), 2), estimated_cost_usd: est("cost_usd"), estimated_low_usd: est("low_usd"), estimated_high_usd: est("high_usd") },
    reasons: {
      with_reasoning: reasoned.length, without_reasoning: resolved.length - reasoned.length,
      by_evidence: { observed: split(reasoned.filter((b) => b.reasoning!.evidence === "observed")), assumed: split(reasoned.filter((b) => b.reasoning!.evidence === "assumed")) },
      by_sharpening: { sharpened: split(reasoned.filter((b) => b.reasoning!.sharpened)), not_sharpened: split(reasoned.filter((b) => !b.reasoning!.sharpened)) },
      reasoning_check: { checked: checked.length, hit_held: cell(true, "held"), hit_partly: cell(true, "partly"), hit_wrong: cell(true, "wrong"), miss_held: cell(false, "held"), miss_partly: cell(false, "partly"), miss_wrong: cell(false, "wrong") },
    },
    records: { needed: pastOpen.length, written: pastOpen.filter((b) => b.feature_record).length, missing: pastOpen.filter((b) => !b.feature_record).map((b) => b.id) },
    demand: {
      tests: demandBets.length, resolved: demandBets.filter(isResolved).length, hits: demandBets.filter(isHit).length, ad_spend_usd: round(adTotal, 2),
      followed: { pairs: pairsDB.length, demand_hit_build_hit: countDB(true, true), demand_hit_build_miss: countDB(true, false), demand_miss_build_hit: countDB(false, true), demand_miss_build_miss: countDB(false, false) },
      all_in_cost_per_kept_usd: kept ? round((totalCost + adTotal) / kept, 2) : null,
    },
    agent_budgets: budgetRecord(decided.filter((b) => b.agent_budget_usd).map((b) => ({ id: b.id, spent_usd: cost(b), budget_usd: b.agent_budget_usd! }))),
    effort_by: (() => {
      // A session with a cost file can count toward several bets, each for its own share, so it's keyed by bet.
      const sessions = bets.flatMap((b) => Object.entries(b.effort.sessions).map(([id, s]): [string, typeof s] => [s.who !== undefined ? `${b.id}/${id}` : id, s]));
      if (!sessions.some(([, s]) => s.who !== undefined)) return null;
      return { who: effortBy(sessions, "who"), where: effortBy(sessions, "where") };
    })(),
    rows: bets.map((b) => {
      const t = totals(b.effort.sessions);
      const shown = b.ai_prediction && aiRevealed(b) ? { p: b.ai_prediction.p, model: b.ai_prediction.model } : null;
      return {
        id: b.id, title: b.title, status: b.status, origin: b.origin ?? "forward", stage: b.stage ?? "build", review_date: b.review_date, prediction: b.prediction,
        ai_prediction: shown, ai_sealed: !!b.ai_prediction && !shown,
        outcome: latest(b)?.outcome ?? null, decision: b.decision?.value ?? null,
        why: b.reasoning?.why ?? null, evidence: b.reasoning?.evidence ?? null, sharpened: !!b.reasoning?.sharpened,
        reasoning_held: b.decision?.reasoning_held ?? null, record: b.feature_record?.file ?? null,
        cost_usd: round(t.cost_usd, 2), ad_usd: b.stage === "demand" ? adSpend(b) : null, estimated_usd: b.retro?.estimate?.cost_usd ?? null, unpriced_models: t.unpriced_models,
      };
    }),
  };
}
