import { mountFeedback } from './feedback.js';
import { readRows } from './src/deltas.js';
import { renderReport } from './src/render.js';

const byId = id => document.getElementById(id);
const path = {
  overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  game:'M8 6h8q4 0 5 5l1 6q-1 5-5 1l-2-2H9l-2 2q-4 4-5-1l1-6q1-5 5-5M6 11h4M8 9v4M15 12h.1M18 10h.1',
  report:'M3 3v18h18M8 16v-5M13 16V6M18 16V9',
  picture:'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4M15 8a1 1 0 1 0 .01 0',
  target:'M12 2a10 10 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0M12 12h.01',
  people:'M9 12a4 4 0 1 0-.01 0M2 21v-2q0-4 7-4t7 4v2M16 5q6 3 0 6M18 15q4 1 4 6',
  split:'M5 21v-4q0-5 7-5t7-5V3M16 6l3-3 3 3M5 12V3M2 6l3-3 3 3',
  book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
  message:'M5 4h14q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 2-2M8 9h8M8 13h5',
  menu:'M3 6h18M3 12h18M3 18h18', arrow:'M4 12h16m-6-6 6 6-6 6',
  external:'M14 3h7v7M21 3 10 14M10 4H4v16h16v-6', code:'m8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18',
  check:'m5 12 4 4L19 6',clock:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',
};
const icon = key => '<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="'+path[key]+'"/></svg>';
const nav = {
  overview:['Overview','overview'], 'night-lights':['Night Lights','game'],report:['Visit report','report'],
  promise:['Promise check','picture'],predictions:['Predictions','target'],volunteers:['Volunteer test','people'],
  'split-test':['Split test','split'],feedback:['Feedback','message'],guide:['Testing guide','book'],
};
const groups = [
  ['', ['overview']], ['Try a visit',['night-lights','report']],
  ['Grand Torque',['promise','predictions','volunteers','split-test']], ['Team',['feedback']],
];
const panel = byId('panel');
const menu = byId('menu');
const visitKey = 'first-tap:practice';
let visit = null, cleanup, route, previous, custom, reportMode, frame;
try { visit = JSON.parse(sessionStorage.getItem(visitKey)); if (visit) readRows([visit]); } catch { visit = null; }

byId('navigation').innerHTML = groups.map(([label,keys]) =>
  '<div>'+(label?'<h2>'+label+'</h2>':'')+keys.map(key =>
    '<a href="#'+key+'">'+icon(nav[key][1])+nav[key][0]+'</a>').join('')+'</div>').join('');
for (const node of document.querySelectorAll('[data-icon]')) node.insertAdjacentHTML('afterbegin',icon(node.dataset.icon));
function drawer(open) {
  document.body.classList.toggle('drawer', open);
  byId('shade').hidden = !open;
  menu.setAttribute('aria-expanded',String(open));
  if (open) document.querySelector('#navigation a').focus();
}
menu.onclick = () => drawer(true);
byId('shade').onclick = () => drawer(false);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { drawer(false); menu.focus(); } });
document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a) return;
  drawer(false);
  if (a.hash === '#main') { e.preventDefault(); byId('main').focus(); }
  if (a.dataset.mode) reportMode = a.dataset.mode;
});
const link = (to, label, cls='btn') => '<a class="'+cls+'" href="#'+to+'">'+label+icon('arrow')+'</a>';
const external = (to,label) => '<a class="external" target="_blank" rel="noreferrer" href="'+to+'">'+label+icon('external')+'</a>';
const board = '<div class="puzzle-art" aria-hidden="true">'+[0,1,1,1,0,1,1,1,0].map(on => on?'<i class="on"></i>':'<i></i>').join('')+'</div>';
const practice = () => visit ? Math.max(0,visit.seconds ?? 0) : 0;
function milestones() {
  const t = practice();
  return '<div class="meter-top"><span>Active play</span><strong>'+t.toFixed(1)+'<small> s</small></strong></div>'+
    '<div class="ticks">'+[5,15,60].map(n=>'<span class="'+(t>=n?'hit':'')+'"><i>'+icon('check')+'</i>'+n+'s</span>').join('')+'</div>';
}

function overview() {
  panel.innerHTML = `
    <p class="lead">Try a game, check what counted, and share what got in your way.</p>
    <div class="hero-grid">
      <section class="play-card">
        <div class="constellation" aria-hidden="true"></div>${board}
        <div class="hero-copy">
          <span class="overline">${icon('game')} Start here</span>
          <h2>Night Lights</h2>
          <p>Tap the tiles for 15 seconds. Then check your play report.</p>
          ${link('night-lights',visit?'Play again':'Start playtest','btn gold')}
        </div>
      </section>
      <section class="panel progress-card">
        <h2>Your practice visit</h2>
        ${milestones()}
        <p>${visit ? 'This tab only. Kept separate from sample visits.' : 'Play the demo to see your progress here.'}</p>
        <a href="#report" class="text-link" data-mode="${visit?'visit':'sample'}">${visit?'View visit report':'Open sample report'}${icon('arrow')}</a>
      </section>
    </div>
    <section class="routes">
      <div class="section-title">
        <div><h2>From ad to first race</h2><p>Grand Torque · Original phone experience</p></div>
        ${link('promise','Compare screens','text-link')}
      </div>
      <div class="triptych">
        ${[
          ['ad.jpg','The ad','A pit stop in the rain','ad'],
          ['landing.png','Landing page','The same wet cockpit','landing'],
          ['race.png','First race','A dry track, seen from behind','race'],
        ].map(([file,label,sub,kind],i)=>`<a class="panel scene ${kind}" href="#promise"><img src="images/${file}" alt=""><div><span class="index">0${i+1}</span><div><h3>${label}</h3><p>${sub}</p></div></div></a>`).join('')}
      </div>
    </section>
    <div class="next-row">
      <a class="panel next" href="#predictions">${icon('target')}<div><h3>Compare predictions</h3><p>Where would a new player tap?</p></div>${icon('arrow')}</a>
      <a class="panel next" href="#volunteers">${icon('people')}<div><h3>Try the volunteer flow</h3><p>Six pictures, five seconds each.</p></div>${icon('arrow')}</a>
    </div>
    <p class="quiet">The team demo uses sample visits. No live player counts or volunteer answers are published.</p>`;
}

function demo() {
  panel.innerHTML = `<p class="lead">Choose Use local counts to see your own report.</p><div class="demo-layout">
  <iframe class="play-frame" title="Night Lights puzzle" src="play/"></iframe>
  <div class="demo-aside"><section class="panel box"><h2>How to test</h2>
  <ol class="steps"><li>Choose <b>Use local counts</b>, then <b>Play</b> and <b>Start puzzle</b>.</li>
  <li>Tap a tile every second or two. Try a pause, or hold a tile. A pause stops the clock.</li>
  <li>Choose <b>Save</b> to see what counted. Solving the puzzle or reaching 15 seconds also updates your report.</li></ol>
  </section><section class="panel progress-card" id="practice" aria-live="polite"></section></div></div>`;
  frame = panel.querySelector('iframe');
  updatePractice();
}
function updatePractice(){
  byId('practice').innerHTML = '<h2>'+(visit?'Practice saved':'Your practice visit')+'</h2>'+milestones()+
    (visit?'<a href="#report" data-mode="visit" class="btn">View my report'+icon('arrow')+'</a>':'<p>Waiting for your first save.</p>');
}
addEventListener('message', e=>{
  if (e.origin!==location.origin || !frame || e.source!==frame.contentWindow || e.data?.type!=='first-tap:demo') return;
  const item = e.data.visit;
  if (item !== null) {
    if (!Number.isFinite(item?.seconds ?? 0)) return;
    try { readRows([item]); } catch { return; }
  }
  visit = item;
  reportMode = item ? 'visit' : 'sample';
  try { if (visit) sessionStorage.setItem(visitKey,JSON.stringify(visit)); else sessionStorage.removeItem(visitKey); } catch {}
  if (route === 'night-lights') updatePractice();
});
function download(data, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data); a.download = name; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}

let css;
async function reports() {
  reportMode ||= visit?'visit':'sample';
  if (reportMode==='visit' && !visit) reportMode='sample';
  panel.innerHTML = `<p class="lead">Choose one source. Your practice visit and the made-up example stay separate.</p>
  <div class="toolbar"><div class="toggle"><button id="sample">Sample report</button><button id="visit" ${visit?'':'disabled'}>My visit</button></div>
    <button class="outline" id="load">Open file</button><input type="file" accept=".json,.jsonl,.ndjson" id="file" hidden>
    <button class="outline" id="download">Save report</button></div>
    <p class="quiet" id="status" role="status"></p><iframe title="First Tap report" class="viewer" sandbox="allow-same-origin"></iframe>`;
  const viewer=panel.querySelector('iframe');
  const status=byId('status');
  css ??= await fetch('src/report.css').then(r=>r.text());
  if(!viewer.isConnected) return;
  async function show(mode) {
    let html;
    if (mode==='sample') {
      html=await fetch('example.html').then(r=>r.text());
      status.innerHTML='Made-up data · <a href="example.jsonl" download>Download the example visits</a>.';
    } else {
      const own = mode==='visit';
      html=renderReport(css,own?{title:'Night Lights',subtitle:'Your practice visit only. One trial checks the wiring. It cannot establish a trend.',counts:readRows([visit])}:custom);
      status.innerHTML=own?'<button class="plain" id="download-row">Download visit</button> · <button class="plain" id="forget">Clear practice visit</button>':'Local file · Read in this tab only.';
    }
    if (!viewer.isConnected) return;
    reportMode=mode;
    for (const id of ['sample','visit']) byId(id).setAttribute('aria-pressed',String(id===mode));
    viewer.srcdoc=html;
    byId('download').onclick=()=>download(new Blob([html],{type:'text/html'}),'first-tap-report.html');
    if (mode==='visit') {
      byId('download-row').onclick=()=>download(new Blob([JSON.stringify(visit)+'\n'],{type:'application/x-ndjson'}),'visit.jsonl');
      byId('forget').onclick=()=>{visit=null;try { sessionStorage.removeItem(visitKey); } catch {} reports();};
    }
  }
  byId('sample').onclick=()=>show('sample');
  byId('visit').onclick=()=>show('visit');
  byId('load').onclick=()=>byId('file').click();
  byId('file').onchange=async event=>{
    const f=event.target.files[0];
    if(!f) return;
    try {
      if (f.size>8*1024*1024) throw Error();
      const raw=(await f.text()).trim();
      if (!raw) throw Error();
      const input=f.name.endsWith('.json') ? JSON.parse(raw) : raw.split(/\r?\n/).filter(line=>line.trim()).map(line=>JSON.parse(line));
      custom=Array.isArray(input) ? {title:'Imported visits',counts:readRows(input)} : input.kind==='players' ? {counts:input} : input;
      if (!custom.counts && !custom.tables?.length) throw Error();
      await show('import');
    } catch { status.textContent='Check the file. Choose a First Tap counts JSON or visits JSONL up to 8 MB.'; }
    event.target.value='';
  };
  return show(reportMode);
}

function review(key) {
  const intro = {
    promise:'Compare the ad, the landing page and the race. Edit the verdicts and export your review.',
    predictions:'Compare two models on the same six pictures. Tap the markers to inspect their guesses.',
    volunteers:'Try the six screens in a separate tab. Copy the result code back here to score your practice run.',
  };
  const page='review/'+key+'.html';
  panel.innerHTML = `<p class="lead">${intro[key]}</p><div class="toolbar">${key==='volunteers'?'<a class="btn" href="volunteer/" target="_blank" rel="noreferrer">Open practice test '+icon('external')+'</a>':''}
    ${external(page,'Open full screen')}</div>
    <iframe class="viewer" src="${page}" title="${nav[key][0]}"></iframe>`;
}

function guide(){
  panel.innerHTML=`<p class="lead">You only need a browser. Use the same tab to keep your practice visit.</p>
    <section class="panel box guide"><h2>A five-minute team check</h2>
      <ol class="steps">
        <li><a href="#night-lights">Play Night Lights</a>. Use local counts, start the puzzle and make moves for at least 15 seconds. Try Pause, then Resume.</li>
        <li><a href="#report">Check your visit</a>. Menu time should be outside active play. Switch to the sample to see how unknown results appear.</li>
        <li><a href="#promise">Review Grand Torque</a>. Compare the ad to the first race. Mark any promise you think is broken and write why.</li>
        <li><a href="#predictions">Compare model guesses</a>. Check where their top taps land on the picture.</li>
        <li><a href="#volunteers">Rehearse the volunteer test</a>. Copy your practice code back to the scorer. Keep it separate from real volunteers.</li>
        <li><a href="#split-test">Try the split test</a>. Use Preview A and Preview B to try both races outside the live comparison. Look for a result that is too early to call. All numbers in the simulator are made up.</li>
        <li><a href="#feedback">Log feedback</a>. Include the feature, what you tried, what happened and what you expected. No names, visitor data or keys.</li>
      </ol>
      <h2>Combine the team's notes</h2>
      <p>Notes live in this browser only. Choose <b>Export JSON</b> on Feedback and give the file to your team lead. The lead can use <b>Import JSON</b> for each teammate's file to combine notes. A different browser or computer starts empty.</p>
      <p>A first-time volunteer needs a fresh look at the pictures. Send volunteers only the study link, never the dashboard. The owner handles invitations.</p>
      ${link('night-lights','Start a playtest')}
    </section>`;
}
async function render() {
  const slug=location.hash.slice(1);
  const key=Object.hasOwn(nav,slug) ? slug : 'overview';
  if (key===route) return;
  cleanup?.(); cleanup=null; frame=null; previous=route; route=key;
  drawer(false);
  const name = nav[key][0];
  const title = key==='overview' ? 'Team dashboard' : name;
  byId('title').textContent=title;
  byId('crumb').textContent=name;
  byId('give').hidden=key==='feedback';
  byId('title').hidden=key==='feedback';
  document.title=title+' · First Tap';
  for(const a of document.querySelectorAll('#rail a')) {
    if(a.hash==='#'+key) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
  }
  panel.replaceChildren();
  if (key==='overview') overview();
  if (key==='night-lights') demo();
  if (key==='report') await reports();
  if (key==='guide') guide();
  if (['promise','predictions','volunteers'].includes(key)) review(key);
  if (key==='feedback') cleanup=mountFeedback(panel,{context:({report:'Report',promise:'Promise',volunteers:'Volunteers'})[previous] || nav[previous]?.[0] || 'Overview'});
  if (key==='split-test') {
    const {mountSplit}=await import('./split.js');
    if(route===key) cleanup=mountSplit(panel);
  }
  if(previous) byId('main').focus({preventScroll:true});
  window.scrollTo(0,0);
}
addEventListener('hashchange',render);
render();
