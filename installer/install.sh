#!/usr/bin/env bash
# All-in-One Workspace — one-command Unix installer.
set -euo pipefail
engine_url='https://raw.githubusercontent.com/Zhivixa/All-in-One-Workspace/e6b1a10c552733dfeab080908d284450d0c068bd/installer/configuration-bootstrap.mjs'
for name in GH_TOKEN GITHUB_TOKEN GH_ENTERPRISE_TOKEN GHE_TOKEN GH_DEBUG; do
  if [[ -n "${!name:-}" ]]; then echo "Remove $name from this session before installation." >&2; exit 1; fi
done
tool_ok() {
  local name="$1" major="$2" minor="$3" version
  command -v "$name" >/dev/null 2>&1 || return 1
  version="$("$name" --version 2>/dev/null)" || return 1
  [[ "$version" =~ ([0-9]+)\.([0-9]+)\.[0-9]+ ]] || return 1
  (( 10#${BASH_REMATCH[1]} > major || (10#${BASH_REMATCH[1]} == major && 10#${BASH_REMATCH[2]} >= minor) ))
}
install_tool() {
  local name="$1" package="$2" major="$3" minor="$4" answer
  if tool_ok "$name" "$major" "$minor"; then echo "[OK] $name"; return; fi
  echo "$name is missing or too old. The installer needs this prerequisite to continue."
  echo "  Y = Install/update via the local package manager. N = Stop without continuing installation."
  read -r -p "  Your choice (Y/N; Enter = No, default): " answer
  case "$answer" in y|Y|yes|YES) ;; *) echo 'Prerequisite installation declined.' >&2; exit 1;; esac
  if command -v brew >/dev/null 2>&1; then
    if brew list --versions "$package" >/dev/null 2>&1; then brew upgrade "$package"; else brew install "$package"; fi
  else
    local -a elevate=()
    if [[ "$(id -u)" != 0 ]]; then
      command -v sudo >/dev/null 2>&1 || { echo 'Package installation requires sudo or an administrator.' >&2; exit 1; }
      elevate=(sudo)
    fi
    if command -v apt-get >/dev/null 2>&1; then
      "${elevate[@]}" apt-get update
      "${elevate[@]}" apt-get install -y "$package"
    elif command -v dnf >/dev/null 2>&1; then
      "${elevate[@]}" dnf install -y "$package"
    else
      echo "No supported package manager detected. Install $name from its official source and rerun." >&2; exit 1
    fi
  fi
  hash -r
  tool_ok "$name" "$major" "$minor" || { echo "$name is still too old or missing. Use a supported release from its official source and rerun." >&2; exit 1; }
  echo "[OK] $name"
}
echo 'All-in-One Workspace | Checking prerequisites'
command -v curl >/dev/null 2>&1 || { echo 'curl is required for the initial download.' >&2; exit 1; }
node_package=nodejs
if command -v brew >/dev/null 2>&1; then node_package=node; fi
install_tool node "$node_package" 20 0
install_tool gh gh 2 65
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
curl --fail --location --silent --show-error "$engine_url" --output "$work/bootstrap.mjs"
node "$work/bootstrap.mjs" "$@"
