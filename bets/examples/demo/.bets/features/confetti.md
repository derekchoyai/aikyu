---
bet: confetti
title: Confetti when a card is opened
status: decided
outcome: miss
decision: kill
updated_at: 2026-12-03T12:00:00.000Z
source: template
generated_by: aikyu-bets 0.1.0
files:
  - src/confetti.ts
---

# Confetti when a card is opened

## What it's for

> A celebration animation will make recipients reply more often.

Why, in sam's words (an assumption):

> Celebration makes people feel good, and people who feel good reply.

## What was built

- Confetti when a card is opened (shipped 2026-08-14, 56 lines changed)

Files changed (1):

- `src/confetti.ts` (added)

## How it's measured

- Win: reply_rate_7d at or above 0.2 within 21 days of launch.
- Kill: Remove if reply_rate_7d is below 0.12 after 21 days with n >= 100.
- Guardrail: load_time_p75_s must stay at or below 2.5.

## What it cost

Agent: $6.20 API-equivalent, measured over 2 session(s) and 48 active minutes.

## How it turned out

Latest review (2026-09-07): miss, recommending kill.
- reply_rate_7d: 0.11 (n = 950, baseline 0.12, flag comparison)
- load_time_p75_s: 2.1 (n = 950, baseline unknown, flag comparison)

Decision: **kill**, by sam on 2026-09-07. "No lift, and it was a guess dressed as a feature."

Did the reason hold? No, by the owner's account.
