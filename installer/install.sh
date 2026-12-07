#!/usr/bin/env bash
set -euo pipefail
command -v node >/dev/null 2>&1 || { echo 'Install Node.js 20+ first.' >&2; exit 1; }
script_dir="$(cd -- "$(dirname -- "$0")" && pwd)"
test -f "$script_dir/bootstrap.mjs" || { echo 'Download bootstrap.mjs from the same reviewed revision beside install.sh.' >&2; exit 1; }
exec node "$script_dir/bootstrap.mjs" "$@"
