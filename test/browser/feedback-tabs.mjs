// Made-up feedback only. Two tabs share one browser profile and local origin.
// node test/browser/feedback-tabs.mjs [--all]
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { chromium, firefox, webkit } from 'playwright';
import { pages } from '../../dashboard/build.js';

let server, home = process.env.FEEDBACK_URL;
if (!home) {
  const files = pages();
  server = createServer((req,res) => {
    const name = req.url.slice(1) || 'index.html';
    if (req.method !== 'GET' || !files.has(name)) return res.writeHead(404).end();
    const types = {html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',jpg:'image/jpeg',png:'image/png'};
    res.writeHead(200,{'Content-Type':types[name.split('.').at(-1)] || 'text/plain'});
    res.end(files.get(name));
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  home = 'http://127.0.0.1:' + server.address().port + '/#feedback';
}
const url = new URL(home);
assert.ok(['localhost','127.0.0.1'].includes(url.hostname) && url.protocol === 'http:');

async function check(engine) {
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({ viewport:{width:1440,height:1300}, serviceWorkers:'block' });
    context.setDefaultTimeout(5000);
    const errors = [];
    await context.route('**/*',route => {
      const r = route.request();
      if (r.method() === 'GET' && new URL(r.url()).origin === url.origin) return route.continue();
      errors.push(r.method() + ' ' + r.url());
      return route.abort();
    });
    async function tab() {
      const page = await context.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url.href);
      const input = page.locator('form [name=text]');
      await input.waitFor();
      const entry = text => page.locator('.fb-entry').filter({hasText:text});
      return {page,input,entry,submit:page.locator('.fb-primary'),list:page.locator('.fb-text')};
    }
    const tabs = await Promise.all([tab(),tab()]);
    const [a,b] = tabs;
    const expected = [];
    for (let i=1; i<=4; i++) {
      const notes = ['Made-up A'+i,'Made-up B'+i];
      expected.push(...notes);
      // Resolve both coordinates before the trusted clicks. Let the writes race.
      const points = await Promise.all(tabs.map(async ({input,submit},j) => {
        await input.fill(notes[j]);
        const {x,y,width,height} = await submit.boundingBox();
        return [x+width/2,y+height/2];
      }));
      await Promise.all(tabs.map(({page},j)=>page.mouse.click(...points[j])));
      await Promise.all(tabs.map(({page})=>page.waitForFunction(()=>document.querySelector('form [name=text]').value==='')));
    }
    for (const {page,list} of tabs) {
      await page.reload();
      await list.first().waitFor();
      assert.deepEqual((await list.allTextContents()).sort(), [...expected].sort(), 'both tabs kept every note after reload');
    }

    // One tab edits the saved text while the other has a pending draft.
    const original = expected[0], latest = 'New text from B', draft = 'Unfinished text in A';
    await a.entry(original).locator('.fb-edit').click();
    await a.input.fill(draft);
    await b.entry(original).locator('.fb-edit').click();
    await b.input.fill(latest);
    await b.submit.click();
    await a.entry(latest).waitFor();
    assert.equal(await a.input.inputValue(),draft);
    const protectDraft = async () => {
      await a.submit.click();
      await a.page.locator('.fb-error').waitFor();
      assert.equal(await a.input.inputValue(),draft,'a conflict preserves the draft');
      assert.equal(await a.entry(latest).count(),1,'a conflict preserves the newer text');
    };
    await protectDraft();
    // A status edit must not grant permission to overwrite the newer text.
    await a.entry(latest).locator('select').selectOption('Verified');
    await b.page.waitForFunction(text => [...document.querySelectorAll('.fb-entry')].some(row =>
      row.querySelector('.fb-text').textContent===text && row.querySelector('select').value==='Verified'),latest);
    await protectDraft();
    await b.page.reload();
    await b.entry(latest).waitFor();
    assert.equal(await b.entry(latest).locator('select').inputValue(),'Verified');
    await a.page.locator('.fb-cancel').click();

    // A phone can carry build names into feedback, but only for those builds.
    await a.page.setViewportSize({width:320,height:568});
    await a.page.goto(new URL('#builds?game=ferry',url).href);
    await a.page.locator('.build-links a[href="#feedback"]').click();
    const feature = a.page.locator('form [name=feature]'), steps = a.page.locator('[name=steps]');
    assert.equal(await feature.inputValue(),'Game builds');
    const credits = await steps.inputValue();
    assert.match(credits,/Ferry Go Rising/);
    await feature.selectOption('Night Lights');
    assert.equal(await steps.inputValue(),'');
    await feature.selectOption('Game builds');
    assert.equal(await steps.inputValue(),credits);
    const typed = 'Tap the first tile twice.';
    await steps.fill(typed);
    for (const name of ['Night Lights','Game builds','Report']) {
      await feature.selectOption(name);
      assert.equal(await steps.inputValue(),typed,'a feature change kept manual steps');
    }
    await a.input.fill('Made-up report issue');
    await a.submit.click();
    await b.entry('Made-up report issue').waitFor();
    assert.equal(await b.entry('Made-up report issue').locator('dd').innerText(),typed);
    assert.deepEqual(errors,[]);
    console.log(engine.name(), 'passed same-profile concurrent saves, stale edits, status changes and phone build context.');
  } finally { await browser.close(); }
}
try {
  for (const engine of process.argv.includes('--all') ? [chromium,firefox,webkit] : [chromium]) await check(engine);
} finally { server?.close(); }
