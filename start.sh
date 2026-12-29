#!/usr/bin/env bash
set -euo pipefail

run() { /usr/bin/time -p "$@"; }
PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
STATIC_DIR="$PROJECT_DIR/dist"
DEPLOYMENT_FILE="/home/runner/work/_temp/omgithub-web/deployment-output.json"

# Install and build package-based projects when present. This project is plain static HTML,
# so its build step is copying the authored public assets into the deployable dist directory.
if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    run npm ci --no-audit --no-fund
  else
    run npm install --no-audit --no-fund
  fi
  if run node -e "process.exit(require('./package.json').scripts?.build ? 0 : 1)"; then
    run npm run build
    if [[ -d "$PROJECT_DIR/dist" ]]; then STATIC_DIR="$PROJECT_DIR/dist"; fi
  fi
else
  run test -f "$PROJECT_DIR/public/index.html"
  run mkdir -p "$STATIC_DIR"
  run cp -R "$PROJECT_DIR/public/." "$STATIC_DIR/"
fi

run test -f "$STATIC_DIR/index.html"
run mkdir -p "$(dirname "$DEPLOYMENT_FILE")"
PROJECT_PATH="$PROJECT_DIR" STATIC_PATH="$STATIC_DIR" DEPLOYMENT_PATH="$DEPLOYMENT_FILE" run node -e 'const fs=require("node:fs");const path=require("node:path");fs.writeFileSync(process.env.DEPLOYMENT_PATH,JSON.stringify({project:path.resolve(process.env.PROJECT_PATH),directory:path.resolve(process.env.STATIC_PATH)}))'
run python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$STATIC_DIR"
