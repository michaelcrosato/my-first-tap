// Serve only the example and the modules it needs. Nothing in private/ is reachable.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const files = ['/first-tap.js', '/src/clock.js', '/src/deltas.js', '/src/counts.js', '/src/stats.js',
  '/examples/site/index.html', '/examples/site/game.js'];
export function demo(port = 0) {
  const server = createServer((req, res) => {
    const path = req.url === '/' ? '/examples/site/index.html' : req.url;
    if (req.method !== 'GET' || !files.includes(path)) return res.writeHead(404).end();
    res.setHeader('Content-Type', (path.endsWith('.js') ? 'text/javascript' : 'text/html') + '; charset=utf-8');
    res.end(readFileSync(new URL('../..' + path, import.meta.url)));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve({server, url:'http://127.0.0.1:' + server.address().port + '/'}));
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {url} = await demo(Number(process.argv[2] ?? 7300));
  console.log('Open ' + url + ' and choose Use local counts.');
}
