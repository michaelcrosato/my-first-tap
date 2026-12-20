// Only recorded local lab data. A response outside the Pages bundle fails
// the test, including any attempt to open a live game or send feedback.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';
import { pages } from '../../dashboard/build.js';
import { performanceSummary } from '../../src/performance.js';

const files=pages(), data=JSON.parse(files.get('speed.json')), catalog=JSON.parse(files.get('catalog.json'));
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
      assert.equal(new URLSearchParams(page.url().split('?')[1]).get('build'),item.id);
      if (index===0) await image(family);
    }
  }
  await page.reload();
  await page.locator('.speed-compare').waitFor();
  assert.equal(await pick.inputValue(),'drive-emberdeep-foundry');
  await page.locator('.speed-results details').first().locator('summary').click();
  await page.locator('.speed-results details').last().locator('summary').click();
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
  const browser=await engine.launch();
  try { for(const width of [320,390,1280]) await check(browser,width); }
  finally { await browser.close(); }
}
