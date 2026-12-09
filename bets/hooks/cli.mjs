// How the hooks run the CLI: the plugin's own bundled copy (cli/aikyu-bets.mjs, same version as
// these hooks, needs no install), or else an `aikyu-bets` on PATH.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const PLUGIN_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const CLI_DIR = join(PLUGIN_ROOT, "cli");
export const BUNDLE = join(CLI_DIR, "aikyu-bets.mjs");

export function runCli(args, opts = {}) {
  const o = { encoding: "utf8", timeout: 8000, ...opts };
  if (existsSync(BUNDLE)) return spawnSync(process.execPath, [BUNDLE, ...args], o);
  return spawnSync("aikyu-bets", args, { ...o, shell: process.platform === "win32" });
}

/** Walk up from dir to the folder holding .bets/, or null. */
export function betsRoot(dir) {
  let d = dir;
  while (!existsSync(join(d, ".bets"))) {
    const up = dirname(d);
    if (up === d) return null;
    d = up;
  }
  return d;
}
