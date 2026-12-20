// Made-up visits only. Everything is local, including the frozen comparison.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { freeze } from '../adapters/52in1/live.mjs';
import { followUp } from '../adapters/52in1/follow-up.mjs';
import { wilson } from '../src/stats.js';
import { report } from '../src/report.js';

const ready = Date.parse('2025-01-12');
function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`create table first_tap_daily(day text, landing text, fresh text, arm text, kind text, count integer,
    variant text default 'a', screen text default 'narrow', source text default 'test', ms integer default 0)`);
  const add = db.prepare('insert into first_tap_daily(day,landing,fresh,arm,kind,count) values (?,?,?,?,?,?)');
  for (const date of ['2025-01-01','2025-01-03','2025-01-04']) {
    const row = (arm,k,n) => add.run(date,'grand-torque','new',arm,k,n);
    row('-','eligible',1200);
    row('-','unassigned',10);
    for (const arm of ['a','b']) {
      const a = arm === 'a';
      const totals = { enrolled:500, play:500, joined:495, pageLoaded:495, signal:495,
        active:a ? 200 : 250, s5:a ? 160 : 220, s15:a ? 120 : 180, s60:a ? 40 : 60,
        returned:a ? 20 : 55, back15:a ? 16 : 50, back60:a ? 10 : 26 };
      for (const [key,n] of Object.entries(totals)) {
        // Multiple paths and wait buckets can contribute to a single day.
        row(arm,key,n-1);
        row(arm,key,1);
      }
    }
  }
  const calls = [];
  const query = sql => { calls.push(sql); return db.prepare(sql).all(); };
  const design = { start:'2025-01-01', size:1000, from:'play', landing:'grand-torque' };
  const { input, result } = freeze(design, query, '2025-01-05');
  calls.length = 0;
  return { db, add, calls, query, input, result };
}

test('a complete frozen comparison and the last possible week are required before any query', t => {
  const { calls, query, input } = fixture(t);
  assert.deepEqual(followUp(input, query, ready - 1), {status:'waiting',ready:'2025-01-12'});
  assert.throws(() => followUp(null, query, ready), /frozen/);
  assert.throws(() => followUp({...input,target:1200}, query, ready), /complete/);
  assert.throws(() => followUp({...input,days:[...input.days,{day:'2025-01-04'}]}, query, ready), /qualifying/);
  assert.throws(() => followUp(input, query, Date.parse('2025-04-01')), /retention/);
  const uneven = structuredClone(input);
  uneven.days[0].b.total = 1200;
  assert.throws(() => followUp(uneven, query, ready), /balanced/);
  const incomplete = structuredClone(input);
  delete incomplete.days[0].a.s15;
  assert.throws(() => followUp(incomplete, query, ready), /complete/);
  assert.equal(calls.length, 0);
});

test('a late Play on the qualifying arrival day stays in the same cohort for returns', t => {
  const {query,add,calls} = fixture(t);
  const design = { start:'2025-01-01', size:1000, from:'play', landing:'grand-torque' };
  const early = freeze(design,query,'2025-01-04T00:05:00Z');
  assert.equal(early.result.verdict,'too early');
  assert.equal(early.input,undefined);
  assert.equal(calls.length,1);
  assert.doesNotMatch(calls[0],/s15|s60/);
  for(const kind of ['enrolled','play','joined','pageLoaded','signal','active','s5','s15','s60']) {
    add.run('2025-01-03','grand-torque','new','a',kind,1);
  }
  const {input,result} = freeze(design,query,'2025-01-05T00:00:00Z');
  assert.equal(result.through,'2025-01-03');
  assert.equal(result.marks.s60.a.reached,81);
  const returns = followUp(input,query,ready);
  assert.equal(returns.comparisons[0].a.total,1001);
  assert.equal(returns.comparisons[0].b.total,1000);
});

test('only the assigned cohort returns, by mark and by version, with no second read of the original outcomes', t => {
  const { input, result, add, query, calls } = fixture(t);
  const frozen = JSON.stringify(input);
  for (const fields of [
    ['2025-01-01','another','new','b'], ['2025-01-01','grand-torque','returning','a'],
    ['2025-01-01','grand-torque','new','-'], ['2024-12-31','grand-torque','new','b'],
  ]) add.run(...fields,'returned',9000);
  // A late mark after the comparison cannot alter the original decision.
  add.run('2025-01-03','grand-torque','new','a','s15',99);
  const view = followUp(input, query, ready);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /from first_tap_daily/);
  assert.doesNotMatch(calls[0], /'s15'|'s60'|\bplays\b/);
  assert.equal(view.through,'2025-01-03');
  assert.match(view.subtitle,/raised the 15-second share. More came back in B/);
  assert.equal(view.originalVerdict,result.verdict);
  assert.equal(JSON.stringify(input),frozen);
  const [all, active, fifteen, minute] = view.comparisons;
  assert.deepEqual([all.a.total,all.b.total,all.a.reached,all.b.reached],[1000,1000,40,110]);
  assert.equal(all.a.unknown,10);
  assert.deepEqual(all.a.range,[.04,.05]);
  assert.deepEqual(all.a.interval,wilson(40,1000));
  assert.ok(Math.abs(all.delta - .07) < .00001);
  assert.ok(all.interval[0] > .04 && all.interval[0] < .05 && all.interval[1] > .09 && all.interval[1] < .1);
  assert.deepEqual([active.a.total,active.b.total,active.a.reached,active.b.reached],[400,500,40,110]);
  assert.deepEqual([fifteen.a.total,fifteen.b.total,fifteen.a.reached,fifteen.b.reached],[300,600,18,132]);
  assert.deepEqual([minute.a.total,minute.b.total,minute.a.reached,minute.b.reached],[700,200,78,72]);
  assert.ok(view.comparisons.every(c => c.finding === 'More came back'));
  assert.match(report(view), /95% interval/);
});

test('a clear fall, empty groups and uncertain estimates each get an honest answer', t => {
  const {db, query, input} = fixture(t);
  db.exec("update first_tap_daily set count=0 where arm='b' and kind in ('returned','back15','back60')");
  const drop = followUp(input, query, ready);
  assert.equal(drop.comparisons[0].finding,'Fewer came back');
  assert.match(drop.subtitle,/raised the 15-second share. Fewer came back in B/);
  assert.equal(drop.originalVerdict,'keep it');
  for (const row of input.days) row.b.s15.unknown = row.b.total ? 75 : 0;
  assert.equal(followUp(input, query, ready).comparisons[0].finding,'Too few to tell');
  db.exec("update first_tap_daily set count=0 where kind in ('returned','back15','back60')");
  for (const row of input.days) for (const key of ['a','b']) row[key].s60.reached = 0;
  const uncertain = followUp(input, query, ready);
  assert.ok(uncertain.comparisons.every(c => c.finding === 'Too few to tell'));
  assert.equal(uncertain.comparisons[3].interval,null);
  assert.doesNotMatch(report(uncertain), /NaN|undefined/);
});

test('changed enrollment or impossible sizes of frozen groups stop the follow-up', t => {
  const {db, add, query, input} = fixture(t);
  add.run('2025-01-02','grand-torque','new','a','enrolled',1);
  assert.throws(() => followUp(input,query,ready), /Enrollment.*2025-01-02/);
  db.exec("delete from first_tap_daily where day='2025-01-02'");
  db.exec("delete from first_tap_daily where day='2025-01-01' and arm='a' and kind='active'");
  assert.throws(() => followUp(input,query,ready), /active.*2025-01-01/);
});

test('impossible return subtotals leave the whole affected assignment that day unknown', t => {
  const {add, query, input, result} = fixture(t);
  const frozen = JSON.stringify(input);
  // The day has more 60-second returns than 15-second returns. Pooling would hide this.
  add.run('2025-01-01','grand-torque','new','a','back60',7);
  const view = followUp(input,query,ready);
  assert.deepEqual(view.issues,[{day:'2025-01-01',arm:'a',total:500,active:200}]);
  assert.equal(view.originalVerdict,result.verdict);
  assert.equal(JSON.stringify(input),frozen);
  const [all, active, fifteen, minute] = view.comparisons;
  // Five missing links on the affected day are already in its 500 unknowns.
  assert.deepEqual([all.a.reached,all.a.total,all.a.usable,all.a.unknown],[20,1000,500,505]);
  assert.deepEqual(all.a.range,[.02,.525]);
  assert.equal(all.a.rate,.04);
  assert.deepEqual(all.a.interval,wilson(20,500));
  assert.deepEqual([all.b.reached,all.b.total,all.b.usable,all.b.unknown],[110,1000,1000,10]);
  assert.deepEqual([active.a.reached,active.a.total,active.a.usable,active.a.unknown],[20,400,200,200]);
  assert.deepEqual([fifteen.a.unknown,fifteen.b.unknown,minute.a.unknown,minute.b.unknown],[80,120,160,40]);
  assert.ok(view.comparisons.every(c=>c.finding==='Too few to tell'));
  assert.ok(view.comparisons.every(c=>c.delta===null && c.interval===null));
  assert.match(view.subtitle,/Incomplete return/);
  assert.deepEqual(view.tables.at(-1).rows,[['2025-01-01','A',500,200]]);
  assert.match(report(view),/1 UTC day\./);
});

test('losing one return cannot manufacture a failure or prevent the rest of the report', t => {
  const {db, query, input} = fixture(t);
  const one = "where day='2025-01-01' and arm='a' and kind='returned'";
  db.exec('update first_tap_daily set count=15 ' + one + ' and count>1');
  const before = followUp(input,query,ready);
  assert.equal(before.issues.length,0);
  db.exec('delete from first_tap_daily ' + one + ' and count=1');
  const after = followUp(input,query,ready);
  assert.equal(after.issues.length,1);
  assert.equal(after.comparisons[0].a.withheld,500);
  assert.deepEqual(after.comparisons[0].b,before.comparisons[0].b);
  assert.equal(after.originalVerdict,before.originalVerdict);
});

test('without any usable return groups the report shows no rates or verdict on returns', t => {
  const {db, query, input, result} = fixture(t);
  db.exec("delete from first_tap_daily where kind='returned'");
  const view = followUp(input,query,ready);
  assert.equal(view.issues.length,4);
  assert.equal(view.originalVerdict,result.verdict);
  assert.match(report(view),/2 UTC days\./);
  assert.doesNotMatch(report(view),/NaN|undefined/);
  for (const c of view.comparisons) {
    assert.equal(c.finding,'Too few to tell');
    assert.equal(c.interval,null);
    for (const group of [c.a,c.b]) {
      assert.equal(group.rate,null);
      assert.equal(group.interval,null);
      assert.equal(group.unknown,group.total);
      assert.deepEqual(group.range,[0,1]);
    }
  }
});

test('the local command waits before freezing and renders a saved follow-up without a second query', t => {
  const {input,query} = fixture(t);
  const cwd = mkdtempSync(join(tmpdir(),'first-tap-follow-'));
  t.after(() => rmSync(cwd, { recursive:true, force:true }));
  const folder = join(cwd,'private/52in1');
  for (const path of ['adapters/52in1','src','private/52in1']) mkdirSync(join(cwd,path),{recursive:true});
  for (const file of ['adapters/52in1/follow-up.mjs','adapters/52in1/hub.js','src/compare.js','src/stats.js',
    'src/counts.js','src/render.js','src/report.js','src/report.css','package.json']) {
    copyFileSync(new URL('../' + file, import.meta.url),join(cwd,file));
  }
  const run = () => execFileSync(process.execPath,['adapters/52in1/follow-up.mjs'],{cwd,encoding:'utf8'});
  assert.match(run(),/Wait for the frozen comparison/);
  writeFileSync(join(folder,'compare.json'),JSON.stringify(input));
  writeFileSync(join(folder,'follow-up.json'),JSON.stringify(followUp(input,query,ready)));
  assert.match(run(),/follow-up.html/);
  assert.match(readFileSync(join(folder,'follow-up.html'),'utf8'),/Who came back/);
});
