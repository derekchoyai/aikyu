#!/usr/bin/env node
// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// aikyu-bets: treat every feature as a bet. Exit codes: 0 ok, 1 user error, 2 I/O or adapter failure.

import { parseArgs } from "node:util";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { homedir, userInfo } from "node:os";
import YAML from "yaml";

import type { Bet, Direction, Evidence, MetricKind, Method, Pricing } from "./model/types.js";
import { DECISIONS, EVIDENCE, METHODS, REASONING_HELD, STAGES, STATUSES, ValidationError, validateBet } from "./model/validate.js";
import { DEMAND_GUARDRAIL, DEMAND_METRIC, DEMAND_SPENT_SHARE, adSpend } from "./demand/bet.js";
import { detectableLift, liftOf, plan as demandPlan } from "./demand/demand.js";
import { RECORD_RULES, RECORD_SECTIONS, checkRecord, templateRecord, type RecordFacts } from "./record/record.js";
import { contextNote, featuresForPath, similarBets, type SimilarBet } from "./record/lookup.js";
import { Store, UserError, currentBranch, findRepoRoot, aikyuHome, loadPricing, transcriptsDir } from "./store/store.js";
import { ClaudeCodeSource, sessionCalls, type ApiCall } from "./effort/claude-code.js";
import { cloudId, currentBet, effortBy, inSegments, receiptFileName, segments, withClaims, type Receipt } from "./effort/receipts.js";
import { newSpans, spannedUntil } from "./effort/spans.js";
import { sessionCosts, type CostSource, type SessionCost } from "./history/sessions.js";
import { PUBLISHED_RATE, budgetLine, budgetUsed, rateOf, spread, spreadLine, type Rate, type Spread } from "./effort/budget.js";
import { EFFORT_CAVEAT, NEVER_AUTO_BRANCHES, attribute, isUnder, mergeSnapshot, sessionEfforts, totals, type EffortTotals } from "./effort/rollup.js";
import { addDays, evaluate, recommend } from "./review/evaluate.js";
import { KILL_CHECKLIST, checkMemoNumbers, templateMemo } from "./review/memo.js";
import { aiRevealed, buildReport } from "./report/calibration.js";
import { effortLine, int, pct, renderReport, table, usd } from "./report/render.js";
import { renderHtml } from "./report/html.js";
import { buildHistory, defaultRef, readGit, resolveRef, type History } from "./history/history.js";
import { checkPolicy, sensitiveMatches } from "./policy/check.js";

const PACKAGE_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const VERSION: string = JSON.parse(readFileSync(join(PACKAGE_DIR, "package.json"), "utf8")).version;

class IOError extends Error {}

/** Today's date. AIKYU_BETS_TODAY pins it for tests and demos. */
const todayStr = () => process.env.AIKYU_BETS_TODAY ?? new Date().toISOString().slice(0, 10);
const nowIso = () => (process.env.AIKYU_BETS_TODAY ? `${process.env.AIKYU_BETS_TODAY}T12:00:00.000Z` : new Date().toISOString());
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function actor(store: Store | null, by?: string): string {
  if (by) return by;
  const owner = store?.config().owner;
  if (owner) return owner;
  try {
    const n = execFileSync("git", ["config", "user.name"], { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    if (n) return n;
  } catch { /* fall through */ }
  return userInfo().username;
}

function num(v: string | undefined, name: string): number | undefined {
  if (v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new UserError(`--${name} must be a number (got "${v}").`);
  return n;
}

function need<T>(v: T | undefined, msg: string): T {
  if (v === undefined || v === "") throw new UserError(msg);
  return v;
}

function date(v: string | undefined, name: string): string | undefined {
  if (v !== undefined && !DATE.test(v)) throw new UserError(`--${name} must be a date like 2027-01-15 (got "${v}").`);
  return v;
}

function oneOf<T extends string>(v: string | undefined, allowed: readonly T[], name: string): T | undefined {
  if (v !== undefined && !allowed.includes(v as T)) throw new UserError(`--${name} must be one of: ${allowed.join(", ")} (got "${v}").`);
  return v as T | undefined;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "bet";

// ---------- effort ----------

async function loadCalls(store: Store | null): Promise<{ calls: ApiCall[]; dir: string; files: number }> {
  const dir = transcriptsDir(store?.config());
  const src = new ClaudeCodeSource(dir, process.env.AIKYU_BETS_NO_CACHE ? null : join(aikyuHome(), "bets-cache"));
  const calls = await src.calls();
  return { calls, dir, files: src.files };
}

/** Recompute a bet's effort from transcripts and merge it into the stored snapshot. */
async function refreshEffort(store: Store, bet: Bet, calls?: ApiCall[]): Promise<EffortTotals> {
  const { pricing } = loadPricing(store, PACKAGE_DIR);
  const all = calls ?? (await loadCalls(store)).calls;
  const receipts = withClaims(store.receipts());
  // A session whose cost file claims bets counts only inside its claims of this bet; the rest by branch and link.
  const mine = [
    ...attribute(all.filter((c) => !receipts.has(c.session)), bet, store.repoPaths(), Date.parse(nowIso())),
    ...all.filter((c) => { const r = receipts.get(c.session); return !!r && claimedCall(r, bet, c); }),
  ];
  const fresh = sessionEfforts(mine, pricing, store.config().idle_gap_minutes);
  const { sessions, changed } = mergeSnapshot(bet.effort.sessions, fresh);
  if (changed) {
    bet.effort = { updated_at: nowIso(), sessions };
    store.saveBet(bet);
  }
  return totals(bet.effort.sessions);
}

// ---------- session cost files (.bets/effort/) ----------

/** events.jsonl is append-only, so a union merge keeps everyone's lines instead of conflicting. */
const GITATTRIBUTES = "events.jsonl merge=union\n";

const BOT_NAME = /^(claude|claude code|github-actions)$|\[bot\]$/i;

/** Where this session runs: AIKYU_BETS_WHERE, else cloud or local. */
function whereAmI(): string {
  return process.env.AIKYU_BETS_WHERE || (process.env.CLAUDE_CODE_REMOTE === "true" ? "cloud" : "local");
}

/** Who to name in a cost file: AIKYU_BETS_WHO, else git user.name (not a bot), else the local login. Never an email. */
function whoAmI(): string | null {
  if (process.env.AIKYU_BETS_WHO) return process.env.AIKYU_BETS_WHO;
  try {
    const n = execFileSync("git", ["config", "user.name"], { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    if (n && !BOT_NAME.test(n) && !n.includes("@")) return n;
  } catch { /* fall through */ }
  if (whereAmI() === "local") { try { return userInfo().username || null; } catch { /* none */ } }
  return null;
}

/** Whether a call counts toward a bet under a cost file: inside one of its claims and the bet's window. */
function claimedCall(r: Receipt, bet: Bet, c: ApiCall, segs = segments(r, bet.id)): boolean {
  const to = bet.decided_at ? Date.parse(bet.decided_at) : Infinity;
  return c.session === r.session && c.ts >= Date.parse(bet.effort_from) && c.ts <= to && inSegments(segs, c.ts);
}

/** Which bet a session counts toward when nobody said: its cost file's latest claim, a session link, or its one linked branch. */
function betForSession(store: Store, session: string, calls: ApiCall[]): Bet | null {
  const bets = store.bets();
  const r = store.receipts().get(session);
  const current = r ? currentBet(r) : null;
  if (current) return bets.find((b) => b.id === current) ?? null;
  const linked = bets.filter((b) => b.links.sessions.includes(session));
  if (linked.length === 1) return linked[0]!;
  const branch = [...calls].reverse().find((c) => c.branch)?.branch ?? null;
  if (!branch || NEVER_AUTO_BRANCHES.has(branch)) return null;
  const onBranch = bets.filter((b) => !b.decision && b.origin !== "retro" && b.links.branches.includes(branch));
  return onBranch.length === 1 ? onBranch[0]! : null;
}

/** Commit times in the repo since a moment, all branches: where a session's spans are cut. */
function commitTimes(root: string, since: number): number[] {
  if (!Number.isFinite(since)) return [];
  try {
    const out = execFileSync("git", ["log", "--all", `--since=${new Date(since).toISOString()}`, "--format=%cI"], { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString();
    return out.split("\n").filter(Boolean).map((d) => Date.parse(d)).filter((t) => !Number.isNaN(t));
  } catch { return []; }
}

/**
 * Measure one session from its transcript and write its cost file. Its new calls in this repo are
 * added as spans, whatever bet it is on, so `history` can count them once the transcript is gone.
 * With a bet: with `claim`, the session counts toward it from now on (from the bet's start, if this
 * is the session's first claim); earlier calls stay with the bet they were claimed for. Every
 * claimed bet's share is re-measured.
 */
async function writeReceipt(store: Store, bet: Bet | null, session: string, opts: { transcript?: string | null; who?: string; claim?: boolean } = {}) {
  const { pricing } = loadPricing(store, PACKAGE_DIR);
  const { calls, found } = await sessionCalls(transcriptsDir(store.config()), session, opts.transcript);
  const prev = store.receipts().get(session);
  const was = prev ? currentBet(prev) : null;
  const claimList = prev ? [...prev.claims] : [];
  if (bet && was !== bet.id) {
    if (was && !opts.claim) throw new Error(`session ${session} counts toward ${was}, not ${bet.id}`);
    claimList.push({ bet: bet.id, from: was ? nowIso() : bet.effort_from });
  }
  const draft = { session, claims: claimList } as Receipt;
  const effort: Record<string, import("./model/types.js").SessionEffort | null> = {};
  for (const id of new Set(claimList.map((c) => c.bet))) {
    const old = prev?.effort[id] ?? null;
    // A bet that no longer exists keeps what was recorded; doctor reports it.
    if (!store.hasBet(id)) { effort[id] = old; continue; }
    const b = id === bet?.id ? bet : store.bet(id);
    const segs = segments(draft, id);
    let e = sessionEfforts(calls.filter((c) => claimedCall(draft, b, c, segs)), pricing, store.config().idle_gap_minutes)[session] ?? null;
    // A transcript only grows; a smaller or missing one means this isn't the machine the session ran on.
    if (old && (!e || old.calls > e.calls)) e = old;
    effort[id] = e;
  }
  const prevSpans = prev?.spans ?? [];
  const after = spannedUntil(prevSpans);
  const fresh = calls.filter((c) => c.ts > after && isUnder(c.cwd, store.repoPaths()));
  const spans = [...prevSpans, ...newSpans(fresh, commitTimes(store.root, fresh[0]?.ts ?? NaN), pricing)];
  // The claude.ai id is known only inside the session itself.
  const here = process.env.CLAUDE_CODE_SESSION_ID === session ? cloudId(process.env.CLAUDE_CODE_REMOTE_SESSION_ID) : null;
  const receipt: Receipt = {
    version: 3, session,
    cloud_session: prev?.cloud_session ?? here,
    who: opts.who ?? prev?.who ?? whoAmI(),
    where: prev?.where ?? whereAmI(),
    branch: [...calls].reverse().find((c) => c.branch)?.branch ?? prev?.branch ?? null,
    updated_at: nowIso(),
    claims: claimList,
    effort,
    spans,
    record: prev?.record ?? null,
  };
  const saved = store.saveReceipt(receipt);
  return { receipt, found, moved: bet && was && was !== bet.id ? was : null, ...saved };
}

/** A session's cost in this repo so far, as its cost file knows it. */
function spanCost(r: Receipt): number {
  return r.spans.reduce((s, sp) => s + sp.cost_usd, 0);
}

/** Cost files in .bets/effort/ that git doesn't have yet. Empty if git can't tell. */
function uncommittedReceipts(store: Store): string[] {
  try {
    const out = execFileSync("git", ["status", "--porcelain", "--untracked-files=all", "--", relative(store.root, store.receiptsDir()) || "."], { cwd: store.root, stdio: ["ignore", "pipe", "ignore"] }).toString();
    return out.split("\n").filter((l) => l.trim()).map((l) => l.slice(3));
  } catch { return []; }
}

const UNCOMMITTED = (n: number) => `${n} session cost file(s) in .bets/effort/ aren't committed. Commit them with the work, or that cost stays on this machine only.`;

/** "By person" and "by environment" lines, when any session has a cost file. */
function byLines(sessions: Record<string, import("./model/types.js").SessionEffort>): string {
  const entries = Object.entries(sessions);
  if (!entries.some(([, s]) => s.who !== undefined)) return "";
  const fmt = (key: "who" | "where", none: string) => effortBy(entries, key).map((g) => `${g.name ?? none} ${usd(g.cost_usd)} (${g.sessions} session${g.sessions === 1 ? "" : "s"})`).join(" · ");
  return `\nBy person: ${fmt("who", "not recorded")}\nBy environment: ${fmt("where", "not recorded")}`;
}

async function cmdClaim(args: Args): Promise<void> {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { session: { type: "string" }, who: { type: "string" } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets claim <id> [--session <id>] [--who name]"));
  const session = values.session ?? process.env.CLAUDE_CODE_SESSION_ID;
  if (!session) throw new UserError("No session id here. Run this inside a Claude Code session, or pass --session <id>.");
  if (bet.decided_at) throw new UserError(`${bet.id} is decided, so its effort is closed. Open a new bet for new work.`);
  if (bet.origin === "retro") throw new UserError(`${bet.id} is a retro bet: it measures work that already shipped.`);
  const r = await writeReceipt(store, bet, session, { who: values.who, claim: true });
  store.event("claim", bet.id, actor(store), { session, who: r.receipt.who, where: r.receipt.where, ...(r.moved ? { from: r.moved } : {}) });
  const e = r.receipt.effort[bet.id];
  const before = r.moved ? r.receipt.effort[r.moved] : null;
  console.log(`This session (${session.slice(0, 8)}) now counts toward ${bet.id}${r.moved ? ` from now on. Its earlier work stays with ${r.moved}${before ? ` (${usd(before.cost_usd)})` : ""}` : `: ${e ? effortLine(totals({ [session]: e })) : "no calls yet"}`}.
Its cost is kept in ${relative(process.cwd(), r.path)}. Commit that file with the work (the aikyu-bets plugin stages it for you on each commit), or the cost stays on this machine.${r.receipt.who ? "" : "\nWho ran it isn't known here. Set AIKYU_BETS_WHO in this environment, or pass --who."}`);
}

async function cmdCapture(args: Args): Promise<void> {
  const { values } = parseArgs({ args, options: { session: { type: "string" }, transcript: { type: "string" }, stage: { type: "boolean" }, hook: { type: "boolean" }, json: { type: "boolean" } } });
  if (values.hook) {
    // From a hook: never fail, never print anything but the hook's answer.
    try { await captureFromHook(!!values.stage); } catch { /* silent */ }
    return;
  }
  const store = Store.open();
  const session = values.session ?? process.env.CLAUDE_CODE_SESSION_ID;
  if (!session) throw new UserError("No session id here. Run this inside a Claude Code session, or pass --session <id>.");
  const r = await captureSession(store, session, values.transcript ?? null, !!values.stage);
  if (values.json) { console.log(JSON.stringify(r ? { bet: currentBet(r.receipt), file: relative(store.root, r.path), changed: r.changed, staged: r.staged, receipt: r.receipt } : { bet: null }, null, 2)); return; }
  if (!r) { console.log(`This session (${session.slice(0, 8)}) has no calls in this repo yet, so there's nothing to record.`); return; }
  const bet = currentBet(r.receipt);
  const e = bet ? r.receipt.effort[bet] : null;
  const where = bet ? `${bet}, ${e ? effortLine(totals({ [session]: e })) : "no calls yet"}` : `not on any bet, ${usd(spanCost(r.receipt))} in this repo so far`;
  console.log(`${relative(process.cwd(), r.path)}: ${where}${r.changed ? "" : " (unchanged)"}${r.staged ? ". Staged for the next commit." : "."}${bet ? "" : " Run `aikyu-bets claim <id>` if it is for a bet."}`);
}

async function captureSession(store: Store, session: string, transcript: string | null, stage: boolean) {
  const { calls } = await sessionCalls(transcriptsDir(store.config()), session, transcript);
  const bet = betForSession(store, session, calls);
  // Nothing to record: no bet, no cost file yet, and no calls in this repo.
  if (!bet && !store.receipts().has(session) && !calls.some((c) => isUnder(c.cwd, store.repoPaths()))) return null;
  const r = await writeReceipt(store, bet, session, { transcript });
  let staged = false;
  if (stage) {
    try { execFileSync("git", ["add", "--", relative(store.root, r.path)], { cwd: store.root, stdio: "ignore" }); staged = true; } catch { /* not a git repo, or .bets is ignored */ }
  }
  return { ...r, staged };
}

/** PreToolUse on a `git commit`: refresh this session's cost file and stage it, so it lands in the commit. */
async function captureFromHook(stage: boolean): Promise<void> {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const session = typeof input?.session_id === "string" ? input.session_id : null;
  if (!session) return;
  const store = Store.open(typeof input.cwd === "string" ? input.cwd : process.cwd());
  const r = await captureSession(store, session, typeof input.transcript_path === "string" ? input.transcript_path : null, stage);
  if (!r || !r.staged) return;
  const bet = currentBet(r.receipt);
  const e = bet ? r.receipt.effort[bet] : null;
  const what = bet ? `this session's agent cost toward bet ${bet} (${e ? usd(e.cost_usd) : "$0"} so far)` : `this session's agent cost in this repo (${usd(spanCost(r.receipt))} so far; it isn't on a bet)`;
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: `aikyu-bets staged ${relative(store.root, r.path)}: ${what}, so it is committed with this work and \`aikyu-bets history\` can count it after this session ends. It is meant to be committed; leave it in.` } }));
}

// ---------- history (backfill) ----------

/** Every session that worked in this repo, from transcripts on this machine and the repo's cost files, each counted once. */
async function loadSessionCosts(store: Store | null, root: string, pricing: Pricing): Promise<SessionCost[]> {
  const paths = store ? store.repoPaths() : [root];
  const transcriptCalls = (await loadCalls(store)).calls.filter((c) => isUnder(c.cwd, paths));
  return sessionCosts(transcriptCalls, store ? store.receipts().values() : [], pricing, root, { who: whoAmI(), where: whereAmI() });
}

async function loadHistory(store: Store | null, opts: { since: string | null; ref?: string }): Promise<History> {
  const root = store?.root ?? findRepoRoot();
  if (!root) throw new UserError("Run this inside a git repository.");
  const ref = opts.ref ?? defaultRef(root);
  // Transcripts name the branch (main); git reads whichever of main and origin/main is newer.
  const rev = resolveRef(root, ref);
  let commits;
  try { commits = readGit(root, rev, opts.since); } catch (e) { throw new UserError(`${(e as Error).message}. Pass --ref <branch> to name the branch features land on.`); }
  const { pricing } = loadPricing(store, PACKAGE_DIR);
  const sessions = await loadSessionCosts(store, root, pricing);
  const calls = sessions.flatMap((x) => x.calls).filter((c) => !opts.since || c.ts >= Date.parse(opts.since));
  const betBranches = new Map<string, string[]>();
  for (const b of store?.bets() ?? []) for (const br of b.links.branches) betBranches.set(br, [...(betBranches.get(br) ?? []), b.id]);
  // Branches fast-forwarded into the default branch, as cloud sessions' branches often are: no merge
  // commit names them, but their tip is on it. Their own commits are the ones made after the
  // branch's agent work began, so a branch that never committed anything isn't taken for shipped work.
  const git = (args: string[]) => execFileSync("git", args, { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  const fastForwarded = new Map<string, Set<string>>();
  const firstCall = new Map<string, number>();
  for (const c of calls) if (c.branch && !NEVER_AUTO_BRANCHES.has(c.branch) && c.branch !== ref) firstCall.set(c.branch, Math.min(firstCall.get(c.branch) ?? Infinity, c.ts));
  for (const [branch, first] of firstCall) {
    try {
      const tip = [branch, `origin/${branch}`].find((r) => { try { git(["rev-parse", "--verify", "-q", `${r}^{commit}`]); return true; } catch { return false; } });
      if (!tip) continue;
      git(["merge-base", "--is-ancestor", tip, rev]);
      const own = git(["rev-list", `--since=${new Date(first).toISOString()}`, tip]).split("\n").filter(Boolean);
      if (own.length) fastForwarded.set(branch, new Set(own));
    } catch { /* not on the default branch */ }
  }
  const h = buildHistory(commits, calls, { ref, since: opts.since, pricing, idleGapMinutes: store?.config().idle_gap_minutes ?? 5, betBranches, fastForwarded });
  const lumps = sessions.filter((x) => x.source === "session record" && x.calls.some((c) => !opts.since || c.ts >= Date.parse(opts.since)));
  if (lumps.length) h.caveats.push(`${lumps.length} session(s) are counted from claude.ai's record: one total each, on the branch the session ended on. A session that worked on several branches or repos counts all of it there${lumps.some((x) => x.repos.length > 1) ? ` (${lumps.filter((x) => x.repos.length > 1).length} of them also worked in other repos)` : ""}.`);
  // Unmerged branches that still exist here: size them against the default branch.
  for (const u of h.units) {
    if (u.shipped_at || !u.branch || fastForwarded.has(u.branch)) continue;
    try {
      const stat = execFileSync("git", ["diff", "--shortstat", `${rev}...${u.branch}`], { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString();
      const n = [...stat.matchAll(/(\d+) (?:insertions?|deletions?)/g)].reduce((t, m) => t + Number(m[1]), 0);
      u.lines_changed = n || null;
    } catch { /* branch not here */ }
  }
  return h;
}

/** Resolve history units for a retro bet: their measured sessions (frozen), lines, and any estimate. */
async function retroFrom(store: Store, ids: string[], ref?: string) {
  const h = await loadHistory(store, { since: null, ref });
  const units = ids.map((id) => {
    const u = h.units.find((x) => x.id === id || (id.startsWith("commit:") && x.commits.some((c) => c.startsWith(id.slice(7)))));
    if (!u) throw new UserError(`No history unit "${id}". Run \`aikyu-bets history\` to see them (ids look like branch:feat/x or commit:1a2b3c4).`);
    return u;
  });
  const taken = store.bets().filter((b) => b.retro?.units.some((x) => units.some((u) => u.id === x)));
  if (taken.length) throw new UserError(`Already in a retro bet: ${taken.map((b) => `${b.id} (${b.retro!.units.join(", ")})`).join("; ")}. A unit's cost is counted once.`);
  const sessions = Object.assign({}, ...units.map((u) => u.effort.sessions));
  const est = units.filter((u) => u.estimate);
  const sum = (k: "cost_usd" | "low_usd" | "high_usd") => Math.round(est.reduce((s, u) => s + u.estimate![k], 0) * 100) / 100;
  const lines = units.filter((u) => u.lines_changed !== null);
  const shippedDates = units.map((u) => u.shipped_at).filter((d): d is string => !!d).sort();
  return {
    units: units.map((u) => u.id), sessions, first: totals(sessions).first,
    shipped_at: shippedDates.at(-1) ?? null,
    lines_changed: lines.length ? lines.reduce((s, u) => s + u.lines_changed!, 0) : null,
    ai_marked: units.some((u) => u.ai_marked),
    estimate: est.length ? { cost_usd: sum("cost_usd"), low_usd: sum("low_usd"), high_usd: sum("high_usd"), basis: est.map((u) => `${u.id}: ${u.estimate!.basis}`).join("; ") } : null,
  };
}

async function cmdHistory(args: Args): Promise<void> {
  const { values } = parseArgs({ args, options: { since: { type: "string" }, days: { type: "string" }, ref: { type: "string" }, json: { type: "boolean" }, limit: { type: "string" }, all: { type: "boolean" } } });
  let store: Store | null = null;
  try { store = Store.open(); } catch { /* history works before init */ }
  const since = date(values.since, "since") ?? addDays(todayStr(), -(num(values.days, "days") ?? 180));
  const h = await loadHistory(store, { since, ref: values.ref });
  if (values.json) { console.log(JSON.stringify(h, null, 2)); return; }
  // By default show what's worth a look: units with agent work, estimates, or real size.
  const shown = values.all ? h.units : h.units.filter((u) => u.effort.calls > 0 || u.estimate || (u.lines_changed ?? 0) >= 50);
  const limit = num(values.limit, "limit") ?? 40;
  console.log(`What already shipped on ${h.ref} since ${since}, and what the agent spent on it (API-equivalent)\n`);
  if (!shown.length) console.log("Nothing found. Try --days 365, --ref <branch>, or --all.");
  else console.log(table(["unit", "shipped", "title", "lines", "AI", "agent cost", "bet"], shown.slice(0, limit).map((u) => [
    u.id.length > 34 ? u.id.slice(0, 33) + "…" : u.id, u.shipped_at ?? "not merged", u.title.length > 40 ? u.title.slice(0, 39) + "…" : u.title,
    u.lines_changed ?? "-", u.ai_marked ? "yes" : "",
    u.effort.calls ? usd(u.effort.cost_usd) + (u.effort.unpriced_models.length ? "+?" : "") + (u.effort.method.includes("between") ? " *" : "") : u.estimate ? `~${usd(u.estimate.cost_usd)}` : "unknown",
    u.bets.join(", ") || (h.units.length ? "" : ""),
  ])));
  if (shown.length > limit) console.log(`... and ${shown.length - limit} more (--limit to show them)`);
  const t = h.totals;
  console.log(`\n${t.measured} unit(s) measured: ${usd(t.measured_usd)}.${t.estimated ? ` ${t.estimated} estimated: ~${usd(t.estimated_usd)} (range ${usd(t.estimated_low_usd)} to ${usd(t.estimated_high_usd)}).` : ""} ${t.unknown} unknown.`);
  if (shown.some((u) => u.effort.method.includes("between"))) console.log("* includes calls made on the default branch before this commit (between commits).");
  if (h.rate) console.log(`Your rate in this repo: $${h.rate.usd_per_line}/changed line (median of ${h.rate.basis_units} measured units; middle half ${"$"}${h.rate.low} to ${"$"}${h.rate.high}).`);
  for (const c of h.caveats) console.log(`- ${c}`);
  console.log(`\nTo review a shipped feature: group its units, then
  aikyu-bets open --retro --from <unit> [--from <unit> ...] --title ... --hypothesis "what it was meant to do" --metric ... --threshold ... --kill-at ... --guardrail ... --limit ...
In Claude Code, say "backfill bets for this repo" and the skill groups units into features with you.`);
}

async function cmdSessions(args: Args): Promise<void> {
  const { values } = parseArgs({ args, options: { days: { type: "string" }, json: { type: "boolean" }, limit: { type: "string" } } });
  let store: Store | null = null;
  try { store = Store.open(); } catch { /* works before init, from this machine's transcripts */ }
  const root = store?.root ?? findRepoRoot();
  if (!root) throw new UserError("Run this inside a git repository.");
  const { pricing } = loadPricing(store, PACKAGE_DIR);
  const days = num(values.days, "days");
  const since = days === undefined ? null : addDays(todayStr(), -days);
  const all = (await loadSessionCosts(store, root, pricing)).filter((x) => !since || (x.last ?? "") >= since);
  if (values.json) { console.log(JSON.stringify(all.map(({ calls: _c, ...x }) => x), null, 2)); return; }
  const limit = num(values.limit, "limit") ?? 60;
  console.log(`Claude Code sessions that worked in this repo${since ? ` since ${since}` : ""}, and what each cost (API-equivalent)\n`);
  if (!all.length) console.log("None found. Sessions on this machine are read from their transcripts; cloud sessions from .bets/effort/ (written at each commit by the aikyu-bets plugin, or by import-sessions).");
  else console.log(table(["last active", "cost", "from", "who", "where", "branch", "session"], all.slice(0, limit).map((x) => [
    (x.last ?? "").slice(0, 10), usd(x.cost_usd) + (x.repos.length > 1 ? "*" : ""), x.source, x.who ?? "unknown", x.where ?? "", (x.branches.at(-1) ?? "-").slice(0, 34),
    x.title ? (x.title.length > 44 ? x.title.slice(0, 43) + "…" : x.title) : x.key.slice(0, 20),
  ])));
  if (all.length > limit) console.log(`... and ${all.length - limit} more (--limit to show them)`);
  const total = all.reduce((t, x) => t + x.cost_usd, 0);
  const by = (src: CostSource) => all.filter((x) => x.source === src).length;
  console.log(`\n${all.length} session(s): ${usd(total)}. From transcripts: ${by("transcript")}; from cost files: ${by("cost file")}; from claude.ai session records: ${by("session record")}.`);
  const shared = all.filter((x) => x.repos.length > 1);
  if (shared.length) console.log(sharedNote(shared.length, shared.reduce((t, x) => t + x.cost_usd, 0)));
  console.log("- Each session is counted once, from whichever source has the most cost. A session record covers every repo the session touched.");
  console.log("- Cloud sessions from before the plugin recorded them aren't here until imported. In Claude Code, say \"import my cloud sessions for this repo\".");
}

/** The footnote for sessions marked * : their cost is the whole session's, across repos. */
function sharedNote(n: number, cost: number): string {
  return `* ${n} session(s) also worked in other repos: ${usd(cost)} of the total is their whole cost, not this repo's share. claude.ai doesn't split a session's cost by repo.`;
}

/** owner/name of the repo's origin remote, lower-cased, or null. */
function repoSlug(root: string): string | null {
  try {
    const url = execFileSync("git", ["remote", "get-url", "origin"], { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    const m = url.replace(/\.git$/, "").match(/[/:]([^/:]+)\/([^/:]+)$/);
    return m ? `${m[1]}/${m[2]}`.toLowerCase() : null;
  } catch { return null; }
}

interface ImportItem {
  cloud_session: string; transcript_session?: string | null; title?: string | null; created_at: string; updated_at: string;
  environment_kind?: string; repos: string[]; branch?: string | null; model?: string | null;
  usage: { cost_usd: number; input_tokens: number; output_tokens: number; cache_write_tokens: number; cache_read_tokens: number };
}

function importItemProblems(v: unknown, i: number): string[] {
  const at = `item ${i}`;
  if (typeof v !== "object" || v === null) return [`${at} is not an object`];
  const o = v as Record<string, unknown>;
  const p: string[] = [];
  if (typeof o.cloud_session !== "string" || !/^(session|cse)_/.test(o.cloud_session)) p.push(`${at}: cloud_session must be a claude.ai session id (session_…)`);
  for (const k of ["created_at", "updated_at"]) if (typeof o[k] !== "string" || Number.isNaN(Date.parse(o[k] as string))) p.push(`${at}: ${k} must be an ISO time`);
  if (!Array.isArray(o.repos) || !o.repos.every((r) => typeof r === "string")) p.push(`${at}: repos must be a list of owner/name`);
  const u = o.usage as Record<string, unknown> | undefined;
  if (typeof u !== "object" || u === null) p.push(`${at}: usage is missing`);
  else for (const k of ["cost_usd", "input_tokens", "output_tokens", "cache_write_tokens", "cache_read_tokens"]) if (typeof u[k] !== "number" || !Number.isFinite(u[k]) || (u[k] as number) < 0) p.push(`${at}: usage.${k} must be a number >= 0`);
  for (const k of ["transcript_session", "title", "branch", "model", "environment_kind"]) if (o[k] !== undefined && o[k] !== null && typeof o[k] !== "string") p.push(`${at}: ${k} must be a string or null`);
  return p;
}

async function cmdImportSessions(args: Args): Promise<void> {
  const { values } = parseArgs({ args, options: { file: { type: "string" }, who: { type: "string" }, repo: { type: "string" }, "dry-run": { type: "boolean" }, "no-titles": { type: "boolean" } } });
  const store = Store.open();
  const slug = (values.repo ?? repoSlug(store.root))?.toLowerCase() ?? null;
  if (!values.file) {
    console.log(`Usage: aikyu-bets import-sessions --file sessions.json [--who name] [--repo owner/name] [--no-titles] [--dry-run]
This repo: ${slug ?? "unknown (no origin remote; pass --repo owner/name)"}
The file is a JSON list, one item per claude.ai session, read with the claude-code-remote tools (get_session):
  {"cloud_session": "session_…", "transcript_session": null, "title": "…", "created_at": "…", "updated_at": "…",
   "environment_kind": "anthropic_cloud", "repos": ["owner/name"], "branch": "claude/…", "model": "…",
   "usage": {"cost_usd": 0, "input_tokens": 0, "output_tokens": 0, "cache_write_tokens": 0, "cache_read_tokens": 0}}
In Claude Code, say "import my cloud sessions for this repo" and the skill reads them for you.`);
    return;
  }
  if (!slug) throw new UserError("This repo has no origin remote, so imported sessions can't be matched to it. Pass --repo owner/name.");
  let items: unknown;
  try { items = JSON.parse(readFileSync(values.file, "utf8")); } catch (e) { throw new UserError(`Could not read ${values.file}: ${(e as Error).message.split("\n")[0]}`); }
  if (!Array.isArray(items)) throw new UserError(`${values.file} must hold a JSON list.`);
  const problems = items.flatMap((v, i) => importItemProblems(v, i));
  if (problems.length) throw new UserError(`${values.file} has problems; nothing was imported:\n  ${problems.join("\n  ")}`);
  const receipts = [...store.receipts().values()];
  const rows: (string | number)[][] = [];
  const skipped: string[] = [];
  let written = 0, total = 0, shared = 0, sharedCost = 0;
  for (const it of items as ImportItem[]) {
    const cloud = cloudId(it.cloud_session)!;
    if (!it.repos.some((r) => r.toLowerCase() === slug)) { skipped.push(`${it.title ?? cloud} (${it.repos.join(", ") || "no repo"})`); continue; }
    const record = {
      read_at: nowIso(), title: values["no-titles"] ? null : it.title ?? null, branch: it.branch ?? null, from: new Date(it.created_at).toISOString(), to: new Date(it.updated_at).toISOString(),
      model: it.model ?? null, cost_usd: it.usage.cost_usd, input_tokens: it.usage.input_tokens, output_tokens: it.usage.output_tokens,
      cache_write_tokens: it.usage.cache_write_tokens, cache_read_tokens: it.usage.cache_read_tokens, repos: it.repos,
    };
    const prev = receipts.find((r) => r.cloud_session === cloud || (it.transcript_session && r.session === it.transcript_session) || r.session === cloud);
    // A session's totals only grow: keep a bigger record already in the file.
    const keep = prev?.record && prev.record.cost_usd > record.cost_usd;
    const receipt: Receipt = prev
      ? { ...prev, cloud_session: cloud, record: keep ? prev.record : record, updated_at: nowIso() }
      : {
        version: 3, session: it.transcript_session ?? cloud, cloud_session: cloud, who: values.who ?? whoAmI(),
        where: it.environment_kind === "bridge" ? "local" : "cloud", branch: it.branch ?? null, updated_at: nowIso(),
        claims: [], effort: {}, spans: [], record,
      };
    let changed = true;
    if (!values["dry-run"]) changed = store.saveReceipt(receipt).changed;
    if (changed) written++;
    total += receipt.record!.cost_usd;
    const isShared = (receipt.record!.repos?.length ?? 0) > 1;
    if (isShared) { shared++; sharedCost += receipt.record!.cost_usd; }
    rows.push([record.to.slice(0, 10), usd(receipt.record!.cost_usd) + (isShared ? "*" : ""), receipt.where, (record.branch ?? "-").slice(0, 34), (record.title ?? cloud).slice(0, 44), prev ? "updated" : "new"]);
  }
  if (rows.length) console.log(table(["last active", "cost", "where", "branch", "session", "file"], rows));
  console.log(`\n${rows.length} session(s) for ${slug}: ${usd(total)} as claude.ai recorded it.${values["dry-run"] ? " Dry run: nothing written." : ` ${written} cost file(s) written in ${relative(process.cwd(), store.receiptsDir()) || "."}; commit them.`}`);
  if (shared) console.log(sharedNote(shared, sharedCost));
  if (skipped.length) console.log(`Skipped ${skipped.length} session(s) for other repos: ${skipped.slice(0, 10).join("; ")}${skipped.length > 10 ? "; …" : ""}`);
  console.log("`aikyu-bets sessions` lists every session with its cost; `aikyu-bets history` puts them against what shipped.");
}

// ---------- commands ----------

type Args = string[];

function cmdInit(args: Args): void {
  const { values } = parseArgs({ args, options: { owner: { type: "string" }, force: { type: "boolean" } } });
  const root = findRepoRoot() ?? process.cwd();
  const store = new Store(root);
  if (store.initialized && !values.force) throw new UserError(`.bets/ already exists in ${root}. Nothing to do.`);
  mkdirSync(join(store.dir, "bets"), { recursive: true });
  mkdirSync(join(store.dir, "reviews"), { recursive: true });
  const owner = values.owner ?? actor(null);
  const cfg = readFileSync(join(PACKAGE_DIR, "templates", "config.yaml"), "utf8").replace("owner: null", `owner: ${JSON.stringify(owner)}`);
  const write = (name: string, content: string) => { if (!existsSync(join(store.dir, name))) writeFileSync(join(store.dir, name), content); };
  write("config.yaml", cfg);
  write("policy.yaml", readFileSync(join(PACKAGE_DIR, "templates", "policy.yaml"), "utf8"));
  write(".gitattributes", GITATTRIBUTES);
  if (!existsSync(join(store.dir, "pricing.yaml"))) copyFileSync(join(PACKAGE_DIR, "templates", "pricing.example.yaml"), join(store.dir, "pricing.yaml"));
  store.event("init", null, owner);
  console.log(`Created ${relative(process.cwd(), store.dir) || ".bets"}/ in ${root}
  config.yaml   owner, adapter, idle gap
  policy.yaml   what must never be tested (edit this)
  pricing.yaml  model prices for cost; check them against the provider's current price page
  .gitattributes  lets git merge events.jsonl when several people or sessions add to it

Commit .bets/ with your code. Secrets never go in it.
Next: open a bet before you build. In Claude Code, say "open a bet for <feature>".`);
}

async function cmdOpen(args: Args): Promise<void> {
  const { values } = parseArgs({
    args,
    options: {
      id: { type: "string" }, title: { type: "string" }, description: { type: "string" }, hypothesis: { type: "string" },
      metric: { type: "string" }, kind: { type: "string" }, event: { type: "string" }, "denominator-event": { type: "string" }, query: { type: "string" },
      direction: { type: "string" }, threshold: { type: "string" }, "kill-at": { type: "string" }, kill: { type: "string" },
      guardrail: { type: "string" }, "guardrail-kind": { type: "string" }, "guardrail-event": { type: "string" }, "guardrail-denominator-event": { type: "string" },
      "guardrail-query": { type: "string" }, "guardrail-direction": { type: "string" }, limit: { type: "string" }, tolerance: { type: "string" },
      review: { type: "string" }, window: { type: "string" }, p: { type: "string" }, branch: { type: "string", multiple: true },
      "no-branch": { type: "boolean" }, owner: { type: "string" }, "policy-ok": { type: "string" }, "policy-applies": { type: "string" },
      "effort-from": { type: "string" }, follows: { type: "string" },
      retro: { type: "boolean" }, from: { type: "string", multiple: true }, shipped: { type: "string" }, ref: { type: "string" },
      why: { type: "string" }, evidence: { type: "string" }, riskiest: { type: "string" }, premortem: { type: "string" },
      sharpened: { type: "boolean" }, challenge: { type: "string", multiple: true },
      stage: { type: "string" }, control: { type: "string" }, budget: { type: "string" }, cpa: { type: "string" },
      "agent-budget": { type: "string" },
    },
  });
  const retro = !!values.retro;
  const demand = oneOf(values.stage ?? "build", STAGES, "stage") === "demand";
  const agentBudget = num(values["agent-budget"], "agent-budget") ?? null;
  if (agentBudget !== null && !(agentBudget > 0)) throw new UserError("--agent-budget must be above 0: what the feature is worth in agent spend, in USD.");
  if (agentBudget !== null && retro) throw new UserError("A retro bet has no agent budget: its work was done before the bet. Drop --agent-budget.");
  if (demand && retro) throw new UserError("A demand test runs before anything is built, so it can't be a retro bet.");
  if (!demand && (values.control || values.budget || values.cpa)) throw new UserError("--control, --budget and --cpa are for demand tests: add --stage demand.");
  if (demand && (values.metric || values.guardrail || values.limit || values.tolerance || values.kind || values.direction)) throw new UserError(`A demand test's metric and guardrail are fixed: ${DEMAND_METRIC} (the feature ads' signups per dollar ÷ the control's), and ${DEMAND_GUARDRAIL} (the budget). Drop --metric, --guardrail, --limit, --tolerance, --kind and --direction.`);
  if (!retro && (values.from || values.shipped)) throw new UserError("--from and --shipped are for retro bets: add --retro.");
  if (retro && values.p) throw new UserError("A retro bet has no prediction: the feature has shipped, so the outcome may already be visible. Drop --p.");
  const why = values.why?.trim();
  if (!retro && !why) throw new UserError(`--why is required: one sentence, in your own words, on why you believe this will work. Not what it does; why it matters to the people it's for. (The AI never writes this part.)`);
  const evidence = oneOf(values.evidence, EVIDENCE, "evidence");
  if (why && !evidence) throw new UserError(`--evidence observed|assumed is required with --why: is your reason something you've seen users do or ask for (observed), or something you believe (assumed)? Both are fine; the track record will show which kind holds up.`);
  if (!why && (evidence || values.riskiest || values.premortem || values.sharpened || values.challenge)) throw new UserError("--evidence, --riskiest, --premortem, --sharpened and --challenge go with --why.");
  const challenges = (values.challenge ?? []).map((c) => c.trim()).filter(Boolean);
  if (challenges.length > 5) throw new UserError("At most 5 --challenge entries: keep the ones that changed your mind or that you chose to ignore.");
  if (retro && values.branch) throw new UserError("A retro bet takes its effort from history units, not branches. Use --from branch:<name> (see `aikyu-bets history`).");
  const store = Store.open();
  const cfg = store.config();
  const policy = store.policy();
  const title = need(values.title, "--title is required: what are you building, in a few words?");
  const id = values.id ?? slug(title);
  if (store.hasBet(id)) throw new UserError(`A bet called "${id}" already exists. Pass --id to choose another.`);
  const hypothesis = need(values.hypothesis, `--hypothesis is required: "We believe <change> will cause <result> for <users>."`);
  const metric = demand ? DEMAND_METRIC : need(values.metric, "--metric is required: the one number that decides the bet (e.g. thank_you_rate_7d).");
  const direction = oneOf(values.direction ?? "increase", ["increase", "decrease"] as const, "direction") as Direction;
  const threshold = need(num(values.threshold, "threshold"), demand ? "--threshold is required: the lift over the control that counts as a win, e.g. 2 for twice the signups per dollar." : "--threshold is required: what value of the metric counts as a win?");
  if (demand && threshold <= 1) throw new UserError("A demand test's --threshold is a lift over the control, so it must be above 1 (e.g. 2 = twice the signups per dollar).");
  const killAt = demand ? num(values["kill-at"], "kill-at") ?? 1 : need(num(values["kill-at"], "kill-at"), `--kill-at is required: the value of ${metric} at which you'd remove the feature.`);
  const budget = demand ? need(num(values.budget, "budget"), "--budget is required for a demand test: the total ad spend for both arms, fixed before the ads run. `aikyu-bets budget --cpa <your cost per signup>` helps pick it.") : undefined;
  if (budget !== undefined && !(budget > 0)) throw new UserError("--budget must be above 0.");
  const control = demand ? need(values.control?.trim() || undefined, "--control is required: what the control ad says (your current pitch), so the feature has something to beat.") : undefined;
  const cpa = num(values.cpa, "cpa");
  if (cpa !== undefined && !(cpa > 0)) throw new UserError("--cpa must be above 0: what one signup costs today with your current ads.");
  const guardrail = demand ? DEMAND_GUARDRAIL : need(values.guardrail, "--guardrail is required: a metric that must not get worse.");
  const limit = demand ? Math.round(budget! * 1.1 * 100) / 100 : num(values.limit, "limit");
  const tolerance = demand ? undefined : num(values.tolerance, "tolerance");
  if (limit === undefined && tolerance === undefined) throw new UserError("Give the guardrail a --limit (absolute bound) or a --tolerance (e.g. 0.1 = may not get more than 10% worse than baseline).");
  const window = num(values.window, "window") ?? (demand ? 7 : cfg.default_window_days);
  const review = retro
    ? date(values.review, "review") ?? todayStr()
    : need(date(values.review, "review"), `--review YYYY-MM-DD is required: when will you read the result? Allow the ${window}-day window after launch.`);
  const p = retro ? null : need(num(values.p, "p"), "--p is required: your probability it hits, from 0.05 to 0.95.");
  if (p !== null && (p < 0.05 || p > 0.95)) throw new UserError("--p must be between 0.05 and 0.95. Nobody is 0% or 100% sure.");
  if (!retro && review <= todayStr()) throw new UserError(`--review must be in the future (got ${review}).`);
  if (retro && review < todayStr()) throw new UserError(`--review can't be in the past (got ${review}). Today is fine: a retro bet can be reviewed straight away.`);
  const from = retro ? await retroFrom(store, need(values.from, "--from is required with --retro: one or more units from `aikyu-bets history`, e.g. --from branch:feat/search --from commit:1a2b3c4."), values.ref) : null;
  const shipped = retro ? date(values.shipped, "shipped") ?? from!.shipped_at : null;
  if (retro && !shipped) throw new UserError("None of these units has landed on the default branch yet. Pass --shipped YYYY-MM-DD, or open a normal bet instead (it isn't shipped, so it can still be a forecast).");

  const owner = values.owner ?? actor(store);
  const at = nowIso();
  const split = (s?: string) => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : []);
  const pol = checkPolicy(policy, split(values["policy-ok"]), split(values["policy-applies"]), owner, at);
  if (pol.applies.length) {
    store.event("open_refused", id, owner, { rules: pol.applies.map((r) => r.id) });
    throw new UserError(`This bet can't open. You confirmed it touches a rule in policy.yaml:\n${pol.applies.map((r) => `  ${r.id}: "${r.rule}"`).join("\n")}`);
  }
  if (pol.unconfirmed.length) {
    throw new UserError(`Confirm each never-test rule doesn't apply before opening:\n${pol.unconfirmed.map((r) => `  ${r.id}: "${r.rule}"`).join("\n")}\nThen pass --policy-ok ${pol.unconfirmed.map((r) => r.id).join(",")} (or --policy-applies <id> if one does).`);
  }

  let branches = values.branch ?? [];
  if (!retro && !branches.length && !values["no-branch"]) {
    const b = currentBranch(store.root);
    if (b && !NEVER_AUTO_BRANCHES.has(b)) branches = [b];
  }
  const blocked = branches.filter((b) => NEVER_AUTO_BRANCHES.has(b));
  if (blocked.length) throw new UserError(`Can't link ${blocked.join(", ")}: effort on main branches is never auto-attributed. Use a feature branch, or link sessions with \`aikyu-bets link ${id} --session <id>\`.`);

  const killDir = direction === "increase" ? "below" : "above";
  const bet: Bet = {
    id, title, ...(values.description ? { description: values.description } : {}), owner, created_at: at, status: retro ? "live" : "open",
    origin: retro ? "retro" : "forward",
    stage: demand ? "demand" : "build",
    agent_budget_usd: agentBudget,
    demand: demand ? {
      control: control!, budget_usd: budget!, readings: [],
      plan: cpa !== undefined ? { control_cpa: cpa, detectable_lift: detectableLift({ control_cpa: cpa, total_usd: budget!, bar: threshold }) } : null,
    } : null,
    retro: retro ? { units: from!.units, shipped_at: shipped!, lines_changed: from!.lines_changed, ai_marked: from!.ai_marked, estimate: from!.estimate } : null,
    hypothesis,
    reasoning: why ? { why, evidence: evidence!, riskiest_assumption: values.riskiest?.trim() || null, premortem: values.premortem?.trim() || null, sharpened: !!values.sharpened, ai_challenges: challenges } : null,
    primary_metric: {
      name: metric, kind: demand ? "custom" : (oneOf(values.kind ?? "rate", ["rate", "count", "mean", "custom"] as const, "kind") as MetricKind),
      ...(values.event ? { event: values.event } : {}), ...(values["denominator-event"] ? { denominator_event: values["denominator-event"] } : {}),
      ...(values.query ? { query: values.query } : {}), direction, threshold, kill_threshold: killAt,
    },
    guardrail: {
      name: guardrail, kind: demand ? "custom" : (oneOf(values["guardrail-kind"] ?? "rate", ["rate", "count", "mean", "custom"] as const, "guardrail-kind") as MetricKind),
      ...(values["guardrail-event"] ? { event: values["guardrail-event"] } : {}), ...(values["guardrail-denominator-event"] ? { denominator_event: values["guardrail-denominator-event"] } : {}),
      ...(values["guardrail-query"] ? { query: values["guardrail-query"] } : {}),
      direction: (oneOf(values["guardrail-direction"] ?? "decrease", ["increase", "decrease"] as const, "guardrail-direction") as Direction),
      ...(limit !== undefined ? { limit } : {}), ...(tolerance !== undefined ? { tolerance } : {}),
    },
    window_days: window, review_date: review,
    kill_rule: values.kill ?? (demand
      ? `Don't build it if the feature ads bring signups at below ${killAt}× the control's rate per dollar once the $${budget} budget is spent.`
      : `Remove if ${metric} is ${killDir} ${killAt} after ${window} days with n >= ${policy.min_sample}.`),
    prediction: p,
    ai_prediction: null,
    links: { branches, sessions: [], flag: null, experiment: null, follows: values.follows ?? null },
    effort_from: retro ? from!.first ?? `${shipped}T00:00:00.000Z` : values["effort-from"] ? `${date(values["effort-from"], "effort-from")}T00:00:00.000Z` : at,
    live_at: retro ? shipped : null, policy_confirmations: pol.confirmations, sensitive_areas: sensitiveMatches(policy, title, values.description, hypothesis),
    extends: 0, evidence: [], effort: retro ? { updated_at: at, sessions: from!.sessions } : { updated_at: null, sessions: {} }, reviews: [], decision: null, decided_at: null,
    feature_record: null,
  };
  validateBet(JSON.parse(JSON.stringify(bet)), `bet ${id}`);
  store.saveBet(bet);
  const sessionNow = !retro ? process.env.CLAUDE_CODE_SESSION_ID : undefined;
  const claim = sessionNow ? await writeReceipt(store, bet, sessionNow, { claim: true }) : null;
  const claimNote = [
    ...(claim ? [`This session counts toward it${claim.moved ? ` from now on; its earlier work stays with ${claim.moved}` : ""}. Its cost is kept in ${relative(process.cwd(), claim.path)}: commit that file with the work.`] : []),
    ...(retro ? [] : [agentBudget !== null
      ? `Agent budget: $${agentBudget.toFixed(2)}. \`show\` and \`status\` track spend against it; past 2× it, they say stop and decide.`
      : `No agent budget. Next time, \`aikyu-bets anchor "<idea>"\` shows what past work cost, then pass --agent-budget USD.`]),
  ].join("\n");
  store.event("open", id, owner, { prediction: p, branches, origin: bet.origin, ...(demand ? { stage: "demand", budget_usd: budget } : {}), evidence: evidence ?? null, sharpened: !!values.sharpened, ...(retro ? { units: from!.units } : {}), policy_confirmations: pol.confirmations.map((c) => c.rule) });
  if (retro) {
    const t = totals(bet.effort.sessions);
    const e = bet.retro!.estimate;
    console.log(`Opened retro bet ${id} for work shipped ${shipped} (${from!.units.join(", ")}). Review ${review}.
Win: ${metric} ${direction === "increase" ? ">=" : "<="} ${threshold}. Kill: ${direction === "increase" ? "below" : "above"} ${killAt}.
Measured agent effort: ${effortLine(t)}${e ? `\nEstimated, older work with no transcripts: ${usd(e.cost_usd)} (range ${usd(e.low_usd)} to ${usd(e.high_usd)}). Kept apart from measured cost.` : ""}
No prediction: retro bets never count toward calibration. Record a reading, then \`aikyu-bets review ${id}\`.`);
    return;
  }
  if (demand) {
    const pl = bet.demand!.plan;
    console.log(`Opened demand test ${id} (review ${review}). Prediction ${Math.round(p! * 100)}%.
Win: the feature ads bring at least ${threshold}× the control's signups per dollar, and the 95% interval clears 1×. Don't build: below ${killAt}×.
Budget: $${budget} for both arms, split evenly, fixed now. Control: "${control}".${pl ? `
At $${pl.control_cpa} per signup today, $${budget} catches a real lift of ${pl.detectable_lift === null ? "no size under 20×: raise the budget or lower the bar" : `about ${pl.detectable_lift}× or more`} 80% of the time. A real lift right at your ${threshold}× bar reads as a hit only about half the time.` : `
Pass --cpa next time, or run \`aikyu-bets budget --cpa <cost per signup> --bar ${threshold}\`, to see what this budget can catch.`}
Tag every link with utm_campaign=bet-${id}. Put all the feature ad versions in one arm, and judge them together.
When the ads go out: \`aikyu-bets live ${id}\`. When they finish: \`aikyu-bets demand ${id} --feature-signups N --feature-spend USD --control-signups N --control-spend USD\`.`);
    if (claimNote) console.log(claimNote);
    return;
  }
  console.log(`Opened bet ${id} (review ${review}).${branches.length ? ` Branch ${branches.join(", ")} is linked.` : " No branch linked yet."}
Prediction ${Math.round(p! * 100)}%. Win: ${metric} ${direction === "increase" ? ">=" : "<="} ${threshold}. Kill: ${killDir} ${killAt}.
Guardrail: ${guardrail} ${limit !== undefined ? `stays ${bet.guardrail.direction === "decrease" ? "at or below" : "at or above"} ${limit}` : ""}${limit !== undefined && tolerance !== undefined ? " and " : ""}${tolerance !== undefined ? `moves no more than ${tolerance * 100}% the wrong way` : ""}.`);
  if (claimNote) console.log(claimNote);
  if (bet.sensitive_areas.length) console.log(`Sensitive area(s): ${bet.sensitive_areas.join(", ")}. Take extra care with who sees this and what you measure.`);
  const alike = similarBets([title, hypothesis, why ?? ""].join(" "), store.bets()).filter((m) => m.bet.id !== id && m.bet.decision && m.bet.decision.value !== "keep").slice(0, 3);
  if (alike.length) console.log(`Looks like earlier bets: ${alike.map((m) => `${m.bet.id} (${m.bet.decision!.value}: "${m.bet.decision!.why}")`).join("; ")}. Worth asking what's different this time.`);
}

function overdue(b: Bet, today: string): boolean {
  return !b.decision && b.status !== "draft" && today > addDays(b.review_date, 7);
}

function due(b: Bet, today: string): boolean {
  return !b.decision && (b.status === "live" || b.status === "in_review") && today >= b.review_date;
}

function cmdList(args: Args): void {
  const { values } = parseArgs({ args, options: { status: { type: "string" }, overdue: { type: "boolean" }, json: { type: "boolean" } } });
  const status = oneOf(values.status, STATUSES, "status");
  const store = Store.open();
  const today = todayStr();
  const bets = store.bets().filter((b) => (!status || b.status === status) && (!values.overdue || overdue(b, today)));
  if (values.json) { console.log(JSON.stringify(bets.map((b) => ({ id: b.id, title: b.title, status: b.status, origin: b.origin, owner: b.owner, review_date: b.review_date, prediction: b.prediction, record: b.feature_record?.file ?? null, outcome: b.reviews.at(-1)?.outcome ?? null, decision: b.decision?.value ?? null, due: due(b, today), overdue: overdue(b, today) })), null, 2)); return; }
  if (!bets.length) { console.log("No bets yet. Open one before you build: aikyu-bets open --help"); return; }
  console.log(table(["id", "status", "review", "p", "outcome", "decision", "cost", "record", "owner"], bets.map((b) => [
    b.id, b.status + (overdue(b, today) ? " (overdue)" : due(b, today) ? " (due)" : ""), b.review_date, b.origin === "retro" ? "retro" : pct(b.prediction),
    b.reviews.at(-1)?.outcome ?? "-", b.decision?.value ?? "-", usd(totals(b.effort.sessions).cost_usd), b.feature_record ? "yes" : b.status === "open" || b.status === "draft" ? "-" : "missing", b.owner,
  ])));
}

async function cmdShow(args: Args): Promise<void> {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { json: { type: "boolean" }, "no-refresh": { type: "boolean" } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets show <id>"));
  const t = values["no-refresh"] ? totals(bet.effort.sessions) : await refreshEffort(store, bet);
  if (values.json) { console.log(JSON.stringify({ ...bet, ai_prediction: aiView(bet), effort_totals: t }, null, 2)); return; }
  const pm = bet.primary_metric, g = bet.guardrail;
  console.log(`${bet.title}  [${bet.id}]  ${bet.status}${overdue(bet, todayStr()) ? " (overdue)" : ""}
Owner ${bet.owner} · opened ${bet.created_at.slice(0, 10)} · live ${bet.live_at ?? "not yet"} · review ${bet.review_date} · ${bet.origin === "retro" ? `retro bet (shipped ${bet.retro?.shipped_at}, from ${bet.retro?.units.join(", ")}), no prediction` : `prediction ${pct(bet.prediction)}`}
AI prediction: ${!bet.ai_prediction ? "none" : aiRevealed(bet) ? `${pct(bet.ai_prediction.p)} (${bet.ai_prediction.model})` : `sealed until review (${bet.ai_prediction.model})`}

Hypothesis: ${bet.hypothesis.trim()}${bet.reasoning ? `\nWhy (${bet.reasoning.evidence}${bet.reasoning.sharpened ? ", sharpened" : ""}): ${bet.reasoning.why}${bet.reasoning.riskiest_assumption ? `\nRiskiest assumption: ${bet.reasoning.riskiest_assumption}` : ""}${bet.reasoning.premortem ? `\nPre-mortem: ${bet.reasoning.premortem}` : ""}` : ""}
Decides it: ${pm.name} (${pm.kind}) ${pm.direction === "increase" ? ">=" : "<="} ${pm.threshold} within ${bet.window_days} days
Kill rule:  ${bet.kill_rule}
Guardrail:  ${g.name} (good direction: ${g.direction})${g.limit != null ? ` limit ${g.limit}` : ""}${g.tolerance != null ? ` tolerance ${g.tolerance * 100}%` : ""}
Links:      branches ${bet.links.branches.join(", ") || "none"}${bet.links.sessions.length ? ` · sessions ${bet.links.sessions.length}` : ""}${bet.links.flag ? ` · flag ${bet.links.flag}` : ""}${bet.links.experiment ? ` · experiment ${bet.links.experiment}` : ""}${bet.links.follows ? ` · follows ${bet.links.follows}` : ""}

${bet.demand ? demandLines(bet) + "\n" : ""}Agent effort: ${effortLine(t)}${bet.agent_budget_usd ? `\n${budgetLine(t.cost_usd, bet.agent_budget_usd)}` : ""}${byLines(bet.effort.sessions)}${bet.retro?.estimate ? `\nEstimated, older work with no transcripts: ${usd(bet.retro.estimate.cost_usd)} (range ${usd(bet.retro.estimate.low_usd)} to ${usd(bet.retro.estimate.high_usd)}). ${bet.retro.estimate.basis}` : ""}
${bet.evidence.length ? "\nEvidence:\n" + bet.evidence.map((e) => e.note !== undefined ? `  note (${e.fetched_at.slice(0, 10)}): ${e.note}` : `  ${e.metric} = ${e.value} (baseline ${e.baseline ?? "-"}, n=${e.n ?? "?"}, ${e.method}, ${e.source})`).join("\n") : "\nNo evidence yet."}
${bet.reviews.length ? `\nLatest review (${bet.reviews.at(-1)!.at.slice(0, 10)}): ${bet.reviews.at(-1)!.outcome}, recommends ${bet.reviews.at(-1)!.recommendation ?? "waiting"} · ${bet.reviews.at(-1)!.file}` : ""}${bet.decision ? `\nDecision: ${bet.decision.value} by ${bet.decision.by} on ${bet.decision.at.slice(0, 10)}: "${bet.decision.why}"${bet.decision.reasoning_held ? ` (reason held: ${bet.decision.reasoning_held})` : ""}` : ""}
${bet.stage === "demand" ? "Feature record: not needed (a demand test builds nothing)" : `Feature record: ${bet.feature_record ? `${bet.feature_record.file} (${bet.feature_record.updated_at.slice(0, 10)})` : `none yet (aikyu-bets doc ${bet.id})`}`}`);
}

/** The demand test's setup and latest totals, for `show`. */
function demandLines(bet: Bet): string {
  const d = bet.demand!;
  const r = d.readings.at(-1);
  let l: ReturnType<typeof liftOf> | null = null;
  if (r) { try { l = liftOf(r.feature, r.control); } catch { /* no control signups yet */ } }
  return [
    `Demand test: feature ads vs the control "${d.control}", $${d.budget_usd} budget (spent $${adSpend(bet)}).`,
    ...(d.plan ? [`  Planned at $${d.plan.control_cpa} per signup: catches a real lift of ${d.plan.detectable_lift === null ? "no size under 20×" : `about ${d.plan.detectable_lift}× or more`} 80% of the time.`] : []),
    ...(r ? [`  So far: feature ${r.feature.signups} signup(s) on ${usd(r.feature.spend_usd)}, control ${r.control.signups} on ${usd(r.control.spend_usd)}${l ? `. Lift ${l.lift}× (95% interval ${l.low}× to ${l.high === null ? "unbounded" : `${l.high}×`})` : ""}.`] : ["  No ad results yet."]),
  ].join("\n");
}

async function cmdStatus(args: Args): Promise<void> {
  const { values } = parseArgs({ args, options: { json: { type: "boolean" }, branch: { type: "string" } } });
  const store = Store.open();
  const branch = values.branch ?? currentBranch(process.cwd());
  const today = todayStr();
  const session = process.env.CLAUDE_CODE_SESSION_ID;
  const own = session ? store.receipts().get(session) : undefined;
  const claimed = own ? currentBet(own) : undefined;
  const bets = store.bets().filter((b) => !b.decision && ((branch && b.links.branches.includes(branch)) || b.id === claimed));
  const dueBets = store.bets().filter((b) => due(b, today));
  const { calls } = await loadCalls(store);
  const rows: { bet: Bet; totals: EffortTotals }[] = [];
  for (const b of bets) rows.push({ bet: b, totals: await refreshEffort(store, b, calls) });
  const loose = uncommittedReceipts(store);
  if (values.json) {
    console.log(JSON.stringify({ branch, session_bet: claimed ?? null, bets: rows.map((r) => ({ id: r.bet.id, status: r.bet.status, review_date: r.bet.review_date, effort: r.totals, agent_budget_usd: r.bet.agent_budget_usd, budget_used: r.bet.agent_budget_usd ? budgetUsed(r.totals.cost_usd, r.bet.agent_budget_usd) : null })), due: dueBets.map((b) => ({ id: b.id, review_date: b.review_date, overdue: overdue(b, today) })), uncommitted_cost_files: loose }, null, 2));
    return;
  }
  if (!rows.length) console.log(`No open bet on branch ${branch ?? "(unknown)"}${session ? " or for this session" : ""}. Open one with \`aikyu-bets open\`, or ${session ? "count this session toward one with `aikyu-bets claim <id>`" : `link this branch with \`aikyu-bets link <id> --branch ${branch}\``}.`);
  for (const r of rows) console.log(`${r.bet.id} (${r.bet.status}, review ${r.bet.review_date}): ${effortLine(r.totals)}${r.bet.agent_budget_usd ? `\n  ${budgetLine(r.totals.cost_usd, r.bet.agent_budget_usd)}` : ""}`);
  if (rows.length) console.log(`\n${EFFORT_CAVEAT}`);
  for (const b of dueBets) console.log(`Review ${overdue(b, today) ? "overdue" : "due"}: ${b.id} (review date ${b.review_date}). Run \`aikyu-bets review ${b.id}\`.`);
  if (loose.length) console.log(UNCOMMITTED(loose.length));
}

function cmdLink(args: Args): void {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { branch: { type: "string", multiple: true }, session: { type: "string", multiple: true } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets link <id> --branch <name> | --session <id>"));
  const branches = values.branch ?? [];
  const sessions = values.session ?? [];
  if (!branches.length && !sessions.length) throw new UserError("Give --branch <name> or --session <sessionId>.");
  const blocked = branches.filter((b) => NEVER_AUTO_BRANCHES.has(b));
  if (blocked.length) throw new UserError(`Can't link ${blocked.join(", ")}: main branches are never auto-attributed. Link the specific session instead with --session.`);
  bet.links.branches = [...new Set([...bet.links.branches, ...branches])];
  bet.links.sessions = [...new Set([...bet.links.sessions, ...sessions])];
  store.saveBet(bet);
  store.event("link", bet.id, actor(store), { branches, sessions });
  console.log(`Linked to ${bet.id}: ${[...branches.map((b) => `branch ${b}`), ...sessions.map((s) => `session ${s}`)].join(", ")}.`);
}

async function cmdLive(args: Args): Promise<void> {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { flag: { type: "string" }, experiment: { type: "string" }, date: { type: "string" } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets live <id> [--flag key] [--experiment key] [--date YYYY-MM-DD]"));
  if (bet.decision) throw new UserError(`${bet.id} is already decided (${bet.decision.value}).`);
  bet.live_at = date(values.date, "date") ?? todayStr();
  if (values.flag) bet.links.flag = values.flag;
  if (values.experiment) bet.links.experiment = values.experiment;
  bet.status = "live";
  await refreshEffort(store, bet); // snapshot build effort before transcripts age out
  store.saveBet(bet);
  store.event("live", bet.id, actor(store), { live_at: bet.live_at, flag: bet.links.flag, experiment: bet.links.experiment });
  const windowEnd = addDays(bet.live_at, bet.window_days);
  console.log(`${bet.id} is live from ${bet.live_at}. The ${bet.window_days}-day window ends ${windowEnd}; review on ${bet.review_date}.`);
  if (windowEnd > bet.review_date) console.log(`Note: the review date is before the window ends. Reviewing on ${bet.review_date} will read as inconclusive; consider \`aikyu-bets decide ${bet.id} extend --review ${windowEnd} --why "launched later than planned"\` after the review.`);
}

function cmdRecord(args: Args): void {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { metric: { type: "string" }, value: { type: "string" }, baseline: { type: "string" }, n: { type: "string" }, method: { type: "string" }, source: { type: "string" }, from: { type: "string" }, to: { type: "string" }, caveat: { type: "string", multiple: true } },
  });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets record <id> --metric m --value v --n n --method m"));
  if (bet.stage === "demand") throw new UserError(`${bet.id} is a demand test: record the ad results with \`aikyu-bets demand ${bet.id} --feature-signups N --feature-spend USD --control-signups N --control-spend USD\`, so the lift and its interval are worked out the same way every time.`);
  const metric = need(values.metric, `--metric is required (${bet.primary_metric.name} or ${bet.guardrail.name}).`);
  if (metric !== bet.primary_metric.name && metric !== bet.guardrail.name) throw new UserError(`${bet.id} has no metric "${metric}". Its metrics are ${bet.primary_metric.name} (primary) and ${bet.guardrail.name} (guardrail).`);
  const method = need(oneOf(values.method, METHODS, "method"), `--method is required: ${METHODS.join(", ")}.`) as Method;
  const caveats = [...(values.caveat ?? [])];
  if (method === "before_after") caveats.push("Before/after comparison: seasonality and other changes shipped in the same period can explain the difference.");
  if (method === "flag_comparison") caveats.push("Flag comparison: flag assignment may not be random, so the groups may differ for other reasons.");
  if (method === "manual" && !values.source) caveats.push("Entered by hand; no query is attached.");
  const from = date(values.from, "from") ?? bet.live_at ?? todayStr();
  const ev: Evidence = {
    metric, value: need(num(values.value, "value"), "--value is required."), baseline: num(values.baseline, "baseline") ?? null,
    n: num(values.n, "n") ?? null, method, window: { from, to: date(values.to, "to") ?? todayStr() }, caveats,
    source: values.source ?? "manual", fetched_at: nowIso(),
  };
  if (ev.n !== null && (!Number.isInteger(ev.n) || ev.n < 0)) throw new UserError("--n must be a whole number (the sample size behind the value).");
  bet.evidence.push(ev);
  store.saveBet(bet);
  store.event("record", bet.id, actor(store), { metric, value: ev.value, n: ev.n, method, source: ev.source });
  console.log(`Recorded ${metric} = ${ev.value} (n=${ev.n ?? "unknown"}, ${method}) on ${bet.id}.${ev.n === null ? " Without n the outcome will be inconclusive." : ""}`);
}

/** What a demand test can detect for a budget, or what it costs to detect a lift. No ads needed. */
function cmdBudget(args: Args): void {
  const { values } = parseArgs({ args, options: { cpa: { type: "string" }, bar: { type: "string" }, lift: { type: "string" }, budget: { type: "string" }, power: { type: "string" }, json: { type: "boolean" } } });
  const cpa = need(num(values.cpa, "cpa"), "--cpa is required: what one signup costs you today with your current ads, in USD (spend ÷ signups from a recent campaign).");
  if (!(cpa > 0)) throw new UserError("--cpa must be above 0.");
  const power = num(values.power, "power") ?? 0.8;
  if (!(power > 0.5 && power < 1)) throw new UserError("--power is a probability between 0.5 and 1, e.g. 0.8.");
  const bar = num(values.bar, "bar") ?? 1.5;
  if (!(bar > 1)) throw new UserError("--bar must be above 1: the smallest lift over the control worth building, e.g. 1.5.");
  const lift = num(values.lift, "lift");
  if (lift !== undefined && !(lift > bar)) throw new UserError(`--lift must be above the bar (${bar}×): a real lift right at the bar reads as a hit only about half the time, however much you spend.`);
  const budget = num(values.budget, "budget");
  const lifts = lift !== undefined ? [lift] : [2, 3, 4].filter((l) => l > bar);
  const plans = lifts.map((l) => ({ lift: l, plan: demandPlan({ control_cpa: cpa, lift: l, bar, power }) }));
  const detectable = budget !== undefined ? detectableLift({ control_cpa: cpa, total_usd: budget, bar, power }) : null;
  if (values.json) { console.log(JSON.stringify({ control_cpa: cpa, bar, power, plans, ...(budget !== undefined ? { budget_usd: budget, detectable_lift: detectable } : {}) }, null, 2)); return; }
  console.log(`Demand test budget at $${cpa} per signup today, bar ${bar}× (a hit needs at least ${bar}× the control's signups per dollar and a 95% interval above 1×; equal spend per arm)\n`);
  console.log(table(["if the real lift is", `budget for a ${Math.round(power * 100)}% chance of a hit`, "spend per arm", "signups you'd expect (control / feature)"], plans.map(({ lift: l, plan: pl }) => pl
    ? [`${l}×`, usd(pl.total_usd), usd(pl.spend_per_arm_usd), `${Math.round(pl.expected_signups.control)} / ${Math.round(pl.expected_signups.feature)}`]
    : [`${l}×`, "too close to the bar", "", ""])));
  if (budget !== undefined) console.log(`\nWith $${budget} in total, a real lift of ${detectable === null ? "under 20× is unlikely to show up: raise the budget or lower the bar" : `about ${detectable}× or more shows up as a hit ${Math.round(power * 100)}% of the time`}.`);
  console.log("\nSmall budgets only see big differences. That's fine early on: you're looking for a hook that's much stronger, not 20% better.");
}

/** Records a demand test's results so far: cumulative signups and spend for each arm. */
function cmdDemand(args: Args): void {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: {
      "feature-signups": { type: "string" }, "feature-spend": { type: "string" }, "feature-visitors": { type: "string" },
      "control-signups": { type: "string" }, "control-spend": { type: "string" }, "control-visitors": { type: "string" },
      from: { type: "string" }, to: { type: "string" }, source: { type: "string" },
    },
  });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets demand <id> --feature-signups N --feature-spend USD --control-signups N --control-spend USD"));
  if (bet.stage !== "demand") throw new UserError(`${bet.id} isn't a demand test. Use \`aikyu-bets record\` for its readings.`);
  if (bet.decision && bet.decision.value !== "extend") throw new UserError(`${bet.id} is decided (${bet.decision.value}).`);
  const whole = (v: string | undefined, name: string, required: boolean): number | null => {
    const n = num(v, name);
    if (n === undefined) { if (required) throw new UserError(`--${name} is required: totals so far, from the ad platform and your analytics.`); return null; }
    if (!Number.isInteger(n) || n < 0) throw new UserError(`--${name} must be a whole number, 0 or more.`);
    return n;
  };
  const money = (v: string | undefined, name: string): number => {
    const n = need(num(v, name), `--${name} is required: ad spend so far for that arm, in USD.`);
    if (!(n > 0)) throw new UserError(`--${name} must be above 0.`);
    return n;
  };
  const feature = { signups: whole(values["feature-signups"], "feature-signups", true)!, spend_usd: money(values["feature-spend"], "feature-spend"), visitors: whole(values["feature-visitors"], "feature-visitors", false) };
  const control = { signups: whole(values["control-signups"], "control-signups", true)!, spend_usd: money(values["control-spend"], "control-spend"), visitors: whole(values["control-visitors"], "control-visitors", false) };
  const prev = bet.demand!.readings.at(-1);
  if (prev && (feature.spend_usd < prev.feature.spend_usd || control.spend_usd < prev.control.spend_usd || feature.signups < prev.feature.signups || control.signups < prev.control.signups)) {
    throw new UserError("Readings are running totals for the whole test, so they can't go down. Enter the totals since the ads started.");
  }
  const at = nowIso();
  const from = date(values.from, "from") ?? bet.live_at ?? todayStr();
  const to = date(values.to, "to") ?? todayStr();
  const source = values.source ?? "manual";
  bet.demand!.readings.push({ at, from, to, feature, control, source });
  let l: ReturnType<typeof liftOf> | null = null;
  try { l = liftOf(feature, control); } catch { /* no control signups yet: the lift can't be computed */ }
  const spent = adSpend(bet);
  const caveats = ["Ad test: signups per dollar compared with the control ad at the same budget. It measures interest from new people, not whether they'll use or pay for the feature."];
  const totalSignups = feature.signups + control.signups;
  bet.evidence.push({ metric: DEMAND_METRIC, value: l ? l.lift : null, baseline: 1, n: totalSignups, method: "ad_test", window: { from, to }, caveats, source, fetched_at: at });
  bet.evidence.push({ metric: DEMAND_GUARDRAIL, value: spent, baseline: null, n: totalSignups, method: "ad_test", window: { from, to }, caveats: [], source, fetched_at: at });
  store.saveBet(bet);
  store.event("demand", bet.id, actor(store), { feature, control, lift: l?.lift ?? null, spend_usd: spent, source });
  const budget = bet.demand!.budget_usd;
  console.log(`Recorded ${bet.id}: $${spent} of the $${budget} budget spent, ${totalSignups} signup(s).`);
  console.log(`  Feature ads: ${feature.signups} signup(s) on ${usd(feature.spend_usd)}${feature.signups ? `, ${usd(feature.spend_usd / feature.signups)} each` : ""}.`);
  console.log(`  Control ad:  ${control.signups} signup(s) on ${usd(control.spend_usd)}${control.signups ? `, ${usd(control.spend_usd / control.signups)} each` : ""}.`);
  if (l) console.log(`  Lift: ${l.lift}× the control's signups per dollar (95% interval ${l.low}× to ${l.high === null ? "unbounded" : `${l.high}×`}).`);
  else console.log("  No lift yet: the control has no signups. Check the control's tracking.");
  if (Math.abs(feature.spend_usd - control.spend_usd) > 0.2 * Math.max(feature.spend_usd, control.spend_usd)) console.log("  The arms' spend differs by more than 20%. The lift allows for it, but keep them even so both reach the same kind of audience.");
  console.log(spent < budget * DEMAND_SPENT_SHARE ? `Keep going: the result is read once the budget is spent, not before.` : `Budget spent. Run \`aikyu-bets review ${bet.id}\`.`);
}

function cmdNote(args: Args): void {
  const { positionals } = parseArgs({ args, allowPositionals: true, options: {} });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], `Usage: aikyu-bets note <id> "text"`));
  const text = need(positionals.slice(1).join(" ").trim(), "Add the note text in quotes.");
  bet.evidence.push({ metric: "note", value: null, n: null, method: "manual", window: { from: todayStr(), to: todayStr() }, caveats: [], source: "note", fetched_at: nowIso(), note: text });
  store.saveBet(bet);
  store.event("note", bet.id, actor(store));
  console.log(`Noted on ${bet.id}. Notes can be quoted in the memo but never change the outcome.`);
}

async function cmdReview(args: Args): Promise<void> {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { "memo-file": { type: "string" }, "no-memo": { type: "boolean" }, json: { type: "boolean" } } });
  const store = Store.open();
  const policy = store.policy();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets review <id>"));
  if (bet.decision) throw new UserError(`${bet.id} is already decided (${bet.decision.value}).`);
  const today = todayStr();
  const effort = await refreshEffort(store, bet);
  const ev = evaluate(bet, policy, today);
  const rec = recommend(bet, ev, policy);
  const facts = {
    bet: bet.id, outcome: ev.outcome, recommendation: rec.value, prediction: bet.prediction,
    ai_prediction: !bet.ai_prediction ? null : rec.value === null ? "sealed until review" : { p: bet.ai_prediction.p, model: bet.ai_prediction.model, rationale: bet.ai_prediction.rationale }, review_date: bet.review_date, window_days: bet.window_days,
    inputs: ev.inputs, reasons: ev.reasons, caveats: ev.caveats, kill_rule: bet.kill_rule, kill_rule_met: ev.kill_rule_met,
    effort: { cost_usd: effort.cost_usd, total_tokens: effort.total_tokens, output_tokens: effort.output_tokens, active_minutes: effort.active_minutes, sessions: effort.sessions, unpriced_models: effort.unpriced_models },
    agent_budget: bet.agent_budget_usd ? { usd: bet.agent_budget_usd, used: budgetUsed(effort.cost_usd, bet.agent_budget_usd) } : null,
    notes: bet.evidence.filter((e) => e.note !== undefined).map((e) => e.note),
  };
  if (values.json && !values["memo-file"]) { console.log(JSON.stringify(facts, null, 2)); }

  let memo = templateMemo(bet, ev, rec, effort, null);
  if (values["memo-file"]) {
    const text = readFileSync(values["memo-file"], "utf8").trim();
    const bad = checkMemoNumbers(text, facts);
    if (bad.length) throw new UserError(`The memo cites numbers that are not in the review facts: ${bad.join(", ")}. Use only the numbers from \`aikyu-bets review ${bet.id} --json\`, or say the number is unknown.`);
    if (text.split(/\s+/).length > 300) throw new UserError("Keep the memo under 250 words.");
    memo = text;
  }
  if (values["no-memo"]) memo = "_Memo skipped (--no-memo)._";

  const file = `${bet.id}-${today}.md`;
  const front = YAML.stringify({ ...facts, generated_by: `aikyu-bets ${VERSION}`, memo_source: values["memo-file"] ? "skill (numbers checked)" : "template" }, { lineWidth: 100 });
  const sensitive = bet.sensitive_areas.length ? `\n> Sensitive area(s): ${bet.sensitive_areas.join(", ")}. Check who is affected before deciding.\n` : "";
  const content = `---\n${front}---\n\n# Review: ${bet.title}\n\n${bet.origin === "retro" ? `Retro bet: opened after the feature shipped (${bet.retro?.shipped_at}), so there is no prediction to score` : `Prediction at open: ${pct(bet.prediction)}`}${bet.ai_prediction && rec.value !== null ? ` (blind AI forecast, ${bet.ai_prediction.model}: ${pct(bet.ai_prediction.p)})` : ""}. Outcome: **${ev.outcome}**. Recommendation: **${rec.value ?? "wait"}**.\n${sensitive}\n${memo}\n\n_${EFFORT_CAVEAT}_\n\n## Decision\n\nPending. A person records it with \`aikyu-bets decide ${bet.id} keep|iterate|kill|extend --why "..."\`. The tool never decides.\n`;
  const path = store.writeReview(file, content);
  bet.reviews.push({ at: nowIso(), due: bet.review_date, outcome: ev.outcome, reasons: ev.reasons, recommendation: rec.value, recommendation_reasons: rec.reasons, file: relative(store.root, path) });
  if (bet.live_at) bet.status = "in_review";
  store.saveBet(bet);
  store.event("review", bet.id, actor(store), { outcome: ev.outcome, recommendation: rec.value });
  if (!values.json) {
    console.log(`${bet.title}: ${ev.outcome.toUpperCase()} → recommends ${rec.value ?? "waiting"}\n`);
    console.log(memo);
    console.log(`\nWrote ${relative(process.cwd(), path)}. Now decide: aikyu-bets decide ${bet.id} keep|iterate|kill|extend --why "..."`);
  }
}

async function cmdDecide(args: Args): Promise<void> {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { why: { type: "string" }, "human-hours": { type: "string" }, by: { type: "string" }, review: { type: "string" }, force: { type: "boolean" }, next: { type: "boolean" }, reasoning: { type: "string" } },
  });
  const store = Store.open();
  const policy = store.policy();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets decide <id> keep|iterate|kill|extend --why \"...\""));
  const value = need(oneOf(positionals[1], DECISIONS, "decision"), `Say the decision: ${DECISIONS.join(", ")}.`);
  const why = need(values.why, `--why is required: one sentence, in your words, on why you chose ${value}.`);
  if (bet.decision) throw new UserError(`${bet.id} is already decided (${bet.decision.value} on ${bet.decision.at.slice(0, 10)}). Decisions are not rewritten; open a follow-up bet instead.`);
  const last = bet.reviews.at(-1);
  if (!last) throw new UserError(`Review ${bet.id} first (\`aikyu-bets review ${bet.id}\`), so the decision sits next to the evidence.`);
  const by = actor(store, values.by);
  const hours = num(values["human-hours"], "human-hours") ?? null;
  const reviewPath = join(store.root, last.file);

  if (value === "extend") {
    const newDate = need(date(values.review, "review"), "extend needs --review YYYY-MM-DD, the new review date.");
    if (newDate <= todayStr()) throw new UserError("The new review date must be in the future.");
    if (bet.extends >= policy.max_extends_without_force && !values.force) {
      throw new UserError(`${bet.id} has already been extended ${bet.extends} time(s). Endless extensions are how bets avoid being judged. If you really mean it, pass --force with a --why that explains what will be different.`);
    }
    bet.extends += 1;
    const old = bet.review_date;
    bet.review_date = newDate;
    bet.status = "live";
    store.saveBet(bet);
    appendTo(reviewPath, `\n**Extended** by ${by} on ${todayStr()}: review moved from ${old} to ${newDate}. Why: ${why}\n`);
    store.event("decide", bet.id, by, { value, why, review_date: newDate, forced: !!values.force });
    console.log(`Extended ${bet.id} to ${newDate} (extension ${bet.extends}).`);
    return;
  }

  const held = oneOf(values.reasoning, REASONING_HELD, "reasoning") ?? null;
  if (bet.reasoning && !held) throw new UserError(`Did your reason hold? Add --reasoning held|partly|wrong. At open you said (${bet.reasoning.evidence}): "${bet.reasoning.why}"${bet.reasoning.premortem ? `\nYour pre-mortem: "${bet.reasoning.premortem}"` : ""}\nA hit for the wrong reason is luck; a miss for the right reason can still be a good call.`);
  bet.decided_at = nowIso();
  const effort = await refreshEffort(store, bet);
  bet.decision = { value, why, by, at: bet.decided_at, human_hours: hours, recommendation: last.recommendation, reasoning_held: held };
  bet.status = "decided";
  store.saveBet(bet);
  let add = `\n**${value.toUpperCase()}**, decided by ${by} on ${todayStr()}. Why: ${why}\n\nRecommendation on record: ${last.recommendation ?? "none"}.${held ? ` Reason at open held: ${held}.` : ""} Agent effort at decision: ${effortLine(effort)}. Human hours: ${hours ?? "not given"}.\n`;
  if (value === "kill") add += `\n### Removal checklist\n\nThe tool does not touch code. Work through these by hand:\n\n${KILL_CHECKLIST.map((c) => `- [ ] ${c}`).join("\n")}\n`;
  appendTo(reviewPath, add);
  store.event("decide", bet.id, by, { value, why, human_hours: hours, recommendation: last.recommendation, reasoning_held: held });
  console.log(`Recorded: ${bet.id} → ${value}. ${value === last.recommendation ? "Matches" : "Differs from"} the recommendation (${last.recommendation ?? "none"}).`);
  if (value === "kill") console.log(`Removal checklist added to ${last.file}.`);
  if (bet.feature_record) console.log(`Refresh the feature record: aikyu-bets doc ${bet.id} (then --write, or --template).`);
  if (value === "iterate" || values.next) console.log(`Open the next attempt with \`aikyu-bets open --follows ${bet.id} ...\` so the history links up.`);
}

function appendTo(path: string, text: string): void {
  try {
    const cur = existsSync(path) ? readFileSync(path, "utf8") : "";
    writeFileSync(path, cur.replace(/\nPending\. A person records it[^\n]*\n/, "") + text);
  } catch (e) {
    throw new IOError(`Could not update ${path}: ${(e as Error).message}`);
  }
}

/** The AI's forecast stays out of view until the first review, so it can't color the build. */
function aiView(bet: Bet): Bet["ai_prediction"] | "sealed until review" {
  if (!bet.ai_prediction) return null;
  return aiRevealed(bet) ? bet.ai_prediction : "sealed until review";
}


/**
 * What an independent forecaster needs, and nothing more: never the owner's prediction,
 * the AI's own earlier forecast, their why or pre-mortem, evidence or effort. Hand this, and only this, to the
 * subagent making the blind forecast.
 */
function cmdBrief(args: Args): void {
  const { positionals } = parseArgs({ args, allowPositionals: true, options: {} });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets brief <id>"));
  const pm = bet.primary_metric, g = bet.guardrail;
  console.log(JSON.stringify({
    task: "Estimate the probability (0.05 to 0.95) that the primary metric meets its threshold within the window after launch, without breaching the guardrail. Answer as a forecaster: think about the base rate for ideas like this, then adjust for specifics.",
    id: bet.id, title: bet.title, description: bet.description ?? null, hypothesis: bet.hypothesis.trim(),
    primary_metric: { name: pm.name, kind: pm.kind, event: pm.event ?? null, denominator_event: pm.denominator_event ?? null, direction: pm.direction, threshold: pm.threshold },
    guardrail: { name: g.name, kind: g.kind, direction: g.direction, limit: g.limit ?? null, tolerance: g.tolerance ?? null },
    window_days: bet.window_days, min_sample: store.policy().min_sample,
    record_with: `aikyu-bets ai-predict ${bet.id} --p <0.05-0.95> --model <your model id> --why "<one sentence>"`,
  }, null, 2));
}

function cmdAiPredict(args: Args): void {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { p: { type: "string" }, model: { type: "string" }, why: { type: "string" } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets ai-predict <id> --p 0.4 --model <model id> [--why \"...\"]"));
  if (bet.origin === "retro") throw new UserError(`${bet.id} is a retro bet: the feature has shipped, so a forecast now could see the answer. Retro bets have no forecasts.`);
  if (bet.ai_prediction) throw new UserError(`${bet.id} already has an AI forecast. Forecasts are recorded once.`);
  if (bet.status !== "open" && bet.status !== "draft") throw new UserError(`${bet.id} is ${bet.status}. A forecast made after launch isn't a forecast; the AI's prediction has to be recorded before \`aikyu-bets live\`.`);
  const p = need(num(values.p, "p"), "--p is required: the AI's probability, 0.05 to 0.95.");
  if (p < 0.05 || p > 0.95) throw new UserError("--p must be between 0.05 and 0.95.");
  const model = need(values.model, "--model is required: which model made this forecast (its model id).");
  bet.ai_prediction = { p, model, rationale: values.why ?? null, at: nowIso() };
  store.saveBet(bet);
  store.event("ai_predict", bet.id, model);
  // Deliberately does not print the number: the owner may be watching.
  console.log(`Sealed an AI forecast for ${bet.id} (${model}). It stays out of view until the review.`);
}

function cmdReport(args: Args): void {
  const { values } = parseArgs({ args, options: { since: { type: "string" }, owner: { type: "string" }, format: { type: "string" }, out: { type: "string" } } });
  const store = Store.open();
  const format = oneOf(values.format ?? (values.out?.endsWith(".html") ? "html" : "md"), ["md", "json", "html"] as const, "format");
  const r = buildReport(store.bets(), { today: todayStr(), since: date(values.since, "since") ?? null, owner: values.owner ?? null });
  const records: Record<string, string> = {};
  if (format === "html") for (const b of store.bets()) if (b.feature_record) { try { records[b.id] = readFileSync(join(store.root, b.feature_record.file), "utf8"); } catch { /* moved or deleted */ } }
  const text = format === "json" ? JSON.stringify(r, null, 2) + "\n" : format === "html" ? renderHtml(r, { version: VERSION, records }) : renderReport(r);
  if (!values.out) { process.stdout.write(text); return; }
  try { writeFileSync(values.out, text); } catch (e) { throw new IOError(`Could not write ${values.out}: ${(e as Error).message}`); }
  console.log(`Wrote ${values.out}${format === "html" ? ". It is one self-contained file: open it in a browser, attach it, or publish it as a static page." : "."}`);
}

/** What was built for a bet: its history units, commit subjects and changed files, from git. */
async function builtFacts(store: Store, bet: Bet): Promise<RecordFacts["built"]> {
  const root = store.root;
  const git = (args: string[]) => execFileSync("git", args, { cwd: root, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 }).toString();
  let h: History | null = null;
  try { h = await loadHistory(store, { since: bet.origin === "retro" ? null : addDays(bet.effort_from.slice(0, 10), -1) }); } catch { /* not a git repo, or no history */ }
  const units = (h?.units ?? []).filter((u) => (bet.retro?.units ?? []).includes(u.id) || (u.branch !== null && bet.links.branches.includes(u.branch)));
  const files = new Map<string, string>();
  const subjects: string[] = [];
  const addFiles = (out: string) => { for (const line of out.split("\n")) { const [st, ...rest] = line.split("\t"); if (st && rest.length) files.set(rest.at(-1)!, st[0]!); } };
  for (const u of units) {
    for (const sha of u.commits) {
      try { addFiles(git(["diff", "--name-status", `${sha}^1`, sha])); } catch { try { addFiles(git(["show", "--name-status", "--format=", sha])); } catch { /* gone */ } }
    }
    if (!u.shipped_at && u.branch && h) {
      try { addFiles(git(["diff", "--name-status", `${h.ref}...${u.branch}`])); subjects.push(...git(["log", "--format=%s", `${h.ref}..${u.branch}`]).split("\n").filter(Boolean).slice(0, 20)); } catch { /* branch not here */ }
    }
  }
  // A linked branch with no agent sessions (so no unit) that still exists locally.
  for (const br of bet.links.branches.filter((b) => !units.some((u) => u.branch === b)) ) {
    if (!h) break;
    try { addFiles(git(["diff", "--name-status", `${h.ref}...${br}`])); subjects.push(...git(["log", "--format=%s", `${h.ref}..${br}`]).split("\n").filter(Boolean).slice(0, 20)); } catch { /* not here */ }
  }
  // .bets/ is the ledger itself, not the feature.
  const all = [...files.entries()].filter(([path]) => !path.startsWith(".bets/")).map(([path, status]) => ({ path, status })).sort((a, b) => a.path.localeCompare(b.path));
  const lines = units.filter((u) => u.lines_changed != null);
  return {
    units: units.map((u) => ({ id: u.id, title: u.title, shipped_at: u.shipped_at, lines_changed: u.lines_changed, pr: u.pr })),
    commit_subjects: [...new Set(subjects)], files: all.slice(0, 80), files_count: all.length,
    lines_changed: lines.length ? lines.reduce((t, u) => t + u.lines_changed!, 0) : null,
  };
}

async function recordFacts(store: Store, bet: Bet): Promise<RecordFacts> {
  const t = totals(bet.effort.sessions);
  const pm = bet.primary_metric, g = bet.guardrail;
  const latest = (m: string) => [...bet.evidence].reverse().find((e) => e.metric === m && e.note === undefined);
  const last = bet.reviews.at(-1);
  return {
    task: `Write the feature record for "${bet.title}": what it is for, what was actually built, how it is measured, what it cost and how it turned out. It is for whoever has to change or remove this feature next.`,
    rules: RECORD_RULES, sections: RECORD_SECTIONS,
    bet: {
      id: bet.id, title: bet.title, origin: bet.origin, status: bet.status, owner: bet.owner, created_at: bet.created_at, live_at: bet.live_at, review_date: bet.review_date,
      hypothesis: bet.hypothesis.trim(),
      reasoning: bet.reasoning && { why: bet.reasoning.why, evidence: bet.reasoning.evidence, riskiest_assumption: bet.reasoning.riskiest_assumption, premortem: bet.reasoning.premortem, sharpened: bet.reasoning.sharpened },
      prediction: bet.prediction,
      primary_metric: { name: pm.name, direction: pm.direction, threshold: pm.threshold, kill_threshold: pm.kill_threshold },
      guardrail: { name: g.name, direction: g.direction, limit: g.limit ?? null, tolerance: g.tolerance ?? null },
      window_days: bet.window_days, kill_rule: bet.kill_rule,
    },
    built: await builtFacts(store, bet),
    cost: {
      measured_usd: Math.round(t.cost_usd * 100) / 100, sessions: t.sessions, active_minutes: t.active_minutes, total_tokens: t.total_tokens, unpriced_models: t.unpriced_models,
      estimated: bet.retro?.estimate ? { cost_usd: bet.retro.estimate.cost_usd, low_usd: bet.retro.estimate.low_usd, high_usd: bet.retro.estimate.high_usd } : null,
    },
    result: {
      latest_review: last ? { at: last.at, outcome: last.outcome, recommendation: last.recommendation } : null,
      readings: [pm.name, g.name].map(latest).filter((e) => !!e).map((e) => ({ metric: e!.metric, value: e!.value, n: e!.n, baseline: e!.baseline ?? null, method: e!.method })),
      notes: bet.evidence.filter((e) => e.note !== undefined).map((e) => e.note!),
      decision: bet.decision && { value: bet.decision.value, why: bet.decision.why, by: bet.decision.by, at: bet.decision.at, reasoning_held: bet.decision.reasoning_held },
    },
    write_with: `aikyu-bets doc ${bet.id} --write <file.md>`,
  };
}

async function cmdDoc(args: Args): Promise<void> {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { write: { type: "string" }, template: { type: "boolean" } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets doc <id> [--write record.md | --template]"));
  const facts = await recordFacts(store, bet);
  if (!values.write && !values.template) { console.log(JSON.stringify(facts, null, 2)); return; }
  if (values.write && values.template) throw new UserError("Pass --write <file> or --template, not both.");
  const text = values.template ? templateRecord(facts) : readFileSync(values.write!, "utf8");
  const problems = checkRecord(text, facts, (p) => existsSync(join(store.root, p)));
  if (problems.length) throw new UserError(`The feature record can't be saved yet:\n${problems.map((x) => `  - ${x}`).join("\n")}`);
  const source = values.template ? "template" : "skill";
  const front = YAML.stringify({ bet: bet.id, title: bet.title, status: bet.status, outcome: bet.reviews.at(-1)?.outcome ?? null, decision: bet.decision?.value ?? null, updated_at: nowIso(), source: source === "skill" ? "skill (checked)" : "template", generated_by: `aikyu-bets ${VERSION}`, files: facts.built.files.map((f) => f.path) }, { lineWidth: 100 });
  const dir = join(store.dir, "features");
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${bet.id}.md`);
  try { writeFileSync(path, `---\n${front}---\n\n${text.replace(/^---\n[\s\S]*?\n---\n\s*/, "").trim()}\n`); } catch (e) { throw new IOError(`Could not write ${path}: ${(e as Error).message}`); }
  bet.feature_record = { file: relative(store.root, path), updated_at: nowIso(), source };
  store.saveBet(bet);
  store.event("doc", bet.id, actor(store), { source });
  console.log(`Wrote ${relative(process.cwd(), path)} (${source === "skill" ? "checked" : "template"}).`);
}

/** Saved feature records, with the bet each belongs to. */
function loadRecords(store: Store): { bet: Bet; file: string; text: string }[] {
  return store.bets().flatMap((bet) => {
    if (!bet.feature_record) return [];
    try { return [{ bet, file: bet.feature_record.file, text: readFileSync(join(store.root, bet.feature_record.file), "utf8") }]; } catch { return []; }
  });
}

/** Which features a file belongs to, and what to know before changing it. Used by the PreToolUse hook. */
function cmdContext(args: Args): void {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { json: { type: "boolean" }, skip: { type: "string" } } });
  if (!positionals.length) throw new UserError("Usage: aikyu-bets context <file>... [--json] [--skip id,id]");
  const store = Store.open();
  const skip = new Set((values.skip ?? "").split(",").filter(Boolean));
  const records = loadRecords(store).filter((r) => !skip.has(r.bet.id));
  const out = positionals.map((given) => {
    const path = relative(store.root, resolve(given)).split("\\").join("/");
    const matches = path.startsWith("..") ? [] : featuresForPath(path, records);
    return { path, bets: matches.map((m) => m.bet.id), note: matches.length ? contextNote(path, matches) : null };
  });
  if (values.json) { console.log(JSON.stringify(out.length === 1 ? out[0] : out, null, 2)); return; }
  for (const o of out) console.log(o.note ?? `No feature record lists ${o.path}.`);
}

/** Earlier bets that look like a new idea: keep a killed idea from being quietly rebuilt. */
function cmdSimilar(args: Args): void {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { json: { type: "boolean" }, limit: { type: "string" } } });
  const query = positionals.join(" ").trim();
  if (!query) throw new UserError('Usage: aikyu-bets similar "<the idea, in a sentence>" [--json] [--limit 5]');
  const store = Store.open();
  const found = similarBets(query, store.bets(), { limit: num(values.limit, "limit") ?? 5 });
  const view = (m: SimilarBet) => ({
    id: m.bet.id, title: m.bet.title, status: m.bet.status, outcome: m.bet.reviews.at(-1)?.outcome ?? null,
    decision: m.bet.decision ? { value: m.bet.decision.value, why: m.bet.decision.why, reasoning_held: m.bet.decision.reasoning_held ?? null } : null,
    why: m.bet.reasoning?.why ?? null, metric: m.bet.primary_metric.name, record: m.bet.feature_record?.file ?? null, score: m.score, shared: m.shared,
  });
  if (values.json) { console.log(JSON.stringify(found.map(view), null, 2)); return; }
  if (!found.length) { console.log("No earlier bet looks like this."); return; }
  console.log(table(["bet", "state", "shared words", "what was decided"], found.map((m) => [
    `${m.bet.id}: ${m.bet.title}`, m.bet.decision ? m.bet.decision.value : m.bet.status, m.shared.join(", "),
    m.bet.decision ? `"${m.bet.decision.why}"` : "",
  ])));
  console.log("\nMatched on shared words only. Whether it's really the same idea is your call.");
}

/** What past work cost, to anchor an agent budget: decided bets, shipped history, and bets like this idea. */
async function cmdAnchor(args: Args): Promise<void> {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { days: { type: "string" }, "work-days": { type: "string" }, json: { type: "boolean" } } });
  const idea = positionals.join(" ").trim();
  const workDays = num(values["work-days"], "work-days");
  if (workDays !== undefined && !(workDays > 0)) throw new UserError("--work-days must be above 0: how many active days of agent work you expect.");
  let store: Store | null = null;
  try { store = Store.open(); } catch { /* works before init, from history alone */ }
  const bets = store ? store.bets() : [];
  const cost = (b: Bet) => totals(b.effort.sessions).cost_usd;
  const decided = spread(bets.filter((b) => b.decided_at && b.stage !== "demand").map(cost));
  const days = num(values.days, "days") ?? 180;
  let shipped: Spread | null = null;
  try {
    const since = addDays(todayStr(), -days);
    const h = await loadHistory(store, { since });
    shipped = spread(h.units.filter((u) => u.shipped_at).map((u) => u.effort.cost_usd));
  } catch { /* not a git repo, or no history */ }
  const alike = idea ? similarBets(idea, bets, { limit: 3 }).filter((m) => cost(m.bet) > 0) : [];
  // Your own rate over the last 30 days: this repo's sessions, else all of yours.
  let rate: (Rate & { scope: "repo" | "all" }) | null = null;
  try {
    const { pricing } = loadPricing(store, PACKAGE_DIR);
    const idle = store?.config().idle_gap_minutes ?? 5;
    const recent = (await loadCalls(store)).calls.filter((c) => c.ts >= Date.parse(nowIso()) - 30 * 86_400_000);
    const root = store?.root ?? findRepoRoot();
    const paths = store ? store.repoPaths() : root ? [root] : [];
    const here = recent.filter((c) => isUnder(c.cwd, paths));
    const r = rateOf(here.length ? here : recent, pricing, idle);
    if (r && r.cost_usd > 0) rate = { ...r, scope: here.length ? "repo" : "all" };
  } catch { /* no transcripts */ }
  const perDay = rate?.usd_per_active_day ?? PUBLISHED_RATE.usd_per_active_day;
  const out = {
    decided_bets: decided, shipped_work: shipped, days,
    rate: rate ?? null,
    published_rate: rate ? null : PUBLISHED_RATE,
    work_days: workDays ?? null,
    work_days_usd: workDays !== undefined ? Math.round(workDays * perDay * 100) / 100 : null,
    similar: alike.map((m) => ({ id: m.bet.id, title: m.bet.title, cost_usd: cost(m.bet), budget_usd: m.bet.agent_budget_usd, decision: m.bet.decision?.value ?? null })),
  };
  if (values.json) { console.log(JSON.stringify(out, null, 2)); return; }
  const lines = ["What past work cost in agent spend (API-equivalent):"];
  if (decided) lines.push(`  Decided bets: ${decided.n}, ${spreadLine(decided)}`);
  if (shipped) lines.push(`  Shipped work, last ${days} days: ${shipped.n} piece(s), ${spreadLine(shipped)}. Includes small fixes, so it runs low for a whole feature.`);
  for (const m of out.similar) lines.push(`  Like this idea: ${m.id}, $${m.cost_usd.toFixed(2)}${m.budget_usd ? ` against a $${m.budget_usd.toFixed(2)} budget` : ""}${m.decision ? `, ${m.decision}` : ", not decided yet"}`);
  if (lines.length === 1) lines.push("  Nothing like it to compare with yet: no decided bets, and no measured cost in this repo's shipped history.");
  if (rate) lines.push(`  Your rate, last 30 days${rate.scope === "repo" ? " in this repo" : " across all your projects"}: $${rate.usd_per_active_day.toFixed(2)} per active day (${rate.active_days} day${rate.active_days === 1 ? "" : "s"})${rate.usd_per_active_hour !== null ? `, $${rate.usd_per_active_hour.toFixed(2)} per active hour` : ""}.${rate.unpriced_models.length ? ` Excludes models with no price: ${rate.unpriced_models.join(", ")}.` : ""}`);
  else lines.push(`  No sessions of yours to read here. A published figure: about $${PUBLISHED_RATE.usd_per_active_day} per developer per active day, with 90% under $${PUBLISHED_RATE.p90_usd_per_active_day} (Claude Code docs, an enterprise average). It's someone else's average: a rough start only.`);
  if (workDays !== undefined) lines.push(`  ${workDays} active day${workDays === 1 ? "" : "s"} of agent work at ${rate ? "your" : "that"} rate is about $${out.work_days_usd!.toFixed(2)}.`);
  else lines.push("  Easier to think in days? Add --work-days N to turn active days of agent work into dollars at this rate.");
  lines.push("The budget is yours to choose; these are only anchors. Pass it as --agent-budget USD when you open the bet.");
  console.log(lines.join("\n"));
}

async function cmdSpend(args: Args): Promise<void> {
  const { values } = parseArgs({ args, options: { days: { type: "string" }, all: { type: "boolean" }, json: { type: "boolean" }, limit: { type: "string" } } });
  const days = num(values.days, "days") ?? 30;
  const root = findRepoRoot();
  let store: Store | null = null;
  try { store = Store.open(); } catch { /* spend works before init */ }
  const { calls, dir, files } = await loadCalls(store);
  const { pricing, path: pricingPath, bundled } = loadPricing(store, PACKAGE_DIR);
  const since = Date.parse(nowIso()) - days * 86_400_000;
  const paths = store ? store.repoPaths() : root ? [root] : [];
  const scoped = calls.filter((c) => c.ts >= since && (values.all || isUnder(c.cwd, paths)));
  const groupKey = (c: ApiCall) => (values.all ? `${c.cwd.split("/").filter(Boolean).pop() ?? "?"}  ${c.branch ?? "(no branch)"}` : c.branch ?? "(no branch)");
  const groups = new Map<string, ApiCall[]>();
  for (const c of scoped) { const k = groupKey(c); groups.set(k, [...(groups.get(k) ?? []), c]); }
  const bets = store ? store.bets() : [];
  const idle = store?.config().idle_gap_minutes ?? 5;
  const rows = [...groups.entries()].map(([k, cs]) => {
    const t = totals(sessionEfforts(cs, pricing, idle));
    const branch = values.all ? null : k;
    const bet = branch ? bets.find((b) => b.links.branches.includes(branch)) : undefined;
    return { group: k, totals: t, bet: bet?.id ?? null, main: branch ? NEVER_AUTO_BRANCHES.has(branch) : false };
  }).sort((a, b) => b.totals.cost_usd - a.totals.cost_usd);
  const all = totals(sessionEfforts(scoped, pricing, idle));
  if (values.json) { console.log(JSON.stringify({ days, scope: values.all ? "all" : paths, transcripts: dir, files, pricing: pricingPath, total: all, rows }, null, 2)); return; }
  if (!files) { console.log(`No Claude Code transcripts found in ${dir}. Set AIKYU_BETS_TRANSCRIPTS if they live elsewhere.`); return; }
  if (!scoped.length) { console.log(`No Claude Code activity in the last ${days} days ${values.all ? "" : `under ${paths.join(", ") || "this folder"} (try --all)`}.`); return; }
  const limit = num(values.limit, "limit") ?? 15;
  console.log(`Agent spend, last ${days} days, ${values.all ? "all projects" : `this repo`} (API-equivalent)\n`);
  console.log(table([values.all ? "project  branch" : "branch", "cost", "tokens", "active min", "sessions", "bet"], rows.slice(0, limit).map((r) => [
    r.group, usd(r.totals.cost_usd) + (r.totals.unpriced_models.length ? "+?" : ""), int(r.totals.total_tokens), r.totals.active_minutes, r.totals.sessions,
    r.bet ?? (r.main ? "(main: not a feature)" : values.all ? "" : "none"),
  ])));
  if (rows.length > limit) console.log(`... and ${rows.length - limit} more (--limit to show them)`);
  const unbet = rows.filter((r) => !r.bet && !r.main && !values.all);
  const unbetCost = unbet.reduce((s, r) => s + r.totals.cost_usd, 0);
  console.log(`\nTotal ${effortLine(all)}`);
  if (!values.all && all.cost_usd > 0) console.log(`${usd(unbetCost)} (${pct(unbetCost / all.cost_usd)}) went to branches with no bet: nobody wrote down what they were expected to do.`);
  if (all.unpriced_models.length) console.log(`No price for: ${all.unpriced_models.join(", ")} (shown as +?). Add them to your pricing file.`);
  console.log(`\nPrices: ${bundled ? `bundled example as of ${pricing.as_of} (copy it to ~/.aikyu/bets-pricing.yaml and check it)` : `${pricingPath} (as of ${pricing.as_of})`}. On a subscription you pay a flat fee, not this.`);
  console.log(`Claude Code deletes transcripts after cleanupPeriodDays (default 30). Open a bet and its effort is kept in .bets/.`);
}

/** Claude Code's transcript retention, from the user settings file; null if not set there. */
function cleanupPeriodDays(): number | null {
  const base = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");
  try {
    const v = JSON.parse(readFileSync(join(base, "settings.json"), "utf8")).cleanupPeriodDays;
    return typeof v === "number" ? v : null;
  } catch { return null; }
}

async function cmdDoctor(): Promise<number> {
  let worst = 0;
  const ok = (m: string) => console.log(`ok    ${m}`);
  const warn = (m: string) => console.log(`warn  ${m}`);
  const fail = (m: string, code = 1) => { console.log(`FAIL  ${m}`); worst = Math.max(worst, code); };
  let store: Store | null = null;
  try { store = Store.open(); ok(`.bets/ found at ${store.dir}`); } catch (e) { warn((e as Error).message); }
  if (store) {
    try { store.config(); store.policy(); ok("config.yaml and policy.yaml are valid"); } catch (e) { fail((e as Error).message); }
    try { const bets = store.bets(); ok(`${bets.length} bet file(s) valid`); } catch (e) { fail((e as Error).message); }
    try {
      const receipts = store.receipts();
      if (store.newerReceipts.length) warn(`${store.newerReceipts.length} session cost file(s) were written by a newer aikyu-bets and are skipped: update the plugin.`);
      const orphans = [...receipts.values()].flatMap((r) => [...new Set(r.claims.map((c) => c.bet))].filter((id) => !store!.hasBet(id)).map((id) => `${receiptFileName(r.session)} → ${id}`));
      if (orphans.length) warn(`Session cost file(s) name a bet that doesn't exist: ${orphans.join(", ")}. That cost isn't counted.`);
      else if (receipts.size) ok(`${receipts.size} session cost file(s) valid`);
      const loose = uncommittedReceipts(store);
      if (loose.length) warn(UNCOMMITTED(loose.length));
      const ga = join(store.dir, ".gitattributes");
      if (!existsSync(ga) || !/events\.jsonl\s+merge=union/.test(readFileSync(ga, "utf8"))) warn("events.jsonl will conflict in git when two people or sessions add to it at once. Run `aikyu-bets init --force` to add .bets/.gitattributes (it only adds missing files).");
    } catch (e) { fail((e as Error).message); }
    const secret = /(sk-ant-[\w-]{10,}|sk-[A-Za-z0-9]{20,}|phx_[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|(api[_-]?key|token|secret)\s*[:=]\s*["']?[A-Za-z0-9_\-]{16,})/i;
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
    const leaks = walk(store.dir).filter((p) => secret.test(readFileSync(p, "utf8")));
    if (leaks.length) fail(`Something that looks like a secret is in ${leaks.map((p) => relative(store!.root, p)).join(", ")}. Remove it and rotate the key: .bets/ is committed.`);
    else ok("no secrets found in .bets/");
    if (store.config().adapter === "posthog") warn("adapter: posthog is planned for v0.2. For now, use the PostHog MCP through the skill, then `aikyu-bets record`.");
  }
  try {
    const { calls, dir, files } = await loadCalls(store);
    if (!files) warn(`No transcripts found in ${dir}. Effort will read as zero. Set AIKYU_BETS_TRANSCRIPTS if they live elsewhere.`);
    else ok(`${files} transcript file(s) in ${dir}, ${int(calls.length)} API calls after de-duplication`);
    const days = cleanupPeriodDays();
    if (days === null || days <= 30) warn(`Claude Code deletes transcripts after ${days ?? 30} days (cleanupPeriodDays). Effort is kept for bets you open, but \`history\` can only measure what's still on disk. To keep more, set "cleanupPeriodDays": 365 in ~/.claude/settings.json.`);
    else ok(`cleanupPeriodDays is ${days}: transcripts are kept that long`);
    const { pricing, path, bundled } = loadPricing(store, PACKAGE_DIR);
    const age = (Date.parse(todayStr()) - Date.parse(pricing.as_of)) / 86_400_000;
    if (bundled) warn(`Using the bundled example prices (as of ${pricing.as_of}). Copy templates/pricing.example.yaml to ~/.aikyu/bets-pricing.yaml and check it.`);
    else ok(`pricing from ${path}`);
    if (age > 90) warn(`Prices are ${Math.round(age)} days old. Check the provider's current price page.`);
    const models = [...new Set(calls.map((c) => c.model + (c.speed === "fast" ? " (fast)" : "")))];
    const missing = models.filter((m) => !calls.some((c) => (c.model + (c.speed === "fast" ? " (fast)" : "")) === m && sessionEfforts([c], pricing, 5)[c.session]!.unpriced_models.length === 0));
    if (missing.length) warn(`No price for model(s) seen in transcripts: ${missing.join(", ")}. Their cost shows as unknown.`);
    else if (models.length) ok(`prices cover every model seen (${models.length})`);
  } catch (e) { fail(`Reading transcripts failed: ${(e as Error).message}`, 2); }
  return worst;
}

const HELP = `aikyu-bets ${VERSION}: treat every feature as a bet.

Already shipped    history · open --retro
Before you build   init · similar · anchor · open · brief · ai-predict
Test demand first  budget · open --stage demand · demand
While you build    status · claim · link · capture · spend
When it ships      live · doc · context
On review day      record · note · review · decide
Over time          report · list · show · doctor

  aikyu-bets spend [--days 30] [--all]           What the agent spent, by branch. Works before init.
  aikyu-bets init [--owner name]
  aikyu-bets open --title T --hypothesis H --why "your reason" --evidence observed|assumed
                 --metric M --threshold X --kill-at Y
                 --guardrail G (--limit L | --tolerance R) --review YYYY-MM-DD --p 0.6
                 [--riskiest "..."] [--premortem "if it misses, the likely reason"] [--sharpened] [--challenge "..."]
                 [--direction increase|decrease] [--kind rate|count|mean|custom] [--event E]
                 [--denominator-event E] [--guardrail-direction decrease] [--window 21]
                 [--branch B] [--policy-ok ids] [--effort-from YYYY-MM-DD] [--follows id] [--agent-budget USD]
  aikyu-bets anchor "<idea>" [--work-days N] [--days 180] [--json]   What past work cost, and your daily rate, to pick an agent budget
  aikyu-bets budget --cpa USD [--bar 1.5] [--lift 2] [--budget USD]   What a demand test can catch, and what it costs
  aikyu-bets open --stage demand --control "current pitch" --budget USD --threshold 2 [--cpa USD] ... (no --metric or --guardrail)
                 Test interest with ads before building: feature ads vs your current pitch, same budget
  aikyu-bets demand <id> --feature-signups N --feature-spend USD --control-signups N --control-spend USD   Running totals
  aikyu-bets history [--days 180] [--ref main] [--all] [--json]   What already shipped and what it cost. Works before init.
  aikyu-bets sessions [--days N] [--json]   Every Claude Code session that worked in this repo, and what each cost
  aikyu-bets import-sessions --file F [--who name] [--no-titles] [--dry-run]   Record cloud sessions' cost from claude.ai's session records
  aikyu-bets open --retro --from <unit> [--from <unit>] [--shipped YYYY-MM-DD] [--review YYYY-MM-DD] --title ... (no --p)
                 Backfill a bet for a feature that already shipped, to review whether it earns its keep.
  aikyu-bets brief <id>                          What a blind forecaster may see (never your prediction or why)
  aikyu-bets ai-predict <id> --p 0.4 --model M [--why "..."]   Seal an AI forecast, before going live
  aikyu-bets status                              Bet on this branch or session, and its effort so far
  aikyu-bets claim <id> [--session S] [--who name]   Count this Claude Code session toward a bet from now on (any branch, any machine)
  aikyu-bets capture [--session S] [--stage]     Save this session's cost to .bets/effort/ (the commit hook does this)
  aikyu-bets link <id> --branch B | --session S
  aikyu-bets live <id> [--flag key] [--experiment key] [--date YYYY-MM-DD]
  aikyu-bets record <id> --metric M --value V --n N --method experiment|flag_comparison|before_after|manual
                 [--baseline B] [--source S] [--caveat text]
  aikyu-bets note <id> "text"
  aikyu-bets review <id> [--memo-file memo.md] [--json] [--no-memo]
  aikyu-bets decide <id> keep|iterate|kill|extend --why "..." [--reasoning held|partly|wrong] [--human-hours N] [--by name] [--review YYYY-MM-DD] [--force]
  aikyu-bets doc <id> [--write record.md | --template]   Feature record: facts as JSON, or check and save one
  aikyu-bets context <file>... [--json]         Which feature a file belongs to, and what to know before changing it
  aikyu-bets similar "<idea>" [--json]           Earlier bets that look like this idea, and what was decided
  aikyu-bets report [--since YYYY-MM-DD] [--owner name] [--format md|json|html] [--out file]
  aikyu-bets list [--status s] [--overdue] [--json]
  aikyu-bets show <id> [--json]
  aikyu-bets doctor

Docs: https://github.com/derekchoyai/aikyu/tree/main/bets`;

export async function main(argv: string[]): Promise<number> {
  const [cmd, ...rest] = argv;
  try {
    switch (cmd) {
      case "init": cmdInit(rest); return 0;
      case "open": await cmdOpen(rest); return 0;
      case "list": cmdList(rest); return 0;
      case "show": await cmdShow(rest); return 0;
      case "status": await cmdStatus(rest); return 0;
      case "brief": cmdBrief(rest); return 0;
      case "ai-predict": cmdAiPredict(rest); return 0;
      case "link": cmdLink(rest); return 0;
      case "claim": await cmdClaim(rest); return 0;
      case "capture": await cmdCapture(rest); return 0;
      case "live": await cmdLive(rest); return 0;
      case "record": cmdRecord(rest); return 0;
      case "note": cmdNote(rest); return 0;
      case "review": await cmdReview(rest); return 0;
      case "decide": await cmdDecide(rest); return 0;
      case "report": cmdReport(rest); return 0;
      case "spend": await cmdSpend(rest); return 0;
      case "history": await cmdHistory(rest); return 0;
      case "sessions": await cmdSessions(rest); return 0;
      case "import-sessions": await cmdImportSessions(rest); return 0;
      case "doc": await cmdDoc(rest); return 0;
      case "context": cmdContext(rest); return 0;
      case "budget": cmdBudget(rest); return 0;
      case "demand": cmdDemand(rest); return 0;
      case "similar": cmdSimilar(rest); return 0;
      case "anchor": await cmdAnchor(rest); return 0;
      case "doctor": return await cmdDoctor();
      case "--version": case "-v": console.log(VERSION); return 0;
      case undefined: case "help": case "--help": case "-h": console.log(HELP); return 0;
      default: console.error(`Unknown command "${cmd}".\n\n${HELP}`); return 1;
    }
  } catch (e) {
    if (e instanceof UserError || e instanceof ValidationError) { console.error(e.message); return 1; }
    if ((e as any)?.code === "ERR_PARSE_ARGS_UNKNOWN_OPTION" || (e as any)?.code === "ERR_PARSE_ARGS_INVALID_OPTION_VALUE" || (e as any)?.code === "ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL") { console.error(`${(e as Error).message}\nRun \`aikyu-bets help\` for usage.`); return 1; }
    console.error(`aikyu-bets: ${(e as Error).message}`);
    return 2;
  }
}

if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) {
  process.exitCode = await main(process.argv.slice(2));
}
