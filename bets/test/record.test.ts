import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRecord, pathsIn, recordToHtml, templateRecord, type RecordFacts } from "../src/record/record.js";
import { recordFiles, similarBets, words } from "../src/record/lookup.js";
import { makeBet } from "./helpers.js";

const facts: RecordFacts = {
  task: "t", rules: [], sections: [], write_with: "aikyu-bets doc search --write <file.md>",
  bet: {
    id: "search", title: "Search", origin: "forward", status: "decided", owner: "sam", created_at: "2026-11-01T00:00:00Z", live_at: "2026-11-05", review_date: "2026-11-30",
    hypothesis: "People find cards faster with search.",
    reasoning: { why: "Support gets 30 'where is my card' tickets a week.", evidence: "observed", riskiest_assumption: "They'd type a name.", premortem: "Nobody notices the box.", sharpened: true },
    prediction: 0.6,
    primary_metric: { name: "search_users_7d", direction: "increase", threshold: 50, kill_threshold: 10 },
    guardrail: { name: "p75_ms", direction: "decrease", limit: 800, tolerance: null },
    window_days: 21, kill_rule: "Remove if search_users_7d is below 10 after 21 days with n >= 100.",
  },
  built: { units: [{ id: "branch:feat/search", title: "Search box", shipped_at: "2026-11-05", lines_changed: 212, pr: 41 }], commit_subjects: ["Add search index"], files: [{ path: "src/search.ts", status: "A" }, { path: "src/old.ts", status: "D" }], files_count: 2, lines_changed: 212 },
  cost: { measured_usd: 12.4, sessions: 3, active_minutes: 95, total_tokens: 1200000, unpriced_models: [], estimated: null },
  result: { latest_review: { at: "2026-11-30T10:00:00Z", outcome: "miss", recommendation: "kill" }, readings: [{ metric: "search_users_7d", value: 4, n: 300, baseline: null, method: "manual" }], notes: [], decision: { value: "kill", why: "Nobody searches.", by: "sam", at: "2026-11-30T11:00:00Z", reasoning_held: "wrong" } },
};
const none = () => false;

test("the template record passes its own checks and quotes intent verbatim", () => {
  const md = templateRecord(facts);
  assert.deepEqual(checkRecord(md, facts, none), []);
  assert.match(md, /> People find cards faster with search\./);
  assert.match(md, /> Support gets 30 'where is my card' tickets a week\./);
  assert.match(md, /`src\/old\.ts` \(removed\)/);
  assert.match(md, /Did the reason hold\? No/);
});

test("a record is refused for each kind of problem", () => {
  const good = templateRecord(facts);
  const cases: [string, string, RegExp][] = [
    ["missing section", good.replace("## What it cost", "## Cost"), /Missing the section "## What it cost"/],
    ["reworded hypothesis", good.replace("> People find cards faster with search.", "> Search helps people."), /hypothesis word for word/],
    ["reworded why", good.replace("> Support gets 30 'where is my card' tickets a week.", "> Lots of tickets."), /owner's why word for word/],
    ["unknown file", good + "\nAlso touched `src/ghost.ts`.\n", /src\/ghost\.ts/],
    ["invented number", good + "\nIt cost $99.00 in the end.\n", /not in the facts: \$99\.00/],
    ["too long", good + "\nword".repeat(500), /Too long/],
  ];
  for (const [name, md, re] of cases) assert.match(checkRecord(md, facts, none).join("\n"), re, name);
  // A file that exists in the repo is fine even if this feature didn't change it.
  assert.deepEqual(checkRecord(good + "\nIt calls `src/db.ts`.\n", facts, (p) => p === "src/db.ts"), []);
});

test("paths are backticked spans with a slash or an extension; commands and units are not", () => {
  assert.deepEqual(pathsIn("Edit `src/a.ts`, `README.md`, run `aikyu-bets doc x`, see `branch:feat/x` and `useState`."), ["src/a.ts", "README.md"]);
});

test("record HTML escapes everything before adding a few safe tags", () => {
  const html = recordToHtml("# T\n\n## What it's for\n\n> <script>alert(1)</script>\n\n- **bold** and `code`\n\n<img src=x onerror=alert(1)>\n");
  assert.doesNotMatch(html, /<script>|<img/);
  assert.match(html, /<blockquote>&lt;script&gt;alert\(1\)&lt;\/script&gt;<\/blockquote>/);
  assert.match(html, /<li><strong>bold<\/strong> and <code>code<\/code><\/li>/);
  assert.match(html, /<h4>What it&#39;s for<\/h4>/);
});

test("a record's files come from its front matter, or else only from \"What was built\"", () => {
  const body = "# T\n\n## What it's for\n\nIt calls `src/db.ts`.\n\n## What was built\n\n- `src/search.ts` (added)\n\n## What it cost\n\nSee `src/db.ts`.\n";
  assert.deepEqual(recordFiles(body), ["src/search.ts"]);
  assert.deepEqual(recordFiles(`---\nbet: x\nfiles:\n  - src/a.ts\n  - src/b.ts\n---\n\n${body}`), ["src/a.ts", "src/b.ts"]);
});

test("similar bets: shared words, weighted by rarity", () => {
  assert.deepEqual([...words("The Cards are opened, and confetti plays! 2026")], ["card", "opened", "confetti", "play"]);
  const bets = [
    makeBet({ id: "confetti", title: "Confetti when a card is opened", hypothesis: "A celebration animation makes people reply." }),
    makeBet({ id: "dark", title: "Dark mode for cards", hypothesis: "Dark mode raises evening use." }),
    makeBet({ id: "remind", title: "Birthday reminders for cards", hypothesis: "A nudge means more cards." }),
  ];
  // N = 3. "card" is in all three: log(1 + 3/3) = 0.69, under the 1.5 floor alone.
  // "celebration" and "animation" are in one each: 2 × log(1 + 3/1) = 2.77, plus card = 3.47.
  const r = similarBets("A celebration animation on each card", bets);
  assert.deepEqual(r.map((x) => [x.bet.id, x.score, x.shared]), [["confetti", 3.47, ["celebration", "animation", "card"]]]);
  assert.deepEqual(similarBets("cards", bets), []);
});
