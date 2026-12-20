// Made-up pictures, predictions and volunteer answers. No live site or real responses.
import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { add, agrees, buildPage, decode, volunteerTables } from '../src/volunteer.js';

const screen = {width:400,height:800,elapsed:0};
const study = {
  id:'example', title:'Made-up tiles', task:'Try the puzzle.',
  screens:[
    {...screen,id:'ad',file:'first.jpg',words:'Move the tiles.'},
    {...screen,id:'page',file:'second.png',target:{x:10,y:20,width:200,height:40,label:'SECRET'}},
  ],
};
const answer = { taps:[{x:20,y:24,chance:75}],wait:20,nothing:5,expected:'A move',matches:'Yes',
  obstacle:'Small tiles',confidence:70,unsure:'Speed' };
const predictions = {kind:'predictions',id:study.id,predictions:[
  {model:'One',screen:'ad',answer:null}, {model:'One',screen:'page',answer},
  {model:'Two',screen:'ad',answer:{...answer,taps:[],wait:75,nothing:25}},
  {model:'Two',screen:'page',answer:{...answer,wait:40}}, // invalid sum is unknown
]};
const words = ['A puzzle','Move a tile','<script>Do not execute me</script>'];
const madeUp = {
  kind:'volunteers',id:'example',date:'2026-01-01',consent:true,familiar:'no',match:'partly',quote:false,
  answers:[{action:'wait',ms:712,words}, {action:'tap',x:201,y:55,ms:2544,words}],
};
const code = row => 'FT1.' + Buffer.from(JSON.stringify(row)).toString('base64url');
const folder = t => {
  const dir = mkdtempSync(join(tmpdir(),'first-tap-test-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  return dir;
};

test('only the visible words, task, size, time and pictures travel to volunteers', t => {
  const dir = folder(t);
  const mock = { ...study, task:'Try </script><script>injected()</script>' };
  // Signature stubs. The three-browser check decodes actual pictures.
  writeFileSync(join(dir,'first.jpg'), Buffer.from('ffd8ff','hex'));
  writeFileSync(join(dir,'second.png'), Buffer.from('89504e470d0a1a0a','hex'));
  const page = buildPage(mock,dir);
  const data = JSON.parse(page.match(/<script type="application\/json" id="study">(.*?)<\/script>/s)[1]);
  assert.equal(data.words,'Move the tiles.');
  assert.equal(data.task,mock.task);
  assert.equal(data.screens.length,2);
  assert.doesNotMatch(page,/SECRET|first\.jpg|second\.png|<script>injected|localStorage|sessionStorage|fetch\(/);
  assert.match(page,/default-src 'none'/);
  writeFileSync(join(dir,'second.png'),Buffer.from('ffd8ff','hex'));
  assert.throws(() => buildPage(study,dir), /only once/);
});

test('accept only complete, consenting, unexpired answers from this study', () => {
  const parse = row => decode(study,code(row),'2026-03-31');
  assert.deepEqual(parse(madeUp),madeUp);
  for (const field of [
    {consent:false}, {kind:'players'}, {id:'other'}, {quote:'yes'}, {date:'2026-04-01'}, {date:'2025-12-31'},
    {match:'maybe'}, {familiar:null}, {address:'extra'}, {answers:[]},
  ]) assert.throws(() => parse({...madeUp,...field}));
  for (const wrong of [{ms:5001},{x:400},{y:-1},{words:['x'.repeat(181),'','']},{action:'wait'},{address:'extra'}]) {
    assert.throws(() => parse({...madeUp,answers:[madeUp.answers[0],{...madeUp.answers[1],...wrong}]}));
  }
  assert.throws(() => decode(study,'FT1.!!!'));
});

test('one named control, a fixed positional margin, wait and doing nothing give different outcomes', () => {
  const tap = {action:'tap', x:15, y:30};
  assert.equal(agrees(study.screens[1],tap,{...tap,x:209}),true);
  assert.equal(agrees(study.screens[1],tap,{...tap,x:8}),false);
  assert.equal(agrees(screen,tap,{...tap,x:35}),true);
  assert.equal(agrees(screen,tap,{...tap,x:36}),false);
  assert.equal(agrees(screen,null,tap),null);
  assert.equal(agrees(screen,{action:'wait'},{action:'nothing'}),false);
  const {rows} = volunteerTables(study,predictions,[madeUp,{...madeUp,familiar:'yes'}])[2];
  assert.deepEqual(rows.map(r=>[r[0],r[1],r[2],r[5]]),[
    ['One','ad','0 of 0',1],['One','page','1 of 1',0],['Two','ad','1 of 1',0],['Two','page','0 of 0',1],
  ]);
  assert.throws(() => volunteerTables(study,{...predictions,id:'different'},[madeUp]));
  assert.throws(() => volunteerTables(study,predictions,[{...madeUp,kind:'automated'}]));
});

test('a code imports once. Refresh removes expired responses and the report only displays text.', async t => {
  const dir = folder(t);
  const plan = join(dir,'study.json');
  const stored = join(dir,'responses-example.jsonl');
  const current = {...madeUp,date:new Date().toISOString().slice(0,10)};
  writeFileSync(plan,JSON.stringify(study));
  writeFileSync(join(dir,'predictions.json'),JSON.stringify(predictions));
  writeFileSync(stored,JSON.stringify({...madeUp,date:'2020-01-01'}));
  const args = [plan,'--code',code(current)];
  await add(args);
  assert.deepEqual(JSON.parse(readFileSync(stored)),current);
  const output = join(dir,'volunteers.html');
  const html = readFileSync(output,'utf8');
  assert.match(html,/Tap \(201, 55\)/);
  assert.match(html,/&lt;script&gt;/);
  assert.doesNotMatch(html,/<script>|FT1\./);
  await assert.rejects(add(args), /Already/);
  writeFileSync(stored,JSON.stringify({...current,date:'2020-01-01'}));
  await add([plan,'--refresh']);
  assert.equal(readFileSync(stored,'utf8'),'');
  assert.doesNotMatch(readFileSync(output,'utf8'),/Do not execute/);
});
