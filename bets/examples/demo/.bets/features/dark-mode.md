---
bet: dark-mode
title: Dark mode
status: decided
outcome: miss
decision: iterate
updated_at: 2026-12-03T12:00:00.000Z
source: template
generated_by: aikyu-bets 0.1.0
files:
  - src/dark-mode.ts
---

# Dark mode

## What it's for

> Dark mode will raise weekly active senders.

Why, in sam's words (based on something observed):

> It is the most-voted request on our feedback board.

## What was built

- Dark mode (shipped 2026-09-10, 88 lines changed)

Files changed (1):

- `src/dark-mode.ts` (added)

## How it's measured

- Win: weekly_active_senders at or above 900 within 21 days of launch.
- Kill: Remove if weekly_active_senders is below 700 after 21 days with n >= 100.
- Guardrail: crash_rate must stay at or below 0.01.

## What it cost

Agent: $9.80 API-equivalent, measured over 2 session(s) and 70 active minutes.

## How it turned out

Latest review (2026-10-05): miss, recommending iterate.
- weekly_active_senders: 880 (n = 4000, baseline 870, flag comparison)
- crash_rate: 0.004 (n = 4000, baseline unknown, flag comparison)

Decision: **iterate**, by sam on 2026-10-05. "Flat. People asked for it, but it doesn't change behaviour. Leave it in, stop investing."

Did the reason hold? No, by the owner's account.
