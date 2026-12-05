---
bet: group-gifts
outcome: miss
recommendation: iterate
prediction: 0.4
ai_prediction:
  p: 0.2
  model: claude-opus-5-5
  rationale: Synthetic demo forecast.
review_date: 2026-09-22
window_days: 21
inputs:
  evaluated_on: 2026-09-22
  min_sample: 100
  window_ends: 2026-09-15
  primary:
    name: gift_attach_rate
    direction: increase
    threshold: 0.08
    kill_threshold: 0.03
    value: 0.035
    baseline: 0
    n: 640
    method: flag_comparison
    interval_95:
      - 0.023309976634124853
      - 0.052239040391180755
  guardrail:
    name: refund_rate
    direction: decrease
    limit: 0.05
    tolerance: null
    value: 0.03
    baseline: null
    n: 120
    method: flag_comparison
    relative_change: null
reasons:
  - gift_attach_rate is 0.035, which misses the threshold of 0.08 (increase).
caveats:
  - "Flag comparison: flag assignment may not be random, so the groups may differ for other reasons."
kill_rule: Remove if gift_attach_rate is below 0.03 after 21 days with n >= 100.
kill_rule_met: false
effort:
  cost_usd: 64.9
  total_tokens: 13685100
  output_tokens: 584100
  active_minutes: 510
  sessions: 11
  unpriced_models: []
notes: []
generated_by: aikyu-bets 0.1.0
memo_source: template
---

# Review: Chip in for a group gift

Prediction at open: 40% (blind AI forecast, claude-opus-5-5: 20%). Outcome: **miss**. Recommendation: **iterate**.

**Result.** The bet missed: gift_attach_rate = 0.035 against a threshold of 0.08 (baseline 0, n = 640, method flag_comparison). Guardrail refund_rate = 0.03.

**Recommendation: iterate.**
- gift_attach_rate is 0.035, which misses the threshold of 0.08 (increase).
- It missed the threshold but did not cross the kill line, so there is something to iterate on.

**What it cost.** Agent: $64.90 API-equivalent, 13,685,100 tokens, 510 active minutes over 11 session(s). Your time: not recorded yet.

**Caveats.** Flag comparison: flag assignment may not be random, so the groups may differ for other reasons.

**What would change this.** A reading at or past 0.08.

_Agent cost is the API-equivalent price of Claude Code sessions on linked branches only (on a subscription plan you pay a flat fee, not this). It excludes your own time (unless entered), code review, maintenance after launch, and other tools._

## Decision

**KILL**, decided by sam on 2026-09-22. Why: Barely used and payments support cost was real.

Recommendation on record: iterate. Reason at open held: wrong. Agent effort at decision: $64.90 · 13,685,100 tokens · 510 active min · 11 session(s). Human hours: not given.

### Removal checklist

The tool does not touch code. Work through these by hand:

- [ ] Turn off the feature flag (or remove the entry point) for everyone.
- [ ] Remove the code paths behind it, and any migrations or jobs it added.
- [ ] Remove docs, help text and UI entry points that mention it.
- [ ] Remove tracking events that only existed for it, so dashboards don't go stale.
- [ ] Tell anyone who used it, if anyone did.
