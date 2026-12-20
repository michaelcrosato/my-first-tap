#!/usr/bin/env node
// node tools/bench/pages.mjs [build-id]
// One automated cold start per mock landing. No game source or live site.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium, devices } from 'playwright';
import { pages } from '../../dashboard/build.js';
import { measureLanding } from './landing.mjs';

const {cpu,latency,mbps} = JSON.parse(readFileSync(new URL('../../adapters/52in1/lab.json',import.meta.url)));
const files = pages();
const catalog = JSON.parse(files.get('catalog.json'));
const [filter,...extra] = process.argv.slice(2);
const builds = catalog.filter(b => ['ferry','engine'].includes(b.family) && (!filter || filter === b.id));
if (!builds.length || extra.length) throw Error('Run node tools/bench/pages.mjs with no filter or one mock build ID.');

const types = {html:'text/html',css:'text/css',png:'image/png',jpg:'image/jpeg'};
const server = createServer((req,res) => {
  const name = req.url.split('?')[0].slice(1);
  const type = types[name.split('.').at(-1)];
  if (!type || !files.has(name)) return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(files.get(name));
});

async function measure(browser,home,id) {
  const path = home + '/campaigns/' + id + '/';
  const page = await browser.newPage({...devices['Pixel 7'],deviceScaleFactor:1,locale:'en-US',serviceWorkers:'block'});
  try {
    await page.context().route('**/*',route => {
      const request = route.request(), url = new URL(request.url());
      if (url.origin !== home || request.method() !== 'GET') return route.abort();
      return route.continue();
    });
    const cdp = await page.context().newCDPSession(page);
    const rate = mbps * 125000;
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu});
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency,downloadThroughput:rate,uploadThroughput:rate});
    const {lcp,usable} = await measureLanding(page,path+'index.html','#mock-play');
    if (page.url() !== path+'start.html') throw Error('Wrong Play destination for '+id);
    return {id,lcp,usable};
  } finally {
    await page.context().close();
  }
}

const browser = await chromium.launch();
const data = {kind:'automated',date:new Date().toISOString(),runs:[]};
try {
  await new Promise(done => server.listen(0,'127.0.0.1',done));
  const home = 'http://127.0.0.1:' + server.address().port;
  console.log(`One cold start on each of ${builds.length} mock pages. Pixel 7 emulation, ${cpu}× CPU slowdown, ${latency} ms latency, ${mbps} Mbps.`);
  for (const build of builds) data.runs.push(await measure(browser,home,build.id));
} finally {
  await browser.close();
  server.close();
}

const dir = new URL('../../private/perf/',import.meta.url);
mkdirSync(dir,{recursive:true,mode:0o700});
writeFileSync(new URL('pages.json',dir),JSON.stringify(data,null,2)+'\n',{mode:0o600});
console.table(data.runs.map(({lcp,usable},i) => {
  const {title,model,effort,version} = builds[i];
  return {
    Build:[title,model,effort,version].filter(Boolean).join(' · '),
    'LCP ms':lcp == null ? 'Unknown' : Math.ceil(lcp),
    Paint:lcp == null ? 'Unknown' : lcp <= 2500 ? 'Good' : lcp > 4000 ? 'Poor' : 'Check',
    'Play ms':Math.ceil(usable), Usable:usable <= 2500 ? 'Good' : usable > 5000 ? 'Slow' : 'Check',
  };
}));
console.log('Up to 2500 ms is good. LCP over 4000 ms is poor. Play over 5000 ms is slow. Check times in between.');
console.log('Saved private/perf/pages.json');
