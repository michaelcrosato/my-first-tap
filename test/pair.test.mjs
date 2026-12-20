// Synthetic choices and build paths. No participant or player records.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {firstChoice,pairScreens} from '../dashboard/pair.js';

const build = (id,effort) => ({
  id,title:'Puzzle '+id,model:'Example',effort,version:null,
  frames:[{file:'images/builds/'+id+'/0.jpg',sha256:id},{file:'images/builds/'+id+'/1.jpg'}],
});

test('two people see the first picture from their own chosen build, even with the same builder',()=>{
  const a=build('red','high'), b=build('blue','low');
  const views=pairScreens([a,b]);
  assert.equal(views[0].frame.file,a.frames[0].file);
  assert.equal(views[1].frame.file,b.frames[0].file);
  assert.equal(views[0].credit,'Example · high');
  assert.deepEqual(pairScreens([b,a]),[views[1],views[0]]);
  assert.throws(()=>pairScreens([a]));
  assert.throws(()=>pairScreens([a,a]));
  assert.throws(()=>pairScreens([a,{...b,frames:a.frames}]));
  assert.throws(()=>pairScreens([a,{...b,frames:[{...b.frames[0],sha256:a.id}]}]));
  for(const path of ['https://example.org/foreign.png','images/builds/blue/../red/screen.jpg']){
    assert.throws(()=>pairScreens([a,{...b,frames:[{file:path}]}]));
  }
});

test('a late tap cannot replace no action and a deliberate wait stays distinct',()=>{
  assert.deepEqual(firstChoice(20,null),{action:'Chose to wait'});
  assert.deepEqual(firstChoice(4999,{x:0.3,y:0.6}),{action:'Tapped',x:0.3,y:0.6});
  assert.deepEqual(firstChoice(5000,{x:0.3,y:0.6}),{action:'No action'});
  assert.deepEqual(firstChoice(5100,null),{action:'No action'});
  assert.deepEqual(firstChoice(1,{x:-0.01,y:1.01}),{action:'Tapped',x:0,y:1});
});
