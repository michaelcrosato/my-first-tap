// A small example. Try a corner, the middle and the opposite corner.
import { firstTap } from '../../first-tap.js';

const get = id => document.getElementById(id);
const grid = get('grid');
const demo = document.documentElement.hasAttribute('data-demo');
let embedded = false;
if (demo) {
  try { embedded = parent !== window && location.origin !== 'null' && parent.location.origin === location.origin; }
  catch { /* An unrelated page cannot receive a practice visit. */ }
  get('yes').classList.remove('quiet');
  get('yes').textContent = 'Play with a report';
  get('no').textContent = 'Play without tracking';
  get('choice').querySelector('p').textContent = 'With a report, your moves and time are measured only in this tab. Nothing is sent.';
  message('Can you light all nine tiles? Choose how to play.');
  grid.hidden = true;
}
let allowed = false, lights = [], progress, loading, waitingForMove = false;
let saved = null;

function publish(visit, notice, refresh = false) {
  if (!allowed || !embedded) return;
  saved = visit;
  parent.postMessage({ type:'first-tap:demo', visit, ...(refresh && { refresh:true }) }, location.origin);
  if (notice) {
    get('status').textContent = notice;
    waitingForMove = false;
  }
}
const neighbours = (i, j) => Math.abs(i % 3 - j % 3) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) <= 1;
function flip(i) {
  lights = lights.map((on, j) => neighbours(i, j) ? !on : on);
  lights.forEach((on,j) => grid.children[j].setAttribute('aria-pressed', String(on)));
}
function puzzle() {
  lights = Array(9).fill(true);
  [0,4,8].forEach(flip);
}
function message(text) { get('message').textContent = text; }

for (let i = 0; i < 9; i++) {
  const button = document.createElement('button');
  button.setAttribute('aria-label', 'Tile ' + (i + 1));
  button.onclick = () => {
    if (waitingForMove) {
      waitingForMove = false;
      get('status').textContent = 'Keep tapping. Time updates with each move.';
    }
    flip(i);
    if (lights.every(Boolean)) {
      firstTap.end();
      publish(firstTap.visit(), 'Puzzle solved.');
      grid.inert = true;
      message('All nine are shining. Nice work!');
      get('pause').hidden = true;
      get('again').hidden = false;
      if (demo) get('again').focus({ preventScroll:true });
    }
  };
  grid.append(button);
}
puzzle();

function choose(count) {
  allowed = count;
  waitingForMove = count && embedded;
  get('choice').hidden = true;
  get('play').hidden = demo;
  get('export').hidden = !count;
  get('reset').hidden = !demo || count;
  if (demo) {
    grid.hidden = false;
    if (embedded) parent.postMessage({type:'first-tap:choice', count}, location.origin);
  }
  if (count) {
    firstTap.start({ allowed:() => allowed, instrumented:true, ...(demo && { memoryOnly:true, newVisit:true, directStart:true, game:"#grid button" }) });
    if (demo) {
      firstTap.pageLoaded();
      firstTap.loaded();
      get('meter').hidden = false;
      get('time').value = 0;
      get('elapsed').textContent = '0 / 15 s';
      get('status').textContent = embedded ? 'Your first move starts the clock.' : 'Save a copy before you leave.';
    }
    let reached = false;
    progress = setInterval(() => {
      const row = firstTap.visit();
      const seconds = Math.min(15, Math.floor(row?.seconds ?? 0));
      if (demo && seconds !== get('time').value) {
        get('time').value = seconds;
        get('elapsed').textContent = seconds + ' / 15 s';
      }
      if (seconds >= 15 && !reached) {
        reached = true;
        if (embedded) publish(row, '15 seconds reached.');
        else {
          get('status').textContent = '15 seconds of active play reached. Save your visit below.';
          clearInterval(progress);
        }
      } else if (saved && row && (row.active !== saved.active || row.seconds !== saved.seconds)) {
        // Refresh an existing dashboard report at most once per meter tick.
        // This includes the first move after an early save and later replays.
        publish(row, null, true);
      }
    }, 250);
  }
  if (demo) begin();
}
get('yes').onclick = () => choose(true);
get('no').onclick = () => { if (!demo) firstTap.stop(); choose(false); };
get('reset').onclick = get('stop').onclick = () => {
  publish(null);
  clearInterval(progress);
  if (allowed) firstTap.stop();
  allowed = false;
  get('export').hidden = true;
  if (demo) {
    clearTimeout(loading);
    for (const key of ['play','begin','again','pause','reset']) get(key).hidden = true;
    grid.inert = true;
    puzzle();
    get('choice').hidden = false;
    grid.hidden = true;
    if (embedded) parent.postMessage({type:'first-tap:choice', count:null}, location.origin);
    message('Ready for another puzzle? Choose how to play.');
    get('yes').focus({ preventScroll:true });
  }
};
get('play').onclick = () => {
  get('play').hidden = true;
  // This game is on the same page, so its page is already loaded.
  firstTap.pageLoaded();
  message('Preparing the puzzle…');
  loading = setTimeout(() => {
    firstTap.loaded();
    message('Tap a tile to flip it and the tiles beside it. Diagonals stay put.');
    get('begin').hidden = false;
    if (demo) get('begin').focus({ preventScroll:true });
  }, 300);
};
function begin() {
  get('begin').hidden = get('again').hidden = true;
  get('pause').hidden = false;
  get('pause').textContent = 'Pause';
  grid.inert = false;
  message(demo ? 'Light all nine tiles. Tap to flip a tile and its neighbours, except diagonals.' : 'Light all nine tiles. Each tap flips a tile and its neighbours.');
  firstTap.control();
  if (demo) grid.firstElementChild.focus({ preventScroll:true });
}
get('begin').onclick = begin;
get('again').onclick = () => {
  puzzle();
  firstTap.replay();
  begin();
  publish(firstTap.visit(), 'Same visit.');
};
get('pause').onclick = () => {
  if (grid.inert) return begin();
  firstTap.pause();
  grid.inert = true;
  message('Paused. The lights will wait.');
  get('pause').textContent = 'Resume';
};
get('save').onclick = () => {
  const row = firstTap.visit();
  if (!row) return;
  if (embedded) return publish(row, 'Visit saved. New moves update your report.');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(row) + '\n'], {type:'application/x-ndjson'}));
  link.download = 'visit.jsonl';
  link.click();
  get('status').textContent = 'Download started. Look for visit.jsonl in your downloads.';
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

// The puzzle module can finish loading after the first paint.
get('yes').disabled = get('no').disabled = false;
