// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Every session that worked in the repo, from whatever still knows its cost:
//   transcript      Claude Code's own log on this machine: every call, exact
//   cost file       the session's spans, written at each commit (.bets/effort/)
//   session record  claude.ai's totals for the session, imported with `import-sessions`
// One session can be known to all three. They are never added together: the one with the highest
// cost is counted, because each can only miss calls (a transcript deleted after 30 days, a cost
// file last written at the last commit, a record that covers every repo the session touched).

import type { Pricing } from "../model/types.js";
import type { ApiCall } from "../effort/claude-code.js";
import { callCost } from "../effort/rollup.js";
import type { Receipt } from "../effort/receipts.js";
import { standIns } from "../effort/spans.js";

export type CostSource = "transcript" | "cost file" | "session record";

export interface SessionCost {
  /** The claude.ai id when known, else the transcript's session id. */
  key: string;
  title: string | null;
  who: string | null;
  where: string | null;
  branches: string[];
  first: string | null;
  last: string | null;
  cost_usd: number;
  source: CostSource;
  /** For a cost from a session record: every repo the session worked in (empty when unknown). More than one means the cost is shared with other repos, not split. */
  repos: string[];
  /** What the other sources had, for checking. */
  also: { source: CostSource; cost_usd: number }[];
  /** The counted calls (or stand-ins), under `key`, for history. */
  calls: ApiCall[];
}

const r2 = (x: number) => Math.round(x * 100) / 100;
const costOf = (calls: ApiCall[], pricing: Pricing) => calls.reduce((s, c) => s + (callCost(pricing, c) ?? 0), 0);

/**
 * Group transcript calls (already limited to this repo) and cost files by session, and pick one
 * source per session. `here` names who and where for sessions known only from this machine's
 * transcripts.
 */
export function sessionCosts(transcriptCalls: ApiCall[], receipts: Iterable<Receipt>, pricing: Pricing, cwd: string, here: { who: string | null; where: string }): SessionCost[] {
  const files = new Map<string, Receipt[]>();
  const alias = new Map<string, string>();
  for (const r of receipts) {
    const key = r.cloud_session ?? r.session;
    alias.set(r.session, key);
    files.set(key, [...(files.get(key) ?? []), r]);
  }
  const transcripts = new Map<string, ApiCall[]>();
  for (const c of transcriptCalls) {
    const key = alias.get(c.session) ?? c.session;
    transcripts.set(key, [...(transcripts.get(key) ?? []), { ...c, session: key }]);
  }
  const out: SessionCost[] = [];
  for (const key of new Set([...files.keys(), ...transcripts.keys()])) {
    const rs = files.get(key) ?? [];
    const withRecord = rs.filter((r) => r.record).sort((a, b) => b.record!.cost_usd - a.record!.cost_usd)[0];
    // Listed in order of detail: on a tie, the more detailed source wins.
    const options: { source: CostSource; calls: ApiCall[] }[] = [
      { source: "transcript", calls: transcripts.get(key) ?? [] },
      { source: "cost file", calls: rs.flatMap((r) => standIns(r, key, cwd, "spans")) },
      { source: "session record", calls: withRecord ? standIns(withRecord, key, cwd, "record") : [] },
    ];
    const priced = options.filter((o) => o.calls.length).map((o) => ({ ...o, cost: costOf(o.calls, pricing) }));
    if (!priced.length) continue;
    const best = priced.reduce((a, b) => (b.cost > a.cost ? b : a));
    const ts = best.calls.map((c) => c.ts);
    const rec = withRecord?.record ?? null;
    const lump = best.source === "session record" && rec;
    out.push({
      key,
      title: rec?.title ?? null,
      who: rs.find((r) => r.who)?.who ?? (rs.length ? null : here.who),
      where: rs[0]?.where ?? here.where,
      branches: [...new Set(best.calls.map((c) => c.branch).filter((b): b is string => !!b))],
      first: lump ? rec.from : new Date(Math.min(...ts)).toISOString(),
      last: lump ? rec.to : new Date(Math.max(...ts)).toISOString(),
      cost_usd: r2(best.cost),
      source: best.source,
      repos: lump ? rec.repos ?? [] : [],
      also: priced.filter((o) => o !== best).map((o) => ({ source: o.source, cost_usd: r2(o.cost) })),
      calls: best.calls,
    });
  }
  return out.sort((a, b) => (b.last ?? "").localeCompare(a.last ?? ""));
}
