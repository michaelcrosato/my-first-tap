import { waitTimes } from './stats.js';

// Milliseconds. Only LCP uses published web thresholds. The other cutoffs
// are First Tap's targets for a short game with an immediate first action.
export const targets = {
  lcp: [2500, 4000], usable: [2500, 5000], loaded: [3000, 5000], control: [5000, 10000],
};
const measured = n => Number.isFinite(n) && n >= 0;

export function waitRating(stage, ms) {
  if (!measured(ms)) return 'Unknown';
  const [good, check] = targets[stage];
  return ms <= good ? 'Good' : ms > check ? 'Slow' : 'Check';
}

export function motionRating(fps, gap) {
  if (!measured(fps) || !measured(gap)) return 'Unknown';
  if (fps < 30 || gap >= 250) return 'Rough';
  return fps >= 50 && gap <= 100.5 ? 'Smooth' : 'Check';
}

// Highlight a repeatable place to inspect only if every complete run
// has a long gap and those gaps begin within one second of each other.
export function repeatWindow(runs) {
  if (runs.length < 2 || !runs.every(r=>measured(r.worstAt) && measured(r.worst) &&
    r.worst>100.5 && r.worstAt+r.worst<=15000)) return null;
  const times=runs.map(r=>r.worstAt);
  const first=Math.min(...times), last=Math.max(...times);
  return last-first<=1000 ? {first,last} : null;
}

// Keep the run number for each extreme. The slowest load and the longest
// frame gap can belong to different runs.
function metric(values, lowerIsWorse = false) {
  const known = values.filter(measured);
  const { median, n } = waitTimes(known);
  const worst = n ? (lowerIsWorse ? Math.min : Math.max)(...known) : null;
  return { median, worst, run: n ? values.indexOf(worst) + 1 : null, unknown: values.length - n };
}

export function performanceSummary(runs) {
  const times = {};
  for (const key of Object.keys(targets)) {
    const m = metric(runs.map(run => run[key]));
    times[key] = { ...m, rating: waitRating(key, m.unknown ? null : m.median) };
  }
  // A run counts distinct frames drawn in 15 one-second bins. Median FPS
  // uses whole runs. Summing the medians for each second can give another rate.
  const bins = runs.map(({ frames }) => Array.isArray(frames) && frames.length === 15 &&
    Array.from(frames).every(n => Number.isSafeInteger(n) && n >= 0) ? frames : null);
  const rates = bins.map(row => row && row.reduce((a,b) => a + b, 0) / 15);
  const fps = metric(rates, true);
  const gap = metric(runs.map(run => run.worst));
  const seconds = Array.from({ length:15 }, (_, i) => metric(bins.map(row => row?.[i])).median);
  const rating = fps.unknown || gap.unknown ? 'Unknown' : motionRating(fps.median, gap.worst);
  return { times, fps, gap, rates, seconds, rating };
}

// Public screenshots and readings must share the same catalogue ID and start.
// Missing readings never inherit the numbers of a different model.
export function speedBuilds(catalog, cases) {
  return catalog.flatMap(build => {
    const race = build.family === 'race';
    const starts = new Map();
    for (const {id,arm,runs} of cases) {
      if (id !== build.id || !(race ? arm === 'a' || arm === 'b' : arm === null)) continue;
      if (starts.has(arm)) throw Error('Repeated speed check for one build and start.');
      starts.set(arm, runs);
    }
    return race && !starts.size ? [] : [{...build,starts}];
  });
}

// Keep the catalogue order. Each row uses exactly the same runs as the
// corresponding detail panel, including unmeasured starts.
export function speedRows(builds, family) {
  return builds.filter(b => b.family === family).flatMap(build =>
    (family === 'race' ? ['a','b'] : [null]).map(arm => {
      const runs = build.starts.get(arm) ?? [];
      return { build, arm, runs, ...performanceSummary(runs) };
    }));
}
