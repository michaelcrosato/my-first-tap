// Made-up asset costs and automated starts. No browser, site or private files.
import assert from 'node:assert/strict';
import test from 'node:test';
import { compareAsset, loadingPlan } from '../src/asset-cost.js';
import { performanceSummary } from '../src/performance.js';

const oldPhone = Object.freeze({kb:600,mbps:15,build:1200,unpack:180,latency:70});

test('the same compressed download helps the older device and costs the faster device time', () => {
  assert.deepEqual(compareAsset(oldPhone),{
    transfer:320,prepared:570,saving:630,limitKB:1781.25,breakEven:4800/950,
  });
  assert.deepEqual(compareAsset({...oldPhone,build:300,unpack:100}),{
    transfer:320,prepared:490,saving:-190,limitKB:243.75,breakEven:4800/130,
  });
});

test('pay for a new request once, and only when needed', () => {
  const asset = {kb:600,mbps:15,build:500,unpack:120};
  const inline = compareAsset(asset);
  const extra = compareAsset({...asset,latency:70});
  assert.deepEqual(inline,compareAsset({...asset,latency:0}));
  assert.equal(inline.saving,60);
  assert.equal(extra.saving,-10);
  assert.equal(inline.transfer,extra.transfer);
  assert.equal(inline.limitKB-extra.limitKB,70*15/8);
});

test('equal costs and both sides of the size and bandwidth limits', () => {
  const tie = {kb:500,mbps:20,build:300,unpack:65,latency:35};
  assert.deepEqual(compareAsset(tie),{transfer:200,prepared:300,saving:0,limitKB:500,breakEven:20});
  for (const sign of [-1,1]) {
    assert.equal(Math.sign(compareAsset({...tie,kb:500+sign*.001}).saving),-sign);
    assert.equal(Math.sign(compareAsset({...tie,mbps:20+sign*.001}).saving),sign);
  }
  for (const build of [99,100]) {
    const {saving,limitKB,breakEven} = compareAsset({...tie,build});
    assert.ok(saving<0);
    assert.equal(limitKB,0);
    assert.equal(breakEven,null,'no speed can recover the cost of unpacking plus latency');
  }
});

test('keep sub-millisecond differences, distinguish free assets, and reject unusable input', () => {
  const tiny = compareAsset({kb:.001,mbps:.01,build:.9,unpack:.05});
  assert.equal(tiny.transfer,.8);
  assert.ok(tiny.saving>0 && tiny.saving<.1);
  assert.ok(tiny.limitKB>.001 && tiny.breakEven>0 && tiny.breakEven<.01);
  assert.deepEqual(compareAsset({kb:0,mbps:5,build:0,unpack:0}),{
    transfer:0,prepared:0,saving:0,limitKB:0,breakEven:null,
  });
  assert.equal(compareAsset({...oldPhone,kb:0}).breakEven,0);
  for (const field of Object.keys(oldPhone)) {
    for (const value of [-1,NaN,Infinity,'10',true,null]) {
      assert.throws(()=>compareAsset({...oldPhone,[field]:value}));
    }
    if (field!=='latency') assert.throws(()=>compareAsset({...oldPhone,[field]:undefined}));
  }
  assert.throws(()=>compareAsset({...oldPhone,mbps:0}));
  assert.throws(()=>compareAsset({...oldPhone,mbps:Number.MIN_VALUE}));
  assert.throws(()=>compareAsset({...oldPhone,kb:Number.MAX_VALUE}));
});

const cold = (loaded,control=24000) => ({loaded,control});
const row = (id,arm,...runs) => ({build:{id,family:arm?'race':'engine'},arm,runs,...performanceSummary(runs)});
const stages = ready => ({runs:3,document:1000,lighting:450,ready});
const lab = (a,b) => ({kind:'automated',sizes:[],race:{id:'race',starts:{a,b}}});
const flags = plan => [plan.known,plan.hint,plan.practice];

test('only measured loading strictly above five and ten seconds crosses the two cutoffs', () => {
  const selected = row('race','a',cold(2000));
  for (const [ready,hint,practice] of [
    [5000,false,false],[5000.01,true,false],[10000,true,false],[10000.01,true,true],
  ]) {
    const result = loadingPlan(selected,lab(stages(ready)));
    assert.equal(result.documentMs,1000);
    assert.equal(result.waitMs,ready);
    assert.deepEqual(flags(result),[true,hint,practice]);
  }
});

test('menu and countdown waits do not earn a loading prompt or borrow another start’s timing', () => {
  const data = lab(stages(4100),stages(12200));
  const original = loadingPlan(row('race','a',cold(1250,21000)),data);
  const rain = loadingPlan(row('race','b',cold(1250,21000)),data);
  assert.deepEqual(flags(original),[true,false,false]);
  assert.deepEqual(flags(rain),[true,true,true]);
  assert.deepEqual(flags(loadingPlan(row('other','b',cold(3100,21000)),data)),[true,false,false]);
  assert.deepEqual(flags(loadingPlan(row('town',null,cold(5000,21000)),data)),[true,false,false]);
});

test('a streamed document can justify a check, but its load and whole-file gzip size cannot prove blocking', () => {
  const data = lab(stages(16000));
  for (const [duration,hint] of [[0,false],[5000,false],[5000.01,true],[12000,true]]) {
    const selected = row('town',null,cold(duration));
    const plan = loadingPlan(selected,data);
    assert.deepEqual(flags(plan),[true,hint,false]);
    const large = {...data,sizes:[{id:'town',bytes:24000000,gzip:13000000}]};
    assert.deepEqual(loadingPlan(selected,large),plan);
  }
});

test('unknown, incomplete and out-of-order readings cannot trigger practice', () => {
  for (const runs of [[],[cold(null)],[cold(-1)],[cold(NaN)],[cold(16000),cold(null)]]) {
    const plan = loadingPlan(row('town',null,...runs),lab());
    assert.deepEqual(flags(plan),[false,false,false]);
  }
  const race = row('race','a',cold(11000));
  assert.deepEqual(flags(loadingPlan(race,lab(stages(900)))),[false,false,false]);
  assert.deepEqual(flags(loadingPlan(race,lab({...stages(null),document:11000}))),[false,false,false]);
});

test('separate race starts need their own document time and a positive whole run count', () => {
  const selected = row('race','a',cold(11000));
  const check = patch => flags(loadingPlan(selected,lab({...stages(12500),...patch})));
  assert.deepEqual(check({runs:1}),[true,true,true]);
  for (const document of [null,undefined,-1,NaN,Infinity,13000]) {
    assert.deepEqual(check({document}),[false,false,false],'document '+document);
  }
  for (const runs of [null,undefined,0,-1,1.5,'3',true,Infinity]) {
    assert.deepEqual(check({runs}),[false,false,false],'runs '+runs);
  }
});
