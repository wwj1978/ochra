// Checks the built HTML. Errors stop the build, so a broken page is never deployed.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'parse5';

function* walk(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* walk(child);
}
const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value;
const text = (node) => [...walk(node)].map((n) => (n.nodeName === '#text' ? n.value : n.nodeName === 'img' ? attr(n, 'alt') ?? '' : '')).join('').trim();

export function auditHtml(html) {
  const errors = [];
  const warnings = [];
  const nodes = [...walk(parse(html))];
  const all = (tag) => nodes.filter((n) => n.nodeName === tag);
  const meta = (key, value) => all('meta').find((n) => attr(n, key) === value);
  const noindex = attr(meta('name', 'robots') ?? {}, 'content')?.includes('noindex');

  if (!attr(all('html')[0] ?? {}, 'lang')) errors.push('<html> has no lang');
  const title = all('title')[0] ? text(all('title')[0]) : '';
  if (!title) errors.push('empty <title>');
  else if (title.length > 65) warnings.push(`title has ${title.length} characters (aim for 65 or fewer)`);
  const description = attr(meta('name', 'description') ?? {}, 'content') ?? '';
  if (!description) errors.push('no meta description');
  else if (!noindex && (description.length < 50 || description.length > 160)) warnings.push(`description has ${description.length} characters (aim for 50-160)`);
  if (!meta('name', 'viewport')) errors.push('no viewport meta');
  if (all('h1').length !== 1) errors.push(`expected one <h1>, found ${all('h1').length}`);
  if (all('main').length !== 1) errors.push('expected one <main>');
  if (!noindex && !all('link').some((n) => attr(n, 'rel') === 'canonical')) errors.push('no canonical link');
  if (!noindex && !meta('property', 'og:image')) warnings.push('no og:image: set "image" in site.json (1200x630 file in public/)');
  for (const img of all('img')) if (attr(img, 'alt') === undefined) errors.push('image without alt');
  for (const node of [...all('a'), ...all('button')]) {
    if (!text(node) && !attr(node, 'aria-label')) errors.push(`<${node.nodeName}> without accessible text`);
  }
  const ids = nodes.map((n) => attr(n, 'id')).filter(Boolean);
  if (new Set(ids).size !== ids.length) errors.push('duplicate id');
  if (all('script').some((n) => !attr(n, 'src') && attr(n, 'type') !== 'application/ld+json')) errors.push('inline script (blocked by the CSP)');
  if (all('style').length || nodes.some((n) => attr(n, 'style') !== undefined)) errors.push('inline style (blocked by the CSP)');
  return { errors, warnings };
}

/** Search engine ownership files are copied from public/ as they are; they are not pages. */
export const isPage = (file) => file.endsWith('.html') && !/(^|[\\/])(google|yandex_)[0-9a-f]{16}\.html$/.test(file);

export function auditDirectory(dir, log) {
  const failed = [];
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !isPage(entry.name)) continue;
    const file = join(entry.parentPath, entry.name);
    const { errors, warnings } = auditHtml(readFileSync(file, 'utf8'));
    for (const warning of warnings) log(`${relative(dir, file)}: ${warning}`);
    failed.push(...errors.map((error) => `${relative(dir, file)}: ${error}`));
  }
  if (failed.length) throw new Error(`Ochra audit failed:\n  ${failed.join('\n  ')}`);
}
