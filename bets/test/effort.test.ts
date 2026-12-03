import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import YAML from "yaml";
import { ClaudeCodeSource, dedupe, listTranscripts, parseLine } from "../src/effort/claude-code.js";
import { activeMinutes, attribute, callCost, mergeSnapshot, sessionEfforts, totals } from "../src/effort/rollup.js";
import { validatePricing } from "../src/model/validate.js";
import { FIX, makeBet } from "./helpers.js";

const pricing = validatePricing(YAML.parse(readFileSync(join(FIX, "pricing.test.yaml"), "utf8")));
const load = () => new ClaudeCodeSource(join(FIX, "transcripts"), null).calls();

test("discovery recurses into subagent folders", () => {
  const files = listTranscripts(join(FIX, "transcripts"));
  assert.ok(files.some((f) => f.endsWith("subagents/agent-1.jsonl")));
  assert.equal(files.length, 8);
});

test("a response written over several lines is counted once", async () => {
  const calls = await load();
  assert.equal(calls.filter((c) => c.key === "m1").length, 1);
  assert.equal(calls.length, 11); // m1..m11, malformed line skipped
});

test("dedupe keeps the larger copy and the earliest time", () => {
  const base = parseLine(JSON.stringify({ type: "assistant", timestamp: "2026-11-02T10:00:05Z", sessionId: "s", message: { id: "k", model: "m", usage: { input_tokens: 1, output_tokens: 5 } } }))!;
  const partial = { ...base, output: 2, ts: base.ts - 5000 };
  const [one] = dedupe([partial, base]);
  assert.equal(one!.output, 5);
  assert.equal(one!.ts, base.ts - 5000);
});

test("attribution: linked branch, inside repo, inside time window only", async () => {
  const mine = attribute(await load(), makeBet({ decided_at: null }), ["/repo/app"], Date.parse("2026-12-01T00:00:00Z"));
  assert.deepEqual(mine.map((c) => c.key).sort(), ["m1", "m2", "m3", "m4", "m5", "m6"]);
});

test("main and HEAD are never auto-attributed, even if linked", async () => {
  const bet = makeBet({ links: { branches: ["main", "HEAD"], sessions: [], flag: null, experiment: null, follows: null } });
  assert.equal(attribute(await load(), bet, ["/repo/app"]).length, 0);
});

test("a manually linked session counts whatever its branch", async () => {
  const bet = makeBet({ links: { branches: [], sessions: ["s3"], flag: null, experiment: null, follows: null } });
  assert.deepEqual(attribute(await load(), bet, ["/repo/app"]).map((c) => c.key), ["m7"]);
});

test("cost, tokens and active time match the hand-computed fixture to the cent", async () => {
  const mine = attribute(await load(), makeBet(), ["/repo/app"], Date.parse("2026-12-01T00:00:00Z"));
  const t = totals(sessionEfforts(mine, pricing, 5));
  assert.equal(t.cost_usd, 0.5566);
  assert.equal(t.cost_usd.toFixed(2), "0.56");
  assert.deepEqual(t.unpriced_models, ["model-unpriced"]);
  assert.equal(t.active_minutes, 6);
  assert.equal(t.sessions, 2);
  assert.equal(t.calls, 6);
  assert.equal(t.input_tokens, 1000 + 500 + 100 + 100);
  assert.equal(t.output_tokens, 2000 + 1000 + 4000 + 500 + 100 + 1000);
  assert.equal(t.cache_write_tokens, 100000 + 10000);
  assert.equal(t.cache_read_tokens, 300000);
});

test("1-hour and 5-minute cache writes are priced separately", () => {
  const c = { key: "k", session: "s", ts: 0, cwd: "", branch: null, sidechain: false, model: "model-a", speed: null, input: 0, output: 0, cache_write_5m: 1_000_000, cache_write_1h: 1_000_000, cache_read: 0 };
  assert.equal(callCost(pricing, c), 5);
});

test("fast mode without fast prices is unpriced, not guessed", () => {
  const c = { key: "k", session: "s", ts: 0, cwd: "", branch: null, sidechain: false, model: "model-a", speed: "fast", input: 10, output: 0, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0 };
  assert.equal(callCost(pricing, c), null);
  const withFast = { ...pricing, models: { "model-a": { ...pricing.models["model-a"]!, fast: { input: 2 } } } };
  assert.equal(callCost(withFast, c), 0.00002);
});

test("prefix price keys match, longest prefix wins", () => {
  const p = { as_of: "x", currency: "USD", models: { "claude-*": { input: 1, output: 1, cache_write_5m: 1, cache_write_1h: 1, cache_read: 1 }, "claude-opus-*": { input: 9, output: 1, cache_write_5m: 1, cache_write_1h: 1, cache_read: 1 } } };
  const c = { key: "k", session: "s", ts: 0, cwd: "", branch: null, sidechain: false, model: "claude-opus-9", speed: null, input: 1_000_000, output: 0, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0 };
  assert.equal(callCost(p, c), 9);
});

test("active time ignores gaps over the idle limit", () => {
  const at = (s: string, min: number) => ({ key: `${s}${min}`, session: s, ts: min * 60_000, cwd: "", branch: null, sidechain: false, model: "m", speed: null, input: 0, output: 0, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0 });
  assert.equal(activeMinutes([at("a", 0), at("a", 5), at("a", 11), at("b", 0), at("b", 1)], 5), 6);
});

test("the effort snapshot survives a transcript being deleted", () => {
  const s = (calls: number) => ({ calls, input_tokens: 0, output_tokens: 0, cache_write_tokens: 0, cache_read_tokens: 0, cost_usd: calls, active_minutes: 0, first: "", last: "", models: [], unpriced_models: [] });
  const stored = { old: s(10), grows: s(1) };
  const { sessions, changed } = mergeSnapshot(stored, { grows: s(3) });
  assert.equal(changed, true);
  assert.equal(sessions.old!.calls, 10);
  assert.equal(sessions.grows!.calls, 3);
  assert.equal(mergeSnapshot(sessions, { grows: s(2) }).sessions.grows!.calls, 3);
});
