#!/usr/bin/env node
import { appendFileSync, copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { generate, validate } from '../lib/theme.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const releaseUrl = `https://github.com/wwj1978/ochra/archive/refs/tags/v${pkg.version}.tar.gz`;
// npm drops .gitignore from packages, so the template stores it under another name.
const RENAME = { _gitignore: '.gitignore' };
const KEEP = ['README.md', '.gitignore', '.editorconfig'];

const USAGE = `ochra ${pkg.version}

  ochra init [dir] [--spec <dependency>]     create a new site (never overwrites files)
  ochra brand <brand.mjs> [--out <file.css>] generate brand CSS
  ochra brand <brand.mjs> --check            validate contrast only
  ochra check [--browser]                    check content; with --browser also the built site`;

const fail = (message) => { console.error(message); process.exit(1); };

const files = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && !/^(\._|\.DS_Store$|Thumbs\.db$)/.test(entry.name))
  .map((entry) => relative(dir, join(entry.parentPath, entry.name)));

function mergeIgnore(from, to) {
  const current = readFileSync(to, 'utf8');
  const lines = new Set(current.split(/\r?\n/));
  const missing = readFileSync(from, 'utf8').split('\n').filter((line) => line && !lines.has(line));
  if (missing.length) appendFileSync(to, `${current.endsWith('\n') ? '' : '\n'}${missing.join('\n')}\n`);
}

function init(target, spec) {
  const template = join(root, 'template');
  const plan = files(template).map((from) => [from, RENAME[from] ?? from]);
  // A freshly created repository often has these already: keep them.
  // lstat also sees dangling links; writing through a link could leave the target directory.
  const stat = (name) => lstatSync(join(target, name), { throwIfNoEntry: false });
  const present = (name) => Boolean(stat(name));
  const parts = (name) => name.split('/').map((_, i, all) => all.slice(0, i + 1).join('/'));
  const links = plan.flatMap(([, to]) => parts(to)).filter((name) => stat(name)?.isSymbolicLink());
  if (links.length) fail(`Nothing written. Symbolic links in the way:\n  ${[...new Set(links)].join('\n  ')}`);
  const kept = plan.map(([, to]) => to).filter((to) => KEEP.includes(to) && present(to));
  const clashes = plan.map(([, to]) => to).filter((to) => !KEEP.includes(to) && present(to));
  if (clashes.length) fail(`Nothing written. These files already exist:\n  ${clashes.join('\n  ')}`);

  mkdirSync(target, { recursive: true });
  for (const [from, to] of plan) {
    if (kept.includes(to)) continue;
    mkdirSync(dirname(join(target, to)), { recursive: true });
    copyFileSync(join(template, from), join(target, to));
  }
  if (kept.includes('.gitignore')) mergeIgnore(join(template, '_gitignore'), join(target, '.gitignore'));
  const manifest = join(target, 'package.json');
  const data = JSON.parse(readFileSync(manifest, 'utf8'));
  data.dependencies[pkg.name] = spec ?? releaseUrl;
  writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`Created ${plan.length - kept.length} files in ${target}`);
  if (kept.length) console.log(`Kept your ${kept.join(', ')} (.gitignore entries are merged).`);
  console.log('Next: npm install && npm run build');
}

async function brand(source, { out, check }) {
  if (!source) fail(USAGE);
  const { default: definition } = await import(pathToFileURL(resolve(source)));
  const errors = validate(definition);
  if (errors.length) fail(`Brand is not valid, nothing written:\n  ${errors.join('\n  ')}`);
  if (check) return console.log(`${definition.name}: contrast OK`);
  const target = resolve(out ?? source.replace(/\.mjs$/, '.css'));
  if (target === resolve(source)) fail('The output would overwrite the brand file. Pass --out.');
  writeFileSync(target, generate(definition));
  console.log(`Written ${target}`);
}

async function check({ browser }) {
  const { checkContent, checkBrowser } = await import('../lib/check.mjs');
  const root = process.cwd();
  const problems = await checkContent(root);
  if (browser) problems.push(...await checkBrowser(root));
  if (problems.length) fail(`Not ready to publish:\n  ${problems.join('\n  ')}`);
  console.log('ochra check: passed');
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { spec: { type: 'string' }, out: { type: 'string' }, check: { type: 'boolean' }, browser: { type: 'boolean' } },
});
const [command, argument] = positionals;
if (command === 'init') init(resolve(argument ?? '.'), values.spec);
else if (command === 'brand') await brand(argument, values);
else if (command === 'check') await check(values);
else fail(USAGE);
