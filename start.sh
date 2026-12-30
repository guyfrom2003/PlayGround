#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

run_timed() {
  local label="$1"
  shift
  echo "[start] $label"
  /usr/bin/time -p "$@"
}

run_timed "verify project directory" bash -c 'cd "$1" && pwd' _ "$PROJECT_DIR"
cd "$PROJECT_DIR"
run_timed "validate npm manifest and lockfile" bash -c 'test -s "$1" && test -s "$2"' _ "$PROJECT_DIR/package.json" "$PROJECT_DIR/package-lock.json"
run_timed "install locked dependencies" npm ci

build_needed=false
if [[ ! -s "$BUILD_DIR/index.html" ]]; then
  build_needed=true
else
  for input in "$PROJECT_DIR/index.html" "$PROJECT_DIR/package.json" "$PROJECT_DIR/package-lock.json" "$PROJECT_DIR/vite.config.js"; do
    if [[ "$input" -nt "$BUILD_DIR/index.html" ]]; then
      build_needed=true
      break
    fi
  done
  if [[ "$build_needed" == false ]] && find "$PROJECT_DIR/src" -type f -newer "$BUILD_DIR/index.html" -print -quit | grep -q .; then
    build_needed=true
  fi
fi
if [[ "$build_needed" == true ]]; then
  run_timed "build production application" npm run build
else
  echo "[start] production build is current; skipping build"
fi
run_timed "validate built application entry" test -s "$BUILD_DIR/index.html"
run_timed "create worker metadata directory" mkdir -p "$WEB_DIR"
run_timed "write deployment metadata" node --input-type=module -e '
  import { writeFileSync } from "node:fs";
  const [project, directory, output] = process.argv.slice(1);
  writeFileSync(output, `${JSON.stringify({ project, directory })}\n`);
' "$PROJECT_DIR" "$BUILD_DIR" "$WEB_DIR/deployment-output.json"
run_timed "serve built application in foreground on port $PORT" "$PROJECT_DIR/node_modules/.bin/vite" preview --host 0.0.0.0 --port "$PORT" --strictPort
