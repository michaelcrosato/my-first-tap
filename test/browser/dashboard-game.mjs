// Made-up trials only. A team page mounted at the root or under a Pages path.
// node test/browser/dashboard-game.mjs [--all]
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';
import { gamePages } from '../../dashboard/game.js';

const files = gamePages();
for (const name of ['/first-tap.js','/src/clock.js','/src/counts.js','/src/stats.js','/src/deltas.js']) {
  files[name] = readFileSync(new URL('../..' + name, import.meta.url), 'utf8');
}
const folder = 'private/dashboard-game';
mkdirSync(folder, { recursive:true });
const deployed = '/my-first-tap/dashboard';
const server = createServer((req, res) => {
  const path = req.url.startsWith(deployed + '/') ? req.url.slice(deployed.length) : req.url;
  if (path === '/') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(`<!doctype html><style>body{margin:0}iframe{width:min(420px,100%);height:640px;border:0}</style>
      <script>
        sessionStorage['first-tap:tab'] = JSON.stringify({ row:{ kind:'players', new:false }, last:Date.now() });
        localStorage['first-tap:seen'] = 'existing';
        window.trials = [];
        window.updates = [];
        addEventListener('message', e => {
          if (e.origin !== location.origin || e.source !== frames[0] || e.data.type !== 'first-tap:demo') return;
          (e.data.refresh ? updates : trials).push(e.data.visit);
        });
      </script><iframe src="./play/"></iframe>`);
  }
  if (!Object.hasOwn(files, path)) return res.writeHead(404).end();
  res.setHeader('Content-Type', (path.endsWith('.js') ? 'text/javascript' : 'text/html') + '; charset=utf-8');
  res.end(files[path]);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;

async function exercise(engine, mount) {
  const browser = await engine.launch();
  try {
    const width = mount ? 320 : 1100;
    const page = await browser.newPage({ viewport:{ width, height:700 }, hasTouch:true });
    page.setDefaultTimeout(5000);
    const failures = [];
    page.on('pageerror', e => failures.push(e.message));
    page.on('request', req => {
      if (req.method() !== 'GET' || !req.url().startsWith(base + mount + '/')) failures.push(req.method() + ' ' + req.url());
    });
    const start = Date.parse('2026-01-01T00:00:00Z');
    await page.clock.install({ time:new Date(start) });
    await page.clock.pauseAt(new Date(start + 1000));
    await page.goto(base + mount + '/');
    const game = page.frameLocator('iframe');
    const tap = selector => game.locator(selector).tap();
    const turn = i => tap('#grid button:nth-child(' + i + ')');
    const board = () => game.locator('#grid button').evaluateAll(tiles =>
      tiles.map(t=>t.getAttribute('aria-pressed')==='true' ? '1' : '0').join(''));
    const firstMove = async () => {
      assert.equal(await game.locator('#message').innerText(),'Light all nine tiles. Tap to flip a tile and its neighbours, except diagonals.');
      assert.equal(await game.locator('#play').isVisible(),false);
      assert.equal(await game.locator('#begin').isVisible(),false);
      assert.equal(await board(),'011101110');
      await turn(1);
      assert.equal(await board(),'101001110','the first move flips only tiles 1, 2 and 4');
    };
    const updates = () => page.evaluate(() => window.updates);
    const check = async label => {
      const fits = await game.locator('body').evaluate(() => [document.body.scrollWidth <= innerWidth, document.body.scrollHeight <= innerHeight]);
      if (engine === chromium) await page.locator('iframe').screenshot({ path:folder + '/' + width + '-' + label + '.png' });
      assert.deepEqual(fits, [true,true], label);
    };
    const snapshot = async count => {
      await page.waitForFunction(n => trials.length >= n, count);
      return page.evaluate(() => trials.at(-1));
    };
    const stored = () => page.evaluate(() => [sessionStorage['first-tap:tab'],localStorage['first-tap:seen']]);
    const prior = await stored();
    await check('consent');
    assert.equal(await game.locator('#grid').isVisible(),false);
    await tap('#no');
    assert.equal(await game.locator('#meter').isVisible(),false);
    assert.equal(await game.locator('#grid').evaluate(el=>el.inert),false);
    await firstMove();
    for (const i of [5,9]) await turn(i);
    await page.clock.runFor(500);
    assert.ok(await game.locator('#again').isVisible());
    await tap('#reset');
    assert.deepEqual(await page.evaluate(() => trials), []);
    assert.deepEqual(await updates(), []);
    assert.deepEqual(await stored(), prior);
    await tap('#yes');
    assert.equal(await game.locator('#stop').innerText(),'Stop & clear');
    assert.equal(await game.locator('#download').isVisible(),false);
    await page.clock.runFor(1250);
    assert.equal(await game.locator('#elapsed').innerText(),'0 / 15 s');
    await check('play');
    await tap('#save');
    const initial=await snapshot(1);
    assert.equal(initial.play,true);
    assert.equal(initial.active,false);
    assert.equal(initial.input,false);
    for (const key of ['action','usable','found']) assert.equal(initial[key],null);
    assert.equal(await game.locator('#grid').evaluate(el=>el.inert),false);
    await check('game');
    await firstMove();
    await page.clock.runFor(300);
    assert.equal((await updates()).length,1);
    assert.equal((await updates())[0].seconds,0);
    await page.clock.runFor(1000);
    assert.equal((await updates()).length,1,'no repeated snapshots while idle');
    await turn(5);
    await page.clock.runFor(300);
    assert.ok((await updates()).at(-1).seconds >= 1);
    await turn(9);
    assert.equal((await snapshot(2)).completed, true);
    await check('done');
    await tap('#again');
    assert.equal((await snapshot(3)).replayed, true);
    await turn(2);
    await page.clock.fastForward(8000);
    await turn(2);
    await page.clock.runFor(300);
    assert.ok((await updates()).at(-1).replayed);
    assert.ok((await updates()).at(-1).seconds >= 9);
    await page.clock.fastForward(6700);
    await turn(2);
    await page.clock.runFor(400);
    assert.ok((await snapshot(4)).seconds >= 15);
    await check('mark');
    await page.clock.fastForward(1200);
    await turn(2);
    await page.clock.runFor(300);
    assert.ok((await updates()).at(-1).seconds > (await snapshot(4)).seconds);
    await tap('#stop');
    assert.equal(await snapshot(5), null);
    const before = await updates();
    await tap('#no');
    await firstMove();
    await page.clock.runFor(600);
    await tap('#reset');
    assert.deepEqual(await updates(),before,'no refreshes after clearing or opting out');
    assert.deepEqual(await stored(), prior);
    await tap('#yes');
    await tap('#save');
    assert.equal((await snapshot(6)).new, true);
    assert.equal((await snapshot(6)).active, false);
    const reloaded = page.waitForEvent('framenavigated', f => f.parentFrame() && f.url().endsWith('/play/'));
    await page.locator('iframe').evaluate(f => f.contentWindow.location.reload());
    await reloaded;
    await tap('#yes');
    await tap('#save');
    const visit = await snapshot(7);
    assert.equal(visit.new, true);
    assert.equal(visit.play, true);
    assert.equal(visit.replayed, undefined);
    assert.deepEqual(await stored(), prior);
    assert.deepEqual(failures, []);
    console.log(engine.name(), mount + '/', 'passed consent, replay, 15s, save, clear and reload.');
  } finally { await browser.close(); }
}

try {
  for (const engine of process.argv.includes('--all') ? [chromium,firefox,webkit] : [chromium]) {
    for (const mount of ['', deployed]) await exercise(engine, mount);
  }
} finally { server.close(); }
