#!/usr/bin/env sh
# PNP ENGINE – Quickstart für macOS und Linux
set -e
cd "$(dirname "$0")"
command -v node >/dev/null 2>&1 || { echo "Node.js 22.22+ fehlt: https://nodejs.org"; exit 1; }
# Die Projektskripte rufen intern „pnpm“ auf; notfalls über einen Corepack-Shim.
if ! command -v pnpm >/dev/null 2>&1; then
  mkdir -p .tools
  printf '#!/usr/bin/env sh\nexec corepack pnpm "$@"\n' > .tools/pnpm
  chmod +x .tools/pnpm
  PATH="$(pwd)/.tools:$PATH"
  export PATH
fi
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
pnpm install --frozen-lockfile
pnpm run build
exec pnpm --filter @pnp-engine/server run start
