# AIKyu Bets: build spec v0.1

Working name: **AIKyu Bets**. Owner: Derek Choy. Written 2026-12-03. Status: ready to build. Target: a new package inside this repo (`derekchoyai/aikyu`), Apache-2.0, local-first.

This document is the brief for the agent building it. Read it all before starting. Section 20 lists open questions with a default for each; build with the defaults and flag the question in the PR rather than stopping.

---

## 1. Summary

AI has made building a feature cheap. Teams can now ship many more things and let real usage decide what stays, but almost nobody writes down what they expected before they build, records what the build cost, or goes back to check. The result is products full of features nobody can justify, and builders who never learn whether their instincts were any good.

AIKyu Bets is a Claude Code skill plus a small CLI that treats every feature as a **bet**:

1. **Before building**, it takes about 60 seconds to record the bet: what you expect to happen, the one metric that would show it, the threshold, a guardrail metric that must not get worse, a review date, a kill rule, and how confident you are.
2. **While building**, it attributes the coding agent's effort (tokens, cost, active time) to that bet automatically, from the agent's own session logs.
3. **On the review date**, it pulls the result from the product's analytics (PostHog first), compares it with the prediction, and writes a short keep, iterate or kill memo that shows its reasons.
4. **A person decides.** The tool records the decision and why. It never decides, ships or removes code by itself.
5. **Over time**, it reports the builder's track record: how often their bets hit, how well calibrated their confidence was, and what each kept feature cost.

The last step is what makes it a AIKyu tool. AIKyu measures whether a person can stand behind AI-assisted work. AIKyu Bets measures whether a builder's product calls hold up against reality, which is the same judgment applied to what gets built.

## 2. Why now, and the idea behind it

From Derek's newsletter (issue 1, "Who holds the pen", and the planned follow-up "When building is cheap, who decides what stays?"):

- Building is cheap enough that releasing a feature and watching the response is often faster than debating it.
- Expert judgment about what users want is wrong more often than teams admit. Ronny Kohavi's experiments at Microsoft found only about a third of tested ideas improved the metric they targeted.
- But some things should never be decided by the market: what must never be tested (consent, regulated claims), what counts as success (easy metrics reward the wrong thing), and when to remove things (cheap to build is not cheap to own).
- So judgment moves from picking features to setting the rules of the bet. People decide what's allowed and what counts as working. The data and an AI process do more of the choosing inside those rules, and every recommendation shows its reasons.

AIKyu Bets encodes exactly that split.

## 3. Principles (apply these whenever the spec is silent)

1. **AI writes in pencil, people write in ink.** The tool recommends; a named person decides; every decision is recorded with its reason. No automatic shipping, flag changes or code removal.
2. **Rules before results.** A bet cannot open without a metric, threshold, guardrail metric, review date and kill rule. Writing them after the results come in defeats the purpose.
3. **Numbers are deterministic; words are generated.** Costs, metric values, hit or miss, and calibration scores come from code with documented formulas. The LLM only writes the memo around them and must cite the numbers it was given.
4. **Local-first, stores nothing remote.** All state lives in the product repo (`.bets/`) and on the user's machine. The only network calls are to analytics providers the user configured. No telemetry.
5. **Cheap to use.** Opening a bet takes under a minute in conversation. If it's tedious, builders skip it and the tool is worthless.
6. **Honest about uncertainty.** Every result carries its method (experiment, flag comparison, before/after, manual) and caveats (sample size, no control group, novelty effect). "Inconclusive" is a valid outcome.
7. **Small and maintained beats big and sprawling** (from `spec/roadmap.md`). Ship the smallest version that works end to end, then grow from real use.
8. **Fits the open-core boundary.** Single-machine and single-repo memory is open. Team dashboards, cross-repo benchmarks and aggregate data are out of scope (they belong to the hosted product).

## 4. Users and jobs

| User | Job to be done | v1? |
|---|---|---|
| Solo builder using Claude Code (first user: Derek on Love From All) | "Before I build this, help me say what I expect. Later, tell me honestly whether it worked and what it cost, and keep a record of my calls." | Yes |
| Small product team sharing a repo | "Keep one ledger of our bets in the repo, so decisions and their reasons survive and we review on time." | Yes (via git) |
| Head of product or CPO | "Show me which bets paid off, what we spent on the ones we killed, and whose calls are well calibrated." | Report only; dashboards out of scope |

## 5. Concepts

| Term | Meaning |
|---|---|
| **Bet** | One feature or change, framed as a falsifiable expectation. Has an id, owner, status and a file in `.bets/bets/`. |
| **Hypothesis** | Plain-language "we believe X will cause Y for Z users". |
| **Primary metric (KPI)** | The one metric that decides the bet, with a direction, a threshold and a measurement window. |
| **Guardrail metric** | A metric that must not get worse, set either as a relative `tolerance` versus baseline or as an absolute `limit` (for example: "completion rate goes up" guarded by "average card length does not drop more than 10%"). `direction` is the guardrail's good direction. Required. |
| **Prediction** | The owner's probability (0.05 to 0.95) that the primary metric meets the threshold without breaching the guardrail. Used for calibration. |
| **Review date** | When the result will be read. The window must allow enough data. |
| **Kill rule** | What result means removal (for example: "if fewer than 5% of active users use it within 21 days"). |
| **Effort** | Agent cost (USD, from tokens), agent tokens, agent active minutes, sessions, plus self-reported human hours. |
| **Evidence** | A metric reading from an adapter: value, sample size, method, window, caveats, timestamp. |
| **Outcome** | Computed by code: `hit`, `miss`, `guardrail_breach` or `inconclusive`. |
| **Decision** | Recorded by a person: `keep`, `iterate`, `kill` or `extend` (more time), with a reason and the decider's name. |
| **Policy** | Repo-level rules in `.bets/policy.yaml`: what must never be tested, regulated areas, minimum sample size, required fields. |
| **Calibration** | How well predictions matched outcomes across resolved bets (Brier score, hit rate, calibration buckets). |

Bet status lifecycle: `draft → open → live → in_review → decided` (`decided` carries the decision). A bet in `in_review` past its review date by more than 7 days is **overdue**.

## 6. User flows

### 6.1 Open a bet (skill, about 60 seconds)

Trigger examples: "start a bet", "I'm about to build X", "open a bet for the reactions feature", or the skill noticing a new feature branch with no bet (it asks once, never nags).

The skill asks, one question at a time, and proposes a draft answer for each from the conversation so the builder mostly confirms or edits:

1. What are you building, and for whom? (title, short description)
2. What do you expect to happen? (hypothesis)
3. Which one number would show it, and what result counts as a win by when? (primary metric, threshold, window and review date)
4. What must not get worse? (guardrail metric and tolerance)
5. What result means you remove it? (kill rule)
6. How confident are you it will hit, from 5% to 95%? (prediction)

Then it checks the bet against `.bets/policy.yaml` (section 12). If the bet touches a never-test item, it stops and says why, quoting the policy line. Otherwise it writes the bet file with the CLI (`aikyu-bets open ...`), links the current git branch, and shows a three-line summary.

Example exchange (tone reference):

```text
You:   I'm going to build reaction recording for Love From All.
Bets:  Want to open a bet for it first? It's six quick questions.
You:   Sure.
Bets:  What do you expect to happen? My guess from what you've said:
       "Recipients who can record a private reaction will send more thank-yous."
You:   Yes, and more senders will invite others.
Bets:  Which one number decides it? I'd suggest: share of recipients who send
       a thank-you within 7 days, currently unknown. What would count as a win?
...
Bets:  Opened bet lfa-reactions (review Jan 15). Branch feat/reactions is linked.
       Prediction 60%. Guardrail: reactions shared publicly stays under 20%.
```

### 6.2 Build (automatic)

No action needed. Effort is attributed from Claude Code session logs by branch and repo (section 8). `aikyu-bets status` shows the running totals for the current branch's bet.

### 6.3 Go live

`aikyu-bets live <id> [--flag <key>] [--date YYYY-MM-DD]` marks the bet live (default date: today). If a feature flag or experiment key is given, the outcome adapter uses it for comparison. The skill offers this when it sees a merge to the main branch or the user says it shipped.

### 6.4 Review (on or after the review date)

`aikyu-bets review <id>` (or the skill: "review my bets", or a reminder at session start when a review is due):

1. Pulls evidence for the primary and guardrail metrics through the configured adapter.
2. Computes the outcome deterministically (section 10.1).
3. Rolls up effort.
4. Generates a memo (section 10.2) with a recommendation and reasons.
5. Writes `.bets/reviews/<id>-<date>.md` and sets status `in_review`.

### 6.5 Decide

The skill asks the owner for a decision and one sentence of reasoning, plus "roughly how many hours did you personally spend on this, including review and testing?" (human hours). `aikyu-bets decide <id> keep|iterate|kill|extend --why "..." [--human-hours N] [--by NAME]`.

- `kill` produces a removal checklist in the review file (turn off flag, remove code paths, remove docs and UI entry points, remove tracking). It does not touch code.
- `iterate` can open a follow-up bet linked to the original (`--next`).
- `extend` sets a new review date (once; a second extend requires `--force` and a reason, to stop endless extensions).

### 6.6 Report

`aikyu-bets report [--since DATE] [--owner NAME] [--format md|json]` produces the track record (section 11).

## 7. Architecture

```
aikyu/
  bets/                         # new package: aikyu-bets (TypeScript, ESM, Node 20+)
    package.json                # name "aikyu-bets", bin "aikyu-bets", Apache-2.0
    src/
      cli.ts                    # command parsing (keep dependencies minimal)
      model/                    # types, zod schemas, lifecycle rules
      store/                    # read/write .bets/ files, append-only event log
      effort/
        claude-code.ts          # transcript reader (section 8)
        pricing.ts              # price table lookup (no hardcoded prices)
      outcomes/
        adapter.ts              # OutcomeAdapter interface
        manual.ts
        posthog.ts
      review/
        evaluate.ts             # deterministic outcome
        memo.ts                 # LLM memo (bring-your-own-model, reuse aikyu-sdk's model plumbing if suitable)
      report/
        calibration.ts          # formulas in section 11
        render.ts               # markdown + json
      policy/
        check.ts
    schema/                     # JSON Schemas: bet, evidence, decision, policy, config
    test/                       # vitest or node:test, fixtures included
    README.md
  skills/
    claude-bets/SKILL.md        # the Claude Code skill (section 13)
  examples/
    bets-demo/                  # a tiny demo repo state with 3 resolved bets
  proposals/
    aikyu-bets-SPEC.md           # this file
```

Match the conventions of `sdk/typescript` and `mcp/`: ESM, `tsc` build, strict types, Apache-2.0 headers if the repo uses them, no heavy frameworks. Reuse `aikyu-sdk` for model calls if its bring-your-own-model layer fits; otherwise add a thin provider layer that accepts an Anthropic or OpenAI key from the environment, like the rest of AIKyu.

MCP tools (`bets_open`, `bets_review`, and so on, added to `aikyu-mcp`) are **v1.1**, after the CLI and skill work end to end.

## 8. Effort capture

### 8.1 Source: Claude Code session transcripts

Claude Code writes one JSONL file per session under `~/.claude/projects/<project-slug>/<sessionId>.jsonl`. Fields observed on 2026-12-03 in a real transcript (verify again before relying on them; the format is not a public contract):

- Top level: `type` (`assistant`, `user`, ...), `timestamp` (ISO 8601), `sessionId`, `cwd`, `gitBranch`, `isSidechain` (subagent turns), `uuid`, `parentUuid`.
- `message.model` (for example `claude-opus-5-5`).
- `message.usage`: `input_tokens`, `output_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`, plus others (`server_tool_use`, `service_tier`, `speed`, ...).

Requirements:

- **Discovery:** scan `~/.claude/projects/*/*.jsonl` (configurable path). Read line by line, skip malformed lines, never load whole files into memory.
- **Attribution to a bet:** an assistant entry counts toward a bet when all of these hold:
  1. `cwd` is inside the bet's repo root (resolved real paths), and
  2. `gitBranch` is one of the bet's linked branches, and
  3. `timestamp` is between the bet's `opened_at` and its `decided_at` (or now).
  Subagent entries (`isSidechain: true`) are included. Entries on the default branch, or on `HEAD` (detached), are never auto-attributed; the user can attach a session manually (`aikyu-bets link <id> --session <sessionId>`).
- **De-duplication:** the same API response can appear more than once (for example, streamed or compacted). De-duplicate on `message.id` or `requestId` when present, else on `uuid`.
- **Cost:** `cost = Σ tokens × price` per model and token type, using `.bets/config.yaml → pricing` or `~/.aikyu/bets-pricing.yaml`. **Do not hardcode prices.** Ship `pricing.example.yaml` with a `as_of` date and a comment telling users to check current published pricing. If a model has no price entry, report tokens and mark cost as `unknown` for that model rather than guessing.
- **Agent active time:** sort the bet's entries by timestamp, sum the gaps between consecutive entries in the same session when the gap is 5 minutes or less (configurable `idle_gap_minutes`). Report as minutes. Also report session count and first and last activity.
- **Human hours:** self-reported at decision time (optional, but the skill always asks). Never inferred.
- **Caching:** store per-session aggregates in `~/.aikyu/bets-cache/` keyed by file path, size and modified time, so repeated `status` calls are fast.

### 8.2 Other agents (v2, design for it now)

Define an `EffortSource` interface (`name`, `discover()`, `entriesFor(bet)`) so Codex, Cursor and others can be added. Optionally support importing per-PR cost from CodeBurn (MIT, reads many agents' session files and reports cost by task, project and PR). Check its current output format before building an importer.

### 8.3 Caveats to print with every effort figure

"Agent cost covers Claude Code sessions on linked branches only. It excludes your own time (unless entered), code review, maintenance after launch, and other tools."

## 9. Outcome capture

### 9.1 Adapter interface

```ts
interface MetricSpec {
  name: string;                 // human label
  kind: "rate" | "count" | "mean" | "custom";
  query?: string;               // adapter-specific, e.g. HogQL for PostHog
  event?: string;               // simple event-based metric
  denominator_event?: string;   // for rates
  direction: "increase" | "decrease";
}

interface Evidence {
  metric: string;
  value: number | null;
  baseline?: number | null;     // control group or pre-period value
  n: number | null;             // sample size behind the value
  method: "experiment" | "flag_comparison" | "before_after" | "manual";
  window: { from: string; to: string };
  caveats: string[];
  source: string;               // adapter name + query used (no secrets)
  fetched_at: string;
}

interface OutcomeAdapter {
  name: string;
  check(config): Promise<{ ok: boolean; problems: string[] }>;
  read(bet: Bet, metric: MetricSpec): Promise<Evidence>;
}
```

### 9.2 Manual adapter (v1, required)

Prompts for value, baseline, sample size and method, or accepts flags. This makes the tool useful before any analytics is installed, and for qualitative bets.

### 9.3 PostHog adapter (v1)

- Auth from environment only: `POSTHOG_HOST` (default `https://us.posthog.com`), `POSTHOG_PROJECT_ID`, `POSTHOG_PERSONAL_API_KEY` (needs query read permission). Never write these to `.bets/`.
- Run HogQL through PostHog's query API (POST to the project's query endpoint with a `HogQLQuery` body, bearer auth). Confirm the current endpoint, body shape and rate limits against https://posthog.com/docs/api/queries before implementing. Respect rate limits with backoff.
- Method selection, in order:
  1. If the bet has an experiment key and PostHog reports experiment results, use them (`method: experiment`).
  2. Else if the bet has a feature flag key, compare users with the flag on against users with it off over the window (`method: flag_comparison`), and add the caveat that flag assignment may not be random.
  3. Else compare the window after `live_at` with an equal window before it (`method: before_after`), with caveats about seasonality and other changes shipped in the same period.
- Return `n` for every reading. If `n` is below `policy.min_sample` (default 100), outcome becomes `inconclusive`.
- **Skill-mediated alternative:** if no API key is configured but the user has the PostHog MCP installed in Claude Code, the skill may run the queries through the MCP and record results with `aikyu-bets record <id> --metric ... --value ... --n ... --method ... --source posthog-mcp`. The CLI path stays the deterministic, CI-friendly one.

### 9.4 Feedback (v1, light)

`aikyu-bets note <id> "text"` stores qualitative feedback (a user quote, a support ticket summary, a comment) as evidence with `method: manual` and no value. The memo may quote notes but outcome logic ignores them.

### 9.5 Revenue (v2)

A Stripe adapter is out of v1. Revenue per feature is only meaningful with a flag or experiment split; without one, the tool must say so rather than attribute revenue by timing.

## 10. Review

### 10.1 Deterministic evaluation

For the primary metric with threshold `T` and direction `d`, and the guardrail metric with its `limit` and/or `tolerance`:

- `inconclusive` if any required evidence is missing, or `n < min_sample`, or the window has not elapsed.
- `guardrail_breach` if the guardrail crossed its absolute `limit` in the wrong direction, or moved the wrong way by more than `tolerance` relative to its baseline (when both are set, either one triggers a breach; when `tolerance` is set but no baseline exists, the outcome is `inconclusive`).
- `hit` if the primary metric meets `T` in direction `d` and no breach.
- `miss` otherwise.

Store the computed outcome and every input that produced it in the review file's front matter, so anyone can recompute it.

### 10.2 The memo (generated)

Inputs: the bet, the evidence, the outcome, the effort roll-up, notes, and the kill rule. Output: under 250 words, in this order:

1. **Result in one sentence**, with the numbers (value, threshold, baseline, n, method).
2. **Recommendation:** keep, iterate, kill or extend, with the reasons as two to four bullets, each citing a number or a note.
3. **What it cost:** agent cost, tokens, active minutes, human hours if known.
4. **Caveats** from the evidence.
5. **What would change the recommendation** (one line).

Rules: never invent numbers; if a number isn't in the inputs, say it's unknown. Recommend `kill` when the kill rule is met, unless a guardrail or caveat makes the reading unreliable (then `extend` or `iterate`, saying why). The memo is a recommendation; the decision field stays empty until a person fills it.

## 11. Track record and calibration

`aikyu-bets report` computes, over resolved bets (outcome is `hit`, `miss` or `guardrail_breach`; `inconclusive` is reported separately):

| Metric | Formula |
|---|---|
| Hit rate | hits ÷ resolved |
| Brier score | mean of (p − o)², where p = prediction, o = 1 for hit, 0 otherwise. Lower is better; 0.25 is what always guessing 50% scores. |
| Calibration table | bucket predictions (0.05 to 0.35, 0.35 to 0.65, 0.65 to 0.95); show the mean prediction and the actual hit rate per bucket |
| Overconfidence | mean prediction − hit rate (positive means overconfident) |
| Cost per kept bet | total agent cost of all bets ÷ number of bets decided `keep` |
| Spend on killed bets | sum of agent cost for bets decided `kill` |
| Time to decision | median days from review date to decision |
| Review discipline | share of bets reviewed within 7 days of their review date; count of overdue |
| Decision agreement | share of decisions that matched the memo's recommendation (high is not automatically good; show it, don't score it) |

Show the number of resolved bets next to every figure, and print "fewer than 10 resolved bets, treat these as early signals" when that's the case.

**Relationship to AI-Q:** informative only in v1. The report may note that calibration relates to AIKyu's Verification and Confidence calibration dimensions (see `spec/judgment-dimensions.md`), but it must not change the AI-Q composite or emit an AI-Q score. Any formal mapping is a spec change for a later version (open question 20.4).

## 12. Policy and guardrails

`.bets/policy.yaml` example:

```yaml
version: 1
min_sample: 100
require_guardrail: true
max_extends_without_force: 1
never_test:
  - id: consent
    rule: "Never test features that use a person's voice, likeness or private data without their explicit consent."
  - id: regulated-claims
    rule: "Never test product, medical or financial claims that have not been approved by the responsible reviewer."
sensitive_areas:
  - "payments"
  - "minors"
```

- On `open`, the skill compares the bet's title, description and hypothesis with each `never_test` rule and asks the builder to confirm it doesn't apply. It does not try to be clever: when in doubt it asks, and it records the confirmation in the bet's events.
- If the builder says a rule applies, the bet cannot open.
- `sensitive_areas` add a reminder line to the bet and its review.
- `init` creates a policy file with the two examples above, commented, for the user to edit.

## 13. The skill (`skills/claude-bets/SKILL.md`)

Front matter in the same style as `skills/claude/SKILL.md`, with a description that triggers on: "start a bet", "open a bet", "I'm about to build", "track this feature", "review my bets", "did this feature work", "keep or kill", "what did this feature cost", "my product track record", "how calibrated am I".

Behaviour requirements:

- **Voice:** brief, warm and plain, in the same family as Sol in the main AIKyu skill, but faster. This is a 60-second ritual, not an interview.
- **Never decide.** Ask for the decision; record it in the person's words.
- **Draft, then confirm.** Propose answers from context so the builder edits rather than writes.
- **Refuse to open a bet without** primary metric, threshold, guardrail, review date, kill rule and prediction. Offer sensible defaults (for example a 21-day window) but make the builder confirm them.
- **At session start**, if the current branch has an open bet, say nothing unless a review is due or overdue; then mention it once.
- **Use the CLI** for every read and write so numbers stay deterministic. If the CLI isn't installed, explain how to install it and stop.
- **Never paste API keys** into files or the conversation.

## 14. CLI reference (v1)

| Command | Does |
|---|---|
| `aikyu-bets init` | Creates `.bets/` with `config.yaml`, `policy.yaml` and `pricing.example.yaml`. All of `.bets/` is meant to be committed; secrets never go there |
| `aikyu-bets open --title ... --hypothesis ... --metric ... --threshold ... --guardrail ... [--tolerance r \| --limit x] --review YYYY-MM-DD --kill ... --p 0.6 [--branch name] [--owner name]` | Creates a bet (status `open`), links the current branch by default |
| `aikyu-bets list [--status s] [--overdue]` | Table of bets |
| `aikyu-bets show <id>` | Bet details, effort so far, evidence |
| `aikyu-bets link <id> --branch b \| --session id` | Adds a branch or a specific session |
| `aikyu-bets status` | Bet for the current branch, effort so far |
| `aikyu-bets live <id> [--flag key] [--experiment key] [--date d]` | Marks live |
| `aikyu-bets record <id> --metric m --value v [--baseline b] --n n --method m [--source s]` | Adds evidence manually or from the skill |
| `aikyu-bets note <id> "text"` | Adds qualitative feedback |
| `aikyu-bets review <id> [--no-memo]` | Pulls evidence, evaluates, writes the memo |
| `aikyu-bets decide <id> keep\|iterate\|kill\|extend --why "..." [--human-hours n] [--by name] [--next] [--review d]` | Records the decision |
| `aikyu-bets report [--since d] [--owner o] [--format md\|json]` | Track record |
| `aikyu-bets doctor` | Checks transcripts are readable, pricing covers the models seen, adapters authenticate |

Exit codes: 0 success, 1 user error (message says how to fix), 2 adapter or I/O failure.

## 15. Data model and files

```
.bets/
  config.yaml          # adapter choice, repo root, pricing path, idle_gap_minutes, default owner
  policy.yaml
  pricing.example.yaml
  bets/
    lfa-reactions.yaml
  reviews/
    lfa-reactions-2027-01-15.md
  events.jsonl         # append-only: every create, link, live, record, review, decide, with timestamp and actor
```

Bet file example:

```yaml
id: lfa-reactions
title: Private reaction recording
owner: derek
created_at: 2026-12-05T17:02:00Z
status: live
hypothesis: >
  Recipients who can record a private reaction will send more thank-yous,
  and senders who see a reaction will invite more people next time.
primary_metric:
  name: thank_you_rate_7d
  kind: rate
  event: thank_you_sent
  denominator_event: song_opened
  direction: increase
  threshold: 0.25
guardrail:
  name: public_share_rate
  kind: rate
  event: reaction_shared_public
  denominator_event: reaction_recorded
  direction: decrease        # good direction; a breach is moving up past the limit
  limit: 0.20                # absolute: public share rate must stay at or below 20%
window_days: 21
review_date: 2027-01-15
kill_rule: "Remove if thank_you_rate_7d is below 0.15 after 21 days with n >= 100."
prediction: 0.6
links:
  branches: [feat/reactions]
  sessions: []
  flag: reactions-v1
  experiment: null
live_at: 2026-12-20
policy_confirmations:
  - { rule: consent, applies: false, confirmed_by: derek, at: 2026-12-05T17:03:00Z }
decision: null
```

Provide JSON Schemas for bet, evidence, decision, policy and config under `bets/schema/`, and validate every file on read with clear error messages.

## 16. Privacy and security

- No telemetry and no remote storage. The only outbound calls go to configured analytics providers and the user's chosen LLM provider for memos (memos can be turned off with `--no-memo` or `config.memo: false`).
- Secrets only from environment variables. `doctor` warns if anything that looks like a key appears in `.bets/`.
- Store aggregates only, never user-level rows from analytics.
- The transcript reader is read-only and never copies transcript content into `.bets/`; it stores token counts, timestamps, session ids and model names only.
- Document clearly in the README what is read, what is stored, and where.

## 17. Non-goals (v1)

- Not an analytics or experimentation platform. Use PostHog, GrowthBook, Amplitude or similar for that.
- No automatic decisions, flag changes, deployments or code removal.
- No team dashboards, cross-repo benchmarks or hosted service.
- No revenue attribution without a flag or experiment split.
- No changes to the AI-Q spec or composite score.
- No support for agents other than Claude Code (design the interface only).

## 18. Milestones and acceptance criteria

| # | Milestone | Done when |
|---|---|---|
| M0 | Package skeleton, schemas, `init`, `open`, `list`, `show` | A bet can be created and validated; schema tests pass |
| M1 | Effort capture | `status` shows tokens, cost (with a test pricing file) and active minutes for a branch, matching a hand-computed fixture to the cent; de-duplication tested |
| M2 | Manual evidence, `review`, `decide` | Deterministic outcomes match a table-driven test covering hit, miss, breach and every inconclusive path; memo cites only provided numbers (tested with a stub model) |
| M3 | PostHog adapter | Works against a mocked API in tests; `doctor` checks real credentials; flag comparison and before/after both covered |
| M4 | `report` | Formulas match worked examples in tests (include a Brier score example computed by hand) |
| M5 | Skill, README, example repo | A fresh user can install, open a bet in conversation, record manual evidence, review and decide, following the README alone |
| M6 (v1.1) | MCP tools in `aikyu-mcp` | Same flows available to Claude Desktop |

Each milestone is its own PR on a branch, with tests passing in CI (`.github/workflows`). Do not push to `main` and do not publish to npm; Derek reviews and publishes.

## 19. Testing

- Unit tests for every formula and rule (evaluation, calibration, active time, cost, de-duplication, attribution).
- Fixture transcripts (synthetic JSONL that mirrors the observed fields, no real conversation content) covering: two branches, a detached HEAD, sidechain entries, a duplicated response, and a model missing from pricing.
- PostHog adapter tested against recorded or mocked responses; no network in CI.
- One end-to-end test that runs the CLI through open → live → record → review (stub model) → decide → report in a temp directory.

## 20. Open questions for Derek (build with the defaults)

1. **Name.** Default: "AIKyu Bets" (`aikyu-bets`). Alternatives: "Keep or Kill", "AIKyu for Builders".
2. **Same repo or separate.** Default: a package inside `derekchoyai/aikyu`, so it shares the brand, CI and skills folder. Move it out later if it grows its own audience.
3. **Love From All's analytics.** Default: assume none yet, dogfood with the manual adapter, and add PostHog when it's installed. Tell the agent what Love From All uses if it's something else.
4. **AI-Q link.** Default: informative only (section 11). A later spec change could add a "product" domain where calibration feeds Discernment.
5. **Prediction scale.** Default: a probability from 5% to 95% in 5-point steps. Alternative: five-level confidence words mapped to probabilities.
6. **Default window.** Default: 21 days, minimum sample 100. Low-traffic products may need 28 to 42 days and a lower minimum, with an `inconclusive`-heavy report as the honest result.

## 21. References

- Kohavi and Thomke, "The Surprising Power of Online Experiments", Harvard Business Review, 2017 ([PDF copy](https://web-docs.stern.nyu.edu/executive/The%20Surprising%20Power%20of%20Online%20Experiments.pdf)).
- PostHog, "Validating what you ship" (write success criteria before launch, review after): https://posthog.com/tutorials/validating-what-you-ship
- PostHog query API: https://posthog.com/docs/api/queries
- PostHog MCP for Claude Code: https://posthog.com/docs/model-context-protocol/claude-code
- Claude Code cost and usage docs: https://code.claude.com/docs/en/costs
- CodeBurn (MIT; agent spend by task, project and PR): https://github.com/getagentseal/codeburn (check the current repo location before linking)
- AIKyu spec and roadmap in this repo: `spec/aiq.md`, `spec/judgment-dimensions.md`, `spec/roadmap.md`
