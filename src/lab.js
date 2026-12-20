/** A cold start on a trusted local copy. Every interaction is a real browser touch.
 * The clock in the game frame timestamps the handover before the screenshot. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { setTimeout as wait } from 'node:timers/promises';
import { waitTimes } from './stats.js';

const preset = new URL('../adapters/52in1/lab.json', import.meta.url);
const seconds = ms => (ms / 1000).toFixed(2) + ' s';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const save = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
const stages = {
  landing: 'Landing visible', usable: 'Play usable', five: 'Five-second still', play: 'Press Play',
  pageLoaded: 'Game page loaded', boot: 'Loading screen', loaded: 'Loading over', input: 'First input',
  countdown: 'Countdown', control: 'Control', active: 'Active input', s5: '5 s', s15: '15 s', s60: '60 s',
};

export function local(url) {
  const u = new URL(url);
  return u.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(u.hostname)
    && !u.username && !u.password && !/(__u|uploads?|%2f|%5c|%5f)/i.test(u.pathname);
}

export function labTable(runs, name) {
  if (!runs.length || runs.some(run => run.kind !== 'automated' || !run.phone)) {
    throw Error('Only verified automated phone runs belong in this table.');
  }
  const direct = !!runs[0].direct;
  if (runs.some(run => !!run.direct !== direct)) throw Error('Keep direct starts and menu starts separate.');
  const rows = [];
  function line(label, from, to) {
    const samples = runs.map(({ times }) => Number.isFinite(times[to]) && Number.isFinite(times[from]) ? times[to] - times[from] : NaN);
    if (samples.some(v => !Number.isFinite(v) || v < 0)) throw Error('Missing or out of order: ' + label);
    rows.push([label, ...[Math.min(...samples), waitTimes(samples).median, Math.max(...samples)].map(seconds)]);
  }
  for (const [key, label] of Object.entries(stages)) {
    if (direct && key === 'input') continue;
    if ((key === 'boot' || key === 'countdown') && runs.every(run => !Object.hasOwn(run.times, key))) continue;
    line(label, ['landing','usable','five','play'].includes(key) ? 'request' : 'play', key);
    if (direct && key === 'control') line(stages.input, 'play', 'input');
  }
  line('Page load to game ready', 'pageLoaded', 'loaded');
  if (direct) {
    line('Ready to control', 'loaded', 'control');
    line('Control to first touch', 'control', 'input');
    if (runs.some(r => r.times.input !== r.times.active)) throw Error('First touch must be the active input.');
  } else {
    line('Ready to menu tap', 'loaded', 'input');
    line('Menu tap to control', 'input', 'control');
  }
  // Only compare a loading step if it was present just once in every run.
  for (const [label] of runs[0].tasks ?? []) {
    const spans = runs.map(({ tasks, times }) => {
      if (tasks.filter(([text]) => text === label).length !== 1) return null;
      const i = tasks.findIndex(([text]) => text === label);
      return (tasks[i + 1]?.[1] ?? times.loaded) - tasks[i][1];
    });
    if (spans.every(ms => ms >= 0 && Number.isFinite(ms)) && Math.max(...spans) >= 100) {
      rows.push(['Loading · ' + label, ...[Math.min(...spans), waitTimes(spans).median, Math.max(...spans)].map(seconds)]);
    }
  }
  return {
    kind: 'automated', title: name + ' · cold starts',
    note: runs.length + ' runs. Arrival through Play starts at the page request. Later times start at Play. Loading rows show time spent on each task. The script waits for the five-second picture before pressing Play, then holds a control. These waits describe the script only.',
    headers: ['Stage', 'Fastest', 'Median', 'Slowest'], rows,
  };
}

async function walk(browser, device, site, dir, brief) {
  const page = await browser.newPage({ ...device, deviceScaleFactor: 1, serviceWorkers: 'block', locale: 'en-US' });
  const cdp = await page.context().newCDPSession(page);
  const times = {};
  const landing = new URL(site.landing), game = new URL(site.game);
  const origins = [landing.origin, game.origin];
  // Avoid pnpm dev's catalogue rescans during the timed run. No live API,
  // uploaded games, outside hosts, or substitute documents in the frame.
  const hub = landing.port === '7417';
  await page.context().route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (!local(url) || !origins.includes(url.origin)) return route.abort();
    if (request.resourceType() === 'document' && ![landing.origin + landing.pathname, landing.origin + '/', game.origin + game.pathname]
      .includes(url.origin + url.pathname)) return route.abort();
    if (hub && url.pathname === '/data/games.json') {
      return route.fulfill({ contentType: 'application/json', body: readFileSync(new URL('../../52in1/data/games.json', import.meta.url)) });
    }
    if (url.pathname.startsWith('/api/') || hub && url.pathname === '/data/wall-first.json') return route.fulfill({ status: 404, json: {} });
    return route.continue();
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: site.cpu });
  const rate = site.mbps * 125000;
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: site.latency, downloadThroughput: rate, uploadThroughput: rate });
  await page.addInitScript(({ phaseEvent, hold }) => {
    const stamps = window.firstTapLab = { request: performance.timeOrigin };
    const now = () => Math.round(performance.timeOrigin + performance.now());
    addEventListener('load', () => stamps.pageLoaded = now());
    addEventListener(phaseEvent, e => {
      if (['loaded','countdown','control','pause'].includes(e.detail)) stamps[e.detail] ??= now();
    });
    addEventListener('pointerdown', event => {
      if (!event.isTrusted || event.pointerType !== 'touch') return;
      const at = now();
      stamps.input ??= at;
      if (stamps.control && event.target.closest(hold)) stamps.active ??= at;
    }, true);
    if (window === window.top) {
      addEventListener('click', e => {
        if (e.isTrusted) sessionStorage.setItem('firstTapLab.play', String(performance.timeOrigin + e.timeStamp));
      }, true);
    } else {
      stamps.tasks = [];
      addEventListener('DOMContentLoaded', () => {
        const node = document.getElementById('stage');
        if (!node) return;
        const note = () => stamps.tasks.push([node.textContent, now()]);
        note();
        new MutationObserver(note).observe(node, { childList: true });
      });
    }
  }, site);
  const picture = key => page.screenshot({ path: join(dir, key + '.png') });
  const elapsed = async () => page.evaluate(() => performance.timeOrigin + performance.now());
  const until = async when => wait(Math.max(0, when - await elapsed()));
  const at = async key => {
    times[key] = Math.round(await elapsed());
    await picture(key);
  };
  let step = 'landing';
  try {
    await page.goto(site.landing, { waitUntil: 'domcontentloaded' });
    times.request = await page.evaluate(() => performance.timeOrigin);
    await page.waitForFunction(() => !document.hidden && document.body.offsetHeight > 0);
    times.landing = Math.round(await elapsed());
    const arrival = picture('landing');
    step = 'usable';
    const play = page.locator(site.play).first();
    const box = await play.boundingBox();
    const scrolled = !!box && box.y + box.height / 2 >= device.viewport.height;
    if (scrolled) await play.scrollIntoViewIfNeeded();
    await play.tap({ trial: true });
    times.usable = Math.round(await elapsed());
    await arrival;
    await picture('usable');
    step = 'five';
    await until(times.landing + 5000);
    await at('five');
    step = 'play';
    await picture('play');
    await play.tap();
    step = 'pageLoaded';
    const iframe = await page.waitForSelector(site.frame);
    times.play = await page.evaluate(() => Number(sessionStorage.getItem('firstTapLab.play')));
    if (!times.play) throw Error('No trusted Play press.');
    const frame = await iframe.contentFrame();
    await frame.waitForURL(url => url.origin === game.origin && url.pathname === game.pathname);
    for (const [field,value] of game.searchParams) {
      if (new URL(frame.url()).searchParams.get(field) !== value) throw Error('Wrong game preview.');
    }
    await picture('pageLoaded');
    if (site.boot) {
      step = 'boot';
      await frame.locator(site.boot).waitFor();
      await page.waitForTimeout(420);
      await at('boot');
    }
    const phase = async key => {
      step = key;
      await frame.waitForFunction(k => window.firstTapLab[k], key, { timeout: 80000 });
      await picture(key);
    };
    await phase('loaded');
    const phone = await frame.evaluate(flag => /Android|iPhone/.test(navigator.userAgent) && navigator.maxTouchPoints > 0 &&
      matchMedia('(pointer:coarse)').matches && window[flag] === true, site.phoneFlag);
    if (!phone) throw Error('The game did not select its phone path.');
    const checkMenu = async () => {
      if (site.menu && await frame.locator(site.menu).first().isVisible()) throw Error('A direct start showed the menu.');
    };
    if (site.direct) await checkMenu();
    else {
      step = 'input';
      await frame.locator(site.menu).first().tap();
      await phase('input');
    }
    if (site.countdown) {
      step = 'countdown';
      await frame.waitForFunction(() => window.firstTapLab.countdown || window.firstTapLab.control, undefined, { timeout:80000 });
      if (!await frame.evaluate(() => window.firstTapLab.countdown)) throw Error('Control arrived without the expected countdown.');
      await picture('countdown');
    }
    await phase('control');
    if (site.direct) await checkMenu();
    step = 'active';
    const target = await frame.locator(site.hold).first().boundingBox();
    const point = { x: target.x + target.width * .65, y: target.y + target.height / 2 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await frame.locator(site.held).first().waitFor();
    if (site.direct) await phase('input');
    await phase('active');
    const data = await frame.evaluate(() => ({ ...window.firstTapLab, renderer: document.body.dataset.renderer }));
    for (const key of ['pageLoaded','loaded','input','control','active']) times[key] = data[key];
    if (data.countdown != null) times.countdown = data.countdown;
    if (!brief) for (const n of [5,15,60]) {
      step = 's' + n;
      await until(times.active + n * 1000);
      if (!(await frame.locator(site.held).isVisible()) || await frame.evaluate(() => document.hidden || !!window.firstTapLab.pause)) {
        throw Error('The game lost touch or paused during the hold.');
      }
      await at(step);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const start = times.request;
    for (const key of Object.keys(times)) times[key] = Math.round(times[key] - start);
    const tasks = data.tasks.map(([label, ms]) => [label, Math.round(ms - start)]);
    return { kind: 'automated', phone, renderer: data.renderer, scrolled, direct:!!site.direct, times, tasks };
  } catch (error) {
    await picture('stopped').catch(() => {});
    throw Error('Stopped at ' + step + '. ' + error.message);
  } finally { await page.context().close(); }
}

export async function lab(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
    out: { type: 'string' }, runs: { type: 'string', default: '3' }, brief: { type: 'boolean' }, rain: { type:'boolean' },
  } });
  const site = read(positionals[0] || preset);
  if (positionals.length > 1 || !local(site.landing) || !local(site.game)) throw Error('Use only a trusted local copy.');
  if (values.rain) {
    if (positionals.length) throw Error('Use --rain with the built-in Grand Torque path.');
    site.name += ' · rain';
    site.landing += '&race=b';
    site.game += '?first-race=rain';
    site.direct = true;
  }
  values.out ??= positionals.length ? 'private/lab' : site.direct ? 'private/52in1/rain-lab' : 'private/52in1/lab';
  const n = Number(values.runs);
  if (!Number.isInteger(n) || n < 1 || n > 20) throw Error('Choose 1 to 20 runs.');
  const { chromium, devices } = await import('playwright');
  const runs = [];
  for (let i = 0; i < n; i++) {
    const dir = i ? join(values.out, 'run-' + (i + 1)) : values.out;
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--use-angle=vulkan'] });
    try {
      const run = await walk(browser, devices['Pixel 7'], site, dir, values.brief);
      runs.push(run);
      console.log('Run', i + 1, '·', run.renderer, '· Play to page', seconds(run.times.pageLoaded - run.times.play),
        '· Play to control', seconds(run.times.control - run.times.play));
      save(join(values.out, 'runs.json'), { site, runs });
    } finally { await browser.close(); }
  }
  if (!values.brief) {
    const table = labTable(runs, site.name);
    save(join(values.out, 'table.json'), table);
    console.table(table.rows);
  }
}
