import { randomUUID } from 'node:crypto';
import { copyFileSync, lstatSync, mkdirSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// Los builds de revisión y desarrollo no reciben el destino de medición.
export function measurementId(env) {
  return env.NETLIFY === 'true' && env.CONTEXT === 'production' ? 'G-TQ66BLYER8' : '';
}

// Netlify puede entregar un directorio de salida que ya contiene su configuración.
// Apartar solo ese archivo antes de la validación, sin seguir enlaces ni borrar el original.
function isolateNetlifyConfig(root, output, env) {
  if (env.NETLIFY !== 'true') return;
  const config = join(output, 'netlify.toml');
  const info = lstatSync(config, { throwIfNoEntry: false });
  if (!info) return;
  if (!info.isFile() || !lstatSync(join(root, 'netlify.toml')).isFile()) {
    throw new Error('Revisar netlify.toml y dist/netlify.toml: se requieren archivos regulares');
  }
  renameSync(config, join(root, 'netlify-config-' + randomUUID() + '.tmp'));
  console.log('Netlify: se apartó dist/netlify.toml preexistente antes de generar el sitio');
}

// Publicar solo las rutas que usan las páginas, incluso si el repositorio contiene CV anteriores.
export function publish(root, pages, domain, env = process.env) {
  const output = join(root, 'dist');
  const files = new Set(['styles.css', 'script.js', 'analytics.js', 'assets/stack/LICENSE.txt', '_redirects']);
  // URL anterior para clientes que todavía conservan los metadatos de la v4.
  files.add('assets/barbara-bernhard-share-v4.jpg');
  const generated = new Map(pages.map(({ file, html }) => [file, html]));
  const locations = [];

  for (const { file, html } of pages) {
    locations.push(domain + file.replace(/index\.html$/, ''));
    for (const [, url] of html.matchAll(/\b(?:href|src|content)="([^"]+)"/g)) {
      const path = url.startsWith(domain) ? url.slice(domain.length) : url.replace(/^\.\.?\//, '');
      if (!path.startsWith('assets/')) continue;
      if (!/^assets\/[\w-]+\.(?:pdf|jpg|png|webp)$/.test(path)) {
        throw new Error('Revisar la ruta pública ' + path);
      }
      files.add(path);
    }
  }

  generated.set('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + domain + 'sitemap.xml\n');
  generated.set('sitemap.xml', [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...locations.map(url => '  <url><loc>' + url + '</loc></url>'),
    '</urlset>', ''
  ].join('\n'));

  // Detectar archivos residuales antes de publicar. No borrar trabajo local.
  const expected = new Set([...files, ...generated.keys()]);
  const directory = lstatSync(output, { throwIfNoEntry: false });
  if (directory) {
    if (!directory.isDirectory()) throw new Error('dist debe ser una carpeta local');
    isolateNetlifyConfig(root, output, env);
    for (const entry of readdirSync(output, { recursive: true })) {
      const info = lstatSync(join(output, entry));
      if (!info.isDirectory() && (!info.isFile() || info.nlink !== 1 || !expected.has(entry.replaceAll('\\', '/')))) {
        throw new Error('Archivo inesperado en dist. Revisar antes de publicar: ' + entry);
      }
    }
  }

  for (const name of expected) {
    const target = join(output, name);
    mkdirSync(dirname(target), { recursive: true });
    if (generated.has(name)) writeFileSync(target, generated.get(name));
    else copyFileSync(join(root, name), target);
  }
  console.log('dist: ' + expected.size + ' archivos públicos');
}
