// Builds cli/aikyu-bets.mjs: the whole CLI in one file, with its dependency included, so the
// plugin's hooks and skill work where nothing was installed (cloud sessions). Run by `npm run build`.
// Commit the result: CI fails if it is out of date with src/.
import { build } from "esbuild";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
await build({
  entryPoints: [join(root, "src", "cli.ts")],
  outfile: join(root, "cli", "aikyu-bets.mjs"),
  absWorkingDir: root, // same output from any directory, so CI can compare it
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  legalComments: "inline",
  // yaml is CommonJS and requires node built-ins; give the ES module bundle a require().
  banner: { js: '// Generated from src/ by scripts/bundle.mjs (npm run build). Do not edit.\nimport { createRequire as __aikyuRequire } from "node:module";\nconst require = __aikyuRequire(import.meta.url);' },
  logLevel: "warning",
});
