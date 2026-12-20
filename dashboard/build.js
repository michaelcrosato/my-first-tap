// A static allowlist for both the team server and GitHub Pages. Never
// enumerate the project or serve a path supplied by a browser.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildStudyPages, practicePage, predictionSummary } from './study.js';
import { buildFiles } from './catalog.js';
import { campaign, pathFor } from './campaign-pages.js';
import { gamePages } from './game.js';
import { report } from '../src/report.js';
import { readRows } from '../src/deltas.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
export function pages() {
  const consent = read('docs/try/index.html');
  const {screens} = JSON.parse(consent.split('id="study">')[1].split('</script>')[0]);
  const sample = read('examples/made-up/visits.jsonl');
  const counts = readRows(sample.trim().split('\n').map(s => JSON.parse(s)));
  const example = report({...JSON.parse(read('examples/made-up/details.json')),
    counts});
  const files = new Map([
    ...buildFiles(),
    ['demo-data.js', 'export const demoData = '+JSON.stringify({
      stages:counts.stages, total:counts.total, predictions:predictionSummary(),
    })+';'],
    ['index.html',read('dashboard/index.html')], ['volunteer/index.html',practicePage(consent)],
    ['example.html',example], ['example.jsonl',sample],
    ['first-tap.js',read('first-tap.js')],
  ]);
  for (const [i,name] of [[0,'ad.jpg'],[1,'landing.png'],[3,'garage.png'],[5,'race.png']]) {
    files.set('images/'+name,Buffer.from(screens[i].src.split(',')[1],'base64'));
  }
  for (const name of ['start-a.png','start-b.png']) {
    files.set('images/'+name,readFileSync(new URL('./images/'+name, import.meta.url)));
  }
  const screenHashes = JSON.parse(read('dashboard/data/screens.json'));
  const digests = new Set();
  files.set('campaign.css',read('dashboard/campaign.css'));
  files.set('speed.json',read('dashboard/data/speed.json'));
  files.set('preparation.json',read('dashboard/data/preparation.json'));
  for (const build of JSON.parse(files.get('catalog.json'))) {
    if (build.family === 'race') continue;
    for (const stage of ['entry','control']) {
      const file = 'images/screens/'+build.id+'/'+stage+'.png';
      const picture = readFileSync(new URL(file,import.meta.url));
      const digest = createHash('sha256').update(picture).digest('hex');
      if (screenHashes[build.id]?.[stage] !== digest || digests.has(digest)) throw Error('Check the phone screenshot for '+file);
      digests.add(digest);
      files.set(file,picture);
    }
    for (const [name,html] of Object.entries(campaign(build))) files.set(pathFor(build.id)+name,html);
  }
  for (const name of ['app.js','style.css','feedback.js','feedback-import.js','feedback.css','split.js','split.css','builds.js','builds.css','pair.js','pair.css','campaigns.js','campaigns.css','speed.js','speed.css','advice.js','advice.css','wait-demo.js','wait-demo.css']) {
    files.set(name, read('dashboard/'+name));
  }
  for (const name of ['clock.js','counts.js','deltas.js','stats.js','performance.js','asset-cost.js','compare.js','report-input.js','render.js','report.css']) {
    files.set('src/'+name,read('src/'+name));
  }
  for (const [key,html] of Object.entries(buildStudyPages())) files.set(key.slice(1)+'.html',html);
  for (const [key,content] of Object.entries(gamePages())) files.set(key.slice(1)+(key.endsWith('/')?'index.html':''),content);
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = fileURLToPath(new URL('../out/site/',import.meta.url));
  const files = pages();
  mkdirSync(base,{recursive:true});
  writeFileSync(join(base,'index.html'),read('docs/try/index.html'));
  for (const [name,content] of files) {
    const file = join(base,'dashboard',name);
    mkdirSync(dirname(file), {recursive:true});
    writeFileSync(file,content);
  }
  console.log('Wrote the public study and dashboard to out/site/');
}
