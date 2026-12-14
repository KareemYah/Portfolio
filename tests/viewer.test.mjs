import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';

const port = 3418;
const prefix = (process.env.PORTFOLIO_TEST_BASE || '').replace(/^\/+|\/+$/g, '');
const basePath = prefix ? `/${prefix}` : '';
const base = `http://127.0.0.1:${port}${basePath}/`;
const models = JSON.parse(await readFile(new URL('../src/data/models.json', import.meta.url), 'utf8'));
const ids = [1, 2, 3, 4, 5, 6, 7, 8];
const modes = ['orbit', 'walk', 'fly'];
const assetUrls = new Map(models.map(model => [Number(model.id), new URL(model.glb, base).href]));
const documentUrls = new Map(ids.map(id => [id, new URL(`docs/LIFTA_${id}.pdf`, base).href]));
const modelAssets = new Set(assetUrls.values());
const route = id => `${base}#/work/lifta/models/${id}`;
const tourIds = new Map([
  [2, 'iTfUjJMLTtF'], [3, '28YkEqiHrR2'], [4, '2fF6NNmFyqh'],
  [5, '2uoXxTzweiF'], [7, 'LLHYFdbXBkh'], [8, '4Xrovh9ezoR'],
]);
const tourUrl = id => `https://my.matterport.com/show/?m=${tourIds.get(id)}`;
const embedUrl = id => `${tourUrl(id)}&title=0&play=1`;
const canvasCaptureStyle = '.lv > :not(.lv-canvas) { visibility: hidden !important; }';
let server, browser;

before(async () => {
  assert.deepEqual([...assetUrls.keys()].sort((a, b) => a - b), ids, 'The viewer must expose the eight supplied models');
  for (const model of models) {
    assert.equal(model.pdfs?.length, 1, `Model ${model.id} must expose one cleaned drawing document`);
    assert.equal(model.pdfs[0].file, `docs/LIFTA_${model.id}.pdf`);
    assert.ok(model.hotspots?.some(marker => marker.pdf === 0 && marker.position?.length === 3), `Model ${model.id} must link its drawing from a spatial marker`);
  }
  server = spawn(process.execPath, [
    'node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1',
    '--port', String(port), '--strictPort', '--base', `${basePath}/`,
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(new Error(`Viewer preview failed to start: ${output.slice(-1200)}`)), 15000);
    server.stdout.on('data', chunk => {
      output += chunk;
      if (output.includes(`:${port}/`)) { clearTimeout(timer); resolve(); }
    });
    server.stderr.on('data', chunk => { output += chunk; });
    server.once('error', error => { clearTimeout(timer); reject(error); });
    server.once('exit', code => { clearTimeout(timer); reject(new Error(`Viewer preview exited (${code}): ${output.slice(-1200)}`)); });
  });
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  await mkdir('test-results', { recursive: true });
});

after(async () => { await browser?.close(); server?.kill(); });

async function openPage(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options });
  page.setDefaultTimeout(20000);
  await page.addInitScript(() => {
    if (window === window.top) sessionStorage.setItem('portfolio-entered', 'quiet');
  });
  const diagnostics = { errors: [], consoleErrors: [], failedResponses: [], failedRequests: [], requests: [] };
  let observing = true;
  page.on('pageerror', error => { if (observing) diagnostics.errors.push(error.message); });
  page.on('console', message => { if (observing && message.type() === 'error') diagnostics.consoleErrors.push(message.text()); });
  page.on('request', request => { if (observing) diagnostics.requests.push(request.url()); });
  page.on('response', response => {
    if (observing && response.status() >= 400) diagnostics.failedResponses.push({ url: response.url(), status: response.status() });
  });
  page.on('requestfailed', request => {
    if (observing) diagnostics.failedRequests.push({ url: request.url(), error: request.failure()?.errorText });
  });
  return {
    page, diagnostics,
    async close() { observing = false; await page.close(); },
  };
}

function assertClean(diagnostics, context) {
  assert.deepEqual(diagnostics.errors, [], `${context}: uncaught errors`);
  assert.deepEqual(diagnostics.consoleErrors, [], `${context}: console errors`);
  assert.deepEqual(diagnostics.failedResponses, [], `${context}: failed HTTP responses`);
  assert.deepEqual(diagnostics.failedRequests, [], `${context}: failed requests`);
}

function loadedModels(diagnostics) {
  return [...new Set(diagnostics.requests.filter(url => modelAssets.has(url)))].sort();
}

function documentRequests(diagnostics) {
  return diagnostics.requests.filter(url => /\.pdf(?:[?#]|$)|\/pdf(?:js)?[.-][^/]*\.(?:m?js)(?:[?#]|$)/i.test(url));
}

async function documentReady(page, number = null) {
  await page.waitForFunction(number => {
    const dialog = document.querySelector('.documents-modal[open]');
    const canvas = dialog?.querySelector('.documents-page-canvas');
    return dialog?.dataset.state === 'ready'
      && (number === null || dialog.dataset.page === String(number))
      && canvas && !canvas.hidden && canvas.width > 100 && canvas.height > 100;
  }, number, { timeout: 45000 });
}

// Use an exposed canvas path instead of fixed coordinates that a drawing marker
// or another control could legitimately occupy.
async function canvasDragPath(page) {
  const path = await page.locator('.lv-canvas').evaluate(canvas => {
    const box = canvas.getBoundingClientRect();
    for (const row of [.42, .52, .34, .60]) {
      for (const column of [.23, .38, .53, .66]) {
        const points = Array.from({ length: 11 }, (_, step) => ({
          x: box.left + box.width * (column + .15 * step / 10),
          y: box.top + box.height * (row + .04 * step / 10),
        }));
        if (points.every(point => document.elementFromPoint(point.x, point.y) === canvas)) return points;
      }
    }
    return null;
  });
  assert.ok(path, 'The model must leave an exposed canvas area for pointer navigation');
  return path;
}

async function ready(page, id, mode) {
  await page.waitForFunction(({ id, mode }) => {
    const viewer = document.querySelector('.lv');
    return viewer?.dataset.model === String(id)
      && viewer.dataset.state === 'ready'
      && viewer.dataset.transition === 'idle'
      && viewer.querySelector('.lv-loading')?.hidden
      && Boolean(viewer.dataset.position)
      && (!mode || viewer.dataset.mode === mode);
  }, { id, mode });
}

async function position(page) {
  const value = await page.locator('.lv').getAttribute('data-position');
  const coordinates = (value || '').split(',').map(Number);
  assert.equal(coordinates.length, 3, `Expected a public three-coordinate camera position, received ${value}`);
  assert.ok(coordinates.every(Number.isFinite), `Camera position must be finite: ${value}`);
  return { value, coordinates };
}

async function moved(page, previous, axis = null, direction = 0) {
  await page.waitForFunction(({ previous, axis, direction }) => {
    const value = document.querySelector('.lv')?.dataset.position;
    if (!value || value === previous) return false;
    if (axis === null) return true;
    const before = previous.split(',').map(Number), after = value.split(',').map(Number);
    return direction * (after[axis] - before[axis]) > .005;
  }, { previous, axis, direction }, { timeout: 5000 });
}

async function selectMode(page, mode, id) {
  await page.locator(`[data-mode-button="${mode}"]`).click();
  await ready(page, id, mode);
}

async function assertRendered(page, label) {
  const canvas = page.locator('.lv canvas.lv-canvas');
  assert.equal(await canvas.count(), 1, `${label}: exactly one visible viewer canvas`);
  assert.equal(await canvas.isVisible(), true, `${label}: canvas is visible`);
  const dimensions = await canvas.evaluate(element => ({
    bufferWidth: element.width, bufferHeight: element.height,
    width: element.clientWidth, height: element.clientHeight,
  }));
  assert.ok(dimensions.width >= 200 && dimensions.height >= 200, `${label}: usable viewport ${JSON.stringify(dimensions)}`);
  assert.ok(dimensions.bufferWidth > 0 && dimensions.bufferHeight > 0, `${label}: allocated drawing buffer`);
  await position(page);
  const image = await canvas.screenshot({ path: `test-results/${label}.png`, style: canvasCaptureStyle });
  // Inspect the middle of the rendered view, away from edge controls. This catches
  // a ready flag over a blank canvas without inspecting renderer internals.
  const pixels = await page.evaluate(async base64 => {
    const image = new Image(); image.src = `data:image/png;base64,${base64}`; await image.decode();
    const sample = document.createElement('canvas'); sample.width = sample.height = 48;
    const context = sample.getContext('2d');
    context.drawImage(image, image.naturalWidth * .22, image.naturalHeight * .22, image.naturalWidth * .56, image.naturalHeight * .56, 0, 0, 48, 48);
    const data = context.getImageData(0, 0, 48, 48).data, colors = new Set();
    let minimum = 255, maximum = 0;
    for (let offset = 0; offset < data.length; offset += 4) {
      const luminance = (data[offset] + data[offset + 1] + data[offset + 2]) / 3;
      minimum = Math.min(minimum, luminance); maximum = Math.max(maximum, luminance);
      colors.add(`${data[offset] >> 4},${data[offset + 1] >> 4},${data[offset + 2] >> 4}`);
    }
    return { colors: colors.size, range: maximum - minimum };
  }, image.toString('base64'));
  assert.ok(pixels.colors >= 6 && pixels.range >= 10, `${label}: central view should contain rendered detail, received ${JSON.stringify(pixels)}`);
}

async function pressMovement(page, key) {
  const before = (await position(page)).value;
  await page.locator('.lv-canvas').focus();
  await page.keyboard.down(key);
  try { await moved(page, before); } finally { await page.keyboard.up(key); }
}

async function touchHold(page, locator, dx = 0, dy = 0, axis = null, direction = 0) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  assert.ok(box && box.width && box.height, 'Touch control must have a usable hit target');
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const before = (await position(page)).value;
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  try {
    if (dx || dy) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y: y + dy, id: 1 }] });
    await moved(page, before, axis, direction);
  } finally {
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await session.detach();
  }
}

// Only tour tests install this fixture. It exercises a real cross-origin iframe
// without making CI depend on Matterport availability or its own subresources.
async function stubTours(page) {
  await page.route('https://my.matterport.com/**', request => request.fulfill({
    status: 200,
    contentType: 'text/html',
    body: '<!doctype html><html lang="en"><title>Local tour fixture</title><body><h1>Tour fixture</h1><button type="button">Tour controls</button></body></html>',
  }));
}

function tourRequests(diagnostics) {
  return diagnostics.requests.filter(url => /(^|\.)matterport\.com$/.test(new URL(url).hostname));
}

async function assertTour(page, id) {
  const dialog = page.locator('dialog.lv-tour[open]');
  await dialog.waitFor();
  const iframe = dialog.locator('iframe');
  assert.equal(await iframe.count(), 1);
  assert.equal(await iframe.getAttribute('src'), embedUrl(id), `Model ${id}: correct embedded tour`);
  assert.notEqual(await iframe.getAttribute('allowfullscreen'), null, 'The embedded tour must allow fullscreen');
  const external = dialog.locator('a[target="_blank"]');
  assert.equal(await external.count(), 1);
  assert.equal(await external.getAttribute('href'), tourUrl(id), `Model ${id}: external link matches the embedded tour`);
  await page.frameLocator('dialog.lv-tour[open] iframe').getByRole('heading', { name: 'Tour fixture', exact: true }).waitFor();
  assert.equal(new URL(page.url()).hash, `#/work/lifta/models/${id}/tour`);
  return dialog;
}

test('viewer loads only the selected model and next preview, keeping drawings lazy until opened', async () => {
  const session = await openPage(), { page, diagnostics } = session;
  try {
    await page.goto(base);
    await page.waitForLoadState('networkidle');
    assert.deepEqual(loadedModels(diagnostics), [], 'The ordinary portfolio must not download viewer models');
    assert.deepEqual(documentRequests(diagnostics), [], 'The ordinary portfolio must not download PDF documents or workers');
    const firstPreview = page.waitForResponse(response => response.url() === assetUrls.get(2) && response.ok());
    await page.goto(`${base}#/work/lifta`); await ready(page, 1, 'orbit');
    assert.equal(new URL(page.url()).hash, '#/work/lifta/models/1');
    assert.equal(await page.locator('.image-journey, .journey-stage, .practice-viewer').count(), 0);
    await firstPreview;
    await page.waitForLoadState('networkidle');
    assert.deepEqual(loadedModels(diagnostics), [assetUrls.get(1), assetUrls.get(2)].sort(), 'Only the selected model and the immediate next model may download');
    assert.deepEqual(documentRequests(diagnostics), []);
    const secondPreview = page.waitForResponse(response => response.url() === assetUrls.get(3) && response.ok());
    await page.locator('[data-pick="2"]').click(); await ready(page, 2);
    await secondPreview;
    await page.waitForLoadState('networkidle');
    assert.deepEqual(loadedModels(diagnostics), [assetUrls.get(1), assetUrls.get(2), assetUrls.get(3)].sort(), 'Selecting Model 02 may prefetch Model 03, but not Models 04–08');
    await page.locator('.lv-pins button:visible').first().waitFor();
    assert.equal(await page.locator('[data-action="docs"]').isVisible(), true);
    assert.equal(await page.locator('.documents-modal[open]').count(), 0);
    assert.deepEqual(documentRequests(diagnostics), [], 'Visible markers and the Drawings button must not preload PDFs or the PDF engine');
    assert.deepEqual(diagnostics.requests.filter(url => new URL(url).pathname.includes('/media/lifta/')), [], 'Model entry must not request the removed photographic intro');
    assertClean(diagnostics, 'Lazy model and document loading');
  } finally { await session.close(); }
});

test('a spatial marker opens the cleaned drawing, renders its next page and offers the correct download', { timeout: 120000 }, async () => {
  const session = await openPage(), { page, diagnostics } = session;
  try {
    await page.goto(route(1)); await ready(page, 1, 'orbit');
    await page.waitForLoadState('networkidle');
    assert.deepEqual(documentRequests(diagnostics), [], 'The drawing and its reader stay unloaded before opening');
    const marker = page.locator('.lv-pins button:visible').first();
    await marker.waitFor();
    await marker.click();
    await documentReady(page);
    const dialog = page.locator('.documents-modal[open]');
    assert.equal(await dialog.getByRole('heading', { name: 'Engineering drawings', exact: true }).count(), 1);
    assert.equal(await dialog.locator('iframe, embed, object').count(), 0);
    const canvas = dialog.locator('.documents-page-canvas');
    assert.equal(await canvas.isVisible(), true);
    const pixels = await canvas.evaluate(canvas => {
      const sample = document.createElement('canvas'); sample.width = sample.height = 64;
      const context = sample.getContext('2d'); context.drawImage(canvas, 0, 0, 64, 64);
      const data = context.getImageData(0, 0, 64, 64).data;
      let minimum = 255, maximum = 0, dark = 0;
      for (let offset = 0; offset < data.length; offset += 4) {
        const light = (data[offset] + data[offset + 1] + data[offset + 2]) / 3;
        minimum = Math.min(minimum, light); maximum = Math.max(maximum, light);
        if (light < 235) dark++;
      }
      return { range: maximum - minimum, dark };
    });
    assert.ok(pixels.range >= 20 && pixels.dark >= 8, `The drawing canvas must contain visible page content: ${JSON.stringify(pixels)}`);
    const initialPage = Number(await dialog.locator('#documents-page').inputValue());
    assert.ok(Number.isInteger(initialPage) && initialPage >= 1);
    assert.equal(await dialog.locator('.documents-next').isEnabled(), true, 'The attached document must offer a following page');
    assert.deepEqual(documentRequests(diagnostics), [], 'Indexed sheets should not require a full PDF on entry');
    const responsePromise = page.waitForResponse(response => response.url() === documentUrls.get(1) && response.ok());
    for(let i=0;i<4;i++)await dialog.locator('.documents-zoom-in').click();
    const response = await responsePromise;
    assert.match(response.headers()['content-type'] || '', /^application\/pdf\b/i);
    await page.waitForFunction(()=>document.querySelector('.documents-page-canvas').width > 2220,null,{timeout:30000});
    await dialog.locator('.documents-next').click();
    await documentReady(page, initialPage + 1);
    assert.equal(Number(await dialog.locator('#documents-page').inputValue()), initialPage + 1);
    assert.match(await canvas.getAttribute('aria-label'), new RegExp(`^Page ${initialPage + 1} of `));
    const download = dialog.locator('.documents-download');
    assert.equal(await download.isVisible(), true);
    assert.equal(await download.evaluate(link => link.href), documentUrls.get(1));
    assert.equal(await download.getAttribute('download'), 'LIFTA_1.pdf');
    await page.waitForLoadState('networkidle');
    assert.deepEqual([...new Set(diagnostics.requests.filter(url => /\.pdf(?:[?#]|$)/i.test(url)))], [documentUrls.get(1)], 'Opening one drawing must not fetch documents for other models');
    await dialog.locator('.documents-close').click();
    assert.equal(await page.locator('.documents-modal[open]').count(), 0);
    assertClean(diagnostics, 'Spatial marker and real drawing reader');
  } finally { await session.close(); }
});

for (const device of [
  { name: 'desktop', options: { viewport: { width: 1440, height: 900 } } },
  { name: 'mobile', options: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
]) {
  test(`${device.name}: all eight models render in Orbit, Walk and Fly`, { timeout: 180000 }, async t => {
    const session = await openPage(device.options), { page, diagnostics } = session;
    try {
      await page.goto(route(1)); await ready(page, 1, 'orbit');
      for (const id of ids) {
        if (id !== 1) { await page.locator(`[data-pick="${id}"]`).click(); await ready(page, id); }
        for (const mode of modes) {
          await selectMode(page, mode, id);
          if (mode === 'orbit') await page.locator('.lv-pins button:visible').first().waitFor();
          await assertRendered(page, `viewer-${device.name}-${id}-${mode}`);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Model ${id}, ${mode}: no horizontal overflow`);
          if (device.name === 'mobile' && mode !== 'orbit') assert.equal(await page.locator('.lv-stick').isVisible(), true);
        }
        t.diagnostic(`Model ${id}: all three modes rendered`);
      }
      await page.waitForLoadState('networkidle');
      assert.deepEqual(loadedModels(diagnostics), [...assetUrls.values()].sort());
      assert.deepEqual(documentRequests(diagnostics), []);
      assertClean(diagnostics, `${device.name} render matrix`);
    } finally { await session.close(); }
  });
}

test('desktop Orbit drag and zoom, wireframe, Walk keyboard movement, Fly movement and reset work', async () => {
  const session = await openPage(), { page, diagnostics } = session;
  try {
    await page.goto(route(1)); await ready(page, 1, 'orbit');
    const canvas = page.locator('.lv-canvas'), path = await canvasDragPath(page);
    const orbitStart = (await position(page)).value;
    await page.mouse.move(path[0].x, path[0].y);
    await page.mouse.down();
    for (const point of path.slice(1)) await page.mouse.move(point.x, point.y);
    await page.mouse.up();
    await moved(page, orbitStart);
    const dragged = (await position(page)).value;
    const wheelPoint = (await canvasDragPath(page))[0];
    await page.mouse.move(wheelPoint.x, wheelPoint.y);
    await page.mouse.wheel(0, -280); await moved(page, dragged);
    const shaded = await canvas.screenshot({ style: canvasCaptureStyle });
    await page.locator('[data-action="wire"]').click();
    assert.equal(await page.locator('[data-action="wire"]').getAttribute('aria-pressed'), 'true');
    // The UI state changes synchronously. The render worker and compositor
    // may still be presenting the shaded frame when the click resolves.
    const deadline = Date.now() + 8000;
    let wireframe;
    do {
      wireframe = await canvas.screenshot({ style: canvasCaptureStyle });
    } while (shaded.equals(wireframe) && Date.now() < deadline);
    assert.equal(shaded.equals(wireframe), false, 'Wireframe must change the actual rendered scene');
    await page.locator('[data-action="wire"]').click();
    assert.equal(await page.locator('[data-action="wire"]').getAttribute('aria-pressed'), 'false');
    await selectMode(page, 'walk', 1); await pressMovement(page, 'w');
    await selectMode(page, 'fly', 1); await pressMovement(page, 'w');
    const flown = (await position(page)).value;
    await page.locator('[data-action="reset"]').click(); await ready(page, 1);
    await moved(page, flown);
    await page.keyboard.press('Escape'); await ready(page, 1, 'orbit');
    assertClean(diagnostics, 'Desktop camera controls');
  } finally { await session.close(); }
});

test('mobile Orbit touch, walking joystick and flying joystick/elevation move the camera', async () => {
  const session = await openPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), { page, diagnostics } = session;
  try {
    await page.goto(route(1)); await ready(page, 1, 'orbit');
    const path = await canvasDragPath(page), { x, y } = path[0];
    const before = (await position(page)).value;
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    try {
      for (const point of path.slice(1)) {
        await page.waitForTimeout(20);
        await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, id: 1 }] });
      }
      await moved(page, before);
    } finally { await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await touch.detach(); }
    await selectMode(page, 'walk', 1);
    await touchHold(page, page.locator('.lv-stick'), 0, -28);
    await selectMode(page, 'fly', 1);
    await touchHold(page, page.locator('.lv-stick'), 0, -28);
    await touchHold(page, page.locator('[data-action="up"]'), 0, 0, 1, 1);
    await touchHold(page, page.locator('[data-action="down"]'), 0, 0, 1, -1);
    await page.keyboard.press('Escape'); await ready(page, 1, 'orbit');
    assertClean(diagnostics, 'Mobile camera controls');
  } finally { await session.close(); }
});

test('normal-motion transitions, docs-first Escape and English controls ignore a saved Arabic preference', async () => {
  const session = await openPage({ reducedMotion: 'no-preference' }), { page, diagnostics } = session;
  try {
    await page.addInitScript(() => localStorage.setItem('lifta-lang', 'ar'));
    await page.goto(route(1)); await ready(page, 1, 'orbit');
    assert.equal(await page.locator('[data-action="lang"]').count(), 0, 'The English-only viewer must not show a language switch');
    assert.equal(await page.locator('.lv').evaluate(element => getComputedStyle(element).direction), 'ltr');
    for (const mode of modes) assert.equal((await page.locator(`[data-mode-button="${mode}"]`).innerText()).trim(), mode[0].toUpperCase() + mode.slice(1));
    const fly = page.locator('[data-mode-button="fly"]');
    await fly.focus(); await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.lv')?.dataset.transition === 'moving', null, { timeout: 3000 });
    await ready(page, 1, 'fly');
    await page.locator('[data-pick="3"]').click(); await ready(page, 3);
    assert.equal(new URL(page.url()).hash, '#/work/lifta/models/3');
    await selectMode(page, 'walk', 3);
    await page.locator('[data-action="docs"]').click(); await documentReady(page, 1);
    assert.equal(await page.locator('.documents-modal[open]').getByRole('heading', { name: 'Engineering drawings', exact: true }).count(), 1);
    await page.waitForLoadState('networkidle');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog[open]').count(), 0);
    assert.equal(await page.locator('.lv').getAttribute('data-mode'), 'walk', 'The first Escape closes documentation without also changing navigation mode');
    await page.keyboard.press('Escape'); await ready(page, 3, 'orbit');
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await page.locator('[data-action="lang"]').count(), 0);
    assert.equal(await page.locator('.lv').evaluate(element => getComputedStyle(element).direction), 'ltr');
    for (const selector of ['[data-action="docs"]', '[data-mode-button="orbit"]', '[data-mode-button="walk"]', '[data-mode-button="fly"]']) {
      const bounds = await page.locator(selector).boundingBox();
      assert.ok(bounds && bounds.x >= -1 && bounds.x + bounds.width <= 391, `English control is reachable: ${selector}`);
    }
    assertClean(diagnostics, 'Transitions, keyboard, documentation and English layout');
  } finally { await session.close(); }
});

test('model deep links and history preserve the selected tile, and leaving the viewer removes its canvas', async () => {
  const session = await openPage(), { page, diagnostics } = session;
  try {
    await page.goto(route(4)); await ready(page, 4);
    assert.equal(await page.locator('[data-action="back"]').getAttribute('href'), '#/work');
    await page.locator('[data-action="back"]').click();
    await page.getByRole('heading', { name: 'A practice of documentation.' }).waitFor();
    const flagship = page.locator('.practice-flagship > a');
    assert.equal(await flagship.getAttribute('href'), '#/work/lifta');
    await flagship.click(); await ready(page, 1);
    assert.equal(new URL(page.url()).hash, '#/work/lifta/models/1');
    await page.locator('[data-pick="6"]').click(); await ready(page, 6);
    assert.equal(new URL(page.url()).hash, '#/work/lifta/models/6');
    await page.goBack(); await page.getByRole('heading', { name: 'A practice of documentation.' }).waitFor();
    assert.equal(new URL(page.url()).hash, '#/work', 'Alias entry and tile selection must not add intermediate browser history entries');
    assert.equal(await page.locator('.lv, canvas.lv-canvas, .lv-stick').count(), 0);
    await page.goForward(); await ready(page, 6);
    await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('[data-action="back"]').getAttribute('href'), '#/work');
    await page.locator('[data-action="back"]').click();
    await page.getByRole('heading', { name: 'A practice of documentation.' }).waitFor();
    assert.equal(await page.locator('.lv, canvas.lv-canvas, .lv-stick').count(), 0);
    await page.goto(`${route(1)}/drawings/5`); await documentReady(page, 5);
    assert.equal(new URL(page.url()).hash, '#/work/lifta/models/1/drawings/5');
    await page.locator('.documents-close').click(); await ready(page, 1, 'orbit');
    assert.equal(new URL(page.url()).hash, '#/work/lifta/models/1');
    assert.equal(await page.locator('[data-action="back"]').getAttribute('href'), '#/work');
    await page.goto(route(8)); await ready(page, 8, 'orbit');
    assert.equal(await page.locator('.lv canvas.lv-canvas').count(), 1);
    assertClean(diagnostics, 'Deep links, history and cleanup');
  } finally { await session.close(); }
});

test('virtual tours are lazy, map to the six supplied Matterport IDs and are unavailable for Models 01 and 06', { timeout: 120000 }, async () => {
  const session = await openPage(), { page, diagnostics } = session;
  try {
    await stubTours(page);
    await page.goto(route(1)); await ready(page, 1);
    await page.waitForLoadState('networkidle');
    assert.deepEqual(diagnostics.requests.filter(url => /^https?:/.test(url) && new URL(url).origin !== new URL(base).origin), [], 'Entering the model viewer must not contact third parties');
    let opened = 0;
    for (const id of ids) {
      if (id !== 1) { await page.locator(`[data-pick="${id}"]`).click(); await ready(page, id); }
      assert.equal(models.find(model => Number(model.id) === id).matterportId || null, tourIds.get(id) || null, `Model ${id}: configured tour ID`);
      assert.equal(tourRequests(diagnostics).length, opened, `Selecting Model ${id} must not preload a tour`);
      assert.equal(await page.locator('dialog.lv-tour iframe').count(), 0);
      const button = page.locator('[data-action="tour"]');
      if (!tourIds.has(id)) {
        assert.equal(await button.isVisible(), false, `Model ${id} must not offer an unavailable tour`);
        continue;
      }
      assert.equal(await page.locator('.lv-head').getByRole('button', { name: 'Virtual tour', exact: true }).isVisible(), true);
      const historyLength = await page.evaluate(() => history.length);
      const canvas = await page.locator('.lv-canvas').elementHandle();
      await button.click();
      const dialog = await assertTour(page, id);
      assert.equal(tourRequests(diagnostics).length, ++opened, 'Opening a tour makes one on-demand iframe request');
      assert.equal(await page.evaluate(() => history.length), historyLength, 'Opening a tour must replace the current history entry');
      assert.equal(await canvas.evaluate(element => element.isConnected && element === document.querySelector('.lv-canvas')), true, 'Opening the tour must retain the existing viewer');
      await dialog.locator('.lv-tour-back').click();
      await page.locator('dialog.lv-tour[open]').waitFor({ state: 'detached' });
      await ready(page, id);
      assert.equal(await page.locator('dialog.lv-tour iframe').count(), 0, 'Closing the tour must remove the third-party browsing context');
      assert.equal(new URL(page.url()).hash, `#/work/lifta/models/${id}`);
      assert.equal(await page.evaluate(() => history.length), historyLength, 'Closing a tour must not add a history entry');
      assert.equal(await canvas.evaluate(element => element.isConnected && element === document.querySelector('.lv-canvas')), true);
      await canvas.dispose();
    }
    assert.deepEqual(tourRequests(diagnostics), [...tourIds.keys()].map(embedUrl));
    await page.waitForLoadState('networkidle');
    assertClean(diagnostics, 'On-demand tour mapping and cleanup');
  } finally { await session.close(); }
});

test('Virtual tour supports keyboard entry and parent Escape without resetting the viewer or adding history', async () => {
  const session = await openPage(), { page, diagnostics } = session;
  try {
    await stubTours(page);
    await page.goto(`${base}#/work`);
    await page.getByRole('heading', { name: 'A practice of documentation.' }).waitFor();
    // Wait for the scheduled neighbor download before navigating away. The
    // viewer intentionally aborts pending downloads when leaving Lifta.
    const preview = page.waitForResponse(response => response.url() === assetUrls.get(3) && response.ok());
    await page.goto(route(2)); await ready(page, 2);
    await selectMode(page, 'fly', 2);
    await (await preview).finished();
    const historyLength = await page.evaluate(() => history.length);
    const canvas = await page.locator('.lv-canvas').elementHandle();
    const button = page.getByRole('button', { name: 'Virtual tour', exact: true });
    await button.focus(); await page.keyboard.press('Enter');
    const dialog = await assertTour(page, 2);
    // Escape is handled by the parent document, not by the cross-origin tour.
    await dialog.locator('.lv-tour-back').focus();
    await page.keyboard.press('Escape');
    await page.locator('dialog.lv-tour[open]').waitFor({ state: 'detached' });
    await ready(page, 2, 'fly');
    assert.equal(await page.locator('dialog.lv-tour iframe').count(), 0);
    assert.equal(new URL(page.url()).hash, '#/work/lifta/models/2');
    assert.equal(await page.evaluate(() => history.length), historyLength);
    assert.equal(await canvas.evaluate(element => element.isConnected && element === document.querySelector('.lv-canvas')), true);
    await canvas.dispose();
    await page.goBack();
    await page.getByRole('heading', { name: 'A practice of documentation.' }).waitFor();
    assert.equal(new URL(page.url()).hash, '#/work', 'Browser Back should skip transient tour state');
    assert.equal(await page.locator('.lv, .lv-tour, canvas.lv-canvas').count(), 0);
    assertClean(diagnostics, 'Tour keyboard controls and history');
  } finally { await session.close(); }
});

test('a direct tour route closes to its model, keeps mobile header controls separate and cleans up on navigation', async () => {
  const session = await openPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), { page, diagnostics } = session;
  try {
    await stubTours(page);
    await page.goto(`${route(5)}/tour`);
    const dialog = await assertTour(page, 5);
    assert.deepEqual(loadedModels(diagnostics), [], 'A shared tour link must defer the GLB until returning to 3D');
    assert.equal(await page.locator('.lv canvas.lv-canvas').count(), 1);
    const historyLength = await page.evaluate(() => history.length);
    await dialog.locator('.lv-tour-back').click();
    await page.locator('dialog.lv-tour[open]').waitFor({ state: 'detached' });
    await ready(page, 5);
    assert.equal(new URL(page.url()).hash, '#/work/lifta/models/5');
    assert.equal(await page.evaluate(() => history.length), historyLength);
    for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 568 }]) {
      await page.setViewportSize(viewport);
      for (const action of ['docs', 'tour']) assert.equal(await page.locator(`[data-action="${action}"]`).isVisible(), true);
      const boxes = await page.locator('.lv-head').evaluate(header => [...header.querySelectorAll('h1, button, a')].map(element => {
        const box = element.getBoundingClientRect();
        return { label: element.getAttribute('aria-label') || element.textContent.trim(), x: box.x, y: box.y, width: box.width, height: box.height };
      }).filter(box => box.width && box.height));
      for (let index = 0; index < boxes.length; index++) {
        const box = boxes[index];
        assert.ok(box.x >= -1 && box.y >= -1 && box.x + box.width <= viewport.width + 1 && box.y + box.height <= viewport.height + 1, `${viewport.width}px: header item must fit on screen: ${JSON.stringify(box)}`);
        for (const other of boxes.slice(index + 1)) {
          const overlapWidth = Math.min(box.x + box.width, other.x + other.width) - Math.max(box.x, other.x);
          const overlapHeight = Math.min(box.y + box.height, other.y + other.height) - Math.max(box.y, other.y);
          assert.ok(overlapWidth <= 1 || overlapHeight <= 1, `${viewport.width}px: ${box.label} overlaps ${other.label}`);
        }
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${viewport.width}px: no horizontal overflow`);
    }
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Virtual tour', exact: true }).click();
    await assertTour(page, 5);
    await page.evaluate(() => { location.hash = '#/work'; });
    await page.getByRole('heading', { name: 'A practice of documentation.' }).waitFor();
    assert.equal(await page.locator('.lv, .lv-tour, canvas.lv-canvas').count(), 0, 'Leaving an open tour must remove its dialog, iframe and viewer');
    assertClean(diagnostics, 'Direct tour route and mobile layout');
  } finally { await session.close(); }
});
