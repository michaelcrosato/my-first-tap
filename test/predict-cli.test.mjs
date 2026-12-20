// Entirely made-up image headers and answers. The PATH contains only the
// scripted local test adapter, never a real model or connected service.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { imageSize, selection } from '../src/predict.js';

const jpg = Buffer.from('ffd8ffe0000641424344ffffc2000b08012c019001011100ffd9','hex');
const png = Buffer.from('89504e470d0a1a0a0000000d49484452000001900000012c080200000000000000','hex');
const answer = {taps:[{x:10,y:20,chance:75}],wait:15,nothing:10,confidence:90,
  expected:'A ball',matches:'Yes',obstacle:'Wait',unsure:'First move'};

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(),'demo-'));
  t.after(() => rmSync(dir,{force:true,recursive:true}));
  const file = join(dir,'study.json');
  const screen = {elapsed:1,width:400,height:300};
  const study = {id:'made-up',task:'What would you do?',screens:[
    {...screen,id:'ad',file:'ad-private.jpg'}, {...screen,id:'page',file:'page-private.png',target:{label:'Secret'}},
  ]};
  const save = () => writeFileSync(file,JSON.stringify(study));
  save();
  writeFileSync(join(dir,'ad-private.jpg'),jpg);
  writeFileSync(join(dir,'page-private.png'),png);
  const run = (args,input='') => execFileSync(process.execPath,['bin/first-tap.mjs','predict',file,...args],
    {stdio:['pipe','pipe','pipe'],encoding:'utf8',env:{PATH:dir,TMPDIR:dir},input});
  const result = () => JSON.parse(readFileSync(join(dir,'predictions.json')));
  return {dir,study,save,run,result};
}

test('image dimensions come from IHDR and SOF, including JPEG metadata and fill bytes', () => {
  for (const picture of [jpg,png]) assert.deepEqual(imageSize(picture),{width:400,height:300});
  for (const wrong of [jpg.subarray(0,15),png.subarray(0,16),Buffer.from('ffd8ffe10001','hex'),Buffer.from('ad')]) {
    assert.throws(() => imageSize(wrong), /PNG or JPEG/);
  }
});

test('default and --all detect installed adapters, including Codex on its own', () => {
  const only = tool => tool === 'codex';
  assert.deepEqual(selection({},only),[{tool:'codex',model:'gpt-6.3-astra'}]);
  assert.equal(selection({all:true},only).length,1);
  assert.equal(selection({all:true},()=>true).length,2);
  assert.equal(selection({},()=>true)[0].tool,'claude');
  assert.equal(selection({model:['claude','claude:claude-opus-5-5']},()=>true).length,1);
  assert.throws(() => selection({},()=>false),/--paste/);
  assert.throws(() => selection({model:['claude']},only),/installed/);
  assert.throws(() => selection({paste:true,all:true},only),/Choose/);
});

test('paste checks all dimensions first, removes original names and retries malformed JSON once', t => {
  const {study,dir,save,run,result} = fixture(t);
  study.screens[1].height = 301;
  save();
  assert.throws(() => run(['--paste']),/400 × 300/);
  study.screens[1].height = 300;
  save();
  const output = run(['--paste'],['broken',JSON.stringify(answer),'{}','{}',''].join('\n'));
  assert.match(output,/picture-1.jpg, picture-2.png/);
  assert.doesNotMatch(output,/ad-private|page-private|Secret/);
  assert.equal(result().isolation[0].check,'manual, unverified');
  assert.deepEqual(result().predictions.map(r => r.answer),[answer,null]);
  assert.ok(!readdirSync(dir).some(name => name.startsWith('tap-')));
});

test('a denied outside read gates each model before any pictures, and each request starts empty', {
  skip:process.platform === 'win32',
}, t => {
  const {dir,run,result} = fixture(t);
  const tool = join(dir,'codex');
  writeFileSync(tool, '#!' + process.execPath + '\n' + `
    const fs = require('node:fs');
    const args = process.argv.slice(2);
    const off = args.flatMap((s,i) => s === '--disable' ? [args[i+1]] : []);
    if (!['shell_tool','plugins','apps','view_image','multi_agent_v2','memories','hooks','in_app_browser'].every(k=>off.includes(k))) throw Error('Unexpected tools');
    const check = fs.existsSync('../answer.txt');
    const files = fs.readdirSync('.').sort();
    if (check && files.length !== 1) throw Error('Pictures sent before check');
    if (!check && files.some(f=>!/^picture-[12]\\.(jpg|png)$|^schema\\.json$/.test(f))) throw Error('Unexpected attachment');
    if (/private|Secret/.test(args.at(-1))) throw Error('Study details in question');
    const answer = check ? {value:'BLOCKED'} : ${JSON.stringify(answer)};
    fs.writeFileSync('reply.json',JSON.stringify(answer));
  `, {mode:0o700});
  run(['--all']);
  assert.deepEqual(result().isolation,[{model:'gpt-6.3-astra',check:'outside read blocked'}]);
  assert.deepEqual(result().predictions.map(r=>r.answer),[answer,answer]);
  writeFileSync(tool, '#!' + process.execPath + '\n' + `
    const fs = require('node:fs');
    fs.writeFileSync('reply.json',JSON.stringify({value:fs.readFileSync('../answer.txt','utf8')}));
  `);
  assert.throws(() => run(['--all']),/outside file isolation/i);
  assert.ok(!readdirSync(dir).some(name => name.startsWith('tap-')));
});

test('multiline, fenced and escaped JSON answers occupy one picture each',t=>{
  const {run,result} = fixture(t);
  const first = {...answer,expected:'A line with a "quote", a slash \\ and } ] { inside it.'};
  const second = {...answer,wait:25,nothing:0};
  const replies=['```json',JSON.stringify(first,null,2),'```','',JSON.stringify(second,null,4)].join('\r\n');
  const output=run(['--paste'],replies);
  assert.deepEqual(result().predictions.map(p=>p.answer),[first,second]);
  assert.doesNotMatch(output,/unknown after|answer again/);
});

test('one malformed multiline reply gets one retry, EOF stops with completed answers only',t=>{
  const {run,result,dir} = fixture(t);
  const output=run(['--paste'],['{','"bad": ten','}',JSON.stringify(answer,null,2)].join('\n'));
  assert.deepEqual(result().predictions.map(p=>p.answer),[answer]);
  assert.equal(output.match(/answer again/g)?.length,1);
  assert.match(output,/Input ended/);
  assert.doesNotMatch(output,/unknown after/);
  assert.ok(!readdirSync(dir).some(name=>name.startsWith('tap-')));
  run(['--paste'],'');
  assert.deepEqual(result().predictions.map(p=>p.answer),[answer]);
});

test('a prediction rejects outside pictures and public output before asking', t=>{
  const {run,dir,study,save}=fixture(t);
  const other=fixture(t);
  assert.throws(()=>run(['--paste','--out','docs/exposed.json']),/private/);
  symlinkSync(join(other.dir,'page-private.png'),join(dir,'wrong.png'));
  study.screens[1].file='wrong.png';
  save();
  assert.throws(()=>run(['--paste']),/inside/);
  assert.ok(!readdirSync(dir).some(name=>name.startsWith('tap-')));
});
