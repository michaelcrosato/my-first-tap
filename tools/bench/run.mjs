#!/usr/bin/env node
// Trusted local games only. Run the sibling 52in1 dev server on 7417/8.
// This command never opens the public site or a creator upload.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { chromium, devices } from 'playwright';
import { pages } from '../../dashboard/build.js';
import { local } from '../../src/lab.js';
import { measureLanding } from './landing.mjs';
import { observeGame, frameStats } from './frames.mjs';
import { checkedRun, publicProfile, runKey } from './records.mjs';

const root=resolve(import.meta.dirname,'../..');
const hub=resolve(root,'../52in1');
const read = path=>JSON.parse(readFileSync(join(root,path),'utf8'));
const site=read('adapters/52in1/lab.json');
const home='http://127.0.0.1:7417', games='http://127.0.0.1:7418';
const device=devices['Pixel 7'];
const flags=['--enable-unsafe-webgpu','--ignore-gpu-blocklist','--enable-features=Vulkan','--use-angle=vulkan'];
const out=join(root,'private/perf/runs');
const mocks=[...read('dashboard/data/ferries.json'),...read('dashboard/data/engine.json')];
const original=read('dashboard/data/racing.json')[0];
const cases=[...mocks.slice(0,2),...mocks.slice(-2),{...original,arm:'a'},{...original,arm:'b'},...mocks.slice(2,-2)];
const profile=browser=>({device:'Pixel 7',...device.viewport,mbps:site.mbps,latency:site.latency,cpu:site.cpu,browser:'Chromium '+browser.version()});
const stamp=bytes=>createHash('sha256').update(bytes).digest('hex');
const write=(file,data)=>writeFileSync(file,JSON.stringify(data,null,2)+'\n',{mode:0o600});
const isRace = build => build.family==='race';

function localCopy(build) {
  const game = join(hub,build.buildPath);
  if (!/^games\/[\w./-]+\.html$/.test(build.buildPath) || build.buildPath.includes('..')) throw Error('Expected a catalogue build.');
  execFileSync('git',['ls-files','--error-unmatch','--',build.buildPath],{cwd:hub,stdio:'pipe'});
  const file=readFileSync(join(hub,'data/games.json'));
  const record=JSON.parse(file).games.find(g=>g.slug===build.id);
  if (!record || record.upload || !record.builds.some(b=>b.path===build.buildPath || b.path==='/'+build.buildPath)) {
    throw Error('Check the local game catalogue for '+build.id+'.');
  }
  return {catalog:file,digest:stamp(readFileSync(game))};
}

// A real loopback HTTP response keeps the network profile on the landing
// assets. The exact rehearsal page gets one different address on Play.
async function mockSite() {
  const files=pages();
  const server=createServer((req,res)=>{
    let name=req.url.slice(1);
    if (name.endsWith('/')) name+='index.html';
    if (!files.has(name) || req.method!=='GET') return res.writeHead(404).end();
    const type={html:'text/html',css:'text/css',jpg:'image/jpeg',png:'image/png'}[name.split('.').at(-1)];
    if (!type) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
    res.end(files.get(name));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  return {origin:'http://127.0.0.1:'+server.address().port,close:()=>server.close()};
}

async function sample(build,origin,dir,capture,localGame) {
  const driver=await import('./'+build.family+'.mjs');
  const browser=await chromium.launch({args:flags});
  const page=await browser.newPage({...device,deviceScaleFactor:1,serviceWorkers:'block',locale:'en-US'});
  const cdp=await page.context().newCDPSession(page);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const landing=isRace(build) ? site.landing+'&race='+build.arm : origin+'/campaigns/'+build.id+'/index.html';
  const path='/'+build.buildPath;
  const allowed=new Set([new URL(landing).origin+new URL(landing).pathname,home+'/',games+path]);
  try {
    await page.context().route('**/*',route=>{
      const request=route.request(),url=new URL(request.url());
      if (!local(url) || ![home,games,origin].includes(url.origin) || request.method()!=='GET') return route.abort();
      if (request.resourceType()==='document' && !allowed.has(url.origin+url.pathname)) return route.abort();
      if (url.pathname.startsWith('/games/') && url.pathname!==path &&
          !(dirname(path)!=='/games' && url.pathname.startsWith(dirname(path)+'/') && !url.pathname.endsWith('.html'))) return route.abort();
      if (url.pathname==='/data/games.json') return route.fulfill({contentType:'application/json',body:localGame.catalog});
      if (url.pathname.startsWith('/api/') || url.pathname==='/data/wall-first.json') return route.fulfill({status:404,json:{}});
      return route.continue();
    });
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:site.cpu});
    const rate=site.mbps*125000;
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:site.latency,downloadThroughput:rate,uploadThroughput:rate});
    await page.addInitScript(observeGame,{path,family:build.family,phaseEvent:site.phaseEvent,hold:site.hold});
    const {lcp,usable,playAt}=await measureLanding(page,landing,isRace(build)?site.play:'#mock-play',{
      href:isRace(build)?undefined:home+'/#/play/'+build.id,dir,capture,
    });
    const frame=await (await page.waitForSelector(site.frame)).contentFrame();
    await frame.waitForURL(u=>u.origin===games && u.pathname===path,{timeout:80000});
    const options={page,frame,cdp,build,arm:build.arm,dir,capture};
    const ready=await driver.ready(options);
    if (!ready.proof) throw Error('No usable control evidence.');
    const marks=await frame.evaluate(()=>window.probeFrames.arm());
    const loaded=marks.pageLoaded-playAt, control=(marks.control??marks.ready)-playAt;
    if (![loaded,control,usable].every(t=>Number.isFinite(t)&&t>=0) || control<loaded) throw Error('Invalid event order. '+JSON.stringify({marks,playAt,usable,loaded,control}));
    const move=await driver.play(options);
    if (!move.proof) throw Error('No sustained play evidence.');
    const sample=await frame.evaluate(()=>window.probeFrames.finish());
    if (errors.length) throw Error('Browser errors during measurement: '+errors.join(' / ').slice(0,300));
    const metrics={lcp,usable,loaded,control,...frameStats(sample)};
    return {profile:profile(browser),date:new Date().toISOString(),key:runKey(build),digest:localGame.digest,
      proof:[ready.proof,move.proof],metrics,capture,elapsed:sample.elapsed,hidden:sample.hidden,draws:sample.draws};
  } catch (err) {
    await page.screenshot({path:join(dir,'stopped.png')}).catch(()=>{});
    throw err;
  } finally { await browser.close(); }
}

async function main(args) {
  const {values,positionals}=parseArgs({args,allowPositionals:true,options:{
    runs:{type:'string',default:'3'},all:{type:'boolean'},capture:{type:'boolean'},resume:{type:'boolean'},
  }});
  const n=Number(values.runs);
  if (!Number.isInteger(n) || n<1 || n>10) throw Error('Choose 1 to 10 runs per build.');
  const chosen=positionals.length ? cases.filter(b=>positionals.includes(runKey(b))) : values.all ? cases : cases.slice(0,6);
  if (positionals.some(id=>!chosen.some(b=>runKey(b)===id))) throw Error('Choose a known build id. For the race add -a or -b.');
  const server=await mockSite();
  let failed=0;
  try {
    for (const build of chosen) {
      const id=runKey(build),dir=join(out,id);
      mkdirSync(dir,{recursive:true,mode:0o700});
      const game=localCopy(build);
      for (let i=1;i<=n;i++) {
        const file=join(dir,(values.capture?'capture-':'run-')+i+'.json');
        if (values.resume && !values.capture && existsSync(file)) {
          const raw=JSON.parse(readFileSync(file));
          checkedRun(raw,build,game.digest,publicProfile(raw.profile,site));
          continue;
        }
        const start=Date.now();
        try {
          const result=await sample(build,server.origin,dir,!!values.capture,game);
          write(file,result);
          const m=result.metrics;
          const times=[m.lcp,m.usable,m.loaded,m.control].map(v=>v==null?'unknown':Math.round(v));
          console.log(id,i,'·',...times,'ms',m.renderer,
            (m.frames.reduce((a,b)=>a+b)/15).toFixed(1),'fps',m.worst.toFixed(1),'ms worst ·',Math.round((Date.now()-start)/1000)+'s');
        } catch(error) {
          console.error(id,i,error.stack?.slice(0,1050));
          failed++;
          break;
        }
      }
    }
  } finally { server.close(); }
  if (failed) throw Error(failed+' paths did not pass. Check stopped.png and the error before using results.');
}
if (process.argv[1]===fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
