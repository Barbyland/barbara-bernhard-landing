// Los dos HTML se entregan listos para servir, sin dependencias de ejecución.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { measurementId, publish } from './publish.mjs';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const read = name => readFileSync(resolve(rootDir, name), 'utf8').replaceAll('\r\n', '\n');

// Un solo nivel de fragmentos mantiene explícito el orden de las secciones.
const layout = read('i18n/portfolio.html.in').replace(/^([ ]*){{partial\.([a-z]+)}}$/gm,
  (_, indent, name) => read('i18n/partials/' + name + '.html.in').trimEnd()
    .replace(/^(?=.)/gm, indent));

// Las marcas son SVG locales de Devicon y Simple Icons. El texto contiguo ya aporta el nombre.
const logos = new Set();
const template = layout.replace(/{{logo\.([a-z0-9]+)}}/g, (_, name) => {
  if (logos.has(name)) throw new Error('Logo repetido en el stack: ' + name);
  logos.add(name);
  const svg = read('assets/stack/' + name + '.svg').trim();
  if (!svg.startsWith('<svg ') || /<script|<foreignObject|\son\w+=|href\s*=/i.test(svg)) {
    throw new Error('Revisar SVG de ' + name);
  }
  return svg.replace('<svg ', '<svg width="26" height="26" aria-hidden="true" focusable="false" ');
});
const checking = process.argv.includes('--check');
const escapeHTML = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const domain = 'https://barbara-bernhard.netlify.app/';
const pages = ['es', 'en'].map(language => {
  const english = language === 'en';
  const file = english ? 'en/index.html' : 'index.html';
  const messages = JSON.parse(read('i18n/' + language + '.json'));
  const keys = new Set(Object.keys(messages));
  const config = {
    domain,
    measurementId: measurementId(process.env),
    root: english ? '../' : './',
    cvLanguage: language.toUpperCase(),
    locale: english ? 'en-US' : 'es-AR',
    ogLocale: english ? 'en_US' : 'es_AR',
    otherLocale: english ? 'es_AR' : 'en_US',
    canonical: domain + (english ? 'en/' : ''),
    linkedin: 'https://www.linkedin.com/in/barbara-bernhard/' + (english ? '?locale=en-US' : ''),
    activeES: english ? '' : ' aria-current="page"',
    activeEN: english ? ' aria-current="page"' : ''
  };
  const html = template.replace(/{{([\w.]+)}}/g, (_, key) => {
    if (Object.hasOwn(config, key)) return config[key];
    if (typeof messages[key] !== 'string' || !messages[key].trim()) {
      throw new Error(language + ' sin traducción de ' + key);
    }
    keys.delete(key);
    return escapeHTML(messages[key]);
  });
  if (keys.size) throw new Error('Traducciones sin usar en ' + language + ' — ' + [...keys].join(', '));
  if (html.includes('{{')) throw new Error('Marcador sin resolver en ' + file);
  const pdfs = [...html.matchAll(/href="([^"]+\.pdf)" download/g)].map(match => match[1]);
  if (pdfs.length !== 3 || new Set(pdfs).size !== 3) {
    throw new Error(file + ' debe ofrecer un CV por cada uno de los tres perfiles');
  }
  for (const name of pdfs) {
    if (!name.includes('_' + config.cvLanguage + '_')) throw new Error('Idioma incorrecto en ' + name);
    if (!existsSync(resolve(rootDir, dirname(file), name))) throw new Error('Falta ' + name);
  }
  return {file, html};
});
for (const {file, html} of pages) {
  if (checking) {
    if (read(file) !== html) throw new Error('Regenerar ' + file + ' con node i18n/build.mjs');
  } else {
    const target = resolve(rootDir, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html);
  }
  console.log(file + (checking ? ' verificado' : ' generado'));
}
if (!checking) publish(rootDir, pages, domain);
