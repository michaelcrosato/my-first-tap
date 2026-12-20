// Estimate the whole HTML transfer at a fixed compression setting. Nothing
// here reads a player's visit. Stage times come from separate phone lab runs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { waitTimes } from '../../src/stats.js';
import { labTable } from '../../src/lab.js';

const root=resolve(import.meta.dirname,'../..');
const read=file=>JSON.parse(readFileSync(join(root,file),'utf8'));
const race=read('dashboard/data/racing.json')[0];
const builds=[...read('dashboard/data/ferries.json'),...read('dashboard/data/engine.json'),race];
const settings=read('adapters/52in1/lab.json');
const sizes=builds.map(({id,buildPath})=>{
  if (!/^games\/[\w./-]+\.html$/.test(buildPath)||buildPath.includes('..')) throw Error('Use a known local game.');
  const html=readFileSync(join(root,'../52in1',buildPath));
  return {id,bytes:html.length,gzip:gzipSync(html,{level:6}).length};
});
const starts={};
for (const [arm,folder] of [['a','lab'],['b','rain-lab']]) {
  const {site,runs}=read('private/52in1/'+folder+'/runs.json');
  if (new URL(site.game).pathname!=='/'+race.buildPath ||
      new URL(site.game).searchParams.get('first-race')!==(arm==='b'?'rain':null) ||
      runs.some(r=>!!r.direct!==(arm==='b')) ||
      ['cpu','mbps','latency'].some(k=>site[k]!==settings[k])) throw Error('Check the race, start and lab settings.');
  labTable(runs,site.name);
  const median=f=>waitTimes(runs.map(f)).median;
  const light=r=>{
    const i=r.tasks.findIndex(([name])=>name==='Prepare track lighting.');
    if (i<0 || !r.tasks[i+1] || r.tasks.filter(([name])=>name==='Prepare track lighting.').length!==1 ||
        !(r.times.play<=r.tasks[i][1] && r.tasks[i][1]<=r.tasks[i+1][1] && r.tasks[i+1][1]<=r.times.loaded)) {
      throw Error('Expected one complete lighting stage before the race was ready.');
    }
    return r.tasks[i+1][1]-r.tasks[i][1];
  };
  starts[arm]={runs:runs.length,document:median(r=>r.times.pageLoaded-r.times.play),
    ready:median(r=>r.times.loaded-r.times.play),lighting:median(light)};
}
const folder=join(root,'private/perf');
mkdirSync(folder,{recursive:true,mode:0o700});
writeFileSync(join(folder,'preparation.json'),JSON.stringify({kind:'automated',sizes,race:{id:race.id,starts}},null,2)+'\n',{mode:0o600});
console.log('Review private/perf/preparation.json · '+sizes.length+' page sizes and two race starts.');
