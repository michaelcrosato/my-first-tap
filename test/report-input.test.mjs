// All visits and counts here are made up. A browser parses the same files.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseReportFile} from '../src/report-input.js';
import {report} from '../src/report.js';
import {changes} from '../src/deltas.js';
import {countVisits} from '../src/counts.js';

const parse = data => parseReportFile(JSON.stringify(data),'counts.json');
const lines = rows => parseReportFile(rows.map(r=>JSON.stringify(r)).join('\r\n'),'visits.ndjson');
const madeUp = {kind:'players',new:true,arrived:0,usable:null,action:null,play:true,found:null,
  pageLoaded:0,loaded:0,control:0,input:2,active:2,seconds:0,uncapped:0};
const totals = {kind:'players',total:10,stages:{arrived:{reached:10},active:{reached:4,unknown:1},s15:{reached:2,unknown:1}},
  afterStart:{s15:{reached:2}}, waits:{active:[1.1,2.5,5.3,7.2]}};

test('made-up JSONL, JSON arrays, anonymous flags and deltas preserve zeroes and unknowns',()=>{
  const raw=readFileSync(new URL('../examples/made-up/visits.jsonl',import.meta.url),'utf8');
  const demo=parseReportFile(raw,'sample.jsonl');
  assert.equal(demo.counts.total,10);
  assert.equal(demo.counts.stages.s15.reached,2);
  assert.equal(demo.counts.stages.s15.unknown,1);
  assert.match(report(demo),/Imported visits/);
  const rows=[madeUp,{kind:'players',arrived:true,measured:false},
    {kind:'players',new:null,arrived:true},{kind:'players',new:false,arrived:1},
    {kind:'players',new:true,arrived:false},{kind:'players',new:null,arrived:null}];
  assert.deepEqual(lines(rows),parse(rows));
  assert.deepEqual(lines(rows).counts,countVisits(rows));
  assert.equal(lines(rows).counts.stages.action.unknown,1);
  const later={...madeUp,seconds:16,uncapped:22};
  const delta=lines([changes(madeUp,later),changes(null,madeUp)]);
  assert.deepEqual(delta.counts,countVisits([later]));
});

test('raw totals and offline reports keep evidence categories separate',()=>{
  for (const shortBefore of [5,15,60]) assert.equal(parse({...totals,shortBefore}).counts.shortBefore,shortBefore);
  for (const shortBefore of [0,8,'15',true]) assert.throws(()=>parse({...totals,shortBefore}),/shortBefore/);
  assert.deepEqual(parse(totals),{counts:totals});
  assert.deepEqual(parse({kind:'players',total:0}),{counts:{kind:'players',total:0}});
  const tables=['players','predictions','automated','volunteers'].map(kind=>({
    kind,title:'Example',note:'A made-up row',headers:['Step','Count'],rows:[['A',0],['Unknown',null]],
  }));
  const view={title:'A made-up example',counts:{...totals,seen:null,measured:15,returning:4,newUnknown:1,
    waits:{active:{n:2,median:0,p75:3},arrived:{n:0,median:null,p75:null}}},tables};
  assert.deepEqual(parse(view),view);
  assert.doesNotThrow(()=>report(parse(view)));
  assert.deepEqual(parse({tables}),{tables});
  assert.deepEqual(parseReportFile('\uFEFF'+JSON.stringify(view),'report.JSON'),view);
});

test('reject blank or malformed files and partially invalid visits before replacing a report',()=>{
  for (const text of ['','  ','{','null','[]','{}','[null]','{"counts":false}','{"tables":[]}','"unknown"']) {
    assert.throws(()=>parseReportFile(text,'example.json'),text);
  }
  for (const row of [
    {kind:'players'}, {kind:'players',delta:{}}, {kind:'players',delta:{stages:{}}},
    {...madeUp,new:'true'}, {...madeUp,new:false,action:'bad'}, {...madeUp,arrived:-1},
    {...madeUp,active:false,seconds:17}, {...madeUp,seconds:'0'}, {...madeUp,found:1},
    {...madeUp,input:false},{...madeUp,active:-1},{...madeUp,play:false,found:true},
    {...madeUp,kind:'volunteers'},
  ]) {
    assert.throws(()=>lines([row]));
    assert.throws(()=>lines([madeUp,row]));
  }
});

test('reject impossible counts but keep enough room for genuinely missing stages',()=>{
  const count = reached => ({reached});
  for (const invalid of [
    {stages:{active:count(0),s15:count(1)}}, {stages:{active:count(10),s5:count(3),s60:count(4)}},
    {stages:{control:count(0),active:count(1)}}, {stages:{input:count(1),active:count(3)}},
    {stages:{active:{reached:8,unknown:3}}}, {stages:{active:count(2),s15:count(1)},afterStart:{s15:count(2)}},
    {stages:{active:count(10)},waits:{active:[1,2,'bad',4,5]}}, {stages:[]}, {measured:9}, {seen:9},
    {actions:{none:4,play:9}}, {actions:{none:-1}}, {total:2.5}, {kind:'predictions'},
  ]) assert.throws(()=>parse({kind:'players',total:10,...invalid}));
  assert.doesNotThrow(()=>parse({kind:'players',total:10,stages:{active:{reached:1,unknown:4},s15:count(3)}}));
  assert.throws(()=>parse({tables:[{kind:'nope',headers:['A'],rows:[]}]}));
  assert.throws(()=>parse({tables:[{kind:'players',headers:['A'],rows:[['A',1]]}]}));
});
