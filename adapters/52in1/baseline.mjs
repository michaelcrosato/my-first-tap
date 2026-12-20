#!/usr/bin/env node
// node adapters/52in1/baseline.mjs [--days 7]   (closed UTC days)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { share } from '../../src/stats.js';
import { closed, date, day, hub, out, pct, read, save, seconds, slug, span } from './hub.js';

// Decide who is new from the full history, *before* selecting the cohort.
// A first play received late could have been uploaded on a return visit.
// The original and any return can be different games. Keep all matching on D1.
export function returnsSql(until, marks = false) {
  const end = Date.parse(until);
  if (date(end) !== until) throw Error('Use a UTC day.');
  return `with ordered as (
    select player, slug, started_at, created_at, ${marks ? 'first_tap' : 'null'} as mark,
           row_number() over (partition by player order by started_at, created_at, id) as seq
    from plays where started_at < ${end} and (created_at is null or created_at < ${end})
  ), firsts as (
    select slug = '${slug}' as race, mark,
           case when created_at is null or created_at > started_at + 60000 then 'late'
                when started_at + ${7 * day} >= ${end} then 'pending'
                when exists (select 1 from plays p where p.player = o.player
                  and p.started_at between o.started_at + ${day / 2} and o.started_at + ${7 * day}
                  and p.created_at < ${end}) then 'back' else 'no' end as outcome
    from ordered o where seq = 1 and started_at >= ${end - 35 * day}
  ) select race, mark, outcome, count(*) as n from firsts group by race, mark, outcome`;
}

export function returns(rows) {
  const count = key => rows.filter(r => r.outcome === key).reduce((n, r) => n + r.n, 0);
  const back = count('back'), late = count('late'), pending = count('pending');
  return { ...share(back, back + count('no') + pending + late, late + pending), pending, late };
}

export function returnTable(until, rows, marks = false) {
  const groups = [['All first games', rows], ['Grand Torque first', rows.filter(r => r.race)]];
  if (marks) for (const threshold of [15, 60]) {
    groups.push([`At least ${threshold} s`, rows.filter(r => r.mark >= threshold)],
      [`Below ${threshold} s`, rows.filter(r => r.mark != null && r.mark < threshold)]);
  }
  return {
    kind: 'players', title: 'Who opened another game within a week?',
    note: `First recorded game opens in the 35 days before ${until} UTC. Any game opened 12 hours to 7 days later counts once. Wait a whole week. Leave out first opens heard of over a minute late or without a receipt time. Both groups count as unknown. Another browser may look new. A game open alone does not show active play.` +
      (marks ? ' The mark groups use the first play record only. Missing marks stay outside both groups.' : ''),
    headers: ['Group', 'Back / known', 'Share', '95% interval', 'Unknown', 'Week open', 'Late', 'If unknowns stayed away / returned'],
    rows: groups.map(([label, data]) => {
      const r = returns(data);
      return [label, r.reached + ' / ' + r.known, pct(r.rate) + (r.known && !r.reliable ? ' · unreliable' : ''),
        span(r.interval), r.unknown, r.pending, r.late, r.unknown ? r.range.map(pct).join(' / ') : '—'];
    }),
  };
}

// Use exactly the hub's functions for version totals and histogram ranks.
// Only the group, screen and date filters differ from the hub's two commands.
export function baseline(landing, launch, { byVersion, launchStats }) {
  const starts = rows => ({
    all: launchStats(rows),
    narrow: launchStats(rows.filter(r => r.screen === 'narrow')),
    wide: launchStats(rows.filter(r => r.screen === 'wide')),
  });
  const bySource = Object.fromEntries([...new Set(landing.map(r => r.source))]
    .map(source => [source, byVersion(landing, { source })]));
  const byGame = Object.fromEntries(Object.entries(Object.groupBy(launch, row => row.slug))
    .map(([game, rows]) => [game, starts(rows)]).sort((a, b) => b[1].all.launches - a[1].all.launches));
  return { pages: byVersion(landing), bySource, launches: starts(launch), byGame };
}

function optionalJSON(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')); }
  catch (e) { if (e.code !== 'ENOENT') throw e; }
}

export function checks(games, times, byGame, getRun) {
  const catalog = new Map(games.map(g => [g.slug, g]));
  return Object.keys(byGame).map(key => {
    const game = catalog.get(key);
    const run = game?.builds?.find(b => b.path === game.path)?.run;
    const check = run && /^[a-zA-Z0-9_.-]+$/.test(run) && !/^\.+$/.test(run) ? getRun(run)?.gameCheck : null;
    const smooth = times[game?.path];
    return { slug: key, game: game?.name ?? key, smooth: smooth === undefined ? 'Unknown' :
      smooth === null ? 'Never smooth' : smooth + ' s', load: check?.loadMs == null ? 'Unknown' : check.loadMs + ' ms' };
  });
}

export function baselineTables(data) {
  const { since, last, until, firstLaunch, pages, bySource, launches, byGame, observations, automated } = data;
  const rows = groups => Object.entries(groups).flatMap(([name, versions]) =>
    Object.entries(versions).map(([v, c]) => [name, v.toUpperCase(), c.arrive, c.cta, c.play_engaged, c.lang, c.night_hosted, c.night_joined, c.sign_up]))
    .sort((a, b) => b[3] - a[3] || b[2] - a[2]);
  const sources = Object.entries(bySource).flatMap(([source, pages]) =>
    rows(pages).filter(([page]) => page === 'grand-torque').map(([, ...cells]) => [source, ...cells]))
    .sort((a, b) => b[3] - a[3] || b[2] - a[2]);
  const columns = ['Version', 'Requests', 'Play', 'Open 1 min+', 'Language', 'Hosted', 'Joined', 'Signed up'];
  const launchRows = group => Object.entries(group ?? {}).flatMap(([screen, result]) =>
    Object.entries(result.timings).map(([stage, t]) => [screen, {load:'Document', input:'First input', play:'Start signal'}[stage],
      t.n, t.eligible - t.n, result.launches - t.eligible, seconds(t.median), seconds(t.p75)]));
  const stages = ['Screen', 'Step', 'Reached', 'Missing signal', 'Unsupported', 'Median', 'p75'];
  return [
    { kind: 'players', title: 'Landing pages · server counts', headers: ['Page', ...columns], rows: rows(pages),
      note: `${since} to ${last} UTC. A request can be a scanner. A minute open can include menus. The number who saw the page, allowed measurement, were new, found Play within five seconds or reached 5, 15 or 60 active seconds is unknown in these records.` },
    { kind: 'players', title: 'Grand Torque · sources', headers: ['Source', ...columns], rows: sources,
      note: 'The old log names the platform. It cannot tell us which ad led to play.' },
    { kind: 'players', title: 'All games · launch timer', headers: stages, rows: launchRows(launches),
      note: `First record in this window — ${firstLaunch ?? 'unknown'}. Counts launches from any path, including repeat players. These cannot be joined to the page counts. Each wait starts at selection and uses only launches that sent that signal. A document can still be loading the game. Input can be on a menu. A start signal alone cannot show active play.` },
    { kind: 'players', title: 'Grand Torque · launch timer', headers: stages, rows: launchRows(byGame[slug]),
      note: 'Narrow means at most 40 rem. An interrupted timer can miss a later signal. What happens after the timer stops is unknown.' },
    returnTable(until, observations),
    { kind: 'automated', title: 'Opening the same games', headers: ['Game', '52in1', 'My Game Matrix'],
      note: 'Games with a recorded launch, busiest first. 52in1 times readiness and 30 smooth frames in a simulated iPad session. My Game Matrix times a local document load in Chromium for the matching run. Later edits may differ. Neither measures a person reaching control.',
      rows: automated.map(c => [c.game, c.smooth, c.load]) },
  ];
}

export function markdown({ title, subtitle, tables, suggestion }) {
  const cell = s => String(s).replaceAll('|', '\\|').replace(/[\r\n]/g, ' ').replaceAll('<', '&lt;').replaceAll('[', '\\[');
  const row = cells => '| ' + cells.map(cell).join(' | ') + ' |';
  return [`# ${title}`, subtitle, ...tables.map(t => [`## ${t.title} (${t.kind})`, t.note,
    [row(t.headers), row(t.headers.map(() => '---')), ...t.rows.map(row)].join('\n')].join('\n\n')), suggestion].join('\n\n') + '\n';
}

export async function collect(days) {
  const { byVersion } = await import('../../../52in1/cloudflare/api/landing.js');
  const { launchStats } = await import('../../../52in1/scripts/launch-times.mjs');
  const period = closed(days);
  const where = `day >= '${period.since}' and day < '${period.until}'`;
  const landing = read(`select landing, variant, source, event, sum(count) as count from landing_daily
    where ${where} group by landing, variant, source, event`);
  const launch = read(`select slug, screen, supported, kind, ms, sum(count) as n, min(day) as firstDay
    from launch_daily where ${where} group by slug, screen, supported, kind, ms`);
  const sql = returnsSql(period.until);
  const data = { ...period, ...baseline(landing, launch, { byVersion, launchStats }), observations: read(sql),
    firstLaunch: launch.map(r => r.firstDay).sort()[0] };
  const games = optionalJSON(path.join(hub, 'data/games.json'));
  if (!games) throw Error('First run node scripts/scan.mjs in the 52in1 checkout.');
  data.automated = checks(games.games, optionalJSON(path.join(hub, 'data/load-times.json'))?.seconds ?? {}, data.byGame,
    run => optionalJSON(path.join(hub, '../my-game-matrix/runs', run, 'result.json')));
  const view = { title: '52in1 · Before First Tap', subtitle: `${period.since} to ${period.last} UTC. Separate records for requests, launches and returns. No visitor-level link.`,
    tables: baselineTables(data),
    suggestion: 'Check the first screen, the menu and the countdown on a phone. Compare what the ad showed with the first playable moment. Measure active play before deciding what to keep.' };
  save('baseline.json', data);
  save('baseline.md', markdown(view));
  save('returns.sql', sql + '\n');
  return view;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { days: { type: 'string' } } });
  const { report } = await import('../../src/report.js');
  const view = await collect(Number(values.days ?? 7));
  save('baseline.html', report(view));
  console.log(path.join(out, 'baseline.html'));
}
