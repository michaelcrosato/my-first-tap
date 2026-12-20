// Solo Start shift, first Market trip. Only the controls in these local builds
// are known. Each game draws its own touch stick and marks a held input.
import { setTimeout as wait } from 'node:timers/promises';
import { join } from 'node:path';
import { local } from '../../src/lab.js';

const sticks = new Map([
  ['claude-opus-5-5-xhigh-20261216-175136', ['#touch .tc.one .disc', '.dn', 'bearing']],
  ['gpt-6.3-astra-xhigh-20261212-213544', ['#touch .pad.drive[data-act=drive]', '.pressed', 'speed']],
  ['gpt-6.3-astra-persistent-20261213-101659', ['#controls .thumb.drive[data-action=drive]', '.held', 'speed']],
  ['gpt-6.3-astra-ultra-20261212-213541', ['#touch .thumb.drive[data-act=drive]', '.pressed']],
  ['gpt-6.3-astra-max-20261212-202927', ['.touchkey.stick[data-action=drive]', '[style*="--dy:"]']],
  ['gpt-6.3-astra-high-20261212-213550', ['#touch .stick[data-act=drive]', '[style*="--y:"]']],
  ['gpt-6.3-astra-medium-20261212-213547', ['#touch [data-control="0-drive"]', '.active']],
  ['gpt-6.3-astra-low-20261213-101702', ['#touch .stick', '.down', 'speed']],
  ['gpt-6.2-sol-ultra-20261213-154635', ['#touch .disc[aria-label="Drive stick"]', ':has(.thumb[style*="translate"])']],
  ['gpt-6.2-sol-max-20261213-154632', ['#touch [data-touch=drive]', '[style*="--stick-y:"]']],
]);

export function ferryStick(page,frame,build) {
  const path = build.buildPath;
  const url = new URL(frame);
  const variant = /^games\/FerryGoRising-FloodlineFerries-([\w.-]+)\.html$/.exec(path)?.[1];
  if (!sticks.has(variant) || build.family !== 'ferry' ||
      build.id !== 'ferrygorising-floodlineferries-' + variant.replace('.', '-') ||
      !local(page) || /__u|uploads?/i.test(decodeURIComponent(new URL(page).hash)) ||
      !local(url) || url.pathname !== '/' + path || url.hash ||
      url.searchParams.has('matrixTest') || url.searchParams.has('aihub')) {
    throw Error('Expected this exact local Ferry build.');
  }
  return [...sticks.get(variant)];
}

export async function ready({page,frame,build,dir,capture = false}) {
  const [stick] = ferryStick(page.url(),frame.url(),build);
  if (!await frame.evaluate(()=>/Android|iPhone/.test(navigator.userAgent) && navigator.maxTouchPoints > 0 &&
      matchMedia('(pointer:coarse)').matches)) throw Error('Ferry did not open on the touch phone path.');
  const start = frame.getByRole('button',{name:/^Start shift\b/i});
  await start.waitFor({timeout:80000});
  // Some games put this button in the page behind the loading screen.
  await frame.locator('#loader:not(.gone),#load,#loading').first().waitFor({state:'hidden',timeout:80000});
  if (capture) {
    await frame.locator('#loader').waitFor({state:'hidden'});
    await start.tap({trial:true});
    await frame.evaluate(()=>document.fonts.ready.then(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
    await page.screenshot({path:join(dir,'entry.png')});
  }
  await start.tap();
  await frame.waitForFunction(selector => {
    const control = document.querySelector(selector);
    if (!control || document.hidden || !document.querySelector('#hud')?.innerText.includes('Market')) return false;
    const r = control.getBoundingClientRect();
    return r.width && r.height && control.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  },stick);
  if (capture) await page.screenshot({path:join(dir,'control.png')});
  return {proof:'Tapped Start shift. The Market trip opened with a usable touch stick.'};
}

export async function play({page,frame,build,cdp}) {
  const [stick,held,motion] = ferryStick(page.url(),frame.url(),build);
  const box = await frame.locator(stick).boundingBox();
  if (!box) throw Error('The Ferry touch stick is hidden.');
  const touch = (type,direction) => cdp.send('Input.dispatchTouchEvent',{
    type, touchPoints:direction == null ? [] : [{
      x:box.x + box.width * (.5 - .08*direction),
      y:box.y + box.height * (.5 - .19*direction),
    }],
  });
  // Reverse every 2.5 seconds to avoid hitting a bank at full speed.
  await touch('touchStart',0);
  try {
    await touch('touchMove',1);
    const start = performance.now();
    const times = new Set(), distances = new Set();
    let moving = 0;
    for (let step=1; step<=12; step++) {
      const due = start + 1250*step;
      while (performance.now() < due) await wait(Math.max(1,due - performance.now()));
      const sample = await frame.evaluate(([selector,pressed]) => {
        const el = document.querySelector(selector);
        const hud = document.querySelector('#hud')?.innerText ?? '';
        // Which gate is nearest can change during a turn.
        const seconds = /(?:Canopy|Steps|Arch|Court|Closed)[^\n]*?(\d+)\s+s\b/i.exec(hud)?.[1];
        if (document.hidden || !seconds || !el?.matches(pressed) || !el.checkVisibility()) {
          throw Error('The Ferry lost its held touch or the trip stopped.');
        }
        return {
          seconds, speed:parseFloat(/([\d.]+) m\/s/.exec(hud)?.[1]),
          distance:document.querySelector('#hud .bearing b')?.textContent,
        };
      },[stick,held]);
      times.add(sample.seconds);
      if (sample.distance) distances.add(sample.distance);
      if (sample.speed > .2) moving++;
      if (step%2 === 0 && step < 12) await touch('touchMove',step%4 === 0 ? 1 : -1);
    }
    if (times.size < 4 || motion === 'bearing' && distances.size < 2 || motion === 'speed' && moving < 4) {
      throw Error('Too little evidence of movement in the Market trip.');
    }
    return {proof:'Held Drive for 15 seconds, reversing five times. The stick stayed engaged and the gate timer advanced.'};
  } finally {
    await touch('touchEnd');
  }
}
