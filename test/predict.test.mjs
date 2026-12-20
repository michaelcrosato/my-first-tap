// Made-up screens and guesses only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, checkStudy, question, isolation, retry, taskWarning } from '../src/predict.js';
const ad = {id:'ad',file:'rain.jpg',width:800,height:400,elapsed:1,words:'Think fast!'};
const screen = {id:'scene',file:'secret/answer.png',width:360,height:720,elapsed:3,target:{label:'Jump',x:17,y:61}};
const study = {id:'demo',task:'Where next?',screens:[ad,screen]};
const good = {taps:[{x:0,y:2,chance:50}],wait:30,nothing:20,confidence:23,expected:'Game',matches:'Yes',obstacle:'No time',unsure:'Where'};

test('the picture and the task are shared without labels, names or answers', () => {
  const q = question(study,1);
  assert.match(q,/Think fast!/);
  assert.match(q,/3 seconds/);
  assert.doesNotMatch(q,/Jump|secret|scene|17|61/);
  assert.equal(taskWarning(study),false);
  assert.equal(taskWarning({...study,task:'Can you JUMP now?'}),true);
  assert.doesNotThrow(() => checkStudy(study));
  for (const changes of [{width:3000},{width:2200,height:2300},{elapsed:-3},{id:'ad'}]) {
    assert.throws(() => checkStudy({...study,screens:[ad,{...screen,...changes}]}));
  }
});

test('out-of-bounds taps, impossible percentages and duplicate taps fail', () => {
  assert.ok(checkAnswer(good,screen));
  for (const changes of [{confidence:120},{wait:29},{nothing:-1},{obstacle:null},
    {taps:[{x:360,y:1,chance:50}]},{taps:[{x:0,y:0,chance:25},{x:0,y:0,chance:25}]}]) {
    assert.equal(checkAnswer({...good,...changes},screen),false);
  }
});

test('exactly one retry for unreadable or inconsistent answers, then unknown', async () => {
  let tries = 0;
  const bad = async () => { if (++tries === 1) throw SyntaxError(); return {...good,wait:31}; };
  assert.equal(await retry(bad,screen),null);
  assert.equal(tries,2);
  assert.deepEqual(await retry(async n=>n ? good : null,screen),good);
});

test('a tool that reads the planted answer cannot get a picture', async () => {
  await assert.rejects(isolation('demo','blind',async (tool,model,prompt,photos) => {
    assert.deepEqual(photos,[]);
    return {value:'planted'};
  }),/outside file isolation/i);
  await isolation('demo','blind',async () => ({value:'BLOCKED'}));
});
