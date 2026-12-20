// All examples are made up. The dashboard has no connection to the live test.
import { size } from './src/stats.js';
import { compare } from './src/compare.js';

const number = n => n.toLocaleString('en-US');
const decimal = n => n.toLocaleString('en-US', { maximumFractionDigits:2 });
const pct = n => n == null ? 'Unknown' : decimal(100 * n) + '%';
const band = interval => {
  if (!interval) return 'Unknown';
  const [lo,hi] = interval.map(pct);
  return lo === hi ? 'About ' + lo : lo + ' – ' + hi;
};
const points = n => (n < 0 ? '−' : n > 0 ? '+' : '') + decimal(100 * Math.abs(n));
const examples = {
  gain:'Clear gain', loss:'Clear loss', guard:'60s loss', close:'Close result', early:'Too early', uneven:'Uneven split',
  signals:'Missing signals',
};

function example(name) {
  const group = (total,five,fifteen,sixty,unknown=25) => ({
    total, s5:{reached:five,unknown}, s15:{reached:fifteen,unknown}, s60:{reached:sixty,unknown},
  });
  // In the missing example exactly 15% of known visits reach the mark on
  // both sides. Unknowns in B alone can drive the fixed-rule result.
  const a = group(name === 'early' ? 1200 : 2500, 650, 375, 180, name === 'signals' ? 0 : 25);
  const b = name === 'signals' ? group(2500,520,300,144,500) :
    group(name === 'uneven' ? 3000 : name === 'early' ? 1180 : 2500, 760,
    name === 'loss' ? 300 : name === 'close' ? 390 : 450, name === 'guard' ? 100 : 192);
  return { kind:'players', from:'play', target:size(.15,.2), days:[
    { day:'2025-01-01', seen:8000, unassigned:24, missedArm:6, a, b },
  ] };
}

const template = `
  <div class="sp-plan">
    <section class="sp-card">
      <h2>Plan a sample</h2>
      <p>Use the share of everyone at the split who reached 15 seconds. Count unknowns as misses. The starting values are made up.</p>
      <div class="sp-pair">
        <label>Current share<span><input type="number" name="share" step="any" min="0" max="100" inputmode="decimal" value="15" required><i aria-hidden="true">%</i></span></label>
        <label>Relative lift<span><input type="number" name="lift" step="any" min="0" inputmode="decimal" value="20" required><i aria-hidden="true">%</i></span></label>
      </div>
      <div class="sp-size" role="status" aria-live="polite"></div>
      <p class="sp-fine">Plan for 80% power at a two-sided 5% level for the 15-second check. The extra 60-second check can raise the overall false alarm rate above 5%. Fix the size before starting.</p>
      <p class="sp-note"><strong>Where does the test start?</strong> Assign visitors where the versions first differ. A change to the page starts on arrival. A change to the first race starts at Play.</p>
    </section>
    <section class="sp-card sp-race">
      <h2>Grand Torque on 52in1</h2>
      <p>Eligible new visitors who allow measurement get A or B at random when they press Play. Both use the same build. Tap a picture to enlarge it.</p>
      <div class="sp-starts">
        <section>
          <a class="sp-photo" target="_blank" rel="noreferrer" href="images/start-a.png"><img src="images/start-a.png" width="412" height="839" alt="A · Dry track behind the red car. Open full screenshot."></a>
          <h3>A · Original</h3>
          <p>Choose Drive in the garage. Start behind the car on a dry track.</p>
          <a class="sp-preview" target="_blank" rel="noreferrer" href="https://52in1.com/grand-torque?lp=a&amp;utm_content=grand-torque-pit-call&amp;race=a">Preview A ↗</a>
        </section>
        <section>
          <a class="sp-photo" target="_blank" rel="noreferrer" href="images/start-b.png"><img src="images/start-b.png" width="412" height="839" alt="B · Rainy cockpit with a mirror and a Pit button. Open full screenshot."></a>
          <h3>B · Rain</h3>
          <p>Skip the garage. Start in the wet cockpit with pit stops open.</p>
          <a class="sp-preview" target="_blank" rel="noreferrer" href="https://52in1.com/grand-torque?lp=a&amp;utm_content=grand-torque-pit-call&amp;race=b">Preview B ↗</a>
        </section>
      </div>
      <p class="sp-fine">The live landing page varies independently. Both previews use the same page and stay outside the test. Normal site activity may still count.</p>
    </section>
  </div>
  <section class="sp-card sp-compare">
    <div class="sp-head">
      <div><h2>Compare versions</h2><p>Try made-up visits or open a frozen comparison on this device.</p></div>
      <button type="button" class="sp-open"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20h18v-5M12 15V3M6 9l6-6 6 6"/></svg>Open JSON</button>
      <input type="file" hidden accept=".json,application/json" aria-label="Frozen comparison JSON">
    </div>
    <div class="sp-choices" role="group" aria-label="Made-up examples">
      ${Object.entries(examples).map(([key,name]) => `<button type="button" data-example="${key}">${name}</button>`).join('')}
    </div>
    <div class="sp-error" role="alert"></div>
    <div class="sp-notice" role="status"></div>
    <div class="sp-result"></div>
    <details><summary>How to read a comparison</summary>
      <p>Open a First Tap comparison file marked with kind “players”, a target, a starting point and daily totals for A and B. The file stays in this tab. Choose any example to remove its results. The calculator above does not change the fixed target in a comparison.</p>
      <p>Read once, after the first full UTC day when both versions reach their target. A split with a probability below one in a thousand stops the decision.</p>
      <p>For the decision, each version counts unknowns as misses. A wider 95% interval means a less precise estimate. The extra “if” figures describe these visits only and do not change the verdict.</p>
      <p>The signal check compares unknown shares using each version’s own total. A 95% interval that excludes zero flags a difference. Over one in five unknown makes a share unreliable. The range for reaching a mark lets every unknown in A reach it and every unknown in B miss it, then reverses the assumptions.</p>
      <p>Keep a clear gain at 15 seconds unless the 60-second share clearly falls. Drop a clear loss at either mark. Otherwise the test is inconclusive. Return visits are a separate question.</p>
      <button class="sp-download" type="button">Download made-up JSON</button>
    </details>
  </section>
  <section class="sp-card sp-landing" hidden></section>`;

function arm(label, data) {
  const { total, reached, unknown, rate, interval } = data;
  return `<div class="sp-arm"><span>${label}</span><b>${pct(rate)}</b>
    <small>${number(reached)} of ${number(total)} · ${number(unknown)} unknown</small>
    <small>95% interval</small><b>${band(interval)}</b>
    ${unknown ? `<small>If ${unknown===1?'the unknown visit':'all unknown visits'} reached the mark, ${pct((reached+unknown)/total)}.</small>` : ''}
    ${unknown > total / 5 ? '<strong class="sp-warning">Over 20% unknown</strong>' : ''}</div>`;
}

function chart(marks) {
  // One common axis with zero in the middle, sized to the widest bound.
  const extent = Math.max(.01, ...Object.values(marks).flatMap(m => m.interval.map(Math.abs)));
  const x = value => 50 + 46 * value / extent;
  const lines = [5,15,60].map(n => {
    const { a, b, delta, interval:[left,right] } = marks['s' + n];
    return `<div class="sp-row" data-check="${n}">
      <h4>${n} seconds${n === 15 ? '<small>Primary</small>' : ''}</h4>
      ${arm('A',a)}${arm('B',b)}
      <div class="sp-diff"><b>${points(delta)} points</b>
        <div class="sp-axis" aria-hidden="true">
          <i style="left:${x(left)}%;width:${x(right)-x(left)}%"></i><span style="left:${x(delta)}%"></span>
        </div>
        <small>95% interval ${points(left)} to ${points(right)}</small>
      </div></div>`;
  });
  return `<p class="sp-rule">The test counts each unknown as a miss in both versions. A wider 95% interval means a less precise estimate.</p>
    <div class="sp-key"><span>Active play</span><span>A · Original</span><span>B · Change</span><span>Change in points</span></div>
    ${lines.join('')}<p class="sp-fine">B minus A, in percentage points. The dot is the difference and the line is its 95% interval. The centre tick marks zero. Unknowns count as misses in both versions.</p>`;
}

function landingContext({main,from,delivery}, local) {
  const explanation = from === 'play'
    ? 'This includes visitors who never chose Play. Only those assigned at Play enter the A/B comparison above.'
    : 'This combines A and B. The verdict compares the versions separately.';
  const heading = '<h3>All new arrivals · 15 seconds</h3><p>' + (local ? '' : 'Made-up visits. ') + explanation + '</p>';
  if (!main) return heading + '<p>Share unknown. The arrival total is missing.</p>';
  const { total,known,unknown,reached,rate,range,interval } = main;
  const subject = unknown===1 ? 'the unknown visit' : 'all unknown visits';
  return heading + `
    <p>${number(total)} arrivals · ${number(reached)} of ${number(known)} known reached 15 seconds · ${number(unknown)} unknown.</p>
    <p><b>${pct(rate)}</b> of known arrivals${interval ? ' · 95% interval <b>' + band(interval) + '</b>' : ''}${main.reliable ? '' : ' · Over 20% unknown'}</p>
    ${unknown ? `<p>If ${subject} missed the mark, ${pct(range[0])}. If ${unknown===1?'it':'they'} reached it, ${pct(range[1])}.</p>` : ''}
    ${delivery.unassigned || delivery.missedArm ? `<p class="sp-fine">${number(delivery.unassigned)} unassigned Plays count as unknown here. ${number(delivery.missedArm)} visits that opened the other version stay in their assigned group.</p>` : ''}`;
}

function early({a,b}, target, through) {
  if (!through) return 'No closed UTC day is included yet. Check enrollment after the day ends.';
  const short = a < target && b < target ? 'Both groups are' : (a < target ? 'A is' : 'B is');
  const need = (name,n) => n < target ? name + ' needs ' + number(target - n) + ' more.' : '';
  return short + ' still short of ' + number(target) + ' visits. ' + need('A',a) + ' ' + need('B',b);
}

function signalCheck({warning,s15,s60}) {
  const share = (name,group) => `<p>${name} · ${number(group.unknown)} of ${number(group.total)} unknown (${pct(group.rate)})</p>`;
  const mark = (seconds,m) => `<section><h5>${seconds} seconds</h5>
    ${share('A',m.a)}${share('B',m.b)}
    ${m.different ? `<small>Unknown share, B − A · ${points(m.delta)} points (95% interval ${m.interval.map(points).join(' to ')}).</small>` : ''}
    ${m.fragile ? `<p><strong>Change in the share reaching ${seconds} seconds could range from ${m.reachRange.map(points).join(' to ')} points.</strong></p>` : ''}
    </section>`;
  return `<aside class="sp-signals${warning ? ' caution' : ''}">
    <h4>Signal check</h4>
    ${warning ? `<p>${warning}</p>` : ''}
    <div>${mark(15,s15)}${mark(60,s60)}</div>
    <small>An early exit and a lost signal can look alike. This check leaves the fixed verdict unchanged.</small>
  </aside>`;
}

function decision(result, local) {
  const { verdict, totals, target, marks, from, through, signals } = result;
  const text = {
    'too early':early(totals,target,through),
    'uneven split':'The split is too uneven to trust. Check how visits were assigned before making a decision.',
    'keep it':'The recorded 15-second share rose and there is no clear loss at 60 seconds.',
    'drop it':marks?.s60.interval[1] < 0 ? 'The recorded 60-second share fell clearly.' : 'The recorded 15-second share fell clearly.',
    'no clear difference':'The 15-second interval includes zero. The result is inconclusive.',
  };
  const tone = verdict === 'keep it' ? 'gain' : ['drop it','uneven split'].includes(verdict) ? 'loss' : 'neutral';
  return `<div class="sp-verdict ${signals?.warning ? 'neutral' : tone}">
      <span>${local ? 'Local file · only in this tab' : 'Made-up visits'}${marks ? ' · Fixed rule' : ''}</span>
      <h3>${verdict[0].toUpperCase() + verdict.slice(1)}</h3><p>${text[verdict]}</p>
    </div>
    ${signals ? signalCheck(signals) : ''}
    <div class="sp-meta"><strong>From ${from === 'play' ? 'Play' : 'page seen'}</strong>
      <span>A · ${number(totals.a)}</span><span>B · ${number(totals.b)}</span><span>Target · ${number(target)} each</span>
      <span>${through ? 'Last closed day counted · ' + through + ' UTC' : 'No closed days'}</span></div>
    ${marks ? chart(marks) : ''}`;
}

export function mountSplit(container) {
  const root = document.createElement('div');
  root.className = 'split';
  root.innerHTML = template;
  container.replaceChildren(root);
  const get = selector => root.querySelector(selector);
  const fields = [...root.querySelectorAll('input[type=number]')];
  const estimate = () => {
    const [base, lift] = fields.map(field => field.valueAsNumber / 100);
    const output = get('.sp-size');
    try {
      const per = size(base, lift);
      output.innerHTML = `<b>${number(per)}</b> visits per version
        <span>${pct(base)} → ${pct(base * (1 + lift))} · ${number(2 * per)} visits total</span>`;
      output.classList.remove('invalid');
      for (const field of fields) field.removeAttribute('aria-invalid');
    } catch (error) {
      output.textContent = error.message;
      output.classList.add('invalid');
      for (const field of fields) field.setAttribute('aria-invalid', String(!(field.valueAsNumber > 0) || base * (1 + lift) > 1));
    }
  };
  fields.forEach(field => field.addEventListener('input', estimate));
  estimate();
  const file = get('input[type=file]');
  const choices = root.querySelectorAll('[data-example]');
  let current = 'early', revision = 0;
  const show = (plan, key) => {
    const result = compare(plan);
    get('.sp-error').textContent = '';
    for (const button of choices) button.setAttribute('aria-pressed', String(button.dataset.example === key));
    // Output contains only computed numbers, validated dates and fixed labels.
    get('.sp-result').innerHTML = decision(result, !key);
    get('.sp-landing').hidden = !result.marks;
    get('.sp-landing').innerHTML = result.marks ? landingContext(result, !key) : '';
    get('.sp-notice').textContent = [get('.sp-verdict').innerText.trim(),result.signals?.warning].filter(Boolean).join(' ');
  };
  function choose(key) {
    revision++;
    current = key;
    show(example(key), key);
  }
  for (const button of choices) button.addEventListener('click', () => choose(button.dataset.example));
  choose(current);
  get('.sp-open').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const selected = file.files[0];
    if (!selected) return;
    file.value = '';
    const id = ++revision;
    try {
      if (selected.size > 2_000_000) throw Error('Choose a comparison JSON below 2 MB.');
      const plan = JSON.parse(await selected.text());
      if (id !== revision) return;
      if (!Array.isArray(plan?.days) || !plan.days.every(row => typeof row?.day === 'string' &&
          ['a','b'].every(k => Number.isSafeInteger(row[k]?.total) && row[k].total <= 100_000_000))) {
        throw Error('Choose a frozen comparison with daily totals for A and B.');
      }
      show(plan, null);
    } catch (error) {
      if (id !== revision) return;
      for (const button of choices) button.setAttribute('aria-pressed','false');
      get('.sp-result').replaceChildren();
      get('.sp-landing').hidden = true;
      get('.sp-landing').replaceChildren();
      get('.sp-notice').textContent = '';
      get('.sp-error').textContent = error instanceof SyntaxError || error instanceof TypeError
        ? 'Open a First Tap comparison JSON file with a target, starting point and daily totals.' : error.message;
    }
  });
  get('.sp-download').addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(example(current), null, 2)], {type:'application/json'}));
    link.download = 'made-up-' + current + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  return () => { revision++; root.remove(); };
}
