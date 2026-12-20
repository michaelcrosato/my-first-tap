// Exercise the assembled site under the same subdirectory as GitHub Pages.
// This is a scripted practice run, never a player or volunteer record.
import { chromium, firefox, webkit } from 'playwright';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
import { pages } from '../../dashboard/build.js';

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
    await game.locator('#play').click();
    await game.locator('#begin').click();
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
    for(const key of ['promise','predictions','volunteers','split-test','feedback','guide','overview']){
      await page.locator('#menu').click();
      await page.locator('#rail a[href="#'+key+'"]').last().click();
      if (['promise','predictions','volunteers'].includes(key)) await page.frameLocator('iframe.viewer').locator('body').waitFor();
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
