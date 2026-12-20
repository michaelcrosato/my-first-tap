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
  res.writeHead(200, { 'Content-Type':path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html' });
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
  const tap = label => panel.getByRole('button', { name:label, exact:true }).click();
  const outcome = panel.locator('.sp-verdict h3');
  const amount = () => panel.locator('.sp-size').textContent();
  const shot = async label => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (name === 'chromium') await page.screenshot({ path:dir + '/' + width + '-' + label + '.png', fullPage:true });
  };
  assert.match(await amount(), /2,402/);
  assert.equal(await outcome.textContent(),'Keep it');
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
    if (ready) {
      assert.match(await panel.locator('[data-check="15"]').innerText(),/25 unknown/);
      assert.match(await panel.locator('[data-check="15"]').innerText(),/95% interval/);
    }
    if (label === '60s loss') assert.match(await panel.locator('.sp-verdict').innerText(),/60-second/);
    if (label === 'Too early') await shot('early');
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
  await open(JSON.stringify(sample));
  await panel.locator('.sp-verdict').getByText(/Local file/).waitFor();
  assert.match(await panel.locator('[data-check="15"]').innerText(),/325 of 2,500/);
  await open('["<script>"]');
  await panel.getByRole('alert').waitFor();
  assert.equal(await panel.locator('script').count(),0);
  assert.equal(await panel.locator('.sp-verdict').count(),0);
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
