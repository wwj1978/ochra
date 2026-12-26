// `ochra check`: content checks, and with --browser the built site in a real browser.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isPage } from '../integration/audit.mjs';
import { readSite, siteFile } from './site-data.mjs';
import { validate } from './theme.mjs';

const PLACEHOLDERS = ['example.com', 'Your Name', 'What you do, in one sentence', 'A short description used by', 'Project or profile', '"Role"', '"City"', 'What is there'];

/** True when the EXIF data of a JPEG, PNG or WebP file has a GPS block. */
export function hasGps(buffer) {
  // JPEG: "Exif\0\0"; PNG: an eXIf chunk; WebP: an EXIF chunk (4 bytes of size follow).
  const found = [['Exif\0\0', 6], ['eXIf', 4], ['EXIF', 8]]
    .map(([marker, skip]) => { const at = buffer.indexOf(marker, 0, 'latin1'); return at < 0 ? -1 : at + skip; })
    .filter((at) => at >= 0 && /^(II\*\0|MM\0\*)/.test(buffer.toString('latin1', at, at + 4)));
  if (!found.length) return false;
  const tiff = found[0];
  const little = buffer.toString('latin1', tiff, tiff + 2) === 'II';
  const u16 = (o) => (little ? buffer.readUInt16LE(o) : buffer.readUInt16BE(o));
  const u32 = (o) => (little ? buffer.readUInt32LE(o) : buffer.readUInt32BE(o));
  try {
    const ifd = tiff + u32(tiff + 4);
    return Array.from({ length: u16(ifd) }, (_, i) => u16(ifd + 2 + i * 12)).includes(0x8825);
  } catch {
    return false; // truncated or damaged EXIF
  }
}

/** Files named in site.json and pictures that must not be published. Runs in every build. */
export function checkFiles(root, site) {
  const problems = [];
  for (const [key, folder] of [['photo', 'src/assets'], ['logo', 'src/assets'], ['image', 'public']]) {
    if (site[key] && !existsSync(join(root, folder, site[key]))) problems.push(`site.json: ${key}: ${folder}/${site[key]} does not exist`);
  }
  for (const folder of ['src/assets', 'public']) {
    if (!existsSync(join(root, folder))) continue;
    for (const name of readdirSync(join(root, folder))) {
      if (!/\.(jpe?g|png|webp|avif)$/i.test(name)) continue;
      const path = join(root, folder, name);
      if (hasGps(readFileSync(path))) problems.push(`${folder}/${name}: contains a GPS position, remove the metadata`);
      if (statSync(path).size > 3_000_000) problems.push(`${folder}/${name}: larger than 3 MB`);
    }
  }
  return problems;
}

export async function checkContent(root) {
  const { parseSite } = await import('../integration/schema.mjs');
  let raw, site, brand;
  let file = 'src/data/site.json';
  try {
    file = siteFile(root);
    const data = await readSite(root, file);
    raw = JSON.stringify(data, null, 1);
    site = parseSite(data);
  } catch (error) {
    return [`${file}: ${error.message}`];
  }
  try {
    ({ default: brand } = await import(pathToFileURL(join(root, 'brand/brand.mjs'))));
  } catch (error) {
    return [`brand/brand.mjs: ${error.message}`];
  }
  const problems = validate(brand).map((e) => `brand/brand.mjs: ${e}`);
  for (const value of PLACEHOLDERS) if (raw.includes(value)) problems.push(`${file} still has the placeholder ${value}`);
  return [...problems, ...checkFiles(root, site)];
}

/** axe calls text in exactly the background colour "incomplete", not a violation. It is unreadable. */
const unreadable = ({ violations, incomplete }) => [
  ...violations,
  ...incomplete.filter((rule) => rule.nodes.some((node) => node.any.some((check) => check.data?.messageKey === 'equalRatio'))),
];

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };

/** Static server for dist/ that applies the "/*" block of _headers, so the CSP is really enforced. */
function serve(dist) {
  const block = readFileSync(join(dist, '_headers'), 'utf8').match(/^\/\*\n((?:  .+\n)+)/m)?.[1] ?? '';
  const global = Object.fromEntries(block.trim().split('\n').map((l) => l.trim().split(/: (.*)/s).slice(0, 2)));
  delete global['Strict-Transport-Security'];
  if (global['Content-Security-Policy']) global['Content-Security-Policy'] = global['Content-Security-Policy'].replace('; upgrade-insecure-requests', '');
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    const base = resolve(dist, `.${path}`);
    const found = [base, `${base}.html`, join(base, 'index.html')]
      .find((f) => (f === dist || f.startsWith(dist + sep)) && existsSync(f) && statSync(f).isFile());
    const file = found ?? join(dist, '404.html');
    response.writeHead(found ? 200 : 404, { ...global, 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    response.end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

export async function checkBrowser(root) {
  const require = createRequire(join(root, 'package.json'));
  let chromium, AxeBuilder;
  try {
    ({ chromium } = require('playwright'));
    AxeBuilder = require('@axe-core/playwright').default;
  } catch {
    return ['Browser checks need: npm i --no-save playwright @axe-core/playwright && npx playwright install chromium'];
  }
  const dist = resolve(root, 'dist');
  if (!existsSync(join(dist, '_headers'))) return ['Run `npm run build` first'];
  const pages = readdirSync(dist, { recursive: true }).filter(isPage)
    .map((f) => `/${f.split(sep).join('/').replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '')}`);
  const server = await serve(dist);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const problems = new Set();
  try {
    for (const scheme of ['light', 'dark']) {
      for (const width of [320, 390, 768, 1440]) {
        const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, colorScheme: scheme, reducedMotion: 'reduce', bypassCSP: false });
        const page = await context.newPage();
        for (const path of pages) {
          const where = `${path} ${width}px ${scheme}`;
          const log = (message) => {
            if (message.type() === 'error' && /Content Security Policy/.test(message.text())) problems.add(`${where}: CSP violation: ${message.text().slice(0, 160)}`);
          };
          page.on('console', log);
          // Pictures arrive late, as on a slow network, so missing size reservations show up.
          const slow = async (route) => { await new Promise((done) => setTimeout(done, 400)); await route.continue(); };
          await page.route(/\.(jpe?g|png|webp|avif)$/, slow);
          await page.goto(origin + path, { waitUntil: 'load' });
          const shift = await page.evaluate(() => new Promise((done) => {
            let total = 0;
            new PerformanceObserver((list) => list.getEntries().forEach((e) => { total += e.value; })).observe({ type: 'layout-shift', buffered: true });
            setTimeout(() => done(total), 200);
          }));
          await page.unroute(/\.(jpe?g|png|webp|avif)$/, slow);
          if (shift > 0.05) problems.add(`${where}: the layout jumps while loading (CLS ${shift.toFixed(3)})`);
          const found = await page.evaluate(() => {
            const out = [];
            const overflow = document.documentElement.scrollWidth - window.innerWidth;
            if (overflow > 0) out.push(`horizontal overflow of ${overflow}px`);
            // A small box still passes when the area around it reacts too (for example through ::after).
            const [scrolledX, scrolledY] = [window.scrollX, window.scrollY];
            const reaches = (el) => {
              el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
              const box = el.getBoundingClientRect();
              return [[-21, -21], [21, -21], [-21, 21], [21, 21]].every(([x, y]) => {
                const hit = document.elementFromPoint(box.left + box.width / 2 + x, box.top + box.height / 2 + y);
                return hit && el.contains(hit);
              });
            };
            for (const el of document.querySelectorAll('a, button')) {
              const { height, width: w, bottom } = el.getBoundingClientRect();
              // Links inside running text are exempt (WCAG 2.5.8).
              if (el.closest('p') || bottom <= 0 || !w) continue;
              if ((height < 43.5 || w < 43.5) && !reaches(el)) out.push(`target "${el.textContent.trim().slice(0, 30)}" is ${Math.round(w)}x${Math.round(height)}px (needs 44x44)`);
            }
            window.scrollTo({ left: scrolledX, top: scrolledY, behavior: 'instant' });
            // Also catches content cut off by "overflow: hidden", which scrollWidth does not show.
            for (const el of document.querySelectorAll('body *')) {
              const box = el.getBoundingClientRect();
              let scroller = el.parentElement;
              while (scroller && scroller !== document.body && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowX)) scroller = scroller.parentElement;
              if (scroller && scroller !== document.body) continue; // a deliberate horizontal scroller
              if (box.width && box.right > window.innerWidth + 1) { out.push(`<${el.tagName.toLowerCase()}> sticks out on the right`); break; }
            }
            for (const el of document.querySelectorAll('h1, h2, p, a')) {
              const style = getComputedStyle(el);
              if (el.clientWidth <= 1 || el.clientHeight <= 1) continue; // visually hidden on purpose
              if (style.overflow !== 'visible' && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) out.push(`text is cut off in <${el.tagName.toLowerCase()}>`);
            }
            for (const img of document.images) if (img.complete && !img.naturalWidth) out.push(`image does not load: ${img.getAttribute('src')}`);
            const h1 = document.querySelector('h1')?.getBoundingClientRect();
            if (h1 && h1.top > window.innerHeight) out.push('the heading is below the first screen');
            return out;
          });
          found.forEach((message) => problems.add(`${where}: ${message}`));
          page.off('console', log);
        }
        await context.close();
      }
      // Keyboard focus must be visible, and text must stay readable on hover.
      {
        const context = await browser.newContext({ colorScheme: scheme, bypassCSP: true, reducedMotion: 'reduce' });
        const page = await context.newPage();
        for (const path of pages) {
          await page.goto(origin + path);
          const count = await page.evaluate(() => {
            window.look = (el) => { const s = getComputedStyle(el); return [s.backgroundColor, s.color, s.borderColor, s.textDecorationLine, s.textDecorationThickness].join('|'); };
            const all = [...document.querySelectorAll('a[href], button, input, select, textarea')];
            all.forEach((el) => { el.dataset.look = window.look(el); });
            return all.length;
          });
          for (let i = 0; i < count; i++) {
            await page.keyboard.press('Tab');
            const hidden = await page.evaluate(() => {
              const el = document.activeElement;
              if (!el || el === document.body) return undefined;
              const style = getComputedStyle(el);
              // An outline in the colour of the page is as good as none.
              let holder = el.parentElement;
              while (holder && getComputedStyle(holder).backgroundColor === 'rgba(0, 0, 0, 0)') holder = holder.parentElement;
              const behind = holder ? getComputedStyle(holder).backgroundColor : 'rgb(255, 255, 255)';
              const ring = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0 && style.outlineColor !== behind;
              const changed = style.boxShadow !== 'none' || window.look(el) !== el.dataset.look;
              return ring || changed ? undefined : el.textContent.trim().slice(0, 30);
            });
            if (hidden !== undefined) problems.add(`${path} ${scheme}: no visible focus on "${hidden}"`);
          }
          // The skip link is only on screen while focused, so it is measured that way.
          const skip = page.locator('.skip-link').first();
          if (await skip.count()) {
            await skip.focus();
            const result = await new AxeBuilder({ page }).include('.skip-link').withRules(['color-contrast']).analyze();
            unreadable(result).forEach((v) => problems.add(`${path} ${scheme} skip link: axe ${v.id}: ${v.help}`));
            await skip.blur();
          }
          for (const target of await page.locator('a[href]:not(.skip-link), button').all()) {
            if (!await target.isVisible()) continue;
            await target.hover();
            const result = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
            unreadable(result).forEach((v) => problems.add(`${path} ${scheme} on hover: axe ${v.id}: ${v.help}`));
          }
        }
        await context.close();
      }
      // axe injects a script, which needs the CSP bypassed.
      const context = await browser.newContext({ colorScheme: scheme, bypassCSP: true });
      const page = await context.newPage();
      for (const path of pages) {
        await page.goto(origin + path);
        const { violations } = await new AxeBuilder({ page }).analyze();
        violations.forEach((v) => problems.add(`${path} ${scheme}: axe ${v.id}: ${v.help}`));
      }
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  return [...problems];
}
