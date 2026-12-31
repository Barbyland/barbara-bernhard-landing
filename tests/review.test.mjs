import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const bytes = path => readFileSync(new URL(path, import.meta.url));
const hashes = JSON.parse(bytes('cv-sha256.json'));
const profiles = { qa: 'QA', traveltech: 'TravelTech', business_analysis: 'Business_Analyst' };
const documents = ['teclab', 'colacion-um', 'bachiller', 'automation', 'badge-automation',
  'power-bi', 'testing', 'badge-testing', 'ia-teclab', 'python', 'auxiliar', 'javascript',
  'web', 'ia-emprendedores', 'meta-ads', 'workshop'];

for (const language of ['ES', 'EN']) {
  const html = bytes('../dist/' + (language === 'ES' ? '' : 'en/') + 'index.html').toString();
  test(language + ' — CV links match the supplied source hashes', () => {
    assert.equal(Object.keys(hashes).length, 6);
    for (const [profile, slug] of Object.entries(profiles)) {
      const file = 'Barbara_Bernhard_CV_' + slug + '_' + language + '_2026_Actualizado.pdf';
      const links = html.matchAll(/<a href="[^"]*assets\/([^"]+)" download data-profile="([^"]+)"/g);
      assert.deepEqual([...links].filter(m => m[2] === profile).map(m => m[1]), [file]);
      assert.equal(createHash('sha256').update(bytes('../dist/assets/' + file)).digest('hex'), hashes[file]);
    }
  });

  test(language + ' — education gallery uses flattened, metadata-free WebP files', () => {
    const section = html.split('id="formacion"')[1].split('id="idiomas"')[0];
    const links = [...section.matchAll(/href="[^"]*assets\/([\w-]+)\.webp"/g)];
    assert.deepEqual(links.map(m => m[1]), documents);
    for (const name of documents) {
      const data = bytes('../dist/assets/' + name + '.webp');
      assert.equal(data.toString('ascii', 0, 4), 'RIFF');
      assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8 ');
      assert.equal(data.readUInt32LE(4) + 8, data.length);
      assert.equal(data.readUInt32LE(16) + 20, data.length);
    }
  });

  test(language + ' — Digital Match has public links and qualified results', () => {
    const card = html.split('id="digital-match"')[1].split('</article>')[0];
    for (const value of ['https://digital-match-barby.lovable.app/', 'https://barbydigital.com.ar/labs',
      'digital-match.webp', 'Product Creator &amp; Functional Lead', '57', 'Vitest', '2026-12']) {
      assert.ok(card.includes(value), value);
    }
    assert.doesNotMatch(html, /digital-match-qa/);
  });
}
