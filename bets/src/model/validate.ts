// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Hand-written validators that mirror the JSON Schemas in ../../schema. A test keeps the
// two in step (test/schema.test.ts). Errors name the file and the field so a person can fix it.

import type { Bet, Config, Policy, Pricing } from "./types.js";

export class ValidationError extends Error {
  constructor(public readonly where: string, public readonly problems: string[]) {
    super(`${where} is not valid:\n  - ${problems.join("\n  - ")}`);
  }
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[a-z0-9][a-z0-9-]{0,62}$/;

class Checker {
  problems: string[] = [];
  req(o: Obj, k: string, type: "string" | "number" | "object" | "array" | "boolean", path = ""): boolean {
    const v = o[k];
    const p = path + k;
    if (v === undefined || v === null) { this.problems.push(`${p} is required`); return false; }
    const ok = type === "array" ? Array.isArray(v) : type === "object" ? isObj(v) : typeof v === type;
    if (!ok) { this.problems.push(`${p} must be a ${type}`); return false; }
    if (type === "number" && !Number.isFinite(v as number)) { this.problems.push(`${p} must be a finite number`); return false; }
    if (type === "string" && (v as string).trim() === "") { this.problems.push(`${p} must not be empty`); return false; }
    return true;
  }
  opt(o: Obj, k: string, type: "string" | "number", path = ""): void {
    const v = o[k];
    if (v === undefined || v === null) return;
    if (typeof v !== type || (type === "number" && !Number.isFinite(v as number))) this.problems.push(`${path + k} must be a ${type}`);
  }
  oneOf(o: Obj, k: string, values: readonly string[], path = ""): void {
    if (typeof o[k] === "string" && !values.includes(o[k] as string)) {
      this.problems.push(`${path + k} must be one of: ${values.join(", ")} (got "${o[k]}")`);
    }
  }
  date(o: Obj, k: string, path = ""): void {
    const v = o[k];
    if (typeof v === "string" && !DATE.test(v)) this.problems.push(`${path + k} must be a date like 2027-01-15 (got "${v}")`);
  }
}

const KINDS = ["rate", "count", "mean", "custom"] as const;
const DIRS = ["increase", "decrease"] as const;
export const STATUSES = ["draft", "open", "live", "in_review", "decided"] as const;
export const METHODS = ["experiment", "flag_comparison", "before_after", "manual", "ad_test"] as const;
export const STAGES = ["build", "demand"] as const;
export const DECISIONS = ["keep", "iterate", "kill", "extend"] as const;
export const ORIGINS = ["forward", "retro"] as const;
export const EVIDENCE = ["observed", "assumed"] as const;
export const REASONING_HELD = ["held", "partly", "wrong"] as const;
export const OUTCOMES = ["hit", "miss", "guardrail_breach", "inconclusive"] as const;

function metric(c: Checker, m: Obj, path: string): void {
  c.req(m, "name", "string", path);
  if (c.req(m, "kind", "string", path)) c.oneOf(m, "kind", KINDS, path);
  if (c.req(m, "direction", "string", path)) c.oneOf(m, "direction", DIRS, path);
  for (const k of ["query", "event", "denominator_event"]) c.opt(m, k, "string", path);
}

export function validateBet(raw: unknown, where = "bet"): Bet {
  const c = new Checker();
  if (!isObj(raw)) throw new ValidationError(where, ["file must contain a YAML mapping"]);
  const b = raw;
  if (c.req(b, "id", "string") && !ID.test(b.id as string)) c.problems.push(`id must be lowercase letters, digits and dashes (got "${b.id}")`);
  for (const k of ["title", "owner", "created_at", "hypothesis", "kill_rule", "effort_from"]) c.req(b, k, "string");
  if (c.req(b, "status", "string")) c.oneOf(b, "status", STATUSES);
  if (c.req(b, "primary_metric", "object")) {
    const m = b.primary_metric as Obj;
    metric(c, m, "primary_metric.");
    c.req(m, "threshold", "number", "primary_metric.");
    if (c.req(m, "kill_threshold", "number", "primary_metric.") && typeof m.threshold === "number") {
      const kt = m.kill_threshold as number, t = m.threshold as number;
      if (m.direction === "increase" && kt > t) c.problems.push("primary_metric.kill_threshold must not be above threshold for an increase metric");
      if (m.direction === "decrease" && kt < t) c.problems.push("primary_metric.kill_threshold must not be below threshold for a decrease metric");
    }
  }
  if (c.req(b, "guardrail", "object")) {
    const g = b.guardrail as Obj;
    metric(c, g, "guardrail.");
    c.opt(g, "limit", "number", "guardrail.");
    c.opt(g, "tolerance", "number", "guardrail.");
    if (g.limit == null && g.tolerance == null) c.problems.push("guardrail needs a limit (absolute) or a tolerance (relative to baseline), or both");
    if (typeof g.tolerance === "number" && (g.tolerance < 0 || g.tolerance > 10)) c.problems.push("guardrail.tolerance is a fraction, e.g. 0.1 for 10%");
  }
  if (c.req(b, "window_days", "number") && ((b.window_days as number) < 1 || !Number.isInteger(b.window_days))) c.problems.push("window_days must be a whole number of days, at least 1");
  if (c.req(b, "review_date", "string")) c.date(b, "review_date");
  if (b.origin != null) c.oneOf(b, "origin", ORIGINS);
  if (b.origin === "retro") {
    if (b.prediction != null) c.problems.push("a retro bet has no prediction (prediction: null): the outcome may already be visible");
    if (b.ai_prediction != null) c.problems.push("a retro bet has no AI forecast (ai_prediction: null)");
    if (!isObj(b.retro)) c.problems.push("a retro bet needs retro: { units, shipped_at, lines_changed, ai_marked, estimate }");
    else {
      c.req(b.retro, "units", "array", "retro.");
      if (c.req(b.retro, "shipped_at", "string", "retro.")) c.date(b.retro as Obj, "shipped_at", "retro.");
      if (b.retro.estimate != null) {
        if (!isObj(b.retro.estimate)) c.problems.push("retro.estimate must be a mapping or null");
        else for (const k of ["cost_usd", "low_usd", "high_usd"]) c.req(b.retro.estimate, k, "number", "retro.estimate.");
      }
    }
  } else if (c.req(b, "prediction", "number")) {
    const p = b.prediction as number;
    if (p < 0.05 || p > 0.95) c.problems.push(`prediction must be between 0.05 and 0.95 (got ${p})`);
  }
  if (b.ai_prediction != null) {
    if (!isObj(b.ai_prediction)) c.problems.push("ai_prediction must be a mapping or null");
    else {
      const a = b.ai_prediction;
      if (c.req(a, "p", "number", "ai_prediction.") && ((a.p as number) < 0.05 || (a.p as number) > 0.95)) c.problems.push(`ai_prediction.p must be between 0.05 and 0.95 (got ${a.p})`);
      c.req(a, "model", "string", "ai_prediction.");
      c.req(a, "at", "string", "ai_prediction.");
    }
  }
  if (b.reasoning != null) {
    if (!isObj(b.reasoning)) c.problems.push("reasoning must be a mapping or null");
    else {
      const r = b.reasoning;
      if (c.req(r, "why", "string", "reasoning.") && !(r.why as string).trim()) c.problems.push("reasoning.why must not be empty");
      if (c.req(r, "evidence", "string", "reasoning.")) c.oneOf(r, "evidence", EVIDENCE, "reasoning.");
      c.opt(r, "riskiest_assumption", "string", "reasoning.");
      c.opt(r, "premortem", "string", "reasoning.");
      if (r.ai_challenges != null && (!Array.isArray(r.ai_challenges) || r.ai_challenges.length > 5 || r.ai_challenges.some((x) => typeof x !== "string"))) c.problems.push("reasoning.ai_challenges must be a list of at most 5 strings");
    }
  }
  if (b.stage != null) c.oneOf(b, "stage", STAGES);
  if (b.stage === "demand") {
    if (b.origin === "retro") c.problems.push("a demand test can't be a retro bet: it runs before anything is built");
    if (!isObj(b.demand)) c.problems.push("a demand bet needs demand: { control, budget_usd, plan, readings }");
    else {
      if (c.req(b.demand, "control", "string", "demand.") && !(b.demand.control as string).trim()) c.problems.push("demand.control must say what the control ad says");
      if (c.req(b.demand, "budget_usd", "number", "demand.") && !((b.demand.budget_usd as number) > 0)) c.problems.push("demand.budget_usd must be above 0");
      if (b.demand.readings != null && !Array.isArray(b.demand.readings)) c.problems.push("demand.readings must be a list");
    }
    if (isObj(b.primary_metric) && typeof b.primary_metric.threshold === "number" && b.primary_metric.threshold <= 1) c.problems.push("a demand test's threshold is a lift over the control, so it must be above 1 (e.g. 2 = twice the signups per dollar)");
  } else if (b.demand != null) c.problems.push("demand is only for bets with stage: demand");
  if (b.agent_budget_usd != null) {
    if (typeof b.agent_budget_usd !== "number" || !(b.agent_budget_usd > 0)) c.problems.push("agent_budget_usd must be a number above 0, or null");
    if (b.origin === "retro") c.problems.push("a retro bet has no agent budget: its work was done before the bet");
  }
  if (b.feature_record != null && (!isObj(b.feature_record) || typeof b.feature_record.file !== "string")) c.problems.push("feature_record must be { file, updated_at, source } or null");
  if (c.req(b, "links", "object")) {
    const l = b.links as Obj;
    c.req(l, "branches", "array", "links.");
    c.req(l, "sessions", "array", "links.");
  }
  if (b.live_at != null) { c.opt(b, "live_at", "string"); c.date(b, "live_at"); }
  c.req(b, "policy_confirmations", "array");
  c.req(b, "evidence", "array");
  c.req(b, "reviews", "array");
  if (Array.isArray(b.evidence)) {
    (b.evidence as unknown[]).forEach((e, i) => {
      if (!isObj(e)) { c.problems.push(`evidence[${i}] must be a mapping`); return; }
      const p = `evidence[${i}].`;
      c.req(e, "metric", "string", p);
      if (c.req(e, "method", "string", p)) c.oneOf(e, "method", METHODS, p);
      c.opt(e, "value", "number", p);
      c.opt(e, "n", "number", p);
      c.opt(e, "baseline", "number", p);
    });
  }
  if (b.decision != null) {
    if (!isObj(b.decision)) c.problems.push("decision must be a mapping or null");
    else {
      const d = b.decision;
      if (c.req(d, "value", "string", "decision.")) c.oneOf(d, "value", DECISIONS, "decision.");
      c.req(d, "why", "string", "decision.");
      c.req(d, "by", "string", "decision.");
      if (d.reasoning_held != null) c.oneOf(d, "reasoning_held", REASONING_HELD, "decision.");
    }
  }
  if (c.problems.length) throw new ValidationError(where, c.problems);
  // Fill fields older files may lack, so the rest of the code can rely on them.
  b.links = { branches: [], sessions: [], flag: null, experiment: null, follows: null, ...(b.links as Obj) };
  b.sensitive_areas ??= [];
  b.extends ??= 0;
  b.effort ??= { updated_at: null, sessions: {} };
  b.decision ??= null;
  b.ai_prediction ??= null;
  b.origin ??= "forward";
  b.reasoning ??= null;
  if (isObj(b.reasoning)) { b.reasoning.riskiest_assumption ??= null; b.reasoning.premortem ??= null; b.reasoning.sharpened ??= false; b.reasoning.ai_challenges ??= []; }
  if (isObj(b.decision)) b.decision.reasoning_held ??= null;
  b.feature_record ??= null;
  b.retro ??= null;
  b.stage ??= "build";
  b.demand ??= null;
  b.agent_budget_usd ??= null;
  if (isObj(b.demand)) { b.demand.plan ??= null; b.demand.readings ??= []; }
  b.decided_at ??= null;
  b.live_at ??= null;
  return b as unknown as Bet;
}

export function validatePolicy(raw: unknown, where = "policy.yaml"): Policy {
  const c = new Checker();
  if (!isObj(raw)) throw new ValidationError(where, ["file must contain a YAML mapping"]);
  const p = raw;
  c.opt(p, "min_sample", "number");
  c.opt(p, "max_extends_without_force", "number");
  const never = p.never_test ?? [];
  if (!Array.isArray(never)) c.problems.push("never_test must be a list");
  else never.forEach((r, i) => {
    if (!isObj(r)) { c.problems.push(`never_test[${i}] must be a mapping with id and rule`); return; }
    c.req(r, "id", "string", `never_test[${i}].`);
    c.req(r, "rule", "string", `never_test[${i}].`);
  });
  const areas = p.sensitive_areas ?? [];
  if (!Array.isArray(areas) || areas.some((a) => typeof a !== "string")) c.problems.push("sensitive_areas must be a list of words");
  if (c.problems.length) throw new ValidationError(where, c.problems);
  return {
    version: (p.version as number) ?? 1,
    min_sample: (p.min_sample as number) ?? 100,
    require_guardrail: (p.require_guardrail as boolean) ?? true,
    max_extends_without_force: (p.max_extends_without_force as number) ?? 1,
    never_test: never as Policy["never_test"],
    sensitive_areas: areas as string[],
  };
}

export function validateConfig(raw: unknown, where = "config.yaml"): Config {
  const c = new Checker();
  if (!isObj(raw)) throw new ValidationError(where, ["file must contain a YAML mapping"]);
  const o = raw;
  c.oneOf(o, "adapter", ["manual", "posthog"]);
  c.opt(o, "idle_gap_minutes", "number");
  c.opt(o, "default_window_days", "number");
  if (o.repo_paths != null && !Array.isArray(o.repo_paths)) c.problems.push("repo_paths must be a list of paths");
  if (c.problems.length) throw new ValidationError(where, c.problems);
  return {
    version: (o.version as number) ?? 1,
    owner: (o.owner as string) ?? null,
    adapter: (o.adapter as Config["adapter"]) ?? "manual",
    repo_paths: (o.repo_paths as string[]) ?? [],
    transcripts_dir: (o.transcripts_dir as string) ?? null,
    pricing: (o.pricing as string) ?? null,
    idle_gap_minutes: (o.idle_gap_minutes as number) ?? 5,
    default_window_days: (o.default_window_days as number) ?? 21,
  };
}

export function validatePricing(raw: unknown, where = "pricing"): Pricing {
  const c = new Checker();
  if (!isObj(raw)) throw new ValidationError(where, ["file must contain a YAML mapping"]);
  c.req(raw, "as_of", "string");
  if (c.req(raw, "models", "object")) {
    for (const [model, e] of Object.entries(raw.models as Obj)) {
      if (!isObj(e)) { c.problems.push(`models.${model} must be a mapping`); continue; }
      for (const k of ["input", "output", "cache_write_5m", "cache_write_1h", "cache_read"]) c.req(e, k, "number", `models.${model}.`);
      if (e.fast != null && !isObj(e.fast)) c.problems.push(`models.${model}.fast must be a mapping`);
    }
  }
  if (c.problems.length) throw new ValidationError(where, c.problems);
  return { currency: "USD", ...(raw as object) } as Pricing;
}
