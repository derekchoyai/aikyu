// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.

export type Direction = "increase" | "decrease";
export type MetricKind = "rate" | "count" | "mean" | "custom";
export type Method = "experiment" | "flag_comparison" | "before_after" | "manual" | "ad_test";
export type Status = "draft" | "open" | "live" | "in_review" | "decided";
export type Outcome = "hit" | "miss" | "guardrail_breach" | "inconclusive";
export type DecisionValue = "keep" | "iterate" | "kill" | "extend";
/** forward: opened before the work. retro: backfilled for a feature that already shipped. */
export type Origin = "forward" | "retro";
/** build: is the feature working? demand: before building, do ads for it bring people in more cheaply than the current pitch? */
export type Stage = "build" | "demand";

export interface DemandArm { signups: number; spend_usd: number; visitors: number | null }

/** A demand test: the feature's ads against the product's current pitch, at the same budget. */
export interface DemandInfo {
  /** What the control ad says: the current pitch the feature has to beat. */
  control: string;
  /** Total ad budget for both arms, fixed before the ads run. The guardrail is this plus 10%. */
  budget_usd: number;
  /** The budget plan, if the control's cost per signup was given at open. */
  plan: { control_cpa: number; detectable_lift: number | null } | null;
  /** Cumulative totals per arm, latest last. */
  readings: { at: string; from: string; to: string; feature: DemandArm; control: DemandArm; source: string }[];
}

export interface MetricSpec {
  name: string;
  kind: MetricKind;
  /** Adapter-specific query, e.g. HogQL for PostHog. */
  query?: string;
  event?: string;
  denominator_event?: string;
  /** The metric's good direction. */
  direction: Direction;
}

export interface PrimaryMetric extends MetricSpec {
  /** Absolute value the metric must reach (>= for increase, <= for decrease). */
  threshold: number;
  /**
   * Absolute value at which the kill rule fires (below it for an increase metric,
   * above it for a decrease metric). Structured so code can check it.
   */
  kill_threshold: number;
}

export interface GuardrailMetric extends MetricSpec {
  /** Absolute bound the guardrail must not cross in the wrong direction. */
  limit?: number;
  /** Max relative move in the wrong direction vs. baseline, e.g. 0.1 = 10%. */
  tolerance?: number;
}

export interface Evidence {
  metric: string;
  value: number | null;
  baseline?: number | null;
  n: number | null;
  method: Method;
  window: { from: string; to: string };
  caveats: string[];
  source: string;
  fetched_at: string;
  /** Qualitative note (feedback). Notes never feed the outcome. */
  note?: string;
}

export interface PolicyConfirmation {
  rule: string;
  applies: boolean;
  confirmed_by: string;
  at: string;
}

/** Per-session effort aggregate. Token counts, times and model names only, never content. */
export interface SessionEffort {
  calls: number;
  input_tokens: number;
  output_tokens: number;
  cache_write_tokens: number;
  cache_read_tokens: number;
  /** API-equivalent USD for the calls that have a price. See unpriced_models for the rest. */
  cost_usd: number;
  active_minutes: number;
  first: string;
  last: string;
  models: string[];
  unpriced_models: string[];
  /** From the session's cost file in .bets/effort/, when it has one. */
  who?: string | null;
  where?: string;
}

export interface Review {
  at: string;
  /** The review date in force when this review ran. */
  due?: string;
  outcome: Outcome;
  reasons: string[];
  recommendation: DecisionValue | null;
  recommendation_reasons: string[];
  file: string;
}

/** What the person's reason rested on: something they saw users do, or something they believe. */
export type EvidenceKind = "observed" | "assumed";
/** At decision: did the reason the person gave at open turn out to be right? */
export type ReasoningHeld = "held" | "partly" | "wrong";

/**
 * Why the person believes in the bet, in their own words, written before building. The AI never
 * drafts these. They are never shown to the blind forecaster.
 */
export interface Reasoning {
  why: string;
  evidence: EvidenceKind;
  riskiest_assumption: string | null;
  /** "If this misses, the most likely reason is ..." */
  premortem: string | null;
  /** True if the person went through the sharpen flow: their answers first, then AI pushback. */
  sharpened: boolean;
  /** The AI's challenges the person saw while sharpening (short, at most 5). */
  ai_challenges: string[];
}

export interface Decision {
  value: DecisionValue;
  why: string;
  by: string;
  at: string;
  human_hours: number | null;
  /** The recommendation on record when the person decided. */
  recommendation: DecisionValue | null;
  /** Whether the reason given at open held up. Null if the bet had no reasoning. */
  reasoning_held: ReasoningHeld | null;
}

/**
 * A forecast by an AI that never saw the owner's number. Recorded after the owner commits
 * (so it can't anchor them) and before the bet goes live (so it's a forecast, not hindsight).
 * The CLI keeps it out of view until the first review.
 */
export interface AiPrediction {
  p: number;
  model: string;
  rationale: string | null;
  at: string;
}

/** A cost estimate for work whose transcripts are gone. Never mixed into measured cost. */
export interface CostEstimate {
  cost_usd: number;
  low_usd: number;
  high_usd: number;
  basis: string;
}

/** Where a retro bet came from: the history units it groups, frozen when it was opened. */
export interface RetroInfo {
  units: string[];
  shipped_at: string;
  lines_changed: number | null;
  ai_marked: boolean;
  /** Estimated cost of the units that had no transcripts left. */
  estimate: CostEstimate | null;
}

export interface Bet {
  id: string;
  title: string;
  description?: string;
  owner: string;
  created_at: string;
  status: Status;
  /** Defaults to forward. Retro bets have no prediction and never count toward calibration. */
  origin: Origin;
  retro: RetroInfo | null;
  /** Defaults to build. A demand bet tests interest with ads before anything is built. */
  stage: Stage;
  demand: DemandInfo | null;
  /** What the owner said the feature is worth in agent spend (USD, API-equivalent), before building. */
  agent_budget_usd: number | null;
  hypothesis: string;
  /** Null on bets opened before reasoning existed, and optional on retro bets. */
  reasoning: Reasoning | null;
  primary_metric: PrimaryMetric;
  guardrail: GuardrailMetric;
  window_days: number;
  review_date: string;
  kill_rule: string;
  /** Probability 0.05–0.95 that the primary metric hits without breaching the guardrail. Null for retro bets. */
  prediction: number | null;
  ai_prediction: AiPrediction | null;
  links: {
    branches: string[];
    sessions: string[];
    flag: string | null;
    experiment: string | null;
    follows: string | null;
  };
  /** Effort is counted from this time (defaults to created_at). */
  effort_from: string;
  live_at: string | null;
  policy_confirmations: PolicyConfirmation[];
  sensitive_areas: string[];
  extends: number;
  evidence: Evidence[];
  /** Snapshot of per-session effort, so totals survive transcript cleanup. */
  effort: { updated_at: string | null; sessions: Record<string, SessionEffort> };
  reviews: Review[];
  decision: Decision | null;
  decided_at: string | null;
  /** The as-built feature record in .bets/features/, written by `aikyu-bets doc --write`. */
  feature_record: { file: string; updated_at: string; source: "skill" | "template" } | null;
}

export interface Policy {
  version: number;
  min_sample: number;
  require_guardrail: boolean;
  max_extends_without_force: number;
  never_test: { id: string; rule: string }[];
  sensitive_areas: string[];
}

export interface Config {
  version: number;
  owner: string | null;
  adapter: "manual" | "posthog";
  /** Extra paths this repo has lived at (other machines, worktrees). */
  repo_paths: string[];
  transcripts_dir: string | null;
  pricing: string | null;
  idle_gap_minutes: number;
  default_window_days: number;
}

export interface PriceEntry {
  input: number;
  output: number;
  cache_write_5m: number;
  cache_write_1h: number;
  cache_read: number;
}

export interface ModelPrice extends PriceEntry {
  /** Prices for fast mode, if the model offers it. Without them, fast calls are unpriced. */
  fast?: Partial<PriceEntry>;
}

export interface Pricing {
  as_of: string;
  currency: string;
  /** Model id (exact, or ending in * as a prefix match) → USD per million tokens. */
  models: Record<string, ModelPrice>;
  source?: string;
}
