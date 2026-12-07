---
bet: group-gifts
title: Chip in for a group gift
status: decided
outcome: miss
decision: kill
updated_at: 2026-12-03T12:00:00.000Z
source: template
generated_by: aikyu-bets 0.2.0
files:
  - src/group-gifts.ts
---

# Chip in for a group gift

## What it's for

> Letting a group pool money for a gift card will raise revenue per card.

Why, in sam's words (based on something observed):

> A few customers asked whether they could add a gift card.

If it missed, the likely reason given in advance: Paying together is too much friction for a thank-you.

## What was built

- Chip in for a group gift (shipped 2026-08-25, 584 lines changed)

Files changed (1):

- `src/group-gifts.ts` (added)

## How it's measured

- Win: gift_attach_rate at or above 0.08 within 21 days of launch.
- Kill: Remove if gift_attach_rate is below 0.03 after 21 days with n >= 100.
- Guardrail: refund_rate must stay at or below 0.05.

## What it cost

Agent: $64.90 API-equivalent, measured over 11 session(s) and 510 active minutes.

## How it turned out

Latest review (2026-09-22): miss, recommending iterate.
- gift_attach_rate: 0.035 (n = 640, baseline 0, flag comparison)
- refund_rate: 0.03 (n = 120, baseline unknown, flag comparison)

Decision: **kill**, by sam on 2026-09-22. "Barely used and payments support cost was real."

Did the reason hold? No, by the owner's account.
