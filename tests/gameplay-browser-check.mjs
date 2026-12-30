import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const baseUrl = process.env.GAMEPLAY_URL ?? 'http://127.0.0.1:3002/gameplay-test.html';
const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('pageerror', error => errors.push(error.message));
await mkdir('screenshots', { recursive: true });

const read = () => page.evaluate(() => {
  const game = window.__GAMEPLAY_TEST__;
  return {
    state: game.state,
    shotCount: game.shotCount,
    pullDistance: game.pullDistance,
    maxPull: game.maxPull,
    position: game.position,
    velocity: game.velocity,
    settledSeconds: game.settledSeconds,
    sleeping: game.sleeping,
    onGround: game.onGround,
    debug: game.debug,
  };
});
const clickProjected = async (key, options = {}) => {
  const target = (await read()).debug.projections[key].screen;
  await page.mouse.move(target.x, target.y);
  await page.mouse.down();
  if (options.drag) await page.mouse.move(target.x + options.drag.x, target.y + options.drag.y, { steps: options.steps ?? 8 });
  return target;
};
const reset = async () => {
  await page.evaluate(() => window.__GAMEPLAY_TEST__.reset());
  await page.waitForFunction(() => window.__GAMEPLAY_TEST__?.state === 'READY');
};

try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__GAMEPLAY_TEST__?.state === 'READY' && window.__GAMEPLAY_TEST__?.debug?.projections);
  const ready = await read();
  assert.equal(ready.state, 'READY');
  await page.screenshot({ path: 'screenshots/gameplay-ready.png' });

  const projectionChecks = Object.fromEntries(Object.entries(ready.debug.projections).map(([key, value]) => [key, {
    screen: value.screen,
    hit: value.raycast.hit,
    intersection: value.raycast.intersection,
  }]));
  for (const key of ['belly', 'torso', 'side', 'hitboxCenter']) {
    assert.equal(projectionChecks[key].hit, true, `${key} screen projection must raycast to Charlie's hitbox`);
  }

  await page.mouse.click(640, 180);
  let empty = await read();
  assert.equal(empty.state, 'READY', 'empty-ground click must not enter aim');
  assert.equal(empty.shotCount, 0, 'empty-ground click must not launch');
  assert.equal(empty.debug.pointer.selected, false, 'empty-ground click must not select Charlie');

  // Exercise belly, torso and side hits through actual browser mouse input.
  const hitTests = [];
  for (const key of ['belly', 'torso', 'side']) {
    await reset();
    await clickProjected(key);
    const selected = await read();
    assert.equal(selected.state, 'AIMING', `${key} hit should enter AIMING`);
    assert.equal(selected.debug.pointer.selected, true, `${key} pointerdown should select the hitbox`);
    assert.equal(selected.debug.pointer.rayHit?.object, 'CharlieInteractionHitbox');
    await page.mouse.up();
    await page.waitForFunction(() => window.__GAMEPLAY_TEST__?.state === 'READY');
    hitTests.push({ key, state: selected.state, intersection: selected.debug.pointer.intersection });
  }

  // An interrupted pull is canceled, never converted into a launch.
  await reset();
  const cancelPoint = await clickProjected('belly', { drag: { x: -55, y: 3 } });
  let aiming = await read();
  assert.equal(aiming.state, 'AIMING');
  assert.ok(aiming.pullDistance > 0.2, `drag should change pull: ${aiming.pullDistance}`);
  await page.screenshot({ path: 'screenshots/gameplay-aiming.png' });
  await page.evaluate(() => {
    const canvas = document.querySelector('#gameplay-stage canvas');
    canvas.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 1, pointerType: 'mouse' }));
  });
  await page.waitForFunction(() => window.__GAMEPLAY_TEST__?.state === 'READY');
  await page.mouse.up();
  let canceled = await read();
  assert.equal(canceled.shotCount, 0, 'pointercancel must not launch');
  assert.equal(canceled.debug.aiming, false, 'pointercancel must clear AIMING');

  // Reset while captured and aiming must release the pointer and restore READY.
  await clickProjected('torso', { drag: { x: -48, y: 0 } });
  aiming = await read();
  assert.equal(aiming.state, 'AIMING');
  await page.evaluate(() => window.__GAMEPLAY_TEST__.reset());
  await page.waitForFunction(() => window.__GAMEPLAY_TEST__?.state === 'READY');
  await page.mouse.up();
  assert.equal((await read()).shotCount, 0, 'reset during pull must not launch');

  // Captured pointer may leave the canvas; release still launches exactly once.
  await reset();
  const outsideStart = await clickProjected('belly', { drag: { x: -64, y: 4 } });
  aiming = await read();
  assert.equal(aiming.state, 'AIMING');
  await page.mouse.move(-12, outsideStart.y + 8, { steps: 5 });
  const outsideDrag = await read();
  assert.equal(outsideDrag.state, 'AIMING', 'pointer capture should preserve drag outside the canvas');
  await page.mouse.up();
  await page.waitForFunction(() => window.__GAMEPLAY_TEST__?.shotCount === 1);
  assert.ok(['LAUNCHED', 'IN_FLIGHT'].includes((await read()).state));
  await reset();

  const cycles = [];
  for (let cycle = 1; cycle <= 5; cycle++) {
    if (cycle > 1) await reset();
    const start = await clickProjected('belly', { drag: { x: -68, y: 4 }, steps: 10 });
    aiming = await read();
    assert.equal(aiming.state, 'AIMING', `cycle ${cycle}: pointer selection`);
    assert.ok(aiming.pullDistance > 0.4, `cycle ${cycle}: pull must register (${aiming.pullDistance})`);
    assert.ok(aiming.debug.pointer.rayHit?.object === 'CharlieInteractionHitbox');
    if (cycle === 1) await page.screenshot({ path: 'screenshots/gameplay-aiming.png' });
    await page.mouse.up();
    await page.waitForFunction(() => ['LAUNCHED', 'IN_FLIGHT', 'IMPACT', 'LANDING', 'SETTLED'].includes(window.__GAMEPLAY_TEST__?.state), { timeout: 3000 });
    if (cycle === 1) {
      await page.waitForTimeout(350);
      await page.screenshot({ path: 'screenshots/gameplay-flight.png' });
    }
    await page.waitForFunction(() => window.__GAMEPLAY_TEST__?.state === 'SETTLED', { timeout: 15000 });
    const end = await read();
    assert.equal(end.shotCount, cycle, `cycle ${cycle}: shot count`);
    assert.equal(end.onGround, true, `cycle ${cycle}: Charlie should land on ground`);
    cycles.push({ cycle, pull: aiming.pullDistance, launchState: 'LAUNCHED', endState: end.state, position: end.position, sleeping: end.sleeping });
  }

  await reset();
  const final = await read();
  await page.screenshot({ path: 'screenshots/gameplay-ready.png' });
  assert.equal(final.state, 'READY');
  assert.equal(final.shotCount, 0);
  assert.deepEqual(errors, [], `browser errors: ${errors.join('; ')}`);
  console.log(JSON.stringify({ baseUrl, projectionChecks, emptyGround: 'rejected', hitTests, pointerCancel: 'canceled without launch', resetDuringAim: 'recovered', capturedReleaseOutside: 'launched once', cycles, final: { state: final.state, shotCount: final.shotCount }, errors }, null, 2));
} finally {
  await browser.close();
}
