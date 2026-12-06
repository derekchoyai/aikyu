// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
// Library entry: the deterministic core, for use outside the CLI (e.g. a future MCP server).

export * from "./model/types.js";
export { validateBet, validatePolicy, validateConfig, validatePricing, ValidationError } from "./model/validate.js";
export { parseLine, dedupe, readTranscript, listTranscripts, ClaudeCodeSource, type ApiCall, type EffortSource } from "./effort/claude-code.js";
export { attribute, activeMinutes, callCost, priceFor, sessionEfforts, mergeSnapshot, totals, EFFORT_CAVEAT, type EffortTotals } from "./effort/rollup.js";
export { evaluate, recommend, wilson, addDays, type Evaluation, type Recommendation } from "./review/evaluate.js";
export { checkMemoNumbers, numbersIn, templateMemo, KILL_CHECKLIST } from "./review/memo.js";
export { buildReport, brier, median, type Report } from "./report/calibration.js";
export { renderReport } from "./report/render.js";
export { checkPolicy, sensitiveMatches } from "./policy/check.js";
export { liftOf, isDemandHit, hitChance, plan as demandPlan, detectableLift, type Lift, type Plan } from "./demand/demand.js";
export type { OutcomeAdapter } from "./outcomes/adapter.js";
