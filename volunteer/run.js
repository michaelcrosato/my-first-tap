// Standalone test. No browser storage, live game, or outbound requests.
const $ = id => document.getElementById(id);
const study = JSON.parse($('study').textContent);
const picture = $('picture');
const fields = [...$('questions').querySelectorAll('textarea')];
for (const el of document.querySelectorAll('input,textarea')) {
  el.autocomplete = 'off';
  el.spellcheck = false;
}
let index = 0, answers = [], timer, shown, closed = false;

function page(name) {
  const next = $(name);
  for (const el of document.querySelectorAll('section')) el.hidden = el !== next;
  $('app').classList.toggle('showing', name === 'trial');
  $('stop').hidden = ['consent','stopped','share'].includes(name);
  next.tabIndex = -1;
  next.focus({ preventScroll:true });
  window.scrollTo(0,0);
}
function stop() {
  closed = true;
  clearInterval(timer);
  answers = [];
  $('recorded').textContent = $('copied').textContent = '';
  picture.removeAttribute('src');
  for (const el of document.querySelectorAll('input')) el.checked = false;
  for (const el of document.querySelectorAll('textarea')) el.value = '';
  page('stopped');
}
$('stop').onclick = $('clear').onclick = stop;
window.addEventListener('pagehide', stop);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !$('trial').hidden) stop();
});

$('agree').onchange = () => { $('start').disabled = !$('agree').checked; };
$('start').onclick = () => {
  if (!$('agree').checked) return;
  $('task').textContent = study.task;
  $('count').textContent = study.screens.length;
  page('instructions');
};

async function show() {
  const screen = study.screens[index];
  $('next').disabled = $('ready').disabled = true;
  $('progress').textContent = 'Picture ' + (index + 1) + ' of ' + study.screens.length;
  $('elapsed').textContent = screen.elapsed ? 'Unchanged for ' + screen.elapsed + 's' : '';
  $('words').textContent = index === 0 ? study.words : '';
  picture.src = screen.src;
  try { await picture.decode(); } catch { return stop(); }
  if (closed || document.hidden || picture.naturalWidth !== screen.width || picture.naturalHeight !== screen.height) return stop();
  $('time').textContent = '5 seconds';
  page('trial');
  shown = performance.now();
  timer = setInterval(() => {
    const left = Math.ceil(5 - (performance.now() - shown) / 1000);
    if (left <= 0) return finish('nothing');
    $('time').textContent = left + (left === 1 ? ' second' : ' seconds');
  }, 50);
}
function finish(action, point = {}) {
  if (closed || $('trial').hidden) return;
  clearInterval(timer);
  const ms = Math.floor(performance.now() - shown);
  answers.push(ms >= 5000 ? { action:'nothing', ms:5000 } : { action, ms, ...point });
  picture.removeAttribute('src');
  $('words').textContent = '';
  $('step').textContent = $('progress').textContent;
  $('recorded').textContent = {
    tap:'You tapped the picture.', wait:'You chose to wait.', nothing:'Time ran out.'
  }[answers[index].action];
  $('expect').textContent = index ? 'What did you expect to happen next?' : 'What did you expect to see and do after tapping the ad?';
  $('next').textContent = index + 1 < study.screens.length ? 'Next picture' : 'Last questions';
  $('next').disabled = false;
  page('questions');
}
$('ready').onclick = show;
picture.onclick = e => {
  const box = picture.getBoundingClientRect();
  const pixel = (offset, length, size) => Math.max(0, Math.min(size - 1, Math.floor(offset * size / length)));
  finish('tap', {
    x: pixel(e.clientX - box.left, box.width, picture.naturalWidth),
    y: pixel(e.clientY - box.top, box.height, picture.naturalHeight),
  });
};
$('wait').onclick = () => finish('wait');
$('next').onclick = () => {
  answers[index].words = fields.map(field => field.value.trim());
  for (const field of fields) field.value = '';
  if (++index === study.screens.length) page('finish');
  else show();
};

const choice = name => document.querySelector('input[name="' + name + '"]:checked')?.value;
$('finish').onchange = () => {
  const answered = [choice('match'), choice('familiar')].filter(Boolean).length;
  $('make').disabled = answered !== 2;
  $('required').textContent = ['Answer both questions to get your code.',
    'One more answer to get your code.', 'Both questions answered.'][answered];
};

// Keep the actions within reach even for long codes. Fit the entire
// code below them so manual selection does not miss a hidden last line.
function fitCode() {
  if ($('share').hidden) return;
  const code = $('code');
  code.style.height = 'auto';
  code.style.height = code.scrollHeight + code.offsetHeight - code.clientHeight + 2 + 'px';
}
window.addEventListener('resize', fitCode);
$('code').onclick = () => $('code').select();
$('make').onclick = () => {
  const response = {
    kind:'volunteers', id:study.id, consent:true, date:new Date().toISOString().slice(0,10),
    familiar:choice('familiar'), match:choice('match'), quote:$('quote').checked, answers,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(response));
  let raw = '';
  for (const b of bytes) raw += String.fromCharCode(b);
  $('code').value = 'FT1.' + btoa(raw).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
  $('credit').textContent = study.credit;
  page('share');
  fitCode();
};
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('code').value);
    if (!closed) $('copied').textContent = 'The full code is on your clipboard.';
  } catch {
    if (closed) return;
    $('code').focus({preventScroll:true});
    $('code').select();
    $('copied').textContent = 'The full code is selected. Use your device’s Copy command.';
  }
};
