// Made-up comparisons only. Exercise the dashboard's actual Pages assets
// under a repository prefix. Run with --all for Firefox and WebKit too.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { chromium, firefox, webkit } from 'playwright';
import { pages } from '../../dashboard/build.js';

const prefix = '/my-first-tap/dashboard/';
const files = pages();
const server = createServer((req, res) => {
  const path = req.url.slice(prefix.length) || 'index.html';
  if (req.method !== 'GET' || !req.url.startsWith(prefix) || !files.has(path)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type':path.endsWith('.png') ? 'image/png' : path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html' });
  res.end(files.get(path));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const site = 'http://127.0.0.1:' + server.address().port + prefix;
const dir = 'private/split';
mkdirSync(dir, { recursive:true });

async function check(browser, width, name) {
  const page = await browser.newPage({ viewport:{width,height:850}, hasTouch:width < 500, acceptDownloads:true });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => {
    if (req.method() !== 'GET' || !req.url().startsWith(site)) errors.push(req.method() + ' ' + req.url());
  });
  await page.goto(site + '#split-test');
  const panel = page.locator('.split');
  const landing = panel.locator('.sp-landing');
  const signals = panel.locator('.sp-signals');
  const tap = label => panel.getByRole('button', { name:label, exact:true }).click();
  const outcome = panel.locator('.sp-verdict h3');
  const amount = () => panel.locator('.sp-size').textContent();
  const shot = async label => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (name === 'chromium') await page.screenshot({ path:dir + '/' + width + '-' + label + '.png', fullPage:true });
  };
  assert.match(await amount(), /2,402/);
  assert.equal(await outcome.textContent(),'Too early');
  assert.equal(await landing.isVisible(),false);
  assert.equal(await signals.count(),0);
  await panel.locator('.sp-photo img').evaluateAll(images => Promise.all(images.map(i=>i.decode())));
  assert.equal(await panel.locator('.sp-starts section').count(),2);
  for (const [index, arm] of ['a','b'].entries()) {
    const card = panel.locator('.sp-starts section').nth(index);
    const expected = 'images/start-'+arm+'.png';
    assert.equal(await card.locator('img').getAttribute('src'),expected);
    assert.equal(await card.locator('img').evaluate(i => i.naturalWidth),412);
    assert.equal(await card.locator('.sp-photo').getAttribute('href'),expected);
    const link = new URL(await card.locator('.sp-preview').getAttribute('href'));
    assert.equal(link.origin+link.pathname,'https://52in1.com/grand-torque');
    assert.equal(link.searchParams.get('race'),arm);
    assert.equal(link.searchParams.get('lp'),'a');
  }
  await shot('starts');
  await tap('Missing signals');
  assert.equal(await outcome.textContent(),'Drop it');
  assert.match(await signals.innerText(),/Check the signals before acting/);
  assert.match(await signals.innerText(),/A · 0 of 2,500 unknown/);
  assert.match(await signals.innerText(),/B · 500 of 2,500 unknown/);
  assert.match(await signals.innerText(),/−3 to \+17 points/);
  assert.match(await panel.locator('.sp-notice').textContent(),/erase or reverse/);
  await shot('missing');
  await tap('Clear gain');
  assert.equal(await outcome.textContent(),'Keep it');
  assert.doesNotMatch(await signals.innerText(),/Check the signals before acting/);
  assert.equal(await panel.locator('.sp-compare .sp-landing').count(),0);
  assert.match(await landing.locator('h3').innerText(),/All new arrivals/);
  assert.match(await landing.innerText(),/Made-up visits/);
  assert.match(await landing.innerText(),/8,000 arrivals · 825 of 7,926 known reached 15 seconds · 74 unknown/);
  assert.match(await landing.innerText(),/10\.41% of known arrivals/);
  assert.match(await landing.innerText(),/never chose Play/);
  assert.match(await panel.locator('.sp-rule').innerText(),/counts each unknown as a miss/);
  assert.doesNotMatch(await panel.innerText(),/Possible /);
  await shot('gain');
  await panel.getByLabel('Relative lift').fill('10');
  await panel.getByLabel('Current share').fill('30');
  assert.match(await amount(), /3,763/);
  assert.match(await amount(), /30% → 33%/);
  await panel.getByLabel('Current share').fill('99');
  assert.match(await amount(), /100% or below/);
  await panel.getByLabel('Current share').fill('15');
  for (const [label, verdict] of [
    ['Clear loss','Drop it'], ['60s loss','Drop it'], ['Close result','No clear difference'],
    ['Too early','Too early'], ['Uneven split','Uneven split'], ['Clear gain','Keep it'],
  ]) {
    await tap(label);
    assert.equal(await outcome.textContent(),verdict);
    const ready = !['Too early','Uneven split'].includes(verdict);
    assert.equal(await panel.locator('.sp-row').count(), ready ? 3 : 0);
    assert.equal(await signals.count(),ready ? 1 : 0);
    assert.equal(await landing.isVisible(),ready);
    if (ready) {
      assert.match(await panel.locator('[data-check="15"]').innerText(),/25 unknown/);
      assert.match(await panel.locator('[data-check="15"]').innerText(),/95% interval/);
    }
    if (label === '60s loss') assert.match(await panel.locator('.sp-verdict').innerText(),/60-second/);
    if (label === 'Too early') {
      assert.match(await panel.locator('.sp-verdict').innerText(),/Both groups are still short of 2,402 visits\. A needs 1,202 more\. B needs 1,222 more/);
      assert.match(await panel.locator('.sp-meta').innerText(),/Last closed day counted · 2025-01-01 UTC/);
      await shot('early');
    }
  }
  await panel.locator('summary').click();
  const [download] = await Promise.all([page.waitForEvent('download'), tap('Download made-up JSON')]);
  const sample = JSON.parse(readFileSync(await download.path()));
  assert.equal(sample.target,2402);
  sample.days[0].b.s15.reached = 325;
  const open = async body => {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), tap('Open JSON')]);
    await chooser.setFiles({ name:'comparison.json', mimeType:'application/json', buffer:Buffer.from(body) });
  };
  const unlabelled = structuredClone(sample);
  delete unlabelled.kind;
  await open(JSON.stringify(unlabelled));
  await panel.getByText(/Only players count in a split test/).waitFor();
  assert.equal(await signals.count(),0);
  assert.equal(await outcome.count(),0);
  await open(JSON.stringify(sample));
  await panel.locator('.sp-verdict').getByText(/Local file/).waitFor();
  assert.match(await panel.locator('[data-check="15"]').innerText(),/325 of 2,500/);
  const changed = async data => {
    const result = panel.locator('.sp-result');
    const old = await result.innerText();
    await open(JSON.stringify(data));
    await page.waitForFunction(before => document.querySelector('.sp-result').innerText !== before, old);
  };
  const single = structuredClone(sample);
  single.days[0].b.total=2000;
  await changed(single);
  assert.match(await panel.locator('.sp-verdict').innerText(),/B is still short of 2,402 visits\.\s+B needs 402 more/);
  await changed({...sample,days:[]});
  assert.match(await panel.locator('.sp-verdict').innerText(),/No closed UTC day is included/);
  assert.equal(await landing.isVisible(),false);
  const fromPage = structuredClone(sample);
  fromPage.from='arrived';
  fromPage.days[0].unassigned=0;
  for(const arm of ['a','b']) fromPage.days[0][arm].s15.unknown=0;
  await changed(fromPage);
  assert.match(await landing.innerText(),/combines A and B/);
  assert.doesNotMatch(await landing.innerText(),/Made-up visits/);
  assert.match(await landing.innerText(),/5,000 arrivals · 700 of 5,000 known/);
  assert.doesNotMatch(await landing.innerText(),/If all unknown visits/);
  assert.doesNotMatch(await panel.locator('[data-check="15"]').innerText(),/If all unknown visits/);
  await open('["<script>"]');
  await panel.getByRole('alert').waitFor();
  assert.equal(await panel.locator('script').count(),0);
  assert.equal(await panel.locator('.sp-verdict').count(),0);
  assert.equal(await landing.isVisible(),false);
  await tap('Too early');
  assert.equal(await panel.getByRole('alert').isVisible(), false);
  assert.equal(await panel.getByText(/Local file/).count(), 0);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name, width, 'passed sample size, all verdicts, local import, limits on early results and layout.');
}

try {
  for (const engine of process.argv.includes('--all') ? [chromium,firefox,webkit] : [chromium]) {
    const browser = await engine.launch();
    try {
      for (const width of [390,1280]) await check(browser,width,engine.name());
    } finally { await browser.close(); }
  }
} finally { server.close(); }
