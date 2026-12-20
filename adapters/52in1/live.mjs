#!/usr/bin/env node
// The ordinary read has no test-arm column in its outcomes, even in private files.
// node adapters/52in1/live.mjs [--days 28] [--closed]
// node adapters/52in1/live.mjs --read private/52in1/test.json
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { marks, stages, timed } from '../../src/counts.js';
import { compare } from '../../src/compare.js';
import { checkCount, share } from '../../src/stats.js';
import { report } from '../../src/report.js';
import { predictionTable } from '../../src/prediction-report.js';
import { volunteerTables, readResponses } from '../../src/volunteer.js';
import { review } from '../../src/promise.js';
import { closed, date, day, out, pct, read, save, span } from './hub.js';
import { returnTable, returnsSql } from './baseline.mjs';

const keyed = (keys, fn) => Object.fromEntries(keys.map(key => [key, fn(key)]));
function sum(rows, kind) {
  return rows.reduce((n, r) => r.kind === kind ? n + checkCount(r.count) : n, 0);
}

function histogram(rows, kind) {
  const bins = rows.filter(r => r.kind === kind).sort((a, b) => a.ms - b.ms);
  const n = sum(bins, kind);
  function at(p) {
    let rank = Math.ceil(n * p);
    for (const r of bins) if ((rank -= r.count) <= 0) return r.ms / 1000;
    return null;
  }
  return { n, median: at(.5), p75: at(.75) };
}

// Separate totals can only estimate how many loaded frames lacked a signal.
// Work in the smallest available groups before pooling them. Where a later
// milestone proves the join, a lost earlier request must not erase it.
function missing(rows, plays = sum(rows, 'play')) {
  const joined = Math.max(sum(rows, 'joined'), sum(rows, 'pageLoaded'), sum(rows, 'signal'));
  const unjoined = Math.max(0, plays - joined);
  const unsupported = Math.max(0, sum(rows, 'pageLoaded') - sum(rows, 'signal'));
  return { unjoined, unsupported };
}

const cohorts = rows => Object.values(Object.groupBy(rows, r => JSON.stringify([r.day, r.variant, r.screen, r.source])));
function linkGaps(rows) {
  const gaps = cohorts(rows).map(r => missing(r));
  return {
    unjoined: gaps.reduce((n, g) => n + g.unjoined, 0),
    unsupported: gaps.reduce((n, g) => n + g.unsupported, 0),
  };
}

// The packets for an arrival, action, mark and return can arrive out of
// order. Never manufacture a denominator from later signals or silently
// turn the extra signals into misses. Keep the raw row in the path table.
function settled(group) {
  const n = key => sum(group, key);
  const total = n('arrived'), active = n('active'), back = n('returned');
  const actions = ['play','other','scroll','empty'].reduce((v, k) => v + n('action-' + k), 0);
  if (actions > total || n('scrolled') > n('usable') || back > active) return false;
  if (n('enrolled') + n('unassigned') > n('eligible') || n('missed-arm') > n('enrolled')) return false;
  if ([...Object.keys(stages), 'eligible', 'joined', 'signal'].some(k => n(k) > total)) return false;
  for (const mark of marks) {
    const hit = n(mark), returned = n('back' + mark.slice(1));
    if (hit > active || n('u' + mark.slice(1)) > active || returned > back || returned > hit || back - returned > active - hit) return false;
  }
  return true;
}

function matureRows(rows, now) {
  // Whole arrival dates only. Allow the first play to start after arrival.
  return rows.filter(r => Date.parse(r.day) + 9 * day <= now);
}

function reconcile(rows) {
  const groups = cohorts(rows.filter(r => r.fresh === 'new'));
  const { true: ready = [], false: pending = [] } = Object.groupBy(groups, settled);
  return { first: ready.flat(), unsettled: pending.length, uncertain: sum(pending.flat(), 'arrived') };
}

export function counts(rows, now = Date.now(), { first, unsettled, uncertain } = reconcile(rows)) {
  const n = key => sum(first, key);
  const total = n('arrived') + uncertain, measured = sum(rows, 'arrived'), seen = sum(rows, 'seen');
  const { unjoined, unsupported } = linkGaps(first);
  const actions = keyed(['play','other','scroll','empty'], key => n('action-' + key));
  const acted = Object.values(actions).reduce((x, y) => x + y, 0);
  actions.none = n('arrived') - acted;
  const status = keyed(Object.keys(stages), key => {
    if (key === 'arrived') return { reached:total, unknown:0 };
    const reached = key === 'action' ? acted : n(key);
    const unknown = key === 'pageLoaded' ? unjoined
      : ['loaded','input','control','active', ...marks].includes(key) ? unjoined + unsupported : 0;
    return { reached, unknown: Math.min(total - reached, unknown + uncertain) };
  });
  const mature = matureRows(first, now);
  const back = sum(mature, 'returned');
  return {
    kind: 'players', total, seen: seen >= measured ? seen : null, measured, returning: sum(rows.filter(r => r.fresh === 'returning'), 'arrived'),
    newUnknown: sum(rows.filter(r => r.fresh === 'unknown'), 'arrived'), actions, stages: status,
    // The first deployment stored a flag for arrival. A zero there
    // means timing wasn't collected, never an instant page load.
    waits: keyed(timed, k => histogram(k === 'arrived' ? first.filter(r => r.ms > 0) : first, k)),
    scrolled: { reached: n('scrolled'), unknown: 0 },
    afterStart: keyed(marks, key => ({ reached: n(key), unknown: 0 })),
    heldBack: keyed(marks, key => n('u' + key.slice(1)) >= n(key) ? n('u' + key.slice(1)) - n(key) : null),
    capUnknown: Math.max(0, ...marks.map(key => n(key) - n('u' + key.slice(1)))),
    returned: { reached: back, unknown: n('active') - sum(mature, 'active') },
    unjoined, unsupported, unsettled, uncertain,
  };
}

function byWay(rows) {
  const groups = Object.groupBy(rows.filter(r => r.kind !== 'seen'), r => [r.source, r.variant, r.screen, r.fresh].join(' · '));
  const steps = ['arrived','usable','found','play','pageLoaded','loaded','input','control','active',...marks];
  return {
    kind:'players', title:'Where each way in stops',
    note:'Each row is a way in, landing version, screen and first-visit status. No join can mean an exit during startup or a lost link. The totals cannot distinguish them. A loaded frame without a game signal can hide play. Late permission hides earlier actions.',
    headers:['Path', ...steps.map(k => stages[k]), 'No join', 'No signal', 'Late permission', 'Days to check'],
    rows:Object.entries(groups).map(([label, data]) => {
      const { unjoined, unsupported } = linkGaps(data);
      return [label, ...steps.map(k => sum(data, k)), unjoined, unsupported, sum(data, 'late'),
        cohorts(data).filter(group => !settled(group)).map(group => group[0].day).join(', ') || '—'];
    }).sort((a,b) => b[1] - a[1]),
  };
}

function byMark(rows, now) {
  const all = rows.filter(r => r.fresh === 'new');
  const ready = matureRows(all, now);
  const groups = [];
  for (const s of [15,60]) {
    for (const above of [true,false]) {
      const n = (data, hit, base) => above ? sum(data, hit) : sum(data, base) - sum(data, hit);
      const total = n(all, 's' + s, 'active');
      const r = share(n(ready, 'back' + s, 'returned'), total, total - n(ready, 's' + s, 'active'));
      groups.push([(above ? 'At least ' : 'Below ') + s + ' s', r.reached + ' / ' + r.known, pct(r.rate), span(r.interval),
        r.unknown, r.unknown ? r.range.map(pct).join(' / ') : '—', r.reliable ? '' : 'Unreliable']);
    }
  }
  return { kind:'players', title:'Who returned after active play?', note:'New active players who opened another game 12 hours to 7 days later in the same browser. Allow a day for play to start and a week of follow-up after the whole arrival day closes. Younger groups are unknown. A difference need not be caused by playing longer.',
    headers:['First visit', 'Back / known','Share','95% interval','Unknown','If unknowns stayed away / returned','Caution'], rows:groups };
}

export function liveReport({ rows, enrollment, requests, returns, since, last }, now = Date.now()) {
  const checked = reconcile(rows);
  const c = counts(rows, now, checked);
  const tables = [
    { kind:'players', title:'What can be counted?',
      note:'The server sees whole days including scanners. First Tap may have started part way through the first day. A reload with permission can reuse a visit for 30 minutes. Without permission the page keeps no visit token, so a reload can count again. Missing signals are estimates from daily totals. A group with no recorded arrivals gives no reliable rate.',
      headers:['Stage','Count'], rows:[
        ['Server requests', requests ?? 'Unknown'], ['Page seen', sum(rows,'seen')], ['Measured', c.measured],
        ['Allowed later', sum(rows,'late')], ['New, no join after Play', c.unjoined], ['New, frame without signal', c.unsupported],
      ] },
    byWay(rows), byMark(checked.first, now), returnTable(date(now), returns, true),
  ];
  if (c.unsettled) tables.unshift({
    kind:'players', title:'Some counts have arrived out of order',
    note:'More signals arrived than the earlier counts allow. Check the dates in the path table. Those groups keep their recorded arrivals but their later stages are unknown. Waits and return groups use only consistent counts. Refresh after the signals settle.',
    headers:['Groups to check', 'Recorded new arrivals in those groups'], rows:[[c.unsettled, c.uncertain]],
  });
  const quality = rows.filter(r => r.fresh === 'new' && ['eligible','unassigned','missed-arm'].includes(r.kind));
  if (quality.length) tables.unshift({
    kind:'players', title:'Split test · delivery',
    note:'In the test comparison, a Play without an assignment counts as unknown in the landing share. If a different version opened, the visit still counts in the assigned group.',
    headers:['UTC arrival day', 'Eligible arrivals', 'Play without assignment', 'Different version opened'],
    rows:[...new Set(quality.map(r => r.day))].sort().map(d => {
      const group = quality.filter(r => r.day === d);
      return [d, sum(group,'eligible'), sum(group,'unassigned'), sum(group,'missed-arm')];
    }),
  });
  if (enrollment.length) tables.unshift({
    kind:'players', title:'Split test · enrollment only', note:'Both groups contribute to the overall path. Results by version stay hidden until the first qualifying arrival day and its full day for late counters have closed.',
    headers:['UTC arrival day', 'A', 'B'], rows: [...new Set(enrollment.map(r => r.day))].sort().map(d =>
      [d, ...['a','b'].map(arm => sum(enrollment.filter(r => r.day === d && r.arm === arm),'enrolled'))]),
  });
  return { title:'Grand Torque · First Tap', subtitle:`${since} to ${last} UTC. ${last === date(now) ? 'Today is still open. ' : ''}New visitors on both landing versions. Game waits start at Play.`,
    counts:c, tables };
}

const filter = "landing = 'grand-torque'";
const enroll = `select day, arm, kind, sum(count) as count from first_tap_daily
  where ${filter} and fresh = 'new' and kind = 'enrolled' and arm in ('a','b')`;

// A lost Play on one path must not let its later marks borrow another
// path's denominator. Keep every assignment. Never identify the arm,
// show a result or write a decision file when the counters cannot fit.
function checkedMarks(rows, from) {
  const result = keyed(marks, () => ({reached:0,unknown:0}));
  for (const group of cohorts(rows)) {
    const n = kind => sum(group,kind);
    const fail = kind => { throw Error('Check ' + kind + ' on ' + group[0].day + '. The counters cannot be reconciled.'); };
    const plays = n('play'), assigned = n('enrolled');
    if (plays > assigned || (from === 'play' && plays !== assigned)) fail('Play and enrollment');
    for (const kind of ['joined','pageLoaded','signal','loaded','input','control','active',...marks]) {
      if (n(kind) > plays) fail(kind + ' and Play');
    }
    // The follow-up compares these disjoint groups. If a counter was
    // dropped, do not invent the missing hits or freeze a negative band.
    if (n('s15') > n('active')) fail('s15 and active');
    if (n('s60') > n('s15')) fail('s60 and s15');
    const {unjoined,unsupported} = missing(group,plays);
    for (const mark of marks) {
      const hit = n(mark);
      result[mark].reached += hit;
      result[mark].unknown += Math.min(plays - hit, unjoined + unsupported);
    }
  }
  return result;
}

// A visit's non-return counters belong to its arrival date and the hub
// accepts them through the following UTC day. That day cannot contribute
// outcomes yet. Keep the first qualifying cohort, just read it later.
export function freeze(plan, query, now = Date.now()) {
  const today = date(new Date(now).getTime());
  const settling = date(Date.parse(today) - day);
  const start = date(Date.parse(plan.start)), target = checkCount(plan.size);
  if (!plan.start.startsWith(start) || plan.landing !== 'grand-torque' || !['arrived','play'].includes(plan.from)
    || !target || Date.parse(today) - Date.parse(start) > 89 * day) throw Error('Check the frozen design and 90-day retention.');
  const input = { kind:'players', target, from:plan.from, start, days:[] };
  // Check delivery and the page denominator without reading any outcomes.
  // Only enrollment is split by arm. The other counters remain pooled.
  const daily = query(`select day, case when kind = 'enrolled' then arm else '-' end as arm, kind, sum(count) as count
    from first_tap_daily where ${filter} and fresh = 'new' and day >= '${start}' and day < '${today}'
    and ((kind = 'enrolled' and arm in ('a','b')) or kind in ('eligible','unassigned','missed-arm'))
    group by day, 2, kind`);
  for (let at = Date.parse(start); at < Date.parse(today); at += day) {
    const d = date(at);
    const data = daily.filter(r => r.day === d);
    input.days.push({ day:d, seen:sum(data, 'eligible'), unassigned:sum(data, 'unassigned'), missedArm:sum(data, 'missed-arm'),
      ...keyed(['a','b'], arm => ({total:sum(data.filter(r => r.arm === arm), 'enrolled')})) });
  }
  const result = compare(input, settling);
  if (result.verdict === 'too early') {
    const pending = input.days.at(-1);
    if (pending && ['a','b'].every(key => result.totals[key] + pending[key].total >= target)) {
      result.settling = settling;
      result.ready = date(Date.parse(today) + day);
    }
    return {result};
  }
  input.days = input.days.filter(r => r.day <= result.through);
  if (result.verdict === 'uneven split') return { input, result };
  const detail = 'day, arm, variant, screen, source, kind, ms';
  const outcomes = query(`select ${detail}, sum(count) as count from first_tap_daily
    where ${filter} and day between '${start}' and '${result.through}' and fresh = 'new'
    and arm in ('a','b') and kind in ('enrolled','play','joined','pageLoaded','signal','loaded','input','control','active',
      's5','s15','s60','u5','u15','u60','missed-arm','reopened')
    group by ${detail} order by ${detail}`);
  for (const r of input.days) {
    const data = outcomes.filter(x => x.day === r.day);
    for (const key of ['a','b']) {
      const arm = data.filter(x => x.arm === key);
      const total = r[key].total;
      if (sum(arm,'enrolled') !== total) throw Error('Enrollment changed on ' + r.day + ' during the read. Check the counters.');
      Object.assign(r[key],checkedMarks(arm,plan.from));
    }
  }
  return { input, result:compare(input,settling), diagnostics:{ start, through:result.through, rows:outcomes } };
}

// Only the gated outcome read provides these anonymous counters. Group
// them for investigation after the verdict. Never test these groups again.
export function diagnosticReport({start,through,rows}) {
  const groups = Object.groupBy(rows,r=>[r.arm.toUpperCase(),r.source,r.screen,r.variant].join(' · '));
  const seconds = value => value == null ? 'Unknown' : value.toFixed(1) + ' s';
  const steps = ['enrolled','play','pageLoaded','loaded','input','control','active',...marks];
  const counts = [], waits = [], delivery = [], gaps = [];
  for (const arm of ['a','b']) {
    const data = rows.filter(r => r.arm === arm), label = arm.toUpperCase();
    const parts = cohorts(data);
    delivery.push([label,sum(data,'enrolled'),sum(data,'missed-arm'),sum(data,'reopened')]);
    for (const mark of marks) {
      const uncapped = 'u' + mark.slice(1);
      let gap = null, uncertain = 0, conflicts = 0;
      for (const group of parts) {
        const players = sum(group,'active'), hit = sum(group,mark), raw = sum(group,uncapped);
        // Separate sends can be lost. An impossible pair cannot cancel a
        // gap on another path. A ten-second cap cannot affect the five-second mark.
        if (hit > players || raw > players || raw < hit || (mark === 's5' && raw !== hit)) {
          conflicts++;
          uncertain += Math.max(0,players - hit);
        } else if (players) gap = (gap ?? 0) + raw - hit;
      }
      gaps.push([label,stages[mark],sum(data,'active'),sum(data,mark),sum(data,uncapped),gap,uncertain,conflicts]);
    }
  }
  for (const [label,data] of Object.entries(groups)) {
    const {unjoined,unsupported} = linkGaps(data);
    const plays = sum(data,'play');
    counts.push([label,...steps.map(k=>sum(data,k)),unjoined,unsupported]);
    for (const key of ['pageLoaded','loaded','input','control','active']) {
      const {n,median,p75} = histogram(data,key);
      const unknown = unjoined + (key === 'pageLoaded' ? 0 : unsupported);
      waits.push([label,stages[key],n,seconds(median),seconds(p75),plays,Math.min(unknown,Math.max(0,plays-n))]);
    }
  }
  return {
    title:'Grand Torque · Inside the first race',
    subtitle:`${start} to ${through} UTC. These counts can suggest a next test. Only the original whole-group comparison decides the result.`,
    tables:[
      {kind:'players',title:'Signals by assignment, source, screen and landing version',
        note:'B changes the whole opening. The menu, camera, weather and pit service changed together. A difference cannot tell us which part mattered. No join can mean an exit or a lost link.',
        headers:['Group','Assigned',...steps.slice(1).map(k=>stages[k]),'No join','No game signal'],rows:counts},
      {kind:'players',title:'Waits from Play',
        note:'Times are for people who reached each stage. Missing links and missing game signals give an estimate of unknown outcomes.',
        headers:['Group','Stage','Timed','Median','3 in 4','Play presses','Unknown'],rows:waits},
      {kind:'players',title:'Which start opened?',
        note:'Count visits that opened the other start first separately from visits that switched after opening the assigned start. Count each once. We began recording later switches during the test, so that count is a lower bound. Keep each visit in its assigned group.',
        headers:['Assignment','Assigned','Other start first','Later switches recorded'],rows:delivery},
      {kind:'players',title:'The ten-second gap cap by assignment',
        note:'Each group has the same day, source, screen and landing version. The apparent gap counts extra marks without the cap where the counters agree. Lost signals can also cause a gap. For groups to check, the unknown count includes active players without that recorded mark under the cap. These figures cannot change the verdict.',
        headers:['Assignment','Mark','Active','Capped','Uncapped','Apparent gap','Unknown','Groups to check'],rows:gaps},
    ],
  };
}

// The owner can refresh the whole report without asking a model again.
// Keep free text in the dedicated volunteer report, never in a second file.
export function addEvidence(view, dir, now) {
  const data = file => {
    const at = path.join(dir,file);
    if (existsSync(at)) return JSON.parse(readFileSync(at,'utf8'));
  };
  for (const file of ['lab/table.json', 'rain-lab/table.json']) {
    const lab = data(file);
    if (!lab) continue;
    if (lab.kind !== 'automated') throw Error('Keep the automated run separate.');
    view.tables.push(lab);
  }
  const audit = data('audit.json');
  if (audit) {
    const {routes} = review(audit);
    view.tables.push({
      kind:'automated', title:'The promise on a phone',
      note:'A human review of the automated pictures. See promise.html for the pictures and reasons. A mismatch cannot tell us why anyone stopped.',
      headers:['Way in','Kept','Partly kept','Broken','Next step'],
      rows:routes.map(r => [r.channel+' · '+r.title,...['kept','partly kept','broken'].map(v => r.handovers.filter(h => h.verdict === v).length),r.next]),
    });
  }
  const study = data('study.json'), predictions = data('predictions.json');
  if (study && predictions) {
    view.tables.push(predictionTable(study,predictions));
    const people = readResponses(study,dir,now);
    const [,pairs,scores] = volunteerTables(study,predictions,people);
    view.tables.push(pairs,scores);
  }
  if (data('test.json')) view.suggestion = 'Keep both starts running until the fixed sample closes. The test opens the rainy cockpit directly after Play. Check delivery here. Use the frozen comparison for a decision.';
  return view;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options:{ days:{type:'string'}, closed:{type:'boolean'}, read:{type:'string'} } });
  if (values.read) {
    const file = path.join(out,'compare.json');
    if (existsSync(file)) throw Error('Already read. Use node bin/first-tap.mjs compare ' + file);
    const plan = JSON.parse(readFileSync(values.read, 'utf8'));
    const { input, result, diagnostics } = freeze(plan, read);
    if (input) save('compare.json', input, {flag:'wx'});
    if (diagnostics) {
      save('diagnostics.json', diagnostics, {flag:'wx'});
      save('diagnostics.html', report(diagnosticReport(diagnostics)));
    }
    console.log(JSON.stringify(result, null, 2));
  } else {
    const now = Date.now(), { since, until, last } = closed(Number(values.days ?? 28), now);
    const end = values.closed ? last : until;
    const dates = `day between '${since}' and '${end}'`;
    const fields = 'day, variant, source, screen, fresh, kind, ms';
    const rows = read(`select ${fields}, sum(count) as count from first_tap_daily where ${filter} and ${dates} group by ${fields}`);
    const first = rows.map(r => r.day).sort()[0];
    const data = {
      since:first ?? since, last:end, rows,
      enrollment: read(`${enroll} and ${dates} group by day, arm, kind`),
      requests: first && read(`select sum(count) as n from landing_daily where ${filter} and event = 'arrive'
        and day between '${date(Date.parse(first))}' and '${end}'`)[0]?.n,
      returns: read(returnsSql(until, true)),
    };
    const view = liveReport(data, now);
    addEvidence(view, out, now);
    save('live.json', view);
    save('live.html', report(view));
    console.log(path.join(out,'live.html'));
    console.log('New visits', view.counts.total, ' · Enrollment', JSON.stringify({ a:sum(data.enrollment.filter(r => r.arm === 'a'),'enrolled'),
      b:sum(data.enrollment.filter(r => r.arm === 'b'),'enrolled') }));
  }
}
