import { actions, stages, marks, timed, summarize } from './counts.js';

const evidence = { players: 'Players', automated: 'Automated runs', predictions: 'Predictions', volunteers: 'Volunteers' };
const escape = text => String(text ?? 'Unknown').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const number = n => Number.isFinite(n) ? n.toLocaleString('en-US') : 'Unknown';
const percent = p => p == null ? 'Unknown' : number(Math.round(p * 1000) / 10) + '%';
const seconds = t => Number.isFinite(t) ? t.toFixed(1) + 's' : '—';
function interval(s) {
  if (!s.interval) return '';
  const [lo,hi] = s.interval.map(percent);
  return lo === hi ? 'About ' + lo : lo + '–' + hi;
}
const warning = s => s.total && !s.reliable ? '<em>Unreliable</em>' : '';

function bounds(s) {
  if (!s.unknown) return '';
  const [lo,hi] = s.range.map(percent);
  const subject = s.unknown === 1 ? 'the unknown visit' : 'all unknown visits';
  return `<small>If ${subject} fell short, the share is ${lo}. If ${s.unknown === 1 ? 'it' : 'they'} reached this step, ${hi}.</small>`;
}

function table({ title, note, headers, rows }) {
  const wide = headers.length >= 4;
  const cells = (values, head) => '<tr>' + values.map((cell, i) => {
    const text = escape(cell);
    if (head) return `<th scope="col">${text}</th>`;
    const label = wide ? `<span class="column" aria-hidden="true">${escape(headers[i])}</span>` : '';
    if (i === 0) return `<th scope="row">${label}${text}</th>`;
    return `<td${text.length > 25 ? ' class="long"' : ''}>${label}${text}</td>`;
  }).join('') + '</tr>';
  return `<article><h3>${escape(title)}</h3>${note ? '<p>' + escape(note) + '</p>' : ''}
    <div class="scroll" role="region" tabindex="0" aria-label="Table"><table${wide ? ' class="wide"' : ''}>
      <thead>${cells(headers, true)}</thead><tbody>${rows.map(values => cells(values, false)).join('')}</tbody>
    </table></div></article>`;
}

function card(label, s) {
  return `<article class="card"><h3>${label}</h3>
    <div class="estimates"><div><small>Share of known</small><strong>${percent(s.rate)}</strong></div>
      ${s.interval ? `<div><small>95% interval</small><strong>${interval(s)}</strong></div>` : ''}</div>
    <p>${number(s.reached)} of ${number(s.known)} known · ${number(s.unknown)} unknown</p>
    ${warning(s)}${bounds(s)}</article>`;
}

function line(label, s, focus) {
  const width = n => s.total ? n * 100 / s.total : 0;
  return `<div class="row${focus ? ' focus' : ''}">
    <div class="stage"><b>${label}</b>
      <div class="bar" aria-hidden="true"><i style="width:${width(s.reached)}%"></i><i style="width:${width(s.unknown)}%"></i></div>
    </div>
    <span><small>Reached</small>${number(s.reached)}</span>
    <span><small>Missed</small>${number(s.missed)}</span>
    <span><small>Unknown</small>${number(s.unknown)}</span>
    <div class="rate"><b>${percent(s.rate)}</b> ${warning(s)}
      ${s.interval ? `<small>95% interval</small><b>${interval(s)}</b>` : ''}${bounds(s)}</div>
  </div>`;
}

function path(title, note, rows) {
  return `<article class="path"><h3>${title}</h3><p>${note}</p>
    <div class="row legend"><span>Stage</span><span>Reached</span><span>Missed</span><span>Unknown</span><span>Share of known</span></div>
    ${rows.map(([label, value]) => line(label, value, label === stages.s15)).join('')}
  </article>`;
}

function journey(c, suggestion) {
  const started = c.stages.active.reached;
  const first = c.actions ? Object.entries(actions).map(([key, label]) => [label, c.actions[key]]) : [];
  const seen = c.seen ?? null, measured = c.measured ?? null;
  const coverage = [
    ['Page views', seen], ['Measured', measured],
    ['Not measured', seen != null && measured != null ? seen - measured : null],
    ['Returning', c.returning], ['First visit unknown', c.newUnknown], ['New visits', c.total],
  ];
  const waits = timed.map(key => {
    const stage = c.stages[key], wait = c.waits[key];
    return [stages[key], wait.n, seconds(wait.median), seconds(wait.p75), stage.reached - wait.n, stage.missed, stage.unknown];
  });
  const short = c.shortBefore != null;
  const eligible = key => !short || !marks.includes(key) || Number(key.slice(1)) < c.shortBefore;
  const checkpoints = marks.filter(eligible);
  const played = checkpoints.map(key => [stages[key], c.afterStart[key]]);
  // Show genuine completion and replay signals even for games without a
  // fixed maximum duration. Finishing quickly is a valid practice result.
  if (short || c.completed.known || c.replayed.known) played.push(['Completed', c.completed], ['Chose to replay', c.replayed]);
  const finishedEarly = c.total===1 && c.completed.reached===1 && c.stages.s15.missed===1;
  const finish = finishedEarly || (short && !eligible('s15'));
  const main = finish ? c.completed : c.stages.s15;
  // A display caution, never a decision rule. At ten known outcomes or
  // fewer, changing just one moves the observed share by at least 10 points.
  const caution = main.known === 0 ? 'No outcomes are known for this measure yet.' :
    main.known <= 10 ? 'Changing one known result would move this share by at least 10 percentage points. Wait for more visits before drawing conclusions.' :
    'Treat this as an idea to test.';
  return `
    ${measured > 0 && !c.total ? `<aside><b>No confirmed new visits</b>
      <p>Of ${number(measured)} measured ${measured === 1 ? 'visit' : 'visits'}, none was identified as new.
      Returning visits and visits with unknown first-visit status stay out of the results below.
      Check how the site recognises first visits, including any settings stored before counting begins.</p></aside>` : ''}
    <p class="reading">The 95% interval shows which rates are plausible for similar visitors, based on the visits with known results. A wider interval means a less precise estimate.</p>
    <div class="cards">
      ${card(finish ? 'Finished after starting' : 'New visitors reaching 15s', main)}
      ${card('Started active play', c.stages.active)}
      ${card('Players back in a week', c.returned)}
    </div>
    ${suggestion ? `<aside><b>What to try</b> ${escape(suggestion)}
      <p>${number(c.total)} measured new ${c.total === 1 ? 'visit' : 'visits'}.
      ${finish ? 'Completion' : 'Reaching 15 seconds'} · ${number(main.known)} known · ${number(main.unknown)} unknown${main.interval ? ' · 95% interval ' + interval(main) : ''}.</p>
      <p>${caution}</p></aside>` : ''}
    ${path('From arrival to play', `Of ${number(c.total)} measured new ${c.total === 1 ? 'visitor' : 'visitors'}. Each step stands on its own. Solid means reached, stripes mean unknown. More than one in five unknown makes a share unreliable.`,
      Object.keys(stages).filter(eligible).map(key => [stages[key], c.stages[key]]))}
    <div class="columns">
      ${table({title: 'Who we counted', note: 'Only measured first visits enter the path.' +
        (seen == null && measured != null ? ' Measured visits alone cannot tell us how many other people saw the page.' : ''),
        headers: ['Group', 'Count'], rows: coverage})}
      ${table({title: 'First action', note: 'What people did first, even if they never pressed Play.', headers: ['Action', 'Visits'],
        rows: [...first, ['Unknown', c.stages.action.unknown]]})}
    </div>
    ${table({title: 'How long people waited', note: 'From the page request through Play, then from Play. Half arrived by the median time and three in four by the next time. Play took a scroll for ' +
      number(c.scrolled.reached) + ' of ' + number(c.scrolled.total) + ' who could use it (' + number(c.scrolled.unknown) + ' unknown).',
      headers: ['Stage', 'Timed', 'Median', '3 in 4', 'Untimed', 'Missed', 'Unknown'], rows: waits})}
    ${path('After play starts', `Of ${number(started)} new players who acted with control. Another play 12 hours to 7 days later counts as a return.` +
      (short ? ' For a short game, we look at finishing and replaying instead of later marks.' : ''), [...played, ['Came back', c.returned]])}
    ${checkpoints.length ? table({title: 'Long gaps between actions', note: 'At most ten seconds between actions count unless a control stays held. Here is how many players would reach each mark only without the cap.',
      headers: ['Mark', 'Held back', 'Players', 'Unknown'], rows: checkpoints.map(key =>
        [stages[key], c.heldBack?.[key], started, c.capUnknown])}) : ''}
  `;
}

/** Static, offline HTML. Table cells, headings and answers are always text. */
export function renderReport(style, { title = 'First play', subtitle, counts, tables = [], suggestion } = {}) {
  for (const { kind } of tables) {
    if (!Object.hasOwn(evidence, kind)) throw Error('Label each table as players, automated, volunteers or predictions.');
  }
  const sections = Object.entries(evidence).map(([kind, label]) => {
    const items = tables.filter(t => t.kind === kind);
    const main = kind === 'players' && counts ? journey(summarize(counts), suggestion) : '';
    if (!main && !items.length) return '';
    return `<section><h2>${label}</h2>${main}${items.map(table).join('')}</section>`;
  }).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex"><title>${escape(title)} · First Tap</title><style>${style}</style></head>
  <body><main><header><div class="brand"><i aria-hidden="true"></i>First Tap</div>
    <h1>${escape(title)}</h1>${subtitle ? '<p>' + escape(subtitle) + '</p>' : ''}</header>
    ${!counts && suggestion ? '<aside><b>What to try</b> ' + escape(suggestion) + '</aside>' : ''}
    ${sections || '<p>No visits yet.</p>'}
    <footer>First Tap · A missed tap tells us where someone stopped. Ask them why.</footer>
  </main></body></html>`;
}
