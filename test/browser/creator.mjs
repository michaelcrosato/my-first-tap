// Made-up visits, on the local example only. Run with --all for three engines.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';
import { demo } from '../../examples/site/serve.mjs';
import { readRows } from '../../src/deltas.js';
import { countVisits } from '../../src/counts.js';

const {server, url} = await demo();
const folder = 'private/creator';
mkdirSync(folder, {recursive:true});
const engines = process.argv.includes('--all') ? [chromium,firefox,webkit] : [chromium];

async function exercise(browser, name) {
  const page = await browser.newPage({viewport:{width:390,height:844}, hasTouch:true});
  page.setDefaultTimeout(5000);
  const errors = [], posts = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => {
    assert.ok(req.url().startsWith(url));
    if (req.method() !== 'GET') posts.push(req);
  });
  await page.route('**/events', route => route.fulfill({status:204}));
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start + 1000));
  await page.goto(url);
  const tap = selector => page.locator(selector).tap();
  const advance = ms => page.clock.fastForward(ms);
  const visit = () => page.evaluate(async () => (await import('/first-tap.js')).firstTap.visit());
  const storage = () => page.evaluate(() => [localStorage.length, sessionStorage.length]);
  const hide = hidden => page.evaluate(value => {
    Object.defineProperty(document, 'hidden', {configurable:true, value});
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  const shot = async label => {
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    if (name === 'chromium') await page.screenshot({path:folder + '/' + label + '.png',fullPage:true});
  };
  await shot('choice');
  assert.equal(await visit(), null);
  assert.deepEqual(await storage(), [0,0]);
  await tap('#yes');
  await page.clock.runFor(200);
  await shot('play');
  const idle = {
    kind:'players', new:true, arrived:0, usable:0, scrolled:false, action:'none', play:false,
    found:false, pageLoaded:false, loaded:false, input:false, control:false, active:false,
  };
  const initial = await visit();
  // Browser startup can use a few timer ticks before the clock is paused.
  assert.ok(initial.arrived <= .2 && initial.usable <= .2);
  Object.assign(idle,{arrived:initial.arrived,usable:initial.usable});
  assert.deepEqual(initial, idle);
  await tap('#play');
  const loading = {...idle, action:'play', play:initial.arrived + .2, found:true, pageLoaded:0};
  loading.play = Math.round(loading.play * 10)/10;
  assert.deepEqual(await visit(), loading);
  await page.clock.runFor(400);
  const menu = {...loading, loaded:.3};
  assert.deepEqual(await visit(), menu);
  await tap('#begin');
  await advance(1000);
  const ready = {...menu, input:.4, control:.4};
  assert.deepEqual(await visit(), ready);
  await page.evaluate(() => document.querySelector('#grid button').dispatchEvent(new PointerEvent('pointerdown', {bubbles:true})));
  assert.deepEqual(await visit(), ready);
  await tap('#grid button:nth-child(1)');
  const active = {...ready, active:1.4, seconds:0, uncapped:0};
  assert.deepEqual(await visit(), active);
  await advance(8000);
  await tap('#grid button:nth-child(2)');
  await tap('#pause');
  await advance(28000);
  assert.deepEqual(await visit(), {...active,seconds:8,uncapped:8});
  await tap('#pause');
  await tap('#grid button:nth-child(3)');
  await advance(4000);
  await hide(true);
  await advance(90000);
  await hide(false);
  await tap('#grid button:nth-child(4)');
  assert.deepEqual(await visit(), {...active,seconds:8,uncapped:8});
  await advance(7000);
  await tap('#grid button:nth-child(5)');
  assert.deepEqual(await visit(), {...active,seconds:15,uncapped:15});
  await page.clock.runFor(260);
  assert.match(await page.locator('#status').textContent(),/15 seconds of active play reached/);
  await shot('puzzle');
  const result = await visit();
  if (name === 'chromium') {
    const [download] = await Promise.all([page.waitForEvent('download'),tap('#save')]);
    await download.saveAs(folder + '/made-up.jsonl');
    assert.deepEqual(JSON.parse(readFileSync(folder + '/made-up.jsonl')),result);
    assert.match(await page.locator('#status').textContent(),/Download started/);
    await shot('saved');
  }
  await tap('#stop');
  assert.deepEqual(await storage(),[0,0]);
  assert.equal(await visit(),null);
  assert.equal(posts.length,0);

  // An optional same-origin collector receives additive counts and no URL,
  // input values, pointer positions or credentials.
  await page.reload();
  await page.evaluate(async () => {
    const { firstTap } = await import('/first-tap.js');
    window.permitted = false;
    window.beginCount = () => firstTap.start({allowed:()=>window.permitted,instrumented:true,endpoint:'/events'});
    window.beginCount();
  });
  assert.deepEqual(await storage(),[0,0]);
  await page.evaluate(() => {
    document.cookie = 'demo=sample';
    document.querySelector('#play').hidden = false;
    window.permitted = true;
    window.beginCount();
  });
  await page.clock.runFor(100);
  await tap('#play');
  await page.clock.runFor(400);
  await tap('#begin');
  await page.keyboard.down('z');
  await advance(5100);
  await page.keyboard.up('z');
  await hide(true);
  await hide(false);
  await advance(3000);
  await page.keyboard.down('z');
  await advance(11000);
  await page.keyboard.up('z');
  await hide(true);
  await hide(true);
  await hide(false);
  const sent = await visit();
  assert.equal(sent.seconds,16.1);
  await page.evaluate(() => { window.permitted = false; });
  await hide(true);
  assert.deepEqual(await storage(),[0,0]);
  assert.equal(posts.length,2);
  for (const request of posts) {
    assert.equal(request.url(),url+'events');
    assert.equal(await request.headerValue('cookie'),null);
    assert.equal(await request.headerValue('referer'),null);
    assert.doesNotMatch(request.postData(), /pointer|"z"|KeyZ|pageX|clientY|cookie|token|demo=|sessionId/i);
  }
  const payloads = posts.map(req=>req.postDataJSON());
  assert.deepEqual(readRows(payloads),countVisits([sent]));
  if (name === 'chromium') writeFileSync(folder + '/requests.jsonl', payloads.map(p=>JSON.stringify(p)).join('\n')+'\n');

  await page.setViewportSize({width:1280,height:900});
  await page.reload();
  await tap('#yes');
  await shot('desktop');
  await tap('#play');
  await page.clock.runFor(400);
  await tap('#begin');
  for (const n of [1,5,9]) await tap('#grid button:nth-child(' + n + ')');
  assert.equal((await visit()).completed,true);
  await tap('#again');
  assert.equal((await visit()).replayed,true);
  // A same-tab link transfers the visit, even across separate JS heaps.
  await page.evaluate(async () => (await import('/first-tap.js')).firstTap.stop());
  const serve = (path, body) => page.route(url + path, route => route.fulfill({contentType:'text/html',body}));
  await serve('landing', `<a data-play href="/game">Play</a><script type="module">
    import { firstTap } from './first-tap.js'; firstTap.start();
  </script>`);
  await serve('game', `<button data-game>Move</button><script type="module">
    import { firstTap } from './first-tap.js'; firstTap.start({gamePage:true});
    firstTap.loaded(); firstTap.control();
  </script>`);
  await page.goto(url + 'landing');
  await page.clock.runFor(100);
  await page.locator('a').tap();
  await page.waitForURL(url + 'game');
  await page.locator('button').tap();
  const next = await visit();
  assert.equal(next.new,true);
  assert.equal(next.action,'play');
  for (const key of ['arrived','usable','play','pageLoaded','loaded','input','control','active']) {
    assert.ok(Number.isFinite(next[key]), key + ' missing on next page');
  }
  await page.reload();
  assert.equal((await visit()).new,true);
  await advance(31 * 60 * 1000);
  await page.goto(url + 'landing');
  // A navigation's pagehide ends the last active period. Age it by 31 minutes.
  await page.evaluate(() => {
    const key = 'first-tap:tab';
    const row = JSON.parse(sessionStorage[key]);
    row.last -= 31 * 60 * 1000;
    sessionStorage[key] = JSON.stringify(row);
  });
  await page.evaluate(async () => (await import('/first-tap.js')).firstTap.start());
  assert.equal((await visit()).new,false);
  assert.deepEqual(errors,[]);
  console.log(name + ': consent, no tap, load, menu, pause, hidden page, 15s, export, two count sends and replay passed.');
}

try {
  for (const engine of engines) {
    const browser = await engine.launch();
    try { await exercise(browser,engine.name()); } finally { await browser.close(); }
  }
} finally { server.close(); }
