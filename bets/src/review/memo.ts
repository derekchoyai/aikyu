// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// The review memo. The CLI writes a plain template memo from the deterministic facts, so it
// works with no model and no API key. In Claude Code, the skill may write a better memo and
// pass it in with --memo-file; checkMemoNumbers() then refuses any number not in the facts.

import type { Bet } from "../model/types.js";
import type { Evaluation, Recommendation } from "./evaluate.js";
import type { EffortTotals } from "../effort/rollup.js";

const NUM = /(?<![\w.])[-+]?\$?\d[\d,]*(?:\.\d+)?%?/g;

export function numbersIn(text: string): string[] {
  // Ignore ISO dates and the ids of bets, which are not claims about results.
  const cleaned = text.replace(/\b\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?\b/g, " ").replace(/\b[a-z][a-z0-9]*(?:-[a-z0-9]+)+\b/g, " ");
  return cleaned.match(NUM) ?? [];
}

function decimals(s: string): number {
  const m = s.replace(/[%$,]/g, "").match(/\.(\d+)$/);
  return m ? m[1]!.length : 0;
}

/** Every number found in the facts, flattened. */
export function factNumbers(value: unknown, out: number[] = []): number[] {
  if (typeof value === "number" && Number.isFinite(value)) out.push(value);
  else if (typeof value === "string") for (const n of numbersIn(value)) out.push(parseFloat(n.replace(/[$,%]/g, "")));
  else if (Array.isArray(value)) value.forEach((v) => factNumbers(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => factNumbers(v, out));
  return out;
}

/**
 * Returns the numbers in the memo that don't match any fact. A memo number matches if it
 * equals a fact rounded to the memo's precision, either as written or as a percentage of a
 * fraction (0.18 ↔ 18%). Small whole numbers up to 10 are allowed (list counts, "two weeks").
 */
export function checkMemoNumbers(memo: string, facts: unknown): string[] {
  const known = factNumbers(facts);
  const bad: string[] = [];
  for (const raw of numbersIn(memo)) {
    const v = parseFloat(raw.replace(/[$,%+]/g, ""));
    if (!Number.isFinite(v)) continue;
    if (Number.isInteger(v) && Math.abs(v) <= 10 && !raw.includes("%") && !raw.includes("$")) continue;
    const tol = 0.5 * 10 ** -decimals(raw) + 1e-9;
    const pct = raw.endsWith("%");
    const ok = known.some((k) => Math.abs(k - v) <= tol || (pct && Math.abs(k * 100 - v) <= tol) || Math.abs(Math.abs(k) - Math.abs(v)) <= tol);
    if (!ok) bad.push(raw);
  }
  return bad;
}

const fmt = (v: number | null | undefined) => (v == null ? "unknown" : String(v));
const usd = (v: number) => `$${v.toFixed(2)}`;

export function templateMemo(bet: Bet, ev: Evaluation, rec: Recommendation, effort: EffortTotals, humanHours: number | null): string {
  const p = ev.inputs.primary;
  const g = ev.inputs.guardrail;
  const lines: string[] = [];
  const word = { hit: "hit", miss: "missed", guardrail_breach: "breached its guardrail", inconclusive: "is inconclusive" }[ev.outcome];
  lines.push(`**Result.** The bet ${word}: ${p.name} = ${fmt(p.value)} against a threshold of ${p.threshold} (baseline ${fmt(p.baseline)}, n = ${fmt(p.n)}, method ${p.method ?? "none"}). Guardrail ${g.name} = ${fmt(g.value)}.`);
  lines.push("");
  lines.push(`**Recommendation: ${rec.value ?? "wait"}.**`);
  for (const r of [...ev.reasons, ...rec.reasons]) lines.push(`- ${r}`);
  lines.push("");
  const cost = effort.unpriced_models.length ? `${usd(effort.cost_usd)} plus unpriced use of ${effort.unpriced_models.join(", ")}` : usd(effort.cost_usd);
  lines.push(`**What it cost.** Agent: ${cost} API-equivalent, ${effort.total_tokens.toLocaleString("en-US")} tokens, ${effort.active_minutes} active minutes over ${effort.sessions} session(s). Your time: ${humanHours == null ? "not recorded yet" : `${humanHours} hours`}.${bet.agent_budget_usd ? ` Agent budget: ${usd(bet.agent_budget_usd)}, of which it spent ${Math.round((effort.cost_usd / bet.agent_budget_usd) * 100)}%.` : ""}`);
  lines.push("");
  lines.push(`**Caveats.** ${ev.caveats.length ? ev.caveats.join(" ") : "None recorded with the evidence."}`);
  lines.push("");
  const flip =
    ev.outcome === "hit" ? `A later reading below ${p.threshold}, or a guardrail breach.` :
    ev.outcome === "inconclusive" ? `A reading with n of at least ${ev.inputs.min_sample} after the window ends.` :
    ev.outcome === "guardrail_breach" ? `A change that brings ${g.name} back inside its bound.` :
    `A reading at or past ${p.threshold}.`;
  lines.push(`**What would change this.** ${flip}`);
  return lines.join("\n");
}

export const KILL_CHECKLIST = [
  "Turn off the feature flag (or remove the entry point) for everyone.",
  "Remove the code paths behind it, and any migrations or jobs it added.",
  "Remove docs, help text and UI entry points that mention it.",
  "Remove tracking events that only existed for it, so dashboards don't go stale.",
  "Tell anyone who used it, if anyone did.",
];
