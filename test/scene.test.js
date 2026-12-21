import assert from 'node:assert/strict';
import { test } from 'node:test';
import { strToU8, zipSync } from 'fflate';
import handler from '../api/scene.js';

const archive = (fichiers, etag) => new Response(zipSync(Object.fromEntries(
  Object.entries(fichiers).map(([nom, contenu]) => [
    `publictest_true-main/contributions/${nom}`, strToU8(contenu),
  ]),
)), { headers: { etag } });

async function lit(ifNoneMatch) {
  const res = {
    headers: {},
    setHeader(cle, valeur) { this.headers[cle] = valeur; },
    status(code) { this.code = code; return this; },
    end() {},
    json(body) { this.body = body; },
  };
  await handler({ method: 'GET', headers: { 'if-none-match': ifNoneMatch } }, res);
  return res;
}

test('la scène actualise les contributions de main sans index ni mélange de versions', async (t) => {
  const fichiers = {
    'masquees.json': '["cachee"]',
    'cachee.html': '<b>masquée</b>',
    'ancien.html': '<b>ancien</b>',
    'index.json': '[{"slug":"ancien-index"}]',
  };
  const fetch = t.mock.method(globalThis, 'fetch', async () => archive(fichiers, '"avant"'));
  const avant = await lit();
  assert.equal(avant.code, 200);
  assert.deepEqual(avant.body.map((c) => c.slug), ['ancien']);

  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 304 }));
  assert.equal((await lit('"avant"')).code, 304);
  assert.equal(fetch.mock.calls[1].arguments[1].headers['If-None-Match'], '"avant"');

  fetch.mock.mockImplementationOnce(async () => archive({
    'nouveau.html': '<b>nouveau</b>',
  }, '"invalide"'));
  const invalide = await lit('"avant"');
  assert.equal(invalide.code, 503);
  assert.equal(invalide.headers['Cache-Control'], 'no-store');

  fetch.mock.mockImplementationOnce(async () => archive({
    ...fichiers,
    'masquees.json': '["cachee","ancien"]',
    'nouveau.html': '<b>nouveau</b>',
    'nouveau.css': 'b { color: red; }',
    'nouveau.json': '{"supersedes":["ancien"],"buildsOn":["ancien"]}',
  }, '"apres"'));
  const apres = await lit('"avant"');
  assert.equal(apres.code, 200);
  assert.equal(apres.headers.ETag, '"apres"');
  assert.deepEqual(apres.body.map((c) => c.slug), ['nouveau']);
  assert.equal(apres.body[0].html, '<b>nouveau</b>');
  assert.equal(apres.body[0].css, 'b { color: red; }');
  assert.deepEqual(apres.body[0].supersedes, ['ancien']);
  assert.deepEqual(apres.body[0].buildsOn, ['ancien']);
  assert.ok(fetch.mock.calls.every(({ arguments: [url] }) => url.endsWith('/refs/heads/main')));
});
