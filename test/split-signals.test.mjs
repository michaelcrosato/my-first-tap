// Made-up visits. These checks audit missing results after the fixed read.
import assert from 'node:assert/strict';
import test from 'node:test';
import { compare } from '../src/compare.js';
import { size, wilson } from '../src/stats.js';

const day = '2025-01-01';
const mark = (reached,unknown=0) => ({reached,unknown});
const group = (s15,s60=50,total=1000) => ({total,s5:total/2,s15,s60});
const plan = (a,b,target=1000) => ({kind:'players',from:'play',target,days:[{day,a,b}]});
const read = input => compare(input,'2025-01-02');

test('the plan must label its evidence and no nested label can mix in volunteers', () => {
  const input = plan(group(100),group(200));
  const {kind,...unlabelled} = input;
  assert.throws(()=>read(unlabelled),/Only players/);
  for (const kind of [null,'volunteers','automated','predictions']) {
    assert.throws(()=>read({...input,kind}),/Only players/);
    assert.throws(()=>read({...input,days:[{...input.days[0],kind}]}),/Only players/);
    assert.throws(()=>read(plan({...group(100),kind},group(200))),/Only players/);
    assert.throws(()=>read(plan(group({reached:100,kind}),group(200))),/Only players/);
  }
  assert.equal(read(input).verdict,'keep it');
});

test('the signal audit cannot expose results on a short, open or uneven split', () => {
  const a = {total:1000,get s15() { throw Error('Read an outcome too early.'); }};
  for (const result of [read(plan(a,group(200),1100)),compare(plan(a,group(200)),day),
    read(plan(a,group(200,50,1400)))]) {
    assert.ok(['too early','uneven split'].includes(result.verdict));
    assert.ok(!('signals' in result) && !('marks' in result));
  }
});

test('losing signals in either version flags a fragile result and leaves the fixed verdict intact', () => {
  const measured = group(mark(375),mark(180),2500);
  const lost = group(mark(300,500),mark(144,500),2500);
  for (const [a,b,verdict] of [[measured,lost,'drop it'],[lost,measured,'keep it']]) {
    const input = plan(a,b,2402);
    const before = structuredClone(input);
    const result = read(input);
    assert.deepEqual(input,before);
    assert.equal(result.verdict,verdict);
    const {warning,s15,s60} = result.signals;
    assert.match(warning,/Check the signals before acting/);
    assert.match(warning,/15 and 60 seconds/);
    assert.match(warning,/erase or reverse/);
    assert.ok(s15.different && s60.different && s15.fragile);
    assert.equal(s15.unreliable,false); // exactly one in five
    assert.equal(s15.a.rate,a.s15.unknown/a.total);
    assert.deepEqual(s15.b.interval,wilson(b.s15.unknown,b.total));
    assert.deepEqual(s15.reachRange.map(n=>Math.round(n*100)),a===measured ? [-3,17] : [-17,3]);
    assert.equal(result.marks.s15.delta,b.s15.reached/b.total - a.s15.reached/a.total);
  }
});

test('different enrollment calls for each version’s own denominator', () => {
  const run = (left,right) => read(plan(group(mark(100,left)),group(mark(114,right),57,1140)));
  const sameRates = run(100,114);
  assert.equal(sameRates.signals.s15.delta,0);
  assert.equal(sameRates.signals.s15.different,false);
  assert.equal(sameRates.signals.warning,null);
  const sameCounts = run(800,800);
  assert.equal(sameCounts.signals.s15.delta,800/1140 - 800/1000);
  assert.ok(sameCounts.signals.s15.interval[1] < 0);
  assert.ok(sameCounts.signals.s15.different && sameCounts.signals.s15.unreliable);
  assert.match(sameCounts.signals.warning,/one in five/);
});

test('a fragile direction and a gap in measurement are separate checks', () => {
  const equalLoss = read(plan(group(mark(100,100)),group(mark(200,100))));
  assert.equal(equalLoss.signals.s15.reachRange[0],0);
  assert.equal(equalLoss.signals.s15.fragile,true);
  assert.equal(equalLoss.signals.s15.different,false);
  const largerGain = read(plan(group(100),group(mark(400,100))));
  assert.equal(largerGain.signals.s15.fragile,false);
  assert.equal(largerGain.signals.s15.different,true);
  const guard = read(plan(group(250,200),group(350,mark(100,125))));
  assert.equal(guard.verdict,'drop it');
  assert.equal(guard.signals.s15.fragile,false);
  assert.equal(guard.signals.s60.fragile,true);
  assert.match(guard.signals.warning,/60 seconds/);
  assert.doesNotMatch(guard.signals.warning,/15 seconds/);
});

test('size uses the share out of everyone at the split, including unknowns', () => {
  const reached = 120, assigned = 1000, unknown = 200;
  assert.equal(size(reached/assigned,.2),3122);
  assert.equal(size(reached/(assigned-unknown),.2),2402);
});
