// One command in a clean checkout. No live site, account, model or data.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
const node = process.execPath;
const server = spawn(node,['dashboard/serve.mjs'],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']});
try {
  const lines = createInterface({input:server.stdout});
  const { value } = await lines[Symbol.asyncIterator]().next();
  const url = value?.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
  if (!url) throw Error('Could not open the local dashboard.');
  const failed = [];
  for (const name of ['team','feedback','feedback-tabs','feedback-import','screen-review','dashboard-game','builds','pair','campaigns','speed','wait-demo','split','creator','volunteer','lab','landing']) {
    const child = spawn(node,['test/browser/'+name+'.mjs',...(name==='volunteer'?[]:['--all'])],{
      stdio:'inherit',env:{...process.env,FEEDBACK_URL:url+'#feedback'},
    });
    const [code] = await once(child,'exit');
    if(code!==0) failed.push(name);
  }
  if (failed.length) {
    console.error('Failed team browser checks · ' + failed.join(', '));
    process.exitCode = 1;
  } else console.log('All team browser checks passed.');
} finally { server.kill(); }
