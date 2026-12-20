// Both builds expose the scene, player and on-screen button bounds through
// __ed. Read those values only. Every action goes through the touch screen.
import { setTimeout as wait } from 'node:timers/promises';
import { join } from 'node:path';

export async function ready({page,frame,build,dir,capture=false}) {
  const url = new URL(frame.url());
  const menu = { 'my-3d2dge':'PLAY TOGETHER', 'drive-emberdeep-foundry':'CONTROLS' }[build.id];
  if (!menu || url.pathname !== '/' + build.buildPath || url.hash) throw Error('Unexpected Emberdeep build or scene.');
  // Use the game's own canvas coordinates. The menus have different layouts.
  const button = await frame.waitForFunction(expected => {
    const state = window.__ed;
    if (state?.ED.mode !== 'title' || state.UI.modal || document.hidden ||
        document.querySelector('#e3-boot:not([hidden])')) return;
    const item = state.UI.hot.find(b => b.label === 'NEW GAME' && b.click);
    if (!item) return;
    if (!state.UI.hot.some(b => b.label === expected)) throw Error('Wrong Emberdeep title screen.');
    const s = state.game.screen;
    return {
      x:(s.OX + (item.x + item.w / 2) * s.S - Math.round(s.fx * s.S)) / s.dpr,
      y:(s.OY + (item.y + item.h / 2) * s.S - Math.round(s.fy * s.S)) / s.dpr,
      size:Math.round(item.w * s.S / s.dpr) + '×' + Math.round(item.h * s.S / s.dpr),
    };
  }, menu);
  const {x,y,size} = await button.jsonValue();
  if (capture) await page.screenshot({path:join(dir,'entry.png'),fullPage:true});
  await frame.locator('#screen').tap({position:{x,y}});

  // The stick appears during the initial fall. The player cannot steer
  // until the landing animation releases the character.
  const control = await frame.waitForFunction(size => {
    const {ED,game,UI} = window.__ed;
    if (ED.mode !== 'town' || ED.demo || UI.modal || !ED.hero?.alive || ED.hero.character !== 'wanderer' ||
        ED.hero.z !== 0 || ED.hero.act || !game.input.touchEnabled ||
        game.input.lastDevice !== 'touch' || !matchMedia('(pointer:coarse)').matches || document.hidden) return;
    return {
      proof:`Tapped New Game (${size} CSS pixels). The Wanderer landed in Emberhold with touch controls enabled.`,
      renderer:game.r.gpu ? 'WebGPU' : 'Canvas 2D',
    };
  }, size);
  return control.jsonValue();
}

export async function play({frame,cdp}) {
  const box = await frame.locator('#screen').boundingBox();
  if (!box) throw Error('The game canvas is hidden.');
  const x = box.x + box.width * .22, y = box.y + box.height * .68;
  const touch = (type,dx) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints:dx == null ? [] : [{x:x+dx,y}],
  });
  const position = () => frame.evaluate(() => {
    const {ED,game,UI} = window.__ed;
    if (document.hidden || ED.mode !== 'town' || ED.demo || ED.hero.bot || !ED.hero.alive ||
        UI.modal || !game.input.touchEnabled || !game.input.stickOn || game.input.lastDevice !== 'touch') {
      throw Error('Lost touch control in Emberhold.');
    }
    return {x:ED.hero.x,y:ED.hero.y};
  });
  // Keep the same finger down. Reverse course near the fountain so the
  // character keeps moving without running into walls or entering a menu.
  await touch('touchStart',0);
  try {
    let previous = await position(), moved = 0;
    await touch('touchMove',44);
    const start = performance.now();
    for (let step = 1; step <= 20; step++) {
      const due = start + 750 * step;
      while (performance.now() < due) await wait(Math.max(1,due - performance.now()));
      const here = await position();
      if (Math.hypot(here.x - previous.x, here.y - previous.y) > 1) moved++;
      if (step < 20) await touch('touchMove',step % 2 ? -44 : 44);
      previous = here;
    }
    if (moved < 16) throw Error('Too little movement to confirm sustained play in Emberhold.');
    return {proof:`The touch stick moved the Wanderer in Emberhold on ${moved} of 20 checks over 15 seconds.`};
  } finally {
    await touch('touchEnd');
  }
}
