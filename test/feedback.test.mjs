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

test('saved guide notes and build notes survive a two-person exchange', () => {
  const guide = {...note,feature:'Testing guide',text:'The first step was easy to follow.'};
  const build = {...note,key:'b'.repeat(32),feature:'Game builds',priority:'Low',steps:'Ferry Go Rising · xhigh'};
  const combined = mergeFeedback([guide],parseFeedback(file([build,guide])));
  assert.deepEqual(parseFeedback(file(combined)),[guide,build]);
});

import { conflicts, resolveEdits } from '../dashboard/feedback-import.js';

test('a later status from an earlier copy cannot replace corrected wording without a choice', () => {
  const mine = {...note,text:'Corrected details',updated:1100}, theirs = {...note,status:'Verified',updated:1200};
  const result = conflicts([mine],[theirs]);
  assert.deepEqual(result.map(r => r.changes),[['text','status']]);
  assert.throws(()=>resolveEdits([mine],[theirs],new Map()));
  const choose = action => resolveEdits([mine],[theirs],new Map([[mine.key,action]]),1500)[0];
  assert.deepEqual(choose('status'),{...mine,status:'Verified',updated:1500});
  assert.deepEqual(choose('file'),theirs);
  assert.deepEqual(choose('local'),mine);
  assert.deepEqual(conflicts([mine],[note]),[]);
  assert.deepEqual(conflicts([mine],[{...mine,status:'Fixed',updated:1200}]),[]);
  assert.deepEqual(conflicts([mine],[{...mine,status:'Fixed'}]).length,1);
  assert.deepEqual(parseFeedback(file([mine,theirs])),[theirs]);
  assert.throws(()=>parseFeedback(file([mine,{...theirs,updated:mine.updated}])));
});
