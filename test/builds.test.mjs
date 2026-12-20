import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { buildFiles, bundleBuilds } from '../dashboard/catalog.js';
import { changeBuild, selection } from '../dashboard/builds.js';

const read = file => readFileSync(new URL('../dashboard/'+file,import.meta.url));
const files = buildFiles();
const catalog = JSON.parse(files.get('catalog.json'));
const source = ['ferries','racing','engine'].flatMap(f=>JSON.parse(read('data/'+f+'.json')));
const select = params => selection(catalog,new URLSearchParams(params));

test('each published frame belongs to its exact build, even with shared titles and makers', () => {
  assert.equal(catalog.length,20);
  assert.deepEqual(catalog.map(b=>b.id),source.map(b=>b.id));
  const unique = new Set();
  for (const build of catalog) {
    const original = source.find(b=>b.id===build.id);
    assert.equal(build.frames.length,3);
    assert.equal(build.link,original.link);
    for (const [i,f] of build.frames.entries()) {
      const image=files.get(f.file);
      assert.ok(f.file.startsWith('images/builds/'+build.id+'/'));
      assert.ok(f.width>0 && f.height>0);
      const digest=createHash('sha256').update(image).digest('hex');
      assert.equal(digest,original.frames[i].sha256);
      assert.deepEqual(image,read(original.frames[i].file));
      unique.add(digest);
    }
  }
  assert.equal(unique.size,60);
  const [opus,astra]=select({}).pair;
  assert.equal(opus.model,'Claude Opus 5.5');
  assert.equal(opus.effort,'xhigh');
  assert.equal(opus.link,'https://52in1.com/g/ferry-go-rising-by-opus-5-5-xhigh-gmud');
  assert.equal(astra.model,'GPT-6.3 Astra');
  assert.equal(astra.effort,'xhigh');
  assert.equal(astra.title,opus.title);
  assert.equal(select({game:'engine'}).pair[0].version,'0.182.0');
});

test('wrong images fail deployment instead of showing another build as a fallback', () => {
  const [one,two]=source;
  const a=one.frames[0], b=two.frames[0];
  assert.throws(()=>bundleBuilds([one],file=>read(file===a.file?b.file:file)),/differs/);
  assert.throws(()=>bundleBuilds([one,one]),/identity/);
  const wrong=structuredClone(one);
  wrong.frames[0]=b;
  assert.throws(()=>bundleBuilds([wrong]),/image path/);
  const copy=structuredClone(two);
  copy.frames[0].sha256=a.sha256;
  assert.throws(()=>bundleBuilds([one,copy],file=>read(file===b.file?a.file:file)),/duplicate/);
  assert.throws(()=>bundleBuilds([{...one,link:'https://example.com/'}]),/source/);
});

test('switching and restoring a shared link preserves the correct pair and scene', () => {
  const {choices,pair} = select({});
  for(const b of choices){
    const next=changeBuild(pair,0,b);
    assert.equal(next[0],b);
    assert.notEqual(...next);
    assert.deepEqual(select({game:'ferry',a:b.id,b:next[1].id,scene:3}).pair,next);
    assert.equal(select({game:'ferry',a:b.id,b:next[1].id,scene:3}).scene,2);
  }
  assert.deepEqual(changeBuild(pair,0,pair[1]),[pair[1],pair[0]]);
  assert.deepEqual(select({game:'unknown',a:'missing',b:'missing',scene:-1}).pair,pair);
  assert.throws(()=>changeBuild(pair,0,select({game:'race'}).pair[0]),/group/);
});
