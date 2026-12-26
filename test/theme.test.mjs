import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { COLOR_ROLES, contrast, generate, validate } from '../lib/theme.mjs';
import starter from '../brands/starter.mjs';

const clone = () => structuredClone(starter);

test('contrast matches the WCAG extremes', () => {
  assert.equal(contrast('#000000', '#ffffff').toFixed(0), '21');
  assert.equal(contrast('#777777', '#777777'), 1);
});

test('starter and template brands are valid', async () => {
  assert.deepEqual(validate(starter), []);
  assert.deepEqual(validate((await import('../template/brand/brand.mjs')).default), []);
});

test('committed starter.css matches the generator', () => {
  assert.equal(readFileSync(new URL('../brands/starter.css', import.meta.url), 'utf8'), generate(starter));
});

test('every role is emitted', () => {
  const css = generate(starter);
  for (const role of COLOR_ROLES) assert.match(css, new RegExp(`--ds-${role}: #[0-9a-f]{6};`));
});

test('low contrast is rejected', () => {
  const brand = clone();
  brand.light.fg = 'grey-300';
  assert.throws(() => generate(brand), /fg on bg/);
});

test('missing roles and unknown colours are rejected', () => {
  const brand = clone();
  delete brand.dark.focus;
  brand.light.bg = 'constructor';
  assert.equal(validate(brand).length, 2);
});

test('CSS injection through names and tokens is rejected', () => {
  for (const change of [
    (b) => { b.name = 'x"]{}'; },
    (b) => { b.shape.radius = '0; } body { display: none'; },
    (b) => { b.type['font-text'] = 'serif /*'; },
    (b) => { b.shape.unknown = '1px'; },
  ]) {
    const brand = clone();
    change(brand);
    assert.ok(validate(brand).length > 0);
  }
});

test('dark-first brands do not follow the system setting', () => {
  const css = generate({ ...clone(), defaultMode: 'dark' });
  assert.doesNotMatch(css, /prefers-color-scheme/);
  assert.match(css, /data-theme="light"/);
});
