// A small example. Try a corner, the middle and the opposite corner.
import { firstTap } from '../../first-tap.js';

const get = id => document.getElementById(id);
const grid = get('grid');
let allowed = false, lights = [], progress;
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
    flip(i);
    if (lights.every(Boolean)) {
      firstTap.end();
      grid.inert = true;
      message('All nine are shining. Nice work!');
      get('pause').hidden = true;
      get('again').hidden = false;
    }
  };
  grid.append(button);
}
puzzle();

function choose(count) {
  allowed = count;
  get('choice').hidden = true;
  get('play').hidden = false;
  get('export').hidden = !count;
  if (count) {
    firstTap.start({ allowed:() => allowed, instrumented:true });
    progress = setInterval(() => {
      if (firstTap.visit()?.seconds >= 15) {
        get('status').textContent = '15 seconds of active play reached. Save your visit below.';
        clearInterval(progress);
      }
    }, 250);
  }
}
get('yes').onclick = () => choose(true);
get('no').onclick = () => { firstTap.stop(); choose(false); };
get('stop').onclick = () => {
  allowed = false;
  clearInterval(progress);
  firstTap.stop();
  get('export').hidden = true;
};
get('play').onclick = () => {
  get('play').hidden = true;
  // This game is on the same page, so its page is already loaded.
  firstTap.pageLoaded();
  message('Preparing the puzzle…');
  setTimeout(() => {
    firstTap.loaded();
    message('Tap a tile to flip it and the tiles beside it. Diagonals stay put.');
    get('begin').hidden = false;
  }, 300);
};
function begin() {
  get('begin').hidden = get('again').hidden = true;
  get('pause').hidden = false;
  get('pause').textContent = 'Pause';
  grid.inert = false;
  message('Light all nine tiles. Each tap flips a tile and its neighbours.');
  firstTap.control();
}
get('begin').onclick = begin;
get('again').onclick = () => { puzzle(); firstTap.replay(); begin(); };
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
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(row) + '\n'], {type:'application/x-ndjson'}));
  link.download = 'visit.jsonl';
  link.click();
  get('status').textContent = 'Download started. Look for visit.jsonl in your downloads.';
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
