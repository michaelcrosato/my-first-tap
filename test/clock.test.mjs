import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { createClock } from '../src/clock.js';

const vectors = JSON.parse(readFileSync(new URL('vectors/clock.json', import.meta.url)));
const sibling = new URL('../../52in1/assets/js/ui/active-clock.js', import.meta.url);
test('the sibling clock agrees at every point on these made-up timelines', {
  skip: !existsSync(sibling) && 'needs the sibling 52in1 checkout',
}, async () => {
  const { createClock: siteClock } = await import(sibling.href);
  for (const v of vectors) {
    const site = siteClock(), creator = createClock();
    for (const event of v.events) {
      assert.deepEqual(site.event(...event),creator.event(...event), v.name + ' · ' + event[0]);
    }
  }
});

for (const v of vectors) test('Made-up play · ' + v.name, () => {
  const clock = createClock();
  for (const event of v.events) clock.event(...event);
  const { seconds, uncapped, marks, active, games } = clock.snapshot();
  assert.equal(seconds, v.seconds);
  assert.equal(uncapped, v.uncapped ?? v.seconds);
  assert.equal(active, v.active);
  assert.deepEqual(marks, v.marks);
  assert.deepEqual(games.map(g => g.seconds), v.gameSeconds ?? [v.seconds]);
  assert.deepEqual(games.map(g => g.marks), v.gameMarks ?? [v.marks]);
  assert.equal(games.at(-1).ended, v.ended ?? false);
});

test('Marks are emitted at the crossing, with no time after reload until proven', () => {
  const { event } = createClock({ seconds: 4, gameSeconds: 3 });
  event('control', 0);
  event('down', 20000);
  assert.deepEqual(event('tick', 20999).marks, []);
  const crossed = event('tick', 21000);
  assert.deepEqual(crossed.marks, [5]);
  assert.deepEqual(crossed.games[0].marks, []);
  event('up', 22000);
  assert.equal(event('tick', 29000).seconds, 6);
  assert.equal(event('tap', 30000).seconds, 14);
  assert.throws(() => event('tap', 20000), /time order/);
  assert.throws(() => event('tap', NaN), /time order/);
  assert.throws(() => event('typo', 40000), /Unknown/);
});
