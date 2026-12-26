import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkFiles } from '../lib/check.mjs';
import { readSite, siteFile } from '../lib/site-data.mjs';
import { colour, generate } from '../lib/theme.mjs';
import { auditDirectory } from './audit.mjs';
import { headers } from './headers.mjs';
import { parseSite } from './schema.mjs';

const PAGES = {
  home: [['/', 'index.astro'], ['/[lang]', '[lang]/index.astro']],
  notFound: [['/404', '404.astro'], ['/[lang]/404', '[lang]/404.astro']],
  sitemap: [['/sitemap.xml', 'sitemap.xml.ts']],
  robots: [['/robots.txt', 'robots.txt.ts']],
  llms: [['/llms.txt', 'llms.txt.ts']],
  vcard: [['/[card].vcf', '[card].vcf.ts']],
};
const COMPONENTS = ['Head', 'HeadExtra', 'Header', 'Home', 'NotFound', 'Footer'];
const own = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

// Icons found in public/, in the order a browser should read them: the last suitable one wins.
const ICONS = [
  ['favicon.ico', { rel: 'icon', href: '/favicon.ico', sizes: 'any' }],
  ['favicon-32.png', { rel: 'icon', href: '/favicon-32.png', type: 'image/png', sizes: '32x32' }],
  ['favicon.svg', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
  ['apple-touch-icon.png', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }],
];

// Font files per family used by a brand; unused families are not shipped.
const FONTS = {
  '--ochra-family-grotesk': '@fontsource-variable/bricolage-grotesque/wght.css',
  '--ochra-family-serif': '@fontsource-variable/newsreader/opsz.css',
  '--ochra-family-mono': '@fontsource/ibm-plex-mono/500.css',
};

/** Browser chrome colours: what the page will really look like. */
function appearance(brand, site) {
  const base = site.theme === 'system' ? brand.defaultMode ?? 'light' : site.theme;
  // A light brand with the system theme follows the visitor; anything else is fixed.
  const follows = site.theme === 'system' && base === 'light';
  const background = (mode) => colour(brand, brand[mode].bg);
  return follows ? { scheme: 'light dark', light: background('light'), dark: background('dark') } : { scheme: base, only: background(base) };
}

/** A copy for the contact card: turned upright, 480px at most, without metadata. */
async function smallJpeg(file) {
  const { default: sharp } = await import('sharp');
  const data = await sharp(file).rotate().resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 78 }).toBuffer();
  return data.toString('base64');
}

/** Modules generated from the site's own files. */
function virtualModules(root, brand, styles, site, enabled, urls, components, ownHomes, cardPhoto) {
  const icons = ICONS.filter(([file]) => file === 'favicon.svg' || existsSync(join(root, 'public', file))).map(([, tag]) => tag);
  const fonts = Object.entries(FONTS)
    .filter(([family]) => family.endsWith('mono') || Object.values(brand.type ?? {}).some((v) => String(v).includes(family)))
    .map(([, file]) => `import ${JSON.stringify(fileURLToPath(import.meta.resolve(file)))};`);
  const siteCss = join(root, 'src/styles/site.css');
  const modules = {
    'virtual:ochra/site': `export default ${JSON.stringify(site)};\nexport const brandName = ${JSON.stringify(brand.name)};\nexport const enabled = ${JSON.stringify(enabled)};\nexport const urls = ${JSON.stringify(urls)};\nexport const ownHomes = ${JSON.stringify(ownHomes ?? null)};\nexport const icons = ${JSON.stringify(icons)};\nexport const appearance = ${JSON.stringify(appearance(brand, site))};`,
    'virtual:ochra/styles': [
      ...fonts,
      `import ${JSON.stringify(own('system/ochra.css'))};`,
      `import ${JSON.stringify(own('system/layout.css'))};`,
      `import 'virtual:ochra/brand.css';`,
      existsSync(siteCss) ? `import ${JSON.stringify(siteCss)};` : '',
    ].join('\n'),
    'virtual:ochra/brand.css': styles,
    'virtual:ochra/card-photo': `export default ${JSON.stringify(cardPhoto)};`,
  };
  for (const name of COMPONENTS) {
    const file = components[name] ? join(root, components[name]) : own(`components/${name}.astro`);
    if (!existsSync(file)) throw new Error(`ochra({ components.${name} }): ${file} does not exist`);
    modules[`virtual:ochra/components/${name}`] = `export { default } from ${JSON.stringify(file)};`;
  }
  return {
    name: 'ochra:virtual',
    resolveId: (id) => (id in modules ? `\0${id}` : undefined),
    load: (id) => (id.startsWith('\0virtual:ochra/') ? modules[id.slice(1)] : undefined),
  };
}

/**
 * @param {{ pages?: Record<string, boolean>, components?: Record<string, string>, csp?: Record<string, string[]> }} [options]
 */
export default function ochra(options = {}) {
  const { pages = {}, components = {}, csp = {}, urls = 'clean', homeLanguages: ownHomes, ...unknown } = options;
  if (Object.keys(unknown).length) throw new Error(`ochra(): unknown option "${Object.keys(unknown).join(', ')}". Use: pages, components, csp, urls, homeLanguages`);
  if (!['clean', 'directory'].includes(urls)) throw new Error('ochra({ urls }): use "clean" (/about) or "directory" (/about/)');
  const wanted = Object.fromEntries(Object.keys(PAGES).map((name) => [name, pages[name] !== false]));
  let enabled = wanted;
  for (const [given, allowed] of [[pages, Object.keys(PAGES)], [components, COMPONENTS]]) {
    for (const key of Object.keys(given)) if (!allowed.includes(key)) throw new Error(`ochra(): unknown option "${key}". Use: ${allowed.join(', ')}`);
  }
  if (ownHomes && (wanted.home || !Array.isArray(ownHomes))) throw new Error('ochra({ homeLanguages }): a list of the languages your own home pages cover; only with pages: { home: false }');
  let root;
  let languages = [];
  let index = true;
  let cardName = 'contact';
  let command;
  // In a build, print what is wrong and stop; a stack trace only hides the message.
  const guard = async (logger, work) => {
    try {
      return await work();
    } catch (error) {
      if (command !== 'build') throw error;
      logger.error(error.message);
      process.exit(1);
    }
  };
  return {
    name: 'ochra',
    hooks: {
      'astro:config:setup': async ({ command: current, config, injectRoute, updateConfig, addWatchFile, logger }) => {
        command = current;
        root = fileURLToPath(config.root);
        const brandFile = join(root, 'brand/brand.mjs');
        const named = (file, work) => Promise.resolve().then(work).catch((error) => { throw new Error(`${file}: ${error.message}`); });
        const { data, site, brand, styles, cardPhoto } = await guard(logger, async () => {
          const data = siteFile(root);
          const site = await named(data, async () => parseSite(await readSite(root, data)));
          const { default: brand } = await named('brand/brand.mjs', () => import(`${pathToFileURL(brandFile)}?t=${Date.now()}`));
          const styles = await named('brand/brand.mjs', () => generate(brand));
          const problems = checkFiles(root, site);
          if (problems.length) throw new Error(problems.join('\n  '));
          if (ownHomes && (!ownHomes.includes(site.languages[0]) || ownHomes.some((lang) => !site.languages.includes(lang)))) {
            throw new Error(`ochra({ homeLanguages }): use languages from site.json, including "${site.languages[0]}"`);
          }
          const cardPhoto = site.vcard && site.card.photo ? await named(`site.json: card.photo "${site.card.photo}"`, () => smallJpeg(join(root, 'src/assets', site.card.photo))) : '';
          return { data, site, brand, styles, cardPhoto };
        });
        // A site that asks not to be indexed gets no sitemap.
        enabled = { ...wanted, sitemap: wanted.sitemap && site.index };
        languages = site.languages;
        index = site.index;
        cardName = site.card.fileName;
        addWatchFile(join(root, data));
        addWatchFile(brandFile);

        for (const [name, routes] of Object.entries(PAGES)) {
          if (!enabled[name]) continue;
          for (const [pattern, file] of routes) injectRoute({ pattern, entrypoint: own(`pages/${file}`), prerender: true });
        }
        updateConfig({
          site: site.url,
          // clean: /en and en.html; directory: /en/ and en/index.html. Printed addresses must not change.
          trailingSlash: urls === 'directory' ? 'always' : 'never',
          build: { format: urls === 'directory' ? 'directory' : 'preserve', inlineStylesheets: 'never' },
          vite: {
            plugins: [virtualModules(root, brand, styles, site, enabled, urls, components, ownHomes && site.languages.filter((l) => ownHomes.includes(l)), cardPhoto)],
            build: { assetsInlineLimit: 0 },
            ssr: { noExternal: ['@wwj1978/ochra'] },
          },
        });
      },
      'astro:build:done': async ({ dir, logger }) => {
        await guard(logger, () => {
          const out = fileURLToPath(dir);
          // Cloudflare Pages looks for <lang>/404.html, not <lang>/404/index.html.
          for (const lang of languages) {
            const nested = join(out, lang, '404', 'index.html');
            if (existsSync(nested)) renameSync(nested, join(out, lang, '404.html'));
          }
          for (const lang of ownHomes ?? []) {
            const path = lang === languages[0] ? '' : lang;
            if (![join(path, 'index.html'), `${path}.html`].some((file) => existsSync(join(out, file)))) {
              throw new Error(`ochra({ homeLanguages }): there is no home page for "${lang}"`);
            }
          }
          const ownHeaders = join(root, 'public/_headers');
          writeFileSync(join(out, '_headers'), headers(csp, existsSync(ownHeaders) ? readFileSync(ownHeaders, 'utf8') : '', enabled, index, cardName));
          auditDirectory(out, (message) => logger.warn(message));
        });
      },
    },
  };
}
