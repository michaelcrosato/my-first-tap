// Only catalogue metadata and made-up actions. No browser or second checkout.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ferryStick, ready, play } from '../tools/bench/ferry.mjs';

const builds = JSON.parse(readFileSync(new URL('../dashboard/data/ferries.json', import.meta.url)));
const [opus,astra] = builds;
const landing = 'http://localhost:7417/';
const game = build => 'http://127.0.0.1:7418/' + build.buildPath + '?lang=en';

test('each Ferry build uses its own verified stick, only on its exact local page', () => {
  for (const build of builds) {
    const [selector,held] = ferryStick(landing,game(build),build);
    assert.ok(selector && held);
  }
  assert.notEqual(ferryStick(landing,game(opus),opus)[0],ferryStick(landing,game(astra),astra)[0]);
  for (const [page,frame,build] of [
    [landing,game(astra),opus],
    [landing,game(opus),{...opus,id:astra.id}],
    [landing,game(opus),{...opus,family:'engine'}],
    [landing,game(opus),{...opus,buildPath:'games/other.html'}],
    [landing,game(opus).replace('127.0.0.1','example.org'),opus],
    [landing,game(opus)+'&matrixTest=example',opus],
    [landing,game(opus)+'&aihub=1',opus],
    ['https://example.org',game(opus),opus],
    [landing+'upload/',game(opus),opus],
    [landing+'#/upload/',game(opus),opus],
  ]) assert.throws(()=>ferryStick(page,frame,build), /exact local/);
});

test('Ferry refuses a desktop and releases the held finger on a failed gesture', async () => {
  const page = {url:()=>landing};
  const frame = {
    url:()=>game(opus), evaluate:async()=>false,
    locator:()=>({boundingBox:async()=>({x:10,y:20,width:80,height:80})}),
  };
  await assert.rejects(ready({page,frame,build:opus}),/touch phone/);
  const events = [];
  const cdp = {async send(method,event) {
    assert.equal(method,'Input.dispatchTouchEvent');
    events.push(event);
    if (event.type === 'touchMove') throw Error('Lost the connection.');
  }};
  await assert.rejects(play({page,frame,build:opus,cdp}),/Lost the connection/);
  assert.deepEqual(events.map(e=>e.type),['touchStart','touchMove','touchEnd']);
  assert.deepEqual(events.at(-1).touchPoints,[]);
});
