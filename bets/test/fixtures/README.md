# Test fixtures

`transcripts/` holds synthetic Claude Code transcripts (no real conversation content) that mirror the
fields observed on 2026-12-03. They cover: two branches, a detached HEAD, main, a subagent (sidechain)
file in `<session>/subagents/`, one response duplicated over three lines, a legacy cache-write field,
a malformed line, a model with no price, a session before the bet opened, and another repo.

Hand-computed effort for bet `x` (branch feat/x, repo /repo/app, from 2026-11-01), with `pricing.test.yaml`:

| call | session | tokens (in / out / 5m write / 1h write / read) | cost |
|---|---|---|---|
| m1 | s1 | 1,000 / 2,000 / 0 / 100,000 / 0 (3 duplicate lines, counted once) | (1,000×1 + 2,000×10 + 100,000×3) / 1e6 = $0.321 |
| m2 | s1 | 500 / 1,000 / 10,000 / 0 / 200,000 (legacy field → 5m) | (500 + 10,000 + 20,000 + 100,000) / 1e6 = $0.1305 |
| m3 | s1 | 0 / 4,000 / 0 / 0 / 100,000 | (40,000 + 50,000) / 1e6 = $0.09 |
| m4 | s1 (subagent) | 100 / 500 / 0 / 0 / 0 | (100 + 5,000) / 1e6 = $0.0051 |
| m5 | s2 | model-unpriced | unknown |
| m6 | s2 | 0 / 1,000 / 0 / 0 / 0 | $0.01 |

Total priced cost: **$0.5566** (shown as $0.56), plus unpriced use of `model-unpriced`.
Active minutes: s1 gaps 3 + 1 (+16 excluded, over 5) = 4; s2 gap 2. Total **6**. Sessions: 2.
