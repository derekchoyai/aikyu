// Prints one line of context when a bet review is due or overdue. Reads files only: never
// scans transcripts, never writes, never fails the session. Silent when there is nothing due.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

let dir = resolve(process.cwd());
while (!existsSync(join(dir, ".bets"))) {
  const up = dirname(dir);
  if (up === dir) process.exit(0);
  dir = up;
}
const r = spawnSync("aikyu-bets", ["list", "--json"], { cwd: dir, encoding: "utf8", timeout: 8000, shell: process.platform === "win32" });
if (r.status !== 0) process.exit(0);
let bets;
try { bets = JSON.parse(r.stdout); } catch { process.exit(0); }
const due = bets.filter((b) => b.due || b.overdue);
if (!due.length) process.exit(0);
const list = due.map((b) => `${b.id} (review date ${b.review_date}${b.overdue ? ", overdue" : ""})`).join(", ");
console.log(`aikyu-bets: review due for ${list}. Mention this to the user once, briefly, and offer to run the review. Do not mention it again this session.`);
