# AIKyu Bets: design notes (v0.1)

The original brief is [`proposals/aikyu-bets-SPEC.md`](../../proposals/aikyu-bets-SPEC.md). This
file records where v0.1 differs from it and why, so the reasons survive.

## Changes from the spec

| # | Spec said | v0.1 does | Why |
|---|---|---|---|
| 1 | Scan `~/.claude/projects/*/*.jsonl` | Scan recursively | Subagent transcripts live in `<session>/subagents/agent-*.jsonl`. The spec's glob would miss all subagent spend. |
| 2 | De-duplicate "when present" | De-duplication is load-bearing | One API response is written as several lines (one per content block), each repeating the full usage. In a real session, 186 lines held 67 calls: summing lines overstates cost ~2.8×. |
| 3 | Price per token type | Split cache writes into 5-minute and 1-hour | `usage.cache_creation` carries the split, and 1-hour writes cost 1.6× more than 5-minute ones. Fast mode is priced separately or marked unpriced. |
| 4 | Read transcripts at review time | Snapshot per-session aggregates into the bet file | Claude Code deletes transcripts after `cleanupPeriodDays` (default 30). A 21-day window after a two-week build means the build sessions are gone by review day. The snapshot only grows (per session, keep the copy with more calls), and teammates' sessions merge through git. |
| 5 | Kill rule as free text | Structured `kill_threshold` plus generated text | Code can't evaluate prose. With a number, the recommendation is deterministic and "decision agreement" is measurable. |
| 6 | LLM memo via a provider layer (BYO key) | No model in the CLI. The skill writes the memo; the CLI checks its numbers | In Claude Code there is already a model in the loop. A thin check (every number in the memo must match a fact, within rounding) enforces "never invent numbers" mechanically, which is stronger than a prompt rule. A template memo covers CI and no-skill use. Removes a dependency and the need for an API key. |
| 7 | PostHog adapter in v1 (M3) | Deferred to v0.2; PostHog works through the PostHog MCP + `record` | The first user has no analytics yet (open question 3's default). The manual path plus MCP covers real use; the adapter is built when there's a project to test it against. Notes below. |
| 8 | `pricing.example.yaml` only | `init` writes an active `.bets/pricing.yaml` with `as_of` and a source link | Otherwise every first run shows "cost unknown". `doctor` warns when prices are over 90 days old. |
| 9 | — | `aikyu-bets spend` | The research's clearest finding: tools that trend give an instant personal number from data already on disk. `spend` works before `init` and shows the share of agent spend on branches with no bet. It's the front door to the ritual. |
| 10 | — | 95% Wilson interval for rate metrics, as a caveat | With n near 100, a "hit" one point over the threshold is noise. The outcome rule stays as specified; the caveat makes the uncertainty visible. |
| 11 | — | `effort_from` override, `--follows` | Opening a bet for work already under way shouldn't drop its first sessions; iterate decisions should link to the next attempt. |
| 12 | Skill at `skills/claude-bets/` | Skill packaged as a Claude Code plugin at `bets/` (skill + SessionStart hook), with a marketplace entry at the repo root | One-command install. The package is self-contained so it can move to its own repo with `git subtree split`. |
| 14 | — | Blind AI forecast (`brief`, `ai-predict`, "You vs the AI" in the report) | Applies the AI-Q idea to product calls: is the builder better than the model at predicting users? Order matters: the human commits first (no anchoring of the human), the forecast comes from a subagent that only sees `brief` (no anchoring of the AI), and it must be sealed before `live` (a forecast, not hindsight). Revealed only by a due review. |
| 13 | Decisions can be changed | Decisions are final; `extend` is the only re-open | A track record you can edit isn't a track record. Change of mind = a new, linked bet. |

## The SessionStart hook

It runs `aikyu-bets list --json` (reads files only, never scans transcripts, never writes) and
prints one line when a review is due or overdue. Silent otherwise, and silent on any error.

## PostHog adapter (v0.2): what the research found

Checked 2026-12-03 against PostHog's docs source on GitHub. Re-check before building.

- `POST https://{us|eu}.posthog.com/api/projects/:project_id/query/` with
  `{"query": {"kind": "HogQLQuery", "query": "..."}, "name": "aikyu-bets <bet id>"}` and
  `Authorization: Bearer $POSTHOG_PERSONAL_API_KEY`. The key needs `query:read`. The `*.i.posthog.com`
  hosts are for ingestion, not this.
- Response: `{ results: any[][], columns: string[], types, hasMore, ... }`.
- Limits: 240/minute, 2,400/hour, 3 concurrent, **10-second execution cap**, plus an hourly
  bytes-read budget (429 `api_queries_budget_exceeded` with `Retry-After`). Back off on 429.
  `OFFSET` is rejected for personal keys.
- Flag split: use each person's first `$feature_flag_called` event with
  `properties.$feature_flag = '<key>'`, and its `$feature_flag_response` as the variant. The
  `$feature/<key>` property only says the flag was loaded, not shown. Add the caveat that
  assignment may not be random.
- Experiments: `{"kind": "ExperimentQuery", "experiment_id": N, "metric": {...}}` through the
  same endpoint (`experiment:read` too). Passing one of the experiment's stored metrics is the
  likely path; untested.
- Before/after: equal windows either side of `live_at`, with seasonality caveats.
- Store aggregates only (value, baseline, n). Never rows.

## What is deliberately not here

No team dashboards, cross-repo benchmarks or hosted service (open-core boundary). No automatic
decisions, flag changes or code removal. No revenue attribution without a flag or experiment
split. No AI-Q score changes.
