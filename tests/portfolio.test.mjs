import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { request } from 'node:http';
import viteConfig from '../vite.config.js';

let server, browser;
const basePath = process.env.PORTFOLIO_TEST_BASE || '';
const base = `http://127.0.0.1:3001${basePath}`;
before(async () => {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '3001', '--strictPort', '--base', `${basePath}/`], { stdio: 'pipe' });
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

// Navigation tests start after the independently tested first-visit sound choice.
async function newPage(options = {}, instance = browser) {
  const page = await instance.newPage(options);
  await page.addInitScript(() => sessionStorage.setItem('portfolio-entered', 'quiet'));
  return page;
}

async function decodeImages(locator) {
  for (const image of await locator.all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(img => img.decode());
    assert.ok(await image.evaluate(img => img.naturalWidth > 0 && img.naturalHeight > 0));
  }
}

async function prepareMemoryCapture(page) {
  for (const frame of await page.locator('.memory-frame-grid img').all()) {
    await frame.scrollIntoViewIfNeeded();
    await frame.evaluate(image => image.decode());
  }
  await page.evaluate(async () => {
    await document.fonts.ready;
    document.activeElement?.blur();
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => window.scrollY === 0);
}

test('home, constellation, curated index, case studies and navigation work', async () => {
  const page = await newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(`${base}/`);
  await page.getByRole('heading', { name: 'A world of memory.' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.querySelector('.constellation-stage')?.dataset.ready === 'true');
  await page.waitForFunction(() => Number(document.querySelector('.constellation-stage').dataset.distance) < 88);
  await page.screenshot({ path: 'test-results/home-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Pause motion' }).click();
  assert.equal(await page.getByRole('button', { name: 'Resume motion' }).getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Index', exact: true }).click();
  assert.deepEqual(await page.locator('.universe-index a').evaluateAll(links => links.slice(0, 3).map(link => link.getAttribute('href'))), ['#/practice/documentation', '#/practice/curation', '#/practice/artworks']);
  await page.locator('.universe-index a[href="#/work/lifta"]').click();
  await page.getByRole('heading', { level: 1, name: 'Lifta', exact: true }).waitFor();
  assert.match(await page.title(), /Lifta/);
  for (const link of ['.journey-explore', '.practice-viewer a']) {
    assert.equal(await page.locator(link).getAttribute('href'), '#/work/lifta/models/1');
    assert.equal(await page.locator(link).getAttribute('target'), null);
  }
  const externalViewer = page.locator('.practice-credits a[href^="https://openvl.nira.app/"]');
  assert.match(await externalViewer.getAttribute('href'), /^https:\/\/openvl\.nira\.app\//);
  assert.equal(await externalViewer.getAttribute('target'), '_blank');
  assert.match(await externalViewer.getAttribute('rel'), /noopener/);
  assert.ok(await page.locator('.practice-credits a[href="https://story.open-vl.com/"]').count());
  await page.locator('.journey-stage').screenshot({ path: 'test-results/case-desktop.png' });
  await page.locator('.practice-back').click();
  await page.getByRole('heading', { level: 1, name: 'A practice of documentation.' }).waitFor();
  assert.equal(await page.locator('.practice-card').count(), 5);
  assert.equal(await page.locator('.practice-flagship').count(), 1);
  assert.doesNotMatch(await page.locator('main').innerText(), /Form & Field|Between spaces|Small experiments|sample project|demo project/i);
  await page.screenshot({ path: 'test-results/work-desktop.png', fullPage: true });
  await page.getByRole('navigation', { name: 'Main navigation', exact: true }).getByRole('link', { name: 'About' }).click();
  await page.getByRole('heading', { name: 'Making room for memory.' }).waitFor();
  await page.locator('.profile-portrait img').evaluate(image => image.decode());
  await page.getByRole('link', { name: 'Start a conversation' }).click();
  await page.getByRole('heading', { name: 'Continue the conversation.' }).waitFor();
  assert.equal(await page.getByRole('link', { name: 'My LinkedIn', exact: true }).getAttribute('href'), 'https://www.linkedin.com/in/kareemyah/');
  assert.equal(await page.locator('a[href^="mailto:"]').count(), 0);
  await page.goto(`${base}/#/work/missing`);
  await page.getByRole('heading', { name: 'This idea hasn’t landed yet.' }).waitFor();
  assert.deepEqual(errors, []);
  await page.close();
});

test('mobile routes fit the viewport and reduced motion is respected', async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  for (const route of ['/', '/work', '/practice/documentation', '/practice/curation', '/practice/artworks', '/work/lifta', '/work/a-place-remembered', '/about', '/contact']) {
    await page.goto(`${base}/#${route}`);
    await page.locator('h1').waitFor();
    await page.evaluate(() => document.fonts.ready);
    const sizes = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: innerWidth }));
    assert.ok(sizes.content <= sizes.viewport, `Overflow on ${route}: ${JSON.stringify(sizes)}`);
    if (route === '/') {
      await page.waitForFunction(() => document.querySelector('.constellation-stage')?.dataset.ready === 'true');
      assert.equal(await page.getByRole('button', { name: 'Resume motion' }).getAttribute('aria-pressed'), 'true');
      await page.screenshot({ path: 'test-results/home-mobile.png', fullPage: true });
      await page.getByRole('button', {name:'Explore Lifta',exact:true}).click({force:true});
      await page.getByRole('heading', { name: 'Lifta', exact: true }).waitFor();
    }
    if (route === '/work') await page.screenshot({ path: 'test-results/work-mobile.png', fullPage: true });
  }
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(`${base}/`);
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.ok(fits, 'Small mobile viewport should not overflow');
  for (const route of ['/work', '/practice/documentation', '/practice/curation', '/practice/artworks']) {
    await page.goto(`${base}/#${route}`);
    await page.evaluate(() => document.fonts.ready);
    const heading = await page.locator('h1').evaluate(h => ({width:h.clientWidth,content:h.scrollWidth}));
    assert.ok(heading.content <= heading.width + 1, `Heading must not be clipped on ${route}: ${JSON.stringify(heading)}`);
  }
  await page.close();
});

test('keyboard navigation reaches content and conventional navigation is available', async () => {
  const page = await newPage();
  await page.goto(`${base}/`);
  await page.keyboard.press('Tab');
  assert.equal(await page.locator(':focus').textContent(), 'Skip to content');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator(':focus').getAttribute('id'), 'main');
  const navigation = page.getByRole('navigation', { name: 'Main navigation', exact: true });
  const work = navigation.getByRole('link', { name: /^Work/ });
  await work.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { level: 1, name: 'A practice of documentation.' }).waitFor();
  assert.equal(await work.getAttribute('aria-current'), 'page');
  assert.deepEqual(await navigation.getByRole('link').allTextContents(), ['Work 06', 'About', 'Contact']);
  await page.close();
});

test('constellation camera zoom, drag, focus, reset and pause work in fallback', async () => {
  const page = await newPage({ viewport: { width: 1440, height: 1000 } });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) { return type.startsWith('webgl') ? null : original.call(this, type, ...args); };
  });
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`${base}/`);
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
  await page.getByRole('button',{name:'Explore Lifta',exact:true}).click({force:true});
  assert.equal(await stage.getAttribute('data-transition'),'flying');
  assert.equal(await page.locator('.node-story').count(),0,'Node selection must fly directly, without a card');
  await page.waitForFunction(()=>Number(document.querySelector('.constellation-stage')?.dataset.distance)<65);
  await page.screenshot({path:'test-results/constellation-flight.png'});
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.querySelector('.constellation-stage')?.dataset.transition==='idle');
  await page.waitForFunction(()=>Number(document.querySelector('.constellation-stage').dataset.distance)>85);
  // Allow the cancelled flight's deadline to pass before checking its destination.
  await page.waitForTimeout(1700);
  assert.equal(await page.locator('.image-journey').count(),0,'Escape cancels pending navigation');
  await page.screenshot({path:'test-results/constellation-fallback.png'});
  await page.getByRole('button',{name:'Index',exact:true}).click();
  await page.getByRole('button',{name:'Constellation',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.constellation-stage')?.dataset.ready==='true');
  assert.equal(await page.locator('canvas.network-canvas').count(),1);
  await page.getByRole('button',{name:'Explore Lifta',exact:true}).click({force:true});
  await page.getByRole('heading',{level:1,name:'Lifta',exact:true}).waitFor();
  assert.equal(await page.locator('.image-journey').count(),1);
  assert.equal(await page.locator('canvas.network-canvas, .cosmos-atmosphere').count(),0,'Departure disposes the universe');
  assert.deepEqual(errors,[]);
  await page.close();
});

test('touch pinch changes camera distance',async()=>{
  const page=await newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  await page.goto(`${base}/`);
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
    const page=await newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'},gpuBrowser);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(`${base}/`);await page.waitForFunction(()=>document.querySelector('.constellation-stage')?.dataset.ready==='true');
    assert.equal(await page.locator('.constellation-stage').getAttribute('data-renderer'),'webgl');
    await page.screenshot({path:'test-results/constellation-webgl.png'});
    await page.evaluate(()=>document.querySelector('.network-canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await page.waitForFunction(()=>document.querySelector('.constellation-stage').dataset.renderer==='canvas-perspective');
    await page.getByRole('button',{name:'Zoom in',exact:true}).click();
    await page.waitForFunction(()=>Number(document.querySelector('.constellation-stage').dataset.distance)<70);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto(`${base}/#/work/lifta`);
    await page.waitForFunction(()=>document.querySelector('.image-journey')?.dataset.renderer==='webgl');
    await page.evaluate(()=>document.querySelector('.journey-canvas canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await page.waitForFunction(()=>document.querySelector('.image-journey')?.dataset.renderer==='images');
    await page.getByRole('button',{name:'Chapter 4: What the record holds',exact:true}).click();
    await page.waitForFunction(()=>Number(document.querySelector('.journey-stage').dataset.progress)>2.95);
    assert.ok(Number(await page.locator('.journey-frame').nth(3).evaluate(element=>getComputedStyle(element).opacity))>.9,'Context loss preserves the photographic journey');
    assert.deepEqual(errors,[]);
  } finally {await gpuBrowser.close();}
});

test('archival reconstruction uses the supplied film, supports scrubbing, and releases playback on navigation',async()=>{
  const page=await newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`${base}/#/work/archival-reconstruction`);
  await page.getByRole('heading',{level:1,name:'Reconstructing absence.'}).waitFor();
  const video=page.locator('video').first();
  await page.waitForFunction(()=>document.querySelector('video')?.readyState>=1);
  const facts=await video.evaluate(v=>({duration:v.duration,width:v.videoWidth,height:v.videoHeight,paused:v.paused}));
  assert.equal(facts.duration,4);assert.equal(facts.width,960);assert.equal(facts.height,720);assert.equal(facts.paused,true);
  const scrub=page.getByRole('slider',{name:'Explore the sequence',exact:true});
  await scrub.focus();await scrub.press('End');
  await page.waitForFunction(()=>document.querySelector('video').currentTime>3.5);
  await scrub.press('Home');
  await page.waitForFunction(()=>document.querySelector('video').currentTime<.1);
  await video.evaluate(v=>v.play());
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.2);
  await video.evaluate(v=>v.pause());
  await prepareMemoryCapture(page);
  await page.screenshot({path:'test-results/memory-desktop.png',fullPage:true});
  await page.evaluate(async()=>{window.__memoryVideo=document.querySelector('video');window.__memoryVideo.currentTime=0;await window.__memoryVideo.play();});
  assert.equal(await page.evaluate(()=>window.__memoryVideo.paused),false);
  await page.getByRole('navigation',{name:'Main navigation',exact:true}).getByRole('link',{name:/^Work/}).click();
  await page.getByRole('heading',{name:'A practice of documentation.'}).waitFor();
  assert.equal(await page.evaluate(()=>window.__memoryVideo.paused),true);
  assert.equal(await page.locator('.memory-page').count(),0);
  assert.deepEqual(errors,[]);await page.close();
});

test('archival reconstruction fits mobile and its particle treatment changes visually',async()=>{
  const page=await newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await page.goto(`${base}/#/work/archival-reconstruction`);
  await page.getByRole('heading',{level:1,name:'Reconstructing absence.'}).waitFor();
  await page.getByRole('button',{name:'Particles',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.memory-page canvas')?.dataset.ready==='true');
  assert.equal(await page.getByRole('button',{name:'Resume particle motion',exact:true}).getAttribute('aria-pressed'),'true');
  const slider=page.getByRole('slider',{name:'Materialisation',exact:true});
  await slider.focus();await slider.press('Home');
  const canvas=page.locator('.memory-page canvas').first();
  const before=await canvas.screenshot();
  await slider.press('End');
  const after=await canvas.screenshot();
  assert.equal(before.equals(after),false,'Materialisation must change the rendered image');
  await slider.fill('65');
  await prepareMemoryCapture(page);
  await page.screenshot({path:'test-results/memory-mobile.png',fullPage:true});
  for(const width of [390,320]){
    await page.setViewportSize({width,height:844});
    const dimensions=await page.evaluate(()=>({width:innerWidth,content:document.documentElement.scrollWidth}));
    assert.ok(dimensions.content<=dimensions.width,JSON.stringify(dimensions));
  }
  await page.getByRole('button',{name:'Film',exact:true}).click();
  assert.equal(await page.locator('video').first().isVisible(),true);
  await page.close();
});


test('practice areas filter projects and grandmother testimony remains a distinct project', async () => {
  const page = await newPage({ reducedMotion: 'reduce' });
  const projectLinks = () => page.locator('.practice-card-link, .practice-flagship > a').evaluateAll(links => links.map(link => link.getAttribute('href')).sort());
  await page.goto(`${base}/#/work`);
  await page.locator('.practice-shell').waitFor();
  assert.deepEqual(await projectLinks(), ['a-place-remembered', 'archival-reconstruction', 'frameless-london', 'lifta', 'sheikh-mwanis', 'visualising-saffuriya'].map(slug => `#/work/${slug}`).sort());
  const expected = {
    documentation: ['lifta', 'archival-reconstruction', 'a-place-remembered'],
    curation: ['visualising-saffuriya', 'sheikh-mwanis', 'frameless-london'],
    artworks: [],
  };
  for (const [area, slugs] of Object.entries(expected)) {
    await page.getByRole('navigation', { name: 'Portfolio areas', exact: true }).locator(`a[href="#/practice/${area}"]`).click();
    await page.locator(`#practice-area-${area}`).waitFor();
    assert.equal(await page.locator('.practice-area').count(), 1);
    assert.equal(await page.locator(`.practice-area-nav a[href="#/practice/${area}"]`).getAttribute('aria-current'), 'page');
    assert.deepEqual(await projectLinks(), slugs.map(slug => `#/work/${slug}`).sort());
    if (area === 'artworks') {
      assert.equal(await page.locator('.practice-empty').isVisible(), true);
      assert.equal(await page.locator('.practice-shell img').count(), 0);
    }
  }
  await page.goto(`${base}/#/work/a-place-remembered`);
  await page.getByRole('heading', { level: 1, name: 'A Place Remembered', exact: true }).waitFor();
  assert.equal(await page.locator('video, .memory-page').count(), 0, 'Grandmother project must not borrow the archival film');
  const steps = page.locator('details.practice-step');
  assert.equal(await steps.count(), 3);
  assert.deepEqual(await steps.locator('summary > span:nth-child(2)').allTextContents(), ['Testimony', 'Evidence', 'Interpretation']);
  assert.equal(await steps.first().getAttribute('open'), '');
  await steps.first().locator('summary').focus();
  await page.keyboard.press('Enter');
  assert.equal(await steps.first().getAttribute('open'), null);
  await steps.nth(1).locator('summary').focus();
  await page.keyboard.press('Enter');
  assert.equal(await steps.nth(1).getAttribute('open'), '');
  assert.equal(await steps.nth(1).locator('p').isVisible(), true);
  for (const [slug, heading] of [['visualising-saffuriya', 'Visualising Saffuriya'], ['sheikh-mwanis', 'Sheikh Mwanis'], ['frameless-london', 'Palestinian places at FRAMELESS']]) {
    await page.goto(`${base}/#/work/${slug}`);
    await page.getByRole('heading', { level: 1, name: heading, exact: true }).waitFor();
    assert.ok(await page.locator('.practice-credits a').count());
    const caseImages=page.locator('.practice-detail img');
    assert.ok(await caseImages.count()>=2,`${slug} should show real project imagery`);
    await decodeImages(caseImages);
    assert.ok((await caseImages.evaluateAll(images=>images.map(image=>image.getAttribute('src')))).every(src=>src.startsWith(`${basePath}/media/projects/`)));

  }
  await page.goto(`${base}/#/memory`);
  await page.getByRole('heading', { level: 1, name: 'Reconstructing absence.' }).waitFor();
  assert.equal(await page.locator('video').count(), 1, 'Legacy memory URL remains an alias for the archival film');
  await page.close();
});

test('unavailable canvas leaves the source film accessible', async () => {
  const page = await newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) { return type === '2d' ? null : original.call(this, type, ...args); };
  });
  await page.goto(`${base}/#/work/archival-reconstruction`);
  await page.getByRole('heading', { level: 1, name: 'Reconstructing absence.' }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Particles', exact: true }).isDisabled(), true);
  assert.equal(await page.locator('.memory-video').isVisible(), true);
  assert.match(await page.locator('#memory-viewer-status').innerText(), /film remains available/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('Lifta travels through four decoded photographs with wheel and keyboard chapter controls', async () => {
  const page=await newPage({viewport:{width:1440,height:1000}});
  const errors=[],failed=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)failed.push(response.url());});
  await page.goto(`${base}/#/work/lifta`);
  await page.getByRole('heading',{level:1,name:'Lifta',exact:true}).waitFor();
  const images=page.locator('.journey-frame img');
  assert.equal(await images.count(),4);
  const sourcePaths=await images.evaluateAll(nodes=>nodes.map(image=>image.getAttribute('src')));
  assert.equal(new Set(sourcePaths).size,4,'Every photographic chapter has a distinct image');
  assert.ok(sourcePaths.every(src=>src.startsWith(`${basePath}/media/lifta/`)));
  for(const image of await images.all())await image.evaluate(img=>img.decode());
  assert.ok((await images.evaluateAll(nodes=>nodes.map(image=>image.naturalWidth))).every(width=>width>=600));
  await page.waitForFunction(()=>document.querySelector('.journey-stage')?.dataset.chapter==='1');
  assert.equal(await page.locator('.image-journey').getAttribute('data-motion'),'spatial');
  await page.mouse.move(1100,600);await page.mouse.wheel(0,950);
  await page.waitForFunction(()=>Number(document.querySelector('.journey-stage').dataset.progress)>.3);
  assert.ok(await page.evaluate(()=>scrollY>0),'Wheel input must retain native document scrolling');
  const chapters=page.getByRole('navigation',{name:'Photographic chapters'}).getByRole('button');
  await chapters.nth(3).focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>Number(document.querySelector('.journey-stage').dataset.progress)>2.95);
  assert.equal(await chapters.nth(3).getAttribute('aria-current'),'step');
  assert.match(await page.locator('.journey-caption').innerText(),/What the record holds/);
  await page.locator('.journey-stage').screenshot({path:'test-results/lifta-fourth-chapter.png'});
  await chapters.first().click();
  await page.waitForFunction(()=>Number(document.querySelector('.journey-stage').dataset.progress)<.05);
  await page.locator('.journey-stage').screenshot({path:'test-results/lifta-first-chapter.png'});
  await page.getByRole('button',{name:'Read the project'}).click();
  assert.equal(await page.locator(':focus').getAttribute('id'),'lifta-record');
  await page.getByRole('heading',{name:'The record of a place.'}).waitFor();
  await page.locator('.practice-back').click();
  await page.getByRole('heading',{name:'A practice of documentation.'}).waitFor();
  assert.equal(await page.locator('.image-journey, .journey-canvas canvas').count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);await page.close();
});

test('Lifta supports native touch scrolling and static reduced-motion photographs at 320px', async () => {
  const page=await newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await page.goto(`${base}/#/work/lifta`);
  await page.waitForFunction(()=>document.querySelector('.journey-stage')?.dataset.chapter==='1');
  const session=await page.context().newCDPSession(page);
  // Dispatch a real swipe sequence: Chromium's synthetic scroll gesture can emit
  // pointer moves without invoking native scrolling in headless mobile mode.
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:200,y:620,id:1}]});
  for(let y=590;y>=200;y-=30){
    await page.waitForTimeout(35);
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:200,y,id:1}]});
  }
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForFunction(()=>Number(document.querySelector('.journey-stage').dataset.progress)>.25);
  assert.ok(await page.evaluate(()=>scrollY>0));
  await page.screenshot({path:'test-results/lifta-touch.png'});
  await page.setViewportSize({width:390,height:568});
  await page.waitForFunction(()=>document.querySelector('.image-journey')?.dataset.motion==='compact');
  assert.equal(await page.locator('.journey-stage').evaluate(element=>getComputedStyle(element).position),'relative','Short viewports must not clip a sticky stage');
  assert.ok(await page.locator('h1').evaluate(heading=>heading.getBoundingClientRect().top<document.querySelector('.journey-frame').getBoundingClientRect().top),'Title precedes the compact photo sequence');
  await page.close();
  const reduced=await newPage({viewport:{width:320,height:740},reducedMotion:'reduce'});
  await reduced.goto(`${base}/#/work/lifta`);
  await reduced.locator('.journey-reduced').waitFor();
  assert.equal(await reduced.locator('.journey-frame').count(),4);
  await decodeImages(reduced.locator('.journey-frame img'));
  for(const figure of await reduced.locator('.journey-frame').all()){
    const style=await figure.evaluate(element=>({position:getComputedStyle(element).position,opacity:getComputedStyle(element).opacity,transform:getComputedStyle(element).transform}));
    assert.equal(style.position,'relative');assert.equal(style.opacity,'1');assert.equal(style.transform,'none');
  }
  assert.equal(await reduced.locator('.journey-canvas canvas').count(),0,'Reduced motion does not initialise a spatial camera');
  assert.ok(await reduced.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await reduced.screenshot({path:'test-results/lifta-reduced-mobile.png',fullPage:true});
  await reduced.close();
});

test('sound begins only after entry and remains controllable across navigation', async () => {
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${base}/`);
  const sound=page.locator('.soundscape-root');
  await page.getByRole('dialog').waitFor();
  assert.equal(await sound.getAttribute('data-context'),'uninitialized');
  assert.equal(await sound.getAttribute('data-state'),'quiet');
  await page.screenshot({path:'test-results/sound-entrance.png'});
  await page.getByRole('button',{name:'Enter with sound',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.soundscape-root').dataset.state==='playing');
  assert.equal(await sound.getAttribute('data-context'),'running');
  assert.equal(await page.getByRole('dialog').isVisible(),false);
  await page.getByRole('navigation',{name:'Main navigation',exact:true}).getByRole('link',{name:/^Work/}).click();
  await page.getByRole('heading',{name:'A practice of documentation.'}).waitFor();
  assert.equal(await sound.getAttribute('data-state'),'playing','Route changes retain the enabled soundscape');
  await page.getByRole('button',{name:'Sound volume',exact:true}).click();
  const volume=page.getByRole('slider',{name:'Volume',exact:true});
  await volume.press('Home');await volume.press('ArrowRight');
  assert.equal(await volume.inputValue(),'1');
  assert.equal(await page.locator('.soundscape-volume-label output').textContent(),'1%');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.soundscape-volume-panel').isVisible(),false);
  await page.getByRole('button',{name:'Sound on',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.soundscape-root').dataset.context==='suspended');
  assert.equal(await sound.getAttribute('data-state'),'quiet');
  await page.getByRole('button',{name:'Sound off',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.soundscape-root').dataset.state==='playing');
  assert.deepEqual(errors,[]);await page.close();
});

test('quiet entry opens the portfolio without creating an audio context', async () => {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await page.goto(`${base}/`);
  await page.getByRole('button',{name:'Enter quietly',exact:true}).click();
  assert.equal(await page.getByRole('dialog').isVisible(),false);
  assert.equal(await page.locator('.soundscape-root').getAttribute('data-context'),'uninitialized');
  await page.getByRole('navigation',{name:'Main navigation',exact:true}).getByRole('link',{name:/^Work/}).click();
  await page.getByRole('heading',{name:'A practice of documentation.'}).waitFor();
  assert.equal(await page.locator('.soundscape-root').getAttribute('data-context'),'uninitialized');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.close();
});

function requestWithHost(host) {
  return new Promise((resolve, reject) => {
    const response = request(`${base}/`, { headers: { Host: host } }, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    response.on('error', reject);
    response.end();
  });
}

test('authenticated preview hostname is accepted while unknown hosts are blocked', async () => {
  const configuredHosts = viteConfig.preview.allowedHosts;
  assert.ok(Array.isArray(configuredHosts) && configuredHosts.length > 0);
  const previewHost = configuredHosts.find(host => typeof host === 'string' && host.endsWith('--preview.chatgpt.site'));
  assert.ok(previewHost && !previewHost.startsWith('.'), 'An exact authenticated preview hostname must be configured');
  assert.ok(viteConfig.server.allowedHosts.includes(previewHost), 'Development and preview must accept the same hostname');
  const allowed = await requestWithHost(previewHost);
  assert.equal(allowed.status, 200);
  assert.match(allowed.body, /id="main"/);
  const blocked = await requestWithHost('unapproved-portfolio-host.example');
  assert.equal(blocked.status, 403);
  assert.match(blocked.body, /Blocked request/);
});
