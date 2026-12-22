import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { measurementId, publish } from '../i18n/publish.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(resolve(root, file), 'utf8').replaceAll('\r\n', '\n');
const files = readdirSync(resolve(root, 'dist'), { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => resolve(entry.parentPath, entry.name));
const domain = 'https://barbara-bernhard.netlify.app/';
const published = new Set(['index.html', 'en/index.html', 'robots.txt', 'sitemap.xml', 'assets/stack/LICENSE.txt', '_redirects']);
const previousShare = 'assets/barbara-bernhard-share-v4.jpg';
const currentShare = 'assets/barbara-bernhard-share-v5.jpg';
published.add(previousShare);
const pdfs = new Set();
const values = (html, pattern) => Array.from(html.matchAll(pattern), match => match[1]);

for (const locale of ['es-AR', 'en-US']) {
  const en = locale === 'en-US';
  const page = en ? 'en/index.html' : 'index.html';
  const url = domain + (en ? 'en/' : '');
  const html = read('dist/' + page);

  test(locale + ' — static Open Graph and Twitter Card metadata', () => {
    const head = html.split('</head>')[0];
    const fields = [...head.matchAll(/<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]+)">/g)];
    const meta = Object.fromEntries(fields.map(([, key, value]) => [key, value]));
    assert.equal(Object.keys(meta).length, fields.length);
    assert.equal(meta['og:type'], 'website');
    assert.equal(meta['og:url'], url);
    assert.equal(meta['og:locale:alternate'], en ? 'es_AR' : 'en_US');
    assert.equal(meta['og:title'], 'Bárbara Bernhard | TravelTech, QA ' +
      (en ? '&amp; Business Analysis' : 'y Análisis Funcional'));
    assert.ok(meta['og:description']?.includes('B2B'));
    assert.ok(meta['og:image:alt']?.includes('Bárbara Bernhard'));
    assert.equal(meta['og:image:type'], 'image/jpeg');
    assert.equal(meta['og:image:width'], '1200');
    assert.equal(meta['og:image:height'], '630');
    assert.equal(meta['twitter:card'], 'summary_large_image');
    for (const key of ['title', 'description', 'image:alt']) assert.equal(meta['twitter:' + key], meta['og:' + key]);
    for (const key of ['og:image', 'og:image:secure_url', 'twitter:image']) assert.equal(meta[key], domain + currentShare);
    for (const [lang, path] of [['es-AR', ''], ['en-US', 'en/'], ['x-default', '']]) {
      assert.ok(head.includes('hreflang="' + lang + '" href="' + domain + path + '"'));
    }
    assert.doesNotMatch(head, /deploy-preview-|localhost|127\.0\.0\.1|share-v4/);
  });

  test(locale + ' — local consent UI and deferred first-party scripts', () => {
    assert.deepEqual(values(html, /<script src="[^"]*?([a-z]+\.js)\?[^"]+"/g), ['script.js', 'analytics.js']);
    assert.ok(html.includes('data-measurement-id="' + measurementId(process.env) + '" defer'));
    assert.doesNotMatch(html, /googletagmanager\.com|google-analytics\.com|gtag\(/);
    assert.deepEqual(values(html, /data-profile="([^"]+)"/g), ['traveltech', 'qa', 'business_analysis']);
    assert.deepEqual(values(html, /data-consent="([^"]+)"/g), ['denied', 'granted', 'denied', 'granted']);
    assert.match(html, /id="privacy-details" aria-labelledby="privacy-title"/);
    assert.ok(html.includes('data-privacy-open aria-haspopup="dialog" hidden'));
  });

  test(locale + ' — language, metadata and public routes', () => {
    assert.equal(html, read(page));
    assert.ok(html.includes('<html lang="' + locale + '">'));
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.ok(html.includes('property="og:url" content="' + url + '"'));
    assert.ok(html.includes('property="og:locale" content="' + locale.replace('-', '_') + '"'));
    assert.ok(read('dist/sitemap.xml').includes('<loc>' + url + '</loc>'));
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /name="description" content="[^"]+"/);
    assert.match(html, /rel="icon"[^>]+href=/);
    assert.doesNotMatch(html, /{{|localhost|127\.0\.0\.1|file:\/\/|[a-z]:\\Users\\/i);
    assert.deepEqual(values(html, /rel="alternate" hreflang="([^"]+)"/g), ['es-AR', 'en-US', 'x-default']);
    assert.ok(html.includes('href="https://www.linkedin.com/in/barbara-bernhard/' + (en ? '?locale=en-US' : '') + '"'));
    assert.ok(html.includes('href="mailto:barby.bernhard@gmail.com"'));
  });

  test(locale + ' — anchors, accessible names and image dimensions', () => {
    const ids = values(html, /\sid="([^"]+)"/g);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of values(html, /(?:href="#|aria-labelledby="|aria-controls=")([^"]+)"/g)) {
      assert.ok(ids.includes(id), 'Missing destination ' + id);
    }
    const levels = values(html, /<h([1-6])\b/g).map(Number);
    assert.equal(levels.filter(n => n === 1).length, 1);
    assert.ok(levels.every((n, i) => i === 0 ? n === 1 : n <= levels[i - 1] + 1));
    for (const image of html.match(/<img\b[^>]+>/g)) {
      assert.match(image, / alt="[^"]+"/);
      assert.match(image, / width="\d+"/);
      assert.match(image, / height="\d+"/);
      assert.match(image, /loading="lazy"|fetchpriority="high"/);
    }
    for (const link of html.match(/<a\b[^>]+>/g)) {
      assert.match(link, / href="[^"]+"/);
      assert.doesNotMatch(link, /href="(?:http:|javascript:)/i);
      if (link.includes('target="_blank"')) assert.match(link, /rel="noopener noreferrer"/);
    }
  });

  test(locale + ' — one localized PDF per profile', () => {
    const downloads = values(html, /href="([^"]+\.pdf)" download/g);
    const profiles = ['TravelTech', 'QA', 'Business_Analyst'];
    assert.equal(downloads.length, profiles.length);
    downloads.forEach((href, i) => {
      const name = new URL(href, url).pathname.slice(1);
      assert.ok(name.startsWith('assets/Barbara_Bernhard_CV_' + profiles[i] + (en ? '_EN_' : '_ES_')));
      const pdf = readFileSync(resolve(root, 'dist', name));
      assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
      assert.deepEqual(pdf, readFileSync(resolve(root, name)));
      pdfs.add(name);
    });
  });

  for (const href of values(html, /(?:src|href|content)="([^"]+)"/g)) {
    if (!/^(\.\.?\/|https:\/\/barbara-bernhard\.netlify\.app\/)/.test(href)) continue;
    const path = new URL(href, url).pathname.slice(1);
    if (path && !path.endsWith('/')) published.add(path);
  }
}

test('Legacy Spanish CV links preserve the profile or open the Spanish profile picker', () => {
  const rules = read('dist/_redirects');
  assert.equal(rules, read('_redirects'));
  const prefix = '/assets/Barbara_Bernhard_CV_';
  const mappings = new Map([
    ['QA_2026_publico_sin_telefono', 'QA'],
    ['QA_Test_Automation_2026_Publico', 'QA'],
    ['Turismo_Tecnologia_2026_Publico', 'TravelTech'],
    ['Tech_Hibrido_2026_Publico', null]
  ]);
  const spanish = read('dist/index.html');
  for (const line of rules.trim().split('\n')) {
    const [from, to, status] = line.split(/\s+/);
    const key = from.slice(prefix.length, -4);
    assert.equal(from, prefix + key + '.pdf');
    assert.ok(mappings.has(key), 'Unexpected or repeated redirect: ' + from);
    assert.equal(status, '302');
    const profile = mappings.get(key);
    if (profile) {
      assert.ok(to.startsWith(prefix + profile + '_ES_'));
      assert.ok(spanish.includes('href=".' + to + '" download'));
    } else {
      assert.equal(to, '/?lang=es#cv');
      assert.ok(spanish.includes('<section id="cv"'));
    }
    mappings.delete(key);
  }
  assert.equal(mappings.size, 0);
});

test('Only the expected public files are in dist, with exact filename case', () => {
  assert.equal(pdfs.size, 6);
  assert.equal(files.filter(f => f.endsWith('.pdf')).length, 6);
  assert.ok(read('dist/robots.txt').includes('Sitemap: ' + domain + 'sitemap.xml'));
  assert.deepEqual(files.sort(), [...published].map(p => resolve(root, 'dist', p)).sort());
  for (const image of [currentShare, previousShare]) {
    assert.ok(readFileSync(resolve(root, 'dist', image)).equals(readFileSync(resolve(root, image))));
  }
  for (const file of ['styles.css', 'script.js', 'analytics.js']) assert.equal(read('dist/' + file), read(file));
});

test('Netlify isolates only the pre-existing configuration and preserves strict output validation', t => {
  const temp = mkdtempDisposableSync(resolve(tmpdir(), 'portfolio-publish-'));
  t.after(() => temp.remove());
  const dir = temp.path;
  const site = resolve(dir, 'dist');
  mkdirSync(site);
  mkdirSync(resolve(dir, 'assets/stack'), { recursive: true });
  for (const name of ['styles.css', 'script.js', 'analytics.js', 'assets/stack/LICENSE.txt', '_redirects', previousShare]) {
    writeFileSync(resolve(dir, name), 'fixture');
  }
  const build = env => publish(dir, [], domain, env);
  writeFileSync(resolve(dir, 'netlify.toml'), 'root config');
  writeFileSync(resolve(site, 'netlify.toml'), 'residual config');
  assert.throws(() => build({}), /Archivo inesperado en dist/);
  const env = { NETLIFY: 'true', CONTEXT: 'deploy-preview' };
  build(env);
  assert.equal(existsSync(resolve(site, 'netlify.toml')), false);
  assert.equal(read(resolve(dir, 'netlify.toml')), 'root config');
  const backup = readdirSync(dir).find(file => /^netlify-config-.*\.tmp$/.test(file));
  assert.equal(read(resolve(dir, backup)), 'residual config');
  build(env);
  writeFileSync(resolve(site, '.env'), 'private fixture');
  assert.throws(() => build(env), /Archivo inesperado en dist/);
  assert.equal(read(resolve(site, '.env')), 'private fixture');
});

test('Only a Netlify production build receives a measurement ID', () => {
  for (const context of ['dev', 'deploy-preview', 'branch-deploy', 'test', undefined]) {
    assert.equal(measurementId({ NETLIFY: 'true', CONTEXT: context }), '');
  }
  assert.equal(measurementId({ CONTEXT: 'production' }), '');
  assert.equal(measurementId({ NETLIFY: 'true', CONTEXT: 'production' }), 'G-TQ66BLYER8');
});
