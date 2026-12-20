// Every URL, including subframes and popups, is intercepted. Serve only
// the actual Pages bundle from memory. Never tap a live game or send a note.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import { pages } from '../../dashboard/build.js';

const files = pages();
const catalog = JSON.parse(files.get('catalog.json'));
const group = family => catalog.filter(b=>b.family===family);
const base = 'http://127.0.0.1:7300/my-first-tap/dashboard/';
const mime = {html:'text/html',png:'image/png',jpg:'image/jpeg',css:'text/css',js:'text/javascript',json:'application/json'};
const paths = ['ad.html','index.html','start.html','control.html'];
const stages = ['Ad','Landing','Game menu','First move'];

async function inspect(browser,width,height) {
  const name = browser.browserType().name();
  const phone = width < 760;
  const context = await browser.newContext({viewport:{width,height},hasTouch:phone,serviceWorkers:'block'});
  const errors = [];
  await context.route('**/*',route=>{
    const req = route.request(), url = req.url();
    const file = url.slice(base.length) + (url.endsWith('/')?'index.html':'');
    if (req.method()==='GET' && url.startsWith(base) && files.has(file)) {
      return route.fulfill({contentType:mime[file.split('.').at(-1)],body:files.get(file)});
    }
    errors.push(req.method()+' '+url);
    return route.abort();
  });
  await context.routeWebSocket('**/*',socket=>{errors.push('Unexpected socket');return socket.close();});
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('popup',popup=>{errors.push('Unexpected tab');return popup.close();});
  const activate = el => phone ? el.tap() : el.click();
  const picker = page.locator('#campaign-build');
  const family = page.locator('#campaign-game');
  const preview = page.frameLocator('.cp-frame iframe');
  const notes = page.locator('.cp-choices button');
  const selected = () => page.locator('.cp-choices [aria-pressed=true]').allTextContents();
  const storage = () => page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]);
  const seen = paths.map(()=>new Set());

  async function check(b,n) {
    const path = base+'campaigns/'+b.id+'/'+paths[n];
    const state = await page.waitForFunction(({id,path,n})=>{
      const frame = document.querySelector('.cp-frame iframe');
      const doc = frame?.contentDocument;
      if (doc?.body?.dataset.build!==id || !doc.images[0]?.naturalWidth ||
          doc.URL + (doc.URL.endsWith('/')?'index.html':'')!==path ||
          location.hash!=='#campaigns?build='+id+'&step='+(n+1)) return;
      const image = doc.images[0];
      return {
        image:image.currentSrc, alt:image.alt, title:frame.title,
        fits:document.documentElement.scrollWidth<=innerWidth+1 &&
          doc.documentElement.scrollWidth<=doc.documentElement.clientWidth+1,
        credit:document.querySelector('.cp-credit').textContent,
        stage:document.querySelector('.cp-stages [aria-pressed=true]')?.dataset.step,
        open:document.querySelector('.cp-actions [data-page]').href,
        speed:document.querySelector('.cp-tools [data-speed]').hash,
        builds:document.querySelector('.cp-aside [data-builds]').hash,
      };
    },{id:b.id,path,n});
    const result = await state.jsonValue();
    await state.dispose();
    const screens = base+'images/screens/'+b.id+'/';
    const art = b.family==='ferry' ? base+b.frames[1].file : screens+'control.png';
    assert.equal(result.image,[art,art,screens+'entry.png',screens+'control.png'][n]);
    assert.ok(result.alt && result.title.includes(stages[n]));
    assert.ok(result.fits,width+' px overflow at '+path);
    for (const value of [b.title,b.version,b.model,b.effort].filter(Boolean)) assert.ok(result.credit.includes(value),value);
    assert.equal(result.stage,String(n));
    assert.equal(result.open,path);
    assert.equal(result.speed,'#speed?build='+b.id);
    assert.equal(result.builds,'#builds?game='+b.family+'&a='+b.id);
    assert.equal(await picker.inputValue(),b.id);
    assert.equal(await family.inputValue(),b.family);
    seen[n].add(result.image);
    if (n===3) {
      assert.equal(await preview.locator('a.cta').getAttribute('href'),'https://52in1.com/#/play/'+b.id);
      assert.equal(await preview.locator('.still-image').evaluate(a=>a.href),result.image);
    }
  }
  async function next(selector,b,n) {
    const link = preview.locator(selector);
    const href = await link.evaluate(a=>a.href);
    assert.equal(href+(href.endsWith('/')?'index.html':''),base+'campaigns/'+b.id+'/'+paths[n]);
    await activate(link);
    await check(b,n);
  }

  await page.goto(base+'#builds?game=race');
  await page.locator('.builds[data-family=race]').waitFor();
  assert.equal(await page.locator('.build-card [data-ad]:visible').count(),0);
  for (const key of ['ferry','engine']) {
    const all = group(key);
    await activate(page.locator('[data-game='+key+']'));
    const card = page.locator('.build-card').nth(1);
    assert.equal(await card.getAttribute('data-id'),all[1].id);
    await activate(card.locator('[data-ad]'));
    await check(all[1],0);
    assert.deepEqual(await picker.locator('option').evaluateAll(os=>os.map(o=>o.value)),all.map(b=>b.id));
    // Walk every edition at 390px and the two featured builds at each edge size.
    const builds = width===390 ? all : all.slice(0,2);
    for (const [i,b] of builds.entries()) {
      await picker.selectOption(b.id);
      await check(b,0);
      await next(i%2 ? 'a.creative' : 'a.ad-button',b,1);
      await next('#mock-play',b,2);
      await next(i%2 ? 'a.cta' : 'a.still-image',b,3);
      await next('a.back[href="ad.html"]',b,0);
    }
    await activate(page.locator('.cp-aside [data-builds]'));
    await page.locator('.builds[data-family='+key+']').waitFor();
    assert.equal(await page.locator('.build-card').first().getAttribute('data-id'),builds.at(-1).id);
  }
  for (const urls of seen) assert.equal(urls.size,width===390?12:4);

  // Switching families and rapid changes preserve the selected step. The
  // URL restores the build and step, while the unsaved choice is temporary.
  const [opus,astra] = group('ferry'), [,foundry] = group('engine');
  await page.goto(base+'#campaigns?build='+astra.id+'&step=2');
  await check(astra,1);
  await activate(page.locator('.cp-stages [data-step="2"]'));
  await check(astra,2);
  await activate(page.locator('[data-next]'));
  await check(astra,3);
  await activate(notes.nth(1));
  await picker.selectOption(opus.id);
  await check(opus,3);
  assert.deepEqual(await selected(),[]);
  await picker.selectOption(astra.id);
  await family.selectOption('engine');
  await picker.selectOption(foundry.id);
  await check(foundry,3);
  assert.deepEqual(await selected(),[]);
  await family.selectOption('ferry');
  await check(astra,3);
  assert.deepEqual(await selected(),['Partly']);
  await page.reload();
  await check(astra,3);
  assert.deepEqual(await selected(),[]);
  assert.deepEqual(await storage(),[[],[]]);

  await activate(notes.nth(2));
  await activate(page.locator('.cp-review a[href="#feedback"]'));
  assert.equal(await page.locator('[name=feature]').inputValue(),'Mock campaigns');
  const steps = await page.locator('[name=steps]').inputValue();
  for (const word of [astra.title,astra.model,astra.effort,'First move','Different']) assert.ok(steps.includes(word),steps);
  assert.ok(!steps.includes(opus.model));
  assert.deepEqual(await storage(),[[],[]]);
  const text = 'Made-up observation about the steering control.';
  await page.locator('[name=text]').fill(text);
  await activate(page.locator('.feedback form [type=submit]'));
  await page.locator('.fb-entry').waitFor();
  assert.deepEqual(await storage(),[['first-tap:feedback:v1'],[]]);
  const [saved] = await page.evaluate(()=>JSON.parse(localStorage['first-tap:feedback:v1']).notes);
  assert.deepEqual([saved.feature,saved.steps,saved.text],['Mock campaigns',steps,text]);
  assert.deepEqual(await context.cookies(),[]);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log(name,width,'·',seen[0].size,'campaigns, four steps, build switching, reload and local feedback passed');
}

for (const engine of process.argv.includes('--all')?[chromium,firefox,webkit]:[chromium]) {
  const browser = await engine.launch(engine===chromium ? {args:['--disable-gpu']} : {});
  try {
    for (const [width,height] of [[320,650],[390,844],[1280,940]]) await inspect(browser,width,height);
  } finally { await browser.close(); }
}
