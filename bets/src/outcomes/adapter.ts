// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// Outcome adapters read a metric from an analytics tool and return Evidence.
// v0.1 ships the manual path (`aikyu-bets record`), which the Claude Code skill also uses
// after running queries through the PostHog MCP. A direct PostHog adapter is planned for
// v0.2; see docs/design.md for the endpoint, rate limits and method-selection rules.

import type { Bet, Evidence, MetricSpec } from "../model/types.js";

export interface OutcomeAdapter {
  name: string;
  check(env: NodeJS.ProcessEnv): Promise<{ ok: boolean; problems: string[] }>;
  read(bet: Bet, metric: MetricSpec): Promise<Evidence>;
}
