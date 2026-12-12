// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Cost, attribution and active time. All deterministic; formulas in README "How the numbers work".

import { sep } from "node:path";
import type { Bet, ModelPrice, PriceEntry, Pricing, SessionEffort } from "../model/types.js";
import type { ApiCall } from "./claude-code.js";

/** Branches that are never attributed automatically. */
export const NEVER_AUTO_BRANCHES = new Set(["main", "master", "trunk", "develop", "HEAD"]);

export function priceFor(pricing: Pricing, model: string, speed: string | null): PriceEntry | null {
  let entry: ModelPrice | undefined = pricing.models[model];
  if (!entry) {
    // Longest matching prefix pattern wins, e.g. "claude-opus-5*".
    const pats = Object.keys(pricing.models).filter((k) => k.endsWith("*") && model.startsWith(k.slice(0, -1)));
    pats.sort((a, b) => b.length - a.length);
    if (pats[0]) entry = pricing.models[pats[0]];
  }
  if (!entry) return null;
  if (speed === "fast") {
    if (!entry.fast) return null;
    return { ...entry, ...entry.fast } as PriceEntry;
  }
  return entry;
}

/** API-equivalent USD for one call, or null if the model (or its fast mode) has no price. */
export function callCost(pricing: Pricing, c: ApiCall): number | null {
  if (c.usd !== undefined) return c.usd;
  const p = priceFor(pricing, c.model, c.speed);
  if (!p) return null;
  return (
    c.input * p.input +
    c.output * p.output +
    c.cache_write_5m * p.cache_write_5m +
    c.cache_write_1h * p.cache_write_1h +
    c.cache_read * p.cache_read
  ) / 1_000_000;
}

export function isUnder(path: string, roots: string[]): boolean {
  if (!path) return false;
  return roots.some((r) => path === r || path.startsWith(r.endsWith(sep) ? r : r + sep));
}

/**
 * A call counts toward a bet when it is in one of the bet's linked sessions, or when all hold:
 * cwd is inside the repo, gitBranch is a linked branch (never main/master/HEAD), and the time
 * is between effort_from and decided_at (or now).
 */
export function attribute(calls: ApiCall[], bet: Bet, repoPaths: string[], now = Date.now()): ApiCall[] {
  const from = Date.parse(bet.effort_from);
  const to = bet.decided_at ? Date.parse(bet.decided_at) : now;
  const branches = new Set(bet.links.branches.filter((b) => !NEVER_AUTO_BRANCHES.has(b)));
  const sessions = new Set(bet.links.sessions);
  return calls.filter((c) => {
    if (sessions.has(c.session)) return true;
    return c.branch !== null && branches.has(c.branch) && isUnder(c.cwd, repoPaths) && c.ts >= from && c.ts <= to;
  });
}

/** Sum of gaps between consecutive calls in the same session, counting only gaps <= idle gap. */
export function activeMinutes(calls: ApiCall[], idleGapMinutes: number): number {
  const gap = idleGapMinutes * 60_000;
  const bySession = new Map<string, number[]>();
  for (const c of calls) {
    const list = bySession.get(c.session) ?? [];
    list.push(c.ts);
    bySession.set(c.session, list);
  }
  let ms = 0;
  for (const ts of bySession.values()) {
    ts.sort((a, b) => a - b);
    for (let i = 1; i < ts.length; i++) {
      const d = ts[i]! - ts[i - 1]!;
      if (d <= gap) ms += d;
    }
  }
  return ms / 60_000;
}

const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;

export function sessionEfforts(calls: ApiCall[], pricing: Pricing, idleGapMinutes: number): Record<string, SessionEffort> {
  const groups = new Map<string, ApiCall[]>();
  for (const c of calls) {
    const g = groups.get(c.session) ?? [];
    g.push(c);
    groups.set(c.session, g);
  }
  const out: Record<string, SessionEffort> = {};
  for (const [session, cs] of [...groups.entries()].sort()) {
    let cost = 0;
    const unpriced = new Set<string>();
    for (const c of cs) {
      const k = callCost(pricing, c);
      if (k === null) unpriced.add(c.speed === "fast" ? `${c.model} (fast)` : c.model);
      else cost += k;
    }
    const ts = cs.map((c) => c.ts);
    out[session] = {
      calls: cs.reduce((s, c) => s + (c.n ?? 1), 0),
      input_tokens: cs.reduce((s, c) => s + c.input, 0),
      output_tokens: cs.reduce((s, c) => s + c.output, 0),
      cache_write_tokens: cs.reduce((s, c) => s + c.cache_write_5m + c.cache_write_1h, 0),
      cache_read_tokens: cs.reduce((s, c) => s + c.cache_read, 0),
      cost_usd: round(cost, 6),
      active_minutes: round(activeMinutes(cs, idleGapMinutes), 2),
      first: new Date(Math.min(...ts)).toISOString(),
      last: new Date(Math.max(...ts)).toISOString(),
      models: [...new Set(cs.map((c) => c.model))].sort(),
      unpriced_models: [...unpriced].sort(),
    };
  }
  return out;
}

/**
 * Merge freshly computed sessions into the stored snapshot. A session's transcript can only
 * grow or disappear (cleanup), so for each session keep whichever copy has more calls.
 */
export function mergeSnapshot(stored: Record<string, SessionEffort>, fresh: Record<string, SessionEffort>): { sessions: Record<string, SessionEffort>; changed: boolean } {
  const sessions = { ...stored };
  let changed = false;
  for (const [id, s] of Object.entries(fresh)) {
    const prev = sessions[id];
    // Ties go to the fresh copy, so a pricing update is picked up.
    if (prev && s.calls < prev.calls) continue;
    // A fresh copy from transcripts doesn't know who ran it; the session's cost file does.
    const next = prev && prev.who !== undefined && s.who === undefined ? { ...s, who: prev.who, where: prev.where } : s;
    if (!prev || JSON.stringify(prev) !== JSON.stringify(next)) changed = true;
    sessions[id] = next;
  }
  return { sessions, changed };
}

export interface EffortTotals {
  sessions: number;
  calls: number;
  input_tokens: number;
  output_tokens: number;
  cache_write_tokens: number;
  cache_read_tokens: number;
  total_tokens: number;
  cost_usd: number;
  /** Models seen with no price; cost_usd excludes them. */
  unpriced_models: string[];
  active_minutes: number;
  first: string | null;
  last: string | null;
}

export function totals(sessions: Record<string, SessionEffort>): EffortTotals {
  const ss = Object.values(sessions);
  const t: EffortTotals = {
    sessions: ss.length, calls: 0, input_tokens: 0, output_tokens: 0, cache_write_tokens: 0, cache_read_tokens: 0,
    total_tokens: 0, cost_usd: 0, unpriced_models: [], active_minutes: 0, first: null, last: null,
  };
  const unpriced = new Set<string>();
  for (const s of ss) {
    t.calls += s.calls;
    t.input_tokens += s.input_tokens;
    t.output_tokens += s.output_tokens;
    t.cache_write_tokens += s.cache_write_tokens;
    t.cache_read_tokens += s.cache_read_tokens;
    t.cost_usd += s.cost_usd;
    t.active_minutes += s.active_minutes;
    s.unpriced_models.forEach((m) => unpriced.add(m));
    if (!t.first || s.first < t.first) t.first = s.first;
    if (!t.last || s.last > t.last) t.last = s.last;
  }
  t.total_tokens = t.input_tokens + t.output_tokens + t.cache_write_tokens + t.cache_read_tokens;
  t.cost_usd = round(t.cost_usd, 4);
  t.active_minutes = round(t.active_minutes, 1);
  t.unpriced_models = [...unpriced].sort();
  return t;
}

export const EFFORT_CAVEAT =
  "Agent cost is the API-equivalent price of Claude Code sessions on linked branches only (on a subscription plan you pay a flat fee, not this). It excludes your own time (unless entered), code review, maintenance after launch, and other tools.";
