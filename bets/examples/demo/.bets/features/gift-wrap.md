---
bet: gift-wrap
title: Animated gift wrap
status: decided
outcome: guardrail_breach
decision: kill
updated_at: 2026-12-03T12:00:00.000Z
source: template
generated_by: aikyu-bets 0.1.0
files:
  - gift-wrap.txt
---

# Animated gift wrap

## What it's for

> An unwrap animation makes getting a card feel special, so more recipients reply.

This is a retro bet: it was opened after the feature shipped, so the intent above was written in hindsight.

## What was built

- Animated gift wrap when a card is opened (shipped 2026-07-20, 640 lines changed)

Files changed (1):

- `gift-wrap.txt` (added)

## How it's measured

- Win: reply_rate_7d at or above 0.2 within 21 days of launch.
- Kill: Remove if reply_rate_7d is below 0.12 after 21 days with n >= 100.
- Guardrail: load_time_p75_s must stay at or below 2.5.

## What it cost

Agent: $24.00 API-equivalent, measured over 1 session(s) and 27 active minutes.

## How it turned out

Latest review (2026-12-01): guardrail breach, recommending kill.
- reply_rate_7d: 0.11 (n = 900, baseline 0.12, before after)
- load_time_p75_s: 2.9 (n = 900, baseline unknown, before after)

Decision: **kill**, by sam on 2026-12-01. "Cards open slower and nobody replies more. It was fun to build."
