// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Backfill: what did the features this repo already shipped cost? Joins the default branch's
// git history with whatever Claude Code transcripts are still on disk.
//
//   A unit is one thing that landed on the default branch, or one branch of agent work:
//     branch:<name>  work on a branch (merged by a merge commit, or not merged yet)
//     commit:<sha7>  a squash-merged PR or a direct commit on the default branch
//   Cost, measured (from transcripts, the same pricing as bets):
//     branch units   calls whose gitBranch is that branch, in this repo
//     commit units   calls made on the default branch in this repo, after the previous commit
//                    on it and at most 72 hours before this one ("between commits")
//   Cost, estimated (only for units older than the oldest transcript):
//     lines changed × your own $/line, the median over at least 5 measured units in this repo,
//     with the 25th-75th percentile as the range. Only for commits marked as AI co-authored,
//     unless no commit in the window carries such a mark. Never for units with transcripts.
// Nothing here guesses which commits belong to which feature: grouping units into features is a
// judgment call, made by a person (or the skill, with the person) before opening a retro bet.

import { execFileSync } from "node:child_process";
import type { CostEstimate, Pricing, SessionEffort } from "../model/types.js";
import type { ApiCall } from "../effort/claude-code.js";
import { NEVER_AUTO_BRANCHES, sessionEfforts, totals } from "../effort/rollup.js";

export interface GitCommit {
  sha: string;
  parents: string[];
  /** Committer date, ISO 8601: when it landed. */
  date: string;
  subject: string;
  body: string;
  /** For a merge: the subject of the merged branch's last commit, used when the merge says nothing. */
  merged_subject?: string;
  /** For a merge: whether any commit it brought in carries an AI co-author trailer. */
  merged_ai_marked?: boolean;
  insertions: number;
  deletions: number;
}

export interface UnitEffort {
  method: "branch" | "between_commits" | "branch+between_commits" | "none";
  sessions: Record<string, SessionEffort>;
  calls: number;
  cost_usd: number;
  unpriced_models: string[];
  active_minutes: number;
  first: string | null;
  last: string | null;
}

export interface HistoryUnit {
  id: string;
  kind: "branch" | "commit";
  title: string;
  branch: string | null;
  pr: number | null;
  /** Date it landed on the default branch, or null if it hasn't. */
  shipped_at: string | null;
  commits: string[];
  lines_changed: number | null;
  ai_marked: boolean;
  effort: UnitEffort;
  estimate: CostEstimate | null;
  /** Bets that already link this unit's branch. */
  bets: string[];
}

export interface History {
  ref: string;
  since: string | null;
  transcripts_from: string | null;
  units: HistoryUnit[];
  rate: { usd_per_line: number; low: number; high: number; basis_units: number } | null;
  totals: { units: number; measured: number; estimated: number; unknown: number; measured_usd: number; estimated_usd: number; estimated_low_usd: number; estimated_high_usd: number; unassigned_main_calls: number };
  caveats: string[];
}

/** Trailers that coding agents add to commits they helped write. */
export const AI_MARK = /co-authored-by:[^\n]*\b(claude|anthropic|cursor|copilot|codex|openai|devin|aider|gemini|jules)\b|generated with \[?claude code|claude-session:/i;
const BETWEEN_COMMITS_MAX_MS = 72 * 3_600_000;
const MIN_RATE_UNITS = 5;
const MIN_RATE_LINES = 20;

export function parseMerge(subject: string): { branch: string | null; pr: number | null } {
  let m = subject.match(/^Merge pull request #(\d+) from [^/\s]+\/(\S+)/);
  if (m) return { pr: Number(m[1]), branch: m[2]! };
  m = subject.match(/^Merge (?:remote-tracking )?branch '(?:origin\/)?([^']+)'/);
  if (m) return { pr: null, branch: m[1]! };
  m = subject.match(/^Merged? in (\S+) \(pull request #(\d+)\)/); // Bitbucket
  if (m) return { pr: Number(m[2]), branch: m[1]! };
  m = subject.match(/^Merge branch '([^']+)' into /); // GitLab
  if (m) return { pr: null, branch: m[1]! };
  return { pr: null, branch: null };
}

export function prNumber(subject: string): number | null {
  const m = subject.match(/\(#(\d+)\)\s*$/) ?? subject.match(/^Merge pull request #(\d+)/);
  return m ? Number(m[1]) : null;
}

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (pos - lo);
}

const r2 = (x: number) => Math.round(x * 100) / 100;
const r4 = (x: number) => Number(x.toFixed(4));

function effortOf(calls: ApiCall[], method: UnitEffort["method"], pricing: Pricing, idle: number, keySuffix: string): UnitEffort {
  if (!calls.length) return { method: "none", sessions: {}, calls: 0, cost_usd: 0, unpriced_models: [], active_minutes: 0, first: null, last: null };
  const per = sessionEfforts(calls, pricing, idle);
  // Keyed by session and unit: one session can feed several units, and a retro bet may combine units.
  const sessions = Object.fromEntries(Object.entries(per).map(([k, v]) => [`${k}@${keySuffix}`, v]));
  const t = totals(sessions);
  return { method, sessions, calls: t.calls, cost_usd: t.cost_usd, unpriced_models: t.unpriced_models, active_minutes: t.active_minutes, first: t.first, last: t.last };
}

export function buildHistory(
  commits: GitCommit[],
  calls: ApiCall[],
  opts: {
    ref: string; since: string | null; pricing: Pricing; idleGapMinutes: number; betBranches: Map<string, string[]>;
    /** Branches fast-forwarded into ref, with the commits they brought: their agent work is split across those commits. */
    fastForwarded?: Map<string, Set<string>>;
  },
): History {
  const caveats: string[] = [];
  const firstParent = [...commits].sort((a, b) => a.date.localeCompare(b.date));
  const callsSorted = [...calls].sort((a, b) => a.ts - b.ts);
  const transcriptsFrom = callsSorted.length ? new Date(callsSorted[0]!.ts).toISOString() : null;

  // Calls on the default branch (or with no branch) go to the next commit that lands within 72 hours.
  const mainCalls = callsSorted.filter((c) => c.branch === null || NEVER_AUTO_BRANCHES.has(c.branch) || c.branch === opts.ref);
  const between = new Map<string, ApiCall[]>();
  let unassigned = 0, ci = 0;
  for (const c of mainCalls) {
    while (ci < firstParent.length && Date.parse(firstParent[ci]!.date) < c.ts) ci++;
    const next = firstParent[ci];
    if (!next || Date.parse(next.date) - c.ts > BETWEEN_COMMITS_MAX_MS) { unassigned++; continue; }
    between.set(next.sha, [...(between.get(next.sha) ?? []), c]);
  }

  const byBranch = new Map<string, ApiCall[]>();
  for (const c of callsSorted) {
    if (c.branch === null || NEVER_AUTO_BRANCHES.has(c.branch) || c.branch === opts.ref) continue;
    byBranch.set(c.branch, [...(byBranch.get(c.branch) ?? []), c]);
  }

  // A fast-forwarded branch has no merge commit: its own commits sit on ref's first-parent line.
  // Each commit gets the branch's calls since the previous one; calls after the last stay with
  // the branch, as work not shipped yet.
  const split = new Map<string, ApiCall[]>();
  for (const [branch, shas] of opts.fastForwarded ?? []) {
    const own = firstParent.filter((g) => shas.has(g.sha));
    const all = byBranch.get(branch) ?? [];
    if (!own.length || !all.length) continue;
    // A session's imported total has no times inside it: it goes to the branch's last commit.
    const cs = all.filter((c) => !c.lump);
    let start = -Infinity;
    for (const g of own) {
      const end = Date.parse(g.date);
      split.set(g.sha, cs.filter((c) => c.ts > start && c.ts <= end));
      start = end;
    }
    const last = own.at(-1)!.sha;
    split.set(last, [...split.get(last)!, ...all.filter((c) => c.lump)]);
    const tail = cs.filter((c) => c.ts > start);
    if (tail.length) byBranch.set(branch, tail); else byBranch.delete(branch);
  }

  const units: HistoryUnit[] = [];
  const claimed = new Set<string>();
  for (const g of firstParent) {
    const isMerge = g.parents.length > 1;
    const merge = isMerge ? parseMerge(g.subject) : { branch: null, pr: null };
    const branch = merge.branch;
    const lines = g.insertions + g.deletions;
    const sha7 = g.sha.slice(0, 7);
    const id = branch && !claimed.has(branch) ? `branch:${branch}` : `commit:${sha7}`;
    if (branch) claimed.add(branch);
    const branchCalls = [...(branch ? byBranch.get(branch) ?? [] : []), ...(split.get(g.sha) ?? [])];
    const betweenCalls = between.get(g.sha) ?? [];
    const method: UnitEffort["method"] = branchCalls.length && betweenCalls.length ? "branch+between_commits" : branchCalls.length ? "branch" : betweenCalls.length ? "between_commits" : "none";
    units.push({
      id, kind: id.startsWith("branch:") ? "branch" : "commit",
      title: isMerge && branch ? (g.body.split("\n").slice(1).map((l) => l.trim()).find((l) => l && !AI_MARK.test(l) && !/^[\w-]+:\s/.test(l)) ?? g.merged_subject ?? branch) : g.subject,
      branch, pr: merge.pr ?? prNumber(g.subject), shipped_at: g.date.slice(0, 10), commits: [g.sha],
      lines_changed: lines || null, ai_marked: AI_MARK.test(g.body) || !!g.merged_ai_marked,
      effort: effortOf([...branchCalls, ...betweenCalls], method, opts.pricing, opts.idleGapMinutes, id),
      estimate: null, bets: branch ? opts.betBranches.get(branch) ?? [] : [],
    });
  }
  // Branches with agent work but no merge commit: not merged yet, squash-merged, or abandoned.
  for (const [branch, cs] of byBranch) {
    if (claimed.has(branch)) continue;
    const id = `branch:${branch}`;
    units.push({
      id, kind: "branch", title: branch, branch, pr: null, shipped_at: null, commits: [], lines_changed: null, ai_marked: false,
      effort: effortOf(cs, "branch", opts.pricing, opts.idleGapMinutes, id), estimate: null, bets: opts.betBranches.get(branch) ?? [],
    });
  }

  // Your own $/line, from units measured in this repo.
  const basis = units.filter((u) => u.effort.cost_usd > 0 && (u.lines_changed ?? 0) >= MIN_RATE_LINES && u.shipped_at);
  const rates = basis.map((u) => u.effort.cost_usd / u.lines_changed!).sort((a, b) => a - b);
  const rate = rates.length >= MIN_RATE_UNITS
    ? { usd_per_line: quantile(rates, 0.5), low: quantile(rates, 0.25), high: quantile(rates, 0.75), basis_units: rates.length }
    : null;
  const anyMarks = units.some((u) => u.ai_marked);
  if (rate && transcriptsFrom) {
    for (const u of units) {
      if (u.effort.calls || !u.lines_changed || !u.shipped_at || u.shipped_at >= transcriptsFrom.slice(0, 10)) continue;
      if (anyMarks && !u.ai_marked) continue;
      u.estimate = {
        cost_usd: r2(u.lines_changed * rate.usd_per_line), low_usd: r2(u.lines_changed * rate.low), high_usd: r2(u.lines_changed * rate.high),
        basis: `${u.lines_changed} lines × $${rate.usd_per_line.toFixed(4)}/line (median of ${rate.basis_units} measured units in this repo; range is the 25th-75th percentile)`,
      };
    }
  }

  if (!transcriptsFrom) caveats.push("No Claude Code transcripts or session cost files for this repo, so nothing is measured and nothing can be estimated.");
  else caveats.push(`Measured cost reaches back to ${transcriptsFrom.slice(0, 10)}. Claude Code deletes local transcripts after cleanupPeriodDays (default 30): raise it in ~/.claude/settings.json to keep more history. Cloud sessions are measured from their cost files (written at each commit) and imported session records.`);
  if (!rate && transcriptsFrom) caveats.push(`Fewer than ${MIN_RATE_UNITS} measured units with ${MIN_RATE_LINES}+ changed lines, so older units are not estimated.`);
  if (rate && !anyMarks) caveats.push("No commit carries an AI co-author trailer, so estimates assume every older unit was agent-built. Treat them as an upper bound.");
  if (rate) caveats.push("Estimates assume older work cost what recent work costs per changed line. Lines are a weak proxy: a one-line fix can take an hour of agent time. Use them as a range, not a number.");
  if (unassigned) caveats.push(`${unassigned} call(s) on the default branch had no commit within 72 hours after them and are not counted.`);
  caveats.push("Cost is API-equivalent. Squash-merged PRs lose their branch name: match a commit:<sha> unit to its branch:<name> unit yourself before opening a retro bet.");

  units.sort((a, b) => (b.shipped_at ?? "9999").localeCompare(a.shipped_at ?? "9999") || b.effort.cost_usd - a.effort.cost_usd);
  const measured = units.filter((u) => u.effort.calls > 0);
  const estimated = units.filter((u) => u.estimate);
  return {
    ref: opts.ref, since: opts.since, transcripts_from: transcriptsFrom, units, rate: rate && { usd_per_line: r4(rate.usd_per_line), low: r4(rate.low), high: r4(rate.high), basis_units: rate.basis_units },
    totals: {
      units: units.length, measured: measured.length, estimated: estimated.length, unknown: units.length - measured.length - estimated.length,
      measured_usd: r2(measured.reduce((s, u) => s + u.effort.cost_usd, 0)),
      estimated_usd: r2(estimated.reduce((s, u) => s + u.estimate!.cost_usd, 0)),
      estimated_low_usd: r2(estimated.reduce((s, u) => s + u.estimate!.low_usd, 0)),
      estimated_high_usd: r2(estimated.reduce((s, u) => s + u.estimate!.high_usd, 0)),
      unassigned_main_calls: unassigned,
    },
    caveats,
  };
}

// ---------- git ----------

export function defaultRef(root: string): string {
  const git = (args: string[]) => execFileSync("git", args, { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  try { return git(["symbolic-ref", "--short", "refs/remotes/origin/HEAD"]).replace(/^origin\//, ""); } catch { /* no remote HEAD */ }
  for (const b of ["main", "master", "trunk", "develop"]) {
    try { git(["rev-parse", "--verify", "-q", `refs/heads/${b}`]); return b; } catch { /* try next */ }
  }
  try { return git(["rev-parse", "--abbrev-ref", "HEAD"]); } catch { return "HEAD"; }
}

/**
 * The revision to read for a branch: the branch, or origin's copy of it when that is ahead. In a
 * cloud clone work is pushed straight to origin, so the local branch is often days behind.
 */
export function resolveRef(root: string, ref: string): string {
  const git = (args: string[]) => execFileSync("git", args, { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  const has = (r: string) => { try { git(["rev-parse", "--verify", "-q", `${r}^{commit}`]); return true; } catch { return false; } };
  const remote = `origin/${ref}`;
  if (ref.startsWith("origin/") || !has(remote)) return ref;
  if (!has(ref)) return remote;
  try { git(["merge-base", "--is-ancestor", ref, remote]); return remote; } catch { return ref; }
}

/** First-parent history of ref: what landed on it, with each merge diffed against its first parent. */
export function readGit(root: string, ref: string, since: string | null): GitCommit[] {
  const args = ["log", ref, "--first-parent", "--diff-merges=first-parent", "--shortstat", "--no-color", "--format=%x1e%H%x1f%P%x1f%cI%x1f%s%x1f%B%x1d"];
  if (since) args.push(`--since=${since}`);
  let out: string;
  try {
    out = execFileSync("git", args, { cwd: root, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 256 * 1024 * 1024 }).toString();
  } catch (e) {
    const msg = String((e as { stderr?: Buffer }).stderr ?? (e as Error).message).trim();
    throw new Error(`git log ${ref} failed: ${msg.split("\n")[0]}`);
  }
  // For merges: the branch's own commits (tip subject for a title, trailers for the AI mark).
  const merged = (p1: string, p2: string): { merged_subject?: string; merged_ai_marked?: boolean } => {
    try {
      const log = execFileSync("git", ["log", "--format=%B%x1e", `${p1}..${p2}`], { cwd: root, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 }).toString();
      const first = log.split("\x1e")[0]?.trim().split("\n")[0];
      return { ...(first ? { merged_subject: first } : {}), merged_ai_marked: AI_MARK.test(log) };
    } catch { return {}; }
  };
  return out.split("\x1e").filter((s) => s.trim()).map((chunk) => {
    const [head, stat = ""] = chunk.split("\x1d");
    const [sha, parents, date, subject, body] = head!.split("\x1f");
    const ins = stat.match(/(\d+) insertions?\(\+\)/), del = stat.match(/(\d+) deletions?\(-\)/);
    return {
      sha: sha!, parents: parents ? parents.split(" ").filter(Boolean) : [], date: date!, subject: subject ?? "", body: body ?? "",
      insertions: ins ? Number(ins[1]) : 0, deletions: del ? Number(del[1]) : 0,
      ...(parents && parents.split(" ").filter(Boolean).length > 1 ? merged(parents.split(" ")[0]!, parents.split(" ").filter(Boolean)[1]!) : {}),
    };
  });
}
