// Before the agent edits a file that a feature record lists, tells it once per session what that
// feature is for, what it's judged on and what was decided. Never blocks the edit, never asks
// for permission, never fails the session: any problem means silence.
//
// Cheap on purpose, because it runs before every edit: it only calls the CLI when some record
// under .bets/features/ mentions the file's path.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";

const quiet = () => process.exit(0);
let input;
try { input = JSON.parse(readFileSync(0, "utf8")); } catch { quiet(); }
const given = input?.tool_input?.file_path ?? input?.tool_input?.notebook_path;
if (typeof given !== "string" || !given) quiet();
const file = isAbsolute(given) ? given : resolve(input.cwd ?? process.cwd(), given);

let root = dirname(file);
while (!existsSync(join(root, ".bets"))) {
  const up = dirname(root);
  if (up === root) quiet();
  root = up;
}
const rel = relative(root, file).split("\\").join("/");
const features = join(root, ".bets", "features");
let mentioned = false;
try {
  for (const f of readdirSync(features)) if (f.endsWith(".md") && readFileSync(join(features, f), "utf8").includes(rel)) { mentioned = true; break; }
} catch { quiet(); }
if (!mentioned) quiet();

// Once per feature per session.
const seenDir = join(process.env.AIKYU_HOME ?? join(homedir(), ".aikyu"), "bets-cache", "hook-seen");
const session = String(input.session_id ?? "none").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 80) || "none";
const seenFile = join(seenDir, `${session}.json`);
let seen = [];
try { seen = JSON.parse(readFileSync(seenFile, "utf8")); } catch { /* first time this session */ }

const args = ["context", rel, "--json", ...(seen.length ? ["--skip", seen.join(",")] : [])];
const r = spawnSync("aikyu-bets", args, { cwd: root, encoding: "utf8", timeout: 8000, shell: process.platform === "win32" });
if (r.status !== 0) quiet();
let out;
try { out = JSON.parse(r.stdout); } catch { quiet(); }
if (!out?.note) quiet();

try {
  mkdirSync(seenDir, { recursive: true });
  writeFileSync(seenFile, JSON.stringify([...seen, ...out.bets]));
  const week = Date.now() - 7 * 86_400_000;
  for (const f of readdirSync(seenDir)) { const p = join(seenDir, f); if (statSync(p).mtimeMs < week) unlinkSync(p); }
} catch { /* worst case the note shows again */ }

console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: `aikyu-bets feature record:\n\n${out.note}` } }));
