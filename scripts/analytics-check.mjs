// Exercise the built site with no external traffic. Even the production URL is served from dist.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer';
import { measurementId } from '../i18n/publish.mjs';

const production = 'https://barbara-bernhard.netlify.app';
const id = measurementId({ NETLIFY: 'true', CONTEXT: 'production' });
const loader = 'https://www.googletagmanager.com/gtag/js?id=' + id;
const screenshots = process.env.GA_SCREENSHOTS;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const manage = '.site-footer [data-privacy-open]';
const accept = '[data-consent="granted"]';
const reject = '[data-consent="denied"]';
const key = 'portfolio-analytics-v1';
const problems = [];
const browser = await puppeteer.launch({ args: ['--disable-background-networking'] });

async function fixture(origin = production, buildId = id) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const tags = [];
  page.setDefaultTimeout(8000);
  await page.setViewport({ width: 1440, height: 900 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.setRequestInterception(true);
  page.on('pageerror', err => problems.push(err.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.href.startsWith('data:image/svg+xml,')) return request.continue();
    if (url.href === loader) {
      tags.push(request.headers().referer || '');
      // Preserve the actual gtag queue for assertions. No remote code or hits.
      return request.respond({ contentType: 'text/javascript', body: '/* offline */' });
    }
    if (url.origin !== origin) {
      problems.push('Unexpected request: ' + url.href);
      return request.abort();
    }
    const file = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    if (!/^\/(?:en\/)?index\.html$|^\/(?:script\.js|analytics\.js|styles\.css|assets\/[\w-]+\.(?:webp|png|jpg))$/.test(file)) {
      if (file !== '/favicon.ico') problems.push('Unexpected local path: ' + file);
      return request.respond({ status: 404 });
    }
    let body = readFileSync(join('dist', file));
    if (file.endsWith('.html')) {
      body = body.toString().replace(/data-measurement-id="[^"]*"/, 'data-measurement-id="' + buildId + '"');
    }
    return request.respond({ contentType: types[extname(file)], body });
  });
  await page.evaluateOnNewDocument(() => {
    // Keep clicks in this tab without actually opening mail, PDFs or external pages.
    document.addEventListener('click', event => {
      if (event.target.closest('a[download], a[target="_blank"], a[href^="mailto:"]')) event.preventDefault();
    }, true);
  });
  return { context, page, tags };
}

const commands = page => page.evaluate(() => (window.dataLayer || []).map(args => [...args]));

// A manual event alone does not rule out a second view at Google tag startup.
function checkPageView(rows, language) {
  assert.deepEqual(rows.slice(0, 5).map(row => row[0]), ['consent', 'consent', 'set', 'js', 'config']);
  const options = rows[4][2];
  assert.equal(options.send_page_view, false);
  assert.equal(options.page_location, production + (language === 'es' ? '/' : '/en/'));
  assert.deepEqual(rows.filter(row => row[0] === 'set'), [['set', options]]);
  assert.deepEqual(rows.filter(row => row[0] === 'config'), [['config', id, options]]);
  assert.deepEqual(rows.filter(row => row[0] === 'event' && row[1] === 'page_view'),
    [['event', 'page_view', { send_to: id, site_language: language }]]);
  return options;
}

async function inactive(page, tags, previous = 0) {
  assert.equal(tags.length, previous);
  assert.equal(await page.evaluate(() => !!(window.gtag || window.dataLayer ||
    document.querySelector('script[src^="https:"]') || document.cookie.includes('_ga'))), false);
}

async function screenshot(page, name) {
  if (!screenshots) return;
  mkdirSync(screenshots, { recursive: true });
  await page.screenshot({ path: join(screenshots, name + '.png') });
}

async function checkEvents(page, language) {
  const expected = [];
  function event(name, params = {}) {
    expected.push(['event', name, { send_to: id, site_language: language, ...params }]);
  }
  event('page_view');
  // Include one keyboard activation, then exercise every other copy of each PDF.
  await page.focus('#cv a[download]');
  await page.keyboard.press('Enter');
  event('cv_download_click', { cv_profile: 'traveltech', cv_language: language, placement: 'profiles' });
  for (const [placement, area] of [['header', '.cv-panel'], ['profiles', '#cv'], ['contact', '#contacto']]) {
    const profiles = ['traveltech', 'qa', 'business_analysis'];
    if (placement === 'profiles') profiles.shift();
    for (const profile of profiles) {
      await page.$eval(area + ' a[download][data-profile="' + profile + '"]', link => link.click());
      event('cv_download_click', { cv_profile: profile, cv_language: language, placement });
    }
  }
  for (const [placement, area] of [['hero', '#inicio'], ['contact', '#contacto']]) {
    for (const channel of ['linkedin', 'github', 'email']) {
      if (channel === 'email' && placement === 'hero') continue;
      const href = { linkedin: 'www.linkedin.com', github: 'github.com', email: 'mailto:' }[channel];
      await page.$eval(area + ' .socials a[href*="' + href + '"]', link => link.click());
      event('contact_click', { channel, placement });
    }
  }

  const opened = await page.evaluate(() => {
    let count = 0;
    for (const link of document.querySelectorAll('.project-shot, .certificate, .event-photos a')) {
      link.click();
      const dialog = document.querySelector('.viewer[open]');
      if (!dialog) throw new Error('Gallery did not open');
      if (!dialog.querySelector('.viewer-zoom').hidden) dialog.querySelector('.viewer-zoom').click();
      dialog.querySelector('a').click();
      dialog.close();
      count++;
    }
    document.querySelector('.cv-selector summary').click();
    document.querySelector('.cv-selector summary').click();
    document.querySelector('#privacy-details a').click();
    return count;
  });
  assert.equal(opened, 30);
  for (const project_id of ['vialid', 'vialid', 'vialid', 'faro', 'faro', 'digital-match',
    'automation', 'qa-portfolio', 'barby-digital', 'allia', 'diario']) {
    event('project_interaction', { project_id, action_type: 'evidence', placement: 'projects' });
  }
  for (const [where, placement, projects] of [
    ['#experiencia', 'experience', ['faro', 'barby-digital']],
    ['#proyectos', 'projects', ['faro', 'digital-match', 'digital-match', 'automation', 'qa-portfolio', 'barby-digital', 'tienda-magica', 'diario', 'diario']]
  ]) {
    await page.$$eval(where + ' a[target="_blank"]', links => links.forEach(link => link.click()));
    projects.forEach((project_id, index) => {
      const repo = placement === 'projects' && [3, 4, 8].includes(index);
      event('project_interaction', { project_id, action_type: repo ? 'repository' : 'demo', placement });
    });
  }
  for (const [selector, placement, project_id] of [
    ['#inicio a[href="#vialid"]', 'hero', 'vialid'],
    ['#competencias a[href="#barby"]', 'skills', 'barby-digital'],
    ['#proyectos a[href="#experiencia-faro"]', 'projects', 'faro'],
    ['#stack a[href="#automation"]', 'stack', 'automation'],
    ['#intereses a[href="#diario"]', 'interests', 'diario']
  ]) {
    await page.$eval(selector, link => link.click());
    event('project_interaction', { project_id, action_type: 'internal_link', placement });
  }
  const rows = await commands(page);
  assert.deepEqual(rows.filter(row => row[0] === 'event'), expected);
  checkPageView(rows, language);
  assert.ok(!/private-marker|mailto:|@|\.pdf|debug_mode|user_id|session_start/.test(JSON.stringify(rows)));
  console.log(language + ': ' + expected.length + ' events verified, including 9 CV links and 11 project images and 16 education links.');
}

try {
  for (const origin of ['http://localhost:4174', 'http://127.0.0.1:4174',
    'https://deploy-preview-7--barbara-bernhard.netlify.app', 'http://barbara-bernhard.netlify.app', production]) {
    const { context, page, tags } = await fixture(origin, origin === production ? '' : id);
    await page.goto(origin + '/');
    await page.click('#privacy-notice ' + accept);
    await page.reload();
    await inactive(page, tags);
    await context.close();
  }
  console.log('No tracking on local, preview, HTTP or unconfigured builds.');

  const { context, page, tags } = await fixture();
  await page.goto(production + '/?utm_source=linkedin&utm_medium=social&utm_campaign=portfolio&email=private-marker#private-marker',
    { referer: 'https://www.linkedin.com/private-marker' });
  await page.$eval('#cv a', el => el.click());
  await inactive(page, tags);
  await screenshot(page, 'es-escritorio');
  await page.focus('#privacy-notice [data-privacy-open]');
  await page.keyboard.press('Enter');
  assert.equal(await page.$eval('#privacy-details', el => el.open && el.contains(document.activeElement)), true);
  await screenshot(page, 'es-preferencias');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#privacy-details:not([open])');
  assert.equal(await page.evaluate(() => document.activeElement.matches('#privacy-notice [data-privacy-open]')), true);
  await page.click('#privacy-notice ' + reject);
  await page.reload();
  await page.waitForSelector('#privacy-notice[hidden]');
  await page.$eval('#cv a', el => el.click());
  await inactive(page, tags);
  await page.click(manage);
  await page.focus('#privacy-details ' + accept);
  await Promise.all([page.waitForResponse(loader), page.keyboard.press('Enter')]);
  await page.click(manage);
  await page.click('#privacy-details ' + accept);
  assert.deepEqual(tags, ['']);
  const [defaults, update, , init, config, view, ...extra] = await commands(page);
  const ads = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  assert.deepEqual(defaults, ['consent', 'default', { ...ads, analytics_storage: 'denied' }]);
  assert.deepEqual(update, ['consent', 'update', { ...ads, analytics_storage: 'granted' }]);
  assert.equal(init[0], 'js');
  assert.deepEqual(config, ['config', id, {
    page_location: production + '/', page_referrer: 'https://www.linkedin.com/',
    campaign_source: 'linkedin', campaign_medium: 'social', campaign_name: 'portfolio',
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    cookie_domain: new URL(production).hostname, cookie_expires: 5184000,
    cookie_update: false, cookie_flags: 'SameSite=Lax;Secure'
  }]);
  assert.equal(view[1], 'page_view');
  assert.deepEqual(extra, []);
  await checkEvents(page, 'es');
  await page.setViewport({ width: 390, height: 844 });
  await Promise.all([page.waitForNavigation(), page.click('.language-switch [hreflang="en-US"]')]);
  assert.equal(tags.length, 2);
  checkPageView(await commands(page), 'en');
  await checkEvents(page, 'en');

  // The root document redirects to the remembered language. Unrelated network
  // activity can outlive the redirect, so observe the tag and final document.
  console.log('Checking the automatic English redirect and its single page view.');
  const [tagResponse] = await Promise.all([
    page.waitForResponse(loader),
    page.goto(production + '/')
  ]);
  assert.equal(tagResponse.status(), 200);
  await page.waitForFunction(() => location.pathname === '/en/' &&
    document.documentElement.lang === 'en-US' && document.readyState === 'complete' &&
    typeof window.gtag === 'function');
  assert.equal(tags.length, 3, 'Automatic language redirect must not count the Spanish page');
  checkPageView(await commands(page), 'en');
  assert.deepEqual((await commands(page)).filter(row => row[0] === 'event'),
    [['event', 'page_view', { send_to: id, site_language: 'en' }]]);
  console.log('English redirect verified. Checking consent withdrawal and cookie removal.');
  await page.evaluate(measurementId => {
  document.cookie = '_ga=test; Secure; Path=/';
  document.cookie = '_ga_' + measurementId.slice(2) +
    '=test; Secure; Domain=' + location.hostname + '; Path=/';
}, id);
  assert.equal((await page.cookies()).length, 2);
  await page.click(manage);
  await Promise.all([page.waitForNavigation(), page.click('#privacy-details ' + reject)]);
  await inactive(page, tags, 3);
  assert.equal((await page.cookies()).length, 0);
  assert.equal(await page.evaluate(k => JSON.parse(localStorage.getItem(k)).value, key), 'denied');
  console.log('Opt-in, rejection, reacceptance, keyboard, language redirect and cookie removal verified.');

  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ value: 'granted', expires: Date.now() - 1 })), key);
  await page.goto(production + '/en/?utm_source=private-marker&utm_medium=email&utm_campaign=private-marker',
    { referer: 'https://private-marker.example/path' });
  await page.waitForSelector('#privacy-notice:not([hidden])');
  await inactive(page, tags, 3);
  await screenshot(page, 'en-movil');
  await page.click('#privacy-notice [data-privacy-open]');
  await screenshot(page, 'en-preferencias');
  await Promise.all([page.waitForResponse(loader), page.click('#privacy-details ' + accept)]);
  const fields = checkPageView(await commands(page), 'en');
  assert.equal(fields.page_referrer, '');
  assert.ok(!Object.keys(fields).some(k => k.startsWith('campaign_')));
  assert.ok(!JSON.stringify(await commands(page)).includes('private-marker'));
  // Withdrawal reloads the document. Check the new consent state after load.
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.evaluate(k => {
    localStorage.removeItem(k);
    window.dispatchEvent(new StorageEvent('storage', { key: k }));
  }, key)]);
  await page.waitForSelector('#privacy-notice', { visible: true });
  assert.equal(await page.evaluate(k => localStorage.getItem(k), key), null);
  await inactive(page, tags, 4);
  for (const [width, height, lang] of [
    [390, 844, 'es'], [390, 844, 'en'], [320, 568, 'es'], [320, 568, 'en'],
    [568, 320, 'es'], [768, 1024, 'en'], [1440, 900, 'en']
  ]) {
    await page.setViewport({ width, height });
    await page.goto(production + (lang === 'es' ? '/?lang=es' : '/en/'));
    await page.waitForSelector('#privacy-notice:not([hidden])');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const heightPx = await page.$eval('#privacy-notice', notice => {
      const buttons = [...notice.querySelectorAll('[data-consent]')];
      const [first, second] = buttons.map(button => button.getBoundingClientRect());
      const visible = buttons.every(button => {
        const rect = button.getBoundingClientRect();
        return rect.height >= 44 && rect.top >= 0 && rect.bottom <= innerHeight &&
          document.elementFromPoint(rect.x + rect.width / 2, rect.bottom - 2) === button;
      });
      return visible && Math.abs(first.width - second.width) < 1 && first.height === second.height &&
        notice.scrollHeight <= notice.clientHeight ? notice.offsetHeight : 0;
    });
    assert.ok(heightPx, 'Both consent choices must fit at ' + width + 'px in ' + lang);
    console.log(lang, width + 'px, notice height ' + heightPx + 'px');
    await screenshot(page, lang + '-' + width);
    if (width === 390) {
      await page.click('.menu-button');
      await page.click('.main-nav a[href="#proyectos"]');
      assert.equal(new URL(page.url()).hash, '#proyectos');
      assert.equal(await page.$eval('.menu-button', el => el.getAttribute('aria-expanded')), 'false');
      await page.click('.cv-selector summary');
      assert.deepEqual(await page.$$eval('.cv-panel a', links =>
        links.map(link => link.hreflang.slice(0, 2))), [lang, lang, lang]);
      await page.keyboard.press('ArrowDown');
      assert.ok(await page.evaluate(() => document.activeElement.matches('.cv-panel a')));
      await page.keyboard.press('Escape');
      assert.ok(await page.evaluate(() => document.activeElement.matches('.cv-selector summary')));
      await page.click('#privacy-notice [data-privacy-open]');
      await page.waitForSelector('#privacy-details[open]');
      await page.keyboard.press('Escape');
      await page.waitForSelector('#privacy-details:not([open])');
    }
    await inactive(page, tags, 4);
  }
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked'); } });
  });
  await page.reload();
  await inactive(page, tags, 4);
  await page.click('#privacy-notice ' + reject);
  await page.reload();
  await page.waitForSelector('#privacy-notice:not([hidden])');
  await inactive(page, tags, 4);
  await context.close();
  assert.deepEqual([...new Set(problems)].slice(0, 5), []);
  console.log('Expiry, preference changes, URL filtering and mobile layout verified. All requests intercepted.');
} finally {
  await browser.close();
}
