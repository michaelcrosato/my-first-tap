// Check the shape and matching of published automated evidence. This test
// never needs the private game checkout or any visitor records.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const file=name=>JSON.parse(readFileSync(new URL('../dashboard/data/'+name+'.json',import.meta.url)));
const builds=[...file('ferries'),...file('engine')];
const [race]=file('racing');
const expected=new Set([...builds.map(b=>b.id),race.id+'-a',race.id+'-b']);
const exact=(object,keys)=>assert.deepEqual(Object.keys(object).sort(),keys.split(' ').sort());

test('automated evidence is complete for each of the 14 paths with no shared or private fields',()=>{
  const data=file('speed');
  exact(data,'kind profile date cases');
  assert.equal(data.kind,'automated');
  assert.match(data.date,/^\d{4}-\d{2}-\d{2}$/);
  exact(data.profile,'device width height cpu mbps latency browser');
  assert.match(data.profile.browser,/^Chromium [0-9.]+$/);
  assert.equal(data.profile.device,'Pixel 7');
  const paths=new Set();
  for(const item of data.cases){
    exact(item,'id arm runs');
    if (item.id===race.id) assert.ok(['a','b'].includes(item.arm));
    else assert.equal(item.arm,null);
    paths.add(item.arm ? item.id+'-'+item.arm : item.id);
    assert.equal(item.runs.length,3);
    for(const run of item.runs) {
      exact(run,'lcp usable loaded control renderer frames worst stalls worstAt p95');
      assert.ok(run.lcp===null||Number.isFinite(run.lcp)&&run.lcp>=0);
      for(const field of ['usable','loaded','control','worst','worstAt','p95']) {
        assert.ok(Number.isFinite(run[field]) && run[field]>=0,field);
      }
      assert.ok(run.control>=run.loaded);
      assert.ok(['WebGPU','WebGL2','WebGL','Canvas 2D'].includes(run.renderer));
      assert.equal(run.frames.length,15);
      assert.ok(run.frames.every(n=>Number.isSafeInteger(n)&&n>=0));
      assert.ok(run.frames.some(n=>n>0));
      assert.ok(Number.isSafeInteger(run.stalls)&&run.stalls>=0);
      assert.equal(run.stalls>0,run.worst>100.5);
      assert.ok(run.p95<=run.worst && run.worstAt+run.worst<=15000);
    }
  }
  assert.equal(data.cases.length,expected.size);
  assert.deepEqual(paths,expected);
});

test('estimated file sizes use the same builds, and the separate race lab stops before the countdown',()=>{
  const data=file('preparation');
  exact(data,'kind sizes race');
  assert.equal(data.kind,'automated');
  assert.deepEqual(data.sizes.map(row=>row.id).sort(),[...builds,race].map(b=>b.id).sort());
  for(const size of data.sizes){
    exact(size,'id bytes gzip');
    assert.ok(Number.isSafeInteger(size.bytes)&&size.bytes>0);
    assert.ok(Number.isSafeInteger(size.gzip)&&size.gzip>0);
  }
  exact(data.race,'id starts');
  assert.equal(data.race.id,race.id);
  exact(data.race.starts,'a b');
  for(const row of Object.values(data.race.starts)){
    exact(row,'runs ready document lighting');
    assert.equal(row.runs,3);
    assert.ok(row.ready>=row.document && row.document>0 && row.lighting>0 && row.lighting<=row.ready);
  }
});
