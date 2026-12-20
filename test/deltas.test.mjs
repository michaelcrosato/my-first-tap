// Made-up visits on an example site.
import assert from 'node:assert/strict';
import test from 'node:test';
import { changes, readRows } from '../src/deltas.js';
import { countVisits } from '../src/counts.js';

const arrived = { kind:'players', new:true, arrived:.4, action:'none', usable:.5, play:false, active:false };
const play = { ...arrived, action:'scroll', play:3, input:2.2, active:null };
const first = { ...play, loaded:3.2, control:4, active:5, seconds:10, uncapped:20 };
const last = { ...first, seconds:15, uncapped:25, completed:true, replayed:true };

test('only changed totals leave. Hiding twice and sending out of order do not count a visit again.', () => {
  const sends = [changes(null, arrived), changes(arrived, play), changes(play, first), changes(first, last)];
  assert.deepEqual(sends[1].delta.actions, {scroll:1,none:-1});
  assert.deepEqual(sends[2].delta.waits, { loaded:[3.2], control:[4], active:[5] });
  assert.equal(sends[2].delta.heldBack.s15, 1);
  assert.equal(sends[3].delta.heldBack.s15, -1);
  assert.equal(changes(last,last), null);
  assert.deepEqual(readRows(sends.reverse()), countVisits([last]));
  assert.deepEqual(readRows([last]), countVisits([last]));
});

test('incomplete or invalid changes fail. Replies cannot change another property.', () => {
  const patch = delta => ({kind:'players',delta});
  const first = changes(null, arrived);
  for (const bad of [
    {total:-1}, {total:8}, {stages:{s5:{reached:-1}}}, {newUnknown:1},
    {actions:{empty:1}}, {actions:{play:-1}}, {waits:{input:[0,1]}}, {waits:{input:[-1]}},
    {waits:{input:['name']}}, {waits:{input:[1]}}, {kind:'volunteers'}, {x:'anything'},
    {heldBack:{s15:1}}, {stages:5}, JSON.parse('{"__proto__":{"polluted":1}}'),
  ]) assert.throws(() => readRows([first, patch(bad)]));
  assert.equal({}.polluted, undefined);
  assert.throws(() => readRows([first, arrived]), /apart/);
  assert.throws(() => readRows([changes(arrived,play)]));
  assert.throws(() => readRows([first, {kind:'automated', delta:{}}]), /apart/);
});

test('additive sends count observed views without inferring how many declined', () => {
  const sent = changes(null,arrived);
  assert.equal(sent.delta.seen,1);
  assert.equal(sent.delta.measured,1);
  assert.equal(readRows([sent]).seen,null);
  assert.equal(readRows([arrived]).seen,null);
  const unmeasured = {kind:'players',arrived:true,measured:false};
  const extra = changes(null,unmeasured);
  assert.deepEqual(extra.delta,{seen:1});
  const all = readRows([extra,sent]);
  assert.deepEqual(all,countVisits([arrived,unmeasured]));
  assert.equal(all.seen,2);
  assert.equal(all.measured,1);
});
