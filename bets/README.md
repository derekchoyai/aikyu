<div align="center">

# AIKyu Bets

**Building is cheap now. Deciding what stays is the job.**

Treat every feature as a bet. Say what you expect before you build it, see what the coding agent
spent on it, check the result on a set date, and keep an honest record of your calls.

A Claude Code skill and a small local CLI. Apache-2.0. No servers, no telemetry.

</div>

---

## Why this exists

AI made shipping a feature cost an afternoon and a few dollars of tokens. So teams ship more,
and let real usage decide what stays. That's the right instinct, with one catch: almost nobody
writes down what they expected *before* building, records what it cost, or comes back to check.
Products fill up with features nobody can justify, and builders never find out whether their
instincts are any good.

The evidence says those instincts are worse than we think. At Microsoft, only about a third of
tested ideas improved the metric they were designed to improve
([Kohavi et al.](https://ai.stanford.edu/~ronnyk/2012-09ACMRecSysNR.pdf)); in more mature products
the share is lower. If two out of three ideas don't work, the skill that matters is not building
faster. It's being honest, early and cheaply, about which ones worked.

AIKyu Bets encodes one split of responsibilities:

- **People set the rules of the bet**: what counts as working, what must not get worse, what
  must never be tested, and when to pull the plug. Written down *before* the results exist.
- **Code does the arithmetic**: cost, outcome, hit or miss, calibration. Deterministic, with
  the formulas below, so anyone can recompute them.
- **The AI writes the words**: drafts the bet with you in 60 seconds, writes the review memo,
  and is mechanically blocked from citing a number that isn't in the facts.
- **A named person decides**: keep, iterate, kill or extend, with a reason, on the record.

Over time you get the thing no analytics tool gives you: **your own track record**. How often
your bets hit, whether your 75% means 75%, and what each feature you kept really cost.

## Try it in 30 seconds: what has the agent cost you?

This reads the Claude Code transcripts already on your machine. No setup.

```text
$ aikyu-bets spend

Agent spend, last 30 days, this repo (API-equivalent)

branch               cost     tokens       active min  sessions  bet
-------------------  -------  -----------  ----------  --------  -------------------
feat/group-gifts     $64.90   41,203,118   510         11        none
feat/ai-drafts       $31.68   19,880,402   260         6         none
feat/bulk-send       $18.40   11,571,230   142         4         none
main                 $9.12    5,610,977    71          5         (main: not a feature)

Total $124.10 · 78,265,727 tokens · 983 active min · 26 session(s)
$114.98 (93%) went to branches with no bet: nobody wrote down what they were expected to do.
```

*(Illustrative numbers. Yours come from `~/.claude/projects`.)*

## The loop

```text
You:   I'm going to add group gifts, where a team chips in for a gift card.
Bets:  Want to open a bet for it first? A few quick questions.
       What do you expect to happen? My guess from what you've said:
       "Letting a group pool money will raise revenue per card."
You:   Yes.
Bets:  Why do you believe that? And is it something you've seen users do or ask for,
       or something you're assuming?
You:   A few customers asked whether they could add a gift card. Seen it.
Bets:  Which one number decides it? I'd suggest gift_attach_rate, the share of cards
       with a gift attached. What would count as a win?
You:   8%. And if it's under 3% we pull it.
       ...guardrail, review date, your confidence, the policy check...
Bets:  Opened bet group-gifts (review Sep 22). Branch feat/group-gifts is linked.
       Prediction 40%. Win: gift_attach_rate >= 0.08. Kill: below 0.03.
```

Three weeks later, on review day:

```text
Bets:  group-gifts: MISS → recommends iterate.
       gift_attach_rate reached 3.5% against an 8% target (n = 640, flag comparison).
       It missed, but stayed above your 3% kill line... Agent cost $64.90 over 11 sessions.
       Keep, iterate, kill, or more time? And in one sentence, why?
You:   Kill. Barely used, and payments support cost was real.
Bets:  Recorded: group-gifts → kill. Differs from the recommendation (iterate).
       Removal checklist added to the review file.
```

And the track record (this is [`examples/demo`](examples/demo), a made-up product):

```text
$ aikyu-bets report

| Measure                                              | Value   | Based on |
|------------------------------------------------------|---------|----------|
| Hit rate                                             | 17%     | (n=6)    |
| Brier score (lower is better; 0.25 = always 50%)     | 0.3171  | (n=6)    |
| Overconfidence (mean prediction - hit rate)          | +43 pts | (n=6)    |

| You said | Bets | Mean prediction | Actually hit |
|----------|------|-----------------|--------------|
| 65-95%   | 3    | 75%             | 33%          |

| Agent spend, all bets (API-equivalent) | $203.90 |
| Cost per kept bet                      | $203.90 |
| Spend on killed bets                   | $95.10  |
```

One feature in six earned its place, and this builder's confident calls hit a third of the time.
That's normal, and it's exactly what's worth knowing.

The same record as one page you can open, attach or publish: `aikyu-bets report --out
track-record.html`. It's a single self-contained file, with no server, no network calls and no
build step, and it has light and dark modes. Every chart also has a table view.

![The demo track record as an HTML page: headline numbers, each forecast against its outcome, calibration, and spend per bet](docs/report.png)

## You vs the AI

Every bet can carry a second forecast: one from an AI that **never saw yours**. You commit your
number first, so it can't anchor you. Then a separate agent gets a brief with the hypothesis,
metric and threshold, and nothing else. It seals its own probability before launch, and nobody
sees that number until review day. Both forecasts are scored against what actually happened.

```text
## You vs the AI

On 6 resolved bet(s), an AI made its own forecast without seeing yours.

| Measure                       | You    | AI     | Based on   |
|-------------------------------|--------|--------|------------|
| Brier score (lower is better) | 0.3171 | 0.1367 | (n=6)      |
| Closer to what happened       | 1      | 5      | 0 tie(s)   |
```

*(The synthetic demo again.)* So: are you better than the model at calling what your users want?
Maybe you are: you know your users, and it doesn't. Maybe it's better calibrated, because it
isn't in love with your idea. Either answer is worth knowing, and it's only knowable if both
forecasts were written down blind, before the results.

## Why you believed it

A prediction says *how sure* you were. The why says *what you were betting on*, and that's the
part you can actually get better at. So every bet records, in your words:

- **Why you believe it**, one sentence about the people it's for (`--why`).
- **Whether that's something you've seen or something you assume** (`--evidence observed|assumed`).
  Both are fine. The point is knowing which one you're doing.
- Optionally, **the most likely reason it misses**, written before you build (`--premortem`).

The skill drafts metrics, thresholds and dates for you. It never drafts the why: it asks and
waits. An AI can research *what* to build; only you know why it matters to your users, and a
reason you borrowed from the model teaches you nothing when it's scored.

For bigger bets, the skill offers to **sharpen** first, once and never forced. You answer five
questions in your own words (who is it for, what have you actually seen, the riskiest
assumption, the pre-mortem, what you'd stop doing). *Then* the agent researches and pushes back
with at most five sourced challenges ("most card apps found people browse by date, not by
name"). You revise or hold. Your thinking comes first for the same reason your forecast does:
so the AI can't anchor it.

At decision you're asked one more thing: **did your reason hold?** Yes, partly or no. Over time
the report shows which kind of reasoning works for you:

```text
## What your reasons tell you

| Your reason was                                | Bets | Hit rate | Brier  |
|------------------------------------------------|------|----------|--------|
| Observed (you'd seen users do or ask for it)   | 4    | 25%      | 0.245  |
| Assumed                                        | 2    | 0%       | 0.4613 |

| Before building                                | Bets | Hit rate | Brier  |
|------------------------------------------------|------|----------|--------|
| Sharpened (your answers, then AI pushback)     | 2    | 50%      | 0.125  |
| Not sharpened                                  | 4    | 0%       | 0.4131 |

|        | Reason held | Partly | Reason wrong |
|--------|-------------|--------|--------------|
| Hit    | 1           | 0      | 0            |
| Missed | 0           | 2      | 3            |
```

*(The synthetic demo. Six bets is noise, and the report says so.)* The matrix is the
interesting part. A hit with the wrong reason was luck, and a miss with the right reason can
still have been a good call. The sharpening split is there so the ritual has to earn its keep:
if sharpened bets don't do better for you, stop sharpening.

## A feature record for everything that ships

When a bet goes live, the skill writes a one-page **feature record** to
`.bets/features/<id>.md`: what it's for, what was built, how it's measured, what it cost and how
it turned out. It's refreshed at decision. That's the doc the next person (or agent) needs
before changing or removing the feature, and nobody has to remember to write it.

It's written by the AI but checked by the CLI, the same way memos are:

- **Intent is quoted, never rewritten.** The hypothesis and your why appear word for word.
  Describing the code is the AI's job; restating what you meant from the code is how intent
  gets lost.
- **Files must exist.** Every path in backticks must be one the feature changed or one that's
  in the repo.
- **Numbers must be facts.** Every number must match the bet, its readings or its cost.
- **Five sections, at most 450 words.**

```bash
aikyu-bets doc group-gifts                       # the facts, as JSON, for the skill to write from
aikyu-bets doc group-gifts --write record.md     # check and save
aikyu-bets doc group-gifts --template            # a plain one, no AI needed
```

The HTML report gathers every record into a feature catalogue, and the discipline table counts
shipped bets that still lack one. For an existing repo, retro bets plus records are how the
documentation gets caught up.

**Records get read, not just written.** A doc nobody reads is a nicer graveyard, so two things
read them:

- **Your agent, before it changes a feature.** When Claude Code is about to edit a file that a
  record lists, the plugin's hook adds a short note to its context, once per session: what the
  feature is for and why, what it's judged on, what must not get worse, and what was decided. If
  the change would alter any of that, the skill tells you before going ahead. Agents are good at
  *what* to change; this is how they learn *why* the feature exists. The hook never blocks an
  edit and is silent for files no record lists.

  ```text
  aikyu-bets feature record:

  src/confetti.ts is part of the feature "Confetti when a card is opened" (bet confetti, decided: kill).
  What it's for: A celebration animation will make recipients reply more often.
  Why, in sam's words: Celebration makes people feel good, and people who feel good reply.
  It's judged on reply_rate_7d (win at 0.2). Remove if reply_rate_7d is below 0.12 after 21 days with n >= 100.
  Must not get worse: load_time_p75_s.
  Decision: kill, "No lift, and it was a guess dressed as a feature."
  It was killed, so removing it is expected. Don't build on it without asking the user.
  ```

- **You, before the next bet.** `aikyu-bets similar "<idea>"` finds earlier bets that share
  rare words with a new idea (weighted so the words every bet uses count for little), and `open`
  names any killed or iterated look-alike. The skill asks: "You killed confetti in September.
  What's different this time?" It's a word match, not a judgment, so whether it's the same idea
  is up to you.

  ```text
  $ aikyu-bets similar "Play a celebration animation when someone opens their card"

  bet                                       state  shared words                  what was decided
  ----------------------------------------  -----  ----------------------------  -----------------------------------------------------------------
  confetti: Confetti when a card is opened  kill   celebration, animation, card  "No lift, and it was a guess dressed as a feature."
  gift-wrap: Animated gift wrap             kill   animation, open, card         "Cards open slower and nobody replies more. It was fun to build."
  ```

## Test demand before you build

Early on, a shipped feature gets too few users to read: most in-product bets come out
inconclusive. So test the feature on *new* people first. Run ads for it next to your current
best ad (the control), at the same budget, and compare **signups per dollar**. Building is cheap
now; attention is what's scarce.

```bash
aikyu-bets budget --cpa 10 --budget 300      # what can $300 catch, at $10 a signup today?
```

```text
if the real lift is  budget for a 80% chance of a hit  spend per arm  signups you'd expect (control / feature)
2×                   $458.97                           $229.49        23 / 46
3×                   $145.94                           $72.97         7 / 22
4×                   $82.34                            $41.17         4 / 16

With $300 in total, a real lift of about 2.29× or more shows up as a hit 80% of the time.
```

Small budgets only see big differences. That's fine early on: you're looking for a hook that's
*much* stronger than your current pitch, not 20% better. The planner says so before you spend
anything.

```bash
aikyu-bets open --stage demand --title "Group gifts" --hypothesis "…" --why "…" --evidence observed \
  --control "Send a thank-you card in a minute" --budget 300 --threshold 1.5 --cpa 10 --p 0.3 --review …
aikyu-bets live group-gifts
aikyu-bets demand group-gifts --feature-signups 22 --feature-spend 150 --control-signups 8 --control-spend 150
#   Lift: 2.75× the control's signups per dollar (95% interval 1.25× to 6.051×).
```

The rule is set before any ad runs:

- **A hit needs both** a lift at or above your bar *and* a 95% interval that starts above 1×. A
  lucky 4-signups-to-1 doesn't count.
- **The test ends when the budget is spent**, not when it looks good. Overspending by more than
  10% is a guardrail breach.
- **All the feature's ad versions are judged together.** Picking the best of several noisy ads
  after the fact inflates it.

If it hits, build it as its own bet with `--follows <demand id>` and a metric on real use or
revenue. Ad interest isn't use, so the report keeps asking the question that matters: **did the
demand test predict the built feature?** If your demand hits don't become build hits, the ads are
measuring the ad, and you should stop.

Keep it honest: advertise a thin real version, or an early-access page that says it's coming.
Never claim it exists, and never take payment for something that doesn't. Ad platforms require
the landing page to match the ad. The skill drafts the ad versions; the why and the bar are
yours. More in [docs/demand-tests.md](docs/demand-tests.md).

## Already shipped? Start from your history

Most repos weren't started with bets. `aikyu-bets history` reads what already landed on your
default branch and joins it with the Claude Code transcripts still on your machine:

```text
$ aikyu-bets history

unit                   shipped     title                                     lines  AI   agent cost
---------------------  ----------  ----------------------------------------  -----  ---  ----------
branch:feat/gift-wrap  2026-07-20  Animated gift wrap when a card is opened  640    yes  $24.00
commit:9f3c2e1         2026-05-02  Add CSV export (#31)                      212    yes  ~$5.30
commit:1a2b3c4         2026-04-11  Initial app                               5494        unknown
```

*(Illustrative.)* Each row is labelled by how its cost is known:

- **Measured.** A merged branch counts the sessions on that branch. A squash merge or work done
  straight on `main` counts the calls made on the default branch in the 72 hours before that
  commit, since the previous one. A branch that was fast-forwarded onto `main` (common for
  cloud sessions) is split at its own commits: each commit counts the branch's calls since the
  commit before it, and calls after its last commit stay on a "not merged" branch row.
- **Estimated (`~`).** This covers older work whose transcripts are gone: lines changed × *your
  own* cost per changed line in this repo. The rate is the median over at least five measured
  units, and the range covers the middle half. Only commits with an AI co-author trailer get an
  estimate. Estimates are never added to measured cost.
- **Unknown.** Shown as "unknown", never guessed.

Pick the features you'd still question and open a **retro bet**:
`aikyu-bets open --retro --from branch:feat/gift-wrap --title … --metric … --threshold … --kill-at …`.
It counts as live from the day the feature shipped, can be reviewed today, and ends in keep,
iterate or kill like any other bet. It has **no prediction** and never counts toward calibration,
because you can't forecast something you can already see. Its cost still counts.

In Claude Code, say *"backfill bets for this repo"*. The skill groups commits into features with
you (pairing a squash commit with the branch it came from, for example) and drafts the bar each
feature has to clear to stay.

The honest limit is that Claude Code deletes transcripts after 30 days by default. Set
`"cleanupPeriodDays": 365` in `~/.claude/settings.json` today. `aikyu-bets doctor` checks it.

**Other places agent cost can come from** (checked 2026-12-05):

| Source | What it gives | Ties to a feature? |
|---|---|---|
| Claude Code transcripts (what this reads) | Every call's tokens, model, session, `gitBranch`, `cwd` | Yes: by branch, repo and time |
| [Claude Code OpenTelemetry](https://code.claude.com/docs/en/monitoring-usage) (`CLAUDE_CODE_ENABLE_TELEMETRY=1`) | `claude_code.cost.usage` and `claude_code.token.usage` metrics, per-request `api_request` events with `session.id`, and the repo with `OTEL_METRICS_INCLUDE_REPOSITORY=true` | Partly. Metrics carry no branch, so join on session id. The best route for a team going forward. |
| [Claude Code Analytics API](https://platform.claude.com/docs/en/manage-claude/claude-code-analytics-api) (admin key) | Per user per day: sessions, lines, commits, PRs, estimated cost by model | No repo or branch. Covers API-key usage, not subscription sign-ins |
| Codex CLI (`~/.codex/sessions/**/rollout-*.jsonl`) | Token counts, plus the session's git branch and repo | Yes, but no prices. Not read yet; it would plug in as another `EffortSource` |
| Commit trailers ([`Co-Authored-By: Claude …`](https://code.claude.com/docs/en/settings-reference#attribution)) | Which commits an agent helped write | No cost. Used to decide what to estimate |

## What is it worth spending?

A bet predicts the outcome. It can also say, before building, what the feature is worth in agent
spend: `--agent-budget 40`. Nobody can pick that number from nothing, and tokens are no help: in
Claude Code a single turn re-reads the whole conversation, mostly from cache, so token counts
say little about cost. So `anchor` shows what your own past work cost, in dollars:

```text
$ aikyu-bets anchor "a search box for orders"
What past work cost in agent spend (API-equivalent):
  Decided bets: 6, median $18.20, middle half $9.10 to $31.00, range $4.00 to $62.00
  Shipped work, last 180 days: 23 piece(s), median $3.10, middle half $1.20 to $7.40, range $0.30 to $44.00. Includes small fixes, so it runs low for a whole feature.
  Like this idea: search, $22.40 against a $15.00 budget, keep
  Your rate, last 30 days in this repo: $9.40 per active day (12 days), $3.10 per active hour.
  3 active days of agent work at your rate is about $28.20.
```

Days are often easier to guess than dollars, so `--work-days N` turns active days of agent work
into dollars at your own rate. The rate comes from your last 30 days of sessions, which Claude Code
keeps, so it works from day one, before you have any bets. Only with no sessions to read does it
fall back to a published figure: about $13 per developer per active day, the average Anthropic's
Claude Code docs give across enterprise deployments. That's someone else's average, so it's
labelled as one. There's no built-in "a feature costs $X" table: features vary too much for one
to mean anything.

The number is yours. `show` and `status` track spend against it, across every session and
person. Past 2× the budget, they say to stop and decide whether it's still worth building. The
review memo states what share of the budget it took. Over time the report shows how far off your
budgets run: "2 of 6 stayed within budget; median spend 1.6× budget". People are usually worse at
estimating cost than outcome, and this is how you find out by how much.

Dollars are API-equivalent. On a subscription you don't pay them, but they still measure how much
agent work went in. The budget is for you: Claude isn't told it while it works.

## Many sessions, machines and people

Each Claude Code session that works in the repo keeps its agent cost in its own small file,
`.bets/effort/<session-id>.json`, committed with the work, whether or not it's on a bet. Only that session writes the file, so
git merges any number of them without conflicts: your laptop, your cloud sessions and your
teammates'. Everything that reads a bet adds them up, and counts each session once.

A session counts toward a bet when:

- it opened the bet,
- it was claimed for it: `aikyu-bets claim <id>`. The skill does this when a session starts
  building for a bet, and asks which one if it can't tell. Or:
- it works on the bet's linked branch.

One long session often builds several features. When it moves on, open or claim the next bet:
from that moment the session counts toward the new one, and its earlier work stays with the bet
it was claimed for. A session that never claims anything is counted by branch.

Cloud sessions work on branches named for the session, and their transcripts are deleted with
the container when the session ends. So just before each `git commit`, the plugin refreshes the
session's cost file and stages it, and the cost travels with the work. Nothing needs installing in
the cloud: the plugin carries its own copy of the CLI.

`aikyu-bets sessions` lists every session that worked in the repo and what it cost, on a bet or
not: from this machine's transcripts, from the cost files sessions committed, and from imported
claude.ai records. Each session is counted once, from whichever of those knows the most.
`history` puts the same cost against what shipped.

Cloud sessions from before the plugin recorded them left no transcript and no cost file. claude.ai
still keeps each session's totals, and a Claude Code cloud session can read them. Say *"import my
cloud sessions for this repo"*: the skill finds the sessions that worked in this repo and
`aikyu-bets import-sessions` writes their totals into `.bets/effort/`. A claude.ai record is one
total per session, counted on the branch the session ended on, and it covers every repo the
session touched: `sessions` marks with `*` the ones that also worked in other repos, since their
whole cost is counted here. Sessions deleted from claude.ai are gone.

`show` and `report` split agent spend by person and by environment:

```text
By person: unknown $1.20 (1 session) · Dana $0.60 (1 session) · Sam $0.40 (1 session)
By environment: cloud $1.60 (2 sessions) · local $0.60 (1 session)
```

"Who" is your git `user.name`. Cloud sessions commit as a bot, so set `AIKYU_BETS_WHO` to your
name in the cloud environment's variables (it isn't a secret). Otherwise those sessions show as
"unknown". A cost file holds token counts, times, model names, the branch and that name. It never
holds prompts, code or an email address.

What this doesn't cover:

- Cost reaches everyone when the commit is pushed. A session that's thrown away without a push
  keeps its cost to itself, and so does work after the last commit.
- In a public repo, cost files publish each person's name and spend.
- Only Claude Code sessions are counted.

## Install

> Not on npm yet. Until it is, install from source.

```bash
git clone https://github.com/derekchoyai/aikyu && cd aikyu/bets && npm install && npm run build && npm link
```

Then add the skill to Claude Code as a plugin:

```text
/plugin marketplace add derekchoyai/aikyu
/plugin install aikyu-bets@aikyu
```

The plugin adds the skill and three quiet hooks:

- At session start, it mentions a due review.
- Before an edit, it gives the agent a feature's record.
- Before a `git commit`, it stages this session's cost file. It stages only that file, and only
  when the session counts toward a bet.

They run the plugin's own copy of the CLI, so they work without anything installed. That includes
cloud sessions, once you add the plugin to your claude.ai account. Where `aikyu-bets` isn't
installed, the plugin also puts its copy on the session's `PATH`. The hooks never block anything
and stay silent when there's nothing to say.

In your product repo:

```bash
aikyu-bets init
```

Edit `.bets/policy.yaml` (what must never be tested), check the prices in `.bets/pricing.yaml`,
commit `.bets/`, and say *"open a bet for &lt;the thing you're about to build&gt;"* in Claude Code.

No analytics yet? That's fine: record readings by hand (`aikyu-bets record`). Using PostHog?
Install the [PostHog MCP](https://posthog.com/docs/model-context-protocol/claude-code) and the
skill will run the queries and record the results for you.

## Commands

| Command | Does |
|---|---|
| `aikyu-bets spend [--days 30] [--all]` | Agent spend by branch, from local transcripts. Works before `init`. |
| `aikyu-bets history [--days 180] [--ref main] [--all] [--json]` | What already shipped on the default branch, and what the agent spent on it. Works before `init`. |
| `aikyu-bets sessions [--days N] [--json]` | Every Claude Code session that worked in this repo, bet or not, and what each cost, counted once |
| `aikyu-bets import-sessions --file F [--who name] [--no-titles] [--dry-run]` | Writes cloud sessions' totals, as claude.ai recorded them, into `.bets/effort/`. The skill reads the records for you |
| `aikyu-bets init` | Creates `.bets/` with `config.yaml`, `policy.yaml`, `pricing.yaml` |
| `aikyu-bets open --title … --hypothesis … --why … --evidence observed\|assumed --metric … --threshold … --kill-at … --guardrail … (--limit … \| --tolerance …) --review YYYY-MM-DD --p 0.6 --policy-ok ids` | Opens a bet and links the current branch. Optional: `--agent-budget USD`, `--premortem`, `--riskiest`, `--sharpened`, `--challenge` (up to 5) |
| `aikyu-bets open --retro --from <unit> [--from <unit>] … (no --p)` | Backfills a bet for a shipped feature, with its measured (and estimated) cost frozen in |
| `aikyu-bets brief <id>` | What a blind forecaster may see (never your prediction, why or pre-mortem) |
| `aikyu-bets ai-predict <id> --p 0.4 --model m [--why "…"]` | Seals an AI forecast; only before the bet goes live, only once, never printed back |
| `aikyu-bets status` | The bet on this branch or session, its effort so far, and any cost files not yet committed |
| `aikyu-bets claim <id> [--session id] [--who name]` | Counts this Claude Code session toward a bet from now on, whatever the branch or machine, and writes its cost file. Work before the claim stays with the bet it was claimed for |
| `aikyu-bets capture [--session id] [--stage]` | Refreshes this session's cost file in `.bets/effort/` (the commit hook runs this) |
| `aikyu-bets link <id> --branch b \| --session id` | Links another branch or a specific session |
| `aikyu-bets live <id> [--flag key] [--experiment key] [--date d]` | Marks it live; the window starts |
| `aikyu-bets record <id> --metric m --value v --n n --method m [--baseline b]` | Adds a reading |
| `aikyu-bets note <id> "text"` | Adds qualitative feedback (never changes the outcome) |
| `aikyu-bets review <id> [--memo-file f] [--json]` | Evaluates, recommends, writes `.bets/reviews/<id>-<date>.md` |
| `aikyu-bets decide <id> keep\|iterate\|kill\|extend --why "…" [--reasoning held\|partly\|wrong]` | Records a person's decision; `--reasoning` is required when the bet has a why |
| `aikyu-bets doc <id> [--write file \| --template]` | Prints the facts for a feature record, or checks and saves one to `.bets/features/<id>.md` |
| `aikyu-bets context <file>… [--json]` | Which feature a file belongs to, and what to know before changing it (the hook uses this) |
| `aikyu-bets similar "<idea>" [--json]` | Earlier bets that look like a new idea, and what was decided |
| `aikyu-bets anchor "<idea>" [--work-days N] [--days 180] [--json]` | What decided bets, shipped work and similar bets cost, and your rate per active day, to pick `--agent-budget` from |
| `aikyu-bets budget --cpa USD [--bar 1.5] [--lift 2] [--budget USD]` | What a demand test can catch for a budget, or what catching a lift costs |
| `aikyu-bets open --stage demand --control "…" --budget USD --threshold 1.5 [--cpa USD] …` | Opens a demand test: feature ads vs your current pitch, before building |
| `aikyu-bets demand <id> --feature-signups N --feature-spend USD --control-signups N --control-spend USD` | Records a demand test's running totals and works out the lift |
| `aikyu-bets report [--since d] [--owner o] [--format md\|json\|html] [--out file]` | Track record, as markdown, JSON or one self-contained HTML page |
| `aikyu-bets list`, `show <id>`, `doctor` | Ledger, details, setup checks |

Exit codes: 0 success, 1 user error (the message says how to fix it), 2 I/O failure.

## How the numbers work

Everything below is code, not a model. Tests pin each formula to a hand-worked example.

**Agent cost.** Claude Code writes one JSONL transcript per session under
`~/.claude/projects/`, with subagents in `<session>/subagents/`. A call counts toward a bet when
its `cwd` is inside the repo, its `gitBranch` is one of the bet's branches (never `main`,
`master` or a detached `HEAD`), and it happened between the bet opening and the decision.
Calls in sessions you link by hand always count.

- *Agent budget.* `anchor` shows the median, middle half (25th to 75th percentile) and range of
  the measured cost of decided bets and of work shipped on the default branch, counting only
  work with a cost above zero. A merged branch counts as one shipped piece. A fast-forwarded
  branch (its commits sit on the default branch with no merge commit) counts as one piece per
  commit. Your rate = cost of your calls in the last 30 days (this repo's, else all
  your projects') ÷ active days (UTC days with any call), and ÷ active hours (time between calls,
  gaps up to the idle gap). `--work-days N` multiplies N by the rate per active day. Budget
  used = spend ÷ budget. The report's figure is the median of that ratio
  over decided bets with a budget.
- *De-duplication matters.* Claude Code writes one API response as several lines, one per
  content block, each repeating the full token usage. Summing lines overstates cost by roughly
  2–4×. Calls are counted once, by `message.id`.
- *Cost* = Σ tokens × price, per model and token type: input, output, 5-minute cache writes,
  1-hour cache writes (priced differently) and cache reads. Prices come from your
  `pricing.yaml`, never from code. A model with no price shows as tokens with cost *unknown*,
  never guessed. Fast mode needs its own prices.
- *It's API-equivalent.* On a subscription plan you pay a flat fee. The number is still the
  right one for comparing bets with each other.
- *Active minutes* = sum of gaps of 5 minutes or less between consecutive calls in a session.
- *Snapshots.* Claude Code deletes transcripts after 30 days by default (`cleanupPeriodDays`).
  So each bet keeps per-session aggregates (token counts, times, model names, never content)
  in its own file, and totals survive the cleanup. Teammates' sessions merge through git.

**Outcome**, for the latest reading of each metric:

1. `inconclusive` if the bet isn't live, the window hasn't ended, a reading is missing, `n` is
   below `min_sample` (default 100), or a guardrail tolerance has no baseline.
2. `guardrail_breach` if the guardrail crossed its `limit`, or moved the wrong way by more than
   its `tolerance` relative to baseline.
3. `hit` if the primary metric met its threshold. Otherwise `miss`.

For rates, the review also shows a 95% Wilson interval and warns when the threshold sits inside
it, because a "hit" that close could be noise.

**Recommendation:** hit → keep. Miss → iterate, or kill if the kill line was crossed.
Guardrail breach → iterate, or kill if the kill line was also crossed. Inconclusive → extend
once, then iterate ("at this traffic the metric may never be readable"). The person decides.

**Memo check.** In Claude Code, the skill writes the memo and passes it with `--memo-file`.
The CLI extracts every number in it and refuses the memo if any number doesn't match a fact
(allowing for rounding and 0.18 ↔ 18%). Without the skill, a plain template memo is written.
No API key is needed for any of this.

**Track record**, over resolved bets (hit, miss, breach; inconclusive is counted separately):

| Measure | Formula |
|---|---|
| Hit rate | hits ÷ resolved |
| Brier score | mean of (p − o)², o = 1 for a hit. 0.25 is what always saying 50% scores. Also shown: what always predicting your own hit rate would score. |
| Calibration | predictions bucketed 5–34%, 35–64%, 65–95%: mean prediction vs. actual hit rate |
| Overconfidence | mean prediction − hit rate |
| Cost per kept bet | total measured agent cost of all bets ÷ bets decided keep |
| Spend on killed bets | agent cost of bets decided kill |
| Review discipline | share of reviews done within 7 days of the review date; overdue bets |
| Decision agreement | share of decisions matching the recommendation (shown, not scored) |
| Retro bets | measured cost counts in every cost line; estimated cost is reported separately; excluded from every calibration measure |
| Reasons | hit rate and Brier score split by evidence (observed vs assumed) and by sharpening, over resolved bets with a recorded why |
| Did the reason hold | resolved bets counted by outcome (hit or not) × your answer at decision (held, partly, wrong) |
| Feature records | shipped bets (live, in review or decided) with a record ÷ all shipped bets |
| Demand lift | (feature signups ÷ feature spend) ÷ (control signups ÷ control spend). Given k signups in all, the feature's share is binomial, so the 95% interval is a Wilson interval on that share mapped back to a lift, and the p-value is an exact binomial tail |
| Demand hit | lift ≥ the bar **and** the interval's low end > 1×, once at least 90% of the budget is spent |
| Demand budget | the chance of a hit under exactly that rule, summed over Poisson signup counts for each arm (checked against simulation); bisection for the spend that reaches 80% |
| Demand → build | build bets that follow a demand test, both resolved: demand hit or not × build hit or not |
| All-in cost per kept bet | (agent cost + ad spend) ÷ build bets decided keep. A demand test's "keep" means "build it", so it isn't a kept feature |

| You vs the AI | over resolved bets that have a blind AI forecast: each side's Brier score, and who was closer per bet by \|p − o\| |

**Keeping the AI forecast blind.** The skill never makes the forecast itself, because it heard
your number. It runs `brief` (which leaves out your prediction, your why and your pre-mortem) and hands only that to a separate
subagent, which records its forecast directly. The CLI refuses a forecast after `live` or a
second one, never prints the number back, and keeps it hidden in `show` until a review that's
due. It is hidden, not secret: it's in the bet's YAML, but by then your number is already locked.

Hit rate is easy to game with timid thresholds. Brier score isn't: it rewards saying how sure
you really are. That's the number to watch.

## What it reads, what it stores, where

| | |
|---|---|
| **Reads** | `~/.claude/projects/**/*.jsonl` (read-only, line by line): token counts, timestamps, session ids, branch, working directory, model. Never message content. For `history`, also `git log` of the default branch (subjects, dates, line counts, trailers). |
| **Stores in your repo** (`.bets/`, committed) | Bets, readings (aggregates only, never user-level rows), per-session effort aggregates (in `effort/`, one file per session, with who ran it and where, its cost by branch between commits, and for imported sessions claude.ai's totals and the session's title), reviews, decisions, feature records, and `events.jsonl`, an append-only log of every action and who took it. `.gitattributes` lets git merge that log when several people add to it at once. |
| **Stores on your machine** | `~/.aikyu/bets-cache/`: per-transcript call summaries, so repeated runs are fast, and which feature notes the hook already showed in each session (pruned after a week). Delete it any time. |
| **Network** | None. It makes no network calls at all. |
| **Secrets** | Never in `.bets/`. `aikyu-bets doctor` warns if anything there looks like a key. |

## What this is not

- Not an analytics or experimentation platform. Use PostHog, GrowthBook, Statsig or Amplitude
  for that. AIKyu Bets sits on top: it holds the *bet*, the *cost* and the *decision*, and reads
  results from whatever you already use.
- Not an autopilot. It never flips flags, deploys or removes code.
- Not a stats engine. Most products don't have the traffic for a clean A/B test on every
  feature. AIKyu Bets says "inconclusive" instead of pretending, and it still records your
  prediction and decision, which is the part that sharpens judgment.

## Limits, honestly

- **Calibration is slow.** At one or two bets a month, ten resolved bets takes most of a year.
  The cost ledger pays off from day one; the track record pays off later.
- **Low traffic means many inconclusive bets.** Lower `min_sample` knowingly, use longer
  windows, or make bigger bets that would show up.
- **The transcript format isn't a public contract.** It was checked on 2026-12-03. If Claude
  Code changes it, `aikyu-bets doctor` is the first place it will show.
- **Effort is Claude Code only**, from sessions linked or claimed for the bet. Your own time is
  self-reported at decision. Cloud sessions' cost counts only once it's committed and pushed.
  Work after a session's last commit counts only if you import its claude.ai record.
- **Imported sessions are one total each.** claude.ai's record can't say which branch or repo
  each call was for, so the whole session counts on the branch it ended on.
- **Demand tests measure interest, and the ad too.** A great ad for a weak feature wins. Judging
  all versions together helps; the demand → build table tells you if it's working. Ad platforms
  also steer each ad to whoever clicks, so two ad sets can reach different people: use the
  platform's own A/B split where it has one.
- **History estimates are rough.** Lines changed is a weak proxy: a one-line fix can take an
  hour of agent time. Estimates come as a range, are kept apart from measured cost, and are only
  made from your own repo's rate.

## Roadmap

- v0.2: direct PostHog adapter (HogQL through the query API, flag comparison and before/after,
  rate-limit aware); `bets_*` tools in [AIKyu's MCP server](../mcp) for Claude Desktop.
- When a team uses it: blind forecasts from each teammate, revealed together at review, so the
  loudest voice doesn't set everyone's number.
- Later: effort sources for other agents (Codex first: its logs carry branch and tokens) and
  OpenTelemetry for teams; a GitHub Action that comments the bet and its running cost on a
  feature's pull request.

Team dashboards and cross-repo benchmarks are out of scope. Single-repo memory is open; anything
aggregate belongs elsewhere.

## Relationship to AIKyu

[AIKyu](../) measures whether a person can stand behind AI-assisted work. AIKyu Bets applies the
same idea to what gets built: whether a builder's product calls hold up against reality.
Calibration here is informative only and does not change an AI-Q score.

## Development

```bash
npm install
npm test        # builds, then runs unit + end-to-end tests (node:test, no network)
node examples/demo/build-demo.mjs   # rebuilds the synthetic demo ledger
```

Design notes and the reasoning behind the choices: [docs/design.md](docs/design.md).

Apache-2.0 © Derek Choy
