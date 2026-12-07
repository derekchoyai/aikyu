---
bet: slack-share
title: Share a card to Slack
status: live
outcome: inconclusive
decision: null
updated_at: 2026-12-03T12:00:00.000Z
source: template
generated_by: aikyu-bets 0.2.0
files:
  - src/slack-share.ts
---

# Share a card to Slack

## What it's for

> Cards shared to Slack will bring in new senders.

Why, in sam's words (based on something observed):

> Teams already paste screenshots of cards into Slack.

If it missed, the likely reason given in advance: Shares get seen but nobody clicks through.

## What was built

- Share a card to Slack (shipped 2026-09-20)

Files changed (1):

- `src/slack-share.ts` (added)

## How it's measured

- Win: new_senders_from_share_30d at or above 40 within 21 days of launch.
- Kill: Remove if new_senders_from_share_30d is below 10 after 21 days with n >= 100.
- Guardrail: spam_reports must stay at or below 3.

## What it cost

Agent: $14.10 API-equivalent, measured over 3 session(s) and 120 active minutes.

## How it turned out

Latest review (2026-10-15): inconclusive, recommending extend.
- new_senders_from_share_30d: 46 (n = 46, baseline 0, flag comparison)
- spam_reports: 1 (n = 46, baseline unknown, flag comparison)
