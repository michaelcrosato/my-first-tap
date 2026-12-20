// Input times are monotonic milliseconds. Only elapsed seconds survive a reload.
// Button names are transient so two fingers can lift at different times.
const marks = [5, 15, 60];
const clock = (seconds, uncapped, active) => ({
  ms: Math.round(seconds * 1000), raw: Math.round(uncapped * 1000), active,
});
const read = ({ ms, raw, active }) => ({
  seconds: ms / 1000, uncapped: raw / 1000, active, marks: marks.filter(s => ms >= s * 1000),
});

export function createClock({
  seconds = 0, uncapped = seconds, active = seconds > 0,
  gameSeconds = 0, gameUncapped = gameSeconds, gameActive = gameSeconds > 0,
} = {}) {
  const visit = clock(seconds, uncapped, active);
  let game = clock(gameSeconds, gameUncapped, gameActive);
  const games = [game];
  const held = new Set();
  let visible = true, control = false, last = null, now = 0;

  function snapshot() {
    return { ...read(visit), games: games.map(g => ({ ...read(g), ended: !!g.ended })) };
  }
  function act(continuous) {
    const gap = last === null ? 0 : now - last;
    for (const timer of [visit, game]) {
      timer.active = true;
      timer.ms += continuous ? gap : Math.min(10000, gap);
      timer.raw += gap;
    }
    last = now;
  }
  function stop() {
    last = null;
    held.clear();
  }
  function event(type, ms, id = 0) {
    if (!Number.isFinite(ms) || Math.round(ms) < now) throw Error('Clock events must be in time order.');
    now = Math.round(ms);
    // A held input proves play right up to release, pause or loss of focus.
    if (control && visible && held.size) act(true);
    switch (type) {
      case 'game':
        game = clock(0, 0, false);
        games.push(game);
        control = false;
        stop();
        break;
      case 'end':
        game.ended = true;
        control = false;
        stop();
        break;
      case 'countdown':
        // The countdown itself is idle. A game control still held when
        // it ends can begin play, with no gap carried across the wait.
        control = false;
        last = null;
        break;
      case 'loading': case 'menu': case 'introduction': case 'pause':
        control = false;
        stop();
        break;
      case 'hide': visible = false; stop(); break;
      case 'show': visible = true; break;
      case 'lost': stop(); break;
      case 'control':
        control = !game.ended;
        if (control && visible && held.size) act(false);
        break;
      case 'down': case 'tap':
        if (visible && !game.ended) {
          if (type === 'down') held.add(id);
          if (control) act(false);
        }
        break;
      case 'up': held.delete(id); break;
      case 'tick': break;
      default: throw Error('Unknown clock event: ' + type);
    }
    return snapshot();
  }
  return { event, snapshot };
}
