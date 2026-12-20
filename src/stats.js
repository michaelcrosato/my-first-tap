// Standard normal quantiles for a two-sided 5% test with 80% power.
const z = 1.959963984540054;
const power = 0.8416212335729143;
const variance = p => p * (1 - p);

export function size(now, lift) {
  const next = now * (1 + lift);
  if (!(now > 0 && lift > 0 && next <= 1 && next > now)) {
    throw Error('Use a positive share and relative improvement that leave the share at 100% or below.');
  }
  const pooled = (now + next) / 2;
  const visits = Math.ceil(((z * Math.sqrt(2 * variance(pooled))
    + power * Math.sqrt(variance(now) + variance(next))) / (next - now)) ** 2);
  if (!Number.isSafeInteger(visits)) throw Error('Too many visits to count. Choose a larger improvement.');
  return visits;
}

export function checkCount(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw Error('Counts must be whole numbers at least zero.');
  return n;
}

export function wilson(reached, known) {
  if (checkCount(reached) > checkCount(known)) throw Error('Reached exceeds the number known.');
  if (!known) return null;
  const p = reached / known, k = z ** 2;
  const center = reached + k / 2;
  const width = z * Math.sqrt(known * variance(p) + k / 4);
  return [reached ? (center - width) / (known + k) : 0, reached === known ? 1 : (center + width) / (known + k)];
}

// Newcombe's difference of two independent proportions. Each caller
// supplies the rates and Wilson intervals for its chosen denominators.
export function newcombe(a, b) {
  if (!a.interval || !b.interval) return {delta:null, interval:null};
  const delta = b.rate - a.rate;
  return {delta, interval:[
    delta - Math.hypot(b.rate - b.interval[0], a.interval[1] - a.rate),
    delta + Math.hypot(b.interval[1] - b.rate, a.rate - a.interval[0]),
  ]};
}

export function share(reached, total, unknown = 0) {
  const known = checkCount(total) - checkCount(unknown);
  const interval = wilson(reached, known);
  return {
    reached, total, unknown, missed: known - reached, known,
    rate: known ? reached / known : null, interval,
    range: total ? [reached / total, (reached + unknown) / total] : null,
    reliable: total > 0 && unknown * 5 <= total,
  };
}

export function waitTimes(samples) {
  for (const seconds of samples) {
    if (!Number.isFinite(seconds) || seconds < 0) throw Error('Every wait must be a non-negative number of seconds.');
  }
  if (!samples.length) return { n: 0, median: null, p75: null };
  const sorted = [...samples].sort((a, b) => a - b);
  function percentile(fraction) {
    const at = (sorted.length - 1) * fraction;
    const low = Math.floor(at);
    return sorted[low] + (sorted[Math.ceil(at)] - sorted[low]) * (at - low);
  }
  return { n: sorted.length, median: percentile(0.5), p75: percentile(0.75) };
}
