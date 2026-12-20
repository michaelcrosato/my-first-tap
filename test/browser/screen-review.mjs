// Check the team review tools against a local copy with a made-up edit.
// No external requests, stored answers, or live player data.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
const home = new URL(process.env.FEEDBACK_URL || 'http://127.0.0.1:7300/');
assert.ok(['127.0.0.1','localhost'].includes(home.hostname));
const output = 'private/screen-review';
mkdirSync(output,{recursive:true});
async function run(browser, width) {
  const name=browser.browserType().name();
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(!r.url().startsWith(home.origin+'/') || r.method()!=='GET') errors.push(r.url());});
  p.setDefaultTimeout(7000);
  const photo=async (key)=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(name==='chromium') await p.screenshot({path:output+'/'+width+'-'+key+'.png'});
  };
  await p.goto(new URL('#predictions',home).href);
  const frame=p.frameLocator('.viewer');
  const ad=frame.locator('#picture-0'), first=ad.locator('.photo .view-0');
  await ad.getByText(/Shown as it first appears/).waitFor();
  await ad.getByText(/The model saw only the ad/).first().waitFor();
  const picture=ad.locator('img'), original=await picture.getAttribute('src');
  const marker=first.locator('.mark').first();
  const total=await first.locator('.mark:visible').count();
  assert.ok(total>1);
  await marker.tap();
  assert.ok(await marker.isHidden());
  assert.equal(await first.locator('.mark:visible').count(),total-1);
  await ad.locator('#pin-0-0-0').check();
  await marker.waitFor();
  await ad.locator('.hide input').check();
  assert.equal(await first.locator('.mark:visible').count(),0);
  await ad.locator('.hide input').uncheck();
  await ad.locator('.models>label[for]').last().click();
  assert.equal(await picture.getAttribute('src'),original);
  assert.ok(await ad.locator('.photo .view-1 .mark:visible').count()>0);
  await picture.scrollIntoViewIfNeeded();
  await photo('markers');
  // An ad link, the picker, the comparison and the full-screen URL must
  // agree. Keep the chosen predictor when moving to another picture.
  const picker=p.locator('#scene-choice');
  const next=ad.locator('a[href="#picture-1"]:visible');
  if (width===390) await next.tap();
  else await next.press('Enter');
  await frame.locator('#picture-1 h2').waitFor();
  assert.equal(await picker.inputValue(),'1');
  assert.deepEqual(await p.locator('#forecast b').allTextContents(),['87','4','9','94','4','2']);
  assert.equal(await p.locator('a.external').getAttribute('href'),'review/predictions.html#picture-1');
  assert.ok(await frame.locator('#choice-1-1').isChecked());
  assert.equal(await frame.locator('section:visible').count(),1);
  assert.equal(await frame.locator('body').evaluate(el=>el.ownerDocument.location.hash),'');
  await photo('landing');
  await picker.selectOption({label:'Garage'});
  await frame.locator('#picture-3 h2').filter({hasText:'Garage'}).waitFor();
  assert.ok(await frame.locator('#choice-3-1').isChecked());
  await frame.locator('label[for="choice-3-0"]').click();
  await picker.selectOption({label:'Ad'});
  assert.ok(await ad.locator('#choice-0-0').isChecked());
  assert.equal(await picture.getAttribute('src'),original);
  await p.goto(new URL('#promise',home).href);
  await frame.locator('#reason').fill('Made-up review.');
  assert.ok(await frame.locator('body[data-unsaved]').count());
  await frame.getByText(/Unsaved changes/).first().waitFor();
  await photo('unsaved');
  const dismissed=p.waitForEvent('dialog').then(async d=>{
    await d.dismiss();
    assert.equal(d.type(),'confirm');
  });
  await Promise.all([dismissed,p.locator('#give').click()]);
  await p.waitForFunction(()=>location.hash==='#promise');
  assert.equal(await frame.locator('#reason').inputValue(),'Made-up review.');
  const [download]=await Promise.all([p.waitForEvent('download'),frame.locator('#export').click()]);
  assert.equal(download.suggestedFilename(),'review.json');
  await p.locator('#give').click();
  await p.locator('.feedback').waitFor();
  assert.deepEqual(errors,[]);
  await p.close();
  console.log(name, width, 'passed ad context, scene links, predictors, individual markers, edit guard, cancel and export.');
}
for(const engine of process.argv.includes('--all')?[chromium,firefox,webkit]:[chromium]) {
  const browser=await engine.launch();
  try {for (const width of [390,1280])await run(browser,width);}
  finally {await browser.close();}
}
