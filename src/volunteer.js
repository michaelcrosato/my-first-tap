import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { checkAnswer, checkStudy } from './predict.js';
import { share } from './stats.js';
import { report } from './report.js';

const template = file => readFileSync(new URL('../volunteer/' + file, import.meta.url), 'utf8');
const json = name => JSON.parse(readFileSync(name, 'utf8'));
const day = 86_400_000;
const today = () => new Date().toISOString().slice(0,10);

// Only show the task, the ad's words, original pictures and their timings.
// Screen names, source paths, intended actions and predictions stay private.
export function buildPage(study, directory) {
  checkStudy(study);
  if (study.screens.length > 25) throw Error('Use a shorter study, up to 25 pictures.');
  const used = new Set();
  const screens = study.screens.map(({file,width,height,elapsed}) => {
    const image = readFileSync(resolve(directory,file));
    const png = image.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'));
    const jpg = image[0] === 255 && image[1] === 216 && image[2] === 255;
    if (!png && !jpg) throw Error('Use only PNG or JPEG pictures.');
    const src = 'data:image/' + (png ? 'png' : 'jpeg') + ';base64,' + image.toString('base64');
    if (used.has(src)) throw Error('Each picture can appear only once.');
    used.add(src);
    return { src,width,height,elapsed };
  });
  const data = {
    id:study.id, task:study.task, screens, words:study.screens[0].words || '',
    credit:study.credit || (study.id === 'rain-1' ? '52in1 • Grand Torque by GPT-6.3 Astra Persistent' : study.title || ''),
  };
  return template('page.html').replace('/* THEME */', () => template('style.css'))
    .replace('/* TEST */', () => template('run.js'))
    .replace('/* PICTURES */', () => JSON.stringify(data).replaceAll('<','\\u003c'));
}

export async function volunteer(args) {
  const {positionals:[name],values} = parseArgs({args, allowPositionals:true, options:{ out:{type:'string'} }});
  if (!name) throw Error('Use test private/study.json [--out private/try].');
  const directory = dirname(resolve(name));
  const html = buildPage(json(name),directory);
  const folder = resolve(values.out || join(directory,'try'));
  mkdirSync(folder,{recursive:true});
  writeFileSync(join(folder,'index.html'),html);
  console.log('Test ready in ' + folder + '/index.html');
}

const fail = () => { throw Error('Check the complete volunteer code, study version, date and consent.'); };
const shape = (obj, keys) => obj && Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj,k));
const within = (n, upper) => Number.isInteger(n) && n >= 0 && n < upper;

export function validate(study, row) {
  if (!shape(row,['kind','id','consent','date','familiar','match','quote','answers']) ||
      row.kind !== 'volunteers' || row.id !== study.id || row.consent !== true || typeof row.quote !== 'boolean' ||
      !['yes','no','unsure'].includes(row.familiar) || !['yes','partly','no','unsure'].includes(row.match) ||
      !Number.isFinite(Date.parse(row.date)) || new Date(row.date).toISOString().slice(0,10) !== row.date ||
      !Array.isArray(row.answers) || row.answers.length !== study.screens.length) fail();
  row.answers.forEach((answer,i) => {
    const {width,height} = study.screens[i];
    const tap = answer?.action === 'tap';
    if (!shape(answer,tap ? ['action','ms','words','x','y'] : ['action','ms','words']) ||
        !['tap','wait','nothing'].includes(answer.action) ||
        (tap && (!within(answer.x,width) || !within(answer.y,height))) ||
        (answer.action === 'nothing' ? answer.ms !== 5000 : !within(answer.ms,5000)) ||
        !Array.isArray(answer.words) || answer.words.length !== 3 ||
        answer.words.some(w => typeof w !== 'string' || w.length > 180)) fail();
  });
  return row;
}

export function decode(study, code, now = today()) {
  if (code.length > 150000 || !/^FT1\.[a-zA-Z0-9_-]+$/.test(code)) fail();
  let row;
  try { row = JSON.parse(Buffer.from(code.slice(4),'base64url').toString('utf8')); } catch { fail(); }
  validate(study,row);
  const age = (Date.parse(now) - Date.parse(row.date)) / day;
  if (age < 0 || age >= 90) fail();
  return row;
}

export function mostLikely(answer, screen) {
  if (!checkAnswer(answer,screen)) return null;
  const choices = [
    ...answer.taps.map(p => ({ action:'tap', ...p })),
    {action:'wait',chance:answer.wait}, {action:'nothing',chance:answer.nothing},
  ];
  return choices.sort((a,b) => b.chance - a.chance)[0];
}

// Fix a hit rule before volunteers arrive. Two points on the same named
// control match. Elsewhere allow a finger's width, scaled to the screen.
export function agrees(screen, prediction, actual) {
  if (!prediction) return null;
  if (prediction.action !== actual.action) return false;
  if (actual.action !== 'tap') return true;
  const t = screen.target;
  const inTarget = p => t && p.x >= t.x && p.x < t.x + t.width && p.y >= t.y && p.y < t.y + t.height;
  if (inTarget(prediction) || inTarget(actual)) return inTarget(prediction) && inTarget(actual);
  return Math.hypot(prediction.x - actual.x, prediction.y - actual.y) <= Math.min(screen.width,screen.height) * .05;
}

const describe = p => !p ? 'Unknown' : p.action === 'tap' ? 'Tap (' + p.x + ', ' + p.y + ')' : p.action;
const pct = n => n == null ? 'Unknown' : Math.round(1000*n)/10 + '%';
const span = interval => interval ? interval.map(pct).join('–') : 'Unknown';

export function volunteerTables(study, predictions, rows) {
  for (const row of rows) validate(study,row);
  if (predictions && (predictions.kind !== 'predictions' || predictions.id !== study.id)) fail();
  const guesses = predictions?.predictions ?? [];
  const fresh = rows.filter(row => row.familiar === 'no');
  const summaries = [], pairs = [], responses = [];
  for (const model of new Set(guesses.map(g => g.model))) {
    study.screens.forEach((screen,i) => {
      const entry = guesses.find(g => g.model === model && g.screen === screen.id);
      const best = mostLikely(entry?.answer,screen);
      let hits = 0, unknown = 0;
      const observations = fresh.map(row => {
        const actual = row.answers[i];
        const hit = agrees(screen,best,actual);
        if (hit === null) unknown++;
        if (hit) hits++;
        return describe(actual);
      });
      const s = share(hits,fresh.length,unknown);
      summaries.push([model,screen.id, s.reached + ' of ' + s.known, pct(s.rate), span(s.interval), s.unknown,
        span(s.range), s.total && !s.reliable ? 'Unreliable' : '']);
      pairs.push([model,screen.id,describe(best), best ? best.chance + '%' : 'Unknown',
        observations.length ? observations.join(' · ') : 'No new volunteers yet']);
    });
  }
  rows.forEach((row,n) => row.answers.forEach((a,i) =>
    responses.push([n+1,study.screens[i].id,describe(a), (a.ms / 1000).toFixed(2) + 's', ...a.words.map(w => w || 'Skipped')])));
  const table = (title,note,headers,rows) => ({kind:'volunteers',title,note,headers,rows});
  return [
    table('Did the game match the ad?', 'Only people who had never seen the game enter the comparison. Answers stay private.',
      ['Response','Seen before','Matched','May quote'], rows.map((r,i) => [i+1,r.familiar,r.match,r.quote ? 'Yes' : 'No'])),
    table('Predictions beside first actions', 'Taps use the original picture’s pixels. Each guess is the model’s most likely action.',
      ['Model','Screen','Guess','Chance','Observed actions'],pairs),
    table('How often each model was right',
      'Wait and doing nothing are different. Taps must land on the same marked control, or off it within 5% of the picture’s shorter side. Intervals are 95% Wilson intervals. Missing predictions are unknown.',
      ['Model','Screen','Right','Share','Interval','Unknown','Possible','Note'],summaries),
    table('What volunteers said', 'Private answers, including those who knew the game. No permission to publish unless agreed above.',
      ['Response','Screen','Choice','Time','What was it?','Expected','Nearly stopped by'],responses),
  ];
}

// Keep private results outside every public output directory in this repo.
const root = fileURLToPath(new URL('../',import.meta.url));
export function privatePath(file) {
  const rel = relative(root,file);
  if (!rel.startsWith('private' + sep) && !rel.startsWith('..' + sep)) throw Error('Use a private/ folder for responses and reports.');
  return file;
}

export async function add(args) {
  const path = {type:'string'};
  const {positionals:[name],values} = parseArgs({args,allowPositionals:true,
    options:{code:path,out:path,predictions:path,refresh:{type:'boolean'}}});
  if (!name || (values.code && values.refresh)) throw Error('Use add private/study.json with a code on stdin, or --refresh.');
  const study = json(name);
  checkStudy(study);
  if (!/^[a-z0-9_-]{1,80}$/i.test(study.id)) throw Error('Use a short study id with letters, numbers, dashes or underscores.');
  const dir = dirname(resolve(name));
  const responses = privatePath(join(dir,'responses-' + study.id + '.jsonl'));
  const file = privatePath(resolve(values.out || join(dir,'volunteers.html')));
  if (!file.endsWith('.html')) throw Error('Use an HTML file for the private report.');
  const forecast = values.predictions || join(dir,'predictions.json');
  const predictions = values.predictions || existsSync(forecast) ? json(forecast) : null;
  const rows = existsSync(responses) ? readFileSync(responses,'utf8').trim().split(/\r?\n/).filter(Boolean)
    .map(line => validate(study, JSON.parse(line))).filter(r => Date.parse(today()) - Date.parse(r.date) < 90*day) : [];
  if (!values.refresh) {
    if (!values.code && process.stdin.isTTY) console.log('Paste one volunteer code, then finish with Ctrl+D.');
    const row = decode(study,(values.code || readFileSync(0,'utf8')).trim());
    if (rows.some(r => JSON.stringify(r) === JSON.stringify(row))) throw Error('Already added this code.');
    rows.push(row);
  }
  const tables = volunteerTables(study,predictions,rows);
  const html = report({title:'First actions',subtitle:'Private volunteer study · ' + study.id,tables});
  mkdirSync(dirname(file),{recursive:true,mode:0o700});
  writeFileSync(responses,rows.map(r => JSON.stringify(r) + '\n').join(''),{mode:0o600});
  writeFileSync(file,html,{mode:0o600});
  console.log('Saved ' + rows.length + ' responses and a private report at ' + file);
}
