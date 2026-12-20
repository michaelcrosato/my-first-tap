// A trusted, made-up game with no menu, boot screen or countdown.
// Only loopback and a temporary folder. Chromium supplies mobile emulation.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lab } from '../../src/lab.js';

const dir = mkdtempSync(join(tmpdir(),'first-tap-lab-'));
const server = createServer((req,res) => {
  res.writeHead(200, {'Content-Type':'text/html'});
  const head = '<meta name="viewport" content="width=device-width,initial-scale=1">';
  if (req.url === '/game') return res.end(head+`<body data-renderer="touch">
    <button style="padding:20px" onpointerdown="this.className='held'">Hold</button>
    <script>
    window.usingPhone = navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches;
    addEventListener('load', () => {
      for(const detail of ['loaded','control']) dispatchEvent(new CustomEvent('phase', {detail}));
    });
    </script>`);
  res.end(head+`<button onclick="this.hidden=true; document.querySelector('iframe').src='/game'">Play</button>
    <iframe title="game"></iframe>`);
});
try {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const url = 'http://127.0.0.1:'+server.address().port;
  const site = join(dir,'site.json');
  writeFileSync(site, JSON.stringify({
    name:'Made-up puzzle', landing:url+'/', game:url+'/game', frame:'iframe', play:'button', hold:'button',
    held:'.held', phoneFlag:'usingPhone', phaseEvent:'phase', direct:true, cpu:1, latency:5, mbps:15,
  }));
  const full = process.argv.includes('--full');
  await lab([site,'--runs','1','--out',dir,...(full ? [] : ['--brief'])]);
  const [run] = JSON.parse(readFileSync(join(dir,'runs.json'))).runs;
  assert.ok(run.phone && run.direct && run.times.control >= run.times.loaded);
  assert.equal(run.times.input,run.times.active);
  for (const key of ['boot','countdown']) {
    assert.ok(!Object.hasOwn(run.times,key));
    assert.ok(!existsSync(join(dir,key+'.png')));
  }
  assert.equal(existsSync(join(dir,'table.json')),full);
  console.log('Chromium passed a real phone-mode touch on a made-up game with no countdown or loader.');
} finally {
  server.close();
  rmSync(dir,{recursive:true,force:true});
}
