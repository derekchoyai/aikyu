// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.
//
// The track record as one self-contained HTML file: no server, no network, no build step.
// Every number here comes from the same Report object as the markdown and JSON output, and
// every chart has a table twin, so nothing is readable only by hovering.

import type { BetRow, Report, Split } from "./calibration.js";
import { recordToHtml } from "../record/record.js";
import { pct, usd } from "./render.js";

const esc = (s: string | number) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const f = (x: number) => (Math.round(x * 100) / 100).toString();
const RESOLVED = new Set(["hit", "miss", "guardrail_breach"]);
const OUTCOME_LABEL: Record<string, string> = { hit: "✓ hit", miss: "✕ miss", guardrail_breach: "✕ guardrail breach", inconclusive: "? inconclusive" };

function tile(label: string, value: string, note: string): string {
  return `<div class="tile"><div class="tile-label">${esc(label)}</div><div class="tile-value">${esc(value)}</div><div class="tile-note">${esc(note)}</div></div>`;
}

function tableView(caption: string, headers: string[], rows: (string | number)[][]): string {
  return `<details class="table-view"><summary>Show as a table</summary><table><caption>${esc(caption)}</caption><thead><tr>${headers.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join("")}</tr>`)
    .join("")}</tbody></table></details>`;
}

/** Each resolved bet: where you put it, where the AI put it, and which end it landed on. */
function forecastStrip(rows: BetRow[]): string {
  const res = rows.filter((r) => r.outcome && RESOLVED.has(r.outcome) && r.origin !== "retro" && r.prediction !== null);
  if (!res.length) return `<p class="empty">No resolved bets yet. Each one appears here after its review.</p>`;
  const hasAi = res.some((r) => r.ai_prediction);
  const W = 720, L = 190, R = 600, rowH = 34, top = 30;
  const H = top + res.length * rowH + 8;
  const x = (p: number) => L + p * (R - L);
  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((t) => `<line class="grid" x1="${f(x(t))}" x2="${f(x(t))}" y1="${top - 6}" y2="${H - 6}"/><text class="tick" x="${f(x(t))}" y="${top - 12}" text-anchor="middle">${t * 100}%</text>`)
    .join("");
  const body = res
    .map((r, i) => {
      const y = top + i * rowH + rowH / 2;
      const hit = r.outcome === "hit";
      const end = x(hit ? 1 : 0);
      const you = x(r.prediction!);
      const ai = r.ai_prediction ? x(r.ai_prediction.p) : null;
      const label = r.title.length > 26 ? r.title.slice(0, 25) + "…" : r.title;
      const dot = (cx: number, cls: string, tip: string) =>
        `<g class="hit" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><circle class="hit-area" cx="${f(cx)}" cy="${y}" r="12"/><circle class="${cls}" cx="${f(cx)}" cy="${y}" r="6"/></g>`;
      return `<line class="row-rule" x1="${L}" x2="${R}" y1="${y}" y2="${y}"/>
<text class="row-label" x="${L - 12}" y="${y + 4}" text-anchor="end">${esc(label)}</text>
<rect class="outcome-mark" x="${f(end - 4)}" y="${y - 9}" width="8" height="18" rx="2"/>
${ai !== null ? dot(ai, "ai", `${r.title}: AI said ${pct(r.ai_prediction!.p)} (${r.ai_prediction!.model}); it ${hit ? "hit" : "did not hit"}`) : ""}
${dot(you, "you", `${r.title}: you said ${pct(r.prediction!)}; it ${hit ? "hit" : "did not hit"}`)}
<text class="row-outcome" x="${R + 14}" y="${y + 4}">${esc(OUTCOME_LABEL[r.outcome!]!)}</text>`;
    })
    .join("\n");
  const legend = `<div class="legend"><span><i class="key you"></i>You</span>${hasAi ? `<span><i class="key ai"></i>AI (blind)</span>` : ""}<span><i class="key outcome"></i>What happened (0% = didn't hit, 100% = hit)</span></div>`;
  return `${legend}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Forecasts for each resolved bet, with the outcome">${grid}${body}</svg>
${tableView("Forecasts and outcomes", ["Bet", "You said", ...(hasAi ? ["AI said"] : []), "Outcome"], res.map((r) => [r.title, pct(r.prediction!), ...(hasAi ? [r.ai_prediction ? `${pct(r.ai_prediction.p)} (${r.ai_prediction.model})` : "none"] : []), r.outcome!.replace("_", " ")]))}`;
}

/** Bucketed calibration: mean prediction vs. actual hit rate, against the diagonal. */
function calibrationChart(r: Report): string {
  const bs = r.buckets.filter((b) => b.n > 0 && b.mean_prediction != null && b.hit_rate != null);
  if (!bs.length) return `<p class="empty">Calibration needs resolved bets.</p>`;
  const S = 260, pad = 64, W = S + pad + 24, H = S + 12 + 48;
  const x = (p: number) => pad + p * S;
  const y = (p: number) => 12 + (1 - p) * S;
  const ticks = [0, 0.5, 1]
    .map((t) => `<line class="grid" x1="${f(x(t))}" x2="${f(x(t))}" y1="12" y2="${12 + S}"/><line class="grid" x1="${pad}" x2="${pad + S}" y1="${f(y(t))}" y2="${f(y(t))}"/>
<text class="tick" x="${f(x(t))}" y="${S + 30}" text-anchor="middle">${t * 100}%</text><text class="tick" x="${pad - 8}" y="${f(y(t) + 4)}" text-anchor="end">${t * 100}%</text>`)
    .join("");
  const dots = bs
    .map((b) => {
      const tip = `When you said ${b.range} (mean ${pct(b.mean_prediction)}), ${pct(b.hit_rate)} hit, n=${b.n}`;
      return `<g class="hit" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><circle class="hit-area" cx="${f(x(b.mean_prediction!))}" cy="${f(y(b.hit_rate!))}" r="12"/><circle class="you" cx="${f(x(b.mean_prediction!))}" cy="${f(y(b.hit_rate!))}" r="6"/></g>
<text class="dot-label" x="${f(x(b.mean_prediction!) + 11)}" y="${f(y(b.hit_rate!) + 4)}">n=${b.n}</text>`;
    })
    .join("");
  return `<div class="calib"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Calibration: what you said against how often it hit">${ticks}
<line class="diagonal" x1="${x(0)}" y1="${y(0)}" x2="${x(1)}" y2="${y(1)}"/>
<text class="tick" x="${f(x(0.3) - 6)}" y="${f(y(0.3) - 6)}" transform="rotate(-45 ${f(x(0.3) - 6)} ${f(y(0.3) - 6)})" text-anchor="middle">perfectly calibrated</text>
${dots}
<text class="axis-title" x="${pad + S / 2}" y="${H - 2}" text-anchor="middle">You said</text>
<text class="axis-title" x="14" y="${12 + S / 2}" text-anchor="middle" transform="rotate(-90 14 ${12 + S / 2})">Actually hit</text></svg>
<p class="side-note">Dots below the line mean you were overconfident in that range; above it, underconfident. With few bets per range, one result moves a dot a long way.</p></div>
${tableView("Calibration by range", ["You said", "Bets", "Mean prediction", "Actually hit"], r.buckets.map((b) => [b.range, b.n, pct(b.mean_prediction), pct(b.hit_rate)]))}`;
}

/** Agent spend per bet, largest first, with what was decided. */
function costBars(rows: BetRow[]): string {
  const rs = [...rows].sort((a, b) => b.cost_usd - a.cost_usd);
  if (!rs.length || rs.every((r) => r.cost_usd === 0)) return `<p class="empty">No agent spend recorded on any bet yet.</p>`;
  const W = 720, L = 190, R = 540, rowH = 28, top = 4;
  const max = Math.max(...rs.map((r) => r.cost_usd));
  const H = top + rs.length * rowH + 4;
  const bars = rs
    .map((r, i) => {
      const y = top + i * rowH;
      const w = max ? Math.max(2, (r.cost_usd / max) * (R - L)) : 2;
      const label = (r.origin === "retro" ? "↺ " : "") + (r.title.length > 24 ? r.title.slice(0, 23) + "…" : r.title);
      const state = r.decision ?? (r.outcome ? r.outcome.replace("_", " ") : r.status);
      const tip = `${r.title}: ${usd(r.cost_usd)}${r.unpriced_models.length ? " plus unpriced models" : ""}${r.estimated_usd ? `, plus about ${usd(r.estimated_usd)} estimated` : ""} · ${state}${r.origin === "retro" ? " · retro" : ""}`;
      return `<text class="row-label" x="${L - 12}" y="${y + 18}" text-anchor="end">${esc(label)}</text>
<g class="hit" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><rect class="hit-area" x="${L}" y="${y}" width="${R - L}" height="${rowH - 2}"/><rect class="bar${r.decision === "kill" ? " killed" : ""}" x="${L}" y="${y + 6}" width="${f(w)}" height="${rowH - 12}" rx="3"/></g>
<text class="bar-value" x="${f(L + w + 8)}" y="${y + 18}">${esc(usd(r.cost_usd))}${r.unpriced_models.length ? "+?" : ""}${r.estimated_usd ? ` (+~${esc(usd(r.estimated_usd))})` : ""}</text>
<text class="row-outcome" x="${R + 80}" y="${y + 18}">${esc(state)}</text>`;
    })
    .join("\n");
  return `<div class="legend"><span><i class="key bar"></i>Agent spend</span><span><i class="key bar killed"></i>Killed: spend that bought a lesson, not a feature</span></div>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Agent spend per bet">${bars}</svg>
${tableView("Agent spend per bet", ["Bet", "Agent spend (measured)", "Estimated, older work", "Status", "Decision"], rs.map((r) => [r.title + (r.origin === "retro" ? " (retro)" : ""), usd(r.cost_usd) + (r.unpriced_models.length ? " + unpriced" : ""), r.estimated_usd == null ? "-" : usd(r.estimated_usd), r.status, r.decision ?? "-"]))}`;
}

/** Hit rate per group as a meter list: a name, a bar against 100%, and the figures. */
function meterList(caption: string, rows: [string, Split][]): string {
  const W = 720, L = 250, R = 560, rowH = 30;
  const body = rows.map(([name, x], i) => {
    const y = i * rowH;
    const w = x.hit_rate == null ? 0 : x.hit_rate * (R - L);
    const fig = x.n ? `${pct(x.hit_rate)} hit · n=${x.n}${x.brier != null ? ` · Brier ${x.brier}` : ""}` : "no resolved bets";
    const tip = `${name}: ${fig}`;
    return `<text class="row-label" x="${L - 12}" y="${y + 19}" text-anchor="end">${esc(name)}</text>
<g class="hit" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><rect class="hit-area" x="${L}" y="${y}" width="${R - L}" height="${rowH - 2}"/><rect class="track" x="${L}" y="${y + 9}" width="${R - L}" height="10" rx="3"/>${w > 0 ? `<rect class="bar" x="${L}" y="${y + 9}" width="${f(Math.max(4, w))}" height="10" rx="3"/>` : ""}</g>
<text class="bar-value" x="${R + 10}" y="${y + 19}">${esc(fig)}</text>`;
  }).join("\n");
  return `<svg viewBox="0 0 ${W} ${rows.length * rowH}" role="img" aria-label="${esc(caption)}">${body}</svg>`;
}

function reasonsSection(r: Report): string {
  const rs = r.reasons;
  if (!rs.with_reasoning) return "";
  const groups: [string, Split][] = [["Observed: you'd seen it", rs.by_evidence.observed], ["Assumed", rs.by_evidence.assumed]];
  if (rs.by_sharpening.sharpened.n) groups.push(["Sharpened before building", rs.by_sharpening.sharpened], ["Not sharpened", rs.by_sharpening.not_sharpened]);
  const c = rs.reasoning_check;
  return `<section><h2>What your reasons tell you</h2>
<p class="lede">Every bet records why you believed in it, and whether that was something you had seen users do or something you assumed. Which kind of reason holds up?</p>
${meterList("Hit rate by kind of reason", groups)}
${tableView("Hit rate by kind of reason", ["Group", "Bets", "Hit rate", "Brier"], groups.map(([n, x]) => [n, x.n, pct(x.hit_rate), x.brier ?? "n/a"]))}
${c.checked ? `<h3>Did the reason hold?</h3><p class="lede">Your own account at decision. A hit with the wrong reason was luck; a miss with the right reason can still have been a good call.</p>
<table><thead><tr><th scope="col"></th><th scope="col">Reason held</th><th scope="col">Partly</th><th scope="col">Reason wrong</th></tr></thead><tbody>
<tr><th scope="row">Hit</th><td>${c.hit_held}</td><td>${c.hit_partly}</td><td>${c.hit_wrong}</td></tr>
<tr><th scope="row">Missed</th><td>${c.miss_held}</td><td>${c.miss_partly}</td><td>${c.miss_wrong}</td></tr></tbody></table>` : ""}
${rs.with_reasoning < 10 ? `<p class="note">Based on ${rs.with_reasoning} resolved bet(s) with a recorded reason: patterns this early can be noise.</p>` : ""}</section>`;
}

/** Decided bets' spend against the agent budget stated when they opened. */
function budgets(r: Report): string {
  const a = r.agent_budgets;
  if (!a.bets) return "";
  return `<h3>Against the agent budget</h3>
<table><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Based on</th></tr></thead><tbody>
<tr><th scope="row">Stayed within their agent budget</th><td>${a.within} of ${a.bets}</td><td>decided bets with a budget</td></tr>
<tr><th scope="row">Median spend as a multiple of budget</th><td>${a.median_ratio}×</td><td>${esc(a.worst ? `furthest over: ${a.worst.id}, ${a.worst.ratio}×` : "none went over")}</td></tr></tbody></table>
<p class="note">Above 1× means budgets run short. Set the next one from what past bets actually cost: <code>aikyu-bets anchor</code>.</p>`;
}

/** Agent spend by person and by environment, from session cost files. */
function byWhom(r: Report): string {
  if (!r.effort_by) return "";
  const t = (head: string, gs: NonNullable<Report["effort_by"]>["who"]) => `<table><thead><tr><th scope="col">${head}</th><th scope="col">Agent spend</th><th scope="col">Sessions</th><th scope="col">Active minutes</th></tr></thead><tbody>${gs
    .map((g) => `<tr><th scope="row">${esc(g.name ?? "not recorded")}</th><td>${esc(usd(g.cost_usd))}</td><td>${g.sessions}</td><td>${g.active_minutes}</td></tr>`).join("")}</tbody></table>`;
  return `<h3>Who built it, and where</h3>
${t("Person", r.effort_by.who)}
${t("Environment", r.effort_by.where)}
<p class="note">From session cost files in .bets/effort/. Sessions from before them show as not recorded.</p>`;
}

function demandSection(r: Report): string {
  const dm = r.demand;
  if (!dm.tests) return "";
  const f = dm.followed;
  return `<section><h2>Demand tests</h2>
<p class="lede">Before building, the feature's ads ran against your current pitch at the same budget. Does interest from ads predict that the built feature works?</p>
<table><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Based on</th></tr></thead><tbody>
<tr><th scope="row">Demand tests that hit (clearly beat the current pitch)</th><td>${dm.resolved ? `${dm.hits} of ${dm.resolved}` : "n/a"}</td><td>${dm.tests} test(s)</td></tr>
<tr><th scope="row">Ad spend on demand tests</th><td>${esc(usd(dm.ad_spend_usd))}</td><td></td></tr>
<tr><th scope="row">All-in cost per kept bet (agent + ads)</th><td>${esc(usd(dm.all_in_cost_per_kept_usd))}</td><td>${r.decided.keep} kept</td></tr></tbody></table>
${f.pairs ? `<h3>Did the demand test predict the built feature?</h3>
<table><thead><tr><th scope="col"></th><th scope="col">Built feature hit</th><th scope="col">Built feature missed</th></tr></thead><tbody>
<tr><th scope="row">Demand test hit</th><td>${f.demand_hit_build_hit}</td><td>${f.demand_hit_build_miss}</td></tr>
<tr><th scope="row">Demand test missed</th><td>${f.demand_miss_build_hit}</td><td>${f.demand_miss_build_miss}</td></tr></tbody></table>
<p class="note">Based on ${f.pairs} feature(s) built after a demand test. If hits don't predict hits, the ads are measuring the ad, not the feature.</p>` : ""}</section>`;
}

/** One entry per bet: the intent as written before building, then the as-built record. */
function catalog(r: Report, records: Record<string, string>): string {
  if (!r.rows.length) return "";
  const items = [...r.rows].sort((a, b) => a.title.localeCompare(b.title)).map((b) => {
    const state = b.decision ?? (b.outcome ? b.outcome.replace("_", " ") : b.status);
    const rec = records[b.id];
    const demand = b.stage === "demand";
    return `<details class="feature"><summary><span class="f-title">${b.origin === "retro" ? "↺ " : ""}${demand ? "Demand test: " : ""}${esc(b.title)}</span><span class="f-meta">${esc(state)} · ${esc(demand ? `${usd(b.ad_usd)} of ads` : usd(b.cost_usd))}${rec || demand ? "" : " · no record yet"}</span></summary>
${b.why ? `<p class="f-why"><span class="tag">${esc(b.evidence === "observed" ? "observed" : "assumed")}${b.sharpened ? " · sharpened" : ""}</span> ${esc(b.why)}</p>` : ""}
${demand ? `<p class="note">Ads only: nothing was built for this test.</p>` : rec ? `<div class="record">${recordToHtml(rec)}</div>` : `<p class="note">No feature record yet. Run <code>aikyu-bets doc ${esc(b.id)}</code>, or ask the skill to write one.</p>`}</details>`;
  }).join("\n");
  return `<section><h2>Feature catalogue</h2>
<p class="lede">What each feature was for, written before it was built, and what was actually built, written from the repo. ${r.records.written} of ${r.records.needed} shipped bet(s) have a record.</p>
${items}</section>`;
}

export function renderHtml(r: Report, opts: { version: string; title?: string; records?: Record<string, string> }): string {
  const n = `${r.resolved} resolved`;
  const v = r.vs_ai;
  const tiles = [
    tile("Hit rate", pct(r.hit_rate), n),
    tile("Brier score", r.brier == null ? "n/a" : String(r.brier), r.brier_base_rate_reference == null ? "lower is better" : `lower is better · ${r.brier_base_rate_reference} if you always said your hit rate`),
    tile("Overconfidence", r.overconfidence == null ? "n/a" : `${r.overconfidence > 0 ? "+" : ""}${Math.round(r.overconfidence * 100)} pts`, "mean prediction minus hit rate"),
    tile("Cost per kept bet", usd(r.cost_per_kept_bet_usd), `${usd(r.total_agent_cost_usd)} across ${r.bets} bet(s), ${r.decided.keep} kept`),
    tile("Spent on killed bets", usd(r.spend_on_killed_usd), `${r.decided.kill} killed`),
  ].join("");
  const vsAi = v.paired
    ? `<section><h2>You vs the AI</h2>
<p class="lede">On ${v.paired} resolved bet(s) an AI made its own forecast from the brief alone, without seeing yours. Lower Brier is better.</p>
<div class="tiles two">${tile("Your Brier", v.your_brier == null ? "n/a" : String(v.your_brier), `closer on ${v.you_closer} bet(s)`)}${tile("AI's Brier", v.ai_brier == null ? "n/a" : String(v.ai_brier), `closer on ${v.ai_closer} bet(s)${v.ties ? ` · ${v.ties} tie(s)` : ""}`)}</div>
${v.by_model.length > 1 ? tableView("AI Brier by model", ["Model", "Bets", "Brier"], v.by_model.map((m) => [m.model, m.n, m.brier ?? "n/a"])) : ""}
${v.paired < 10 ? `<p class="note">Fewer than 10 paired bets: too early to say who calls it better.</p>` : ""}</section>`
    : "";
  const d = r.review_discipline;
  const title = opts.title ?? "Track record";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>${esc(title)}</title>
<style>
.viz-root{color-scheme:light;--page:#f9f9f9;--surface-1:#ffffff;--text-primary:#191919;--text-secondary:#666666;--grid:#e7e7e7;--axis:#c2c2c2;--border:rgba(11,11,11,.10);--series-1:#257de0;--series-2:#f47230;--killed:#9c9c9c}
@media (prefers-color-scheme:dark){:root:where(:not([data-theme="light"])) .viz-root{color-scheme:dark;--page:#0b0b0b;--surface-1:#191919;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#303030;--axis:#474747;--border:rgba(255,255,255,.10);--series-1:#338ced;--series-2:#e76624;--killed:#666666}}
:root[data-theme="dark"] .viz-root{color-scheme:dark;--page:#0b0b0b;--surface-1:#191919;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#303030;--axis:#474747;--border:rgba(255,255,255,.10);--series-1:#338ced;--series-2:#e76624;--killed:#666666}
*{box-sizing:border-box}
body{margin:0}
.viz-root{background:var(--page);color:var(--text-primary);font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;min-height:100vh;padding:32px 16px}
main{max-width:800px;margin:0 auto}
h1{font-size:28px;margin:0 0 4px}
h2{font-size:18px;margin:0 0 4px}
.meta,.lede,.note,.side-note,.tile-note,.tile-label,footer{color:var(--text-secondary)}
.meta{margin:0 0 20px}
.banner{border:1px solid var(--border);background:var(--surface-1);border-radius:8px;padding:10px 14px;margin:0 0 20px}
section{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:20px;margin:0 0 16px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:0 0 16px}
.tiles.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.tile{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:14px}
.tile-label{font-size:13px}
.tile-value{font-size:28px;font-weight:600;line-height:1.2;margin:2px 0}
.tile-note{font-size:12px}
.legend{display:flex;flex-wrap:wrap;gap:16px;font-size:13px;color:var(--text-secondary);margin:8px 0}
.legend span{display:inline-flex;align-items:center;gap:6px}
.key{display:inline-block;width:10px;height:10px;border-radius:50%}
.key.you{background:var(--series-1)}.key.ai{background:var(--series-2)}
.key.outcome{width:6px;height:12px;border-radius:2px;background:var(--text-primary)}
.key.bar{width:14px;height:8px;border-radius:2px;background:var(--series-1)}.key.bar.killed{background:var(--killed)}
svg{width:100%;height:auto;display:block;overflow:visible}
svg text{font:12px system-ui,-apple-system,"Segoe UI",sans-serif;fill:var(--text-secondary)}
svg .row-label{fill:var(--text-primary);font-size:13px}
svg .row-outcome,svg .bar-value,svg .dot-label{font-size:12px;fill:var(--text-secondary);font-variant-numeric:tabular-nums}
svg .tick{font-variant-numeric:tabular-nums}
svg .axis-title{font-size:12px}
.grid{stroke:var(--grid);stroke-width:1}
.row-rule{stroke:var(--grid);stroke-width:1}
.diagonal{stroke:var(--axis);stroke-width:1}
.outcome-mark{fill:var(--text-primary)}
.you{fill:var(--series-1);stroke:var(--surface-1);stroke-width:2}
.ai{fill:var(--series-2);stroke:var(--surface-1);stroke-width:2}
.bar{fill:var(--series-1)}.bar.killed{fill:var(--killed)}
.track{fill:var(--grid)}
h3{font-size:15px;margin:16px 0 4px}
details.feature{border-top:1px solid var(--grid);padding:10px 0}
details.feature summary{cursor:pointer;display:flex;justify-content:space-between;gap:12px;list-style-position:outside}
.f-title{font-weight:600}.f-meta{color:var(--text-secondary);font-size:13px;white-space:nowrap}
.f-why{margin:8px 0}
.tag{display:inline-block;font-size:12px;border:1px solid var(--border);border-radius:999px;padding:0 8px;color:var(--text-secondary);margin-right:4px}
.record h4{font-size:14px;margin:14px 0 4px}
.record blockquote{margin:6px 0;padding:2px 12px;border-left:3px solid var(--axis);color:var(--text-primary)}
.record p,.record ul{margin:6px 0}
code{font:13px ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--page);border:1px solid var(--border);border-radius:4px;padding:0 4px}
.hit-area{fill:transparent}
.hit{cursor:default;outline:none}
.hit:hover .you,.hit:hover .ai,.hit:focus-visible .you,.hit:focus-visible .ai{r:8}
.hit:hover .bar,.hit:focus-visible .bar{opacity:.8}
.hit:focus-visible .hit-area{stroke:var(--text-primary);stroke-width:1}
.calib{display:grid;grid-template-columns:minmax(0,340px) 1fr;gap:16px;align-items:center}
@media (max-width:640px){.calib{grid-template-columns:1fr}}
.empty{color:var(--text-secondary);font-style:italic}
details.table-view{margin-top:10px;font-size:13px}
details.table-view summary{cursor:pointer;color:var(--text-secondary)}
table{border-collapse:collapse;width:100%;margin-top:8px;font-variant-numeric:tabular-nums}
caption{text-align:left;color:var(--text-secondary);padding-bottom:4px}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--grid)}
thead th{color:var(--text-secondary);font-weight:500}
.tooltip{position:fixed;pointer-events:none;background:var(--surface-1);color:var(--text-primary);border:1px solid var(--border);border-radius:8px;padding:6px 10px;font-size:13px;box-shadow:0 4px 16px rgba(0,0,0,.12);max-width:280px;display:none;z-index:10}
footer{font-size:13px;margin-top:24px}
</style>
</head>
<body>
<div class="viz-root">
<main>
<h1>${esc(title)}</h1>
<p class="meta">Generated ${esc(r.generated_on)}${r.filters.owner ? ` · owner ${esc(r.filters.owner)}` : ""}${r.filters.since ? ` · since ${esc(r.filters.since)}` : ""} · ${r.bets} bet(s), ${r.resolved} resolved, ${r.inconclusive} inconclusive</p>
${r.early_signal ? `<p class="banner">Fewer than 10 resolved bets: treat these as early signals, not a verdict.</p>` : ""}
<div class="tiles">${tiles}</div>
<section><h2>Every call, and what happened</h2>
<p class="lede">Each row is a resolved bet. The closer a dot sits to the dark mark, the better that forecast was.</p>
${forecastStrip(r.rows)}</section>
${vsAi}
${reasonsSection(r)}
${demandSection(r)}
<section><h2>Calibration</h2>
<p class="lede">When you said X%, how often did it hit?</p>
${calibrationChart(r)}</section>
<section><h2>What it cost</h2>
<p class="lede">Agent spend per bet, API-equivalent. On a subscription you pay a flat fee, not this.${r.unpriced_models.length ? ` Excludes models with no price entry: ${esc(r.unpriced_models.join(", "))}.` : ""}${r.retro.bets ? ` ↺ marks ${r.retro.bets} retro bet(s), backfilled for features that had already shipped; “+~” is an estimate for older work whose transcripts were gone, not included in the totals.` : ""}</p>
${costBars(r.rows)}${budgets(r)}${byWhom(r)}</section>
${catalog(r, opts.records ?? {})}
<section><h2>Discipline</h2>
<table><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Based on</th></tr></thead><tbody>
<tr><th scope="row">Reviews done within 7 days of the review date</th><td>${pct(d.share)}</td><td>${d.reviews} review(s)</td></tr>
<tr><th scope="row">Overdue now</th><td>${esc(d.overdue.length ? d.overdue.join(", ") : "none")}</td><td></td></tr>
<tr><th scope="row">Median days from review date to decision</th><td>${r.median_days_to_decision ?? "n/a"}</td><td>${r.decided.keep + r.decided.iterate + r.decided.kill} decision(s)</td></tr>
<tr><th scope="row">Decisions that matched the recommendation</th><td>${pct(r.decision_agreement.share)}</td><td>${r.decision_agreement.decisions} decision(s)</td></tr>
<tr><th scope="row">Shipped bets with a feature record</th><td>${r.records.needed ? `${r.records.written} of ${r.records.needed}` : "n/a"}</td><td>${esc(r.records.missing.length ? `missing: ${r.records.missing.join(", ")}` : "")}</td></tr>
</tbody></table>
<p class="note">High agreement is not automatically good: it can mean the rules were right, or that nobody pushed back.</p></section>
<footer>Made with aikyu-bets ${esc(opts.version)} from the files in .bets/. Brier score: mean of (prediction − outcome)², where outcome is 1 for a hit and 0 otherwise; always saying 50% scores 0.25. AI forecasts appear only after a bet's review is due. Calibration is informative only. It does not change any AIKyu AI-Q score.</footer>
</main>
<div class="tooltip" role="status" aria-live="polite"></div>
</div>
<script>
(function () {
  var tip = document.querySelector(".tooltip");
  function show(el, x, y) { tip.textContent = el.getAttribute("data-tip"); tip.style.display = "block"; tip.style.left = Math.min(x + 14, window.innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = (y + 14) + "px"; }
  function hide() { tip.style.display = "none"; }
  document.querySelectorAll("[data-tip]").forEach(function (el) {
    el.addEventListener("pointermove", function (e) { show(el, e.clientX, e.clientY); });
    el.addEventListener("pointerleave", hide);
    el.addEventListener("focus", function () { var b = el.getBoundingClientRect(); show(el, b.right, b.top); });
    el.addEventListener("blur", hide);
  });
})();
</script>
</body>
</html>
`;
}
