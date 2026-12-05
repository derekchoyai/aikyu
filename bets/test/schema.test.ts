import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import YAML from "yaml";
import { validateBet, validatePolicy, ValidationError } from "../src/model/validate.js";
import { PKG, makeBet } from "./helpers.js";

const require = createRequire(import.meta.url);
const Ajv2020 = require("ajv/dist/2020").default;
const ajv = new Ajv2020({ allErrors: true, strict: false });
for (const f of readdirSync(join(PKG, "schema"))) ajv.addSchema(JSON.parse(readFileSync(join(PKG, "schema", f), "utf8")), f);
const schemaOk = (name: string, data: unknown) => ajv.validate(name, data) as boolean;

const plain = (b: unknown) => JSON.parse(JSON.stringify(b));

test("a valid bet passes both the JSON Schema and the code validator", () => {
  const b = plain(makeBet());
  assert.equal(schemaOk("bet.schema.json", b), true, JSON.stringify(ajv.errors));
  assert.doesNotThrow(() => validateBet(b));
});

test("a bet with a sealed AI forecast is valid in both validators", () => {
  const b = plain(makeBet({ ai_prediction: { p: 0.4, model: "claude-opus-5-5", rationale: "Most ideas miss.", at: "2026-11-01T00:00:00Z" } }));
  assert.equal(schemaOk("bet.schema.json", b), true, JSON.stringify(ajv.errors));
  assert.doesNotThrow(() => validateBet(b));
});

const RETRO = { units: ["branch:feat/x"], shipped_at: "2026-06-01", lines_changed: 120, ai_marked: true, estimate: null };

test("a retro bet (no prediction) is valid in both validators", () => {
  const b = plain(makeBet({ origin: "retro", prediction: null, retro: RETRO }));
  assert.equal(schemaOk("bet.schema.json", b), true, JSON.stringify(ajv.errors));
  assert.doesNotThrow(() => validateBet(b));
});

test("an older bet file without origin still loads as a forward bet", () => {
  const b = plain(makeBet());
  delete b.origin; delete b.retro;
  assert.equal(schemaOk("bet.schema.json", b), true, JSON.stringify(ajv.errors));
  assert.equal(validateBet(b).origin, "forward");
});

const REASONING = { why: "Support gets these tickets weekly.", evidence: "observed", riskiest_assumption: null, premortem: "Nobody notices.", sharpened: true, ai_challenges: ["Most search boxes go unused."] };

test("a bet with reasoning, a reasoning check and a feature record is valid in both validators", () => {
  const b = plain(makeBet({ reasoning: REASONING as any, feature_record: { file: ".bets/features/x.md", updated_at: "2026-12-01T00:00:00Z", source: "skill" } }));
  b.decision = { value: "keep", why: "w", by: "d", at: "2026-12-01T00:00:00Z", human_hours: null, recommendation: "keep", reasoning_held: "partly" };
  assert.equal(schemaOk("bet.schema.json", b), true, JSON.stringify(ajv.errors));
  assert.doesNotThrow(() => validateBet(b));
});

const broken: [string, (b: any) => void, RegExp][] = [
  ["reasoning with an unknown evidence kind", (b) => (b.reasoning = { ...REASONING, evidence: "vibes" }), /reasoning\.evidence/],
  ["reasoning with an empty why", (b) => (b.reasoning = { ...REASONING, why: " " }), /reasoning\.why/],
  ["more than 5 AI challenges", (b) => (b.reasoning = { ...REASONING, ai_challenges: ["1", "2", "3", "4", "5", "6"] }), /ai_challenges/],
  ["unknown reasoning check", (b) => (b.decision = { value: "keep", why: "w", by: "d", at: "x", reasoning_held: "maybe" }), /reasoning_held/],
  ["forward bet without a prediction", (b) => (b.prediction = null), /prediction/],
  ["retro bet with a prediction", (b) => Object.assign(b, { origin: "retro", retro: RETRO, prediction: 0.6 }), /retro bet has no prediction/],
  ["retro bet with an AI forecast", (b) => Object.assign(b, { origin: "retro", retro: RETRO, prediction: null, ai_prediction: { p: 0.4, model: "m", at: "x" } }), /no AI forecast/],
  ["retro bet without its units", (b) => Object.assign(b, { origin: "retro", prediction: null, retro: null }), /retro/],
  ["unknown origin", (b) => (b.origin = "sideways"), /origin/],
  ["AI forecast out of range", (b) => (b.ai_prediction = { p: 1, model: "m", at: "x" }), /ai_prediction\.p/],
  ["AI forecast without a model", (b) => (b.ai_prediction = { p: 0.5, at: "x" }), /ai_prediction\.model/],
  ["prediction above 0.95", (b) => (b.prediction = 0.99), /prediction/],
  ["prediction below 0.05", (b) => (b.prediction = 0), /prediction/],
  ["no guardrail", (b) => delete b.guardrail, /guardrail/],
  ["guardrail with neither limit nor tolerance", (b) => delete b.guardrail.limit, /limit|tolerance/],
  ["no kill threshold", (b) => delete b.primary_metric.kill_threshold, /kill_threshold/],
  ["no review date", (b) => delete b.review_date, /review_date/],
  ["bad review date", (b) => (b.review_date = "next week"), /review_date/],
  ["bad id", (b) => (b.id = "Has Spaces"), /id/],
  ["unknown status", (b) => (b.status = "shipped"), /status/],
  ["unknown method", (b) => (b.evidence = [{ metric: "conv", value: 1, n: 1, method: "vibes", window: { from: "2026-01-01", to: "2026-01-02" }, caveats: [], source: "x", fetched_at: "x" }]), /method/],
];

for (const [name, mutate, field] of broken) {
  test(`both validators reject: ${name}`, () => {
    const b = plain(makeBet());
    mutate(b);
    assert.equal(schemaOk("bet.schema.json", b), false, "JSON Schema accepted it");
    assert.throws(() => validateBet(b), (e: unknown) => e instanceof ValidationError && field.test(e.message));
  });
}

test("the shipped templates are valid", () => {
  const policy = YAML.parse(readFileSync(join(PKG, "templates", "policy.yaml"), "utf8"));
  assert.equal(schemaOk("policy.schema.json", policy), true);
  assert.equal(validatePolicy(policy).never_test.length, 2);
  assert.equal(schemaOk("config.schema.json", YAML.parse(readFileSync(join(PKG, "templates", "config.yaml"), "utf8"))), true);
  assert.equal(schemaOk("pricing.schema.json", YAML.parse(readFileSync(join(PKG, "templates", "pricing.example.yaml"), "utf8"))), true, JSON.stringify(ajv.errors));
});

test("the demo bets are valid", () => {
  const dir = join(PKG, "examples", "demo", ".bets", "bets");
  for (const f of readdirSync(dir)) {
    const b = YAML.parse(readFileSync(join(dir, f), "utf8"));
    assert.equal(schemaOk("bet.schema.json", b), true, `${f}: ${JSON.stringify(ajv.errors)}`);
    assert.doesNotThrow(() => validateBet(b, f));
  }
});
