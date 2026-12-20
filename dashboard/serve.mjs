import { createServer } from 'node:http';
import { pages } from './build.js';

const files = pages();
const mime = { js:'text/javascript', json:'application/json', html:'text/html', css:'text/css', jpg:'image/jpeg', png:'image/png', jsonl:'application/x-ndjson' };
const port = Number(process.env.PORT ?? 7300);
const server = createServer((req,res) => {
  const url = req.url.split('?')[0];
  const key = url.slice(1) + (url.endsWith('/') ? 'index.html' : '');
  if (!['GET','HEAD'].includes(req.method) || !files.has(key)) {
    res.writeHead(404); return res.end('Page not found');
  }
  res.writeHead(200, {'Content-Type':mime[key.split('.').at(-1)], 'X-Content-Type-Options':'nosniff', 'Cache-Control':'no-store'});
  res.end(req.method === 'HEAD' ? undefined : files.get(key));
});
server.on('error', err => {
  console.error(err.code === 'EADDRINUSE' ? 'Port in use. Stop the other local demo or choose another PORT.' : err.message);
  process.exitCode = 1;
});
server.listen(port,'127.0.0.1',()=>console.log('First Tap · http://127.0.0.1:'+server.address().port+'/'));
