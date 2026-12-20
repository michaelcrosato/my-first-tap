// All rows here are made up. The optional check uses only the hub's functions.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { baseline, baselineTables, checks, returns, returnsSql } from '../adapters/52in1/baseline.mjs';
import { closed, day, hub, read, slug } from '../adapters/52in1/hub.js';

test('a UTC day ends at midnight, and inputs cannot add another statement', () => {
  assert.deepEqual(closed(2, Date.parse('2025-03-01T00:05:00Z')), { since: '2025-02-27', until: '2025-03-01', last: '2025-02-28' });
  for (const n of [0, -1, 90, 2.5, NaN]) assert.throws(() => closed(n));
  assert.throws(() => returnsSql("2025-01-01' OR 1=1"));
  assert.throws(() => read('delete from plays'));
  assert.throws(() => read('select 1; select 2'));
});

test('return starts include the two bounds, use the first game ever and exclude late and immature reports', () => {
  const db = new DatabaseSync(':memory:');
  const until = '2025-02-20', start = Date.parse(until) - 12 * day;
  db.exec('create table plays (id integer primary key, player text, slug text, started_at integer, created_at integer, first_tap integer)');
  const insert = db.prepare('insert into plays(player, slug, started_at, created_at, first_tap) values (?, ?, ?, ?, ?)');
  function play(player, offset, {game = 'puzzle', delay = 1, mark = null} = {}) {
    insert.run(player, game, start + offset, start + offset + delay, mark);
  }
  play('a', 0, {game:slug, mark:15}); play('a', day/2); play('a', day); // two returns, one person
  play('b', 0); play('b', 7*day);
  play('c', 0); play('c', day/2-1); play('c', 7*day+1);
  play('d', 5*day); play('d', 6*day); // not a whole week yet
  play('e', 0, {delay:day}); play('e', day);
  play('f', -45*day); play('f', 0); play('f', day);
  play('g', 0); play('g', day, {delay:11*day});
  const data = db.prepare(returnsSql(until, true)).all();
  const { total, known, reached, late, pending } = returns(data);
  assert.deepEqual({ total, known, reached, late, pending }, { total: 6, known: 4, reached: 2, late: 1, pending: 1 });
  assert.deepEqual(data.filter(r => r.race).map(r => ({...r})), [{ race:1, mark:15, outcome:'back', n:1 }]);
  assert.ok(data.every(r => !Object.hasOwn(r,'player')));
  assert.ok(db.prepare(returnsSql(until)).all().every(r => r.mark === null));
  db.close();
});

test('only matching game pages and runs contribute to each automated check', () => {
  const page = '/games/tiles.html';
  const catalog = [{ name:'Tiles', slug:'tiles', path:page, builds:[{path:'/old.html',run:'old'}, {path:page,run:'tiles-run'}] },
    { name:'Race', slug:'race', path:'/r.html', builds:[{path:'/r.html',run:'../../local'}] }];
  const rows = checks(catalog, { [page]:1.3, '/r.html':null }, { tiles:{}, race:{}, gone:{} },
    key => { assert.equal(key, 'tiles-run'); return { gameCheck:{loadMs:19} }; });
  assert.deepEqual(rows.map(r => [r.smooth,r.load]), [['1.3 s','19 ms'],['Never smooth','Unknown'],['Unknown','Unknown']]);
});

test('same made-up rows give the hub’s exact counts and histogram ranks, kept apart', {
  skip: !existsSync(hub + '/scripts/launch-times.mjs') && 'needs the sibling 52in1 checkout',
}, async () => {
  const { byVersion } = await import('../../52in1/cloudflare/api/landing.js');
  const { launchStats } = await import('../../52in1/scripts/launch-times.mjs');
  const visits = [
    { landing:'test', variant:'a', source:'news', event:'arrive', count:10 },
    { landing:'test', variant:'a', source:'news', event:'cta', count:6 },
    { landing:'test', variant:'a', source:'friends', event:'arrive', count:30 },
  ];
  const launches = [
    { slug, supported:1, screen:'narrow', kind:'complete', ms:0, n:7 },
    { slug, supported:1, screen:'narrow', kind:'load', ms:100, n:4 },
    { slug, supported:1, screen:'narrow', kind:'load', ms:300, n:3 },
    { slug:'other', supported:0, screen:'wide', kind:'hidden', ms:0, n:1 },
  ];
  const data = baseline(visits, launches, {byVersion, launchStats});
  assert.deepEqual(data.pages, byVersion(visits));
  assert.deepEqual(data.bySource.news, byVersion(visits,{source:'news'}));
  assert.deepEqual(data.byGame[slug].narrow, launchStats(launches.slice(0,3)));
  assert.deepEqual(data.launches.all, launchStats(launches));
  assert.equal(data.pages.test.a.arrive,40);
  assert.equal(data.launches.all.launches,8);
  const tables = baselineTables({...data, ...closed(7), observations:[], automated:[]});
  assert.match(tables[0].note, /unknown/);
  assert.equal(tables[2].rows[0][5], '0.1 s');
  assert.equal(tables[2].rows[0][6], '0.3 s');
  assert.equal(tables.at(-1).kind, 'automated');
});
