// Read counts, never individual players. Keep the queries next to the measures.
// Run the same pinned Wrangler as the site's own reports in the site's folder.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const hub = path.resolve(root, '../52in1');
export const out = path.join(root, 'private/52in1');
export const day = 86_400_000;
export const date = ms => new Date(ms).toISOString().slice(0, 10);
export const slug = 'grandtourdetorque-granturismo7-gpt-6-3-astra-persistent-20261212-062233';

export function closed(days, now = Date.now()) {
  if (!Number.isInteger(days) || days < 1 || days > 89) throw Error('Use 1 to 89 whole days.');
  const until = date(now);
  return { since: date(now - days * day), until, last: date(now - day) };
}

export function read(sql) {
  if (!/^\s*(?:select|with)\s/i.test(sql) || sql.includes(';')) throw Error('Expected one read-only query.');
  const raw = execFileSync(process.execPath, ['scripts/wrangler.mjs', 'd1', 'execute', 'hub',
    '--remote', '--json', '--config', 'cloudflare/wrangler.jsonc', '--command', sql], {
    cwd: hub, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const [result] = JSON.parse(raw);
  if (!result?.success || !Array.isArray(result.results)) throw Error('No answer from the hub.');
  return result.results;
}

export function save(name, data, options = {}) {
  mkdirSync(out, { recursive: true, mode: 0o700 });
  writeFileSync(path.join(out, name), typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n',
    { mode: 0o600, ...options });
}

export const seconds = ms => ms == null ? 'Unknown' : (ms / 1000).toFixed(1) + ' s';
export const pct = p => p == null ? 'Unknown' : (100 * p).toFixed(1) + '%';
export const span = range => range?.map(pct).join('–') ?? 'Unknown';
