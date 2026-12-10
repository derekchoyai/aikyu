// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Session cost files: .bets/effort/<session-id>.json, one per Claude Code session that worked on a
// bet. Each file is written only by its own session, so git merges them from many sessions,
// machines and people without conflicts. Cloud containers are deleted when a session ends, so this
// file, committed with the work, is the only copy of a cloud session's cost that survives.
//
// A cost file is the authority on which bet its session counts toward, and when. A session can move
// from one bet to another: each claim counts the session's calls from that moment until the next
// claim, so earlier work stays with the earlier bet. A session never counts toward a bet it hasn't
// claimed, even if it touched that bet's branch.

import type { SessionEffort } from "../model/types.js";

export interface Claim {
  bet: string;
  /** ISO time from which the session's calls count toward this bet, until the next claim. */
  from: string;
}

export interface Receipt {
  version: 2;
  session: string;
  /** Who ran the session, as they chose to be named (git user.name or AIKYU_BETS_WHO). Never an email. */
  who: string | null;
  /** "cloud" or "local", or whatever AIKYU_BETS_WHERE says. */
  where: string;
  branch: string | null;
  updated_at: string;
  /** In time order. The last one is the bet the session counts toward now. */
  claims: Claim[];
  /** Per claimed bet: the session's calls inside its claims and the bet's window; null while there are none. */
  effort: Record<string, SessionEffort | null>;
}

export const RECEIPTS_DIR = "effort";
/** A version 1 file's single claim starts here: it counted everything inside the bet's window. */
const SINCE_ALWAYS = "1970-01-01T00:00:00.000Z";

export function receiptFileName(session: string): string {
  const safe = session.replace(/[^A-Za-z0-9_-]/g, "");
  if (!safe) throw new Error(`unusable session id "${session}"`);
  return `${safe}.json`;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function effortProblems(e: unknown, at: string): string[] {
  if (e === null) return [];
  if (!isObj(e)) return [`${at} must be an object or null`];
  const p: string[] = [];
  for (const k of ["calls", "input_tokens", "output_tokens", "cache_write_tokens", "cache_read_tokens", "cost_usd", "active_minutes"]) {
    if (typeof e[k] !== "number" || !Number.isFinite(e[k]) || (e[k] as number) < 0) p.push(`${at}.${k} must be a number >= 0`);
  }
  for (const k of ["first", "last"]) if (typeof e[k] !== "string") p.push(`${at}.${k} must be a string`);
  for (const k of ["models", "unpriced_models"]) if (!Array.isArray(e[k])) p.push(`${at}.${k} must be a list`);
  return p;
}

/** Check a parsed cost file (version 1 or 2). Returns a list of problems; empty means it is usable. */
export function receiptProblems(v: unknown): string[] {
  if (!isObj(v)) return ["not a JSON object"];
  const p: string[] = [];
  if (v.version !== 1 && v.version !== 2) return ["version must be 1 or 2"];
  for (const k of ["session", "where", "updated_at"]) if (typeof v[k] !== "string" || !v[k]) p.push(`${k} must be a non-empty string`);
  for (const k of ["who", "branch"]) if (v[k] !== null && typeof v[k] !== "string") p.push(`${k} must be a string or null`);
  if (v.version === 1) {
    if (typeof v.bet !== "string" || !v.bet) p.push("bet must be a non-empty string");
    p.push(...effortProblems(v.effort, "effort"));
    return p;
  }
  if (!Array.isArray(v.claims) || !v.claims.length) p.push("claims must be a non-empty list");
  else {
    let last = -Infinity;
    v.claims.forEach((c, i) => {
      if (!isObj(c) || typeof c.bet !== "string" || !c.bet || typeof c.from !== "string" || Number.isNaN(Date.parse(c.from))) { p.push(`claims[${i}] must have a bet and an ISO from time`); return; }
      if (Date.parse(c.from) < last) p.push(`claims[${i}] is earlier than the claim before it`);
      last = Date.parse(c.from);
    });
  }
  if (!isObj(v.effort)) p.push("effort must be an object keyed by bet id");
  else for (const [k, e] of Object.entries(v.effort)) p.push(...effortProblems(e, `effort.${k}`));
  return p;
}

/** A checked cost file as version 2. A version 1 file becomes one claim covering the bet's whole window. */
export function asReceipt(v: Record<string, unknown>): Receipt {
  if (v.version === 2) return v as unknown as Receipt;
  const { bet, effort, ...rest } = v as Record<string, unknown> & { bet: string; effort: SessionEffort | null };
  return { ...(rest as Omit<Receipt, "version" | "claims" | "effort">), version: 2, claims: [{ bet, from: SINCE_ALWAYS }], effort: { [bet]: effort } };
}

/** The bet the session counts toward now. */
export function currentBet(r: Receipt): string {
  return r.claims[r.claims.length - 1]!.bet;
}

export function claims(r: Receipt, betId: string): boolean {
  return r.claims.some((c) => c.bet === betId);
}

/** Time ranges [from, to) during which the session counted toward the bet. */
export function segments(r: Receipt, betId: string): [number, number][] {
  const out: [number, number][] = [];
  r.claims.forEach((c, i) => {
    if (c.bet !== betId) return;
    const next = r.claims[i + 1];
    out.push([Date.parse(c.from), next ? Date.parse(next.from) : Infinity]);
  });
  return out;
}

export function inSegments(segs: [number, number][], ts: number): boolean {
  return segs.some(([a, b]) => ts >= a && ts < b);
}

/**
 * A bet's sessions with cost files applied: sessions whose cost file doesn't claim this bet are
 * dropped; this bet's share of each cost file is merged in, keeping whichever copy of a session has
 * more calls, and carries who and where.
 */
export function applyReceipts(betId: string, sessions: Record<string, SessionEffort>, receipts: Map<string, Receipt>): Record<string, SessionEffort> {
  const out: Record<string, SessionEffort> = {};
  for (const [id, s] of Object.entries(sessions)) {
    const r = receipts.get(id);
    if (r && !claims(r, betId)) continue;
    out[id] = r ? tag(s, r) : s;
  }
  for (const r of receipts.values()) {
    const e = r.effort[betId];
    if (!claims(r, betId) || !e) continue;
    const prev = out[r.session];
    if (!prev || e.calls >= prev.calls) out[r.session] = tag(e, r);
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
    const e = r?.effort[betId];
    if (r && (!claims(r, betId) || (e && s.calls <= e.calls))) continue;
    out[id] = s;
  }
  return out;
}

export interface ByWhom { name: string | null; sessions: number; cost_usd: number; active_minutes: number }

/**
 * Effort grouped by who or where, each entry once by its key. Sessions with no cost file are grouped
 * as null (not recorded). Callers pass a session that counts toward several bets once per bet, keyed
 * "<bet>/<session>": its shares don't overlap, and it is still counted as one session.
 */
export function effortBy(sessions: Iterable<[string, SessionEffort]>, key: "who" | "where"): ByWhom[] {
  const seen = new Set<string>();
  const groups = new Map<string | null, { ids: Set<string>; cost_usd: number; active_minutes: number }>();
  for (const [k0, s] of sessions) {
    if (seen.has(k0)) continue;
    seen.add(k0);
    // No cost file: not recorded. A cost file that couldn't tell: unknown.
    const k = s[key] === undefined ? null : s[key] ?? "unknown";
    const g = groups.get(k) ?? { ids: new Set<string>(), cost_usd: 0, active_minutes: 0 };
    g.ids.add(k0.slice(k0.lastIndexOf("/") + 1));
    g.cost_usd += s.cost_usd;
    g.active_minutes += s.active_minutes;
    groups.set(k, g);
  }
  return [...groups.entries()]
    .map(([name, g]) => ({ name, sessions: g.ids.size, cost_usd: Math.round(g.cost_usd * 100) / 100, active_minutes: Math.round(g.active_minutes * 10) / 10 }))
    .sort((a, b) => b.cost_usd - a.cost_usd || String(a.name).localeCompare(String(b.name)));
}
