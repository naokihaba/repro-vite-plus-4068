#!/usr/bin/env bash
# Usage: ./reproduce.sh [version]
#        ./reproduce.sh local <path to a built vite-plus checkout>
# Exit code: 0 = reproduced, 2 = not reproduced, 1 = another failure
set -euo pipefail

target="${1:-1.11.1}"
root="$(cd "$(dirname "$0")" && pwd)"
# Outside this repository: Oxlint and Oxfmt obey the .gitignore of parent directories.
work="/tmp/repro-vite-plus-4068"
project="$work/$target"
wrapper=()
version="$target"

if [ "$target" = local ]; then
  checkout="$(cd "${2:?Give the path to a built vite-plus checkout}" && pwd)"
  version="$(node -p 'require(process.argv[1]).version' "$checkout/packages/cli/package.json")"
  # Serves the checkout as vite-plus@<version>, with separate package manager caches.
  wrapper=(node "$checkout/packages/tools/src/local-npm-registry.ts" --pack --)
fi

if [ -e "$project" ]; then
  echo "$project exists. Move it to the trash first: trash '$project'" >&2
  exit 1
fi
mkdir -p "$work"
cp -R "$root/fixture" "$project"
cd -P "$project"

echo "=== before: pnpm install, eslint src ==="
pnpm install --ignore-workspace --ignore-scripts
pnpm exec eslint src
echo "eslint: 0 problems"

echo "=== vp migrate (vite-plus@$version, $target) ==="
${wrapper[@]+"${wrapper[@]}"} pnpm dlx --package="vite-plus@$version" \
  vp migrate --no-interactive --no-hooks --no-agent --no-editor

echo "=== after ==="
node "$root/check.mjs" "$PWD"
