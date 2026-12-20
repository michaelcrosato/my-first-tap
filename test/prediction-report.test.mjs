// Made-up pictures, models and guesses. No visits or model calls.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { predictionReport, predictionTable } from '../src/prediction-report.js';
import { report } from '../src/report.js';

const size = {width:200,height:100,elapsed:0};
const study = {id:'example',title:'<script>Test</script>',task:'Try the puzzle.',screens:[
  {...size,id:'ad',file:'poster.png',words:'Switch & solve'},
  {...size,id:'game',file:'scene.png',elapsed:2,target:{label:'Secret answer'}},
]};
const answer = {taps:[{x:50,y:60,chance:25},{x:5,y:5,chance:30}],wait:35,nothing:10,confidence:80,
  expected:'A puzzle',matches:'Yes',obstacle:'<img src=x>',unsure:'Which tile?'};
const guesses = {kind:'predictions',id:study.id,predictions:[
  {model:'A',screen:'ad',answer},
  {model:'A',screen:'game',answer:{...answer,taps:[],wait:20,nothing:80}},
  {model:'B',screen:'ad',answer:{...answer,taps:[{x:50,y:60,chance:55}]}},
]};

test('tap totals and the most likely single action stay distinct for each picture and model', () => {
  const table = predictionTable(study,guesses);
  assert.equal(table.kind,'predictions');
  assert.match(table.note,/3 of 4 answers available · 1 unknown/);
  assert.deepEqual(table.rows.map(row => row.slice(0,6)),[
    ['ad','A',55,35,10,'Wait · 35 of 100'],
    ['ad','B',55,35,10,'Tap (50, 60) · 55 of 100'],
    ['game','A',0,20,80,'Do nothing · 80 of 100'],
    ['game','B','Unknown','Unknown','Unknown','Unknown'],
  ]);
  const html = report({tables:[table]});
  assert.match(html,/Predictions/);
  assert.match(html,/&lt;img src=x&gt;/);
  assert.doesNotMatch(html,/<img|<h2>Players/);
});

test('unusable and absent answers are unknown, including a model with no answers yet', () => {
  const broken = {...guesses,isolation:[{model:'C',check:'manual, unverified'}],predictions:[
    {model:'A',screen:'ad',answer:null},{model:'A',screen:'game',answer:{...answer,wait:0}},
  ]};
  const table = predictionTable(study,broken);
  assert.match(table.note,/0 of 4 answers available · 4 unknown/);
  for (const row of table.rows) assert.deepEqual(row.slice(2), Array(6).fill('Unknown'));
  for (const change of [{kind:'players'},{id:'different'},{predictions:[{screen:'deleted',model:'test',answer}]},
    {predictions:guesses.predictions.concat(guesses.predictions[0])}]) {
    assert.throws(() => predictionTable(study,{...guesses,...change}));
  }
});

test('private offline gallery embeds each picture once, scales points and escapes supplied words', async t => {
  const dir = mkdtempSync(join(tmpdir(),'prediction-report-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,'study.json'), data = join(dir,'predictions.json');
  writeFileSync(file,JSON.stringify(study));
  writeFileSync(data,JSON.stringify(guesses));
  const header = Buffer.from('89504e470d0a1a0a0000000d49484452000000c800000064080200000000000000','hex');
  for (const screen of study.screens) writeFileSync(join(dir,screen.file),header);
  await predictionReport([file]);
  const html = readFileSync(join(dir,'predictions.html'),'utf8');
  assert.equal(html.match(/data:image\/png;base64,/g).length,2);
  assert.match(html,/left:25%;top:60%/);
  assert.match(html,/Shown as it first appears/);
  assert.doesNotMatch(html,/On screen for 0 s/);
  assert.match(html,/Already visible for 2 s/);
  assert.match(html,/The model saw only the ad/);
  assert.match(html,/for="pin-0-0-0"/);
  assert.match(html,/id="pin-0-0-0" type="checkbox" checked/);
  assert.match(html,/\(50, 60\)<b>25 of 100/);
  assert.match(html,/No valid answer/);
  assert.match(html,/&lt;script&gt;Test&lt;\/script&gt;/);
  assert.match(html,/Switch &amp; solve/);
  assert.match(html,/&lt;img src=x&gt;/);
  assert.doesNotMatch(html,/<script|<img src=x|Secret answer|scene\.png/);
  const other = join(dir,'copy','custom.html'), input = join(dir,'other.json');
  writeFileSync(input,JSON.stringify({...guesses,predictions:guesses.predictions.slice(0,1)}));
  await predictionReport([file,'--answers',input,'--out',other]);
  assert.match(readFileSync(other,'utf8'),/1 of 2 answers/);
  await assert.rejects(predictionReport([file,'--out','docs/example.html']),/private/);
  await assert.rejects(predictionReport([file,'--out',data]),/HTML/);
  header.writeUInt32BE(201,16);
  writeFileSync(join(dir,'scene.png'),header);
  await assert.rejects(predictionReport([file]),/dimensions/);
});
