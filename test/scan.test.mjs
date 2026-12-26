import assert from 'node:assert/strict';
import test from 'node:test';
import { scanText } from './scan.mjs';

// Samples are assembled here so that this file itself stays clean.
const x = 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6';
const samples = [
  `API_KEY=${x}`, `"password": "${x}"`, `CLOUDFLARE_API_TOKEN=${x}`, `client_secret: ${x}`,
  `ghp_${x}`, `AKIA${'A'.repeat(16)}`, ['https://user', 'pw@host.test/'].join(':'),
  ['someone', 'mail.co.uk'].join('@'), ['', 'home', 'jan', 'x'].join('/'),
];

test('finds common secrets and personal data', () => {
  for (const sample of samples) assert.notDeepEqual(scanText(sample), [], sample);
});

test('leaves ordinary text alone', () => {
  for (const text of ['hello@example.com', 'token: the design token', '"@wwj1978/ochra": "1.0.0"', 'secret: ${{ secrets.X }}']) {
    assert.deepEqual(scanText(text), [], text);
  }
});
