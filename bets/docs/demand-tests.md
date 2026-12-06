# Demand tests: design notes

## The problem

A young product has too little traffic to judge a feature by how its users use it. A bet on
"reply rate goes up" needs a few hundred people to see the feature, and early on they aren't
there, so the honest outcome is *inconclusive*, again and again. Meanwhile building has become
cheap: an agent can make a thin version in a day. The scarce thing is attention, and the early
question is often not "do current users adopt this?" but **"does this bring new people in?"**

A demand test answers that before building: buy a small amount of traffic for the feature's
message and see whether it converts better than what you already say.

This is an old method (fake-door and smoke tests, landing-page tests with paid ads). What's new
here is treating it as a *bet*: set up before the evidence, costed, and scored, with a track
record that eventually says whether demand tests are worth running for you at all.

## How it works

```text
Idea → demand bet: why + evidence, prediction, bar, budget (fixed now)
  Ads: control (current pitch) vs feature (2-3 versions, one arm), equal spend, same audience
  Read when the budget is spent: lift = feature signups per $ ÷ control signups per $
  Hit → "build it": a build bet --follows the demand bet, measured on real use or revenue
Report: did demand hits become build hits?   All-in cost = agent + ads per kept feature
```

### Why signups per dollar against a control

- **Per dollar, not per visitor.** The question is whether the feature brings people in more
  cheaply, and that includes whether anyone clicks the ad. Per-visitor rates hide a dead ad.
- **Against a control, not a target.** Ad costs swing with season, audience and the platform's
  learning. A control ad running alongside at the same budget absorbs all of that; the ratio
  doesn't care.

### The statistics

Spend is the exposure, so signups in each arm are Poisson. Given k signups in total, the
feature's share is Binomial(k, π) with π = λ·s_F ÷ (λ·s_F + s_C), where λ is the lift. That
gives:

- an exact one-sided p-value for "no better than the control": P(X ≥ k_F) under λ = 1;
- a 95% interval for λ, from a Wilson interval for π mapped back with λ = π/(1−π) · s_C/s_F.

**A hit needs the lift to reach the bar and the interval to start above 1×.** The bar alone
would let a 4-to-1 fluke through. The interval alone would let a 1.1× "win" through that isn't
worth building.

**The planner uses that exact rule.** `budget` sums over the Poisson signup counts for both arms
(truncated at mean + 10 sd) to get the chance of a hit for a given real lift and spend, then
bisects for the spend that reaches 80%. It agrees with a 200,000-run simulation to within the
simulation's noise. An earlier draft used the textbook normal approximation for a different
test, and planning with it would have overstated what a budget can catch. It also hid the most
useful fact the exact version shows: **if the real lift equals your bar, you get a hit about half
the time, whatever you spend.** So the bar is the smallest lift worth building, and the budget is
sized for the lift you hope for.

Rough scale, at $10 a signup with a 1.5× bar: catching a real 3× lift takes about $146 in total;
a 2× lift about $460. Small budgets only see big differences. Early on, that's the right
question: is this hook *much* stronger than the current one?

### The rules that keep it honest

| Rule | Why |
|---|---|
| Budget fixed at open; read when 90% is spent | Stopping when it looks good is the classic way to manufacture a win |
| Spend over budget + 10% is a guardrail breach | The budget is the pre-registration; overspending to chase a result breaks it |
| All feature ad versions in one arm | Picking the best of several noisy versions afterwards inflates it (winner's curse) |
| Running totals only, which can't go down | One clear history; no cherry-picked windows |
| Thin real version or honest early-access page; never take payment for something that doesn't exist | User trust, and ad platforms require the landing page to match the ad |
| The tool never creates or edits ads | Same line as the rest of AIKyu Bets: it holds the bet, the cost and the decision, not the autopilot |

### What it measures, and what it doesn't

It measures interest from new people. It does not measure whether they'll use the feature,
stay, or pay. That's the build bet's job. The report's **demand → build** table is the payoff
over time: if demand hits don't become build hits for you, the ads are measuring the ad, and
demand tests aren't worth your money.

Two confounds remain:

- **The creative.** A great ad for a weak feature wins. Judging versions together helps; the
  demand → build table is the real check.
- **Delivery.** Ad platforms steer each ad to whoever is likely to click, so two ad sets can
  reach different people. Use the platform's built-in A/B split where it has one.

## Not built yet

- **Adapters.** Read-only pulls of spend and clicks from ad platforms, and signups by
  `utm_campaign=bet-<id>` from analytics, instead of typing totals. Read-only by design.
- **Willingness to pay.** A paid early-access option would test money, not just interest. It
  needs refund handling and a clear promise, so it's left to the person and not automated.
- **Sequential reading.** A group-sequential design could stop a clear winner early without
  inflating false alarms. The fixed budget is simpler and good enough to start.
