// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// People decide what must never be tested. The tool does not try to be clever: it makes the
// builder confirm each never_test rule explicitly, and records who confirmed it and when.

import type { Policy, PolicyConfirmation } from "../model/types.js";

export interface PolicyResult {
  ok: boolean;
  /** Rules nobody has confirmed yet. */
  unconfirmed: Policy["never_test"];
  /** Rules the builder said apply: the bet cannot open. */
  applies: Policy["never_test"];
  confirmations: PolicyConfirmation[];
}

export function checkPolicy(policy: Policy, notApplying: string[], applying: string[], by: string, at: string): PolicyResult {
  const unknown = [...notApplying, ...applying].filter((id) => !policy.never_test.some((r) => r.id === id));
  if (unknown.length) throw new Error(`Unknown policy rule id(s): ${unknown.join(", ")}. Rules in policy.yaml: ${policy.never_test.map((r) => r.id).join(", ") || "none"}.`);
  const applies = policy.never_test.filter((r) => applying.includes(r.id));
  const unconfirmed = policy.never_test.filter((r) => !notApplying.includes(r.id) && !applying.includes(r.id));
  const confirmations = policy.never_test
    .filter((r) => notApplying.includes(r.id) || applying.includes(r.id))
    .map((r) => ({ rule: r.id, applies: applying.includes(r.id), confirmed_by: by, at }));
  return { ok: applies.length === 0 && unconfirmed.length === 0, unconfirmed, applies, confirmations };
}

export function sensitiveMatches(policy: Policy, ...texts: (string | undefined)[]): string[] {
  const hay = texts.filter(Boolean).join(" ").toLowerCase();
  return policy.sensitive_areas.filter((a) => hay.includes(a.toLowerCase()));
}
