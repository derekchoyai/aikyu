// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// A session's cost in the repo by branch, cut at commits, kept in its cost file so `history` can
// count it after the transcript is gone (cloud containers are deleted when the session ends).

import type { Pricing } from "../model/types.js";
import type { ApiCall } from "./claude-code.js";
import { callCost } from "./rollup.js";
import type { Receipt, Span } from "./receipts.js";

const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;

/**
 * Spans for calls not yet in a span: grouped by branch, and cut at each commit time, so every
 * span sits between two commits. Earlier spans are never rewritten: a transcript only grows.
 */
export function newSpans(calls: ApiCall[], cuts: number[], pricing: Pricing): Span[] {
  const sorted = [...calls].sort((a, b) => a.ts - b.ts);
  const cutList = [...cuts].sort((a, b) => a - b);
  const groups = new Map<string, ApiCall[]>();
  for (const c of sorted) {
    // Calls up to and including a commit's time belong before it.
    const seg = cutList.filter((t) => t < c.ts).length;
    const k = `${seg}\u0000${c.branch ?? ""}`;
    groups.set(k, [...(groups.get(k) ?? []), c]);
  }
  return [...groups.values()].map((cs) => {
    let cost = 0;
    const unpriced = new Set<string>();
    for (const c of cs) {
      const k = callCost(pricing, c);
      if (k === null) unpriced.add(c.model); else cost += k;
    }
    return {
      branch: cs[0]!.branch, from: new Date(cs[0]!.ts).toISOString(), to: new Date(cs.at(-1)!.ts).toISOString(),
      calls: cs.length, cost_usd: round(cost, 6), unpriced_models: [...unpriced].sort(),
    };
  }).sort((a, b) => a.to.localeCompare(b.to));
}

/** The last call time already in a span, so the next capture starts after it. */
export function spannedUntil(spans: Span[]): number {
  return spans.reduce((m, s) => Math.max(m, Date.parse(s.to)), -Infinity);
}

/**
 * Stand-in calls for what a cost file knows: one per span (at its last call, so it falls before the
 * commit that followed it), or one for a session record (marked as a lump). `session` is the key
 * the caller groups the session under.
 */
export function standIns(r: Receipt, session: string, cwd: string, which: "spans" | "record"): ApiCall[] {
  const base = { session, cwd, sidechain: false, speed: null, input: 0, output: 0, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0 };
  if (which === "record") {
    const rec = r.record;
    if (!rec) return [];
    return [{ ...base, key: `record:${r.session}`, ts: Date.parse(rec.to), branch: rec.branch, model: rec.model ?? "unknown", usd: rec.cost_usd, n: 1, lump: true }];
  }
  return r.spans.map((sp, i) => ({ ...base, key: `span:${r.session}:${i}`, ts: Date.parse(sp.to), branch: sp.branch, model: "recorded", usd: sp.cost_usd, n: sp.calls }));
}
