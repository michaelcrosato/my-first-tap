// Isolated, made-up wait times. The browser cannot reach the network.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';

const home = 'http://127.0.0.1:7300/';
const files = new Map([['',`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="speed.css">
<link rel="stylesheet" href="wait-demo.css"><title>Made-up loading waits</title>
<main id="content" class="speed"><div class="speed-results"><div class="panel" id="host"></div></div></main>
<script type="module">
  import {mountWaitDemo} from './wait-demo.js';
  window.show = settings => {
    window.closeDemo?.();
    window.closeDemo = mountWaitDemo(document.querySelector('#host'),settings);
  };
</script>`]]);
for (const name of ['style.css','speed.css','wait-demo.css','wait-demo.js']) {
  files.set(name,readFileSync(new URL('../../dashboard/'+name,import.meta.url)));
}
const output = 'private/wait-demo';
mkdirSync(output,{recursive:true});

async function check(browser,width) {
  const name = browser.browserType().name();
  const p = await browser.newPage({viewport:{width,height:820},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{
    const req = route.request(), key = req.url().slice(home.length);
    if (req.method()!=='GET' || !req.url().startsWith(home) || !files.has(key)) {
      errors.push(req.url());
      return route.abort();
    }
    return route.fulfill({contentType:key.endsWith('.js')?'text/javascript':key?'text/css':'text/html',body:files.get(key)});
  });
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await p.goto(home);
  await p.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  const summary = p.locator('summary'), action = p.locator('.wd-action'), status = p.locator('[role=status]');
  const show = settings => p.evaluate(data=>window.show(data),settings);
  const practice = p.locator('.wd-practice');
  const photo = async label=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if (name==='chromium') await p.screenshot({path:output+'/'+width+'-'+label+'.png'});
  };
  await show({family:'race',arm:'a',waitMs:5000});
  assert.equal(await summary.count(),0);
  await show({family:'ferry',waitMs:10000,documentMs:10000,measured:true});
  assert.ok(await action.isHidden());
  await summary.click();
  await p.clock.fastForward(15000);
  assert.equal(await action.innerText(),'Try the hint');
  assert.match(await status.innerText(),/Ready to try/);
  assert.equal(await p.locator('li').count(),2);
  await action.tap();
  assert.equal(await practice.count(),0);
  await photo('ferry');
  await p.clock.fastForward(10000);
  assert.equal(await status.innerText(),'Game page loaded.');
  assert.equal(await action.innerText(),'Replay');

  await show({family:'engine',waitMs:5500,documentMs:5500,measured:false});
  await summary.click();
  await action.click();
  assert.match(await p.locator('#host').innerText(),/New Game/);
  assert.match(await p.locator('#host').innerText(),/example wait/);
  await action.press('Escape');
  assert.ok(await action.isHidden());

  for (const arm of ['a','b']) {
    await show({family:'race',arm,waitMs:12000,documentMs:3000,measured:true});
    assert.match(await p.locator('.wd-note').textContent(),/measured wait of about 12 seconds/);
    await summary.click();
    await action.press('Enter');
    assert.ok(await practice.isVisible());
    assert.equal(await p.locator('li[aria-current]').evaluate(el=>getComputedStyle(el,'::before').animationName),'none');
    await p.keyboard.press('ArrowLeft');
    assert.equal(await p.locator('output').textContent(),'Left');
    await p.locator('button[data-side=right]').tap();
    assert.equal(await p.locator('output').textContent(),'Right');
    await p.clock.fastForward(3000);
    assert.match(await status.innerText(),arm==='a'?/Preparing the garage/:/Preparing the rain grid/);
    await photo('race-'+arm);
    await p.clock.fastForward(9000);
    assert.match(await status.innerText(),arm==='a'?/Garage ready/:/Rain grid ready for countdown/);
    assert.ok(await practice.isHidden());
    assert.equal(await action.innerText(),'Replay');
  }
  await action.click();
  await summary.click();
  await p.locator('.wd-board[data-state=idle]').waitFor({state:'attached'});
  await summary.click();
  assert.ok(await practice.isHidden());
  for (const type of ['visibilitychange','pagehide','hashchange']) {
    await action.click();
    assert.ok(await practice.isVisible());
    await p.evaluate(type=>{
      if (type==='visibilitychange') {
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event(type));
        delete document.hidden;
      } else dispatchEvent(new Event(type));
    },type);
    await p.clock.fastForward(15000);
    assert.ok(await practice.isHidden());
    assert.equal(await status.innerText(),'Preview stopped');
  }
  await action.click();
  await p.evaluate(()=>{window.closeDemo(); window.closeDemo();});
  await p.clock.fastForward(15000);
  assert.equal(await summary.count(),0);
  assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie]),[0,0,'']);
  assert.deepEqual(errors,[]);
  await p.close();
  console.log(name,width,'passed wait thresholds, real milestones, optional steering and cleanup.');
}

for (const engine of process.argv.includes('--all')?[chromium,firefox,webkit]:[chromium]) {
  const browser=await engine.launch(engine===chromium ? {args:['--disable-gpu']} : {});
  try { for (const width of [320,1280]) await check(browser,width); }
  finally { await browser.close(); }
}
