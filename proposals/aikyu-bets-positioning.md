# AIKyu Bets: positioning, prior art and risks

Research done 2026-12-03 to test whether AIKyu Bets is worth building and where it can be
different. Sources are linked; where a claim came from a search summary rather than the page
itself, it says so.

## The premise holds up

- **Most ideas don't work.** About a third of ideas tested at Microsoft improved the metric they
  targeted ([Kohavi et al., 2012](https://ai.stanford.edu/~ronnyk/2012-09ACMRecSysNR.pdf)).
  Figures for Bing (~15%) and Booking (~10%) are widely quoted but secondhand
  ([Amplitude recap](https://amplitude.com/blog/webinar-recap-ronny-kohavi),
  [GrowthBook](https://blog.growthbook.io/designing-ab-testing-experiments-for-long-term-growth)).
- **Unused features pile up.** Pendo's 2019 report found 12% of features generate 80% of usage
  ([Pendo](https://www.pendo.io/resources/the-2019-feature-adoption-report/)). One vendor's
  tagged data, seven years old: directional only.
- **The conversation is live.** Cagan on build-to-learn vs. build-to-earn, Cutler on "knowledge
  turns", Gothelf's "When AI Makes Shipping Cheap, Learning Gets Expensive", Torres and Wille's
  "Delivery Isn't Free". Plenty of essays say decide-what-stays is the new job. Almost no tools do.

## What already exists

Every individual piece is taken:

| Piece | Who does it |
|---|---|
| Hypothesis, metric, guardrail, ship/kill decision | PostHog ([tutorial](https://posthog.com/tutorials/validating-what-you-ship), [experiments](https://posthog.com/docs/experiments/best-practices.md)), GrowthBook ([decision framework](https://docs.growthbook.io/app/experiment-decisions)), Statsig ([acquired by OpenAI, 2025](https://openai.com/index/vijaye-raji-to-become-cto-of-applications-with-acquisition-of-statsig/)), LaunchDarkly ([guarded rollouts](https://launchdarkly.com/docs/home/releases/guarded-rollouts)), Eppo ([acquired by Datadog, 2025](https://www.datadoghq.com/newsroom/press-releases/datadog-acquires-eppo-to-expand-its-ai/)) |
| AI that watches impact after launch | Amplitude AI Agents, Pendo Novus, PostHog's agent tools |
| Agent cost from local logs | [ccusage](https://github.com/ryoppippi/ccusage), [CodeBurn](https://github.com/getagentseal/codeburn) (by model, project and task), Claude Code's own OpenTelemetry metrics |
| Personal forecasting and calibration | Fatebook, a PM's "Hypothesis Lab", a spreadsheet-based "Product Judgment Tool" |

What I could not find anywhere is the **join**: the agent spend on a feature, the builder's
prediction made before building, and the keep/kill outcome, in one record, in the repo.

## So where is the difference?

Not in any component, and not in a moat. A big vendor could add each piece. The difference is
a **point of view, shipped as a format and a ritual**:

1. **Cost per kept feature.** Nobody reports it, because nobody joins agent spend to outcomes.
   It's the number that makes "building is cheap" honest: cheap per feature, not per *kept*
   feature.
2. **Your calibration as a builder.** Experiment platforms judge features. This judges the
   person's calls, the same move AIKyu makes for AI-assisted work.
3. **Rules before results, enforced.** The bet can't open without its kill line and guardrail;
   a decision can't be recorded without a review; the memo can't cite a number that isn't in the
   facts; decisions can't be rewritten.
4. **An open `.bets/` format** in the repo, with JSON Schemas, that analytics tools and agents
   can read and write. If it's useful, the format is the thing worth others adopting.
5. **It sits above the analytics stack**, rather than competing with it. PostHog, GrowthBook or
   Amplitude keep doing measurement.

The most likely "copier" is PostHog, which already teaches the ritual and has the MCP tools.
That's fine: the skill uses their MCP, and a tool that makes their customers use experiments
more is easy for them to like.

## Risks, in order, and what v0.1 does about each

1. **Builders skip the ritual.** It's friction before any payoff, and the first payoff comes
   weeks later. → `aikyu-bets spend` gives a number on day one from data already on disk, and
   shows how much spend went to branches nobody wrote a bet for. Opening a bet is six drafted
   questions, mostly confirmations.
2. **Most bets end "inconclusive"** on low-traffic products, which makes Brier scores noise.
   → Inconclusive is a first-class outcome, excluded from calibration and counted separately;
   one extension, then the recommendation says the metric may never be readable at this
   traffic. The prediction and decision are still recorded, and that's where judgment improves.
3. **Calibration is slow.** At 4–12 bets a quarter, a meaningful track record takes most of a
   year. → The cost ledger and the review discipline stand on their own until then. The report
   says "early signal" under 10 resolved bets.
4. **Effort data is fragile.** Transcripts are deleted after 30 days and the format isn't a
   public contract. → Snapshots in the bet file; `doctor` checks the reader; the format was
   verified against real transcripts on 2026-12-03.

## What would make it spread

The tools in this space that took off (ccusage, CodeBurn) share three traits: one command,
data already on disk, and a personal number worth a screenshot. `spend` is that. The report's
"when you said 75%, it hit 33% of the time" is the second screenshot. The essay is the third:
a clear statement of who decides what in an AI-built product, with the tool as proof.

## The cheapest thing to prove first

Whether "cost per kept feature" changes anyone's behaviour. Dogfood on one real product for
two review cycles before adding the PostHog adapter, MCP tools or other agents.
