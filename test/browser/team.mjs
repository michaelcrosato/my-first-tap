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
  // Focus the scorer after switching tabs. A background Firefox frame
  // can miss a direct fill. Check the input before testing the scorer.
  const field=scorer.locator('#code');
  await field.click();
  await page.keyboard.insertText(code);
  assert.ok(await field.inputValue() === code,'The whole practice code reached the scoring field.');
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
    await page.setViewportSize({width:320,height:568});
    await game.locator('#yes').click();
    await game.locator('#grid button').first().tap();
    await game.locator('#save').click();
    await page.locator('#practice a').waitFor();
    await game.locator('#stop').click();
    await page.waitForFunction(()=>{
      const frame=document.querySelector('.play-frame.choosing');
      if (!frame) return false;
      const box=frame.getBoundingClientRect();
      const button=frame.contentDocument.querySelector('#yes').getBoundingClientRect();
      return box.top+button.top>=document.querySelector('#bar').getBoundingClientRect().bottom && box.top+button.bottom<=innerHeight;
    });
    await page.setViewportSize({width:390,height:844});
    await game.locator('#yes').click();
    assert.equal(await game.locator('#grid').isVisible(),true);
    // Save before a move, then make two moves. Keep the results link
    // mounted when the player is still playing after a save.
    await game.locator('#save').click();
    const progress=page.locator('#practice [data-progress]');
    await progress.getByText('No moves recorded yet.').waitFor();
    const resultLink=await page.locator('#practice a').elementHandle();
    const tile=game.locator('#grid button');
    await tile.first().tap();
    await page.waitForTimeout(1100);
    await tile.nth(4).tap();
    await page.waitForFunction(()=>parseFloat(document.querySelector('#practice .meter-top strong')?.textContent)>=1);
    assert.ok(await resultLink.evaluate(el=>el.isConnected));
    await tile.nth(8).tap();
    await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('first-tap:practice'))?.completed);
    await page.locator('#practice a').click();
    const report=page.frameLocator('iframe.viewer');
    await report.locator('h1').filter({hasText:'Night Lights'}).waitFor();
    await page.locator('#summary').getByText('You solved the puzzle!').waitFor();
    await report.getByText('Finished after starting').waitFor();
    await report.getByText('Chose to replay').waitFor();
    await page.locator('#sample').click();
    await report.locator('h1').filter({hasText:'Orbit Run'}).waitFor();
    assert.equal(await page.locator('.path-row').count(),4);
    assert.match(await page.locator('.path-row').last().innerText(),/2 of 10\s+1 unknown/);
    await page.locator('#visit').click();
    assert.equal(await page.locator('.path-row').count(),0);
    await report.locator('h1').filter({hasText:'Night Lights'}).waitFor();
    await page.locator('#forget').click();
    await report.locator('h1').filter({hasText:'Orbit Run'}).waitFor();
    assert.equal(await page.locator('#visit').isDisabled(),true);
    const example=await (await page.request.get(home+'example.jsonl')).body();
    await page.locator('#file').setInputFiles({name:'sample.jsonl',mimeType:'application/json',buffer:example});
    await report.locator('h1').filter({hasText:'Imported visits'}).waitFor();
    for (const [name,body] of [
      ['invalid.json','{}'], ['empty.json','[]'], ['no-visit.jsonl','{"kind":"players"}'],
      ['incomplete.jsonl','{"kind":"players","new":true,"arrived":true}\n{"kind":"players","new":true}'],
      ['wrong-status.jsonl','{"kind":"players","new":"true","arrived":true}'],
      ['inconsistent.json','{"kind":"players","total":1,"stages":{"active":{"reached":0},"s15":{"reached":1}}}'],
    ]) {
      await page.locator('#file').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(body)});
      await page.waitForFunction(()=>document.querySelector('#file').value==='' && document.querySelector('#file-error').textContent.includes('Check the file.'));
      assert.equal(await report.locator('h1').innerText(),'Imported visits');
    }
    await page.goto(home+'#overview');
    await page.locator('.gold').waitFor();
    await page.goto(home+'#report');
    await report.locator('h1').filter({hasText:'Imported visits'}).waitFor();
    for(const key of ['promise','predictions','volunteers','split-test','feedback','guide','overview']){
      await page.locator('#menu').click();
      await page.locator('#rail a[href="#'+key+'"]').last().click();
      if (['promise','predictions','volunteers'].includes(key)) await page.frameLocator('iframe.viewer').locator('body').waitFor();
      if (key==='predictions') {
        const picker=page.locator('#scene-choice');
        assert.equal(await picker.inputValue(),'0');
        await picker.selectOption({label:'Loading'});
        assert.deepEqual(await page.locator('#forecast b').allTextContents(),['22','69','9','15','81','4']);
        await picker.selectOption({label:'Garage'});
        await page.frameLocator('iframe.viewer').locator('#picture-3').waitFor();
        await page.frameLocator('iframe.viewer').locator('#picture-2').waitFor({state:'hidden'});
        assert.equal(await page.evaluate(()=>window.scrollY),0);
        assert.equal(await page.locator('a.external').getAttribute('href'),'review/predictions.html#picture-3');
        assert.deepEqual(await page.locator('#forecast b').allTextContents(),['93','3','4','96','3','1']);
      }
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
