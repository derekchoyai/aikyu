// Before the agent runs `git commit`: refresh this session's cost file (.bets/effort/<session>.json)
// and stage it, so the session's agent cost is committed with the work. That matters most in cloud
// sessions, whose transcripts are deleted with the container.
//
// Only acts when the session counts toward a bet (it was claimed, linked, or is on the one bet's
// branch). Stages that one file and nothing else. Never blocks the commit, never fails the session.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { betsRoot, runCli } from "./cli.mjs";

const quiet = () => process.exit(0);
let raw, input;
try { raw = readFileSync(0, "utf8"); input = JSON.parse(raw); } catch { quiet(); }
const command = input?.tool_input?.command;
// `git commit`, also with options before the subcommand (git -C dir commit, git -c k=v commit).
const COMMIT = /\bgit(?:\s+(?:-[Cc]\s+\S+|--?[\w-]+(?:=\S+)?))*\s+commit\b/;
if (typeof command !== "string" || !COMMIT.test(command)) quiet();
const root = betsRoot(resolve(input.cwd ?? process.cwd()));
if (!root) quiet();
const r = runCli(["capture", "--hook", "--stage"], { cwd: root, input: raw });
if (r.status === 0 && r.stdout && r.stdout.trim()) process.stdout.write(r.stdout);
