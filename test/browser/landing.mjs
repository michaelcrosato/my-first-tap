// A made-up phone path. Only loopback, with no hub checkout or game needed.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, devices } from 'playwright';
import { measureLanding } from '../../tools/bench/landing.mjs';

const dir = mkdtempSync(join(tmpdir(),'first-tap-landing-'));
const server = createServer((req,res) => {
  res.writeHead(200,{'content-type':'text/html'});
  if (!['/mock','/original'].includes(req.url)) return res.end('<p>Ready to play</p>');
  const mock = req.url === '/mock';
  res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <section hidden class="lp-hero"><a href="/wrong" class="lp-cta">Hidden version</a></section>
    <section class="lp-hero"><h1>Made-up game</h1>
      <a id="mock-play" class="lp-cta" href="/${mock ? 'wrong' : '#/play/made-up'}" style="display:block;padding:28px">
        <span>Play now</span></a></section>
    <div id="cover" style="position:fixed;inset:0"></div>
    <script>
      const button = document.querySelector('#mock-play');
      const origin = performance.timeOrigin;
      button.addEventListener('click',event => {
        if (!event.isTrusted) return event.preventDefault();
        sessionStorage.testTap = JSON.stringify({origin,at:origin+event.timeStamp,device:event.pointerType});
      });
      setTimeout(()=>button.click(),100);
      setTimeout(()=>document.getElementById('cover').remove(),${mock ? 5200 : 350});
      setTimeout(()=>{
        const title = document.createElement('h1');
        title.textContent = 'A much bigger title appears later in this made-up game.';
        document.body.append(title);
      },900);
    </script>`);
});

const browser = await chromium.launch();
try {
  await new Promise(done => server.listen(0,'127.0.0.1',done));
  const home = 'http://127.0.0.1:' + server.address().port;
  await assert.rejects(measureLanding(null,home+'/uploads/game','a'),/loopback/);
  await assert.rejects(measureLanding(null,home,'a',{href:'https://example.invalid'}),/loopback/);
  await assert.rejects(measureLanding(null,home,'a',{href:home+'/#/play/__u'}),/loopback/);
  for (const mock of [false,true]) {
    const page = await browser.newPage({...devices['Pixel 7'],deviceScaleFactor:1,serviceWorkers:'block'});
    page.setDefaultTimeout(10000);
    await page.route('**/*',r => new URL(r.request().url()).origin === home ? r.continue() : r.abort());
    if (mock) await page.addInitScript(()=>{ window.PerformanceObserver = undefined; });
    const target = home + '/#/play/made-up';
    const run = await measureLanding(page,home+(mock ? '/mock' : '/original'),
      mock ? '#mock-play' : '.lp-hero .lp-cta',mock ? {href:target,dir,capture:true} : {});
    assert.equal(page.url(),target);
    const {origin,at,device} = await page.evaluate(()=>JSON.parse(sessionStorage.testTap));
    assert.equal(device,'touch');
    assert.equal(run.playAt,at);
    assert.ok(run.usable >= (mock ? 5200 : 350));
    assert.ok(at - origin >= Math.max(5000,run.usable));
    if (mock) assert.equal(run.lcp,null);
    // A Playwright trial tap would register first-input and miss this later paint.
    else assert.ok(run.lcp >= 900 && run.lcp <= 5000, 'Missing delayed paint. Saw '+run.lcp+' ms.');
    assert.equal(existsSync(join(dir,'landing.png')),mock);
    await page.close();
  }
  console.log('Chromium checked a made-up landing, a late Play button and a trusted tap through navigation.');
} finally {
  await browser.close();
  server.close();
  rmSync(dir,{recursive:true,force:true});
}
