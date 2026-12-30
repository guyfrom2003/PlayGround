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

run_timed "change to project directory" cd "$PROJECT_DIR"
run_timed "validate npm project and lockfile" test -f "$PROJECT_DIR/package.json" "$PROJECT_DIR/package-lock.json"
run_timed "install locked dependencies" npm ci
run_timed "build production application" npm run build
run_timed "validate built application entry" test -s "$BUILD_DIR/index.html"
run_timed "create worker metadata directory" mkdir -p "$WEB_DIR"
run_timed "write deployment metadata" node --input-type=module -e '
  import { mkdirSync, writeFileSync } from "node:fs";
  const [project, directory, output] = process.argv.slice(1);
  mkdirSync(new URL(".", `file://${output}`), { recursive: true });
  writeFileSync(output, `${JSON.stringify({ project, directory })}\n`);
' "$PROJECT_DIR" "$BUILD_DIR" "$WEB_DIR/deployment-output.json"
run_timed "serve built application in foreground on port $PORT" "$PROJECT_DIR/node_modules/.bin/vite" preview --host 0.0.0.0 --port "$PORT" --strictPort
