#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"

cd "$PROJECT_DIR"
mkdir -p "$CAPTURE_DIR"

run_timed() {
  local label="$1"
  shift
  echo "[capture] $label"
  /usr/bin/time -p "$@"
}

run_timed "Playwright desktop and mobile capture" env \
  CAPTURE_URL="$CAPTURE_URL" \
  CAPTURE_DIR="$CAPTURE_DIR" \
  CAPTURE_READY_SELECTOR='body' \
  CAPTURE_AUTO_START='false' \
  RUNTIME_DIR="$RUNTIME_DIR" \
  node "$RUNTIME_DIR/scripts/default-capture.mjs"
