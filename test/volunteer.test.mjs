// Made-up pictures, predictions and volunteer answers. No live site or real responses.
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { add, agrees, buildPage, decode, privatePath, readResponses, volunteer, volunteerTables } from '../src/volunteer.js';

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

// Synthetic SOF and IHDR headers. Browser checks decode the real test pictures.
const jpg = Buffer.from('ffd8ffe0000641424344ffffc2000b080320019001011100ffd9','hex');
const png = Buffer.from('89504e470d0a1a0a0000000d494844520000019000000320080200000000000000','hex');

test('only the visible words, task, size, time and pictures travel to volunteers', t => {
  const dir = folder(t);
  const mock = { ...study, task:'Try </script><script>injected()</script>' };
  writeFileSync(join(dir,'first.jpg'), jpg);
  writeFileSync(join(dir,'second.png'), png);
  const page = buildPage(mock,dir);
  const data = JSON.parse(page.match(/<script type="application\/json" id="study">(.*?)<\/script>/s)[1]);
  assert.equal(data.words,'Move the tiles.');
  assert.equal(data.task,mock.task);
  assert.equal(data.screens.length,2);
  assert.doesNotMatch(page,/SECRET|first\.jpg|second\.png|<script>injected|localStorage|sessionStorage|fetch\(/);
  assert.match(page,/default-src 'none'/);
  writeFileSync(join(dir,'second.png'),jpg);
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

test('wrong pixel dimensions fail before any volunteer page is written', async t => {
  const dir = folder(t), path = join(dir,'study.json');
  const mismatch = structuredClone(study);
  mismatch.screens[1].width = 200;
  writeFileSync(path,JSON.stringify(mismatch));
  writeFileSync(join(dir,'first.jpg'),jpg);
  writeFileSync(join(dir,'second.png'),png);
  await assert.rejects(volunteer([path]),/page is 400 × 800/);
  assert.ok(!existsSync(join(dir,'try','index.html')));
  writeFileSync(join(dir,'second.png'),png.subarray(0,8));
  assert.throws(()=>buildPage(study,dir),/PNG or JPEG/);
});

test('a study cannot embed a picture outside its folder', t => {
  const dir = folder(t), other = folder(t);
  writeFileSync(join(dir,'first.jpg'),jpg);
  writeFileSync(join(other,'other.png'),png);
  symlinkSync(join(other,'other.png'),join(dir,'second.png'));
  assert.throws(()=>buildPage(study,dir),/inside/);
});

test('wrapped codes preserve the words and still check the format, consent and date', () => {
  const wrapped = value => code(value).match(/.{1,72}/g).join('\r\n  ');
  const parse = value => decode(study,value,'2026-01-25');
  assert.deepEqual(parse(wrapped(madeUp)),madeUp);
  assert.throws(()=>parse(wrapped({...madeUp,consent:false})));
  assert.throws(()=>parse(wrapped(madeUp)+'\n'+wrapped(madeUp)),/one complete volunteer code/);
  assert.throws(()=>parse('Hello!\n'+wrapped(madeUp)+'\nThanks!'),/greeting or signature/);
  assert.throws(()=>parse(wrapped(madeUp).replace('\r\n','\n> ')));
});

test('the shared UTC reader keeps days zero through 89 and never rewrites its input', t => {
  const directory = folder(t), file = join(directory,'responses-example.jsonl');
  const now = Date.parse('2026-06-07T23:59:59Z');
  const rows = [-1,0,89,90].map(age => ({
    ...madeUp,date:new Date(now-age*86400000).toISOString().slice(0,10)
  }));
  const source = rows.map(row=>JSON.stringify(row)).join('\r\n');
  assert.deepEqual(readResponses(study,directory,now),[]);
  writeFileSync(file,source);
  assert.deepEqual(readResponses(study,directory,now),rows.slice(1,3));
  assert.equal(readFileSync(file,'utf8'),source);
  assert.throws(()=>readResponses({...study,id:'../outside'},directory,now));
  writeFileSync(file,JSON.stringify({...madeUp,consent:false}));
  assert.throws(()=>readResponses(study,directory,now));
});

test('a linked output folder cannot publish a private review', t => {
  const dir = folder(t);
  const path = join(dir,'public');
  symlinkSync(resolve('docs'),path,'junction');
  assert.throws(()=>privatePath(join(path,'unpublished','review.html')),/private/);
  assert.equal(privatePath(join(dir,'original.html')),join(dir,'original.html'));
});
