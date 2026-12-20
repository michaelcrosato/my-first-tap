// All counts and visits in this file are made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { newcombe, share, size, waitTimes, wilson } from '../src/stats.js';
import { compare, splitProbability } from '../src/compare.js';
import { countVisits, summarize, stages } from '../src/counts.js';
import { report } from '../src/report.js';

test('size matches all fifteen entries in the plan, using a relative lift', () => {
  assert.deepEqual([.1, .15, .2, .3, .5].map(p => [.1, .2, .3].map(lift => size(p, lift))), [
    [14751,3841,1774], [9257,2402,1106], [6510,1683,772], [3763,963,437], [1565,388,170],
  ]);
  for (const bad of [[0, .2], [.1, -1], [.8, .3], [.1, NaN]]) assert.throws(() => size(...bad));
});

test('Wilson interval and range have different denominators. One unknown in five is the boundary.', () => {
  const result = share(2, 5, 1);
  assert.equal(result.rate, .5);
  assert.deepEqual(result.interval.map(v => v.toFixed(4)), ['0.1500', '0.8500']);
  assert.deepEqual(result.range, [.4, .6]);
  assert.equal(result.reliable, true);
  assert.equal(share(2, 5, 2).reliable, false);
  assert.equal(share(0, 3, 3).rate, null);
  assert.deepEqual(share(0, 3, 3).range, [0, 1]);
  assert.equal(share(0, 0).range, null);
  assert.equal(wilson(0, 1)[0], 0);
  assert.equal(wilson(1, 1)[1], 1);
  assert.throws(() => share(2, 4, 3));
  assert.throws(() => share(-1, 1));
  assert.throws(() => share(1.5, 2));
  assert.deepEqual(waitTimes([10, 0, 8, 2]), { n: 4, median: 5, p75: 8.5 });
});

const visit = fields => ({ kind: 'players', new: true, arrived: 0, ...fields });
const summary = rows => summarize(countVisits(rows.map(visit)));

test('untimed arrivals cannot establish five seconds and independent mark signals survive a missing duration', () => {
  const c = summary([
    {arrived:true, play:6, active:2.5, seconds:null},
    {arrived:true, play:2, active:true, s5:true, s15:null, uncapped:20},
    {arrived:true, play:2, found:true, active:true, s5:false},
    {arrived:0, play:5, active:false},
    {arrived:0, play:5.1, active:true, seconds:0},
  ]);
  const tally = s => [s.reached,s.missed,s.unknown];
  assert.deepEqual(tally(c.stages.found), [2,1,2]);
  assert.deepEqual(tally(c.stages.s5), [1,3,1]);
  assert.deepEqual(tally(c.afterStart.s5), [1,2,1]);
  assert.deepEqual(tally(c.stages.s15), [0,2,3]);
  assert.deepEqual(tally(c.afterStart.s60), [0,1,3]);
  assert.equal(c.heldBack.s15,0);
});

test('direct count summaries reject inconsistent coverage and invalid raw or summarized wait times', () => {
  const counts = {kind:'players',total:3,stages:{active:{reached:3}}};
  for (const bad of [{seen:2,measured:5},{measured:2},{seen:4,returning:2},{newUnknown:-1},{measured:3.5}]) {
    assert.throws(()=>report({counts:{...counts,...bad}}));
  }
  for (const active of [[-5,10,20],[NaN,1],[1,null],[1,'20'],{n:3,median:2,p75:1},{n:0,median:-1,p75:0}]) {
    assert.throws(()=>summarize({...counts,waits:{active}}));
  }
  assert.deepEqual(summarize({...counts,waits:{active:[0,10,20]}}).waits.active,{n:3,median:10,p75:15});
});

test('the same Newcombe difference handles a reversed comparison and an empty group', () => {
  const low = share(0,100), high = share(100,100);
  const up = newcombe(low,high), down = newcombe(high,low);
  assert.equal(up.delta,1);
  assert.deepEqual(up.interval,[-down.interval[1],-down.interval[0]]);
  assert.deepEqual(newcombe(share(0,0),high),{delta:null,interval:null});
});

test('only new measured arrivals. Zero wait and no action are known, a missing signal is unknown.', () => {
  const c = summary([
    { arrived: false }, { arrived: null }, { measured: false }, { new: null }, { new: false },
    { action: 'none', usable: 0, play: false, active: false },
    { action: 'scroll', play: 5, loaded: 1.5, input: 2.7 },
    { action: 'play', play: 5.1, control: 1, active: 2, seconds: 15, uncapped: 15, returned: false },
    { action: 'play', arrived: 2, play: 7, active: true, seconds: 10, uncapped: 30, returned: true },
  ]);
  assert.equal(c.seen, 7);
  assert.equal(c.measured, 6);
  assert.equal(c.newUnknown, 1);
  assert.equal(c.returning, 1);
  assert.equal(c.total, 4);
  assert.equal(c.stages.action.missed, 1);
  assert.equal(c.actions.none, 1);
  assert.equal(c.stages.found.reached, 2);
  assert.equal(c.stages.loaded.reached, 1);
  assert.equal(c.stages.pageLoaded.unknown, 4);
  assert.equal(c.stages.input.reached, 3);
  assert.equal(c.stages.control.reached, 2);
  assert.equal(c.waits.control.n, 1);
  assert.equal(c.waits.usable.median, 0);
  assert.equal(c.stages.s15.rate, 1/3);
  assert.equal(c.stages.s15.unknown, 1);
  assert.equal(c.heldBack.s15, 1);
  assert.equal(c.afterStart.s15.rate, .5);
  assert.equal(c.returned.rate, .5);
  assert.throws(() => summary([{ active: true, control: false }]));
  assert.throws(() => summary([{ seconds: -2 }]));
});

test('one short game, zero seconds after the only tap and an unknown return', () => {
  const rows = countVisits([visit({active: true, seconds: 0, completed: true, replayed: false})]);
  assert.equal(rows.stages.s5.reached, 0);
  assert.equal(rows.stages.s5.unknown, 0);
  assert.equal(rows.returned.unknown, 1);
  const html = report({ counts: { ...rows, shortBefore: 15 } });
  assert.match(html, /Chose to replay/);
  assert.match(html, /Finished after starting/);
  assert.doesNotMatch(html, /15 seconds|60 seconds|NaN|undefined/);
});

test('supplementary tables are text only and four kinds of evidence stay apart', () => {
  const kinds = ['players', 'predictions', 'automated', 'volunteers'];
  for (const kind of kinds.slice(1)) {
    assert.throws(() => countVisits([visit({}), {kind}]), /apart/);
    assert.throws(() => report({ counts: {kind,total:1} }), /apart/);
  }
  const unsafe = '<script>alert(1)</script>';
  const html = report({ title: unsafe, counts: { kind:'players', total:1 }, tables:
    kinds.map(kind => ({ kind, title:unsafe, headers:['Name'], rows:[[unsafe]] })),
  });
  assert.doesNotMatch(html, /<script|NaN|undefined/);
  assert.match(html, /&lt;script&gt;/);
  assert.equal(html.match(/<section>/g).length, 4);
  assert.match(html, /Unreliable/);
  assert.throws(() => report({tables:[{kind:'unknown'}]}));
});

const arm = (s15, s60 = 50, total = 1000) => ({ total, s5: Math.floor(.5*total), s15, s60 });
const day = (a, b, date = '2026-01-01') => ({day:date, a, b, seen:4000});
const plan = (...days) => ({kind:'players',target:1000, from:'play', days});

test('all verdicts including the 60s guardrail, with outcomes restricted to assigned visitors', () => {
  const read = (a, b) => compare(plan(day(a,b)), '2026-01-03');
  const win = read(arm(100), arm(200));
  assert.equal(win.verdict, 'keep it');
  assert.equal(win.marks.s15.delta, .1);
  assert.equal(win.main.rate, .075);
  assert.equal(win.marks.s5.delta, 0);
  assert.equal(read(arm(150), arm(100)).verdict, 'drop it');
  assert.equal(read(arm(150), arm(158)).verdict, 'no clear difference');
  assert.equal(read(arm(200, 180), arm(300, 90)).verdict, 'drop it');
  const missing = read(arm(100), arm({ reached: 100, unknown: 750 }));
  assert.equal(missing.verdict, 'no clear difference');
  assert.equal(missing.marks.s15.b.rate, .1);
  assert.deepEqual(missing.main.range, [.05, .2375]);
  assert.equal(read(arm(100), arm(300, 100, 1300)).verdict, 'uneven split');
  assert.throws(() => read(arm(100), arm(1200)));
  assert.throws(() => read({...arm(100),kind:'volunteers'}, arm(100)), /Only players/);
});

test('binomial test around the one-in-a-thousand cutoff', () => {
  assert.equal(splitProbability(5, 6), 1);
  assert.ok(Math.abs(splitProbability(0,10) - 2 / 1024) < 1e-12);
  assert.ok(splitProbability(0,11) < .001);
  assert.ok(splitProbability(100000,100001) > .999);
});

test('a single fixed read at the first complete day with both arms full', () => {
  const exp = plan(day(arm(200), arm(90,20,900)), day(arm(10,1,110), arm(10,1,150), '2026-01-02'),
    day(arm(0,0), arm(600), '2026-01-03'));
  const early = compare(exp, '2026-01-02');
  assert.equal(early.verdict, 'too early');
  assert.equal(early.marks, undefined);
  assert.deepEqual(early.totals, {a:1000,b:900});
  const result = compare(exp, '2026-01-03');
  assert.equal(result.verdict, 'drop it');
  assert.deepEqual(result.totals, {a:1110,b:1050});
  assert.deepEqual(result, compare(exp, '2026-01-04'));
  assert.throws(() => compare({...exp,start:'2025-12-31'}, '2026-01-04'), /each day once/);
  assert.throws(() => compare(plan(exp.days[0],exp.days[0]), '2026-01-04'), /each day once/);
});

test('all three commands with made-up visits, totals and one fixed plan', t => {
  const dir = mkdtempSync(join(tmpdir(), 'first-tap-'));
  t.after(() => rmSync(dir, { force:true, recursive:true }));
  const cli = (...args) => execFileSync(process.execPath, ['bin/first-tap.mjs', ...args],
    { encoding:'utf8', stdio:['ignore','pipe','pipe'] });
  const output = join(dir,'report.html');
  cli('report','--example','--out',output);
  const html = readFileSync(output, 'utf8');
  for (const label of [...Object.values(stages), 'Made-up', 'Automated runs', '22.2%', 'After play starts',
    '2 of 9 known · 1 unknown', 'If the unknown visit fell short, the share is 20%. If it reached this step, 30%.',
    'Held back', 'Not measured', 'How long people waited']) {
    assert.ok(html.includes(label), label);
  }
  const idea = html.match(/<aside>([\s\S]*?)<\/aside>/)[1];
  assert.match(idea,/Made-up example/);
  assert.match(idea,/3 of 10 known visitors never chose Play/);
  assert.match(idea,/95% interval 10\.8%–60\.3%/);
  assert.match(idea,/10 measured new visits/);
  assert.match(idea,/Wait for more visits/);
  assert.match(idea,/95% interval 6\.3%–54\.7%/);
  const file = join(dir,'plan.json');
  writeFileSync(file,JSON.stringify({kind:'players',total:1,stages:{arrived:{reached:1}}}));
  assert.match(cli('report',file,'--out','-'), /Of 1 measured new visitor\./);
  const rows = join(dir,'made-up.NDJSON');
  const row = JSON.stringify({kind:'players', new:true, arrived:0});
  writeFileSync(rows,row);
  assert.match(cli('report',rows,'--out','-'), /Of 1 measured new visitor\./);
  writeFileSync(rows,row+'\r\n'+row+'\r\n');
  assert.match(cli('report',rows,'--out','-'), /Of 2 measured new visitors\./);
  const list = join(dir,'made-up.json');
  writeFileSync(list,'\uFEFF['+row+','+row+']');
  assert.match(cli('report',list,'--out','-'), /Of 2 measured new visitors\./);
  writeFileSync(list,'{"unexpected":true}');
  assert.throws(() => cli('report',list,'--out','-'), /Check the visits/);
  assert.match(cli('size','10','20'), /3841/);
  assert.throws(() => cli('size','15','20','--out',file), /EEXIST/);
  const fixed = join(dir,'fixed.json');
  cli('size','15','20','--out',fixed);
  const p = JSON.parse(readFileSync(fixed));
  const verdict = join(dir,'verdict.json');
  assert.equal(JSON.parse(cli('compare',fixed,'--out',verdict)).verdict,'too early');
  assert.throws(() => readFileSync(verdict), /ENOENT/);
  p.days = [day(arm(100,50,2450),arm(300,50,2500))];
  writeFileSync(file, JSON.stringify(p));
  const win = JSON.parse(cli('compare',file));
  assert.equal(win.verdict,'keep it');
  assert.equal(win.main.total,4950);
  cli('compare',file,'--out',verdict);
  assert.deepEqual(JSON.parse(readFileSync(verdict)),win);
  assert.throws(() => cli('compare',file,'--out',verdict), /EEXIST/);
});

test('measured visits without any confirmed new arrivals explain the empty results', () => {
  const counts = countVisits([visit({new:false}),visit({new:null})]);
  const html = report({counts});
  assert.match(html,/No confirmed new visits/);
  assert.match(html,/Of 2 measured visits, none was identified as new/);
  assert.doesNotMatch(report({counts:countVisits([])}), /No confirmed new visits/);
  assert.doesNotMatch(report({counts:countVisits([visit({new:true})])}), /No confirmed new visits/);
});

test('a visits file can declare a short game and supply separate page coverage', t => {
  const dir = mkdtempSync(join(tmpdir(),'short-game-'));
  t.after(()=>rmSync(dir,{force:true,recursive:true}));
  const source = join(dir,'visits.jsonl'), details = join(dir,'details.json');
  const run = (...args) => execFileSync(process.execPath,['bin/first-tap.mjs','report',source,'--out','-',...args],
    { encoding:'utf8', stdio:['ignore','pipe','pipe'] });
  const settings = data => {
    writeFileSync(details,JSON.stringify(data));
    return run('--details',details);
  };
  const rows = [
    visit({active:true,seconds:4.2,completed:true,replayed:true}),
    visit({active:true,seconds:2,completed:false,replayed:false}),
  ];
  writeFileSync(source,rows.map(row=>JSON.stringify(row)).join('\n'));
  const open = run();
  assert.match(open,/New visitors reaching 15s/);
  assert.match(open,/Page views<\/th><td>Unknown/);
  assert.match(open,/Measured<\/th><td>2/);
  assert.match(open,/Not measured<\/th><td>Unknown/);
  assert.match(open,/Completed/);
  assert.match(open,/Chose to replay/);
  const short = run('--short-before','15');
  assert.equal(short,settings({shortBefore:15}));
  assert.match(short,/Finished after starting/);
  assert.match(short,/1 of 2 known · 0 unknown/);
  assert.match(short,/5 seconds/);
  assert.match(short,/Completed/);
  assert.match(short,/Chose to replay/);
  assert.doesNotMatch(short,/15 seconds|60 seconds|reaching 15s/);
  assert.doesNotMatch(run('--short-before','5'),/Long gaps between actions|5 seconds/);
  const known = settings({shortBefore:60,seen:5});
  assert.match(known,/15 seconds/);
  assert.doesNotMatch(known,/60 seconds/);
  assert.match(known,/Page views<\/th><td>5/);
  assert.match(known,/Not measured<\/th><td>3/);
  assert.match(settings({seen:2}),/Not measured<\/th><td>0/);
  assert.throws(()=>settings({seen:1}),/page views/i);
  assert.throws(()=>settings({shortBefore:'5'}),/shortBefore/);
  assert.throws(()=>run('--short-before','7'),/short-before/);
});

test('reports explain sampling uncertainty separately from missing results', () => {
  function view(total,reached,unknown) {
    const counts = {kind:'players', total, stages:{s15:{reached,unknown}}};
    return report({counts,suggestion:'Consider changing the instructions.'});
  }
  const one = view(1,1,0);
  assert.match(one,/The 95% interval shows which rates are plausible for similar visitors/);
  assert.match(one,/20\.7%–100%/);
  assert.doesNotMatch(one,/Possible |100%–100%|0%–0%|Made-up example/);
  assert.match(one,/1 measured new visit\./);
  assert.match(one,/Wait for more visits/);
  const some = view(100,40,10);
  assert.match(some,/If all unknown visits fell short, the share is 40%. If they reached this step, 50%/);
  assert.doesNotMatch(some,/Wait for more visits/);
  const all = view(2,0,2);
  assert.match(all,/0 of 0 known · 2 unknown/);
  assert.match(all,/No outcomes are known/);
  assert.match(all,/If all unknown visits fell short, the share is 0%. If they reached this step, 100%/);
  assert.doesNotMatch(all,/95% interval Unknown/);
  assert.doesNotMatch(view(0,0,0),/If all unknown|If the unknown/);
});

test('a quick solved practice puzzle still shows completion, replay and the time checkpoints', () => {
  const rows = countVisits([visit({active:1, seconds:4, completed:true, replayed:true})]);
  const html = report({title:'Made-up puzzle',counts:rows});
  assert.match(html,/Finished after starting/);
  assert.match(html,/Chose to replay/);
  assert.match(html,/15 seconds/);
  assert.match(html,/60 seconds/);
  assert.doesNotMatch(html,/for a short game/i);
});
