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
| 15 | — | `history` and retro bets (`open --retro --from <unit>`) | Most repos weren't started with bets. `history` joins first-parent git history with whatever transcripts remain: branch units measure sessions on that branch; squash merges and direct commits get default-branch calls from the 72 hours before them ("between commits"). Older work gets an estimate only from the repo's own $/changed line (median of ≥5 measured units, interquartile range), only for AI-trailered commits, and never mixed into measured cost. Grouping units into features is left to a person with the skill, because no rule does it reliably. Retro bets have no prediction and no AI forecast and are excluded from calibration: the outcome may already be visible, so scoring a forecast would reward hindsight. Their effort is frozen at open (no linked branches), and a unit can be in one retro bet only, so cost is counted once. |
| 16 | — | `report --format html` | One self-contained file (inline CSS, SVG and a tiny tooltip script; a CSP meta that blocks all network): the shareable picture of the track record, with no server and no new surface to maintain. Every chart has a table twin, titles are escaped, and sealed AI forecasts are never rendered. A dashboard app was rejected: it breaks the open-core line and adds a product to maintain. |
| 17 | — | Reasons: `--why`, `--evidence observed\|assumed`, `--premortem`, and "did your reason hold?" at decision | A probability says how sure; the why says what was being bet on, which is the part a person can improve. The evidence tag is the cheapest split that is likely to matter (bets built on observed behaviour vs assumptions). The skill never drafts the why: it would be the model's reason, scored as the person's. Reasons are left out of `brief`, so they can't anchor the blind forecast. The reasoning check is the person's own account, so a hit for the wrong reason shows up as luck. Required for forward bets (one sentence and a tag), optional for retro bets. |
| 18 | — | Sharpening (skill only): the person answers five questions, then the agent researches and gives at most five sourced challenges, then the person revises or holds | Same ordering rule as the blind forecast: human first, so the AI can't anchor the thinking it is meant to test. Offered by stakes (expected agent effort, policy area, recent misses in the area), never forced, because a mandatory interview gets skipped or gamed. Challenges, not answers or a spec: the point is that the person decides. `sharpened` is recorded so the report can show whether it helps; if it doesn't, the ritual should be dropped. |
| 19 | — | Feature records (`doc`): AI-written, CLI-checked, at `.bets/features/<id>.md` | Documentation that happens at go-live and decision, when the facts are in hand, instead of never. Intent is quoted verbatim (hypothesis and why) because rewriting intent from code is how it gets lost. The check reuses the memo idea: required sections, verbatim intent, backticked paths must exist or be in the changed files, every number must be a fact, ≤450 words. A template covers no-skill use. Files are found from the units' commits (first-parent diff) and linked branches; `.bets/` is excluded. |
| 21 | — | Records are read back: a PreToolUse hook (`context`) and `similar` | Written docs that nothing reads decay. The hook adds the feature's intent, bar and decision to the agent's context before it edits a file the record lists (`hookSpecificOutput.additionalContext`, no permission decision, so it never blocks or prompts), once per feature per session, and only calls the CLI when a record mentions the path, because it runs before every edit. Records store their file list in front matter so the lookup doesn't depend on prose; older records fall back to the paths under "What was built" only. `similar` is IDF-weighted shared words (log(1 + N/df), floor 1.5), not embeddings or a model: deterministic, testable, explainable ("shared words: celebration, animation"), and the person judges whether it's the same idea. Matches inform; they never block opening a bet. |
| 22 | — | Demand tests (`--stage demand`, `budget`, `demand`) | Early products can't read in-product metrics, so most bets end inconclusive. Buying traffic for one feature's message gets a readable number in days, and asks the early-stage question: does this pull in *new* people? Kept as its own bet that a build bet `--follows`, so both get a prediction and the report can show whether demand predicted the outcome; that table is the point, since ad interest may not predict use. Metric fixed as signups per dollar vs a control ad at equal spend (per dollar, so ad appeal counts). Stopping rule fixed: the budget, not the result. Hit needs the bar AND an interval above 1×, and the planner computes the chance of a hit under that exact rule rather than a textbook approximation, which surfaced that a real lift at the bar is a coin flip. Read-only: it never creates or edits ads. Details in [demand-tests.md](demand-tests.md). |
| 23 | — | Per-session cost files in `.bets/effort/`, captured at commit, and a bundled CLI | Effort was a snapshot in each bet's YAML, refreshed wherever the CLI ran with the transcripts at hand. Three things broke with cloud sessions and teams. Cloud transcripts are deleted with the container. Cloud branches are named for the session, so branch attribution missed them. And everyone rewrote the same YAML lines, so concurrent work conflicted. Now each session writes its own file, so there is one writer per file and git merges them without conflicts. A session is attributed by claim (`claim`, or automatically by `open`), not only by branch. The cost file is captured by a PreToolUse hook on `git commit` and staged then, because commit is the moment the work leaves the machine. A Stop hook was rejected: it would leave a modified file after every turn, and in the cloud the final turn's file is never committed anyway. Files are merged into bets when read (more calls wins, per session), and a cost file is the authority on which bet its session counts toward, so one session never counts twice. The YAML keeps only what no cost file holds. `events.jsonl` gets `merge=union`. The plugin ships `cli/aikyu-bets.mjs` (esbuild, with its dependency inside, and CI checks it matches `src/`), and the session-start hook adds it to `PATH` through `CLAUDE_ENV_FILE`, so cloud sessions need no setup script. "Who" comes from `AIKYU_BETS_WHO`, else git `user.name` (bots excluded), else the local login. Never an email: these files are committed, often to public repos. |
| 24 | — | Agent budgets: `--agent-budget`, `anchor`, and budget calibration in the report | Bets predicted the outcome but not the cost, and people are usually worse at estimating cost. The budget is the owner's number in dollars (API-equivalent), not tokens: in Claude Code a turn re-reads the whole context, mostly from cache, so token counts say little about cost. Nobody can pick a number from nothing, so `anchor` shows reference classes from their own work: decided bets, shipped history and similar bets. It never suggests a number, because a suggested number would become the estimate. For a cold start it shows the person's own cost per active day over their last 30 days of sessions (which exist before any bet), and `--work-days` converts a guess in days, which people find easier, into dollars. Public benchmarks were considered and rejected as feature anchors: the only credible published figure is a per-day enterprise average ($13 per active day, Claude Code docs, checked 2026-12-09), and coding benchmarks cost bug fixes in other codebases. The per-day figure is used only when there are no sessions to read, and is labelled as someone else's average. Spend is tracked against the budget everywhere effort is shown, with a stop-and-decide line at 2×. The report gives within-budget counts and the median spend ÷ budget over decided bets. Claude isn't told the budget while it works: a tight budget can make the work worse as well as cheaper, so that's a separate, opt-in experiment to test, not a default. History now finds fast-forwarded branches (commits on the default branch since the branch's first call, with no merge commit) and splits their calls at those commits: each commit counts the calls since the one before it, and calls after the last commit stay as an unmerged branch unit. Cloud sessions' branches are often merged that way. Before this, their cost never reached the anchors, and counting the whole branch against one commit would have made one long session look like one huge feature. |
| 25 | — | A session can count toward several bets over time (cost file version 2) | In practice one long session builds feature after feature. With one bet per cost file, claiming the next bet moved the whole session, and the first bet lost its cost. A cost file now holds a list of claims, each with a start time, and each bet's share of the session: a claim counts the session's calls until the next claim, clipped to the bet's window. Earlier work stays with the bet it was claimed for. A session's first claim starts at the bet's effort start, as before, so opening a bet partway through a session still counts the work that led to it. Splitting at commits instead was rejected: it needs the bet named in each commit, and a claim is already what says which bet the session is on. Version 1 files are still read, as one claim covering the bet's whole window, and are rewritten as version 2 the next time their session writes. The report counts a session in two bets as one session, with both shares. |
| 26 | — | Every session's cost, bet or not, and claude.ai's session records (cost file version 3, `sessions`, `import-sessions`) | Cost files were written only for sessions on a bet, so cloud sessions on no bet left nothing once their container was deleted, and `history` could only measure work done on this machine. Now the commit hook writes a cost file for any session with calls in the repo. The file adds spans: the session's cost by branch, cut at commit times, so `history` can split a fast-forwarded branch at its commits as it does with transcripts. Older sessions have neither, but claude.ai keeps each session's repo, branch and total cost, readable with `get_session`. Reading every call through `list_events` was rejected: it costs far more and gives nothing `history` uses beyond totals. The CLI can't reach claude.ai, so the skill reads the records and `import-sessions` checks and writes them. One session can be known three ways (a transcript, a cost file, a record) and they're never added: the one with the highest cost counts, since each can only miss calls. The claude.ai id joins them: a running session reads it from `CLAUDE_CODE_REMOTE_SESSION_ID` (spelled `cse_…`, the API's `session_…`). A record is one lump on the branch the session ended on, and covers every repo it touched; on a fast-forwarded branch it goes to the last commit. claude.ai gives no split by repo, so the record keeps the session's repo list and `sessions`, `import-sessions` and `history` mark the shared ones rather than guess a split. A session counts for a repo only if it could push there (its outcomes); one that only had the repo attached is left out. Cost files with no claims say nothing about bets, so branch attribution still applies to those sessions. Files from a newer version are skipped with a warning, not treated as errors, so one person's upgrade doesn't stop a team. `history` reads origin's copy of the default branch when it's ahead, because in a cloud clone the local branch is often days behind. |
| 20 | — | Team votes deferred | A vote on the decision dilutes ownership; the useful team version is independent forecasts revealed together. Built when a team uses the tool, not before. |
| 13 | Decisions can be changed | Decisions are final; `extend` is the only re-open | A track record you can edit isn't a track record. Change of mind = a new, linked bet. |

## Where else agent cost could come from

Checked 2026-12-05. Claude Code's OpenTelemetry export has per-request cost events with
`session.id` and, with `OTEL_METRICS_INCLUDE_REPOSITORY=true`, the repo, but no branch on
metrics; branch only appears on `git commit` tool events with `OTEL_LOG_TOOL_DETAILS=1`. The
Claude Code Analytics Admin API is per user per day with no repo or branch, and excludes
subscription sign-ins. Codex CLI rollouts (`$CODEX_HOME/sessions/YYYY/MM/DD/rollout-*.jsonl`,
possibly `.jsonl.zst`) carry `session_meta.git.branch` and `token_count` events but no USD, and
the format is source-level, not documented. Codex is the most useful next `EffortSource`.
`cleanupPeriodDays` has no "never" value; the docs suggest a large number.

## The hooks run the plugin's own CLI

`hooks/cli.mjs` runs `cli/aikyu-bets.mjs` with the same Node that runs the hook. That file is the
CLI bundled with its dependency, at the plugin's own version. It falls back to an `aikyu-bets` on
`PATH` only if the bundle is missing. So the hooks need no install, and can't run a different
version from the skill's.

## The SessionStart hook

Runs on every start, resume, clear and compact. If `aikyu-bets` isn't on `PATH` and Claude Code
gives a `CLAUDE_ENV_FILE`, it appends `export PATH="$PATH:<plugin>/cli"`, so the session's
commands find the plugin's copy. It appends rather than prepends, so an installed CLI still wins.
On a fresh start in a repo with `.bets/`, it runs `aikyu-bets list --json` (reads files only,
never scans transcripts, never writes) and prints one line when a review is due or overdue.
Silent otherwise, and silent on any error.

## The commit hook

A PreToolUse hook on `Bash`. It does nothing unless the command runs `git commit`, also with
options before the subcommand (`git -C dir commit`). Then it runs `aikyu-bets capture --hook
--stage` with the hook's input. That reads only this session's transcript and its subagents'
(the input gives `transcript_path`), and finds the session's bet. The bet comes from its cost
file, then a session link, then the one open bet on its branch; if none, it stays silent. It
rewrites `.bets/effort/<session>.json` if anything changed, stages that one file, and tells the
agent it did, so the agent leaves it in the commit. It never blocks the commit, and any error
means silence.

## The PreToolUse hook

Matches `Edit|Write|MultiEdit|NotebookEdit`. Reads the tool's `file_path` (or `notebook_path`),
finds `.bets/` above it, and exits unless some `.bets/features/*.md` contains the repo-relative
path. Only then does it run `aikyu-bets context <path> --json --skip <ids seen this session>`
and print `{"hookSpecificOutput": {"hookEventName": "PreToolUse", "additionalContext": …}}`.
Seen ids live in `~/.aikyu/bets-cache/hook-seen/<session>.json`, pruned after a week. Any error
means silence and exit 0.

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
