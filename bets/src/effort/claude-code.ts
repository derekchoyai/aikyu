// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Reads Claude Code session transcripts (~/.claude/projects/**/*.jsonl) and turns them into
// de-duplicated API calls: token counts, timestamps, branch, cwd, model. Never content.
//
// The transcript format is not a public contract. Observed 2026-12-03:
//  - One API response is written as several lines (one per content block), each repeating
//    the same message.usage. Summing lines over-counts by 2-4x, so we de-duplicate on
//    message.id, then requestId, then uuid.
//  - Subagent transcripts live in <session>/subagents/agent-*.jsonl with isSidechain: true
//    and the parent's sessionId, so discovery must recurse.
//  - usage.cache_creation splits cache writes into ephemeral_5m / ephemeral_1h, which are
//    priced differently.
//  - Claude Code deletes transcripts older than cleanupPeriodDays (default 30). Callers
//    snapshot aggregates into the bet file so totals survive cleanup.

import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename, dirname, join } from "node:path";
import { createInterface } from "node:readline";

export interface ApiCall {
  key: string;
  session: string;
  /** Epoch milliseconds. */
  ts: number;
  cwd: string;
  branch: string | null;
  sidechain: boolean;
  model: string;
  speed: string | null;
  input: number;
  output: number;
  cache_write_5m: number;
  cache_write_1h: number;
  cache_read: number;
  /**
   * Set on a stand-in for calls whose transcript is gone, built from a cost file: their cost as
   * recorded, and how many calls it covers. Tokens are then zero.
   */
  usd?: number;
  n?: number;
  /** A whole session's total, with no times inside it (from a claude.ai session record). */
  lump?: boolean;
}

export interface EffortSource {
  name: string;
  /** All de-duplicated calls this source can see. */
  calls(): Promise<ApiCall[]>;
}

export function listTranscripts(dir: string): string[] {
  const out: string[] = [];
  if (!existsSync(dir)) return out;
  const walk = (d: string, depth: number) => {
    if (depth > 6) return;
    let entries;
    try { entries = readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p, depth + 1);
      else if (e.isFile() && e.name.endsWith(".jsonl")) out.push(p);
    }
  };
  walk(dir, 0);
  return out.sort();
}

const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/** Parse one transcript line into an ApiCall, or null if it is not a usable assistant entry. */
export function parseLine(line: string): ApiCall | null {
  if (!line.includes('"assistant"')) return null; // cheap pre-filter
  let e: any;
  try { e = JSON.parse(line); } catch { return null; }
  if (!e || e.type !== "assistant" || !e.message || !e.message.usage) return null;
  const ts = Date.parse(e.timestamp);
  if (!Number.isFinite(ts)) return null;
  const u = e.message.usage;
  const model: string = typeof e.message.model === "string" ? e.message.model : "unknown";
  if (model === "<synthetic>") return null; // locally generated, never billed
  const cw = num(u.cache_creation_input_tokens);
  const cc = u.cache_creation ?? {};
  const has1h = typeof cc.ephemeral_1h_input_tokens === "number" || typeof cc.ephemeral_5m_input_tokens === "number";
  const cw1h = has1h ? num(cc.ephemeral_1h_input_tokens) : 0;
  const cw5m = has1h ? num(cc.ephemeral_5m_input_tokens) : cw;
  const key = e.message.id ?? e.requestId ?? e.uuid;
  if (!key || !e.sessionId) return null;
  return {
    key: String(key),
    session: String(e.sessionId),
    ts,
    cwd: typeof e.cwd === "string" ? e.cwd : "",
    branch: typeof e.gitBranch === "string" && e.gitBranch ? e.gitBranch : null,
    sidechain: e.isSidechain === true,
    model,
    speed: typeof u.speed === "string" ? u.speed : null,
    input: num(u.input_tokens),
    output: num(u.output_tokens),
    cache_write_5m: cw5m,
    cache_write_1h: cw1h,
    cache_read: num(u.cache_read_input_tokens),
  };
}

/** Keep one call per key. If copies differ (e.g. a partial streamed copy), keep the larger. */
export function dedupe(calls: Iterable<ApiCall>): ApiCall[] {
  const byKey = new Map<string, ApiCall>();
  for (const c of calls) {
    const prev = byKey.get(c.key);
    if (!prev) byKey.set(c.key, c);
    else if (c.output > prev.output) byKey.set(c.key, { ...c, ts: Math.min(c.ts, prev.ts) });
    else if (c.ts < prev.ts) byKey.set(c.key, { ...prev, ts: c.ts });
  }
  return [...byKey.values()].sort((a, b) => a.ts - b.ts);
}

export async function readTranscript(path: string): Promise<ApiCall[]> {
  const calls: ApiCall[] = [];
  const rl = createInterface({ input: createReadStream(path, { encoding: "utf8" }), crlfDelay: Infinity });
  for await (const line of rl) {
    const c = parseLine(line);
    if (c) calls.push(c);
  }
  return dedupe(calls);
}

interface CacheEntry { v: 1; size: number; mtimeMs: number; calls: ApiCall[] }

export class ClaudeCodeSource implements EffortSource {
  name = "claude-code";
  files = 0;
  constructor(readonly dir: string, readonly cacheDir: string | null) {}

  async calls(): Promise<ApiCall[]> {
    const all: ApiCall[] = [];
    const files = listTranscripts(this.dir);
    this.files = files.length;
    if (this.cacheDir) mkdirSync(this.cacheDir, { recursive: true });
    for (const f of files) all.push(...(await this.cached(f)));
    return dedupe(all);
  }

  private async cached(path: string): Promise<ApiCall[]> {
    let st;
    try { st = statSync(path); } catch { return []; }
    const cachePath = this.cacheDir ? join(this.cacheDir, createHash("sha1").update(path).digest("hex") + ".json") : null;
    if (cachePath && existsSync(cachePath)) {
      try {
        const c = JSON.parse(readFileSync(cachePath, "utf8")) as CacheEntry;
        if (c.v === 1 && c.size === st.size && c.mtimeMs === st.mtimeMs) return c.calls;
      } catch { /* rebuild */ }
    }
    const calls = await readTranscript(path);
    if (cachePath) {
      try { writeFileSync(cachePath, JSON.stringify({ v: 1, size: st.size, mtimeMs: st.mtimeMs, calls } satisfies CacheEntry)); } catch { /* cache is optional */ }
    }
    return calls;
  }
}

/**
 * One session's calls: its own transcript plus its subagents' (<session>/subagents/). Pass the
 * transcript path when it is known (hooks are given it); otherwise it is looked up under dir.
 */
export async function sessionCalls(dir: string, session: string, transcriptPath?: string | null): Promise<{ calls: ApiCall[]; found: boolean }> {
  let main = transcriptPath && existsSync(transcriptPath) ? transcriptPath : null;
  if (!main) main = listTranscripts(dir).find((f) => basename(f) === `${session}.jsonl`) ?? null;
  if (!main) return { calls: [], found: false };
  const files = [main, ...listTranscripts(join(dirname(main), session))];
  const all: ApiCall[] = [];
  for (const f of files) all.push(...(await readTranscript(f)));
  return { calls: dedupe(all).filter((c) => c.session === session), found: true };
}
