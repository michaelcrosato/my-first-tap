#!/usr/bin/env node
// Keep the original comparison frozen. Only its two assigned groups can
// enter this later read. No per-player records or new game outcomes.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compare } from '../../src/compare.js';
import { checkCount, newcombe, share, wilson } from '../../src/stats.js';
import { report } from '../../src/report.js';
import { date, day, out, pct, read, save, span } from './hub.js';

const arms = ['a','b'];
const levels = [15,60];
const points = p => p == null ? 'Unknown' : (p > 0 ? '+' : '') + (100 * p).toFixed(2);
const empty = () => ({ total:0, reached:0, unknown:0, withheld:0 });
function add(group, total, reached, unknown, conflict) {
  group.total += checkCount(total);
  if (conflict) {
    group.unknown += total;
    group.withheld += total;
    return;
  }
  group.reached += checkCount(reached);
  group.unknown += checkCount(unknown);
}

// Preserve the original denominator in both bounds. A contradictory
// return group supplies neither a success nor a failure to the estimate.
function rate({ reached, total, unknown, withheld }) {
  const { range, reliable } = share(reached, total, unknown);
  const usable = total - withheld;
  return { reached, total, unknown, withheld, usable, range, reliable,
    rate:usable ? reached / usable : null, interval:wilson(reached,usable) };
}

function contrast(label, left, right) {
  const a = rate(left), b = rate(right);
  // Do not contrast two groups that may now cover different days.
  const difference = a.withheld || b.withheld ? {delta:null,interval:null} : newcombe(a,b);
  const result = { label, a, b, ...difference, finding:'Too few to tell' };
  if (!result.interval) return result;
  if (a.reliable && b.reliable) {
    if (result.interval[0] > 0 && b.range[0] > a.range[1]) result.finding = 'More came back';
    if (result.interval[1] < 0 && b.range[1] < a.range[0]) result.finding = 'Fewer came back';
  }
  return result;
}

function tables(comparisons, issues) {
  const rows = [];
  const days = new Set(issues.map(i => i.day)).size;
  for (const [i, c] of comparisons.entries()) {
    const names = i < 2 ? ['A', 'B'] : ['Below', 'Reached'];
    for (const [j, group] of [c.a, c.b].entries()) {
      rows.push([c.label + ' · ' + names[j], group.total, group.reached + ' / ' + group.usable, pct(group.rate),
        span(group.interval), group.unknown, group.unknown ? group.range.map(pct).join(' / ') : '—',
        group.withheld ? 'Incomplete' : group.total && !group.reliable ? 'Unreliable' : '']);
    }
  }
  return [
    { kind:'players', title:'Who came back more often?',
      note:'B minus A for the first two rows. Reaching a mark minus falling short for the other two. Differences and 95% Newcombe intervals are in percentage points. No difference is shown where separate return counters disagree. People who started or played longer can differ for many reasons.',
      headers:['Group', 'Difference', '95% interval', 'What we saw'],
      rows:comparisons.map(c => [c.label, points(c.delta), c.interval?.map(points).join(' to ') ?? 'Unknown', c.finding]) },
    { kind:'players', title:'Recorded returns',
      note:'Another play in the same browser from 12 hours through seven days after first active play. Recorded shares and Wilson intervals use groups with consistent return counters. The range includes everyone, allowing for lost links and incomplete groups. Over one in five unknown makes a result unreliable.',
      headers:['Group', 'Total', 'Back / usable', 'Share', '95% interval', 'Unknown', 'If unknowns stayed away / returned', 'Caution'], rows },
    ...(issues.length ? [{kind:'players', title:'Incomplete return counts',
      note:`The separate counters disagree on ${days} UTC ${days === 1 ? 'day' : 'days'}. These assignments stay in the totals. Their returns are unknown.`,
      headers:['Arrival day', 'Assignment', 'Assigned', 'Active'],
      rows:issues.map(i => [i.day,i.arm.toUpperCase(),i.total,i.active])}] : []),
  ];
}

function connection(original, assigned) {
  const [low, high] = original.marks.s15.interval;
  const start = low > 0 ? 'The change raised the 15-second share.' :
    high < 0 ? 'The change lowered the 15-second share.' : 'There was no clear change at 15 seconds.';
  const back = assigned.a.withheld || assigned.b.withheld
    ? 'Incomplete return counters prevent a conclusion about returns.'
    : assigned.finding === 'Too few to tell'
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
  const issues = [];
  for (const row of days) for (const arm of arms) {
    const group = rows.filter(r => r.day === row.day && r.arm === arm);
    const n = k => checkCount(group.find(r => r.kind === k)?.n ?? 0);
    const { total, s15, s60 } = row[arm];
    if (n('enrolled') !== total) throw Error('Enrollment no longer matches the frozen cohort on ' + row.day + '.');
    const played = n('active'), back = n('returned');
    if (played > total || played < s15.reached || s15.reached < s60.reached) {
      throw Error('Check active, s15 and s60 on ' + row.day + '. The frozen groups cannot fit.');
    }
    // Validate each disjoint band before pooling. No day can borrow from
    // another, even when the rolled-up counts would look plausible.
    const bands = [[played,back], [s15.reached,n('back15')], [s60.reached,n('back60')], [0,0]];
    let conflict = false;
    for (let i = 0; i < 3; i++) {
      const size = bands[i][0] - bands[i+1][0], returns = bands[i][1] - bands[i+1][1];
      if (returns < 0 || returns > size) conflict = true;
    }
    if (conflict) issues.push({day:row.day,arm,total,active:played});
    const unknown = Math.min(total - played, Math.max(s15.unknown, s60.unknown));
    add(assigned[arm], total, back, unknown, conflict);
    add(active[arm], played, back, 0, conflict);
    for (const seconds of levels) {
      const hit = row[arm]['s' + seconds].reached, again = n('back' + seconds);
      add(marks[seconds][0], played - hit, back - again, 0, conflict);
      add(marks[seconds][1], hit, again, 0, conflict);
    }
  }
  const comparisons = [
    contrast('All assigned', assigned.a, assigned.b), contrast('Active players', active.a, active.b),
    ...levels.map(n => contrast(n + ' seconds', ...marks[n])),
  ];
  return {
    status:'ready', start, through, ready, originalVerdict:original.verdict, comparisons, issues,
    title:'Grand Torque · Who came back?',
    subtitle:`New visitors assigned from ${start} through ${through} UTC. ${connection(original, comparisons[0])} The original decision stays “${original.verdict}”.`,
    tables:tables(comparisons, issues),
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
