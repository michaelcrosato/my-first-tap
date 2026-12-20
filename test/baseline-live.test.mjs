// Made-up daily totals, no site queries or network access.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { counts, diagnosticReport, freeze, liveReport } from '../adapters/52in1/live.mjs';
import { summarize } from '../src/counts.js';
import { compare } from '../src/compare.js';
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

test('out-of-order packets stay in the raw table without distorting the other paths', () => {
  const pending = (kind, count) => row(kind, count, { source:'delayed' });
  const late = [...rows, pending('play', 3), pending('active', 2), pending('s15', 1)];
  const view = signals => liveReport({ rows:signals, enrollment:[], requests:50, returns:[],
    since:'2025-01-01', last:'2025-01-09' }, mature);
  const missing = view(late);
  assert.equal(missing.counts.total, 15);
  assert.equal(missing.counts.unsettled, 1);
  assert.equal(missing.counts.stages.s15.reached, 3);
  assert.match(report(missing), /out of order/);
  assert.equal(missing.tables.find(t => t.title.startsWith('Where each')).rows.at(-1).at(-1), '2025-01-01');
  const partial = summarize(view([...late, pending('arrived', 2)]).counts);
  assert.equal(partial.stages.arrived.reached, 17);
  assert.equal(partial.stages.s15.unknown, 4);
  assert.equal(partial.actions.none, 3);
  assert.equal(partial.stages.action.unknown, 2);
  const ready = summarize(view([...late, pending('arrived', 3)]).counts);
  assert.equal(ready.total, 18);
  assert.equal(ready.unsettled, 0);
  assert.equal(ready.stages.s15.reached, 4);
  for (const signal of ['s5', 'returned', 'back60', 'scrolled', 'action-other']) {
    const inconsistent = view([row('arrived', 1), row(signal, 2)]);
    assert.match(report(inconsistent), /out of order/);
    assert.equal(inconsistent.counts.stages.active.unknown, 1);
  }
});

test('the ordinary report pools missed versions and unassigned Plays without outcome columns', () => {
  const data = { rows:[...rows, row('eligible', 13), row('enrolled', 9), row('unassigned', 1), row('missed-arm', 2)],
    enrollment:[row('enrolled', 4, { arm:'a' }), row('enrolled', 5, { arm:'b' })],
    requests:46, returns:[], since:'2025-01-01', last:'2025-01-09' };
  const view = liveReport(data, mature);
  assert.equal(view.counts.unsettled, 0);
  assert.deepEqual(view.tables[0].rows, [['2025-01-01',4,5]]);
  assert.deepEqual(view.tables[1].rows, [['2025-01-01',13,1,2]]);
  assert.match(report(view), /without assignment/);
});

const design = { start:'2025-01-01T17:20:00Z', size:100, from:'play', landing:'grand-torque' };
function store() {
  const db = new DatabaseSync(':memory:');
  db.exec(`create table first_tap_daily(day text, arm text, kind text, count integer, fresh text, landing text,
    variant text default 'a', screen text default 'narrow', source text default 'local', ms integer default 0)`);
  const add = db.prepare("insert into first_tap_daily(day,arm,kind,count,fresh,landing) values (?,?,?,?,'new','grand-torque')");
  for (const d of ['2025-01-01','2025-01-03','2025-01-04']) {
    add.run(d,'-','eligible',250); add.run(d,'-','arrived',320); add.run(d,'-','s15',20);
    for (const arm of ['a','b']) {
      add.run(d,arm,'enrolled',60); add.run(d,arm,'play',60); add.run(d,arm,'joined',58); add.run(d,arm,'pageLoaded',57);
      add.run(d,arm,'signal',56); add.run(d,arm,'active',40); add.run(d,arm,'s5',40); add.run(d,arm,'s60',4);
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

test('a press without a joined game remains unknown, even when an early exit is plausible', () => {
  const c = summarize(counts([row('arrived',100), row('play',50), row('joined',30), row('pageLoaded',30),
    row('signal',30), row('active',20), row('s5',15), row('s15',10)]));
  assert.equal(c.stages.s15.unknown,20);
  assert.equal(c.stages.s15.known,80);
  assert.deepEqual(c.stages.s15.range,[.1,.3]);
});

test('the qualifying arrival day settles for a whole extra UTC day before any outcome query', () => {
  const {db,query,queries} = store();
  for (const moment of ['2025-01-04T00:00:00Z','2025-01-04T10:30:00-08:00','2025-01-04T23:59:59.999Z']) {
    const waiting = freeze(design,query,Date.parse(moment));
    assert.equal(waiting.result.verdict,'too early');
    assert.equal(waiting.result.settling,'2025-01-03');
    assert.equal(waiting.result.ready,'2025-01-05');
    assert.equal(waiting.input,undefined);
    assert.equal(waiting.diagnostics,undefined);
  }
  assert.equal(queries.length,3);
  assert.ok(queries.every(sql=>!/'(s15|active|u5|u15|u60|reopened)'/.test(sql)));
  db.exec("update first_tap_daily set count=count+1 where day='2025-01-03' and arm='a' and kind in ('enrolled','play','joined','pageLoaded','signal','active','s5','s15','s60')");
  const {input,result} = freeze(design,query,Date.parse('2025-01-05T00:00:00Z'));
  assert.equal(result.through,'2025-01-03');
  assert.deepEqual(result.totals,{a:121,b:120});
  assert.equal(input.days.at(-1).a.s60.reached,5);
  assert.equal(queries.length,5);
  db.close();
});

test('one gated query keeps timing buckets and separate sources for diagnosis, outside the verdict', () => {
  const {db,query,queries} = store();
  const before = freeze(design,query,'2025-01-05');
  queries.length = 0;
  db.exec("update first_tap_daily set source='poster',screen='wide',variant='b' where day='2025-01-03' and arm='b'");
  db.exec("delete from first_tap_daily where day='2025-01-03' and arm='b' and kind='active'");
  const add = db.prepare("insert into first_tap_daily values ('2025-01-03','b',?,?,'new','grand-torque','b','wide','poster',?)");
  for (const kind of ['loaded','input','control','active']) {
    add.run(kind,10,1800);
    add.run(kind,25,2300);
    add.run(kind,5,4100);
  }
  add.run('returned',1,0);
  const {input,result,diagnostics} = freeze(design,query,'2025-01-05');
  assert.deepEqual(result,before.result);
  assert.deepEqual(input,before.input);
  assert.equal(queries.length,2);
  assert.ok(diagnostics.rows.every(r=>r.day<='2025-01-03' && r.arm!=='-' && r.kind!=='returned'));
  assert.equal(diagnostics.rows.filter(r=>r.kind==='input' && r.source==='poster').length,3);
  const view = diagnosticReport(diagnostics);
  const card = view.tables[0].rows.find(row=>row[0]==='B · poster · wide · b');
  assert.deepEqual(card.slice(1,9),[60,60,57,40,40,40,40,40]);
  const waits = view.tables[1].rows.find(row=>row[0]===card[0] && row[1]==='First input');
  assert.deepEqual(waits.slice(2),[40,'2.3 s','2.3 s',60,3]);
  assert.doesNotMatch(report(view),/NaN|undefined/);
  db.close();
});

test('impossible cap differences flag lost counters without counting anyone as held back', () => {
  const {db,query} = store();
  // The cap cannot affect five seconds. The raw 15-second count cannot exceed active play.
  db.exec("update first_tap_daily set count=39 where kind='s5' and arm='a'");
  const add = db.prepare("insert into first_tap_daily(day,arm,kind,count,fresh,landing) values (?,'a',?,?,'new','grand-torque')");
  for (const day of ['2025-01-01','2025-01-03']) {
    add.run(day,'u5',40);
    add.run(day,'u15',41);
  }
  const {diagnostics} = freeze(design,query,'2025-01-05');
  const {rows} = diagnosticReport(diagnostics).tables[3];
  assert.deepEqual(rows[0],['A','5 seconds',80,78,80,null,2,2]);
  assert.deepEqual(rows[1],['A','15 seconds',80,10,82,null,70,2]);
  // No uncapped 60-second counters arrived despite eight capped hits.
  assert.deepEqual(rows[2],['A','60 seconds',80,8,0,null,72,2]);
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

test('unassigned Plays stay unknown in the landing share, missed versions stay assigned', () => {
  const { db, query } = store();
  db.exec("insert into first_tap_daily(day,arm,kind,count,fresh,landing) values ('2025-01-01','-','unassigned',10,'new','grand-torque'), ('2025-01-03','b','missed-arm',5,'new','grand-torque')");
  const { input, result } = freeze(design, query, '2025-01-05');
  assert.deepEqual(result.delivery, { unassigned:10, missedArm:5 });
  assert.equal(result.main.total, 500);
  assert.equal(result.main.reached, 70);
  assert.equal(result.main.unknown, 22);
  assert.equal(result.main.rate, 70 / 478);
  assert.equal(result.marks.s15.b.total, 120);
  assert.equal(result.marks.s15.b.rate, .5);
  assert.deepEqual(compare(input, '2025-01-06'), result);
  db.close();
});

test('a denominator missing on one day cannot borrow from another day, even before reading outcomes', () => {
  for (const [kind, count] of [['unassigned',131], ['missed-arm',121]]) {
    const { db, query, queries } = store();
    db.prepare("insert into first_tap_daily(day,arm,kind,count,fresh,landing) values ('2025-01-01','-',?,?,'new','grand-torque')").run(kind,count);
    assert.throws(() => freeze(design,query,'2025-01-05'), /2025-01-01/);
    assert.equal(queries.length, 1);
    assert.doesNotMatch(queries[0], /s15/);
    db.close();
  }
});

test('a frozen day with extra game signals or missing assigned Plays gives no verdict', () => {
  for (const [kind, count] of [['s15',61], ['joined',62], ['play',59]]) {
    const { db, query } = store();
    db.prepare("update first_tap_daily set count=? where day='2025-01-01' and arm='b' and kind=?").run(count,kind);
    assert.throws(() => freeze(design,query,'2025-01-05'), /2025-01-01/);
    db.close();
  }
});

test('a signal cannot borrow an assigned Play from a different source, width or landing version', () => {
  for (const change of ["source='orphan'", "screen='wide'", "variant='b'"]) {
    const {db,query,queries} = store();
    // The day and arm totals still match. Only the finer group reveals the lost send.
    db.exec("update first_tap_daily set " + change + " where day='2025-01-01' and arm='b' and kind in ('s15','s60')");
    assert.throws(()=>freeze(design,query,'2025-01-05'), /s15 and Play on 2025-01-01/);
    assert.equal(queries.length,2);
    db.close();
  }
});

test('a lost intermediate signal is allowed but an impossible frozen return band is not', () => {
  for (const [kind,count,why] of [['s60',31,/s60 and s15/],['active',29,/s15 and active/],['input',64,/input and Play/]]) {
    const {db,query} = store();
    db.exec("delete from first_tap_daily where kind='joined'");
    assert.equal(freeze(design,query,'2025-01-05').input.days[0].b.s15.unknown,4);
    db.prepare("delete from first_tap_daily where day='2025-01-01' and arm='b' and kind=?").run(kind);
    db.prepare("insert into first_tap_daily(day,arm,kind,count,fresh,landing) values ('2025-01-01','b',?,?,'new','grand-torque')").run(kind,count);
    assert.throws(()=>freeze(design,query,'2025-01-05'),err=>{
      assert.match(err.message,why);
      assert.match(err.message,/2025-01-01/);
      assert.doesNotMatch(err.message,/keep it|drop it|arm [ab]|version [ab]/i);
      return true;
    });
    db.close();
  }
});

test('the cap and later switches appear by arm only in the post-decision diagnostics', () => {
  const {db,query,queries} = store();
  const before = freeze(design,query,'2025-01-05');
  const add = db.prepare("insert into first_tap_daily(day,arm,kind,count,fresh,landing) values (?,?,?,?,'new','grand-torque')");
  for (const day of ['2025-01-01','2025-01-03']) for (const arm of ['a','b']) {
    add.run(day,arm,'u5',40);
    add.run(day,arm,'u60',4);
    add.run(day,arm,'u15',arm==='b'?32:day==='2025-01-01'?7:3);
  }
  add.run('2025-01-01','a','missed-arm',1);
  add.run('2025-01-03','b','reopened',2);
  queries.length=0;
  const {result,diagnostics} = freeze(design,query,'2025-01-05');
  assert.equal(queries.length,2);
  assert.doesNotMatch(queries[0],/reopened|'u15'/);
  assert.deepEqual(result.marks,before.result.marks);
  assert.equal(result.verdict,before.result.verdict);
  const view = diagnosticReport(diagnostics);
  assert.deepEqual(view.tables[2].rows,[['A',120,1,0],['B',120,0,2]]);
  assert.match(view.tables[2].note,/lower bound/);
  const gaps = view.tables[3].rows;
  // A's lost sends on the third must not erase the visible gap on the first.
  assert.deepEqual(gaps[1],['A','15 seconds',80,10,10,2,35,1]);
  assert.deepEqual(gaps[4],['B','15 seconds',80,60,64,4,0,0]);
  assert.doesNotMatch(report(view),/NaN|undefined/);
  db.close();
});
