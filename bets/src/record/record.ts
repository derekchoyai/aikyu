// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// The feature record: one page per bet on what was actually built, for whoever maintains it
// next (a person or an agent). Intent is quoted from the bet, never rewritten from the code,
// because describing what got built as what was meant is exactly the hindsight this tool exists
// to prevent. The skill writes the rest from `aikyu-bets doc <id>`; checkRecord() refuses it if
// a section is missing, the intent was reworded, a number isn't in the facts, or a file it
// names doesn't exist.

import { checkMemoNumbers } from "../review/memo.js";

export const RECORD_SECTIONS = ["What it's for", "What was built", "How it's measured", "What it cost", "How it turned out"] as const;
export const RECORD_MAX_WORDS = 450;

export interface RecordFacts {
  task: string;
  rules: string[];
  sections: readonly string[];
  bet: {
    id: string; title: string; origin: string; status: string; owner: string; created_at: string; live_at: string | null; review_date: string;
    hypothesis: string;
    reasoning: { why: string; evidence: string; riskiest_assumption: string | null; premortem: string | null; sharpened: boolean } | null;
    prediction: number | null;
    primary_metric: { name: string; direction: string; threshold: number; kill_threshold: number };
    guardrail: { name: string; direction: string; limit: number | null; tolerance: number | null };
    window_days: number; kill_rule: string;
  };
  built: {
    units: { id: string; title: string; shipped_at: string | null; lines_changed: number | null; pr: number | null }[];
    commit_subjects: string[];
    files: { path: string; status: string }[];
    files_count: number;
    lines_changed: number | null;
  };
  cost: { measured_usd: number; sessions: number; active_minutes: number; total_tokens: number; unpriced_models: string[]; estimated: { cost_usd: number; low_usd: number; high_usd: number } | null };
  result: {
    latest_review: { at: string; outcome: string; recommendation: string | null } | null;
    readings: { metric: string; value: number | null; n: number | null; baseline: number | null; method: string }[];
    notes: string[];
    decision: { value: string; why: string; by: string; at: string; reasoning_held: string | null } | null;
  };
  write_with: string;
}

export const RECORD_RULES = [
  `Use exactly these sections as "## " headings: ${RECORD_SECTIONS.join(", ")}.`,
  "Under \"What it's for\", quote the hypothesis word for word, and the owner's why word for word if there is one. Do not rewrite intent from the code.",
  "Describe what was built from the commit subjects and changed files. Name files in backticks; every file you name must be in built.files or exist in the repo.",
  "Use only numbers that appear in these facts. If something is unknown, say so.",
  `Plain words, under ${RECORD_MAX_WORDS} words. Write for the next person or agent who has to change or remove this feature.`,
];

const norm = (s: string) => s.replace(/[>*_`]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();

export function sectionText(md: string, name: string): string | null {
  const lines = md.split("\n");
  const start = lines.findIndex((l) => l.trim().toLowerCase() === `## ${name.toLowerCase()}`);
  if (start < 0) return null;
  const end = lines.findIndex((l, i) => i > start && /^##\s/.test(l));
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
}

/** Backticked spans that look like file paths (no spaces; a slash or a file extension). */
export function pathsIn(md: string): string[] {
  return [...md.matchAll(/`([^`\s]+)`/g)].map((m) => m[1]!).filter((p) => (p.includes("/") || /\.[A-Za-z0-9]{1,8}$/.test(p)) && !/^(branch|commit):/.test(p) && !/^https?:/.test(p));
}

/** Problems with a feature record, or [] if it can be saved. */
export function checkRecord(md: string, facts: RecordFacts, fileExists: (path: string) => boolean): string[] {
  const problems: string[] = [];
  const body = md.replace(/^---\n[\s\S]*?\n---\n/, "");
  for (const s of RECORD_SECTIONS) if (sectionText(body, s) === null) problems.push(`Missing the section "## ${s}".`);
  const intent = sectionText(body, RECORD_SECTIONS[0]);
  if (intent !== null) {
    if (!norm(intent).includes(norm(facts.bet.hypothesis))) problems.push(`"What it's for" must quote the hypothesis word for word: "${facts.bet.hypothesis}"`);
    if (facts.bet.reasoning && !norm(intent).includes(norm(facts.bet.reasoning.why))) problems.push(`"What it's for" must quote the owner's why word for word: "${facts.bet.reasoning.why}"`);
  }
  const known = new Set(facts.built.files.map((f) => f.path));
  const missing = pathsIn(body).filter((p) => !known.has(p) && !fileExists(p));
  if (missing.length) problems.push(`Names files that aren't in this feature's changes or the repo: ${[...new Set(missing)].join(", ")}.`);
  const bad = checkMemoNumbers(body.replace(/`[^`]*`/g, " "), facts);
  if (bad.length) problems.push(`Cites numbers that are not in the facts: ${[...new Set(bad)].join(", ")}. Use only numbers from \`${facts.write_with.split(" --write")[0]}\`, or say it's unknown.`);
  const words = body.split(/\s+/).filter(Boolean).length;
  if (words > RECORD_MAX_WORDS) problems.push(`Too long: ${words} words. Keep it under ${RECORD_MAX_WORDS}.`);
  return problems;
}

const usd = (v: number) => `$${v.toFixed(2)}`;
const fmt = (v: number | null) => (v == null ? "unknown" : String(v));

/** A plain record from the facts alone, for use without the skill. Always passes checkRecord. */
export function templateRecord(f: RecordFacts): string {
  const b = f.bet, out: string[] = [];
  out.push(`# ${b.title}`, "");
  out.push(`## ${RECORD_SECTIONS[0]}`, "", `> ${b.hypothesis.trim()}`, "");
  if (b.reasoning) {
    out.push(`Why, in ${b.owner}'s words (${b.reasoning.evidence === "observed" ? "based on something observed" : "an assumption"}):`, "", `> ${b.reasoning.why.trim()}`, "");
    if (b.reasoning.riskiest_assumption) out.push(`Riskiest assumption: ${b.reasoning.riskiest_assumption}`, "");
    if (b.reasoning.premortem) out.push(`If it missed, the likely reason given in advance: ${b.reasoning.premortem}`, "");
  }
  if (b.origin === "retro") out.push("This is a retro bet: it was opened after the feature shipped, so the intent above was written in hindsight.", "");
  out.push(`## ${RECORD_SECTIONS[1]}`, "");
  if (!f.built.units.length && !f.built.commit_subjects.length) out.push("Nothing linked yet: no merged branch or commits were found for this bet.");
  for (const u of f.built.units) out.push(`- ${u.title} (${u.shipped_at ? `shipped ${u.shipped_at}` : "not merged"}${u.lines_changed != null ? `, ${u.lines_changed} lines changed` : ""}${u.pr != null ? `, PR ${u.pr}` : ""})`);
  for (const s of f.built.commit_subjects.slice(0, 8)) out.push(`- ${s}`);
  if (f.built.files.length) {
    out.push("", `Files changed (${f.built.files_count}):`, "");
    for (const x of f.built.files.slice(0, 15)) out.push(`- \`${x.path}\`${x.status === "D" ? " (removed)" : x.status === "A" ? " (added)" : ""}`);
    if (f.built.files_count > 15) out.push(`- and more; see the facts from \`aikyu-bets doc ${b.id}\``);
  }
  out.push("", `## ${RECORD_SECTIONS[2]}`, "");
  const pm = b.primary_metric, g = b.guardrail;
  out.push(`- Win: ${pm.name} ${pm.direction === "increase" ? "at or above" : "at or below"} ${pm.threshold} within ${b.window_days} days of launch.`);
  out.push(`- Kill: ${b.kill_rule}`);
  out.push(`- Guardrail: ${g.name}${g.limit != null ? ` must stay ${g.direction === "decrease" ? "at or below" : "at or above"} ${g.limit}` : ""}${g.tolerance != null ? `${g.limit != null ? " and" : ""} may not move more than ${g.tolerance} (as a fraction) the wrong way` : ""}.`);
  out.push("", `## ${RECORD_SECTIONS[3]}`, "");
  out.push(`Agent: ${usd(f.cost.measured_usd)} API-equivalent, measured over ${f.cost.sessions} session(s) and ${f.cost.active_minutes} active minutes${f.cost.unpriced_models.length ? `, plus unpriced use of ${f.cost.unpriced_models.join(", ")}` : ""}.`);
  if (f.cost.estimated) out.push("", `Older work with no transcripts left: about ${usd(f.cost.estimated.cost_usd)} (range ${usd(f.cost.estimated.low_usd)} to ${usd(f.cost.estimated.high_usd)}), estimated and not included above.`);
  out.push("", `## ${RECORD_SECTIONS[4]}`, "");
  const r = f.result;
  if (!r.latest_review) out.push(`Not reviewed yet. Review date: ${b.review_date}.`);
  else {
    out.push(`Latest review (${r.latest_review.at.slice(0, 10)}): ${r.latest_review.outcome.replace("_", " ")}, recommending ${r.latest_review.recommendation ?? "waiting"}.`);
    for (const x of r.readings) out.push(`- ${x.metric}: ${fmt(x.value)} (n = ${fmt(x.n)}, baseline ${fmt(x.baseline)}, ${x.method.replace("_", " ")})`);
  }
  if (r.decision) {
    out.push("", `Decision: **${r.decision.value}**, by ${r.decision.by} on ${r.decision.at.slice(0, 10)}. "${r.decision.why}"`);
    if (r.decision.reasoning_held) out.push("", `Did the reason hold? ${r.decision.reasoning_held === "held" ? "Yes" : r.decision.reasoning_held === "partly" ? "Partly" : "No"}, by the owner's account.`);
  }
  return out.join("\n") + "\n";
}

const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Enough markdown for a feature record, rendered safely: everything is escaped first, then a
 * few constructs (headings, quotes, lists, code spans, bold) are turned into tags. No links,
 * no raw HTML, no images.
 */
export function recordToHtml(md: string): string {
  const inline = (s: string) => escHtml(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  const out: string[] = [];
  let list = false;
  const close = () => { if (list) { out.push("</ul>"); list = false; } };
  for (const raw of md.replace(/^---\n[\s\S]*?\n---\n/, "").split("\n")) {
    const l = raw.trimEnd();
    if (/^#\s/.test(l)) { close(); continue; } // the title is already shown
    if (/^##\s/.test(l)) { close(); out.push(`<h4>${inline(l.replace(/^##\s+/, ""))}</h4>`); continue; }
    if (/^>\s?/.test(l)) { close(); out.push(`<blockquote>${inline(l.replace(/^>\s?/, ""))}</blockquote>`); continue; }
    if (/^[-*]\s/.test(l)) { if (!list) { out.push("<ul>"); list = true; } out.push(`<li>${inline(l.replace(/^[-*]\s+/, ""))}</li>`); continue; }
    if (!l.trim()) { close(); continue; }
    close();
    out.push(`<p>${inline(l)}</p>`);
  }
  close();
  return out.join("\n");
}
