import { demoData } from './demo-data.js';
import { mountFeedback } from './feedback.js';
import { readRows } from './src/deltas.js';
import { parseReportFile } from './src/report-input.js';
import { renderReport } from './src/render.js';

const byId = id => document.getElementById(id);
const path = {
  speed:'M3 18a10 10 0 1 1 18 0M12 14l5-6M5 18h14M12 13a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
  ad:'M3 8h5l11-5v16L8 14H3zM8 8v6M5 14l2 7h4l-2-6M22 9v4',
  overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  layers:'M2 7l10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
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
  overview:['Overview','overview'], builds:['Game builds','layers'], 'night-lights':['Play the demo','game'],report:['Your results','report'],
  promise:['Ad vs. game','picture'],predictions:['AI predictions','target'],volunteers:['Volunteer practice','people'],
  campaigns:['Mock campaigns','ad'],speed:['Speed checks','speed'],
  'split-test':['A/B testing','split'],feedback:['Give feedback','message'],guide:['Testing guide','book'],
};
const groups = [
  ['', ['overview']], ['Try a visit',['night-lights','report','builds','campaigns','speed']],
  ['Grand Torque',['promise','predictions','volunteers','split-test']], ['Team',['feedback']],
];
const panel = byId('panel');
const menu = byId('menu');
const visitKey = 'first-tap:practice';
let buildNotes = '', exampleNotes = '', pageNumber=0;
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
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('drawer')) { drawer(false); menu.focus(); } });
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
const practice = () => Number.isFinite(visit?.seconds) ? visit.seconds : null;
function journey(step) {
  const links = [['night-lights','Play'],['report','Understand'],['predictions','Explore']];
  return '<nav class="journey" aria-label="Demo steps">'+links.map(([to,label],i)=>{
    const done = i===0 && visit && step!==0;
    return `<a href="#${to}" ${step===i?'aria-current="step"':''}><span>${done?'✓':i+1}</span>${label}</a>`;
  }).join('')+'</nav>';
}
function milestones() {
  const t = practice();
  if (t===null) return '<p>'+(visit?.active===false?'No moves recorded yet.':'Active time is unknown.')+'</p>';
  return '<div class="meter-top"><span>Active play</span><strong>'+t.toFixed(1)+'<small> s</small></strong></div>'+
    '<div class="ticks">'+[5,15,60].map(n=>'<span class="'+(t>=n?'hit':'')+'"><i>'+icon('check')+'</i>'+n+'s</span>').join('')+'</div>';
}

function overview() {
  panel.innerHTML = `
    <p class="lead">Follow the path from an ad to 15 seconds of active play. Test one change at a time.</p>
    ${journey(visit?1:0)}
    <div class="hero-grid">
      <section class="play-card">
        <div class="constellation" aria-hidden="true"></div>${board}
        <div class="hero-copy">
          <span class="overline">${icon('game')} Start here</span>
          <h2>Night Lights</h2>
          <p>Try the puzzle for 15 seconds. See which moments count as active play.</p>
          ${link('night-lights',visit?'Play again':'Start your playtest','btn gold')}
        </div>
      </section>
      <section class="panel progress-card">
        ${visit ? `<h2>Your last saved visit</h2>${milestones()}<a href="#report" data-mode="visit" class="text-link">View my results ${icon('arrow')}</a>` :
        `<h2>Why 15 seconds?</h2><p>Opening a game is only the first step. How many new visitors stay long enough to play?</p>
        <a href="#report" data-mode="sample" class="text-link">See a sample report ${icon('arrow')}</a>`}
      </section>
    </div>
    <section class="panel compare-row">
      <a class="compare-link" href="#builds">
        <span class="compare-icon">${icon('layers')}</span>
        <div><h3>Compare game builds</h3><p>Compare two versions of the same scene, or take turns on one phone.</p></div>
        ${icon('arrow')}
      </a>
      ${link('builds?game=ferry&pair=1','Two-person test','outline')}
    </section>
    <div class="next-row quick-checks">
      <a class="panel next" href="#campaigns">${icon('ad')}<div><h3>Try a mock ad</h3><p>Follow Ferry Go Rising or my-3D2dge from ad to first move.</p></div>${icon('arrow')}</a>
      <a class="panel next" href="#speed">${icon('speed')}<div><h3>Check game speed</h3><p>See loading times and stalls in the first 15 seconds.</p></div>${icon('arrow')}</a>
    </div>
    <section class="routes">
      <div class="section-title">
        <div><h2>From ad to first race</h2><p>Grand Torque · Screenshot review</p></div>
        ${link('promise','Review screenshots','text-link')}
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

let counting = null, saved = false;
function demo() {
  counting = null;
  saved = false;
  panel.innerHTML = `${journey(0)}<div class="demo-layout">
  <iframe class="play-frame choosing" title="Night Lights puzzle" src="play/"></iframe>
  <div class="demo-aside"><section class="panel progress-card" id="practice" aria-live="polite"></section>
  <section class="panel box"><h2>Why 15 seconds?</h2>
  <p>Opening a game is easy to measure. Playing for 15 seconds tells us someone stayed long enough to try it.</p>
  <p>Your first move starts the clock. We count up to ten seconds between taps, once you tap again. Holding a control counts until you release it. Pauses and hidden tabs don’t count.</p></section></div></div>`;
  frame = panel.querySelector('iframe');
  updatePractice();
}
function updatePractice(){
  const box = byId('practice');
  panel.querySelector('.demo-layout').classList.toggle('has-results', saved && !!visit);
  if (counting===false) {
    box.innerHTML='<h2>Playing without tracking</h2><p>No report will be created for this game. Choose Start a new trial to change your mind.</p>';
  } else if (saved && visit) {
    // Keep the link mounted while the player keeps moving. A fresh time
    // should neither steal keyboard focus nor interrupt a tap on results.
    if (!box.querySelector('[data-progress]')) {
      box.innerHTML='<h2>Practice saved</h2><div data-progress aria-live="off"></div>'+
        '<a href="#report" data-mode="visit" class="btn">View my results'+icon('arrow')+'</a>';
    }
    box.querySelector('[data-progress]').innerHTML=milestones();
  } else {
    box.innerHTML = counting ? '<h2>Try a move</h2><p>Finish the puzzle or reach 15 seconds to see your results. Choose Save this visit to check earlier.</p>' :
      '<h2>Choose how to play</h2><p>Choose <b>Play with a report</b> to see your results. Either choice opens the puzzle immediately.</p>';
  }
}
addEventListener('message', e=>{
  if (e.origin!==location.origin || !frame || e.source!==frame.contentWindow) return;
  if (e.data?.type==='first-tap:choice') {
    counting=e.data.count;
    frame.classList.toggle('choosing',counting===null);
    saved=false;
    updatePractice();
    // A shorter choice panel can leave both actions above the phone's
    // viewport after clearing a trial at the bottom of the puzzle.
    if (counting===null) requestAnimationFrame(()=>{
      if (frame?.classList.contains('choosing') && frame.getBoundingClientRect().top < byId('bar').offsetHeight) {
        frame.scrollIntoView({block:'center'});
      }
    });
    return;
  }
  if (e.data?.type!=='first-tap:demo') return;
  const item = e.data.visit;
  if (e.data.refresh && (!saved || counting!==true || !item)) return;
  if (item !== null) {
    if (!Number.isFinite(item?.seconds ?? 0)) return;
    try { readRows([item]); } catch { return; }
  }
  saved = !!item;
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

function samplePath() {
  const {total, stages} = demoData;
  const steps = [['arrived','Arrived'],['play','Chose Play'],['active','Started playing'],['s15','Played for 15s']];
  const rows = steps.map(([key,label])=>{
    const {reached,unknown} = stages[key];
    return `<div class="path-row"><span>${label}</span>
      <div class="path-track" aria-hidden="true"><i style="width:${100*reached/total}%"></i><i style="width:${100*unknown/total}%"></i></div>
      <b>${reached} of ${total}</b><span>${unknown} unknown</span></div>`;
  }).join('');
  return `<h2>Sample report · Orbit Run</h2><p>Each bar covers all ${total} made-up visits. Green shows who reached each step. Stripes show missing information. The report below calculates each rate from known results.</p>
    <div class="sample-path">${rows}</div>
    <p>Compare choosing Play with starting the game. Where would you look for a delay?</p>${link('night-lights','Try Night Lights','text-link')}`;
}

function summary(mode) {
  if (mode!=='visit') {
    return mode==='sample' ? samplePath() :
      '<h2>Imported report</h2><p>Only the file you opened is shown here. Unknown means the stage couldn’t be measured.</p>';
  }
  const t=practice();
  const headline=t>=15?'You reached 15 seconds of active play.':
    visit.completed?'You solved the puzzle!':visit.active===false?'You saved before your first move.':
    t===null?'Active time is unknown.':'You saved before 15 seconds.';
  const detail=visit.completed && t!==null && t<15 ? 'You finished early. That counts as a completion.' :
    'The 15-second mark helps us see who keeps playing after opening a game.';
  return `<h2>${headline}</h2>${milestones()}<p>${detail} The clock starts on your first move and adds up to ten seconds between taps. Holding a control counts until you release it. Pauses and hidden tabs don’t count.</p>
    <p class="quiet">This is one practice visit. ${visit.play===true ? 'The puzzle opens directly, so finding Play isn’t measured.' : ''}</p>
    <div class="toolbar">${link('predictions','Explore AI predictions')}${link('night-lights','Play again','text-link')}${link('feedback','Give feedback','text-link')}</div>`;
}
let css;
async function reports() {
  reportMode ||= visit?'visit':'sample';
  if (reportMode==='visit' && !visit) reportMode='sample';
  panel.innerHTML = `${journey(1)}<section class="panel progress-card" id="summary" aria-live="polite"></section>
  <div class="toolbar"><div class="toggle"><button id="sample">Sample report</button><button id="visit" ${visit?'':'disabled'}>My visit</button></div>
    <button class="outline" id="load">Open file</button><input type="file" accept=".json,.jsonl,.ndjson" id="file" hidden>
    <button class="outline" id="download">Save report</button></div>
    <p id="file-error" role="alert"></p><p class="quiet" id="status" role="status"></p><iframe title="First Tap report" class="viewer" sandbox="allow-same-origin"></iframe>`;
  const viewer=panel.querySelector('iframe');
  const status=byId('status');
  css ??= await fetch('src/report.css').then(r=>r.text());
  if(!viewer.isConnected) return;
  let revision=0;
  async function show(mode, candidate=custom) {
    const current=++revision;
    if (!viewer.isConnected) return;
    byId('file-error').textContent='';
    let html;
    if (mode==='sample') {
      html=await fetch('example.html').then(r=>r.text());
      if (!viewer.isConnected || current!==revision) return;
      status.innerHTML='Made-up data · <a href="example.jsonl" download>Download the example visits</a>.';
    } else {
      const own = mode==='visit';
      if (own) {
        const time = practice();
        const result = visit.completed ? 'Puzzle solved. ' : '';
        const duration = time === null ? (visit.active===false ? 'No moves yet.' : 'Active time unknown.') : time.toFixed(1)+' seconds of active play.';
        html=renderReport(css,{title:'Night Lights',subtitle:result+duration+' One practice visit in this tab.',counts:readRows([visit])});
      } else html=renderReport(css,candidate);
      if (!own) custom=candidate;
      status.innerHTML=own?'<button class="plain" id="download-row">Download visit</button> · <button class="plain" id="forget">Clear practice visit</button>':'Local file · Read in this tab only.';
    }
    if (!viewer.isConnected) return;
    byId('summary').innerHTML=summary(mode);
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
    const started=revision;
    if(!f) return;
    try {
      if (f.size>8*1024*1024) throw Error();
      const raw=(await f.text()).trim();
      if (started!==revision || !viewer.isConnected) return;
      const candidate = parseReportFile(raw,f.name);
      await show('import',candidate);
    } catch { if (viewer.isConnected) byId('file-error').textContent='Check the file. Choose a First Tap counts JSON or visits JSONL up to 8 MB.'; }
    event.target.value='';
  };
  return show(reportMode);
}

function comparePredictions() {
  const scenes = demoData.predictions;
  const select = byId('scene-choice');
  const viewer = panel.querySelector('iframe.viewer');
  const names = {'claude-opus-5-5':'Claude Opus 5.5','gpt-6.3-astra':'GPT-6.3 Astra'};
  select.replaceChildren(...scenes.map(({label},i)=>new Option(label,i)));
  let predictor = 0;
  // Keep the embedded review on the selected scene. A fragment in the frame URL
  // also scrolls the outer page, hiding the comparison on small phones.
  function showScene() {
    const doc = viewer.contentDocument;
    const selected = doc?.getElementById('picture-'+select.selectedIndex);
    const choice = selected?.querySelectorAll('.models>input')[predictor];
    if (!choice) return; // The frame can still be loading when the picker changes.
    for (const el of doc.querySelectorAll('section[id^="picture-"]')) el.hidden = el!==selected;
    choice.checked = true;
    viewer.contentWindow.scrollTo(0,0);
  }
  viewer.onload=()=>{
    const doc = viewer.contentDocument;
    if (!doc?.getElementById('picture-0')) return;
    for (const el of doc.querySelectorAll('header, aside, nav')) el.style.display='none';
    for (const [i,scene] of scenes.entries()) {
      const picture = doc.getElementById('picture-'+i);
      const heading = picture.querySelector('h2');
      heading.textContent = (i+1)+' · '+scene.label;
      heading.tabIndex = -1;
      picture.querySelector('figcaption').append('. Tap a marker to hide it. Tick its box to show it again.');
      for (const [j,input] of picture.querySelectorAll('.models>input').entries()) {
        const label = input.nextElementSibling;
        label.textContent = names[label.textContent] || label.textContent;
        input.onchange = ()=>{predictor=j;};
      }
    }
    // The ad links to a picture hidden by the embedded view's picker.
    for (const link of doc.querySelectorAll('section a[href^="#picture-"]')) {
      link.onclick = event=>{
        event.preventDefault();
        select.value = link.hash.slice('#picture-'.length);
        update();
        doc.querySelector(link.hash+' h2').focus({preventScroll:true});
      };
    }
    showScene();
  };
  viewer.src='review/predictions.html';
  function update(){
    const scene = scenes[select.selectedIndex];
    const grid = byId('forecast');
    grid.replaceChildren();
    for (const {model,tap,wait,nothing} of scene.models) {
      const card = document.createElement('div');
      card.innerHTML = `<h3></h3><div class="forecast-track" aria-hidden="true">
        <i style="width:${tap}%"></i><i style="width:${wait}%"></i><i style="width:${nothing}%"></i></div>
        <div class="forecast-labels"><span>Tap <b>${tap}</b></span><span>Wait <b>${wait}</b></span><span>Do nothing <b>${nothing}</b></span></div>`;
      card.querySelector('h3').textContent = names[model] || model;
      grid.append(card);
    }
    const target = 'review/predictions.html#picture-'+select.selectedIndex;
    showScene();
    panel.querySelector('a.external').href = target;
  }
  select.onchange = update;
  update();
}

function review(key) {
  if (key==='predictions') {
    panel.innerHTML = `${journey(2)}
      <section class="panel box forecast-box">
        <div class="forecast-heading"><h2>What would a new player do?</h2>
          <label>Grand Torque screen <select id="scene-choice"></select></label></div>
        <p>Grand Torque was built by GPT-6.3 Astra (persistent). Both models saw the same picture. Each predicts what 100 new players might do in five seconds. No player data is shown.</p>
        <div id="forecast" aria-live="polite"></div>
      </section>
      <div class="toolbar">${external('review/predictions.html','Open full screen')}${link('builds?game=race','Compare game builds','text-link')}</div>
      <iframe class="viewer" title="AI predictions"></iframe>`;
    comparePredictions();
    return;
  }
  const intro = {
    promise:'Review Grand Torque screenshots to see if the first race matches the ad. Edit the verdicts and export your review.',
    volunteers:'Try the six screens in a separate tab. Copy the result code back here to score your practice run.',
  };
  const page='review/'+key+'.html';
  panel.innerHTML = `<p class="lead">${intro[key]}</p><div class="toolbar">${key==='volunteers'?'<a class="btn" href="volunteer/" target="_blank" rel="noreferrer">Open practice test '+icon('external')+'</a>':''}
    ${key==='promise'?link('builds?game=race','Compare game builds','btn')+link('campaigns','Try mock ads','text-link')+link('speed','Check speed','text-link'):''}
    ${external(page,'Open full screen')}</div>
    <iframe class="viewer" src="${page}" title="${nav[key][0]}"></iframe>`;
}

function guide(){
  panel.innerHTML=`<p class="lead">You only need a browser. Use the same tab to keep your practice visit.</p>
    <section class="panel box guide"><h2>A five-minute team check</h2>
      <p>Two people are enough for a practice run. Take turns testing and observing. Compare what you expected, then log a note. Keep those observations separate from the volunteer study.</p>
      <ol class="steps">
        <li><a href="#builds">Compare game builds</a>. Choose two builds, or <a href="#builds?game=ferry&pair=1">start the ferry test without previewing it</a>. Each person gets one picture for five seconds. Pass the phone between turns, then discuss the two choices.</li>
        <li><a href="#campaigns">Try a mock campaign</a>. Tap through the ad, landing page, menu and first move. Switch the build at the same step to compare pictures.</li>
        <li><a href="#speed">Check speed</a>. Compare the time to control with the game's first 15 seconds. Open the runs to find a stall. These are automated phone checks.</li>
        <li><a href="#night-lights">Play Night Lights</a>. Choose Play with a report and make moves for at least 15 seconds. Try Pause, then Resume.</li>
        <li><a href="#report">Check your visit</a>. Pause and check that the clock stays still. The puzzle starts directly, so finding Play is unmeasured. Compare with the sample report.</li>
        <li><a href="#promise">Review Grand Torque</a>. Compare the ad to the first race. Mark any promise you think is broken and write why.</li>
        <li><a href="#predictions">Compare model guesses</a>. Check where their top taps land on the picture.</li>
        <li><a href="#volunteers">Rehearse the volunteer test</a>. Copy your practice code back to the scorer. Keep it separate from real volunteers.</li>
        <li><a href="#split-test">Try the split test</a>. Use Preview A and Preview B to try both races outside the live comparison. Look for a result that is too early to call. All numbers in the simulator are made up.</li>
        <li><a href="#feedback">Log feedback</a>. Include the feature, what you tried, what happened and what you expected. No names, visitor data or keys.</li>
      </ol>
      <h2>Combine the team's notes</h2>
      <p>Notes live in this browser only. Choose <b>Export JSON</b> on Feedback and give the file to your team lead. The lead can use <b>Import JSON</b> to combine notes, then filter by priority. A different browser or computer starts empty.</p>
      <p>For a public bug report, use <b>Report a public issue on GitHub</b> under Give feedback. Sign in to GitHub to submit it. Write a short example without private details. Nothing from your notes is copied automatically.</p>
      <p>A first-time volunteer needs a fresh look at the pictures. Send volunteers only the study link, never the dashboard. The owner handles invitations.</p>
      ${link('night-lights','Start a playtest')}
    </section>`;
}
async function render() {
  const slug=location.hash.slice(1).split('?')[0];
  const key=Object.hasOwn(nav,slug) ? slug : 'overview';
  if (key===route && !['builds','campaigns','speed'].includes(key)) return;
  if (route==='promise' && panel.querySelector('iframe')?.contentDocument?.body?.hasAttribute('data-unsaved')) {
    if (!confirm('Leave this review and discard edits? Choose Cancel to export your notes first.')) {
      history.replaceState(history.state,'','#promise');
      return;
    }
  }
  const page = ++pageNumber;
  cleanup?.(); cleanup=null; frame=null; previous=route; route=key;
  drawer(false);
  const name = nav[key][0];
  const title = key==='overview' ? 'Where do new players stop?' : name;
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
  if (key==='campaigns' || key==='speed') {
    exampleNotes='';
    try {
      const mount=key==='campaigns' ? (await import('./campaigns.js')).mountCampaigns : (await import('./speed.js')).mountSpeed;
      if (page!==pageNumber) return;
      const close=await mount(panel,new URLSearchParams(location.hash.split('?')[1]),text=>{exampleNotes=text;},()=>page===pageNumber);
      if (page!==pageNumber) close?.();
      else cleanup=close;
    } catch {
      if (page===pageNumber) panel.innerHTML='<p class="lead">This example could not load. Check the connection and reload.</p>';
    }
  }
  if (key==='builds') {
    buildNotes='';
    try {
      const {mountBuilds}=await import('./builds.js');
      if(page!==pageNumber) return;
      const close = await mountBuilds(panel, text=>{buildNotes=text;}, ()=>page===pageNumber);
      if(page!==pageNumber) return;
      cleanup=close;
    } catch {
      if(page===pageNumber) panel.innerHTML='<p class="lead">The build gallery could not load. Check the connection and reload the page.</p>';
    }
  }
  if (key==='feedback') cleanup=mountFeedback(panel,{steps:previous==='builds' ? buildNotes : ['speed','campaigns'].includes(previous) ? exampleNotes : '',context:({'night-lights':'Night Lights',report:'Report',promise:'Promise',predictions:'Predictions',volunteers:'Volunteers','split-test':'Split test'})[previous] || nav[previous]?.[0] || 'Overview'});
  if (key==='split-test') {
    const {mountSplit}=await import('./split.js');
    if(route===key) cleanup=mountSplit(panel);
  }
  if(previous) byId('main').focus({preventScroll:true});
  window.scrollTo(0,0);
}
addEventListener('hashchange',render);
render();
