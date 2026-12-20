// A site can add counts without linking two sends to the same visitor.
// For example, a second send may move one first action from none to Play.
import { countVisits, summarize, actions, marks } from './counts.js';

function changed(before, after) {
  const patch = {};
  for (const [key, value] of Object.entries(after)) {
    if (key === 'kind') continue;
    if (typeof value === 'number') {
      if (value !== before[key]) patch[key] = value - before[key];
    } else if (Array.isArray(value)) {
      if (value.length && !before[key].length) patch[key] = value;
    } else {
      const children = changed(before[key], value);
      if (Object.keys(children).length) patch[key] = children;
    }
  }
  return patch;
}

// Keep the wire format additive. Each observed arrival contributes one
// seen counter, even if we can't infer the site's total number of views.
function counters(rows) {
  const counts = countVisits(rows);
  counts.seen ??= counts.measured;
  return counts;
}

export function changes(before, after) {
  const delta = changed(counters(before ? [before] : []), counters([after]));
  return Object.keys(delta).length ? { kind: 'players', delta } : null;
}

const invalid = () => { throw Error('Invalid count change. Include the first send, once, and only from this site.'); };

function add(total, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) invalid();
  for (const [key, value] of Object.entries(patch)) {
    if (key === 'kind' || !Object.hasOwn(total, key)) invalid();
    const previous = total[key];
    if (Array.isArray(previous)) {
      if (!Array.isArray(value) || value.length !== 1 || !Number.isFinite(value[0]) || value[0] < 0) invalid();
      previous.push(value[0]);
    } else if (typeof previous === 'number') {
      if (value !== 1 && value !== -1) invalid();
      total[key] += value;
    } else add(previous, value);
  }
}

// Network sends can arrive out of order. Check the final totals, never let a
// submitted field replace another count or name an arbitrary property.
export function readRows(rows) {
  if (!rows.some(row => Object.hasOwn(row, 'delta'))) return countVisits(rows);
  const total = counters([]);
  for (const row of rows) {
    if (row.kind !== 'players' || !row.delta) throw Error('Keep count changes apart from visits and other evidence.');
    if (['seen','measured','returning','newUnknown','total'].some(k => row.delta[k] === -1)) invalid();
    add(total, row.delta);
  }
  const c = summarize(total);
  const n = c.stages.active.reached;
  const a = c.actions;
  const actionTotal = Object.keys(actions).reduce((sum, k) => sum + a[k], 0);
  if (c.total + c.returning + c.newUnknown !== c.measured || c.seen < c.measured ||
      c.stages.arrived.reached !== c.total || c.capUnknown < 0 || c.capUnknown > n ||
      Object.values(a).some(v => v < 0) || a.none !== c.stages.action.missed || actionTotal !== c.stages.action.known) invalid();
  for (const mark of marks) {
    if (c.stages[mark].reached !== c.afterStart[mark].reached || c.heldBack[mark] < 0 ||
        c.heldBack[mark] > n - c.afterStart[mark].reached) invalid();
  }
  if (total.seen === total.measured) total.seen = null;
  return total;
}
