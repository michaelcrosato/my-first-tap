// Grand Torque exposes the race through its inspect option. Read that state
// only. The game itself must report loading, the countdown and control.
import { setTimeout as wait } from 'node:timers/promises';

export async function ready({frame,build,arm}) {
  const url = new URL(frame.url());
  const rain = arm === 'b';
  if (!['a','b'].includes(arm) || url.pathname !== '/'+build.buildPath ||
      url.searchParams.get('first-race') !== (rain ? 'rain' : null)) {
    throw Error('Wrong Grand Torque build or start.');
  }
  await frame.waitForFunction(()=>window.firstTapLab.loaded, undefined, {timeout:80000});
  if (!await frame.evaluate(()=>window.__matrixLite === true && window.pitwall?.input.device === 'touch')) {
    throw Error('Grand Torque did not select the phone controls or expose its inspection data.');
  }
  const drive = frame.locator('button[data-key=drive]').first();
  if (rain) {
    if (await drive.isVisible()) throw Error('Rain start opened the garage.');
  } else await drive.tap();
  await frame.waitForFunction(()=>window.firstTapLab.control, undefined, {timeout:80000});
  await frame.locator('.padZone .steer').first().waitFor();
  const pit = await frame.locator('.padZone .pit').first().isVisible();
  if (pit !== rain) throw Error('Unexpected Pit button state.');
  return frame.evaluate(rain=>{
    const g = window.pitwall, s = window.firstTapLab;
    if (!(s.loaded <= s.countdown && s.countdown <= s.control) || s.pause || document.hidden ||
        (rain ? s.input != null : !(s.loaded <= s.input && s.input <= s.countdown)) ||
        g.phase !== 'live' || g.world.auto || g.rain !== rain ||
        g.view.cameraMode !== (rain ? 'cockpit' : 'chase') ||
        g.world.spec.weather !== (rain ? 'wet' : 'clear') || (g.world.weather.rain > 0) !== rain) {
      throw Error('The start, weather, view or countdown did not match this race.');
    }
    const proof = rain ? 'Entered the rainy cockpit directly with Pit available.'
      : 'Tapped Drive and reached the dry race in chase view.';
    return {proof,renderer:document.body.dataset.renderer};
  },rain);
}

export async function play({frame,cdp}) {
  const box = await frame.locator('.padZone .steer').first().boundingBox();
  if (!box) throw Error('Steer is hidden.');
  const point = {x:box.x + box.width * .65,y:box.y + box.height / 2};
  const position = ()=>frame.evaluate(()=>{
    const g = window.pitwall, s = window.firstTapLab;
    if (!(s.active >= s.control) || s.pause || document.hidden || g.phase !== 'live' || g.world.auto ||
        !g.input.touch[0].engaged || !document.querySelector('.padZone .steer.pressed')) {
      throw Error('Lost touch control in Grand Torque.');
    }
    return {tick:g.world.tick, distance:g.player.s};
  });
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  try {
    let previous = await position();
    const start = performance.now();
    for (const seconds of [5,10,15]) {
      const due = start + seconds * 1000;
      while (performance.now() < due) await wait(Math.max(1,due - performance.now()));
      const here = await position();
      if (!(here.tick > previous.tick && Math.abs(here.distance - previous.distance) > 1)) {
        throw Error('The car stopped moving during the steering check.');
      }
      previous = here;
    }
    return {proof:'Held Steer for 15 seconds. The car moved at all three checks.'};
  } finally {
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
}
