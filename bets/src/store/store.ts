// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Everything lives in the product repo under .bets/, meant to be committed. One YAML file
// per bet keeps git diffs readable; events.jsonl is the append-only audit trail.

import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { execFileSync } from "node:child_process";
import YAML from "yaml";
import type { Bet, Config, Policy, Pricing } from "../model/types.js";
import { validateBet, validateConfig, validatePolicy, validatePricing, ValidationError } from "../model/validate.js";
import { RECEIPTS_DIR, applyReceipts, asReceipt, isNewerReceipt, receiptFileName, receiptProblems, withClaims, withoutReceipted, type Receipt } from "../effort/receipts.js";

export class UserError extends Error {}

export function findRepoRoot(start = process.cwd()): string | null {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(join(dir, ".bets")) || existsSync(join(dir, ".git"))) return dir;
    const up = dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

export function currentBranch(cwd: string): string | null {
  const git = (args: string[]) => execFileSync("git", args, { cwd, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  try {
    return git(["symbolic-ref", "--short", "-q", "HEAD"]) || null; // works before the first commit too
  } catch {
    try { return git(["rev-parse", "--abbrev-ref", "HEAD"]) || null; } catch { return null; } // detached → "HEAD"
  }
}

function readYaml(path: string): unknown {
  try {
    return YAML.parse(readFileSync(path, "utf8"));
  } catch (e) {
    throw new ValidationError(path, [`could not parse YAML: ${(e as Error).message.split("\n")[0]}`]);
  }
}

export class Store {
  readonly dir: string;
  constructor(readonly root: string) {
    this.dir = join(root, ".bets");
  }

  static open(cwd = process.cwd()): Store {
    const root = findRepoRoot(cwd);
    if (!root || !existsSync(join(root, ".bets"))) {
      throw new UserError("No .bets/ folder found here or above. Run `aikyu-bets init` in your product repo first.");
    }
    return new Store(root);
  }

  get initialized(): boolean {
    return existsSync(this.dir);
  }

  config(): Config {
    const p = join(this.dir, "config.yaml");
    return validateConfig(existsSync(p) ? readYaml(p) ?? {} : {}, p);
  }

  policy(): Policy {
    const p = join(this.dir, "policy.yaml");
    return validatePolicy(existsSync(p) ? readYaml(p) ?? {} : {}, p);
  }

  betPath(id: string): string {
    return join(this.dir, "bets", `${id}.yaml`);
  }

  hasBet(id: string): boolean {
    return existsSync(this.betPath(id));
  }

  /** A bet with its sessions' cost files (.bets/effort/) applied. */
  bet(id: string): Bet {
    const p = this.betPath(id);
    if (!existsSync(p)) throw new UserError(`No bet called "${id}". Run \`aikyu-bets list\` to see bet ids.`);
    return this.withReceipts(validateBet(readYaml(p), p), withClaims(this.receipts()));
  }

  bets(): Bet[] {
    const d = join(this.dir, "bets");
    if (!existsSync(d)) return [];
    const receipts = withClaims(this.receipts());
    return readdirSync(d)
      .filter((f) => f.endsWith(".yaml"))
      .sort()
      .map((f) => this.withReceipts(validateBet(readYaml(join(d, f)), join(d, f)), receipts));
  }

  private withReceipts(bet: Bet, receipts: Map<string, Receipt>): Bet {
    if (receipts.size) bet.effort.sessions = applyReceipts(bet.id, bet.effort.sessions, receipts);
    return bet;
  }

  /** Sessions held in a cost file stay out of the YAML, so people don't edit the same lines. */
  saveBet(bet: Bet): void {
    mkdirSync(join(this.dir, "bets"), { recursive: true });
    const receipts = withClaims(this.receipts());
    const out = receipts.size ? { ...bet, effort: { ...bet.effort, sessions: withoutReceipted(bet.id, bet.effort.sessions, receipts) } } : bet;
    writeFileSync(this.betPath(bet.id), YAML.stringify(out, { lineWidth: 100 }));
  }

  receiptsDir(): string {
    return join(this.dir, RECEIPTS_DIR);
  }

  /** Cost files written by a newer aikyu-bets, skipped by the last receipts() call. */
  newerReceipts: string[] = [];

  /**
   * Every session cost file, by session id, as version 3. A malformed file is an error, like a
   * malformed bet. A file from a newer version is skipped (and listed in newerReceipts), so one
   * teammate's upgrade doesn't stop everyone else.
   */
  receipts(): Map<string, Receipt> {
    const d = this.receiptsDir();
    const out = new Map<string, Receipt>();
    this.newerReceipts = [];
    if (!existsSync(d)) return out;
    for (const f of readdirSync(d).filter((x) => x.endsWith(".json")).sort()) {
      const p = join(d, f);
      let v: unknown;
      try { v = JSON.parse(readFileSync(p, "utf8")); } catch (e) { throw new ValidationError(p, [`could not parse JSON: ${(e as Error).message.split("\n")[0]}`]); }
      if (isNewerReceipt(v)) { this.newerReceipts.push(p); continue; }
      const problems = receiptProblems(v);
      if (problems.length) throw new ValidationError(p, problems);
      const r = asReceipt(v as Record<string, unknown>);
      out.set(r.session, r);
    }
    return out;
  }

  /** Writes the cost file. Returns its path, and whether its content changed (ignoring updated_at). */
  saveReceipt(r: Receipt): { path: string; changed: boolean } {
    const p = join(this.receiptsDir(), receiptFileName(r.session));
    let changed = true;
    if (existsSync(p)) {
      try {
        const prev = JSON.parse(readFileSync(p, "utf8"));
        changed = JSON.stringify({ ...prev, updated_at: null }) !== JSON.stringify({ ...r, updated_at: null });
      } catch { /* rewrite */ }
    }
    if (changed) {
      mkdirSync(this.receiptsDir(), { recursive: true });
      writeFileSync(p, JSON.stringify(r, null, 2) + "\n");
    }
    return { path: p, changed };
  }

  writeReview(name: string, content: string): string {
    mkdirSync(join(this.dir, "reviews"), { recursive: true });
    const p = join(this.dir, "reviews", name);
    writeFileSync(p, content);
    return p;
  }

  event(type: string, betId: string | null, actor: string, data: Record<string, unknown> = {}): void {
    mkdirSync(this.dir, { recursive: true });
    const line = JSON.stringify({ at: new Date().toISOString(), type, bet: betId, actor, ...data });
    appendFileSync(join(this.dir, "events.jsonl"), line + "\n");
  }

  /** The paths a transcript's cwd may be under for this repo to count. */
  repoPaths(): string[] {
    const paths = new Set<string>([this.root]);
    try { paths.add(realpathSync(this.root)); } catch { /* keep the plain path */ }
    for (const p of this.config().repo_paths) paths.add(resolve(this.root, p));
    return [...paths];
  }
}

export function aikyuHome(): string {
  return process.env.AIKYU_HOME ?? join(homedir(), ".aikyu");
}

export function transcriptsDir(config?: Config): string {
  if (process.env.AIKYU_BETS_TRANSCRIPTS) return process.env.AIKYU_BETS_TRANSCRIPTS;
  if (config?.transcripts_dir) return config.transcripts_dir.replace(/^~(?=\/|$)/, homedir());
  const base = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");
  return join(base, "projects");
}

/**
 * Pricing lookup order: config.pricing → .bets/pricing.yaml → ~/.aikyu/bets-pricing.yaml →
 * the example file shipped with the package (flagged as such, because prices change).
 */
export function loadPricing(store: Store | null, packageDir: string): { pricing: Pricing; path: string; bundled: boolean } {
  const candidates: string[] = [];
  if (store) {
    const cfg = store.config();
    if (cfg.pricing) candidates.push(resolve(store.root, cfg.pricing.replace(/^~(?=\/|$)/, homedir())));
    candidates.push(join(store.dir, "pricing.yaml"));
  }
  candidates.push(join(aikyuHome(), "bets-pricing.yaml"));
  for (const p of candidates) {
    if (existsSync(p)) return { pricing: validatePricing(readYaml(p), p), path: p, bundled: false };
  }
  const bundled = join(packageDir, "templates", "pricing.example.yaml");
  return { pricing: validatePricing(readYaml(bundled), bundled), path: bundled, bundled: true };
}
