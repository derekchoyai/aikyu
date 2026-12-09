// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.

import type { Report } from "./calibration.js";
import type { EffortTotals } from "../effort/rollup.js";

export const usd = (v: number | null | undefined) => (v == null ? "n/a" : `$${v.toFixed(2)}`);
export const pct = (v: number | null | undefined) => (v == null ? "n/a" : `${Math.round(v * 100)}%`);
export const int = (v: number) => v.toLocaleString("en-US");

export function table(headers: string[], rows: (string | number)[][]): string {
  const all = [headers, ...rows.map((r) => r.map(String))];
  const w = headers.map((_, i) => Math.max(...all.map((r) => (r[i] ?? "").length)));
  const line = (r: string[]) => r.map((c, i) => c.padEnd(w[i]!)).join("  ").trimEnd();
  return [line(headers), line(w.map((n) => "-".repeat(n))), ...all.slice(1).map(line)].join("\n");
}

export function mdTable(headers: string[], rows: (string | number)[][]): string {
  return [`| ${headers.join(" | ")} |`, `|${headers.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
}

export function effortLine(t: EffortTotals): string {
  const unpriced = t.unpriced_models.length ? ` + unpriced: ${t.unpriced_models.join(", ")}` : "";
  return `${usd(t.cost_usd)}${unpriced} · ${int(t.total_tokens)} tokens · ${t.active_minutes} active min · ${t.sessions} session(s)`;
}

export function renderReport(r: Report): string {
  const n = `(n=${r.resolved})`;
  const out: string[] = [];
  out.push(`# Track record`);
  out.push("");
  out.push(`Generated ${r.generated_on}${r.filters.owner ? ` · owner ${r.filters.owner}` : ""}${r.filters.since ? ` · since ${r.filters.since}` : ""} · ${r.bets} bet(s), ${r.resolved} resolved, ${r.inconclusive} inconclusive`);
  if (r.early_signal) out.push("", `> Fewer than 10 resolved bets: treat these as early signals, not a verdict.`);
  out.push("", "## How good are your calls?", "");
  out.push(mdTable(["Measure", "Value", "Based on"], [
    ["Hit rate", pct(r.hit_rate), n],
    ["Brier score (lower is better; 0.25 = always saying 50%)", r.brier ?? "n/a", n],
    ["Brier if you always predicted your own hit rate", r.brier_base_rate_reference ?? "n/a", n],
    ["Overconfidence (mean prediction - hit rate)", r.overconfidence == null ? "n/a" : `${r.overconfidence > 0 ? "+" : ""}${Math.round(r.overconfidence * 100)} pts`, n],
  ]));
  out.push("", "Calibration: when you said X, how often did it hit?", "");
  out.push(mdTable(["You said", "Bets", "Mean prediction", "Actually hit"], r.buckets.map((b) => [b.range, b.n, pct(b.mean_prediction), pct(b.hit_rate)])));
  const v = r.vs_ai;
  if (v.paired) {
    out.push("", "## You vs the AI", "");
    out.push(`On ${v.paired} resolved bet(s), an AI made its own forecast without seeing yours.`, "");
    out.push(mdTable(["Measure", "You", "AI", "Based on"], [
      ["Brier score (lower is better)", v.your_brier ?? "n/a", v.ai_brier ?? "n/a", `(n=${v.paired})`],
      ["Closer to what happened", v.you_closer, v.ai_closer, `${v.ties} tie(s)`],
    ]));
    if (v.by_model.length > 1) out.push("", mdTable(["AI model", "Bets", "Brier"], v.by_model.map((m) => [m.model, m.n, m.brier ?? "n/a"])));
    if (v.paired < 10) out.push("", "Fewer than 10 paired bets: too early to say who calls it better.");
  }
  const rs = r.reasons;
  if (rs.with_reasoning) {
    const row = (label: string, x: { n: number; hit_rate: number | null; brier: number | null }) => [label, x.n, pct(x.hit_rate), x.brier ?? "n/a"];
    out.push("", "## What your reasons tell you", "");
    out.push(mdTable(["Your reason was", "Bets", "Hit rate", "Brier"], [row("Observed (you'd seen users do or ask for it)", rs.by_evidence.observed), row("Assumed", rs.by_evidence.assumed)]));
    if (rs.by_sharpening.sharpened.n) out.push("", mdTable(["Before building", "Bets", "Hit rate", "Brier"], [row("Sharpened (your answers, then AI pushback)", rs.by_sharpening.sharpened), row("Not sharpened", rs.by_sharpening.not_sharpened)]));
    const c = rs.reasoning_check;
    if (c.checked) {
      out.push("", "Did the reason hold? (your own account at decision)", "");
      out.push(mdTable(["", "Reason held", "Partly", "Reason wrong"], [["Hit", c.hit_held, c.hit_partly, c.hit_wrong], ["Missed", c.miss_held, c.miss_partly, c.miss_wrong]]));
      out.push("", "A hit with the wrong reason was luck. A miss with the right reason can still have been a good call.");
    }
    if (rs.with_reasoning < 10) out.push("", `Based on ${rs.with_reasoning} resolved bet(s) with a recorded reason: patterns this early can be noise.`);
  }
  const dm = r.demand;
  if (dm.tests) {
    const f = dm.followed;
    out.push("", "## Demand tests", "", `Before building, the feature's ads ran against your current pitch at the same budget. Does interest from ads predict that the built feature works?`, "");
    out.push(mdTable(["Measure", "Value", "Based on"], [
      ["Demand tests that hit (clearly beat the current pitch)", dm.resolved ? `${dm.hits} of ${dm.resolved}` : "n/a", `${dm.tests} test(s)`],
      ["Ad spend on demand tests", usd(dm.ad_spend_usd), ""],
    ]));
    if (f.pairs) {
      out.push("", "Did the demand test predict the built feature?", "");
      out.push(mdTable(["", "Built feature hit", "Built feature missed"], [["Demand test hit", f.demand_hit_build_hit, f.demand_hit_build_miss], ["Demand test missed", f.demand_miss_build_hit, f.demand_miss_build_miss]]));
      out.push("", `Based on ${f.pairs} feature(s) built after a demand test. If hits don't predict hits, the ads are measuring the ad, not the feature.`);
    }
  }
  out.push("", "## What did it cost?", "");
  out.push(mdTable(["Measure", "Value", "Based on"], [
    ["Agent spend, all bets (API-equivalent)", usd(r.total_agent_cost_usd), `${r.bets} bet(s)`],
    ["Cost per kept bet", usd(r.cost_per_kept_bet_usd), `${r.decided.keep} kept`],
    ["Spend on killed bets", usd(r.spend_on_killed_usd), `${r.decided.kill} killed`],
    ...(r.demand.tests ? [["All-in cost per kept bet (agent + ads)", usd(r.demand.all_in_cost_per_kept_usd), `${usd(r.demand.ad_spend_usd)} of ads`]] : []),
    ...(r.agent_budgets.bets ? [
      ["Decided bets that stayed within their agent budget", `${r.agent_budgets.within} of ${r.agent_budgets.bets}`, ""],
      ["Median spend as a multiple of budget", `${r.agent_budgets.median_ratio}×`, r.agent_budgets.worst ? `furthest over: ${r.agent_budgets.worst.id}, ${r.agent_budgets.worst.ratio}×` : "none went over"],
    ] : []),
  ]));
  if (r.effort_by) {
    const rows = (gs: { name: string | null; sessions: number; cost_usd: number; active_minutes: number }[]) => gs.map((g) => [g.name ?? "not recorded", usd(g.cost_usd), g.sessions, g.active_minutes]);
    out.push("", "Who built it, and where (from session cost files in .bets/effort/; older sessions show as not recorded):", "");
    out.push(mdTable(["Person", "Agent spend", "Sessions", "Active minutes"], rows(r.effort_by.who)));
    out.push("", mdTable(["Environment", "Agent spend", "Sessions", "Active minutes"], rows(r.effort_by.where)));
  }
  if (r.unpriced_models.length) out.push("", `Cost excludes models with no price entry: ${r.unpriced_models.join(", ")}.`);
  if (r.retro.bets) out.push("", `Includes ${r.retro.bets} retro bet(s), backfilled for features that had already shipped: ${usd(r.retro.measured_cost_usd)} measured${r.retro.estimated_cost_usd ? `, plus an estimated ${usd(r.retro.estimated_cost_usd)} (range ${usd(r.retro.estimated_low_usd)} to ${usd(r.retro.estimated_high_usd)}) for older work whose transcripts were gone, not included above` : ""}. Retro bets never count toward calibration.`);
  out.push("", "## Discipline", "");
  out.push(mdTable(["Measure", "Value", "Based on"], [
    ["Reviews done within 7 days of the review date", pct(r.review_discipline.share), `${r.review_discipline.reviews} review(s)`],
    ["Overdue now", r.review_discipline.overdue.length ? r.review_discipline.overdue.join(", ") : "none", ""],
    ["Median days from review date to decision", r.median_days_to_decision ?? "n/a", `${r.decided.keep + r.decided.iterate + r.decided.kill} decision(s)`],
    ["Decisions that matched the recommendation", pct(r.decision_agreement.share), `${r.decision_agreement.decisions} decision(s)`],
    ["Shipped bets with a feature record", r.records.needed ? `${r.records.written} of ${r.records.needed}` : "n/a", r.records.missing.length ? `missing: ${r.records.missing.join(", ")}` : ""],
  ]));
  out.push("", "High agreement is not automatically good: it can mean the rules were right, or that nobody pushed back.");
  out.push("", "Calibration is informative only. It does not change any AIKyu AI-Q score.");
  return out.join("\n") + "\n";
}
