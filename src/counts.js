import { checkCount, share, waitTimes } from './stats.js';

export const stages = {
  arrived: 'Page seen', usable: 'Play usable', action: 'First action', found: 'Play within 5s',
  play: 'Play chosen', pageLoaded: 'Game page loaded', loaded: 'Game loaded',
  input: 'First input', control: 'Control', active: 'Active play',
  s5: '5 seconds', s15: '15 seconds', s60: '60 seconds',
};
export const marks = ['s5', 's15', 's60'];
export const actions = { play: 'Play', other: 'Other control', empty: 'Empty spot', scroll: 'Scroll', none: 'No action' };
export const timed = ['arrived', 'usable', 'play', 'pageLoaded', 'loaded', 'input', 'control', 'active'];

function playersOnly(row) {
  if (row.kind !== 'players') throw Error('Keep players, automated runs, predictions and volunteers apart. Only players belong in these counts.');
}

function reached(value) {
  if (value == null) return null;
  if (typeof value === 'boolean') return value;
  if (Number.isFinite(value) && value >= 0) return true;
  throw Error('A stage needs elapsed seconds, true, false or null.');
}

function classify(visit) {
  const row = { ...visit };
  if (row.action != null) {
    if (!Object.hasOwn(actions, row.action)) throw Error('Unknown first action.');
    row.action = row.action !== 'none';
  }
  if (row.found == null) {
    if (row.play === false) row.found = false;
    else if (Number.isFinite(row.play) && Number.isFinite(row.arrived)) {
      const time = row.play - row.arrived;
      if (time < 0) throw Error('Play happened before arrival.');
      row.found = time <= 5;
    }
  }
  if (row.seconds != null && (!Number.isFinite(row.seconds) || row.seconds < 0)) throw Error('Invalid active time.');
  if (row.uncapped != null && (!Number.isFinite(row.uncapped) || row.uncapped < (row.seconds ?? 0))) {
    throw Error('Uncapped time cannot be less than active time.');
  }
  if (row.seconds > 0 && row.active == null) row.active = true;
  if (reached(row.active)) {
    if (row.input === false || row.control === false) throw Error('Active play needs input and control.');
    row.input ??= true;
    row.control ??= true;
  } else if (row.seconds > 0) throw Error('Active time without active play.');
  for (const mark of marks) {
    // A confirmed stop before active play is a miss. With no clock reading,
    // keep independent flags, including null. A recorded zero is a reading.
    if (row.active === false) row[mark] = false;
    else if (reached(row.active) && row.seconds != null) row[mark] = row.seconds >= Number(mark.slice(1));
  }
  return row;
}

const keyed = (keys, value) => Object.fromEntries(keys.map(key => [key, value(key)]));
function tally(rows, key) {
  const result = { reached: 0, unknown: 0 };
  for (const row of rows) {
    const status = reached(row[key]);
    if (status === true) result.reached++;
    if (status === null) result.unknown++;
  }
  return result;
}

export function countVisits(visits) {
  visits.forEach(playersOnly);
  const seen = visits.filter(row => reached(row.arrived));
  const measured = seen.filter(row => row.measured !== false);
  const first = measured.filter(row => row.new === true);
  const returning = measured.filter(row => row.new === false);
  const rows = first.map(classify);
  const started = rows.filter(row => reached(row.active));
  const known = rows.filter(row => reached(row.usable));
  const heldBack = keyed(marks, key => {
    const checkpoint = Number(key.slice(1));
    return started.filter(row => row[key] === false && row.uncapped >= checkpoint).length;
  });
  return {
    // A recorder that starts at consent cannot count people who declined.
    kind: 'players', seen: seen.length > measured.length ? seen.length : null, measured: measured.length,
    returning: returning.length, newUnknown: measured.length - first.length - returning.length,
    total: rows.length, stages: keyed(Object.keys(stages), key => tally(rows, key)),
    afterStart: keyed(marks, key => tally(started, key)),
    actions: keyed(Object.keys(actions), key => first.filter(row => row.action === key).length),
    waits: keyed(timed, key => rows.map(row => row[key]).filter(Number.isFinite)),
    scrolled: tally(known, 'scrolled'), returned: tally(started, 'returned'),
    heldBack, capUnknown: started.filter(row => row.uncapped == null).length,
    completed: tally(started, 'completed'), replayed: tally(started, 'replayed'),
  };
}

// The same representation works for a batch of visits or daily totals.
// Only an explicit zero is zero. Absent stages are entirely unknown.
export function summarize(counts) {
  playersOnly(counts);
  const total = checkCount(counts.total);
  if (counts.shortBefore != null && ![5,15,60].includes(counts.shortBefore)) {
    throw Error('Use 5, 15 or 60 for shortBefore.');
  }
  for (const n of [counts.seen,counts.measured,counts.returning,counts.newUnknown,counts.capUnknown]) {
    if (n != null) checkCount(n);
  }
  const groups = total + (counts.newUnknown ?? 0) + (counts.returning ?? 0);
  const measured = counts.measured ?? groups;
  if (measured < groups || (counts.seen ?? Infinity) < measured) {
    throw Error('Check page views, measured visits and the groups within them.');
  }
  function summary(item, n) {
    if (item == null) return share(0, n, n);
    return share(item.reached, n, item.unknown ?? 0);
  }
  const path = keyed(Object.keys(stages), key => summary(counts.stages?.[key], total));
  const started = path.active.reached;
  const waits = keyed(timed, key => {
    const value = counts.waits?.[key] ?? [];
    const wait = Array.isArray(value) ? waitTimes(value) : value;
    if (checkCount(wait.n) > path[key].reached) throw Error('More times than visitors at ' + stages[key] + '.');
    if (wait.n ? ![wait.median, wait.p75].every(v => Number.isFinite(v) && v >= 0) || wait.median > wait.p75
      : wait.median != null || wait.p75 != null) {
      throw Error('Invalid wait time at ' + stages[key] + '.');
    }
    return wait;
  });
  return {
    ...counts, stages: path, waits,
    afterStart: keyed(marks, key => summary(counts.afterStart?.[key], started)),
    scrolled: summary(counts.scrolled, path.usable.reached),
    returned: summary(counts.returned, started),
    completed: summary(counts.completed, started), replayed: summary(counts.replayed, started),
  };
}
