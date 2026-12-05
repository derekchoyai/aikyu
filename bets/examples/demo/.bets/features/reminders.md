---
bet: reminders
title: Birthday reminders
status: decided
outcome: guardrail_breach
decision: iterate
updated_at: 2026-12-03T12:00:00.000Z
source: template
generated_by: aikyu-bets 0.1.0
files:
  - src/reminders.ts
---

# Birthday reminders

## What it's for

> A reminder 3 days before a teammate's birthday will raise cards sent.

Why, in sam's words (an assumption):

> People forget birthdays, so a nudge means more cards.

If it missed, the likely reason given in advance: Too many reminders and people unsubscribe.

## What was built

- Birthday reminders (shipped 2026-09-06, 111 lines changed)

Files changed (1):

- `src/reminders.ts` (added)

## How it's measured

- Win: cards_per_sender_30d at or above 3.2 within 21 days of launch.
- Kill: Remove if cards_per_sender_30d is below 2 after 21 days with n >= 100.
- Guardrail: unsubscribe_rate must stay at or below 0.02.

## What it cost

Agent: $12.30 API-equivalent, measured over 3 session(s) and 95 active minutes.

## How it turned out

Latest review (2026-10-01): guardrail breach, recommending iterate.
- cards_per_sender_30d: 3.5 (n = 1100, baseline 2.9, flag comparison)
- unsubscribe_rate: 0.034 (n = 1100, baseline unknown, flag comparison)

Decision: **iterate**, by sam on 2026-10-01. "Works, but too many people unsubscribed. Make reminders opt-in."

Did the reason hold? Partly, by the owner's account.
