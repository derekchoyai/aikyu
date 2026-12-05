---
bet: ai-message-draft
title: Draft the card message with AI
status: decided
outcome: guardrail_breach
decision: iterate
updated_at: 2026-12-03T12:00:00.000Z
source: template
generated_by: aikyu-bets 0.1.0
files:
  - src/ai-message-draft.ts
---

# Draft the card message with AI

## What it's for

> Senders stuck on a blank card will finish more cards if we draft a message for them.

Why, in sam's words (based on something observed):

> Half of the cards people start are abandoned at the message step.

If it missed, the likely reason given in advance: Drafts sound generic and recipients notice.

## What was built

- Draft the card message with AI (shipped 2026-08-12, 285 lines changed)

Files changed (1):

- `src/ai-message-draft.ts` (added)

## How it's measured

- Win: card_completion_rate at or above 0.6 within 21 days of launch.
- Kill: Remove if card_completion_rate is below 0.45 after 21 days with n >= 100.
- Guardrail: avg_message_chars must stay at or above 60.

## What it cost

Agent: $31.68 API-equivalent, measured over 6 session(s) and 260 active minutes.

## How it turned out

Latest review (2026-09-05): guardrail breach, recommending iterate.
- card_completion_rate: 0.63 (n = 1410, baseline 0.52, flag comparison)
- avg_message_chars: 41 (n = 1410, baseline unknown, flag comparison)

Decision: **iterate**, by sam on 2026-09-05. "More cards finished, but they got generic. Fix the drafts before keeping."

Did the reason hold? Partly, by the owner's account.
