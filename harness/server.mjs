import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { requireLive } from './seasons.mjs';
import { season, run, sheet } from './engine.mjs';
import { providers, ask } from './agents.mjs';
requireLive(season);

const host = '127.0.0.1:4336';
const mime = {
  '.png': 'image/png',
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.pdf': 'application/pdf',
};
let pending = false;
createServer(async (req, res) => {
  const send = (status, obj) =>
    res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(obj));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  if (req.headers.host !== host) return send(403, { error: 'Local access only.' });
  const path = req.url.split('?')[0];
  if (req.method === 'GET') {
    if (path === '/') return res.writeHead(302, { Location: '/lab/' }).end();
    if (path === '/api/lab') {
      try {
        requireLive(season);
      } catch (e) {
        return send(409, { error: e.message });
      }
      return send(200, { version: 2, format: season.format, revision: season.revision });
    }
    const sprite = /^\/sprites\/[a-z0-9]+\.png$/.test(path);
    if (
      !sprite &&
      !/^\/(lab\/(index.html|lab.css|app.js|examples.json|paper.html|whitepaper.pdf)?|assets\/[a-z0-9]+\.png)$/.test(
        path,
      )
    )
      return send(404, {});
    const file = path === '/lab/' ? '/lab/index.html' : path;
    try {
      const data = await readFile(new URL((sprite ? '../data' : '../site') + file, import.meta.url));
      return res.writeHead(200, { 'Content-Type': mime[extname(file)] }).end(data);
    } catch {
      return send(404, {});
    }
  }
  if (
    req.method !== 'POST' ||
    req.headers.origin !== 'http://' + host ||
    req.headers['content-type'] !== 'application/json'
  )
    return send(403, { error: 'Use the local workspace.' });
  try {
    requireLive(season);
    if (req.headers['x-gg-format'] !== season.format || req.headers['x-gg-revision'] !== season.revision)
      return send(409, { error: 'The engine changed. Refresh Turn Lab.' });
    let size = 0,
      parts = [];
    for await (const chunk of req) {
      if ((size += chunk.length) > 65536) return send(413, { error: 'Input too long.' });
      parts.push(chunk);
    }
    const data = JSON.parse(Buffer.concat(parts));
    if (path === '/api/run') return send(200, run(data));
    if (path === '/api/sheet')
      return send(
        200,
        [sheet(data.team), sheet(data.opponent)].map((team) =>
          team.map((s) => ({ name: s.species, moves: s.moves })),
        ),
      );
    if (path === '/api/providers') return send(200, await providers());
    if (path === '/api/ask') {
      if (pending) throw Error('An agent is still answering.');
      const controller = new AbortController();
      res.once('close', () => controller.abort());
      pending = true;
      try {
        return send(200, { answer: await ask(data.id, data.prompt, controller.signal) });
      } finally {
        pending = false;
      }
    }
    send(404, {});
  } catch (e) {
    send(400, { error: e.message });
  }
}).listen(4336, '127.0.0.1', () => console.log('Gimmikghoul  http://' + host + '/lab/'));
