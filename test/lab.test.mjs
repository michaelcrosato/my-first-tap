import assert from 'node:assert/strict';
import test from 'node:test';
import { labTable, local } from '../src/lab.js';

// All timings are made up for these tests.
const madeUp = (extra = 0) => ({
  kind: 'automated', phone: true,
  times: { request: 0, landing: 200, usable: 800, five: 5200, play: 5400, pageLoaded: 8000 + extra,
    boot: 9100, loaded: 11000, input: 12000, countdown: 12100, control: 14000, active: 14200,
    s5: 19200, s15: 29200, s60: 74200 },
  tasks: [['Trees', 9000], ['Road', 9200 + extra]],
});

test('a cold run accepts a local copy only and refuses routes for uploads', () => {
  for (const path of ['http://localhost:4700/game.html', 'http://127.0.0.1:7417/']) assert.equal(local(path), true);
  for (const path of ['https://52in1.com/', 'http://localhost.example.org/', 'http://localhost:8787/__u/12345678/index.html',
    'http://127.0.0.1:8080/%5f%5fu/test', 'http://127.0.0.1/upload/', 'http://example.org@localhost/']) {
    assert.equal(local(path), false, path);
  }
});

test('automated waits keep both time origins, the work during loading and the spread of cold starts', () => {
  const table = labTable([madeUp(500), madeUp(), madeUp(100)], 'Made-up game');
  const row = name => table.rows.find(([label]) => name === label);
  assert.equal(table.kind, 'automated');
  assert.equal(row('Play usable')[2], '0.80 s');
  assert.deepEqual(row('Game page loaded').slice(1), ['2.60 s', '2.70 s', '3.10 s']);
  assert.equal(row('Loading · Trees')[2], '0.30 s');
  assert.equal(row('Loading · Road')[2], '1.70 s');
  assert.equal(row('Menu tap to control')[2], '2.00 s');
  assert.equal(row('60 s')[2], '68.80 s');
});

test('stop if a game never handed over control, took the desktop path or the evidence came from players', () => {
  const run = madeUp();
  assert.throws(() => labTable([{ ...run, kind: 'players' }]), /automated/);
  assert.throws(() => labTable([{ ...run, phone: false }]), /phone/);
  run.times.control = 10000;
  assert.throws(() => labTable([run]), /order/);
  delete run.times.control;
  assert.throws(() => labTable([run]), /Missing/);
  run.times.control = null;
  assert.throws(() => labTable([run]), /Missing/);
});

test('a direct start measures control before the first touch and stays separate from a menu start', () => {
  const run = madeUp();
  run.direct = true;
  run.times.countdown = run.times.loaded;
  run.times.input = run.times.active;
  const { rows } = labTable([run], 'Made-up direct start');
  assert.equal(rows.find(line => line[0] === 'Ready to control')[2], '3.00 s');
  assert.equal(rows.find(line => line[0] === 'Control to first touch')[2], '0.20 s');
  assert.ok(!rows.some(([label]) => /menu/i.test(label)));
  assert.throws(() => labTable([run, madeUp()]), /separate/);
  run.times.input--;
  assert.throws(() => labTable([run]), /active input/);
  run.times.input = run.times.control - 1;
  assert.throws(() => labTable([run]), /order/);
});

test('games without a loader or countdown need no invented stages, but partial signals are still errors', () => {
  const simple = madeUp();
  delete simple.times.boot;
  delete simple.times.countdown;
  const labels = labTable([simple], 'Made-up puzzle').rows.map(([name]) => name);
  assert.ok(labels.includes('Control'));
  assert.ok(!labels.includes('Countdown'));
  assert.ok(!labels.includes('Loading screen'));
  assert.throws(() => labTable([simple, madeUp()]), /Loading screen/);
  simple.times.boot = 9000;
  assert.throws(() => labTable([simple, madeUp()]), /Countdown/);
  simple.times.countdown = null;
  assert.throws(() => labTable([simple]), /Countdown/);
});
