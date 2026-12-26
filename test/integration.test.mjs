import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { auditHtml } from '../integration/audit.mjs';
import { headers } from '../integration/headers.mjs';
import { isPage } from '../integration/audit.mjs';
import { vcard } from '../lib/vcard.mjs';
import { hasGps } from '../lib/check.mjs';

const page = (body, head = '') => `<!doctype html><html lang="en"><head><meta name="viewport" content="x"><title>T</title>
<meta name="description" content="${'d'.repeat(60)}"><link rel="canonical" href="/">${head}</head><body><main>${body}</main></body></html>`;

test('audit accepts a correct page', () => assert.deepEqual(auditHtml(page('<h1>A</h1>')).errors, []));

test('audit finds broken markup', () => {
  const { errors } = auditHtml(page('<h1>A</h1><h1>B</h1><img src="x"><a href="/"></a><p style="color:red">x</p><script>1</script>'));
  assert.equal(errors.length, 5, errors.join('; '));
});

test('headers: no unsafe-inline, extra sources are added, injection is refused', () => {
  assert.doesNotMatch(headers(), /unsafe-inline/);
  assert.match(headers({ 'frame-src': ['https://video.example.com'] }), /frame-src 'self' https:\/\/video\.example\.com/);
  assert.throws(() => headers({ 'img-src': ['x; script-src *'] }));
});

test('GPS detection tolerates files without EXIF', () => {
  assert.equal(hasGps(Buffer.from('not a picture')), false);
  assert.equal(hasGps(Buffer.from('Exif\0\0II*\0\x08\0\0\0\x01\0\x25\x88\0\0\0\0\0\0\0\0\0\0', 'latin1')), true);
});

test('no page or component hard-codes a colour', () => {
  for (const file of ['system/components.css', 'system/layout.css']) {
    assert.doesNotMatch(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), /#[0-9a-f]{3,8}\b|rgb\(/i, file);
  }
});

test('verification files of search engines are not audited as pages', () => {
  assert.equal(isPage('google0123456789abcdef.html'), false);
  assert.equal(isPage('google.html'), true);
  assert.equal(isPage('index.html'), true);
});

test('vCard: values cannot add lines, long lines are folded', () => {
  const card = vcard({ name: 'Ann Lee', note: 'a\r\nEND:VCARD', urls: [{ label: 'x', url: 'https://a.example/\r\nBAD:1' }], city: 'ż'.repeat(80) });
  const lines = card.split('\r\n');
  assert.ok(!lines.some((l) => l.startsWith('BAD')), card);
  assert.equal(lines.filter((l) => l === 'END:VCARD').length, 1);
  assert.ok(lines.every((l) => Buffer.byteLength(l) <= 75));
});
