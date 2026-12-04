---
bet: slack-share
outcome: inconclusive
recommendation: extend
prediction: 0.55
ai_prediction:
  p: 0.4
  model: claude-opus-5-5
  rationale: Synthetic demo forecast.
review_date: 2026-10-15
window_days: 21
inputs:
  evaluated_on: 2026-10-15
  min_sample: 100
  window_ends: 2026-10-11
  primary:
    name: new_senders_from_share_30d
    direction: increase
    threshold: 40
    kill_threshold: 10
    value: 46
    baseline: 0
    n: 46
    method: flag_comparison
    interval_95: null
  guardrail:
    name: spam_reports
    direction: decrease
    limit: 3
    tolerance: null
    value: 1
    baseline: null
    n: 46
    method: flag_comparison
    relative_change: null
reasons:
  - Primary metric sample n=46 is below the minimum of 100.
  - Guardrail sample n=46 is below the minimum of 100.
caveats:
  - "Flag comparison: flag assignment may not be random, so the groups may differ for other reasons."
kill_rule: Remove if new_senders_from_share_30d is below 10 after 21 days with n >= 100.
kill_rule_met: false
effort:
  cost_usd: 0
  total_tokens: 0
  output_tokens: 0
  active_minutes: 0
  sessions: 0
  unpriced_models: []
notes: []
generated_by: aikyu-bets 0.1.0
memo_source: template
---

# Review: Share a card to Slack

Prediction at open: 55% (blind AI forecast, claude-opus-5-5: 40%). Outcome: **inconclusive**. Recommendation: **extend**.

**Result.** The bet is inconclusive: new_senders_from_share_30d = 46 against a threshold of 40 (baseline 0, n = 46, method flag_comparison). Guardrail spam_reports = 1.

**Recommendation: extend.**
- Primary metric sample n=46 is below the minimum of 100.
- Guardrail sample n=46 is below the minimum of 100.
- The reading can't decide the bet yet. Give it more time once, with a new review date.

**What it cost.** Agent: $0.00 API-equivalent, 0 tokens, 0 active minutes over 0 session(s). Your time: not recorded yet.

**Caveats.** Flag comparison: flag assignment may not be random, so the groups may differ for other reasons.

**What would change this.** A reading with n of at least 100 after the window ends.

_Agent cost is the API-equivalent price of Claude Code sessions on linked branches only (on a subscription plan you pay a flat fee, not this). It excludes your own time (unless entered), code review, maintenance after launch, and other tools._

## Decision

**Extended** by sam on 2026-10-15: review moved from 2026-10-15 to 2026-11-15. Why: Only 46 new senders; give it until mid-November.
