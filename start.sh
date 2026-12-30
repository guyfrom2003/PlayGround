#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-3000}"
BUILD_DIR="$PROJECT_DIR/dist"
WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

cd "$PROJECT_DIR"

log_time() {
  local label="$1"
  shift
  echo "[start] $label"
  /usr/bin/time -p "$@"
}

mkdir -p "$BUILD_DIR" "$WEB_DIR"

log_time "validate static source" test -f "$PROJECT_DIR/index.html"
log_time "copy static output" bash -c 'cp -f "$1/index.html" "$2/index.html"' _ "$PROJECT_DIR" "$BUILD_DIR"

log_time "validate built output" test -f "$BUILD_DIR/index.html"
/usr/bin/printf '{"project":"%s","directory":"%s"}\n' "$PROJECT_DIR" "$BUILD_DIR" > "$WEB_DIR/deployment-output.json"

log_time "start foreground server" python3 -m http.server "$PORT" --directory "$BUILD_DIR" --bind 0.0.0.0
