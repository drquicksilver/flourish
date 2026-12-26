import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = resolve(process.argv[2]);
const server = createServer(async (req, res) => {
  const url = req.url === '/' ? '/index.html' : req.url;
  if (!/^\/(index\.html|recipes\.json|composer\.js|src\/[a-z]+\.js)$/.test(url)) {
    res.writeHead(404);
    res.end();
    return;
  }
  try {
    const data = await readFile(url.startsWith('/src/') ? root + url : '.' + url);
    res.setHeader('Content-Type', url.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8');
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
server.listen(8042, '127.0.0.1', () => console.log('http://127.0.0.1:8042'));
