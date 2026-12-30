#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory}"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLAYWRIGHT_RUNTIME="${HOME}/.local/share/omgithub-playwright"

run_timed() {
  local label="$1"
  shift
  echo "[capture] $label"
  /usr/bin/time -p "$@"
}

run_timed "verify project directory" bash -c 'cd "$1" && pwd' _ "$PROJECT_DIR"
cd "$PROJECT_DIR"
run_timed "validate capture runtime" bash -c 'test -s "$1/linux.json" && test -s "$1/display" && test -e "$1/node_modules/playwright/index.js"' _ "$PLAYWRIGHT_RUNTIME"
run_timed "create capture evidence directory" mkdir -p "$CAPTURE_DIR"

export CAPTURE_URL CAPTURE_DIR
export DISPLAY="${DISPLAY:-:$(cat "$PLAYWRIGHT_RUNTIME/display" 2>/dev/null | tr -d '[:space:]')}"
run_timed "capture exact preview URL at desktop and mobile sizes" node --input-type=module <<'EOF'
import { createRequire } from 'node:module'
import { readFileSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(readFileSync(join(runtime, 'linux.json'), 'utf8'))
const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
mkdirSync(output, { recursive: true })

let browser
try {
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 })
  const failures = []
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height } })
    const page = await context.newPage()
    page.setDefaultTimeout(30000)
    page.on('pageerror', error => failures.push(`Page error: ${error.message}`))
    page.on('console', message => {
      if (message.type() === 'error') failures.push(`Console error: ${message.text()}`)
    })
    page.on('response', response => {
      if (response.status() >= 400) {
        try {
          if (new URL(response.url()).origin === new URL(url).origin) failures.push(`HTTP ${response.status()}: ${response.url()}`)
        } catch {}
      }
    })

    let response
    try {
      response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
    } catch (error) {
      throw Object.assign(error, { exitCode: 75 })
    }
    if (!response || !response.ok()) {
      const status = response?.status() || 0
      throw Object.assign(new Error(`HTTP ${status} loading preview`), { exitCode: [0, 408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1 })
    }

    try {
      await page.locator('canvas').waitFor({ state: 'visible', timeout: 30000 })
      await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 30000 })
      await page.waitForTimeout(2500)
    } catch (error) {
      throw Object.assign(error, { exitCode: 1 })
    }

    await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 })
    await context.close()
  }

  if (failures.length) throw Object.assign(new Error(`Published build failed: ${failures.join('; ')}`), { exitCode: 1 })
  for (const name of ['desktop', 'mobile']) {
    const path = join(output, `final-${name}.png`)
    if (!statSync(path).size) throw Object.assign(new Error(`Empty screenshot: ${path}`), { exitCode: 1 })
  }
} catch (error) {
  console.error(error.message || error)
  process.exitCode = error.exitCode || (error.name === 'TimeoutError' ? 75 : 1)
} finally {
  if (browser) {
    try { await browser.close() } catch (error) { console.error(error); process.exitCode ||= 75 }
  }
}
EOF

run_timed "validate desktop screenshot" test -s "$CAPTURE_DIR/final-desktop.png"
run_timed "validate mobile screenshot" test -s "$CAPTURE_DIR/final-mobile.png"
