// Made-up visits and volunteer answers. No sibling repository or service.
import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { counts, addEvidence } from '../adapters/52in1/live.mjs';
import { report } from '../src/report.js';

test('old arrival flags supply no time while current arrivals give real waits', () => {
  const at = ms => ({fresh:'new',day:'2025-02-15',kind:'arrived',count:1,ms});
  const c = counts([at(0),at(1200),at(1600),at(2200)]);
  assert.equal(c.total,4);
  assert.deepEqual(c.waits.arrived,{n:3,median:1.6,p75:2.2});
});

test('the private report separates evidence, omits free text and discards old responses', t => {
  const dir=mkdtempSync(join(tmpdir(),'evidence-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const store=(name,obj)=>writeFileSync(join(dir,name),JSON.stringify(obj));
  const screens=['one','two'].map(id=>({id,width:110,height:150,elapsed:0,file:id+'.png'}));
  store('study.json',{id:'fixture',task:'Try the puzzle.',screens});
  const answer={taps:[],wait:80,nothing:20,confidence:35,expected:'Stars',matches:'yes',obstacle:'time',unsure:'tap'};
  store('predictions.json',{kind:'predictions',id:'fixture',predictions:screens.map(s=>({screen:s.id,model:'test',answer}))});
  const input = {kind:'volunteers',id:'fixture',date:'2025-02-15',consent:true,quote:false,match:'yes',familiar:'no',
    answers:screens.map(()=>({action:'wait',ms:200,words:['One private phrase','','']}))};
  store('responses-fixture.jsonl',input);
  const run=date=>addEvidence({tables:[]},dir,Date.parse(date));
  const view=run('2025-02-16');
  assert.deepEqual(view.tables.map(t=>t.kind),['predictions','volunteers','volunteers']);
  assert.equal(view.tables.at(-1).rows[0][2],'1 of 1');
  assert.doesNotMatch(report(view),/One private phrase/);
  assert.equal(run('2025-02-14').tables.at(-1).rows[0][2],'0 of 0');
  assert.equal(run('2025-05-15T23:59:59Z').tables.at(-1).rows[0][2],'1 of 1');
  assert.equal(run('2025-05-16T00:00:00Z').tables.at(-1).rows[0][2],'0 of 0');
  assert.equal(run('2025-07-01').tables.at(-1).rows[0][2],'0 of 0');
});

test('automated times for each start stay in separate tables', t => {
  const dir = mkdtempSync(join(tmpdir(),'starts-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const table = (name,kind) => {
    mkdirSync(join(dir,name),{recursive:true});
    writeFileSync(join(dir,name,'table.json'),JSON.stringify({kind,title:name,headers:['Stage'],rows:[]}));
  };
  table('lab','automated');
  table('rain-lab','automated');
  const view = addEvidence({tables:[]},dir,Date.now());
  assert.deepEqual(view.tables.map(t=>t.title),['lab','rain-lab']);
  table('rain-lab','players');
  assert.throws(()=>addEvidence({tables:[]},dir,Date.now()),/separate/);
});
