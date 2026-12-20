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

// Use native key activation and scrolling. A synthetic click isn't a choice.
async function signals(browser, name) {
  const page = await browser.newPage({viewport:{width:900,height:600}});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const request = route.request();
    if (request.method() === 'GET' && request.url().startsWith(url)) return route.continue();
    errors.push('Unexpected request');
    return route.abort();
  });
  const fixture = (path,body) => page.route(url + path, route => route.fulfill({
    contentType:'text/html',body:'<!doctype html>' + body,
  }));
  await fixture('keys', `<a data-play href="/hidden">Play</a>
    <button data-play>Start</button><button id="another">Options</button><button data-game>Move</button>
    <p style="height:2000px">Long page</p>
    <script type="module">import { firstTap } from './first-tap.js'; window.tap = firstTap;</script>`);
  await fixture('hidden', `<button data-game>Move</button><script type="module">
    import { firstTap } from './first-tap.js'; window.tap = firstTap;
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    window.permit = true;
    firstTap.start({ gamePage:true, instrumented:true, allowed:()=>window.permit });
    firstTap.loaded(); firstTap.control();
  </script>`);
  const visit = () => page.evaluate(() => tap.visit());
  const reset = () => page.evaluate(() => {tap.stop();tap.start({instrumented:true});});
  const hidden = value => page.evaluate(value => {
    Object.defineProperty(document,'hidden',{value,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
  }, value);
  await page.goto(url+'keys');
  await hidden(true);
  await reset();
  assert.equal(await visit(), null, 'a hidden landing does not establish an arrival');
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  await hidden(false);
  assert.equal((await visit()).new,true);
  await page.evaluate(()=>tap.start({allowed:()=>false}));
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  const stored = await page.evaluate(() => {
    tap.stop();
    localStorage.setItem('consent','yes');
    sessionStorage.setItem('choice','yes');
    const options = {ignoreStorage:['consent','choice']};
    tap.start(options);
    const fresh = tap.visit().new;
    sessionStorage.removeItem('first-tap:tab');
    tap.start(options);
    const later = tap.visit().new;
    tap.stop();
    localStorage.setItem('consent-old','yes');
    tap.start(options);
    const other = tap.visit().new;
    tap.stop();
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {throw new Error('Blocked');};
    const blocked = [true,false,null,undefined].map(newVisit => {
      tap.start({newVisit});
      return tap.visit().new;
    });
    Storage.prototype.setItem = write;
    return {fresh,later,other,blocked};
  });
  assert.deepEqual(stored,{fresh:true,later:false,other:false,blocked:[true,false,null,null]});
  await assert.rejects(page.evaluate(()=>tap.start({ignoreStorage:['first-tap:seen']})),/exact site key/);
  await reset();
  for (const key of ['Shift','Control','Tab','Escape']) await page.keyboard.press(key);
  assert.equal((await visit()).action,'none');
  await page.locator('a').press('Space');
  await page.waitForFunction(()=>scrollY>0);
  assert.equal((await visit()).action,'scroll');
  assert.equal((await visit()).play,false);
  for (const key of ['PageDown','ArrowDown']) {
    await page.goto(url+'keys');
    await reset();
    // Give WebKit time to start native scrolling before the key is released.
    await page.keyboard.press(key,{delay:220});
    await page.waitForFunction(()=>scrollY>0);
    assert.equal((await visit()).action,'scroll');
  }
  await page.goto(url+'keys');
  await reset();
  await page.locator('#another').press('Enter');
  assert.equal((await visit()).action,'other');
  await reset();
  await page.locator('button[data-play]').evaluate(button => {
    button.addEventListener('keydown',event=>event.preventDefault(),{once:true});
  });
  await page.locator('button[data-play]').press('Enter');
  assert.equal((await visit()).action,'none','a prevented key press never activates Play');
  await page.locator('button[data-play]').press('Space');
  assert.equal((await visit()).action,'play');
  assert.ok(Number.isFinite((await visit()).play));
  await hidden(true);
  await page.evaluate(()=>{tap.loaded();tap.control();tap.pause();});
  await hidden(false);
  await page.locator('[data-game]').press('ArrowRight');
  const paused = await visit();
  assert.equal(paused.loaded,true);
  assert.equal(paused.control,true);
  assert.equal(paused.active,false,'an intervening pause unarms the clock');
  await page.evaluate(()=>tap.control());
  await page.locator('[data-game]').press('ArrowRight');
  assert.ok(Number.isFinite((await visit()).active),'the same key still counts as a game control');

  // Crossing documents while the game loads in the background.
  await reset();
  await page.locator('a').press('Enter');
  await page.waitForURL(url+'hidden');
  await page.waitForLoadState();
  await page.locator('button').click();
  const ready = await visit();
  assert.equal(ready.action,'play');
  for (const stage of ['pageLoaded','loaded','control']) assert.equal(ready[stage],true,stage+' untimed');
  assert.equal(ready.input,false);
  assert.equal(ready.active,false);
  await hidden(false);
  await page.locator('button').click();
  const moved = await visit();
  assert.ok(Number.isFinite(moved.active) && Number.isFinite(moved.input));
  assert.ok(moved.seconds < .5,'only an input in view can start the clock');
  await hidden(true);
  await page.evaluate(()=>{window.permit=false; tap.control(); window.permit=true;});
  await hidden(false);
  assert.equal(await visit(),null,'granting again cannot revive a revoked visit');
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('first-tap:seen'),sessionStorage.getItem('first-tap:tab'),localStorage.consent,sessionStorage.choice]),[null,null,'yes','yes']);
  await page.reload();
  await hidden(false);
  assert.equal(await visit(),null,'a game without a matching Play is not a visit');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name + ': consent keys, blocked storage, keyboard, background launch and withdrawal passed.');
}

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
  const rule = 'Light all nine tiles. Tap to flip a tile and its neighbours, except diagonals.';
  const visible = selector => page.locator(selector).isVisible();
  const text = selector => page.locator(selector).innerText();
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
  assert.equal(await text('#message'),rule);
  assert.equal(await visible('#grid'),false);
  assert.equal(await visible('#meter'),false);
  assert.equal(await visit(), null);
  assert.deepEqual(await storage(), [0,0]);
  await tap('#yes');
  await page.clock.runFor(200);
  await shot('play');
  assert.equal(await visible('#grid'),false);
  assert.ok(await visible('#meter'));
  assert.equal(await text('#elapsed'),'0.0 / 15 s');
  assert.equal(await text('#download'),'No download yet.');
  assert.equal(await text('#stop'),'Stop & clear');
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
  assert.equal(await text('#message'),rule);
  assert.equal(await visible('#grid'),false);
  await tap('#begin');
  await advance(1000);
  assert.ok(await visible('#grid'));
  assert.equal(await text('#message'),rule);
  assert.equal(await text('#elapsed'),'0.0 / 15 s');
  const ready = {...menu, input:.4, control:.4};
  assert.deepEqual(await visit(), ready);
  await page.evaluate(() => document.querySelector('#grid button').dispatchEvent(new PointerEvent('pointerdown', {bubbles:true})));
  assert.deepEqual(await visit(), ready);
  await tap('#grid button:nth-child(1)');
  const active = {...ready, active:1.4, seconds:0, uncapped:0};
  assert.deepEqual(await visit(), active);
  const board = () => page.locator('#grid button').evaluateAll(tiles =>
    tiles.map(t=>t.getAttribute('aria-pressed')==='true' ? '1' : '0').join(''));
  assert.equal(await board(),'101001110');
  await advance(8000);
  await tap('#grid button:nth-child(2)');
  await tap('#pause');
  await advance(28000);
  assert.deepEqual(await visit(), {...active,seconds:8,uncapped:8});
  assert.equal(await text('#elapsed'),'8.0 / 15 s');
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
  assert.equal(await text('#elapsed'),'15.0 s');
  assert.equal(await text('#download'),'No download yet.');
  await shot('puzzle');
  const result = await visit();
  if (name === 'chromium') {
    const [download] = await Promise.all([page.waitForEvent('download'),tap('#save')]);
    await download.saveAs(folder + '/made-up.jsonl');
    assert.deepEqual(JSON.parse(readFileSync(folder + '/made-up.jsonl')),result);
    assert.match(await text('#download'),/Download started/);
    assert.match(await text('#status'),/15 seconds of active play reached/);
    await shot('saved');
  }
  await advance(1400);
  await tap('#grid button:nth-child(5)');
  await page.clock.runFor(300);
  assert.equal(await text('#elapsed'),'16.6 s');
  if (name === 'chromium') assert.match(await text('#download'),/changed since the download/);
  await tap('#stop');
  assert.ok(await visible('#yes'));
  assert.equal(await visible('#grid'),false);
  assert.equal(await visible('#meter'),false);
  assert.equal(await page.locator('#time').getAttribute('value'),'0');
  assert.equal(await page.locator('#download').textContent(),'');
  assert.deepEqual(await storage(),[0,0]);
  assert.equal(await visit(),null);
  assert.equal(posts.length,0);
  await tap('#no');
  await tap('#play');
  await page.clock.runFor(400);
  await tap('#begin');
  for (const n of [1,5,9]) await tap('#grid button:nth-child(' + n + ')');
  assert.ok(await visible('#again'));
  assert.equal(await visible('#meter'),false);
  assert.equal(await visible('#save'),false);
  assert.deepEqual(await storage(),[0,0]);
  assert.equal(await visit(),null);
  await tap('#reset');
  assert.ok(await visible('#yes'));
  assert.equal(await visible('#grid'),false);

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
  assert.equal(await visible('#grid'),false);
  await tap('#yes');
  await shot('desktop');
  await tap('#play');
  await page.clock.runFor(400);
  await tap('#begin');
  await tap('#grid button:nth-child(1)');
  await advance(1700);
  for (const n of [5,9]) await tap('#grid button:nth-child(' + n + ')');
  assert.equal((await visit()).completed,true);
  assert.ok(await visible('#meter'));
  assert.equal(await text('#elapsed'),'1.7 / 15 s');
  assert.match(await text('#status'),/finish counts/);
  assert.equal(await text('#download'),'No download yet.');
  await shot('solved');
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
    try {
      await exercise(browser,engine.name());
      await signals(browser,engine.name());
    } finally { await browser.close(); }
  }
} finally { server.close(); }
