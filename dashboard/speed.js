import { mountAdvice } from './advice.js';
import { speedRows, speedBuilds, targets, repeatWindow } from './src/performance.js';

const names = {race:'Grand Torque', ferry:'Ferry Go Rising', engine:'my-3D2dge'};
const starts = {a:'A · Original', b:'B · Rain'};
const newGame = {
  'my-3d2dge':'New Game measured 240 × 44 CSS pixels on the test screen.',
  'drive-emberdeep-foundry':'New Game measured 118 × 13 CSS pixels on the test screen. A short button can be hard to hit even when the game runs smoothly.',
};
const labels = {lcp:'Largest item visible (LCP)', usable:'Play ready to tap', loaded:'Game page loaded', control:'First control'};
const tested = build => [...build.starts.values()].some(runs=>runs?.length);
const title = b => b.title + (b.version ? ' v'+b.version : '');
const credit = b => [b.model,b.effort].filter(Boolean).join(' · ');
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const valid = n => Number.isFinite(n) && n >= 0;
const seconds = n => valid(n) ? (n/1000).toFixed(2)+' s' : 'Unknown';
const gap = n => valid(n) ? +n.toFixed(1)+' ms' : 'Unknown';
const fps = n => valid(n) ? +n.toFixed(1)+' fps' : 'Unknown';
const badge = rating => `<span class="speed-badge" data-rating="${rating}">${rating}</span>`;
const missing = metric => metric.unknown ? `<small>${metric.unknown} missing</small>` : '';

function chart(values,flag) {
  const ceiling = Math.max(60, ...values);
  const bars = values.map((n,i)=>{
    const label = valid(n) ? +n.toFixed(1) : '?';
    const tag=i===flag ? ' · Longest interruption started here' : '';
    return `<li ${tag?'class="speed-flag"':''} title="Second ${i+1} · ${label} frames${tag}" aria-label="Second ${i+1} · ${label} frames${tag}">
      <b>${label}</b><i style="height:${valid(n) ? 100*n/ceiling : 0}%"></i></li>`;
  });
  return `<figure class="speed-plot">
    <figcaption>Frames drawn each second · Median</figcaption>
    <ol class="speed-bars">${bars.join('')}</ol>
    <div aria-hidden="true"><span>1s</span><span>5s</span><span>10s</span><span>15s</span></div>
  </figure>`;
}

function details(runs, rates, profile, date) {
  const row = (label, cells) => `<tr><th scope="row">${label}</th>${cells.map(s=>`<td>${escape(s)}</td>`).join('')}</tr>`;
  const times = Object.entries(labels);
  return `<details class="panel">
    <summary>All runs and test conditions</summary>
    <p>${escape(date)} · ${escape(profile.browser)} · ${escape(profile.width)} × ${escape(profile.height)} CSS pixels.
      Download ${escape(profile.mbps)} Mb/s, latency ${escape(profile.latency)} ms, CPU slowdown ${escape(profile.cpu)}×.
      The browser emulates a phone’s touch screen. The desktop supplies the graphics processor. For the timed run, Play opens a local copy of the game. The public mock page opens a screenshot instead.</p>
    <div class="speed-table"><table aria-label="Readings by run">
      <thead><tr><th>Reading</th>${runs.map((_,i)=>`<th>Run ${i+1}</th>`).join('')}</tr></thead>
      <tbody>${times.map(([key,label])=>row(label,runs.map(run=>gap(run[key])))).join('')}
      ${row('Frames per second',rates.map(fps))}
      ${row('Longest gap',runs.map(run=>gap(run.worst)))}
      ${row('Gap began at',runs.map(run=>seconds(run.worstAt)))}
      ${row('Gaps over 100.5 ms',runs.map(run=>valid(run.stalls)?run.stalls:'Unknown'))}
      ${row('95th percentile gap',runs.map(run=>gap(run.p95)))}
      ${row('Graphics',runs.map(run=>run.renderer || 'Unknown'))}</tbody>
    </table></div>
    <p>Each run’s frame rate counts the frames drawn over 15 seconds. Each bar takes the middle reading for that second across runs. A phone may display a different number of frames.</p>
  </details>
  <details class="panel">
    <summary>How to read the ratings</summary>
    <p>Largest Contentful Paint (LCP) measures when the largest visible image or text appears. We use <a href="https://web.dev/articles/lcp" target="_blank" rel="noreferrer">Google’s LCP cutoffs</a> here. These are lab medians. The other targets are First Tap’s own.</p>
    <table aria-label="Load time targets"><thead><tr><th>Reading</th><th>Good up to</th><th>Slow above</th></tr></thead>
      <tbody>${times.map(([key,label])=>row(label,targets[key].map(n=>n/1000+' s'))).join('')}</tbody>
    </table>
    <p><b>Smooth</b> means a median of at least 50 frames per second and no gap above 100.5 ms. <b>Rough</b> means below 30 fps or any gap of at least 250 ms. <b>Check</b> falls between the two ratings.</p>
    <p><b>Unknown</b> means a reading is missing. We show the numbers we have and withhold that rating.</p>
  </details>`;
}

function results(selected, data) {
  const {runs,times,fps:rate,gap:pause,seconds:bins,rating,rates} = selected;
  if (!runs.length) return '<section class="panel"><h2>No speed checks yet</h2><p>We have no automated readings for this selection. Choose a tested build above.</p></section>';
  const reading = key => {
    const m = times[key];
    return `<div class="speed-line"><span>${labels[key]}</span><b>${m.median===null?'':seconds(m.median)}${missing(m)}</b>${badge(m.rating)}</div>`;
  };
  const control = times.control;
  const at=runs[pause.run-1]?.worstAt;
  const flag=valid(at) && pause.worst>100.5 ? Math.floor(at/1000) : -1;
  const repeated=repeatWindow(runs);
  const reminder=repeated ? `In all ${runs.length} runs, the longest gap began between ${seconds(repeated.first)} and ${seconds(repeated.last)}. Check this moment on a phone.`
    : `Watch second ${flag+1}. The longest gap started ${seconds(at)} into run ${pause.run}.`;
  const worst = (m,format) => m.run ? format(m.worst)+' · Run '+m.run : 'Unknown';
  return `${runs.length===1?'<p class="speed-single">One cold start so far. Repeat this check before comparing builds.</p>':''}<div class="speed-cards">
    <section class="panel">
      <div class="speed-heading"><h2>From Play to control</h2>${badge(control.rating)}</div>
      <div class="speed-value"><strong>${seconds(control.median)}</strong> Median ${missing(control)}</div>
      <p>Includes menus and any countdown.</p>
      <h3>From opening the ${selected.arm?'landing':'sample'} page</h3>${reading('lcp')}${reading('usable')}
      <h3>From pressing Play</h3>${reading('loaded')}
      <div class="speed-worst">Slowest to control <b>${worst(control,seconds)}</b></div>
    </section>
    <section class="panel">
      <div class="speed-heading"><h2>First 15 seconds of play</h2>${badge(rating)}</div>
      <div class="speed-value"><strong>${fps(rate.median)}</strong> Median ${missing(rate)}</div>
      <p>Long gaps between frames can feel like a freeze.</p>
      ${chart(bins,flag)}
      ${flag<0?'':`<p class="speed-when">${reminder}</p>`}
      <div class="speed-worst">Longest frame gap <b>${worst(pause,gap)}${missing(pause)}</b></div>
    </section>
  </div>
  ${details(runs,rates,data.profile,data.date)}`;
}

function compare(rows, selected) {
  const race = selected.build.family==='race';
  const cell = (value,rating) => `<td>${value==='Unknown'?'':value}${badge(rating)}</td>`;
  const lines = rows.map((row,i)=>{
    const {build,arm,times,gap:pause,fps:rate,rating} = row;
    const name = race ? starts[arm] : build.family==='engine' ? title(build) : credit(build);
    const timesList = Object.keys(labels).map(k=>cell(seconds(times[k].median),times[k].rating));
    return `<tr><th scope="row"><button data-row="${i}" aria-pressed="${row===selected}">${escape(name)}</button></th>
      ${timesList.join('')}${cell(fps(rate.median),rating)}<td>${gap(pause.worst)}</td></tr>`;
  });
  return `<section class="panel speed-compare">
    <h2>Compare ${race?'starts':'builds'}</h2>
    <p>Choose a ${race?'start':'build'} to inspect its median waits and frame rate.</p>
    <table><thead><tr><th>${race?'Start':'Build'}</th><th>LCP</th><th>Play ready</th><th>Game page</th>
      <th>Control</th><th>Motion</th><th>Worst gap</th></tr></thead><tbody>${lines.join('')}</tbody></table>
  </section>`;
}

async function read(file) {
  const response = await fetch(file,{cache:'no-cache'});
  if (!response.ok) throw Error('Speed checks unavailable.');
  return response.json();
}

export async function mountSpeed(panel, params, feedback, current) {
  const [catalog,data,preparation] = await Promise.all([read('./catalog.json'),read('./speed.json'),read('./preparation.json')]);
  if (!current()) return;
  const builds = speedBuilds(catalog,data.cases);
  const group = family => builds.filter(b=>b.family===family).sort((a,b)=>tested(b)-tested(a));
  panel.innerHTML = `<div class="speed">
    <p class="lead">Check how long it takes to start and how smoothly the game runs. Only real visits can tell us where players leave.</p>
    <section class="speed-pick speed-controls panel">
      <div class="speed-picture"></div>
      <div class="speed-tools">
        <div class="speed-selectors">
          <label>Game<select id="speed-game"></select></label>
          <label>Build<select id="speed-build"></select></label>
          <label>Start<select id="speed-arm"></select></label>
        </div>
        <p class="speed-info" role="status"></p>
        <a class="text-link"></a>
      </div>
    </section>
    <div class="speed-results"></div>
  </div>`;
  const find = selector => panel.querySelector(selector);
  const game = find('#speed-game'), picker = find('#speed-build'), arm = find('#speed-arm');
  for (const [family,label] of Object.entries(names)) if (group(family).length) game.add(new Option(label,family));
  const initial = builds.find(b=>b.id===params.get('build'));
  if (initial) game.value=initial.family;
  function fill() {
    picker.replaceChildren(...group(game.value).map(b=>{
      const name = b.family==='engine' ? title(b) : credit(b);
      return new Option(name+(tested(b)?'':' · No runs'),b.id);
    }));
  }
  let stopDemo;
  function draw() {
    stopDemo?.();
    stopDemo=undefined;
    const build = builds.find(b=>b.id===picker.value);
    const race = build?.family==='race';
    arm.parentElement.hidden = !race;
    const start = race ? arm.value : null;
    const info = find('.speed-info'), link = find('.text-link'), picture = find('.speed-picture');
    const output = find('.speed-results');
    picture.replaceChildren();
    link.hidden = !build;
    if (!build) {
      info.textContent = 'Choose a registered build.';
      output.textContent = 'There is no speed check for that link.';
      return;
    }
    const rows = speedRows(builds,build.family);
    const selected = rows.find(row=>row.build===build && row.arm===start);
    const count = selected.runs.length;
    const context = [title(build),credit(build),starts[start]].filter(Boolean).join(' · ');
    const photo = document.createElement('a'), image = new Image();
    photo.href = race ? 'images/start-'+start+'.png' : 'images/screens/'+build.id+'/control.png';
    photo.target = '_blank';
    photo.rel = 'noreferrer';
    image.alt = context+' · Open the full screenshot at first control';
    image.onerror = ()=>{ photo.replaceWith('Picture unavailable'); };
    image.src = photo.href;
    photo.append(image);
    picture.append(photo);
    info.textContent = (build.family==='engine' ? credit(build)+' · ' : build.title!==names[build.family] ? title(build)+' · ' : '')+
      (count ? count+' automated '+(count===1?'run':'runs')+' · Emulated '+data.profile.device+' touch · Desktop graphics' : 'No measurements for this start');
    link.href = race ? '#promise' : '#campaigns?build='+build.id;
    link.textContent = race ? 'Review ad and game →' : 'Review sample ad →';
    output.innerHTML = results(selected,data)+compare(rows,selected);
    if (Object.hasOwn(newGame,build.id)) {
      const note = document.createElement('p');
      note.className = 'speed-target';
      note.textContent = newGame[build.id];
      output.querySelector('details, .speed-compare').before(note);
    }
    if (count) {
      const advice = document.createElement('div');
      advice.className = 'asset-host';
      output.querySelector('.speed-cards').after(advice);
      stopDemo = mountAdvice(advice,selected,preparation);
    }
    for (const button of output.querySelectorAll('[data-row]')) {
      button.onclick = ()=>{
        const row = rows[button.dataset.row];
        picker.value = row.build.id;
        if (race) arm.value = row.arm;
        draw();
        (race?arm:picker).focus({preventScroll:true});
        find('.speed-pick').scrollIntoView({block:'start'});
      };
    }
    feedback('Speed check · '+context);
    const query = new URLSearchParams({build:build.id});
    if (race) query.set('arm',start);
    history.replaceState(history.state,'','#speed?'+query);
  }
  fill();
  for (const [key,label] of Object.entries(starts)) arm.add(new Option(label,key));
  if (params.has('build')) picker.value=params.get('build');
  if (params.get('arm')==='b') arm.value='b';
  game.onchange=()=>{fill();draw();};
  picker.onchange=arm.onchange=draw;
  draw();
  return ()=>stopDemo?.();
}
