// Validate the published bundle against the saved game catalogue and the
// phone captures, without a game checkout, browser or network.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pages } from '../dashboard/build.js';

const files = pages();
const catalog = JSON.parse(files.get('catalog.json'));
const builds = catalog.filter(b=>['ferry','engine'].includes(b.family));
const screens = JSON.parse(readFileSync(new URL('../dashboard/data/screens.json',import.meta.url)));
const stages = ['ad.html','index.html','start.html','control.html'];
const digest = file => createHash('sha256').update(files.get(file)).digest('hex');

test('twelve independent campaigns use the right edition for each of four screens', () => {
  assert.equal(builds.length,12);
  assert.equal([...files.keys()].filter(path=>path.startsWith('campaigns/')).length,48);
  assert.deepEqual(Object.keys(screens).sort(),builds.map(b=>b.id).sort());
  const photos = stages.map(()=>new Set());
  for (const b of builds) {
    const dir = 'campaigns/'+b.id+'/';
    const capture = kind => 'images/screens/'+b.id+'/'+kind+'.png';
    for (const kind of ['entry','control']) {
      const bytes = files.get(capture(kind));
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[412,839]);
      assert.equal(digest(capture(kind)),screens[b.id][kind]);
    }
    const creative = b.family==='ferry' ? b.frames[1].file : capture('control');
    for (const [n,file] of stages.entries()) {
      const page = files.get(dir+file);
      assert.ok(page.includes('data-build="'+b.id+'"'));
      const images = [...page.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map(m=>m[1]);
      assert.equal(images.length,1);
      const source = new URL(images[0],'http://localhost/'+dir+file).pathname.slice(1);
      assert.equal(source,[creative,creative,capture('entry'),capture('control')][n]);
      photos[n].add(digest(source));
    }
  }
  for (const stage of photos) assert.equal(stage.size,builds.length);
});

test('the rehearsal stays local until the explicit live game link on the final screen', () => {
  for (const b of builds) for (const file of stages) {
    const page = files.get('campaigns/'+b.id+'/'+file);
    assert.match(page,/default-src 'none'; img-src 'self'; style-src 'self'/);
    assert.match(page,/name="referrer" content="no-referrer"/);
    assert.doesNotMatch(page,/<(?:script|form|iframe|object)\b|\bon\w+=|(?:src|href)="(?:\/\/|javascript:)/i);
    const links = [...page.matchAll(/<a\b[^>]*href="(https?:[^"]+)"[^>]*>/g)];
    if (file!=='control.html') assert.equal(links.length,0);
    else {
      assert.equal(links.length,1);
      assert.equal(links[0][1],'https://52in1.com/#/play/'+b.id);
      assert.match(links[0][0],/class="cta"/);
      assert.match(links[0][0],/rel="[^"]*noreferrer/);
      assert.match(page,/<a class="still-image" href="\.\.\/\.\.\/images\/screens\/[^"]+\/control\.png"/);
    }
  }
});
