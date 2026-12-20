// All volunteer codes below are made up. No visits, volunteers or model calls.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { score } from '../dashboard/score.js';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildStudyPages, scoreVolunteer } from '../dashboard/study.js';
import { checkAnswer } from '../src/predict.js';
import { decode } from '../src/volunteer.js';

const json = html => JSON.parse(html.split('type="application/json" id="study">')[1].split('</script>')[0]);
const study = json(readFileSync(new URL('../docs/try/index.html',import.meta.url),'utf8'));
const examples = JSON.parse(readFileSync(new URL('../dashboard/data/predictions.json',import.meta.url),'utf8'));
const encode = row => 'FT1.' + Buffer.from(JSON.stringify(row)).toString('base64url');
const date = (days=0) => new Date(Date.now() + days * 86400000).toISOString().slice(0,10);
const tap = (x,y) => ({action:'tap',x,y,ms:1600,words:['a made-up choice','<script>private answer</script>','']});
const fake = () => ({
  kind:'volunteers', consent:true, id:study.id, date:date(), familiar:'no', match:'partly', quote:false,
  answers:[tap(540,480),tap(190,612),{action:'wait',ms:930,words:['','','']},tap(200,485),tap(356,74),tap(101,755)],
});

test('public saved answers fit the published pictures, without the rest of a prediction log', () => {
  assert.equal(Object.keys(examples).length,2);
  for (const answers of Object.values(examples)) {
    assert.equal(answers.length,study.screens.length);
    answers.forEach((answer,index)=>assert.ok(checkAnswer(answer,study.screens[index])));
  }
  assert.doesNotMatch(JSON.stringify(examples), /"question"|https?:|private\/|\.png|\.jpg|\d{10}/i);
});

test('all three standalone reviews build from published assets without service calls', () => {
  const pages = buildStudyPages();
  const promise = pages['/review/promise'], predictions = pages['/review/predictions'], volunteers = pages['/review/volunteers'];
  assert.equal(Object.keys(pages).length,3);
  for (const page of Object.values(pages)) {
    assert.match(page, /default-src 'none'/);
    assert.doesNotMatch(page,/\b(?:fetch|sendBeacon|localStorage|sessionStorage)\b|https?:\/\/|private\/|utm_content|\.jsonl/);
  }
  const audit = JSON.parse(promise.split('id="data">')[1].split('</script>')[0]);
  assert.deepEqual(Object.values(audit.photos),study.screens.map(s=>s.src));
  assert.equal(audit.audit.routes.length,1);
  assert.equal(audit.audit.routes[0].handovers.length,5);
  assert.equal(audit.audit.routes[0].disposition,'test');
  assert.match(audit.audit.routes[0].next,/wet cockpit/);
  for (const screen of study.screens) assert.ok(predictions.includes(screen.src));
  assert.match(predictions,/Predictions only/);
  for (const model of Object.keys(examples)) assert.ok(predictions.includes(model));
  assert.match(volunteers,/Made-up example/);
  assert.match(volunteers,/No volunteer or player records/);
  assert.match(volunteers,/Score this code/);
  assert.doesNotMatch(volunteers,/FT1\.[A-Za-z0-9_-]{40}/);
});

test('the code scorer uses marked controls, independent screen choices and no free text', () => {
  const data = fake();
  const result = scoreVolunteer(encode(data));
  assert.equal(result.practice,false);
  assert.equal(result.familiar,'no');
  assert.deepEqual(result.scores.map(s=>[s.correct,s.known,s.unknown]),[[6,6,0],[6,6,0]]);
  assert.doesNotMatch(result.html,/private answer|script|made-up choice|FT1\./);
  data.answers[1] = tap(6,638);
  data.answers[2] = {action:'nothing',ms:5000,words:['','','']};
  assert.deepEqual(scoreVolunteer(encode(data)).scores.map(s=>s.correct),[4,4]);
  for (const familiar of ['yes','unsure']) {
    const excluded = scoreVolunteer(encode({...data,familiar}));
    assert.deepEqual(excluded.scores,[]);
    assert.match(excluded.html,/Left out/);
  }
});

test('practice has its own code and cannot enter the volunteer importer even under a different prefix', () => {
  const demo = {...fake(),kind:'practice',id:'practice-'+study.id,familiar:'yes'};
  demo.answers.forEach(a => { a.words = ['','','']; });
  const rehearse = row => encode(row).replace('FT1.','PRACTICE1.');
  const code = rehearse(demo);
  const result = scoreVolunteer(code);
  assert.equal(result.practice,true);
  assert.deepEqual(result.scores.map(s=>s.correct),[6,6]);
  assert.throws(()=>decode(study,code));
  assert.throws(()=>decode(study,encode(demo)));
  assert.throws(()=>scoreVolunteer(encode(demo)));
  for (const change of [{kind:'volunteers'},{id:study.id},{quote:true},{consent:false},{date:date(-90)},
      {date:date(1)},{answers:fake().answers},{answers:[]}]) {
    assert.throws(()=>scoreVolunteer(rehearse({...demo,...change})));
  }
});

test('no score without a complete current code, the right version and consent', () => {
  for (const change of [{consent:false},{kind:'players'},{id:'other'},{date:date(-90)},{date:date(1)},
    {answers:[]},{extra:true},{answers:[tap(-1,15),...fake().answers.slice(1)]}]) {
    assert.throws(()=>scoreVolunteer(encode({...fake(),...change})),/volunteer code/);
  }
  assert.throws(()=>scoreVolunteer('FT1.???'),/volunteer code/);
  assert.throws(()=>scoreVolunteer('FT1.'+'a'.repeat(150001)),/volunteer code/);
});

test('the browser scorer accepts wrapped codes without blending practice and volunteer rows',()=>{
  const wrapped = code=>code.match(/.{1,76}/g).join('\n ');
  const human=fake(), demo={...fake(),kind:'practice',id:'practice-'+study.id,quote:false};
  demo.answers.forEach(a=>a.words=['','','']);
  const practice=wrapped(encode(demo).replace('FT1.','PRACTICE1.'));
  assert.deepEqual(scoreVolunteer(wrapped(encode(human))),scoreVolunteer(encode(human)));
  assert.equal(scoreVolunteer(practice).practice,true);
  assert.throws(()=>decode(study,practice));
  assert.throws(()=>scoreVolunteer(wrapped(encode(human))+'?'));
});

test('score scripts from a CRLF checkout match the browser’s normalized hash',t=>{
  const windows = score.toString().replace(/\r?\n/g,'\r\n');
  Object.defineProperty(score,'toString',{value:()=>windows,configurable:true});
  t.after(()=>{delete score.toString;});
  const html = buildStudyPages()['/review/volunteers'];
  const source = html.split('<script>')[1].split('</script>')[0].replaceAll('\r\n','\n');
  const expected = createHash('sha256').update(source).digest('base64');
  assert.ok(html.includes("script-src 'sha256-"+expected+"'"));
});
