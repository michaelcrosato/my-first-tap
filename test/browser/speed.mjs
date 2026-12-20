// Only recorded local lab data. A response outside the Pages bundle fails
// the test, including any attempt to open a live game or send feedback.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';
import { pages } from '../../dashboard/build.js';
import { performanceSummary } from '../../src/performance.js';
import { loadingPlan } from '../../src/asset-cost.js';

const files=pages(), data=JSON.parse(files.get('speed.json')), catalog=JSON.parse(files.get('catalog.json'));
const preparation=JSON.parse(files.get('preparation.json'));
const base='http://127.0.0.1:7300/my-first-tap/dashboard/';
const types={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',jpg:'image/jpeg',json:'application/json'};
mkdirSync('private/speed',{recursive:true});
async function check(browser,width) {
  const name=browser.browserType().name();
  const page=await browser.newPage({viewport:{width,height:870},hasTouch:width<500,serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(6500);
  await page.context().route('**/*',route=>{
    const r=route.request(),url=r.url(),file=url.slice(base.length)||'index.html';
    if (r.method()==='GET' && url.startsWith(base) && files.has(file)) {
      return route.fulfill({body:files.get(file),contentType:types[file.split('.').at(-1)]});
    }
    errors.push(url);
    return route.abort();
  });
  const game=page.locator('#speed-game'), pick=page.locator('#speed-build');
  const photo=page.locator('.speed-picture img');
  const image=async label=>{
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label);
    await page.evaluate(()=>scrollTo(0,0));
    if(name==='chromium') await page.screenshot({path:'private/speed/'+width+'-'+label+'.png',fullPage:true});
  };
  await page.goto(base);
  await page.locator('.quick-checks a[href="#speed"]').click();
  await page.locator('.speed-results').waitFor();
  assert.equal(data.kind,'automated');
  for (const family of ['race','ferry','engine']) {
    await game.selectOption(family);
    const list=data.cases.filter(entry=>catalog.find(b=>b.id===entry.id)?.family===family);
    const rows=page.locator('.speed-compare tbody button');
    assert.equal(await rows.count(),list.length);
    for(const [index,item] of list.entries()){
      await rows.nth(index).click();
      const snapshot=performanceSummary(item.runs);
      assert.equal(await pick.inputValue(),item.id);
      assert.equal(await rows.nth(index).getAttribute('aria-pressed'),'true');
      if(item.arm) assert.equal(await page.locator('#speed-arm').inputValue(),item.arm);
      await photo.evaluate(i=>i.decode());
      assert.equal(await photo.getAttribute('src'),base+(item.arm?'images/start-'+item.arm+'.png':'images/screens/'+item.id+'/control.png'));
      const ratings=await page.locator('.speed-cards .speed-heading .speed-badge').allTextContents();
      assert.deepEqual(ratings,[snapshot.times.control.rating,snapshot.rating]);
      assert.equal(await page.locator('.speed-bars li').count(),15);
      const build=catalog.find(b=>b.id===item.id);
      const plan=loadingPlan({build,times:snapshot.times,arm:item.arm},preparation);
      assert.equal(await page.locator('.wait-demo').count(),Number(plan.hint));
      assert.equal(await page.locator('.wd-practice').count(),Number(plan.practice));
      const flagged=page.locator('.speed-flag');
      assert.equal(await flagged.count(),Number(snapshot.gap.worst>100.5));
      if (snapshot.gap.worst>100.5) assert.match(await flagged.getAttribute('title'),/Longest interruption/);
      if (family==='ferry') {
        const profiled = ['Claude Opus 5.5 xhigh','GPT-6.3 Astra xhigh','GPT-6.3 Astra low'].includes(build.model+' '+build.effort);
        const hasHint = await page.locator('.speed-advice').getByText(/in a background worker/i).count();
        const repeats = await page.locator('.speed-when').filter({hasText:/In all 3 runs/}).count();
        assert.equal(hasHint, Number(profiled && repeats>0));
        const check=page.locator('.music-check');
        assert.equal(await check.count(),Number(index<2));
        if (index<2) {
          await check.locator('summary').click();
          assert.equal(await check.locator('li').count(),5);
          assert.equal(await check.locator('li b').last().innerText(),index===0?'220 ms':'199 ms');
        }
      }
      assert.equal(new URLSearchParams(page.url().split('?')[1]).get('build'),item.id);
      if (index===0) await image(family);
      if (family==='race' && index===0) {
        await page.locator('.wait-demo summary').click();
        await page.locator('.wd-action').click();
        await page.locator('.wd-practice button').last().click();
        assert.equal(await page.locator('.wd-board').getAttribute('data-state'),'running');
        await image('hint');
      }
      if (family==='race' && index===1) {
        assert.equal(await page.locator('.wd-board').getAttribute('data-state'),'idle');
        assert.equal(await page.locator('.wd-practice').isVisible(),false);
      }
    }
  }
  await page.reload();
  await page.locator('.speed-compare').waitFor();
  assert.equal(await pick.inputValue(),'drive-emberdeep-foundry');
  const cost=page.locator('.asset-cost');
  await cost.locator('summary').click();
  const result=cost.locator('.asset-result');
  assert.match(await result.innerText(),/Prebuilding saves 630 ms/);
  await cost.locator('[name=mbps]').fill('3');
  assert.match(await result.innerText(),/Building on the phone saves 650 ms/);
  await cost.locator('[name=mbps]').fill('0');
  assert.match(await result.innerText(),/faster than zero/);
  await cost.locator('[name=mbps]').fill('15');
  await cost.locator('[data-device=fast]').click();
  assert.match(await result.innerText(),/Building on the phone saves 190 ms/);
  await cost.locator('[name=request]').uncheck();
  assert.match(await result.innerText(),/saves 120 ms/);
  await page.locator('.speed-results > details').first().locator('summary').click();
  await page.locator('.speed-results > details').last().locator('summary').click();
  await image('details');
  await page.locator('.speed-tools .text-link').click();
  await page.locator('#campaign-build').waitFor();
  assert.equal(await page.locator('#campaign-build').inputValue(),'drive-emberdeep-foundry');
  await page.locator('.cp-tools [data-speed]').click();
  await page.locator('.speed-picture img').waitFor();
  assert.equal(await pick.inputValue(),'drive-emberdeep-foundry');
  await page.locator('#give').click();
  assert.equal(await page.locator('[name=feature]').inputValue(),'Speed checks');
  assert.match(await page.locator('[name=steps]').inputValue(),/Emberdeep/);
  assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
  assert.deepEqual(errors,[]);
  console.log(name,width,'· build-specific speed flags, pictures, 15 bins, full readings, links and note context passed.');
  await page.close();
}
for (const engine of process.argv.includes('--all')?[chromium,firefox,webkit]:[chromium]){
  const browser=await engine.launch(engine===chromium ? {args:['--disable-gpu']} : {});
  try { for(const width of [320,390,1280]) await check(browser,width); }
  finally { await browser.close(); }
}
