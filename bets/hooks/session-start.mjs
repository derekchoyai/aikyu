// At session start:
//  - Where `aikyu-bets` isn't installed (cloud sessions), put the plugin's bundled copy on PATH for
//    the session's commands, through CLAUDE_ENV_FILE. Silent.
//  - On a fresh start in a repo with .bets/, mention a due or overdue bet review once.
// Reads files only: never scans transcripts, never fails the session. Silent when there's nothing to say.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { delimiter, join, resolve } from "node:path";
import { CLI_DIR, BUNDLE, betsRoot, runCli } from "./cli.mjs";

let input = {};
try { input = JSON.parse(readFileSync(0, "utf8")); } catch { /* older Claude Code, or run by hand */ }
const lines = [];

const onPath = (process.env.PATH ?? "").split(delimiter).some((d) => d && (existsSync(join(d, "aikyu-bets")) || existsSync(join(d, "aikyu-bets.cmd"))));
let reachable = onPath;
if (!onPath && existsSync(BUNDLE) && process.platform !== "win32" && process.env.CLAUDE_ENV_FILE) {
  try { appendFileSync(process.env.CLAUDE_ENV_FILE, `export PATH="$PATH:${CLI_DIR}"\n`); reachable = true; } catch { /* fall back to the note below */ }
}

const root = betsRoot(resolve(input.cwd ?? process.cwd()));
if (root) {
  if (!reachable && existsSync(BUNDLE)) lines.push(`aikyu-bets isn't on PATH in this session. Run it as: node "${BUNDLE}" <command>`);
  if ((input.source ?? "startup") === "startup") {
    const r = runCli(["list", "--json"], { cwd: root });
    let bets = [];
    try { if (r.status === 0) bets = JSON.parse(r.stdout); } catch { /* say nothing */ }
    const due = bets.filter((b) => b.due || b.overdue);
    if (due.length) {
      const list = due.map((b) => `${b.id} (review date ${b.review_date}${b.overdue ? ", overdue" : ""})`).join(", ");
      lines.push(`aikyu-bets: review due for ${list}. Mention this to the user once, briefly, and offer to run the review. Do not mention it again this session.`);
    }
  }
}
if (lines.length) console.log(lines.join("\n"));
