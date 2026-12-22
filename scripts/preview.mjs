// Vista previa local del mismo directorio que publica Netlify.
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8'
};
const files = new Map();
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || entry.name === '_redirects') continue;
  const path = join(entry.parentPath, entry.name);
  files.set('/' + relative(root, path).split(sep).join('/'), path);
}

// La vista previa admite las rutas exactas de CV del archivo de Netlify.
const redirects = new Map();
for (const rule of readFileSync(join(root, '_redirects'), 'utf8').trim().split(/\r?\n/)) {
  const [source, target, status] = rule.trim().split(/\s+/);
  if (status !== '302' || !target.startsWith('/') || target.startsWith('//')) {
    throw new Error('Revisar redirección local: ' + rule);
  }
  redirects.set(source, target);
}

createServer((req, res) => {
  const [route, query] = req.url.split('?');
  if (redirects.has(route)) {
    res.writeHead(302, { Location: redirects.get(route), 'Cache-Control': 'no-store' }).end();
    return;
  }
  if (route === '/en') {
    res.writeHead(301, { Location: '/en/' + (query ? '?' + query : '') }).end();
    return;
  }
  const file = files.get(route.endsWith('/') ? route + 'index.html' : route);
  if (!file) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body = readFileSync(file);
    const ext = extname(file);
    if (ext === '.pdf') res.setHeader('Content-Disposition', 'attachment');
    res.writeHead(200, {
      'Content-Type': types[ext] || 'application/octet-stream',
      'Content-Length': body.length,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }).end(body);
  } catch {
    res.writeHead(500).end();
  }
}).listen(4174, '127.0.0.1', () => console.log('http://127.0.0.1:4174/'));
