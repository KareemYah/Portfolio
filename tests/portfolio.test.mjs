import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

let server, browser;
const base = 'http://127.0.0.1:3001';
before(async () => {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '3001', '--strictPort'], { stdio: 'pipe' });
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Preview failed to start')), 15000);
    server.stdout.on('data', data => { if (data.toString().includes('3001')) { clearTimeout(timeout); resolve(); } });
    server.on('error', reject);
    server.on('exit', code => { clearTimeout(timeout); reject(new Error(`Preview exited: ${code}`)); });
  });
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
  await mkdir('test-results', { recursive: true });
});
after(async () => { await browser?.close(); server?.kill(); });

test('home, constellation, index, case studies and navigation work', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(base);
  await page.getByRole('heading', { name: 'A world of ideas.' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.querySelector('.constellation-stage')?.dataset.ready === 'true');
  await page.waitForFunction(() => Number(document.querySelector('.constellation-stage').dataset.distance) < 88);
  await page.screenshot({ path: 'test-results/home-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Pause motion' }).click();
  assert.equal(await page.getByRole('button', { name: 'Resume motion' }).getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Index', exact: true }).click();
  await page.locator('.universe-index a').first().click();
  await page.getByRole('heading', { level: 1, name: 'Form & Field' }).waitFor();
  assert.match(await page.title(), /Form & Field/);
  await page.getByRole('switch').click();
  assert.equal(await page.getByRole('switch').getAttribute('aria-checked'), 'true');
  await page.screenshot({ path: 'test-results/case-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'All work' }).click();
  await page.getByRole('heading', { name: 'Ideas made tangible.' }).waitFor();
  assert.equal(await page.locator('.project-card').count(), 3);
  await page.getByRole('switch').click();
  await page.screenshot({ path: 'test-results/work-desktop.png', fullPage: true });
  await page.getByRole('navigation').getByRole('link', { name: 'About' }).click();
  await page.getByRole('heading', { name: 'Curiosity is the starting point.' }).waitFor();
  await page.getByRole('link', { name: 'Start a conversation' }).click();
  await page.getByRole('heading', { name: 'Contact details coming soon.' }).waitFor();
  assert.equal(await page.locator('a[href^="mailto:"]').count(), 0);
  await page.goto(`${base}/#/work/missing`);
  await page.getByRole('heading', { name: 'This idea hasn’t landed yet.' }).waitFor();
  assert.deepEqual(errors, []);
  await page.close();
});

test('mobile routes fit the viewport and reduced motion is respected', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  for (const route of ['/', '/work', '/work/form-and-field', '/about', '/contact']) {
    await page.goto(`${base}/#${route}`);
    await page.locator('h1').waitFor();
    await page.evaluate(() => document.fonts.ready);
    const sizes = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: innerWidth }));
    assert.ok(sizes.content <= sizes.viewport, `Overflow on ${route}: ${JSON.stringify(sizes)}`);
    if (route === '/') {
      assert.equal(await page.getByRole('button', { name: 'Resume motion' }).getAttribute('aria-pressed'), 'true');
      await page.screenshot({ path: 'test-results/home-mobile.png', fullPage: true });
      await page.getByRole('button', {name:'Explore Form & Field',exact:true}).click({force:true});
      await page.getByRole('link', {name:'Explore the project'}).click();
      await page.getByRole('heading', { name: 'Form & Field', exact: true }).waitFor();
    }
    if (route === '/work') await page.screenshot({ path: 'test-results/work-mobile.png', fullPage: true });
  }
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(base);
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.ok(fits, 'Small mobile viewport should not overflow');
  await page.close();
});

test('keyboard navigation reaches content and spec preference persists', async () => {
  const page = await browser.newPage();
  await page.goto(base);
  await page.keyboard.press('Tab');
  assert.equal(await page.locator(':focus').textContent(), 'Skip to content');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator(':focus').getAttribute('id'), 'main');
  await page.goto(`${base}/#/work`);
  await page.getByRole('switch').click();
  await page.reload();
  assert.equal(await page.getByRole('switch').getAttribute('aria-checked'), 'true');
  await page.close();
});

test('constellation camera zoom, drag, focus, reset and pause work in fallback', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) { return type.startsWith('webgl') ? null : original.call(this, type, ...args); };
  });
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);
  const stage=page.locator('.constellation-stage');
  await page.waitForFunction(()=>document.querySelector('.constellation-stage')?.dataset.ready==='true');
  assert.equal(await stage.getAttribute('data-renderer'),'canvas-perspective');
  assert.ok(Number(await stage.getAttribute('data-nodes'))>400);
  await page.getByRole('button',{name:'Pause motion'}).click();
  const pausedTime=await stage.getAttribute('data-time');
  await page.getByRole('button',{name:'Zoom in',exact:true}).click();
  await page.waitForFunction(()=>Number(document.querySelector('.constellation-stage').dataset.distance)<70);
  assert.equal(await stage.getAttribute('data-time'),pausedTime);
  await page.getByRole('button',{name:'Zoom out',exact:true}).click();
  await page.waitForFunction(()=>Number(document.querySelector('.constellation-stage').dataset.distance)>80);
  await page.mouse.move(700,700);await page.mouse.wheel(0,-200);
  await page.waitForFunction(()=>Number(document.querySelector('.constellation-stage').dataset.distance)<65);
  const beforeYaw=Number(await stage.getAttribute('data-yaw'));
  await page.mouse.move(600,650);await page.mouse.down();await page.mouse.move(820,710,{steps:12});await page.mouse.up();
  await page.waitForFunction(before=>Math.abs(Number(document.querySelector('.constellation-stage').dataset.yaw)-before)>.3,beforeYaw);
  await page.getByRole('button',{name:'Reset view'}).click();
  await page.waitForFunction(()=>Math.abs(Number(document.querySelector('.constellation-stage').dataset.yaw)-.08)<.01);
  await page.getByRole('button',{name:'Explore Form & Field',exact:true}).click({force:true});
  await page.getByRole('heading',{name:'Form & Field',exact:true}).waitFor();
  await page.waitForFunction(()=>Number(document.querySelector('.constellation-stage').dataset.distance)<32);
  await page.screenshot({path:'test-results/constellation-focus.png'});
  await page.getByRole('button',{name:'Close detail'}).click();
  assert.equal(await page.locator('.node-story').isVisible(),false);
  await page.waitForFunction(()=>Number(document.querySelector('.constellation-stage').dataset.distance)>85);
  await page.screenshot({path:'test-results/constellation-fallback.png'});
  await page.getByRole('button',{name:'Index',exact:true}).click();
  await page.getByRole('button',{name:'Constellation',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.constellation-stage')?.dataset.ready==='true');
  assert.equal(await page.locator('canvas.network-canvas').count(),1);
  assert.deepEqual(errors,[]);
  await page.close();
});

test('touch pinch changes camera distance',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  await page.goto(base);
  await page.waitForFunction(()=>document.querySelector('.constellation-stage')?.dataset.ready==='true');
  const start=Number(await page.locator('.constellation-stage').getAttribute('data-distance'));
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:110,y:470,id:1},{x:230,y:470,id:2}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:65,y:470,id:1},{x:280,y:470,id:2}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForFunction(before=>Number(document.querySelector('.constellation-stage').dataset.distance)<before*.8,start);
  await page.close();
});

test('WebGL renderer draws and recovers from context loss',async()=>{
  const gpuBrowser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page=await gpuBrowser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);await page.waitForFunction(()=>document.querySelector('.constellation-stage')?.dataset.ready==='true');
    assert.equal(await page.locator('.constellation-stage').getAttribute('data-renderer'),'webgl');
    await page.screenshot({path:'test-results/constellation-webgl.png'});
    await page.evaluate(()=>document.querySelector('.network-canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await page.waitForFunction(()=>document.querySelector('.constellation-stage').dataset.renderer==='canvas-perspective');
    await page.getByRole('button',{name:'Zoom in',exact:true}).click();
    await page.waitForFunction(()=>Number(document.querySelector('.constellation-stage').dataset.distance)<70);
    assert.deepEqual(errors,[]);
  } finally {await gpuBrowser.close();}
});
