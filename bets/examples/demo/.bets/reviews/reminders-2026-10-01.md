---
bet: reminders
outcome: guardrail_breach
recommendation: iterate
prediction: 0.75
ai_prediction:
  p: 0.5
  model: claude-opus-5-5
  rationale: Synthetic demo forecast.
review_date: 2026-10-01
window_days: 21
inputs:
  evaluated_on: 2026-10-01
  min_sample: 100
  window_ends: 2026-09-27
  primary:
    name: cards_per_sender_30d
    direction: increase
    threshold: 3.2
    kill_threshold: 2
    value: 3.5
    baseline: 2.9
    n: 1100
    method: flag_comparison
    interval_95: null
  guardrail:
    name: unsubscribe_rate
    direction: decrease
    limit: 0.02
    tolerance: null
    value: 0.034
    baseline: null
    n: 1100
    method: flag_comparison
    relative_change: null
reasons:
  - "Guardrail unsubscribe_rate is 0.034, past its limit of 0.02 (good direction: decrease)."
caveats:
  - "Flag comparison: flag assignment may not be random, so the groups may differ for other reasons."
kill_rule: Remove if cards_per_sender_30d is below 2 after 21 days with n >= 100.
kill_rule_met: false
effort:
  cost_usd: 12.3
  total_tokens: 2711700
  output_tokens: 110700
  active_minutes: 95
  sessions: 3
  unpriced_models: []
notes: []
generated_by: aikyu-bets 0.1.0
memo_source: template
---

# Review: Birthday reminders

Prediction at open: 75% (blind AI forecast, claude-opus-5-5: 50%). Outcome: **guardrail_breach**. Recommendation: **iterate**.

**Result.** The bet breached its guardrail: cards_per_sender_30d = 3.5 against a threshold of 3.2 (baseline 2.9, n = 1100, method flag_comparison). Guardrail unsubscribe_rate = 0.034.

**Recommendation: iterate.**
- Guardrail unsubscribe_rate is 0.034, past its limit of 0.02 (good direction: decrease).
- A guardrail was breached, so the feature is doing harm it was not allowed to do.
- The primary metric did not cross the kill line, so fixing the harm may be worth trying first.

**What it cost.** Agent: $12.30 API-equivalent, 2,711,700 tokens, 95 active minutes over 3 session(s). Your time: not recorded yet.

**Caveats.** Flag comparison: flag assignment may not be random, so the groups may differ for other reasons.

**What would change this.** A change that brings unsubscribe_rate back inside its bound.

_Agent cost is the API-equivalent price of Claude Code sessions on linked branches only (on a subscription plan you pay a flat fee, not this). It excludes your own time (unless entered), code review, maintenance after launch, and other tools._

## Decision

**ITERATE**, decided by sam on 2026-10-01. Why: Works, but too many people unsubscribed. Make reminders opt-in.

Recommendation on record: iterate. Reason at open held: partly. Agent effort at decision: $12.30 · 2,711,700 tokens · 95 active min · 3 session(s). Human hours: not given.
