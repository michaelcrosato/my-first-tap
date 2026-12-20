// Import on the landing page and in the game. No work until start().
// No endpoint means a local visit only. See docs/start.md.
import { createClock } from './src/clock.js';
import { changes } from './src/deltas.js';

const tab = 'first-tap:tab', prior = 'first-tap:seen';
const minute = 60_000;
const tenth = ms => Math.max(0, Math.round(ms / 100) / 10);
const gameStages = ['pageLoaded', 'loaded', 'input', 'control', 'active'];
// Keyboard navigation is not itself a choice. Wait for the browser's
// click, input or scroll. In particular Space does not follow a link.
const navigation = new Set(['Tab','Shift','Control','Alt','AltGraph','Meta','CapsLock','Escape',
  'ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageDown','PageUp','Home','End',' ','Enter']);

function read(key) {
  try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
}
function erase() {
  try { sessionStorage.removeItem(tab); } catch {}
  try { localStorage.removeItem(prior); } catch {}
}
function fresh(override, ignore) {
  try {
    const hasData = storage => ignore.length ? Object.keys(storage).some(key => !ignore.includes(key)) : storage.length;
    const first = !hasData(localStorage) && !hasData(sessionStorage);
    localStorage.setItem(prior, '1');
    return override === undefined ? first : override;
  } catch { return override ?? null; }
}

// A button can fit the window but still be behind a banner.
function usable(el) {
  if (el.matches(':disabled,[aria-disabled=true]') || el.closest('[inert]')) return false;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  if (!r.width || !r.height || x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
  if (el.checkVisibility && !el.checkVisibility({ opacityProperty:true, visibilityProperty:true })) return false;
  return el.contains(document.elementFromPoint(x, y));
}

function observe({
  allowed = () => true, lateConsent = false, endpoint, play = '[data-play]', game = '[data-game]',
  gamePage = false, instrumented = false, newVisit, ignoreStorage = [], memoryOnly = false, directStart = false,
}) {
  if (!allowed()) return;
  if (directStart && !memoryOnly) throw Error('Direct starts are for memory-only practice.');
  if (memoryOnly && (endpoint || gamePage)) throw Error('A memory-only trial uses one page and no endpoint.');
  if (endpoint && new URL(endpoint, location.href).origin !== location.origin) throw Error('Use an endpoint on this site.');
  if (newVisit != null && typeof newVisit !== 'boolean') throw Error('Use true, false or null for newVisit.');
  if (!Array.isArray(ignoreStorage) || ignoreStorage.some(k => typeof k !== 'string' || !k || k === prior || k === tab)) {
    throw Error('Use exact site key names in ignoreStorage. Keep First Tap’s own keys.');
  }
  // Keep one clock origin even in a browser that initially reports an invalid one.
  const origin = performance.timeOrigin > 0 ? performance.timeOrigin : Date.now() - performance.now();
  const time = () => origin + performance.now();
  const listeners = new AbortController();
  const on = (target, name, fn) => target.addEventListener(name, fn, { capture:true, passive:true, signal:listeners.signal });
  let state, clock, playing = false, scrolled = false, waitingForPlay = false, frame, timer;
  const pads = new Set();
  const visible = () => !document.hidden && !document.prerendering;
  // Decide at start, not on show(). A page loaded out of sight can still
  // establish its exact arrival when it first comes into view.
  const late = !memoryOnly && (lateConsent || (visible() &&
    (document.readyState === 'complete' || navigator.userActivation?.hasBeenActive)));
  const live = () => state && enabled() && visible();
  const stop = () => {
    listeners.abort();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    state = clock = null;
    pads.clear();
  };
  function enabled() {
    if (listeners.signal.aborted) return false;
    if (allowed()) return true;
    // A denial ends this observation, including when the game is hidden.
    // Granting permission later requires a new start.
    stop();
    if (!memoryOnly) erase();
    return false;
  }
  function save() {
    if (!state || !enabled() || memoryOnly) return;
    state.last = Date.now();
    try { sessionStorage.setItem(tab, JSON.stringify(state)); } catch {}
  }
  function stage(key) {
    if (!state?.playAt || !enabled() || state.row[key] != null) return;
    state.row[key] = visible() ? tenth(time() - state.playAt) : true;
  }
  function visit() {
    if (!state || !enabled()) return null;
    const result = { ...state.row };
    if (!state.playAt || state.instrumented) {
      for (const key of gameStages) result[key] ??= false;
    }
    if (result.active !== false && result.active != null) {
      result.seconds = Math.floor(state.seconds * 10) / 10;
      result.uncapped = Math.floor(state.uncapped * 10) / 10;
    }
    return result;
  }
  function flush() {
    if (!state || !enabled()) return;
    if (endpoint) {
      const next = visit();
      const patch = changes(state.sent, next);
      if (patch) {
        state.sent = next;
        fetch(endpoint, {
          method:'POST', keepalive:true, credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
          headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(patch),
        }).catch(() => {}); // Retrying an anonymous counter could count it twice.
      }
    }
    save();
  }
  function step(type, id) {
    if (!state?.playAt || !enabled()) return;
    const result = clock.event(type, performance.now(), id);
    if (result.active && state.row.active == null) stage('active');
    const crossed = result.marks.some(mark => state.seconds < mark);
    state.seconds = result.seconds;
    state.uncapped = result.uncapped;
    if (crossed) flush();
  }
  function input(type, id, target) {
    if (!live() || !playing || target?.closest?.('[data-ignore]')) return;
    stage('input');
    // Enter can open the game before keyup. Keep that first menu input
    // out of the set of moves held when control arrives.
    if (!target?.closest?.('[data-menu]')) step(type, id);
  }
  function poll() {
    if (!live() || !playing) return;
    const next = new Set();
    try {
      for (const pad of directStart ? [] : navigator.getGamepads?.() ?? []) {
        if (!pad?.connected) continue;
        pad.buttons.forEach((b,i) => { if (b.pressed) next.add('b' + pad.index + '/' + i); });
        // Hats and triggers on unmapped controllers may rest at -1 or beyond 1.
        if (pad.mapping === 'standard') {
          pad.axes.slice(0,4).forEach((v,i) => { if (Math.abs(v) > .25) next.add('a' + pad.index + '/' + i); });
        }
      }
    } catch {} // Some embedded pages have no gamepad permission.
    for (const token of pads) if (!next.has(token)) { step('up', token); pads.delete(token); }
    for (const token of next) if (!pads.has(token)) { input('down', token); pads.add(token); }
    step('tick');
    frame = requestAnimationFrame(poll);
  }
  function watchPlay() {
    if (!live() || gamePage || state.row.usable !== false || state.playAt) return;
    if ([...document.querySelectorAll(play)].some(usable)) {
      // A button already usable at a late start has no observed ready time.
      const late = state.row.arrived === true;
      state.row.usable = late && !waitingForPlay ? true : tenth(time() - state.requested);
      state.row.scrolled = late && !scrolled ? null : scrolled;
    } else {
      waitingForPlay = true;
      timer = setTimeout(watchPlay, 150);
    }
  }
  function show() {
    // Only a prior visible landing and Play can open a game clock in
    // the background. Never turn a hidden landing into a visit.
    if (!enabled() || (!visible() && !gamePage)) return;
    if (!state) {
      const saved = memoryOnly ? null : read(tab);
      if (saved?.row?.kind === 'players' && Date.now() - saved.last < 30 * minute) {
        if (gamePage && !saved.playAt) return;
        state = saved;
      } else {
        // A direct game open cannot be tied to a landing page.
        if (gamePage) return;
        // An isolated rehearsal starts at consent. It never reads or
        // overwrites a visit another page is measuring on this origin.
        const requested = memoryOnly ? time() : origin;
        state = {
          row: { kind:'players', new:memoryOnly ? newVisit ?? null : fresh(newVisit,ignoreStorage),
            arrived:late ? true : memoryOnly ? 0 : tenth(performance.now()),
            usable:false, action:late ? null : 'none', play:false, found:false },
          requested, seen:time(), seconds:0, uncapped:0,
        };
      }
      clock = createClock({ seconds:state.seconds, uncapped:state.uncapped, active:state.row.active != null });
      // The practice board opens directly. There was no landing-page Play button to measure.
      if (directStart) {
        state.playAt = time();
        Object.assign(state.row, { usable:null, action:null, found:null, play:true });
      }
      playing = directStart || (gamePage && !!state.playAt);
      if (playing && document.readyState === 'complete') stage('pageLoaded');
      save();
    }
    if (playing) {
      state.instrumented ||= instrumented;
      if (!visible()) return step('hide');
      step('show');
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(poll);
    } else requestAnimationFrame(() => requestAnimationFrame(watchPlay));
  }
  function hide() {
    if (!state || !enabled()) return;
    step('hide');
    pads.clear();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    flush();
  }
  function action(value) {
    if (live() && !state.playAt && state.row.action === 'none') state.row.action = value;
  }
  function choose(event) {
    if (!live() || !event.isTrusted || state.playAt || event.target.closest?.('[data-ignore]')) return;
    if (!event.target.closest?.(play)) {
      action(event.target.closest?.('button,a,input,select,textarea,summary,[role=button]') ? 'other' : 'empty');
      return;
    }
    action('play');
    watchPlay();
    state.playAt = time();
    state.row.play = tenth(state.playAt - state.requested);
    // A late start puts arrival somewhere between the request and our
    // first observation. Only decide if the whole range gives one answer.
    const uncertain = state.row.arrived === true && state.playAt - state.requested > 5000;
    state.row.found = state.playAt - state.seen > 5000 ? false : uncertain ? null : true;
    state.instrumented = instrumented;
    if (instrumented || document.querySelector(game)) {
      playing = true;
      frame = requestAnimationFrame(poll);
    }
    save();
  }

  // A hidden tab may receive a consent withdrawal before its next poll.
  // Check the site's decision. A sibling clearing its own visit isn't a denial.
  if (!memoryOnly) {
    on(window, 'storage', enabled);
    on(window, 'focus', e => { if (e.target === window) enabled(); });
  }
  on(document, 'visibilitychange', () => document.hidden ? hide() : show());
  on(document, 'prerenderingchange', show);
  on(window, 'pagehide', hide);
  on(window, 'pageshow', e => { if (e.persisted) { if (!memoryOnly) state = null; show(); } });
  on(window, 'blur', e => { if (e.target === window) { step('lost'); pads.clear(); } });
  on(window, 'load', () => { if (gamePage) stage('pageLoaded'); });
  on(window, 'scroll', () => { if (scrollY || scrollX) { scrolled = true; action('scroll'); } });
  on(window, 'click', choose);
  on(window, 'input', e => {
    if (e.isTrusted && !e.target.closest?.('[data-ignore]')) action('other');
  });
  on(window, 'pointerdown', e => {
    if (e.isTrusted && e.target.closest?.(game)) input('down', e.pointerId, e.target);
  });
  on(window, 'pointerup', e => { if (e.isTrusted) step('up', e.pointerId); });
  on(window, 'pointercancel', e => { if (e.isTrusted) step('lost'); });
  on(window, 'pointermove', e => {
    if (e.isTrusted && document.pointerLockElement?.closest(game)) input('tap');
  });
  on(window, 'keydown', e => {
    if (!e.isTrusted || e.repeat || e.isComposing || e.target.closest?.('[data-ignore]')) return;
    if (!state?.playAt) {
      if (!navigation.has(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) action('other');
      return;
    }
    if (directStart && (!e.target.closest?.(game) || !['Enter',' '].includes(e.key))) return;
    if (e.target.closest?.(game) || e.target === document.body) input('down', e.code, e.target);
  });
  on(window, 'keyup', e => { if (e.isTrusted) step('up', e.code); });
  show();
  return {
    stop, visit, memoryOnly, pageLoaded: () => stage('pageLoaded'), loaded: () => stage('loaded'),
    control() {
      if (!state?.playAt || !enabled()) return;
      if (!playing) {
        playing = true;
        if (visible()) frame = requestAnimationFrame(poll);
      }
      stage('control');
      step('control');
    },
    countdown() { step('countdown'); },
    pause() { step('pause'); pads.clear(); },
    end() {
      if (!state?.playAt || !enabled() || !playing) return;
      step('end');
      state.row.completed = true;
      state.row.replayed ??= false;
      if (!visible()) save();
    },
    replay() {
      if (!live() || !playing) return;
      if (state.row.completed) state.row.replayed = true;
      step('game');
      pads.clear();
    },
  };
}

let current;
export const firstTap = {
  start(options = {}) {
    const previous = current;
    previous?.stop();
    current = observe(options);
    if (!current && previous && !previous.memoryOnly) erase();
  },
  stop() { current?.stop(); if (!current?.memoryOnly) erase(); current = null; },
  visit: () => current?.visit() ?? null,
  pageLoaded: () => current?.pageLoaded(),
  loaded: () => current?.loaded(),
  control: () => current?.control(),
  countdown: () => current?.countdown(),
  pause: () => current?.pause(),
  end: () => current?.end(),
  replay: () => current?.replay(),
};
