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

function linkGaps(rows) {
  const groups = Object.groupBy(rows, r => JSON.stringify([r.day, r.variant, r.screen, r.source]));
  const gaps = Object.values(groups).map(r => missing(r));
  return {
    unjoined: gaps.reduce((n, g) => n + g.unjoined, 0),
    unsupported: gaps.reduce((n, g) => n + g.unsupported, 0),
  };
}

function matureRows(rows, now) {
  // Whole arrival dates only. Allow the first play to start after arrival.
  return rows.filter(r => Date.parse(r.day) + 9 * day <= now);
}

export function counts(rows, now = Date.now()) {
  const first = rows.filter(r => r.fresh === 'new');
  const n = key => sum(first, key);
  const total = n('arrived'), measured = sum(rows, 'arrived'), seen = sum(rows, 'seen');
  const { unjoined, unsupported } = linkGaps(first);
  const actions = keyed(['play','other','scroll','empty'], key => n('action-' + key));
  const acted = Object.values(actions).reduce((x, y) => x + y, 0);
  actions.none = Math.max(0, total - acted);
  const status = keyed(Object.keys(stages), key => {
    const reached = key === 'action' ? acted : n(key);
    const unknown = key === 'pageLoaded' ? unjoined
      : ['loaded','input','control','active', ...marks].includes(key) ? unjoined + unsupported : 0;
    return { reached, unknown: Math.max(0, Math.min(total - reached, unknown)) };
  });
  const mature = matureRows(first, now);
  const back = sum(mature, 'returned');
  return {
    kind: 'players', total, seen: seen >= measured ? seen : null, measured, returning: sum(rows.filter(r => r.fresh === 'returning'), 'arrived'),
    newUnknown: sum(rows.filter(r => r.fresh === 'unknown'), 'arrived'), actions, stages: status,
    waits: keyed(timed.filter(k => k !== 'arrived'), k => histogram(first, k)),
    scrolled: { reached: n('scrolled'), unknown: 0 },
    afterStart: keyed(marks, key => ({ reached: n(key), unknown: 0 })),
    heldBack: keyed(marks, key => n('u' + key.slice(1)) >= n(key) ? n('u' + key.slice(1)) - n(key) : null),
    capUnknown: Math.max(0, ...marks.map(key => n(key) - n('u' + key.slice(1)))),
    returned: { reached: back, unknown: n('active') - sum(mature, 'active') },
    unjoined, unsupported,
  };
}

function byWay(rows) {
  const groups = Object.groupBy(rows.filter(r => r.kind !== 'seen'), r => [r.source, r.variant, r.screen, r.fresh].join(' · '));
  const steps = ['arrived','usable','found','play','pageLoaded','loaded','input','control','active',...marks];
  return {
    kind:'players', title:'Where each way in stops',
    note:'Each row is a way in, landing version, screen and first-visit status. Counts are signals received. A lost link can hide all game stages. A loaded frame without a game signal can hide play. Late permission hides earlier actions.',
    headers:['Path', ...steps.map(k => stages[k]), 'Lost link', 'No signal', 'Late permission'],
    rows:Object.entries(groups).map(([label, data]) => {
      const { unjoined, unsupported } = linkGaps(data);
      return [label, ...steps.map(k => sum(data, k)), unjoined, unsupported, sum(data, 'late')];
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
        r.unknown, span(r.range), r.reliable ? '' : 'Unreliable']);
    }
  }
  return { kind:'players', title:'Who returned after active play?', note:'New active players who opened another game 12 hours to 7 days later in the same browser. Allow a day for play to start and a week of follow-up after the whole arrival day closes. Younger groups are unknown. A difference need not be caused by playing longer.',
    headers:['First visit', 'Back / known','Share','95% interval','Unknown','Possible range','Caution'], rows:groups };
}

export function liveReport({ rows, enrollment, requests, returns, since, last }, now = Date.now()) {
  const c = counts(rows, now);
  const tables = [
    { kind:'players', title:'What can be counted?',
      note:'The server sees whole days including scanners. First Tap may have started part way through the first day. A reload with permission can reuse a visit for 30 minutes. Without permission the page keeps no visit token, so a reload can count again. Missing signals are estimates from daily totals. A group with no recorded arrivals gives no reliable rate.',
      headers:['Stage','Count'], rows:[
        ['Server requests', requests ?? 'Unknown'], ['Page seen', sum(rows,'seen')], ['Measured', c.measured],
        ['Allowed later', sum(rows,'late')], ['New, link lost after Play', c.unjoined], ['New, frame without signal', c.unsupported],
      ] },
    byWay(rows), byMark(rows, now), returnTable(date(now), returns, true),
  ];
  if (enrollment.length) tables.unshift({
    kind:'players', title:'Split test · enrollment only', note:'Both groups contribute to the overall path. Results by version stay hidden until the planned day closes.',
    headers:['UTC arrival day', 'A', 'B'], rows: [...new Set(enrollment.map(r => r.day))].sort().map(d =>
      [d, ...['a','b'].map(arm => sum(enrollment.filter(r => r.day === d && r.arm === arm),'enrolled'))]),
  });
  return { title:'Grand Torque · First Tap', subtitle:`${since} to ${last} UTC. ${last === date(now) ? 'Today is still open. ' : ''}New visitors on both landing versions. Game waits start at Play.`,
    counts:c, tables };
}

const filter = "landing = 'grand-torque'";
const enroll = `select day, arm, kind, sum(count) as count from first_tap_daily
  where ${filter} and fresh = 'new' and kind = 'enrolled' and arm in ('a','b')`;

// No arm-level outcome is even queried before both sides reach the target
// on a closed day. A single saved input freezes the read against late writes.
export function freeze(plan, query, today = date(Date.now())) {
  const start = date(Date.parse(plan.start)), target = checkCount(plan.size);
  if (!plan.start.startsWith(start) || plan.landing !== 'grand-torque' || !['arrived','play'].includes(plan.from)
    || !target || Date.parse(today) - Date.parse(start) > 89 * day) throw Error('Check the frozen design and 90-day retention.');
  const input = { kind:'players', target, from:plan.from, start, days:[] };
  const daily = query(`${enroll} and day >= '${start}' and day < '${today}' group by day, arm, kind`);
  for (let at = Date.parse(start); at < Date.parse(today); at += day) {
    const d = date(at);
    input.days.push({ day:d, ...keyed(['a','b'], arm => ({total:sum(daily.filter(r => r.day === d && r.arm === arm), 'enrolled')})) });
  }
  const result = compare(input, today);
  if (result.verdict === 'too early') return { result };
  input.days = input.days.filter(r => r.day <= result.through);
  if (result.verdict === 'uneven split') return { input, result };
  const outcomes = query(`select day, arm, kind, sum(count) as count from first_tap_daily
    where ${filter} and day between '${start}' and '${result.through}' and fresh = 'new'
    and (kind = 'eligible' or (arm in ('a','b') and kind in ('enrolled','play','joined','pageLoaded','signal','s5','s15','s60')))
    group by day, arm, kind`);
  for (const r of input.days) {
    const data = outcomes.filter(x => x.day === r.day);
    r.seen = sum(data,'eligible');
    for (const key of ['a','b']) {
      const arm = data.filter(x => x.arm === key);
      const total = r[key].total;
      if (sum(arm,'enrolled') !== total) throw Error('Enrollment changed during the read. Try again after counters settle.');
      const { unjoined, unsupported } = missing(arm, plan.from === 'play' ? total : sum(arm, 'play'));
      for (const mark of marks) {
        const reached = sum(arm,mark);
        r[key][mark] = { reached, unknown: Math.min(total - reached, unjoined + unsupported) };
      }
    }
  }
  return { input, result:compare(input,today) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options:{ days:{type:'string'}, closed:{type:'boolean'}, read:{type:'string'} } });
  if (values.read) {
    const file = path.join(out,'compare.json');
    if (existsSync(file)) throw Error('Already read. Use node bin/first-tap.mjs compare ' + file);
    const plan = JSON.parse(readFileSync(values.read, 'utf8'));
    const { input, result } = freeze(plan, read);
    if (input) save('compare.json', input, {flag:'wx'});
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
    const lab = path.join(out, 'lab/table.json');
    if (existsSync(lab)) {
      const table = JSON.parse(readFileSync(lab, 'utf8'));
      if (table.kind !== 'automated') throw Error('Keep the automated run separate.');
      view.tables.push(table);
    }
    save('live.json', view);
    save('live.html', report(view));
    console.log(path.join(out,'live.html'));
    console.log('New visits', view.counts.total, ' · Enrollment', JSON.stringify({ a:sum(data.enrollment.filter(r => r.arm === 'a'),'enrolled'),
      b:sum(data.enrollment.filter(r => r.arm === 'b'),'enrolled') }));
  }
}
