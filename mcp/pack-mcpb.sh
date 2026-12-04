#!/bin/bash
# Build and pack the AIKyu MCP server as a one-click .mcpb desktop bundle.
# Handles the symlinked aikyu-sdk file: dependency (a zip can't follow the symlink,
# so we dereference it into a real copy with the built dist before packing).
set -e
cd "$(dirname "$0")"

echo "→ installing deps + building (SDK then MCP)…"
npm install --silent
npm run build

echo "→ pruning to runtime deps…"
npm prune --omit=dev --silent

echo "→ dereferencing aikyu-sdk symlink into the bundle…"
if [ -L node_modules/aikyu-sdk ]; then
  rm node_modules/aikyu-sdk
fi
rm -rf node_modules/aikyu-sdk
mkdir -p node_modules/aikyu-sdk
cp -R ../sdk/typescript/dist node_modules/aikyu-sdk/dist
cp ../sdk/typescript/package.json node_modules/aikyu-sdk/package.json

echo "→ packing aikyu.mcpb…"
npx -y @anthropic-ai/mcpb@latest pack . aikyu.mcpb

echo "→ restoring dev symlink for local development…"
rm -rf node_modules/aikyu-sdk
npm install --silent

echo "✅ built aikyu.mcpb"
