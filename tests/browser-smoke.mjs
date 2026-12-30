import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true, args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
page.on("pageerror", error => errors.push(error.message));
await page.goto("http://127.0.0.1:3002", { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__CHOCOLATE_RUSH__?.physics?.bodies >= 6);
await page.waitForTimeout(1800);
const status = await page.evaluate(() => window.__CHOCOLATE_RUSH__);
await page.screenshot({ path: "screenshots/chocolate-rush.png", type: "png" });
console.log(JSON.stringify({ status, errors }, null, 2));
if (!status?.physics || status.physics.bodies < 6) throw new Error("Physics runtime did not initialize");
if (errors.length) throw new Error(`Browser errors: ${errors.join(" | ")}`);
await browser.close();
