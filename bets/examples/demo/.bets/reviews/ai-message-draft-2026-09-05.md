---
bet: ai-message-draft
outcome: guardrail_breach
recommendation: iterate
prediction: 0.8
ai_prediction:
  p: 0.45
  model: claude-opus-5-5
  rationale: Synthetic demo forecast.
review_date: 2026-09-05
window_days: 21
inputs:
  evaluated_on: 2026-09-05
  min_sample: 100
  window_ends: 2026-09-02
  primary:
    name: card_completion_rate
    direction: increase
    threshold: 0.6
    kill_threshold: 0.45
    value: 0.63
    baseline: 0.52
    n: 1410
    method: flag_comparison
    interval_95:
      - 0.6044775612335817
      - 0.6548159833898047
  guardrail:
    name: avg_message_chars
    direction: increase
    limit: 60
    tolerance: null
    value: 41
    baseline: null
    n: 1410
    method: flag_comparison
    relative_change: null
reasons:
  - "Guardrail avg_message_chars is 41, past its limit of 60 (good direction: increase)."
caveats:
  - "Flag comparison: flag assignment may not be random, so the groups may differ for other reasons."
kill_rule: Remove if card_completion_rate is below 0.45 after 21 days with n >= 100.
kill_rule_met: false
effort:
  cost_usd: 31.68
  total_tokens: 6765300
  output_tokens: 285300
  active_minutes: 260
  sessions: 6
  unpriced_models: []
notes: []
generated_by: aikyu-bets 0.1.0
memo_source: template
---

# Review: Draft the card message with AI

Prediction at open: 80% (blind AI forecast, claude-opus-5-5: 45%). Outcome: **guardrail_breach**. Recommendation: **iterate**.

**Result.** The bet breached its guardrail: card_completion_rate = 0.63 against a threshold of 0.6 (baseline 0.52, n = 1410, method flag_comparison). Guardrail avg_message_chars = 41.

**Recommendation: iterate.**
- Guardrail avg_message_chars is 41, past its limit of 60 (good direction: increase).
- A guardrail was breached, so the feature is doing harm it was not allowed to do.
- The primary metric did not cross the kill line, so fixing the harm may be worth trying first.

**What it cost.** Agent: $31.68 API-equivalent, 6,765,300 tokens, 260 active minutes over 6 session(s). Your time: not recorded yet.

**Caveats.** Flag comparison: flag assignment may not be random, so the groups may differ for other reasons.

**What would change this.** A change that brings avg_message_chars back inside its bound.

_Agent cost is the API-equivalent price of Claude Code sessions on linked branches only (on a subscription plan you pay a flat fee, not this). It excludes your own time (unless entered), code review, maintenance after launch, and other tools._

## Decision

**ITERATE**, decided by sam on 2026-09-05. Why: More cards finished, but they got generic. Fix the drafts before keeping.

Recommendation on record: iterate. Reason at open held: partly. Agent effort at decision: $31.68 · 6,765,300 tokens · 260 active min · 6 session(s). Human hours: not given.
