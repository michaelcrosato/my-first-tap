import { checkCount, newcombe, share, wilson } from './stats.js';

// Exact two-sided binomial tail for a fair split. Start at the mode and
// work outward in relative weights to avoid factorials and large powers.
export function splitProbability(a, b) {
  const n = checkCount(checkCount(a) + checkCount(b));
  const low = Math.min(a, b);
  let mass = 1, tail = 0, total = 0;
  for (let i = Math.floor(n / 2); mass > 1e-17; i--) {
    const weight = i * 2 === n ? mass : 2 * mass;
    total += weight;
    if (i <= low) tail += weight;
    mass *= i / (n - i + 1);
  }
  return tail / total;
}

// Newcombe's independent-proportions interval from two Wilson intervals.
// Only in the verdict, count unknown as not reached.
function difference(a, b) {
  const arm = ({ total, reached, unknown }) => ({
    total, reached, unknown, rate: reached / total, interval: wilson(reached, total),
  });
  const left = arm(a), right = arm(b);
  return { a: left, b: right, ...newcombe(left,right) };
}

// Audit measurement separately, after the fixed decision. Each arm can
// have a different number assigned, so compare the fractions missing.
function signalCheck(mark, primary) {
  const missing = ({unknown,total}) => ({
    unknown, total, rate:unknown / total, interval:wilson(unknown,total),
  });
  const a = missing(mark.a), b = missing(mark.b);
  const {delta,interval} = newcombe(a,b);
  const different = interval[0] > 0 || interval[1] < 0;
  const unreliable = a.unknown > a.total / 5 || b.unknown > b.total / 5;

  // Lowest B minus A if only A's unknowns reached the mark, highest
  // if only B's did. These bounds describe the assigned visits alone.
  const high = arm => (arm.reached + arm.unknown) / arm.total;
  const reachRange = [mark.b.rate - high(mark.a), high(mark.b) - mark.a.rate];
  const fragile = (primary && mark.interval[0] > 0 && reachRange[0] <= 0)
    || (mark.interval[1] < 0 && reachRange[1] >= 0);
  return {a,b,delta,interval,different,unreliable,reachRange,fragile};
}

function auditSignals(marks) {
  const s15 = signalCheck(marks.s15,true), s60 = signalCheck(marks.s60,false);
  const reasons = [];
  for (const [flag,message] of [
    ['different','The shares of unknown outcomes differ between versions'],
    ['unreliable','Over one in five outcomes is unknown in at least one version'],
    ['fragile','Unknown outcomes could erase or reverse the recorded difference'],
  ]) {
    const seconds = [s15[flag] && 15,s60[flag] && 60].filter(Boolean);
    if (seconds.length) reasons.push(message + ' at ' + seconds.join(' and ') + ' seconds.');
  }
  const warning = reasons.length ? 'Check the signals before acting. ' + reasons.join(' ') : null;
  return {warning,s15,s60};
}

function dayNumber(day) {
  const n = Date.parse(day);
  if (!Number.isFinite(n) || new Date(n).toISOString().slice(0, 10) !== day) {
    throw Error('Use a UTC date such as 2026-01-01.');
  }
  return n / 86400000;
}

function checkKind(row) {
  if (Object.hasOwn(row,'kind') && row.kind !== 'players') throw Error('Only players count in a split test.');
}

function addMark(rows, mark) {
  let reached = 0, total = 0, unknown = 0;
  for (const row of rows) {
    const item = row[mark];
    if (item && typeof item === 'object') checkKind(item);
    const n = typeof item === 'number' ? item : item?.reached;
    const u = item == null ? row.total : (item.unknown ?? 0);
    share(n ?? 0, row.total, u);
    reached += n ?? 0;
    unknown += u;
    total += row.total;
  }
  return share(reached, total, unknown);
}

// Accumulate enrollment alone until the first closed day with enough
// visits in both versions. No outcome is returned before then.
export function compare(plan, today = new Date().toISOString().slice(0, 10)) {
  if (plan?.kind !== 'players') throw Error('Only players count in a split test. Label the plan with kind "players".');
  const { target, from, days, start } = plan;
  if (!checkCount(target)) throw Error('Fix a positive target for each version.');
  if (!['arrived', 'play'].includes(from)) throw Error('Choose arrived or play as the start of the test.');
  const todayNumber = dayNumber(today);
  let next = start ? dayNumber(start) : null;
  const totals = { a: 0, b: 0 };
  const closed = [];
  let through = null;
  for (const row of [...days].sort((x, y) => x.day.localeCompare(y.day))) {
    const day = dayNumber(row.day);
    if (day >= todayNumber) break;
    if (next != null && day !== next) throw Error('Supply each day once, including days with no visits.');
    next = day + 1;
    checkKind(row);
    for (const key of ['a', 'b']) {
      checkKind(row[key]);
      totals[key] += checkCount(row[key].total);
    }
    closed.push(row);
    through = row.day;
    if (Math.min(totals.a, totals.b) >= target) break;
  }
  const status = { target, from, through, totals };
  if (Math.min(totals.a, totals.b) < target) return { ...status, verdict: 'too early' };
  const split = splitProbability(totals.a, totals.b);
  if (split < 0.001) return { ...status, split, verdict: 'uneven split' };

  // Check each day separately. Extra arrivals tomorrow cannot repair a
  // missing denominator today. Keep everyone in their assigned group.
  const delivery = { unassigned:0, missedArm:0 };
  for (const row of closed) {
    const assigned = row.a.total + row.b.total;
    const unassigned = checkCount(row.unassigned ?? 0);
    const missedArm = checkCount(row.missedArm ?? 0);
    if (missedArm > assigned || (from === 'arrived' && unassigned)) {
      throw Error('Check the assignment counts for ' + row.day + '.');
    }
    if (from === 'play' && row.seen != null && checkCount(row.seen) < assigned + unassigned) {
      throw Error('More assigned or unassigned Plays than eligible arrivals on ' + row.day + '.');
    }
    delivery.unassigned += unassigned;
    delivery.missedArm += missedArm;
  }
  const marks = {};
  for (const mark of ['s5', 's15', 's60']) {
    const a = addMark(closed.map(row => row.a), mark);
    const b = addMark(closed.map(row => row.b), mark);
    marks[mark] = difference(a, b);
  }
  // For a change after Play there is no version for people who never pressed
  // it. Give the whole landing cohort its own pooled share.
  const { s15, s60 } = marks;
  const enrolled = totals.a + totals.b;
  const arrivals = from === 'arrived' ? enrolled : closed.every(row => row.seen != null)
    ? closed.reduce((sum, row) => sum + checkCount(row.seen), 0) : null;
  const main = arrivals == null ? null : share(s15.a.reached + s15.b.reached, arrivals,
    s15.a.unknown + s15.b.unknown + delivery.unassigned);
  const verdict = s60.interval[1] < 0 || s15.interval[1] < 0 ? 'drop it'
    : s15.interval[0] > 0 ? 'keep it' : 'no clear difference';
  return { ...status, split, verdict, signals:auditSignals(marks), delivery, main, marks };
}
