// Recheck the raw traces and assemble the public data in a private
// review folder. No web requests, game execution, publishing or uploads.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve,join } from 'node:path';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import { checkedRun, publicProfile, runKey } from './records.mjs';
import { performanceSummary } from '../../src/performance.js';

const {values}=parseArgs({options:{runs:{type:'string',default:'3'}}});
const n=Number(values.runs);
if (!Number.isInteger(n)||n<1||n>10) throw Error('Choose 1 to 10 runs.');
const base=resolve(import.meta.dirname,'../..');
const read=file=>JSON.parse(readFileSync(join(base,file),'utf8'));
const site=read('adapters/52in1/lab.json');
const first=read('dashboard/data/racing.json')[0];
const games=[...read('dashboard/data/ferries.json'),...read('dashboard/data/engine.json'),
  {...first,arm:'a'},{...first,arm:'b'}];
const data={kind:'automated',date:null,profile:null,cases:[]};
const dates=new Set();
const out=[];
for (const build of games) {
  const id=runKey(build);
  const digest=createHash('sha256').update(readFileSync(join(base,'../52in1',build.buildPath))).digest('hex');
  const runs=[];
  for(let i=1;i<=n;i++){
    const raw=read('private/perf/runs/'+id+'/run-'+i+'.json');
    data.profile ??= publicProfile(raw.profile,site);
    const reading=checkedRun(raw,build,digest,data.profile);
    if (dates.has(raw.date)) throw Error('Duplicate recorded run.');
    dates.add(raw.date);
    const date = new Date(raw.date).toISOString().slice(0,10);
    if (!data.date || date>data.date) data.date=date;
    runs.push(reading);
  }
  data.cases.push({id:build.id,arm:build.arm||null,runs});
  const {times,fps,gap,rating}=performanceSummary(runs);
  out.push({game:build.title,build:build.arm || build.version || build.model+' '+(build.effort||''),
    control:Math.round(times.control.median)+' ms',load:times.control.rating,
    fps:fps.median.toFixed(1),gap:Math.round(gap.worst)+' ms',motion:rating});
}
console.table(out);
const file=join(base,'private/perf/speed.json');
writeFileSync(file,JSON.stringify(data,null,2)+'\n',{mode:0o600});
console.log('Verified',dates.size,'complete runs. Review private/perf/speed.json.');
