#!/usr/bin/env node
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { parseReportFile } from '../src/report-input.js';
import { report } from '../src/report.js';
import { compare } from '../src/compare.js';
import { size } from '../src/stats.js';

const usage = `First Tap
  report --example
  report VISITS.jsonl|VISITS.ndjson [--details TABLES.json] [--short-before 5|15|60] [--out private/report.html]
  report COUNTS.json [--out private/report.html]
  size SHARE_PERCENT IMPROVEMENT_PERCENT [--from arrived|play] [--out private/plan.json]
  compare TEST.json [--out private/verdict.json]
  lab [SITE.json | --rain] [--runs 3] [--brief] [--out private/lab]
  promise AUDIT.json [--out private/promise.html]
  predict STUDY.json [--model claude|codex] [--all] [--paste]
  predictions STUDY.json [--answers FILE.json] [--out private/predictions.html]
  test STUDY.json [--out private/try]
  add STUDY.json [--refresh] [--predictions predictions.json]
See docs/measures.md for the file formats.`;

function save(path, text, once = false) {
  if (!path || path === '-') return console.log(text);
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  writeFileSync(path, text + '\n', { flag: once ? 'wx' : 'w', mode: 0o600 });
  console.log('Saved ' + path);
}

const json = file => JSON.parse(readFileSync(file, 'utf8'));
const pretty = data => JSON.stringify(data, null, 2);

function makeReport(file, { example, details, out, 'short-before': short }) {
  const demo = name => new URL('../examples/made-up/' + name, import.meta.url);
  if (example) {
    file = demo('visits.jsonl');
    details = demo('details.json');
  }
  const name = /\.(?:jsonl|ndjson)$/i.test(String(file)) ? String(file) : 'counts.json';
  const input = parseReportFile(readFileSync(file, 'utf8'), name);
  const context = details ? json(details) : {};
  if (short != null && !['5','15','60'].includes(short)) throw Error('Choose 5, 15 or 60 for --short-before.');
  if (short != null || context.shortBefore != null || context.seen != null) {
    if (!input.counts) throw Error('Supply player counts for coverage or short-game settings.');
    if (short != null || context.shortBefore != null) input.counts.shortBefore = short != null ? Number(short) : context.shortBefore;
    if (context.seen != null) {
      if (input.counts.seen != null && context.seen < input.counts.seen) throw Error('Page views cannot be below the count already supplied.');
      input.counts.seen = context.seen;
    }
  }
  save(out || 'private/report.html', report({
    ...input, title: context.title ?? input.title, subtitle: context.subtitle ?? input.subtitle,
    suggestion: context.suggestion ?? input.suggestion, tables: [...input.tables ?? [], ...context.tables ?? []],
  }));
}

async function run([command, ...args]) {
  if (!command || ['help', '--help', '-h'].includes(command)) return console.log(usage);
  if (command === "lab") return (await import("../src/lab.js")).lab(args);
  if (command === "predict") return (await import("../src/predict.js")).predict(args);
  if (command === "test") return (await import("../src/volunteer.js")).volunteer(args);
  if (command === "add") return (await import("../src/volunteer.js")).add(args);
  if (command === "promise") return (await import("../src/promise.js")).promise(args);
  if (command === "predictions") return (await import("../src/prediction-report.js")).predictionReport(args);
  const option = { type: 'string' };
  const options = { out: option };
  if (command === 'report') Object.assign(options, { example: { type: 'boolean' }, details: option, 'short-before':option });
  if (command === 'size') options.from = option;
  const { positionals, values } = parseArgs({ args, allowPositionals: true, options });
  const [file] = positionals;
  if (command === 'report' && positionals.length === (values.example ? 0 : 1)) {
    return makeReport(file, values);
  }
  if (command === 'size' && positionals.length === 2) {
    const [now, lift] = positionals.map(v => Number(v.replace(/%$/, '')) / 100);
    const target = size(now, lift);
    const from = values.from ?? 'arrived';
    if (!['arrived', 'play'].includes(from)) throw Error('Choose arrived or play.');
    const plan = { kind: 'players', from, target, now, lift, days: [] };
    if (values.out) return save(values.out, pretty(plan), true);
    return console.log(target + ' visits per version from ' + from + ' (two-sided 5% level and 80% planned power at 15 seconds).\n'+
      'Use everyone at the split as the denominator. Count unknown outcomes as misses. The separate 60-second check can also rule out a change.');
  }
  if (command === 'compare' && positionals.length === 1) {
    const result = compare(json(file));
    if (result.verdict === 'too early') return console.log(pretty(result));
    return save(values.out, pretty(result), true);
  }
  throw Error(usage);
}

try {
  await run(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Check the JSON in the input file.' : error.message);
  process.exitCode = 1;
}
