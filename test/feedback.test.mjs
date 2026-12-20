// Entirely made-up team notes, never visits or volunteer answers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseFeedback, mergeFeedback } from '../dashboard/feedback.js';

const note = {key:'0'.repeat(32),updated:1000,feature:'Night Lights',type:'Issue',priority:'High',
  status:'Open',text:'The tile is dim.',steps:'Start a puzzle.',expected:'A bright tile.'};
const file = notes => JSON.stringify({kind:'first-tap-feedback',version:1,notes});

test('only the supported feedback format and complete, bounded notes import', () => {
  assert.deepEqual(parseFeedback(file([note])),[note]);
  for (const wrong of ['bad JSON',null,'[]','{"kind":"volunteers"}',file([null]),
    file([note]).replace('"version":1','"version":2')]) assert.throws(() => parseFeedback(wrong));
  for (const patch of [{status:'Closed'},{feature:'Unknown'},{key:'bad'},{updated:-1},{updated:1.1},
    {type:'Unknown'},{priority:'Critical'},{text:' '},{steps:null},{expected:'x'.repeat(1201)},
    {feature:undefined},{extra:'unexpected'}]) {
    assert.throws(() => parseFeedback(file([note,{...note,...patch}])));
  }
});

test('repeated files merge by note, keep the latest edit, and preserve unrelated notes', () => {
  const edited = {...note,updated:1001,status:'Verified'};
  const other = {...note,key:'1'.repeat(32),updated:1002};
  const imported = parseFeedback(file([edited,note,other,edited]));
  const merged = mergeFeedback([note],imported);
  assert.deepEqual(merged,[other,edited]);
  assert.deepEqual(mergeFeedback(merged,imported),merged);
  assert.deepEqual(mergeFeedback(merged,[note,{...edited,status:'Fixed'}]),merged);
  assert.equal(note.status,'Open');
});
