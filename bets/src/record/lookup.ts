// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Two ways the feature records get read, not just written:
//  - featuresForPath(): which features a file belongs to, so an agent about to change it is
//    told why the feature exists and what bar it has to clear (the PreToolUse hook and
//    `aikyu-bets context`).
//  - similarBets(): past bets that look like a new idea, so a killed idea isn't quietly
//    rebuilt and an in-flight one isn't duplicated (`aikyu-bets similar`).
// Both are plain lookups: no model, nothing guessed. Whether a match matters is for the person.

import YAML from "yaml";
import type { Bet } from "../model/types.js";
import { pathsIn, sectionText } from "./record.js";

/** Front matter and body of a saved record. */
export function splitRecord(text: string): { front: Record<string, unknown>; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) return { front: {}, body: text };
  let front: Record<string, unknown> = {};
  try { const y = YAML.parse(m[1]!); if (y && typeof y === "object") front = y as Record<string, unknown>; } catch { /* a hand-edited header shouldn't break lookups */ }
  return { front, body: text.slice(m[0].length) };
}

/**
 * The files a record says the feature changed: its front matter's `files` (written by `doc`),
 * or, for records saved before that, the paths named under "What was built". Never the paths
 * named elsewhere: a record that says "it calls `src/db.ts`" doesn't make db.ts part of it.
 */
export function recordFiles(text: string): string[] {
  const { front, body } = splitRecord(text);
  if (Array.isArray(front.files)) return front.files.filter((f): f is string => typeof f === "string");
  return pathsIn(sectionText(body, "What was built") ?? "");
}

export interface FeatureMatch { bet: Bet; record: string }

/** Features whose record lists this repo-relative path. */
export function featuresForPath(path: string, records: { bet: Bet; file: string; text: string }[]): FeatureMatch[] {
  const p = path.replace(/^\.\//, "");
  return records.filter((r) => recordFiles(r.text).includes(p)).map((r) => ({ bet: r.bet, record: r.file }));
}

/** What an agent should know before changing a feature's files. Plain text, a few lines. */
export function contextNote(path: string, matches: FeatureMatch[]): string {
  const parts = matches.map(({ bet, record }) => {
    const state = bet.decision ? `decided: ${bet.decision.value}` : bet.status;
    const lines = [
      `${path} is part of the feature "${bet.title}" (bet ${bet.id}, ${state}).`,
      `What it's for: ${bet.hypothesis.trim()}`,
      ...(bet.reasoning ? [`Why, in ${bet.owner}'s words: ${bet.reasoning.why}`] : []),
      `It's judged on ${bet.primary_metric.name} (win at ${bet.primary_metric.threshold}). ${bet.kill_rule}`,
      `Must not get worse: ${bet.guardrail.name}.`,
      ...(bet.decision ? [`Decision: ${bet.decision.value}, "${bet.decision.why}"`] : []),
      ...(bet.decision?.value === "kill" ? ["It was killed, so removing it is expected. Don't build on it without asking the user."] : []),
      `Full record: ${record}`,
    ];
    return lines.join("\n");
  });
  return [
    ...parts,
    "Keep the change consistent with this intent. If it changes what the feature is for, what it's measured on, or works against the guardrail, say so to the user before going ahead.",
  ].join("\n\n");
}

const STOP = new Set(("a an and are as at be but by can do does for from get has have how if in into is it its "
  + "just let make more most not of on or our out over so than that the their them then there these they this to "
  + "up us use was we were when which while who why will with would you your feature users user people").split(" "));

/** Lowercased content words, crudely singular. */
export function words(text: string): Set<string> {
  const out = new Set<string>();
  for (const raw of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (raw.length < 3 || STOP.has(raw) || /^\d+$/.test(raw)) continue;
    out.add(raw.length > 4 && raw.endsWith("s") && !raw.endsWith("ss") ? raw.slice(0, -1) : raw);
  }
  return out;
}

const betText = (b: Bet) => [b.title, b.description ?? "", b.hypothesis, b.reasoning?.why ?? "", b.primary_metric.name, b.decision?.why ?? ""].join(" ");

export interface SimilarBet { bet: Bet; score: number; shared: string[] }

/**
 * Past bets ranked by the words they share with `query`, each word weighted by how rare it is
 * across all bets (log(1 + N/df)), so "card" in a card app counts for little and "confetti"
 * counts for a lot. Returns matches with a score of at least `min`.
 */
export function similarBets(query: string, bets: Bet[], { limit = 5, min = 1.5 } = {}): SimilarBet[] {
  const q = words(query);
  const docs = bets.map((b) => ({ bet: b, w: words(betText(b)) }));
  const n = docs.length;
  const df = new Map<string, number>();
  for (const d of docs) for (const w of d.w) df.set(w, (df.get(w) ?? 0) + 1);
  return docs
    .map((d) => {
      const shared = [...q].filter((w) => d.w.has(w));
      const score = shared.reduce((s, w) => s + Math.log(1 + n / df.get(w)!), 0);
      return { bet: d.bet, score: Math.round(score * 100) / 100, shared };
    })
    .filter((r) => r.score >= min)
    .sort((a, b) => b.score - a.score || a.bet.id.localeCompare(b.bet.id))
    .slice(0, limit);
}
