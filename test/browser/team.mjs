// Exercise the assembled site under the same subdirectory as GitHub Pages.
// This is a scripted practice run, never a player or volunteer record.
import { chromium, firefox, webkit } from 'playwright';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
import { pages } from '../../dashboard/build.js';
import { decode } from '../../src/volunteer.js';

const data = pages();
const prefix = '/my-first-tap/dashboard/';
const server = createServer((req,res) => {
  const name = req.url.slice(prefix.length) + (req.url.endsWith('/') ? 'index.html' : '');
  if (!req.url.startsWith(prefix) || !data.has(name)) return res.writeHead(404).end();
  const mime = {html:'text/html',png:'image/png',jpg:'image/jpeg',css:'text/css',js:'text/javascript'};
  res.writeHead(200,{'Content-Type':mime[name.split('.').pop()] || 'text/plain'});
  res.end(data.get(name));
});
await new Promise(done => server.listen(0,'127.0.0.1',done));
const home = 'http://127.0.0.1:'+server.address().port+prefix;

async function rehearsal(page,errors) {
  const [practice] = await Promise.all([page.context().waitForEvent('page'),
    page.getByRole('link',{name:'Open practice test'}).tap()]);
  practice.setDefaultTimeout(8000);
  practice.on('pageerror',error=>errors.push(error.message));
  practice.on('request',req=>{if (req.url()!==home+'volunteer/') errors.push(req.url());});
  const tap = selector => practice.locator(selector).tap();
  assert.match(await practice.locator('header').innerText(),/Practice/);
  assert.ok(await practice.locator('#start').isDisabled());
  assert.equal(await practice.locator('#code').inputValue(),'');
  await tap('#agree');
  await tap('#start');
  await tap('#stop');
  assert.ok(await practice.locator('#stopped').isVisible());
  await practice.reload();
  await tap('#agree');
  await tap('#start');
  await tap('#ready');
  for (let i=0; i<6; i++) {
    await practice.locator('#picture').waitFor();
    if (i!==2) await tap(i===1?'#wait':'#picture');
    await practice.locator('#questions').waitFor();
    assert.ok(await practice.locator('#picture').isHidden());
    await practice.locator('#questions textarea').first().fill('Discard this made-up answer.');
    await tap('#next');
  }
  await tap('[name=match][value=partly]');
  await tap('[name=familiar][value=yes]');
  await tap('#make');
  assert.match(await practice.locator('#share').innerText(),/Only the dashboard accepts/);
  const code = await practice.locator('#code').inputValue();
  assert.match(code,/^PRACTICE1\./);
  const {id} = JSON.parse(await practice.locator('#study').textContent());
  assert.throws(()=>decode({id},code));
  const row = JSON.parse(Buffer.from(code.split('.')[1],'base64url'));
  assert.equal(row.kind,'practice');
  assert.equal(row.id,'practice-'+id);
  assert.deepEqual(row.answers.map(a=>a.action),['tap','wait','nothing','tap','tap','tap']);
  assert.ok(row.answers.every(a=>a.words.join('')===''));
  await tap('#clear');
  assert.equal(await practice.locator('#code').inputValue(),'');
  await practice.close();
  await page.bringToFront();
  const scorer = page.frameLocator('iframe.viewer');
  await scorer.locator('#code').fill(code);
  await scorer.locator('#compare').tap();
  assert.match(await scorer.locator('#message').innerText(),/Team practice only/);
  assert.equal(await scorer.locator('#output tbody tr').count(),12);
  await scorer.locator('#clear').tap();
  assert.equal(await scorer.locator('#output').innerText(),'');
  assert.equal(await scorer.locator('#code').inputValue(),'');
}

async function check(engine){
  const browser=await engine.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    page.setDefaultTimeout(8000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{
      if(r.method()!=='GET' || !r.url().startsWith(home))errors.push(r.method()+' '+r.url());
    });
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await page.goto(home);
    await page.locator('.gold').click();
    const game=page.frameLocator('.play-frame');
    await game.locator('#yes').click();
    assert.equal(await game.locator('#grid').isVisible(),true);
    await game.locator('#grid button').first().tap();
    await game.locator('#save').click();
    await page.locator('#practice a').click();
    const report=page.frameLocator('iframe.viewer');
    await report.locator('h1').filter({hasText:'Night Lights'}).waitFor();
    await page.locator('#sample').click();
    await report.locator('h1').filter({hasText:'Orbit Run'}).waitFor();
    await page.locator('#visit').click();
    await report.locator('h1').filter({hasText:'Night Lights'}).waitFor();
    await page.locator('#forget').click();
    await report.locator('h1').filter({hasText:'Orbit Run'}).waitFor();
    assert.equal(await page.locator('#visit').isDisabled(),true);
    const example=await (await page.request.get(home+'example.jsonl')).body();
    await page.locator('#file').setInputFiles({name:'sample.jsonl',mimeType:'application/json',buffer:example});
    await report.locator('h1').filter({hasText:'Imported visits'}).waitFor();
    await page.locator('#file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
    await page.locator('#file-error').getByText('Check the file.',{exact:false}).waitFor();
    await page.goto(home+'#overview');
    await page.locator('.gold').waitFor();
    await page.goto(home+'#report');
    await report.locator('h1').filter({hasText:'Imported visits'}).waitFor();
    for(const key of ['promise','predictions','volunteers','split-test','feedback','guide','overview']){
      await page.locator('#menu').click();
      await page.locator('#rail a[href="#'+key+'"]').last().click();
      if (['promise','predictions','volunteers'].includes(key)) await page.frameLocator('iframe.viewer').locator('body').waitFor();
      if (key==='volunteers') await rehearsal(page,errors);
      if (key==='split-test') await page.locator('.split').waitFor();
      if (key==='feedback') await page.locator('.feedback').waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,key);
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name()+' · game → visit → example → clear → six team pages passed');
  }finally { await browser.close(); }
}
try { for (const engine of process.argv.includes('--all')?[chromium,firefox,webkit]:[chromium]) await check(engine); }
finally { server.close(); }
