// Made-up daily totals, no site queries or network access.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { counts, freeze, liveReport } from '../adapters/52in1/live.mjs';
import { summarize } from '../src/counts.js';
import { report } from '../src/report.js';

const row = (kind, count, attrs = {}) => ({kind, count, fresh:'new', screen:'narrow', variant:'a', day:'2025-01-01',
  source:'ad', ms:0,...attrs});
const rows = [
  row('seen',23,{fresh:'-'}), row('arrived',15), row('arrived',2,{fresh:'returning'}), row('arrived',1,{fresh:'unknown'}),
  row('usable',5,{ms:200}), row('usable',7,{ms:500}), row('scrolled',2), row('play',10,{ms:2100}),
  row('found',8), row('action-play',7), row('action-empty',2), row('action-scroll',3), row('joined',9),
  row('pageLoaded',8), row('signal',7), row('input',7), row('control',6), row('active',5),
  row('s5',4), row('s15',3), row('s60',1), row('u5',4), row('u15',4), row('u60',1),
  row('returned',3), row('back5',3), row('back15',2), row('back60',1),
];
const mature = Date.parse('2025-01-10');

test('anonymous views, missing links and missing signals stay visible', () => {
  const c = summarize(counts(rows, mature));
  assert.deepEqual([c.seen,c.measured,c.total,c.returning,c.newUnknown], [23,18,15,2,1]);
  assert.equal(c.actions.none,3);
  assert.equal(c.scrolled.reached,2);
  assert.deepEqual(c.waits.usable, { n:12,median:0.5,p75:0.5 });
  assert.equal(c.stages.pageLoaded.unknown,1);
  assert.equal(c.stages.input.unknown,2);
  assert.equal(c.stages.active.missed,8);
  assert.equal(c.stages.s15.unknown,2);
  assert.equal(c.afterStart.s15.total,5);
  assert.equal(c.heldBack.s15,1);
  assert.equal(c.returned.reached,3);
  assert.equal(c.returned.unknown,0);
  assert.equal(summarize(counts(rows, mature-1)).returned.unknown,5);
});

test('the report keeps both enrollment counts and the pooled path, no arm results', () => {
  const data = { rows, enrollment:[row('enrolled',7,{arm:'a'}),row('enrolled',3,{arm:'b'})],
    requests:46,returns:[],since:'2025-01-01',last:'2025-01-09' };
  const view = liveReport(data, mature);
  assert.deepEqual(view.tables[0].rows, [['2025-01-01',7,3]]);
  assert.deepEqual(view.tables.find(t => t.title.startsWith('Who returned')).rows.map(r => r[1]), ['2 / 3','1 / 2','1 / 1','2 / 4']);
  assert.match(report(view), /enrollment only/);
  assert.doesNotThrow(() => report(liveReport({...data, rows:[],enrollment:[]}, mature)));
});

const design = { start:'2025-01-01T17:20:00Z', size:100, from:'play', landing:'grand-torque' };
function store() {
  const db = new DatabaseSync(':memory:');
  db.exec('create table first_tap_daily(day text, arm text, kind text, count integer, fresh text, landing text)');
  const add = db.prepare("insert into first_tap_daily values (?,?,?,?,'new','grand-torque')");
  for (const d of ['2025-01-01','2025-01-03','2025-01-04']) {
    add.run(d,'-','eligible',250); add.run(d,'-','arrived',320); add.run(d,'-','s15',20);
    for (const arm of ['a','b']) {
      add.run(d,arm,'enrolled',60); add.run(d,arm,'joined',58); add.run(d,arm,'pageLoaded',57);
      add.run(d,arm,'signal',56); add.run(d,arm,'s5',40); add.run(d,arm,'s60',4);
      add.run(d,arm,'s15',arm === 'a' ? 5 : 30);
    }
  }
  const queries = [];
  return {db, queries, query(sql) { queries.push(sql); return db.prepare(sql).all(); }};
}
test('no results by arm before both planned counts on a closed UTC day', () => {
  const {db, queries, query} = store();
  const early = freeze(design, query, '2025-01-03');
  assert.equal(early.result.verdict,'too early');
  assert.equal(early.input, undefined);
  assert.equal(queries.length,1);
  assert.match(queries[0], /kind = 'enrolled'/);
  assert.doesNotMatch(queries[0], /s15/);
  db.close();
});
test('first qualifying day freezes all enrolled visits, retains empty days and excludes everyone before launch', () => {
  const {db, query} = store();
  const {input,result} = freeze(design,query,'2025-01-05');
  assert.equal(result.through,'2025-01-03');
  assert.equal(result.verdict,'keep it');
  assert.equal(result.main.total,500);
  assert.equal(result.main.reached,70);
  assert.equal(result.main.unknown,12);
  assert.equal(input.days[1].a.total,0);
  assert.equal(result.marks.s15.b.total,120);
  assert.equal(result.marks.s15.b.unknown,6);
  assert.throws(() => freeze(design,query,'2025-04-01'),/retention/);
  db.close();
});
test('a suspicious split never issues an outcome query', () => {
  const {db, queries, query} = store();
  db.exec("update first_tap_daily set count=200 where arm='b' and kind='enrolled'");
  const {result} = freeze(design,query,'2025-01-05');
  assert.equal(result.verdict,'uneven split');
  assert.equal(queries.length,1);
  db.close();
});
