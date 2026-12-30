#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory}"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"

run_timed() {
  local label="$1"
  shift
  echo "[capture] $label"
  /usr/bin/time -p "$@"
}

run_timed "verify project directory" bash -c 'cd "$1" && pwd' _ "$PROJECT_DIR"
cd "$PROJECT_DIR"
run_timed "validate capture runtime" test -s "$RUNTIME_DIR/scripts/default-capture.mjs"
run_timed "create capture evidence directory" mkdir -p "$CAPTURE_DIR"
run_timed "capture exact preview URL at desktop and mobile sizes" env \
  CAPTURE_URL="$CAPTURE_URL" \
  CAPTURE_DIR="$CAPTURE_DIR" \
  CAPTURE_READY_SELECTOR='canvas' \
  CAPTURE_AUTO_START='false' \
  CAPTURE_STRICT='1' \
  RUNTIME_DIR="$RUNTIME_DIR" \
  node "$RUNTIME_DIR/scripts/default-capture.mjs"
run_timed "validate desktop screenshot" test -s "$CAPTURE_DIR/final-desktop.png"
run_timed "validate mobile screenshot" test -s "$CAPTURE_DIR/final-mobile.png"
