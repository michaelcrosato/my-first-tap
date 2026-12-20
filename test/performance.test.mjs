// Made-up automated readings only. No player or volunteer records.
import test from 'node:test';
import assert from 'node:assert/strict';
import { waitRating, motionRating, performanceSummary, speedBuilds, speedRows, repeatWindow } from '../src/performance.js';

test('a recurring pause requires timing evidence from each run of the selected build',()=>{
  const sample=worstAt=>({worstAt,worst:160});
  const a=sample(8100),b=sample(9100);
  assert.deepEqual(repeatWindow([b,a]),{first:8100,last:9100});
  for (const batch of [[],[a],[a,sample(9101)],[a,{...b,worst:100.5}],[a,{...b,worstAt:null}],
    [a,b,{}],[sample(14900),sample(14800)]]) assert.equal(repeatWindow(batch),null);
});

test('each wait switches from good to check to slow at the agreed boundaries', () => {
  for (const [stage,good,check] of [
    ['lcp',2500,4000], ['usable',2500,5000], ['loaded',3000,5000], ['control',5000,10000],
  ]) {
    assert.deepEqual([0,good,good+1,check,check+1,null,undefined,-1,'0'].map(n => waitRating(stage,n)),
      ['Good','Good','Check','Check','Slow','Unknown','Unknown','Unknown','Unknown']);
  }
});

test('check the frame rate and longest pause before rounding', () => {
  assert.equal(motionRating(50,100.5),'Smooth');
  assert.equal(motionRating(50,100.51),'Check');
  assert.equal(motionRating(49.99,90),'Check');
  assert.equal(motionRating(30,249.99),'Check');
  assert.equal(motionRating(29.99,33),'Rough');
  assert.equal(motionRating(60,250),'Rough');
  assert.equal(motionRating(0,800),'Rough');
  assert.equal(motionRating(60,null),'Unknown');
  assert.equal(motionRating(null,50),'Unknown');
});

const run = (control, worst, phase) => ({
  lcp:1800, usable:2200, loaded:2700, control, worst,
  frames:Array.from({length:15}, (_,i) => i % 3 === phase ? 30 : 60),
});

test('summarize each run before comparing rates and keep a single bad pause visible', () => {
  const input = [run(9000,70,0),run(4200,260,1),run(4900,80,2)];
  const {times,gap,fps,seconds,rating} = performanceSummary(input);
  assert.deepEqual(times.control,{median:4900, worst:9000, run:1, unknown:0, rating:'Good'});
  assert.equal(gap.run,2);
  assert.equal(gap.worst,260);
  assert.equal(rating,'Rough');
  assert.equal(fps.median,50);
  assert.deepEqual(seconds,Array(15).fill(60));
  assert.deepEqual(input.map(r=>r.control),[9000,4200,4900]);
});

test('missing readings keep their own denominator and never get a passing rating', () => {
  for (const frames of [null,[],Array(15),Array(14).fill(60),Array(15).fill(-1),Array(15).fill(2.5)]) {
    const summary = performanceSummary([run(4100,50,1),{...run(4600,60,0),lcp:null,frames}]);
    assert.equal(summary.times.lcp.unknown,1);
    assert.equal(summary.times.lcp.rating,'Unknown');
    assert.equal(summary.times.control.rating,'Good');
    assert.deepEqual(summary.rates,[50,null]);
    assert.equal(summary.rating,'Unknown');
  }
  const zero = performanceSummary([{frames:Array(15).fill(0), worst:15000}]);
  assert.equal(zero.fps.median,0);
  assert.equal(zero.rating,'Rough');
  assert.equal(zero.times.lcp.median,null);
  assert.equal(performanceSummary([]).rating,'Unknown');
});

test('use exact registered builds, keep race starts distinct and never fill an unmeasured build', () => {
  const catalog = ['race','race','ferry','engine'].map((family,i)=>({family,id:String(i),model:'Example'}));
  const cases = [
    {id:'0',arm:'a',runs:[1]}, {id:'0',arm:'b',runs:[2]}, {id:'2',arm:null,runs:[3]},
    {id:'1',arm:null,runs:[4]}, {id:'3',arm:'a',runs:[5]}, {id:'4',arm:null,runs:[6]},
  ];
  const builds = speedBuilds(catalog,cases);
  assert.deepEqual(builds.map(b=>b.id),['0','2','3']);
  assert.deepEqual([...builds[0].starts],[['a',[1]],['b',[2]]]);
  assert.deepEqual(builds[1].starts.get(null),[3]);
  assert.equal(builds[2].starts.size,0);
  assert.throws(()=>speedBuilds(catalog,[...cases,cases[0]]),/Repeated/);
});

test('comparison rows stay in their own family and never borrow a measurement or rank builds', () => {
  const catalog = ['race','ferry','ferry','ferry'].map((family,i)=>({family,id:String(i)}));
  const builds = speedBuilds(catalog,[
    {id:'0',arm:'a',runs:[run(12000,60,0)]},
    {id:'2',arm:null,runs:[run(3900,60,1),run(4100,75,2),run(4900,90,0)]},
    {id:'1',arm:null,runs:[run(11000,300,0)]},
  ]);
  const badges = rows => rows.map(r=>[r.build.id,r.arm,r.times.control.rating,r.rating]);
  assert.deepEqual(badges(speedRows(builds,'race')), [
    ['0','a','Slow','Smooth'],['0','b','Unknown','Unknown'],
  ]);
  const ferries = speedRows(builds,'ferry');
  assert.deepEqual(badges(ferries),[
    ['1',null,'Slow','Rough'],['2',null,'Good','Smooth'],['3',null,'Unknown','Unknown'],
  ]);
  assert.equal(ferries[1].times.control.median,4100);
  assert.deepEqual(speedRows(builds,'engine'),[]);
});
