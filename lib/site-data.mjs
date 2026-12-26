// The site's data: src/data/site.json, or src/data/site.mjs when it is built from the site's own content.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SITE_FILES = ['src/data/site.json', 'src/data/site.mjs'];

/** The one data file of the site. Having both would leave one of them silently ignored. */
export function siteFile(root) {
  const found = SITE_FILES.filter((file) => existsSync(join(root, file)));
  if (found.length > 1) throw new Error(`keep only one of ${SITE_FILES.join(' and ')}`);
  return found[0] ?? SITE_FILES[0];
}

export async function readSite(root, file = siteFile(root)) {
  const path = join(root, file);
  if (!file.endsWith('.mjs')) return JSON.parse(readFileSync(path, 'utf8'));
  // The query makes a restarted dev server read the module again.
  const { default: data } = await import(`${pathToFileURL(path)}?t=${Date.now()}`);
  return data;
}
