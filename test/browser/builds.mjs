// Exercise the dashboard the same way a teammate does. Nothing visits a game
// server. Compare every decoded screenshot URL to the packaged game record.
import assert from 'node:assert/strict';
import { chromium, webkit, firefox } from 'playwright';
import { createServer } from 'node:http';
import { pages } from '../../dashboard/build.js';

const data=pages();
const catalog=JSON.parse(data.get('catalog.json'));
const prefix='/my-first-tap/dashboard/';
const server=createServer((req,res)=>{
  const name=req.url.slice(prefix.length) || 'index.html';
  if(!req.url.startsWith(prefix)||!data.has(name)) return res.writeHead(404).end();
  const mime={html:'text/html',png:'image/png',jpg:'image/jpeg',css:'text/css',js:'text/javascript',json:'application/json'};
  res.writeHead(200,{'Content-Type':mime[name.split('.').pop()]||'text/plain'});
  res.end(data.get(name));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+prefix;

async function inspect(browser,width){
  const page=await browser.newPage({viewport:{width,height:840},hasTouch:true});
  page.setDefaultTimeout(7000);
  const issues=[];
  page.on('request',r=>{if(!r.url().startsWith(base)||r.method()!=='GET')issues.push(r.url());});
  page.on('response',r=>{if(r.status()>=400)issues.push(r.url());});
  page.on('pageerror',err=>issues.push(err.message));
  const card=page.locator('.build-card');
  const choose=(i,b)=>card.nth(i).locator('select').selectOption(b.id);
  const scene=i=>page.locator('[data-scenes] button').nth(i).click();
  const seen=new Set();
  async function verify(i,b,j){
    const target=card.nth(i), f=b.frames[j];
    await target.locator('img.ready').waitFor();
    assert.equal(await target.getAttribute('data-id'),b.id);
    assert.equal(await target.locator('h2').innerText(),b.title+(b.version?' v'+b.version:''));
    const photo=await target.locator('.build-photo').boundingBox();
    const caption=await target.locator('.build-scene').boundingBox();
    assert.ok(caption.y+caption.height<=photo.y,'scene visible above its own screenshot');
    const result=await target.evaluate(el=>({
      url:el.querySelector('img').src, width:el.querySelector('img').naturalWidth, link:el.querySelector('a').href,
      model:el.querySelector('p').innerText, label:el.querySelector('.build-scene').innerText,
    }));
    assert.deepEqual(result,{url:base+f.file,width:f.width,link:b.link,model:[b.model,b.effort].filter(Boolean).join(' · '),label:f.label});
    seen.add(result.url);
  }
  await page.goto(base+'#builds?game=ferry&pair=1');
  await page.locator('dialog.pair[open]').waitFor();
  assert.equal(await page.locator('dialog.pair img').count(),0);
  assert.equal(await page.locator('dialog.pair [type=checkbox]').isChecked(),false);
  await page.locator('dialog.pair .pair-stop').click();
  await page.goto(base+'#overview');
  await page.locator('.compare-link').click();
  await page.getByRole('button',{name:'Two-person test',exact:true}).waitFor();
  for (const family of ['ferry','race','engine']) {
    const choices=catalog.filter(b=>b.family===family);
    await page.locator('[data-game='+family+']').click();
    if(family==='engine') {
      assert.match(await page.locator('[data-intro]').innerText(),/different scenes/i);
      const tabs=page.locator('[data-scenes] button');
      for (const [i,tab] of (await tabs.all()).entries()) {
        const text=await tab.innerText();
        assert.ok(text.includes(choices[0].frames[i].label) && text.includes(choices[1].frames[i].label));
      }
    }
    if(family==='race') {
      assert.match(await page.locator('[data-intro]').innerText(),/Grand Torque.*original game title/);
      assert.equal(await card.nth(1).locator('h2').innerText(),'Grand Tour de Torque');
    }
    for(const b of choices){
      await choose(0,b);
      for(let j=0;j<3;j++){
        await scene(j);
        await verify(0,b,j);
      }
    }
    await choose(0,choices[0]);await choose(1,choices[1]);
    await page.locator('[data-swap]').click();
    await verify(0,choices[1],2);await verify(1,choices[0],2);
    if(family==='engine') {
      const labels=await page.locator('[data-scenes] [aria-pressed=true] span').allTextContents();
      assert.deepEqual(labels,['A · '+choices[1].frames[2].label, 'B · '+choices[0].frames[2].label]);
    }
    await page.locator('[data-swap]').click();
    await verify(0,choices[0],2);
    const photos=await page.locator('.build-photo').evaluateAll(list=>list.map(el=>el.getBoundingClientRect().toJSON()));
    assert.ok(photos[0].right<=photos[1].left && photos[0].top===photos[1].top,'both builds are side by side');
    const url=page.url();
    await card.first().locator('[data-zoom]').click();
    const zoom=page.locator('.build-zoom[open]');
    const photo=zoom.locator('img.ready');
    await photo.waitFor();
    const initial=await photo.boundingBox();
    for (const side of [0,1,0]) {
      const control=zoom.locator('[data-flip="'+side+'"]');
      await control.tap();
      await photo.waitFor();
      assert.equal(await control.getAttribute('aria-pressed'),'true');
      assert.equal(await photo.getAttribute('src'),choices[side].frames[2].file);
      const heading=await zoom.locator('h2').innerText();
      assert.ok(heading.includes(choices[side].title) && heading.includes(choices[side].frames[2].label));
      assert.deepEqual(await photo.boundingBox(),initial,'flipping keeps the image in place');
      assert.equal(page.url(),url);
    }
    await zoom.getByRole('button',{name:'Close'}).click();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  assert.equal(seen.size,60);
  await page.locator('[data-game=ferry]').click();
  const [a,b]=catalog;
  await verify(0,a,2);await verify(1,b,2);
  await page.reload();
  await verify(0,a,2);await verify(1,b,2);
  // Switch faster than a download. The final image must belong to A.
  await card.first().locator('select').evaluate(select=>{
    for (const index of [3,5,2,4,0]) {
      select.selectedIndex=index;
      select.dispatchEvent(new Event('change'));
    }
  });
  await verify(0,a,2);
  await page.locator('#give').click();
  assert.equal(await page.locator('[name=feature]').inputValue(),'Game builds');
  const context=await page.locator('textarea[name=steps]').inputValue();
  for (const word of [a.model,b.model,a.frames[2].label]) assert.ok(context.includes(word),word);
  await page.goBack();
  await verify(0,a,2);await verify(1,b,2);
  assert.deepEqual(issues,[]);
  await page.close();
  console.log(browser.browserType().name(),width,'· all 60 images, credits, links, swap, zoom, reload and feedback passed');
}
try {
  for (const engine of process.argv.includes('--all')?[chromium,firefox,webkit]:[chromium]){
    const browser=await engine.launch();
    try { for(const width of [390,1320])await inspect(browser,width); }
    finally{await browser.close();}
  }
}finally{server.close();}
