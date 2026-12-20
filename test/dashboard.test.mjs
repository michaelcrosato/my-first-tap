import test from 'node:test';
import assert from 'node:assert/strict';
import { pages } from '../dashboard/build.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

test('the two steering prompts are the reviewed original and rain screenshots, in that order', () => {
  const built = pages();
  const digest = file => createHash('sha256').update(built.get(file)).digest('hex');
  assert.equal(digest('images/start-a.png'),'4cfbb0829d3a0891b94b0f5a781e6d9925b7d4cf1436fac88092d018d85ef406');
  assert.equal(digest('images/start-b.png'),'915c09e78d77bbf2ebbe0d91e3e7d1fa262ec0ff7e55699299c37444bab0d6e2');
});

test('the only public team files are the example, browser code and approved study', () => {
  const built = pages();
  for(const name of ['index.html','volunteer/index.html','review/promise.html','review/predictions.html',
    'review/volunteers.html','play/index.html','play/game.js','example.html','example.jsonl','feedback.js','split.js']) {
    assert.ok(built.has(name),name);
  }
  for(const [key,content] of built) {
    assert.doesNotMatch(key,/private|\.\.\/|responses-|live\.json|^\//i);
    if(typeof content === 'string') assert.doesNotMatch(content,/\/home\/|private\/52in1|responses-rain-|first_tap_daily|CF_API_TOKEN/i,key);
  }
  const real = readFileSync('docs/try/index.html','utf8');
  const practice = built.get('volunteer/index.html');
  const study = html => html.split('id="study">')[1].split('</script>')[0];
  assert.equal(study(practice),study(real));
  assert.match(real,/Volunteer study/);
  assert.match(real,/'FT1\.'/);
  assert.doesNotMatch(real,/PRACTICE1\./);
  assert.match(practice,/Team practice/);
  assert.match(practice,/Only the dashboard accepts/);
  assert.match(practice,/PRACTICE1\./);
  assert.doesNotMatch(practice,/FT1\.|Volunteer study|send it|publish my words|90 days|who invited|localStorage|sessionStorage/);
  assert.match(built.get('example.html'),/Made-up/);
  assert.doesNotMatch(built.get('volunteer/index.html'),/"target"|"predictions"|"feedback"/);
  for (const [key,html] of built) if (key.endsWith('.html')) {
    for (const [,target] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (/^([a-z]+:|#)/.test(target)) continue;
      const path = new URL(target,'http://localhost/my-first-tap/dashboard/'+key).pathname;
      assert.ok(path.startsWith('/my-first-tap/dashboard/'),path);
      const name = path.slice('/my-first-tap/dashboard/'.length) + (path.endsWith('/')?'index.html':'');
      assert.ok(built.has(name), key+' points to '+name);
    }
  }
});
