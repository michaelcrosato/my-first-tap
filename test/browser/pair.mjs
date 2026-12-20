// Made-up team turns. No uploads, external requests or live games.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdirSync} from 'node:fs';
import {chromium,firefox,webkit} from 'playwright';
import {pages} from '../../dashboard/build.js';

const prefix='/my-first-tap/dashboard/';
const files=pages();
const server=createServer((req,res)=>{
  const path=req.url.slice(prefix.length) || 'index.html';
  if(req.method!=='GET'||!req.url.startsWith(prefix)||!files.has(path)) return res.writeHead(404).end();
  const mime={js:'text/javascript',png:'image/png',jpg:'image/jpeg',json:'application/json',css:'text/css'};
  res.writeHead(200,{'Content-Type':mime[path.split('.').at(-1)] || 'text/html;charset=utf-8'});
  res.end(files.get(path));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+prefix;
const folder='private/pairs';
mkdirSync(folder,{recursive:true});
async function check(browser,width,name) {
  const page=await browser.newPage({viewport:{width,height:width<360?570:840},hasTouch:true, serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{
    if(r.method()!=='GET'||!r.url().startsWith(base))errors.push(r.url());
  });
  page.setDefaultTimeout(9000);
  await page.goto(base+'#builds?game=ferry');
  const start=page.locator('[data-pair]');
  await start.waitFor();
  const listed=await page.locator('.build-photo img').evaluateAll(imgs=>imgs.map(img=>img.getAttribute('src')));
  assert.equal(listed.length,2);
  const modal = page.locator('.pair');
  const ask = async()=>{
    assert.equal(await modal.locator('input').isChecked(),false);
    assert.equal(await modal.locator('.btn').isDisabled(),true);
    assert.equal(await modal.locator('img').count(),0);
    await modal.locator('input').tap();
    await modal.locator('.btn').tap();
    await modal.locator('button.pair-image img').waitFor();
  };
  const photo = async stage=>{
    const layout=await modal.evaluate(el=>[el.clientWidth,el.scrollWidth]);
    assert.equal(layout[0],layout[1],stage+' overflows');
    if(name==='chromium')await page.screenshot({path:folder+'/'+width+'-'+stage+'.png'});
  };
  const empty=async()=>{
    await modal.waitFor({state:'detached'});
    assert.equal(await page.locator('.pair-marker').count(),0);
    assert.deepEqual(await page.evaluate(()=>[sessionStorage.length,localStorage.length,document.cookie]),[0,0,'']);
  };
  await start.tap();
  await photo('consent');
  assert.equal(await modal.locator('img').count(),0);
  await ask();
  await photo('turn');
  assert.equal(await modal.locator('.pair-pointer').isVisible(),false);
  const current=modal.locator('button.pair-image img');
  const first=await current.getAttribute('src');
  assert.match(first,/ferrygorising-.*claude-opus-5-5-xhigh/);
  const box=await current.boundingBox();
  await page.touchscreen.tap(box.x+box.width*.33,box.y+box.height*.6);
  await modal.getByText('Pass to person 2').waitFor();
  await photo('pass');
  await ask();
  const second=await current.getAttribute('src');
  assert.match(second,/ferrygorising-.*astra-xhigh/);
  assert.deepEqual([first,second],listed);
  assert.notEqual(first,second);
  await modal.getByText('I’d wait').click();
  await modal.locator('.pair-cards').waitFor();
  await photo('results');
  assert.deepEqual(await modal.locator('img').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src'))),[first,second]);
  assert.match(await modal.innerText(),/Chose to wait/);
  assert.match(await modal.innerText(),/Claude Opus 5.5/);
  assert.match(await modal.innerText(),/GPT-6.3 Astra/);
  assert.equal(await modal.locator('.pair-marker').count(),1);
  const marked=await modal.locator('.pair-marker').boundingBox();
  const frame=await modal.locator('img').first().boundingBox();
  assert.ok(Math.abs(marked.x+marked.width/2-frame.x-frame.width*.33)<3);
  assert.ok(Math.abs(marked.y+marked.height/2-frame.y-frame.height*.6)<3);
  await modal.getByText('Swap builds and retry').click();
  await ask();
  assert.equal(await current.getAttribute('src'),second);
  await modal.getByText('Pass to person 2').waitFor();
  await ask();
  assert.equal(await current.getAttribute('src'),first);
  await modal.locator('button.pair-image').press('ArrowRight');
  assert.equal(await modal.locator('.pair-pointer').isVisible(),true);
  await modal.locator('button.pair-image').press('Enter');
  await modal.locator('.pair-cards').waitFor();
  assert.match(await modal.innerText(),/No action/);
  assert.equal(await modal.locator('.pair-marker').count(),1);
  await modal.getByText('Finish & clear').click();
  await empty();
  // The order on the comparison, shared URL and feedback must be the order just tried.
  assert.deepEqual(await page.locator('.build-photo img').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src'))),[second,first]);
  const query = new URLSearchParams(new URL(page.url()).hash.split('?')[1]);
  assert.equal(query.get('a'),second.split('/')[2]);
  assert.equal(query.get('b'),first.split('/')[2]);
  await page.locator('#give').click();
  const steps = await page.locator('textarea[name=steps]').inputValue();
  assert.match(steps,/^A .*GPT-6.3 Astra.*\nB .*Claude Opus 5.5/);
  await page.goBack();
  await start.waitFor();
  await page.locator('[data-scenes] button').nth(1).click();
  const selected=await page.locator('.build-photo img').first().getAttribute('src');
  assert.notEqual(selected,first);
  await start.tap();
  await ask();
  assert.equal(await current.getAttribute('src'),selected);
  await modal.getByText('Stop & clear').click();
  await empty();
  await start.tap();
  await modal.waitFor();
  await page.keyboard.press('Escape');
  await empty();
  await start.tap();
  await ask();
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange'));});
  await empty();
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+' '+width+'px · consent, two pictures, exact tap, wait, swap, timeout, keyboard, stop, escape and hide passed');
}
try {
  for(const engine of process.argv.includes('--all')?[chromium,firefox,webkit]:[chromium]){
    const b=await engine.launch();
    try {await Promise.all([320,390,1280].map(w=>check(b,w,engine.name())));}
    finally {await b.close();}
  }
}finally{server.close()}
