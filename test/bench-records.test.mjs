// Made-up timings. The output shape cannot include a player or a raw trace.
import assert from 'node:assert/strict';
import test from 'node:test';
import { frameStats } from '../tools/bench/frames.mjs';
import { checkedRun, publicProfile } from '../tools/bench/records.mjs';

const site={cpu:1.35,latency:70,mbps:15};
const profile={device:'Pixel 7',width:412,height:839,...site,browser:'Chromium 100.0.0.0'};
const build={id:'sample',arm:'b'};
const sample={draws:[16.6,33,40,4000,7100,12000,14998.4],renderer:'WebGL2',elapsed:15001,hidden:false};
const run={...sample,date:'2026-12-20T12:00:00Z',capture:false,profile,key:'sample-b',digest:'made-up',
  proof:['Pressed play','Moved the stick'],
  metrics:{lcp:null,usable:200,loaded:1000,control:2200,...frameStats(sample)}};
const safe=r=>checkedRun(r,build,'made-up',profile);

test('the public shape retains only this build’s timing and frame summary',()=>{
  const saved=safe({...run,extra:'ignore',metrics:{...run.metrics,extra:'ignore'}});
  assert.deepEqual(saved,{...run.metrics,worstAt:7100});
  assert.equal(saved.lcp,null);
  assert.equal(saved.frames.length,15);
  assert.deepEqual(publicProfile({...profile,extra:'ignore'},site),profile);
  assert.throws(()=>publicProfile({...profile,cpu:2},site));
  assert.throws(()=>publicProfile({...profile,browser:'Example browser'},site));
});

test('a capture, wrong build, wrong profile, incomplete or changed sample fails the review',()=>{
  for(const change of [{capture:true},{date:null},{key:'sample-a'},{digest:'outdated'},{hidden:true},{elapsed:14999},
    {draws:[1,2,3]},{proof:[]},{profile:{...profile,width:500}}]) assert.throws(()=>safe({...run,...change}));
  for(const change of [{lcp:-5},{control:999},{renderer:'other'},{frames:[]},{worst:0},{stalls:1},{p95:0}]) {
    assert.throws(()=>safe({...run,metrics:{...run.metrics,...change}}));
  }
});
