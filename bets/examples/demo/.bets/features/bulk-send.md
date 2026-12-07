---
bet: bulk-send
title: Send one card to a whole team
status: decided
outcome: hit
decision: keep
updated_at: 2026-12-03T12:00:00.000Z
source: template
generated_by: aikyu-bets 0.2.0
files:
  - src/bulk-send.ts
---

# Send one card to a whole team

## What it's for

> Managers who can send to a whole team at once will send more cards.

Why, in sam's words (based on something observed):

> Managers keep asking support how to thank a whole team at once.

If it missed, the likely reason given in advance: Managers send one generic card instead of several personal ones.

## What was built

- Send one card to a whole team (shipped 2026-08-08, 166 lines changed)

Files changed (1):

- `src/bulk-send.ts` (added)

## How it's measured

- Win: cards_per_sender_30d at or above 3 within 21 days of launch.
- Kill: Remove if cards_per_sender_30d is below 1.5 after 21 days with n >= 100.
- Guardrail: unsubscribe_rate must stay at or below 0.02.

## What it cost

Agent: $18.40 API-equivalent, measured over 4 session(s) and 142 active minutes.

## How it turned out

Latest review (2026-09-01): hit, recommending keep.
- cards_per_sender_30d: 3.6 (n = 820, baseline 2.4, flag comparison)
- unsubscribe_rate: 0.011 (n = 820, baseline unknown, flag comparison)

Decision: **keep**, by sam on 2026-09-01. "Clear win and unsubscribes stayed flat."

Did the reason hold? Yes, by the owner's account.
