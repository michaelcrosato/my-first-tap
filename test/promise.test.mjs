// Made-up paths. No site measurements or volunteer answers.
import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gallery, promise, review, reviewGuard } from '../src/promise.js';

const picture = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const path = () => ({id:'pears',pictures:Array.from({length:4},()=>({file:'pear.png'}))});
const madeUp = () => ({title:'Catch a pear', routes:[path()]});

test('a blank route can be reviewed and the exported decisions can be read again', () => {
  const input = madeUp();
  const reviewed = review(input);
  assert.equal(input.routes[0].handovers, undefined);
  const r = reviewed.routes[0];
  assert.equal(r.handovers.length,3);
  assert.deepEqual(r.pictures.map(p=>p.label), ['Invitation','Page','Loading','First play']);
  r.handovers[0].verdict = 'kept';
  r.handovers[1].verdict = 'partly kept';
  r.handovers[2] = {verdict:'broken',why:'The basket is empty.'};
  r.next = 'Show one falling pear first.';
  r.disposition = 'test';
  assert.deepEqual(review(JSON.parse(JSON.stringify(reviewed))),reviewed);
});

test('missing links, ambiguous paths and unknown verdicts are refused', () => {
  assert.throws(()=>review({routes:[path(),path()]}), /unique/);
  assert.throws(()=>review({routes:[{...path(),pictures:[]}]}), /four pictures/);
  assert.throws(()=>review({routes:[{...path(),handovers:[{}]}]}), /adjacent pair/);
  assert.throws(()=>review({routes:[{...path(),handovers:[{},{},{verdict:'likely'}]}]}), /partly kept/);
  assert.throws(()=>review({routes:[{...path(),disposition:'paid'}]}), /test, lead/);
});

function temp(t) {
  const dir = mkdtempSync(join(tmpdir(),'first-tap-'));
  writeFileSync(join(dir,'pear.png'), picture);
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}

test('only local raster files inside the review folder are embedded', t => {
  const folder = temp(t);
  const outside = temp(t);
  const input = madeUp();
  writeFileSync(join(folder,'bad.png'),'<svg/>');
  symlinkSync(join(outside,'pear.png'),join(folder,'link.png'));
  for (const file of ['https://example.org/pear.png','bad.png','link.png',join(outside,'pear.png')]) {
    input.routes[0].pictures[1].alternateFile=file;
    assert.throws(()=>gallery(input,folder), /local files|PNG|inside the review/);
  }
});

test('one offline file, no embedded executable copy, with each image only once', async t => {
  const dir = temp(t), input = madeUp();
  const example = '</script><script>location.href="https://example.org"</script>';
  input.routes[0].words = example;
  input.routes[0].pictures[1].alternateFile = 'pear.png';
  const file = join(dir,'audit.json');
  writeFileSync(file,JSON.stringify(input));
  await promise([file]);
  const html = readFileSync(join(dir,'promise.html'),'utf8');
  assert.equal(html.includes(example),false);
  assert.match(html,/default-src 'none'/);
  assert.equal(html.match(/data:image\/png;base64/g).length,1);
  const data = JSON.parse(html.split('id="data">')[1].split('</script>')[0]);
  assert.equal(data.audit.routes[0].words,example);
  assert.equal(data.audit.routes[0].pictures[1].alternateFile,'pear.png');
  assert.equal(data.photos['pear.png'],'data:image/png;base64,' + picture.toString('base64'));
  await assert.rejects(promise([file,'--out',file]),/separate HTML/);
  await assert.rejects(promise([file,'--out','docs/promise.html']),/private/);
});


test('one leave warning protects all unsaved changes, then disarms after undo or export', t => {
  const input = review(madeUp()), route = input.routes[0];
  const listeners = new Set();
  const changed = reviewGuard(input,{
    addEventListener(type,fn) {
      assert.equal(type,'beforeunload');
      assert.equal(listeners.size,0);
      listeners.add(fn);
    },
    removeEventListener(type,fn) {
      assert.equal(type,'beforeunload');
      assert.ok(listeners.delete(fn));
    },
  });
  assert.equal(changed(),false);
  route.handovers[0].why='A pear is already falling.';
  assert.equal(changed(),true);
  route.handovers[0].verdict='kept';
  assert.equal(changed(),true);
  assert.equal(listeners.size,1);
  let blocked = false;
  const event = {preventDefault(){blocked=true;}};
  [...listeners][0](event);
  assert.ok(blocked && event.returnValue);
  assert.equal(changed(true),false);
  assert.equal(listeners.size,0);
  route.next='Start with one pear.';
  assert.equal(changed(),true);
  route.next='';
  assert.equal(changed(),false);
  assert.equal(listeners.size,0);
  const html = gallery(input,temp(t));
  assert.match(html,/<header>[^]*?Export JSON ↓[^]*?Notes are not saved[^]*?<\/header>/);
  assert.match(html,/id="reason" aria-describedby="hint reminder"/);
  assert.match(html,/id="next" aria-label="Next step" aria-describedby="next-reminder"/);
  assert.doesNotMatch(html,/localStorage|sessionStorage|sendBeacon|fetch\(/);
});
