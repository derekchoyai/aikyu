import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { Bet } from "../src/model/types.js";

// Compiled tests run from .test-dist/test, so step back to the package root.
export const PKG = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const FIX = join(PKG, "test", "fixtures");

export function makeBet(over: Partial<Bet> = {}): Bet {
  return {
    id: "x", title: "Feature X", owner: "derek", created_at: "2026-11-01T00:00:00.000Z", status: "live", origin: "forward", retro: null, stage: "build", demand: null, agent_budget_usd: null,
    hypothesis: "We believe X will raise Y.", reasoning: null, feature_record: null,
    primary_metric: { name: "conv", kind: "rate", direction: "increase", threshold: 0.25, kill_threshold: 0.15 },
    guardrail: { name: "harm", kind: "rate", direction: "decrease", limit: 0.2 },
    window_days: 21, review_date: "2026-11-30", kill_rule: "Remove if conv is below 0.15 after 21 days with n >= 100.",
    prediction: 0.6, ai_prediction: null, links: { branches: ["feat/x"], sessions: [], flag: null, experiment: null, follows: null },
    effort_from: "2026-11-01T00:00:00.000Z", live_at: "2026-11-05", policy_confirmations: [], sensitive_areas: [],
    extends: 0, evidence: [], effort: { updated_at: null, sessions: {} }, reviews: [], decision: null, decided_at: null,
    ...over,
  };
}

export const reading = (metric: string, value: number | null, n: number | null, baseline: number | null = null) => ({
  metric, value, n, baseline, method: "manual" as const, window: { from: "2026-11-05", to: "2026-11-26" }, caveats: [], source: "test", fetched_at: "2026-11-30T00:00:00Z",
});

/** The environment for spawned CLIs and hooks, without the running session's own identity. */
export const BASE_ENV: NodeJS.ProcessEnv = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => !["CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_REMOTE", "CLAUDE_ENV_FILE", "AIKYU_BETS_WHO", "AIKYU_BETS_WHERE"].includes(k)),
);
