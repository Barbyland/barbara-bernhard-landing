// Replay the real Google tag against dist. Never forward browser traffic.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import puppeteer from 'puppeteer';
import { measurementId } from '../i18n/publish.mjs';

const origin = 'https://barbara-bernhard.netlify.app';
const id = measurementId({ NETLIFY: 'true', CONTEXT: 'production' });
const loader = 'https://www.googletagmanager.com/gtag/js?id=' + id;
const tag = readFileSync(process.argv[2]);
console.log('gtag.js SHA-256', createHash('sha256').update(tag).digest('hex'));
const browser = await puppeteer.launch({ args: [
  '--disable-background-networking', '--disable-quic',
  '--proxy-server=http://127.0.0.1:1', '--host-resolver-rules=MAP * ~NOTFOUND'
] });

async function verify(language) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const path = language === 'es' ? '/' : '/en/';
  const canonical = origin + path;
  const events = [];
  const errors = [];
  let loads = 0;
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url());
    const respond = (contentType, body) => request.respond({ status: 200, contentType, body });
    if (url.href === loader) {
      loads++;
      return respond('text/javascript', tag);
    }
    if (url.origin === origin) {
      if (url.pathname === path) {
        const html = readFileSync('dist' + path + 'index.html', 'utf8');
        return respond('text/html; charset=utf-8', html.replace(/data-measurement-id="[^"]*"/,
          'data-measurement-id="' + id + '"'));
      }
      if (['/analytics.js', '/script.js', '/styles.css'].includes(url.pathname)) {
        return respond(url.pathname.endsWith('.css') ? 'text/css' : 'text/javascript',
          readFileSync('dist' + url.pathname));
      }
    }
    if (url.pathname.endsWith('/collect') && request.method() !== 'OPTIONS') {
      // A single POST can carry several events with shared query parameters.
      const lines = (request.postData() || '').split(/\r?\n/).filter(Boolean);
      for (const line of lines.length ? lines : ['']) {
        const fields = Object.fromEntries([...url.searchParams, ...new URLSearchParams(line)]);
        if (fields.tid === id) events.push(fields);
      }
    }
    return request.respond({ status: 204, headers: {
      'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true'
    } });
  });

  const query = '?utm_source=linkedin&utm_medium=social&utm_campaign=portfolio&probe=private-marker';
  await page.goto(canonical + query + '#private-marker', { referer: 'https://www.linkedin.com/private-marker' });
  assert.equal(loads, 0);
  assert.equal(events.length, 0);
  await Promise.all([
    page.waitForResponse(loader),
    page.click('#privacy-notice [data-consent="granted"]')
  ]);
  // Leave time for the delayed manual hit and batched transport, even after the first view.
  await wait(10500);
  await page.evaluate(() => {
    document.addEventListener('click', event => event.preventDefault(), true);
    for (const link of document.querySelectorAll('a[download]')) link.click();
  });
  await wait(7000);
  const views = events.filter(e => e.en === 'page_view');
  const downloads = events.filter(e => e.en === 'cv_download_click');
  console.log(language, 'loaders', loads, 'views', views.length, 'languages',
    views.map(e => e['ep.site_language'] || 'missing'), 'CV clicks', downloads.length,
    'filtered', events.every(e => e.dl === canonical && !JSON.stringify(e).includes('private-marker')));
  assert.deepEqual(errors, []);
  assert.equal(loads, 1);
  assert.equal(views.length, 1, 'Expected one page_view per load');
  assert.equal(views[0].cs, 'linkedin');
  assert.equal(views[0].cm, 'social');
  assert.equal(views[0].cn, 'portfolio');
  assert.equal(views[0].dr, 'https://www.linkedin.com/');
  for (const event of [...views, ...downloads]) {
    assert.equal(event['ep.site_language'], language);
    assert.equal(event.dl, canonical);
    assert.ok(!JSON.stringify(event).includes('private-marker'));
  }
  assert.equal(downloads.length, 9);
  for (const placement of ['header', 'profiles', 'contact']) {
    for (const profile of ['traveltech', 'qa', 'business_analysis']) {
      assert.equal(downloads.filter(e => e['ep.placement'] === placement &&
        e['ep.cv_profile'] === profile && e['ep.cv_language'] === language).length, 1);
    }
  }
}

try {
  for (const result of await Promise.allSettled(['es', 'en'].map(verify))) {
    if (result.status === 'rejected') {
      console.error(result.reason);
      process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
}
