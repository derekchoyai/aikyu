// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Session cost files: .bets/effort/<session-id>.json, one per Claude Code session that worked on a
// bet. Each file is written only by its own session, so git merges them from many sessions,
// machines and people without conflicts. Cloud containers are deleted when a session ends, so this
// file, committed with the work, is the only copy of a cloud session's cost that survives.
//
// A cost file is the authority on which bet its session counts toward: a session with a cost file
// for one bet never counts toward another, even if it touched that bet's branch.

import type { SessionEffort } from "../model/types.js";

export interface Receipt {
  version: 1;
  session: string;
  bet: string;
  /** Who ran the session, as they chose to be named (git user.name or AIKYU_BETS_WHO). Never an email. */
  who: string | null;
  /** "cloud" or "local", or whatever AIKYU_BETS_WHERE says. */
  where: string;
  branch: string | null;
  updated_at: string;
  /** Null while the session has made no calls inside the bet's window. */
  effort: SessionEffort | null;
}

export const RECEIPTS_DIR = "effort";

export function receiptFileName(session: string): string {
  const safe = session.replace(/[^A-Za-z0-9_-]/g, "");
  if (!safe) throw new Error(`unusable session id "${session}"`);
  return `${safe}.json`;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Check a parsed cost file. Returns a list of problems; empty means it is usable. */
export function receiptProblems(v: unknown): string[] {
  if (!isObj(v)) return ["not a JSON object"];
  const p: string[] = [];
  if (v.version !== 1) p.push("version must be 1");
  for (const k of ["session", "bet", "where", "updated_at"]) if (typeof v[k] !== "string" || !v[k]) p.push(`${k} must be a non-empty string`);
  for (const k of ["who", "branch"]) if (v[k] !== null && typeof v[k] !== "string") p.push(`${k} must be a string or null`);
  if (v.effort !== null) {
    if (!isObj(v.effort)) p.push("effort must be an object or null");
    else {
      for (const k of ["calls", "input_tokens", "output_tokens", "cache_write_tokens", "cache_read_tokens", "cost_usd", "active_minutes"]) {
        if (typeof v.effort[k] !== "number" || !Number.isFinite(v.effort[k]) || (v.effort[k] as number) < 0) p.push(`effort.${k} must be a number >= 0`);
      }
      for (const k of ["first", "last"]) if (typeof v.effort[k] !== "string") p.push(`effort.${k} must be a string`);
      for (const k of ["models", "unpriced_models"]) if (!Array.isArray(v.effort[k])) p.push(`effort.${k} must be a list`);
    }
  }
  return p;
}

/**
 * A bet's sessions with cost files applied: sessions claimed by another bet's cost file are
 * dropped; this bet's cost files are merged in, keeping whichever copy of a session has more calls,
 * and carry who and where.
 */
export function applyReceipts(betId: string, sessions: Record<string, SessionEffort>, receipts: Map<string, Receipt>): Record<string, SessionEffort> {
  const out: Record<string, SessionEffort> = {};
  for (const [id, s] of Object.entries(sessions)) {
    const r = receipts.get(id);
    if (r && r.bet !== betId) continue;
    out[id] = r ? tag(s, r) : s;
  }
  for (const r of receipts.values()) {
    if (r.bet !== betId || !r.effort) continue;
    const prev = out[r.session];
    if (!prev || r.effort.calls >= prev.calls) out[r.session] = tag(r.effort, r);
  }
  return out;
}

function tag(s: SessionEffort, r: Receipt): SessionEffort {
  return { ...s, who: r.who, where: r.where };
}

/**
 * The sessions to keep in the bet's YAML: everything a cost file doesn't already hold. A local copy
 * with more calls than its cost file stays, so a longer local transcript isn't lost.
 */
export function withoutReceipted(betId: string, sessions: Record<string, SessionEffort>, receipts: Map<string, Receipt>): Record<string, SessionEffort> {
  const out: Record<string, SessionEffort> = {};
  for (const [id, s] of Object.entries(sessions)) {
    const r = receipts.get(id);
    if (r && (r.bet !== betId || (r.effort && s.calls <= r.effort.calls))) continue;
    out[id] = s;
  }
  return out;
}

export interface ByWhom { name: string | null; sessions: number; cost_usd: number; active_minutes: number }

/** Effort grouped by who or where, each session once. Sessions with no cost file are grouped as null (not recorded). */
export function effortBy(sessions: Iterable<[string, SessionEffort]>, key: "who" | "where"): ByWhom[] {
  const seen = new Set<string>();
  const groups = new Map<string | null, { sessions: number; cost_usd: number; active_minutes: number }>();
  for (const [id, s] of sessions) {
    if (seen.has(id)) continue;
    seen.add(id);
    // No cost file: not recorded. A cost file that couldn't tell: unknown.
    const k = s[key] === undefined ? null : s[key] ?? "unknown";
    const g = groups.get(k) ?? { sessions: 0, cost_usd: 0, active_minutes: 0 };
    g.sessions++;
    g.cost_usd += s.cost_usd;
    g.active_minutes += s.active_minutes;
    groups.set(k, g);
  }
  return [...groups.entries()]
    .map(([name, g]) => ({ name, sessions: g.sessions, cost_usd: Math.round(g.cost_usd * 100) / 100, active_minutes: Math.round(g.active_minutes * 10) / 10 }))
    .sort((a, b) => b.cost_usd - a.cost_usd || String(a.name).localeCompare(String(b.name)));
}
