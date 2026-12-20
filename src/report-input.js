// Validate a whole file before replacing the report that is on screen.
// Imports stay in the browser. No partial file or silently discarded line.
import { actions, marks, stages, summarize, timed } from './counts.js';
import { readRows } from './deltas.js';
import { checkCount } from './stats.js';

const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const duration = x => Number.isFinite(x) && x >= 0;
const invalid = () => { throw Error('Check the visits, counts and tables in the report file.'); };

function visit(row) {
  if (!object(row) || row.kind !== 'players') invalid();
  if (Object.hasOwn(row, 'delta')) {
    // readRows checks each counter and the final totals. Empty nested
    // changes, however, would otherwise be accepted as zero visits.
    const nonempty = x => !object(x) || (Object.keys(x).length > 0 && Object.values(x).every(nonempty));
    if (!object(row.delta) || !nonempty(row.delta) || Object.keys(row).length !== 2) invalid();
    return;
  }
  if (!Object.hasOwn(row, 'arrived')) invalid();
  for (const key of timed) {
    const value = row[key];
    if (value != null && typeof value !== 'boolean' && !duration(value)) invalid();
  }
  for (const key of ['new','measured','scrolled','found','returned','completed','replayed']) {
    if (row[key] != null && typeof row[key] !== 'boolean') invalid();
  }
  if (row.action != null && (typeof row.action !== 'string' || !Object.hasOwn(actions,row.action))) invalid();
  if (row.seconds != null && !duration(row.seconds)) invalid();
  if (row.uncapped != null && (!duration(row.uncapped) || row.uncapped < (row.seconds ?? 0))) invalid();
  if (duration(row.play) && duration(row.arrived) && row.play < row.arrived) invalid();
  if (row.found === true && row.play === false) invalid();
  if (row.seconds > 0 && row.active === false) invalid();
  if ((row.seconds > 0 || row.active === true || duration(row.active)) && (row.input === false || row.control === false)) invalid();
}

function fields(values, keys) {
  if (values == null) return;
  if (!object(values) || Object.keys(values).some(k => !keys.includes(k))) invalid();
}

function totals(counts) {
  if (!object(counts) || counts.kind !== 'players') invalid();
  fields(counts.stages, Object.keys(stages));
  fields(counts.afterStart, marks);
  fields(counts.heldBack, marks);
  fields(counts.waits, timed);
  fields(counts.actions, Object.keys(actions));
  for (const values of Object.values(counts.waits ?? {})) {
    if (values == null) continue;
    if (Array.isArray(values)) {
      if (!values.every(duration)) invalid();
    } else if (!object(values) || values.median > values.p75) invalid();
  }
  const c = summarize(counts);
  for (const n of [c.seen,c.measured,c.newUnknown,c.returning,c.capUnknown]) if (n != null) checkCount(n);
  const knownGroups = c.total + (c.newUnknown ?? 0) + (c.returning ?? 0);
  if ((c.measured ?? knownGroups) < knownGroups || (c.seen ?? Infinity) < (c.measured ?? knownGroups)) invalid();
  const first = Object.values(c.actions ?? {}).reduce((n,v) => n + checkCount(v ?? 0), 0);
  if (first > c.total || c.actions?.none > c.stages.action.missed + c.stages.action.unknown) invalid();
  // A known mark implies active play and each earlier mark. Missing stages
  // leave room for unknowns. A menu input alone does not imply control.
  const possible = s => s.reached + s.unknown;
  let limit = Math.min(possible(c.stages.input), possible(c.stages.control));
  if (c.stages.active.reached > limit || c.capUnknown > c.stages.active.reached) invalid();
  limit = Math.min(limit, possible(c.stages.active));
  for (const mark of marks) {
    const stage = c.stages[mark], after = c.afterStart[mark];
    if (stage.reached > limit || after.reached > possible(stage) ||
        stage.reached > possible(after) + c.stages.active.unknown) invalid();
    limit = Math.min(limit, possible(stage));
    const held = c.heldBack?.[mark];
    if (held != null && checkCount(held) + after.reached > c.stages.active.reached) invalid();
  }
}

function table(item) {
  const cell = v => v == null || ['string','boolean'].includes(typeof v) || Number.isFinite(v);
  if (!object(item) || !['players','automated','predictions','volunteers'].includes(item.kind) ||
      !Array.isArray(item.headers) || !item.headers.length || !item.headers.every(cell) ||
      !Array.isArray(item.rows) || !item.rows.every(r => Array.isArray(r) &&
        r.length === item.headers.length && r.every(cell))) invalid();
}

export function parseReportFile(raw, fileName) {
  const text = raw.trim();
  if (!text) invalid();
  const data = fileName.toLowerCase().endsWith('.json')
    ? JSON.parse(text)
    : text.split(/\r?\n/).filter(s => s.trim()).map(s => JSON.parse(s));
  if (Array.isArray(data)) {
    if (!data.length) invalid();
    data.forEach(visit);
    const counts = readRows(data);
    totals(counts);
    return {title:'Imported visits',counts};
  }
  if (!object(data)) invalid();
  const view = data.kind === 'players' ? {counts:data} : data;
  if (view.counts == null && !view.tables?.length) invalid();
  if (view.counts != null) totals(view.counts);
  if (view.tables !== undefined) {
    if (!Array.isArray(view.tables)) invalid();
    view.tables.forEach(table);
  }
  return view;
}
