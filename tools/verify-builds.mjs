#!/usr/bin/env node
// An optional read-only audit for the owner. No browser or network.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildFiles } from '../dashboard/catalog.js';

const hub = new URL('../../52in1/', import.meta.url);
const dashboard = new URL('../dashboard/', import.meta.url);
const source = new URL('data/games.json', hub);
if (!existsSync(source)) {
  console.error('This optional check needs ../52in1/data/games.json. Run node scripts/scan.mjs from that checkout first.');
  process.exit(1);
}
const { gameCode } = await import(new URL('assets/js/game-link.js', hub));
const read = url => JSON.parse(readFileSync(url, 'utf8'));
const games = new Map(read(source).games.map(g => [g.slug, g]));
// The normal package step checks the digests and rejects reused pictures.
// Compare those packaged bytes, not a second set of file paths.
const files = buildFiles();
const bundled = new Map(JSON.parse(files.get('catalog.json')).map(b => [b.id, b]));
let originals = 0, captures = 0;

for (const name of ['ferries','racing','engine']) {
  for (const record of read(new URL('data/' + name + '.json', dashboard))) {
    const { id, buildPath } = record;
    const item = bundled.get(id), game = games.get(id);
    assert.ok(item && game && !game.upload, 'Missing game or upload: ' + id);
    assert.equal(item.model, game.model, id);
    assert.equal(item.effort, game.effort ?? null, id);
    assert.equal(item.title, game.name.split(' by ')[0], id);
    assert.equal(item.link, 'https://52in1.com/g/' + gameCode(game), id);
    assert.equal('/' + buildPath, game.path, id);
    const page = game.builds.find(b => b.path === game.path);
    assert.ok(page, 'No matching catalogue build for ' + id);
    assert.equal(item.version, page.version ?? null, id);
    const head = readFileSync(new URL(buildPath, hub), 'utf8').split('</head>')[0];
    const title = head.match(/<title>([^<]+)<\/title>/i)?.[1];
    assert.equal(title?.split(/ — | · /)[0], game.name, id);
    // Some pages omit effort or both tags. The catalogue still supplies
    // the credit, including the title suffix on persistent builds.
    for (const [,key,value] of head.matchAll(/<meta name="hub:(model|effort)" content="([^"]+)">/g)) {
      assert.equal(item[key], value, id);
    }

    assert.equal(item.frames.length, record.frames.length, id);
    for (const [i,frame] of record.frames.entries()) {
      const bytes = files.get(item.frames[i].file);
      assert.ok(bytes, 'Missing packaged picture for ' + id);
      if (item.family === 'engine') {
        // These are fresh captures. Check the recorded page and digest,
        // not equality with the hub's older cover files.
        assert.equal(frame.source, buildPath, frame.file);
        captures++;
      } else {
        assert.equal('/' + frame.source, game.frames[i], frame.file);
        assert.ok(bytes.equals(readFileSync(new URL(frame.source, hub))), 'Different image file: ' + frame.file);
        originals++;
      }
    }
  }
}
console.log('Checked ' + bundled.size + ' builds against the local 52in1 catalogue.');
console.log(originals + ' screenshot files match byte for byte. Checked HTML paths and digests for ' + captures + ' fresh captures.');
