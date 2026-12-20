#!/usr/bin/env node
// Keep the original comparison frozen. Only its two assigned groups can
// enter this later read. No per-player records or new game outcomes.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compare } from '../../src/compare.js';
import { checkCount, share, wilson } from '../../src/stats.js';
import { report } from '../../src/report.js';
import { date, day, out, pct, read, save, span } from './hub.js';

const arms = ['a','b'];
const levels = [15,60];
const points = p => p == null ? 'Unknown' : (p > 0 ? '+' : '') + (100 * p).toFixed(2);
const empty = () => ({ total:0, reached:0, unknown:0 });
function add(group, total, reached, unknown = 0) {
  group.total += checkCount(total);
  group.reached += checkCount(reached);
  group.unknown += checkCount(unknown);
}

// For a randomized comparison the denominator is everyone assigned, even
// if a different start opened. Estimate the recorded return rate. Also
// show how many could have returned without a working link to the game.
function rate({ reached, total, unknown }) {
  const { range, reliable } = share(reached, total, unknown);
  return { reached, total, unknown, range, reliable, rate:total ? reached / total : null, interval:wilson(reached,total) };
}

function contrast(label, left, right) {
  const a = rate(left), b = rate(right);
  const result = { label, a, b, delta:null, interval:null, finding:'Too few to tell' };
  if (!a.total || !b.total) return result;
  // Newcombe's independent difference from the two Wilson bounds.
  result.delta = b.rate - a.rate;
  result.interval = [
    result.delta - Math.hypot(b.rate - b.interval[0], a.interval[1] - a.rate),
    result.delta + Math.hypot(b.interval[1] - b.rate, a.rate - a.interval[0]),
  ];
  if (a.reliable && b.reliable) {
    if (result.interval[0] > 0 && b.range[0] > a.range[1]) result.finding = 'More came back';
    if (result.interval[1] < 0 && b.range[1] < a.range[0]) result.finding = 'Fewer came back';
  }
  return result;
}

function tables(comparisons, unknown) {
  const rows = [];
  for (const [i, c] of comparisons.entries()) {
    const names = i < 2 ? ['A', 'B'] : ['Below', 'Reached'];
    for (const [j, group] of [c.a, c.b].entries()) {
      rows.push([c.label + ' · ' + names[j], group.reached + ' / ' + group.total, pct(group.rate),
        span(group.interval), group.unknown, group.unknown ? group.range.map(pct).join(' / ') : '—', group.total && !group.reliable ? 'Unreliable' : '']);
    }
  }
  return [
    { kind:'players', title:'Who came back more often?',
      note:'B minus A for the first two rows. Reaching a mark minus falling short for the other two. Differences and 95% Newcombe intervals are in percentage points. The first row keeps everyone in the group they drew. People who started or played longer can differ for many reasons.',
      headers:['Group', 'Difference', '95% interval', 'What we saw'],
      rows:comparisons.map(c => [c.label, points(c.delta), c.interval?.map(points).join(' to ') ?? 'Unknown', c.finding]) },
    { kind:'players', title:'Recorded returns',
      note:`Another play in the same browser from 12 hours through seven days after first active play. A lost link or signal leaves up to ${unknown} visitors outside the active groups. Recorded shares and Wilson intervals use the whole group. The range allows every unknown to have returned. Over one in five unknown makes a result unreliable.`,
      headers:['Group', 'Back / total', 'Share', '95% interval', 'Unknown', 'If unknowns stayed away / returned', 'Caution'], rows },
  ];
}

function connection(original, assigned) {
  const [low, high] = original.marks.s15.interval;
  const start = low > 0 ? 'The change raised the 15-second share.' :
    high < 0 ? 'The change lowered the 15-second share.' : 'There was no clear change at 15 seconds.';
  const back = assigned.finding === 'Too few to tell'
    ? 'There are too few returns to tell whether the change helped people come back.'
    : assigned.finding + ' in B than in A.';
  return start + ' ' + back;
}

export function followUp(frozen, query, now = Date.now()) {
  const today = date(now);
  if (frozen?.kind !== 'players' || !frozen.start || !Array.isArray(frozen.days)) throw Error('Use the frozen 52in1 comparison.');
  const original = compare(frozen, today);
  if (!original.marks) throw Error('No complete, balanced comparison. Check enrollment before follow-up.');
  const { days, start } = frozen;
  const { through } = original;
  if (days.at(-1)?.day !== through || days.some((row,i) => row.day !== date(Date.parse(start) + i * day)
    || arms.some(key => ['s5','s15','s60'].some(mark =>
      !Number.isSafeInteger(row[key][mark]?.reached) || !Number.isSafeInteger(row[key][mark]?.unknown))))) {
    throw Error('Use the complete frozen comparison through the first qualifying day.');
  }
  // The last arrival day closes, a play can begin the next day, and it
  // gets its full week. This matches the ordinary report's maturity rule.
  const ready = date(Date.parse(through) + 9 * day);
  if (Date.parse(today) - Date.parse(start) >= 90 * day) throw Error('The first day is outside 90-day retention.');
  if (today < ready) return { status:'waiting', ready };

  const rows = query(`select day, arm, kind, sum(count) as n from first_tap_daily
    where landing = 'grand-torque' and fresh = 'new' and arm in ('a','b')
      and day between '${start}' and '${through}'
      and kind in ('enrolled','active','returned','back15','back60')
    group by day, arm, kind`);
  const assigned = { a:empty(), b:empty() }, active = { a:empty(), b:empty() };
  const marks = { 15:[empty(),empty()], 60:[empty(),empty()] };
  for (const row of days) for (const arm of arms) {
    const group = rows.filter(r => r.day === row.day && r.arm === arm);
    const n = k => checkCount(group.find(r => r.kind === k)?.n ?? 0);
    const { total, s15, s60 } = row[arm];
    if (n('enrolled') !== total) throw Error('Enrollment no longer matches the frozen cohort on ' + row.day + '.');
    const played = n('active'), back = n('returned');
    // Validate each disjoint band before pooling. No day can borrow from
    // another, even when the rolled-up counts would look plausible.
    const bands = [[played,back], [s15.reached,n('back15')], [s60.reached,n('back60')], [0,0]];
    for (let i = 0; i < 3; i++) {
      const size = bands[i][0] - bands[i+1][0], returns = bands[i][1] - bands[i+1][1];
      if (played > total || returns < 0 || returns > size) throw Error('Return counters disagree on ' + row.day + '. Check missing or late signals.');
    }
    const unknown = Math.min(total - played, Math.max(s15.unknown, s60.unknown));
    add(assigned[arm], total, back, unknown);
    add(active[arm], played, back);
    for (const seconds of levels) {
      const hit = row[arm]['s' + seconds].reached, again = n('back' + seconds);
      add(marks[seconds][0], played - hit, back - again);
      add(marks[seconds][1], hit, again);
    }
  }
  const comparisons = [
    contrast('All assigned', assigned.a, assigned.b), contrast('Active players', active.a, active.b),
    ...levels.map(n => contrast(n + ' seconds', ...marks[n])),
  ];
  return {
    status:'ready', start, through, ready, originalVerdict:original.verdict, comparisons,
    title:'Grand Torque · Who came back?',
    subtitle:`New visitors assigned from ${start} through ${through} UTC. ${connection(original, comparisons[0])} The original decision stays “${original.verdict}”.`,
    tables:tables(comparisons, assigned.a.unknown + assigned.b.unknown),
    suggestion:'Treat these as follow-up questions. A player may switch browsers or clear storage. A difference among active players cannot show that playing longer made them return.',
  };
}

function main() {
  const path = join(out,'compare.json');
  if (!existsSync(path)) return console.log('Wait for the frozen comparison in private/52in1/compare.json.');
  const cache = join(out,'follow-up.json');
  const view = existsSync(cache) ? JSON.parse(readFileSync(cache,'utf8')) :
    followUp(JSON.parse(readFileSync(path,'utf8')), read);
  if (view.status === 'waiting') return console.log('Wait until ' + view.ready + ' UTC for the full return window.');
  if (!existsSync(cache)) save('follow-up.json', view, { flag:'wx' });
  save('follow-up.html', report(view));
  console.table(view.tables[0].rows);
  console.log(join(out,'follow-up.html'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
