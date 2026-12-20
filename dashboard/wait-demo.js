// A local rehearsal of two observed clocks. No game, progress estimate or
// results. A single timer wakes at the next second or recorded milestone.
export function mountWaitDemo(container,{family,arm,waitMs,documentMs,measured,allowPractice=true}) {
  if (!Number.isFinite(waitMs) || waitMs <= 5000) return ()=>{};
  const race = family==='race', rain = arm==='b';
  const hint = race ? (rain
    ? 'The rain race starts automatically. Touch Steer after the countdown.'
    : 'Choose Drive in the garage. Touch Steer after the countdown.')
    : family==='ferry' ? 'Choose Start shift. Drag the stick to move your ferry.'
    : 'Choose New Game. Move once the Wanderer lands.';
  const done = race ? (rain ? 'Loading done. Rain grid ready for countdown.' : 'Loading done. Garage ready.') : 'Game page loaded.';
  const separate = race && Number.isFinite(documentMs) && documentMs > 0 && documentMs < waitMs;
  const root = document.createElement('details');
  root.className = 'wait-demo';
  root.innerHTML = `
    <summary>Preview the loading hint</summary>
    <p class="wd-note">Rehearsal with ${measured?'the measured':'an example'} wait of about ${Math.round(waitMs/1000)} seconds. No game opens and nothing is saved.</p>
    <div class="wd-board" data-state="idle">
      <div class="wd-header"><strong role="status">Ready to try</strong><span role="timer">0 s elapsed</span></div>
      <ol aria-label="Loading milestones">
        <li>Play</li>${separate?'<li>Game page loaded</li>':''}<li>${race?'Loading done':'Game page loaded'}</li>
      </ol>
      <p>${hint}</p>
      ${allowPractice && waitMs>10000?`<div class="wd-practice" hidden>
        <p>Optional ${family==='engine'?'movement':'steering'} practice. Tap a direction or use the arrow keys.</p>
        <div class="wd-controls">
          <button type="button" data-side="left">← Left</button>
          <output aria-label="Practice position">Centre</output>
          <button type="button" data-side="right">Right →</button>
        </div>
      </div>`:''}
      <button type="button" class="wd-action">Try the hint</button>
    </div>`;
  container.append(root);
  const get = selector=>root.querySelector(selector);
  const board = get('.wd-board'), action = get('.wd-action'), practice = get('.wd-practice');
  const status = get('[role=status]'), elapsed = get('[role=timer]'), steps = [...root.querySelectorAll('li')];
  const controller = new AbortController();
  const options = {signal:controller.signal};
  let timer, start;
  function stage(index, text) {
    if (status.textContent===text) return;
    status.textContent = text;
    steps.forEach((step,i)=>{
      step.classList.toggle('wd-reached',i<=index);
      if (i===index) step.setAttribute('aria-current','step');
      else step.removeAttribute('aria-current');
    });
  }
  function stop(finished=false) {
    if (start==null) return;
    clearTimeout(timer);
    start = null;
    board.dataset.state = finished ? 'done' : 'idle';
    action.textContent = 'Replay';
    if (practice) {
      if (root.open && !document.hidden && practice.contains(document.activeElement)) action.focus({preventScroll:true});
      practice.hidden = true;
    }
    stage(finished ? steps.length-1 : -1, finished ? done : 'Preview stopped');
    elapsed.textContent = (finished ? +(waitMs/1000).toFixed(2) : 0)+' s elapsed';
  }
  function tick() {
    if (document.hidden || !root.open || !root.isConnected) return stop();
    const ms = performance.now()-start;
    if (ms>=waitMs) return stop(true);
    const seconds = Math.floor(ms/1000);
    elapsed.textContent = seconds+' s elapsed';
    if (separate && ms>=documentMs) stage(1,rain?'Preparing the rain grid':'Preparing the garage');
    else stage(0,'Opening the game page');
    const next = Math.min(waitMs,(seconds+1)*1000,separate && ms<documentMs ? documentMs : Infinity);
    timer = setTimeout(tick,Math.ceil(next-ms));
  }
  function move(side) {
    if (start==null || !practice) return;
    if (performance.now()-start>=waitMs) return stop(true);
    const marker = get('output');
    marker.dataset.side = side;
    marker.textContent = side==='left'?'Left':side==='right'?'Right':'Centre';
  }
  action.onclick = ()=>{
    if (start!=null) return stop();
    if (!root.open || document.hidden) return;
    start = performance.now();
    action.textContent = 'Stop preview';
    board.dataset.state = 'running';
    if (practice) { practice.hidden=false; move('centre'); }
    tick();
  };
  for (const button of root.querySelectorAll('button[data-side]')) button.onclick=()=>move(button.dataset.side);
  root.onkeydown = event=>{
    if (event.key==='Escape') { stop(); root.open=false; get('summary').focus(); }
    if (start==null || !practice || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key==='ArrowLeft' || event.key==='ArrowRight') {
      event.preventDefault();
      move(event.key==='ArrowLeft'?'left':'right');
    }
  };
  root.ontoggle = ()=>{if (!root.open) stop();};
  document.addEventListener('visibilitychange',()=>{if (document.hidden) stop();},options);
  window.addEventListener('pagehide',()=>stop(),options);
  window.addEventListener('hashchange',()=>stop(),options);
  return ()=>{controller.abort(); stop(); root.remove();};
}
