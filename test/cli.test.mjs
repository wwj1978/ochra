import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bin = fileURLToPath(new URL('../bin/ochra.mjs', import.meta.url));
const run = (...args) => execFileSync(process.execPath, [bin, ...args], { stdio: 'pipe' }).toString();
const temp = () => mkdtempSync(join(tmpdir(), 'ochra-'));

test('init creates a site pinned to the release', () => {
  const dir = temp();
  run('init', dir);
  const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  assert.match(manifest.dependencies['@wwj1978/ochra'], /refs\/tags\/v.+\.tar\.gz$/);
  assert.ok(existsSync(join(dir, '.gitignore')));
  assert.ok(!existsSync(join(dir, '_gitignore')));
});

test('init copies no system files', () => {
  const dir = temp();
  run('init', dir);
  assert.deepEqual(readdirSync(dir, { recursive: true }).filter((name) => /(^|\/)(\._|\.DS_Store)/.test(name)), []);
});

test('init never overwrites', () => {
  const dir = temp();
  writeFileSync(join(dir, 'AGENTS.md'), 'mine');
  assert.throws(() => run('init', dir), /already exist/);
  assert.equal(readFileSync(join(dir, 'AGENTS.md'), 'utf8'), 'mine');
  assert.ok(!existsSync(join(dir, 'package.json')));
});

test('init keeps the files of a new repository and merges .gitignore', () => {
  const dir = temp();
  writeFileSync(join(dir, 'README.md'), 'mine');
  writeFileSync(join(dir, '.gitignore'), 'custom');
  run('init', dir);
  assert.equal(readFileSync(join(dir, 'README.md'), 'utf8'), 'mine');
  const ignore = readFileSync(join(dir, '.gitignore'), 'utf8').split('\n');
  assert.ok(ignore.includes('custom') && ignore.includes('node_modules/') && ignore.includes('.env'));
});
