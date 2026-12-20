/** The repository's own rules: links lead somewhere, the ledger is readable, nothing private is committed. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (file) => readFileSync(path.join(ROOT, file), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
// Download ZIP has no Git index. Still check the delivered documents
// and ignore rule. A checkout always verifies the real index as well.
const checkout = existsSync(path.join(ROOT,'.git'));
const tracked = checkout ? git('ls-files') : [
  ...readdirSync(ROOT).filter(f => f.endsWith('.md')),
  ...readdirSync(path.join(ROOT,'docs')).filter(f => f.endsWith('.md')).map(f=>'docs/'+f),
];

/** A heading's anchor, as GitHub makes it. */
const anchor = (heading) =>
  heading.trim().toLowerCase().replace(/[`*]/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
const anchors = (file) => new Set([...read(file).matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) => anchor(heading)));

test('every link in the documents leads to a file or heading that exists', () => {
  const broken = [];
  for (const file of tracked.filter((f) => f.endsWith('.md') && f !== 'AGENTS.md')) {
    for (const [, target] of read(file).replace(/```[\s\S]*?```/g, '').matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^[a-z]+:/i.test(target)) continue;
      const [to, heading] = target.split('#');
      const at = to ? path.posix.join(path.posix.dirname(file), to) : file;
      if (!existsSync(path.join(ROOT, at))) broken.push(`${file}: ${target}`);
      else if (heading && !anchors(at).has(heading)) broken.push(`${file}: ${target} (no such heading)`);
    }
  }
  assert.deepEqual(broken, []);
});

test('the ledger has a row for every step, each with a known status', () => {
  const plan = read('PLAN.md');
  const steps = [...plan.matchAll(/^### (\d+)\. /gm)].map(([, n]) => n);
  const rows = [...plan.split('\n## Ledger\n')[1].split('\n## ')[0].matchAll(/^\| (\d+) \|([^|]*)\|([^|]*)\|([^|]*)\|/gm)];
  assert.ok(steps.length > 0, 'the plan has steps');
  assert.deepEqual(rows.map(([, n]) => n).filter((n) => n !== '0'), steps);
  for (const [, n, , needs, status] of rows) {
    assert.ok(['todo', 'doing', 'done', 'handed over'].includes(status.trim()), `step ${n}: ${status.trim()}`);
    for (const need of needs.trim().split(', ').filter((x) => /^\d+$/.test(x))) assert.ok(Number(need) < Number(n), `step ${n} needs ${need}`);
  }
});

test('nothing private is committed, and git ignores the private folder', () => {
  assert.deepEqual(tracked.filter((file) => file.startsWith('private/')), []);
  assert.ok(read('.gitignore').split(/\r?\n/).includes('/private/'));
  if (checkout) assert.deepEqual(git('check-ignore', 'private/anything.json'), ['private/anything.json']);
});
