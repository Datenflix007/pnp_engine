#!/usr/bin/env sh
# PNP ENGINE – Quickstart für macOS und Linux
set -e
cd "$(dirname "$0")"
command -v node >/dev/null 2>&1 || { echo "Node.js 22.22+ fehlt: https://nodejs.org"; exit 1; }
corepack enable >/dev/null 2>&1 || true
corepack pnpm install --frozen-lockfile
corepack pnpm run build
exec corepack pnpm --filter @pnp-engine/server run start
