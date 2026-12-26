// Local test server: `node dev.js`, then open http://localhost:3000 in two browser windows.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import game from './api/game.js';
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript' };
const files = { '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js', '/art.js': 'art.js', '/engine.js': 'engine.js' };
http.createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/api/game') {
    let t = ''; for await (const c of req) t += c;
    req.body = t;
    res.status = c => { res.statusCode = c; return res; };
    res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    return game(req, res);
  }
  const f = files[path];
  if (!f) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', types[f.split('.').pop()]);
  res.end(await readFile(new URL(f, import.meta.url)));
}).listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
