// Packs Ochra, creates a site from the template and builds it, as a user would.
// With OCHRA_BROWSER=1 (and Playwright reachable) it also runs `ochra check --browser`.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'ochra-e2e-'));
const site = join(temp, 'site');
const run = (cwd, command, ...args) => execFileSync(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
const fails = (pattern, ...args) => assert.throws(() => run(site, ...args), (e) => pattern.test(`${e.stdout}${e.stderr}`), String(pattern));
const read = (path) => readFileSync(join(site, 'dist', path), 'utf8');
const file = () => join(site, 'src/data/site.json');
const save = (data) => writeFileSync(file(), JSON.stringify(data));

// Accepted: build-time only (svgo, used by Astro on the owner's own SVG files). See SECURITY.md.
const ACCEPTED = ['42h4-gpjh-8xhf', 'qx47-vpjg-465w', 'f3vc-4w2g-4762', '5pwf-qwq7-cwxj', 'pvqx-4ghw-x6gp', '67qx-9g9r-35qr'];
function checkAudit() {
  let output;
  try { output = run(site, 'npm', 'audit', '--json'); } catch (error) { output = error.stdout.toString(); }
  const report = JSON.parse(output);
  assert.ok(report.vulnerabilities, 'npm audit did not run');
  const blocking = Object.values(report.vulnerabilities).flatMap((v) => v.via)
    .filter((via) => typeof via === 'object' && ['high', 'critical'].includes(via.severity))
    .filter((via) => !ACCEPTED.some((id) => via.url.endsWith(id)));
  assert.deepEqual(blocking.map((via) => via.url), [], 'new high or critical advisories');
}

try {
  const tarball = run(root, 'npm', 'pack', '--silent', '--pack-destination', temp).trim();
  run(root, process.execPath, 'bin/ochra.mjs', 'init', site, '--spec', `file:${join(temp, tarball)}`);
  run(site, 'npm', 'install', '--no-audit', '--no-fund');
  run(site, 'npm', 'run', 'build');
  assert.match(read('index.html'), /data-brand="site"/);
  assert.ok(!existsSync(join(site, 'dist/contact.vcf')), 'vCard must be opt-in');
  assert.match(read('_headers'), /Content-Security-Policy/);
  fails(/placeholder/, 'npm', 'run', 'check');

  // Hostile and very long content, two languages, vCard, unused font family.
  const data = JSON.parse(readFileSync(file(), 'utf8'));
  const long = 'Konstantynopolitańczykowianeczka';
  Object.assign(data, { languages: ['en', 'pl'], vcard: true, name: `Grzegorz Brzęczyszczykiewicz-${long}`, email: `${long.normalize('NFD').replace(/[^a-z]/gi, '')}@example.com`, phone: '+48 600 000 000' });
  data.content.en.links = Array.from({ length: 20 }, (_, i) => ({ title: `${long}${long} ${i}`, url: 'https://example.com/a', note: long }));
  data.content.pl = { ...data.content.en, headline: `</script><b>x</b> ${long}${long}`, description: '</script><b>y</b>' };
  run(site, process.execPath, '-e', "require('sharp')({create:{width:1200,height:1600,channels:3,background:'#888888'}}).jpeg().toFile('src/assets/me.jpg')");
  data.photo = 'me.jpg';
  data.content.en.photoAlt = 'A grey rectangle';
  data.content.pl.photoAlt = 'Szary prostokąt';
  save(data);
  run(site, 'npm', 'run', 'build');
  const original = readFileSync(join(site, 'src/assets/me.jpg'));
  for (const name of readdirSync(join(site, 'dist/_astro'))) assert.ok(!original.equals(readFileSync(join(site, 'dist/_astro', name))), 'the original photo must not be published');
  for (const path of ['index.html', 'pl.html', '404.html', 'pl/404.html', 'contact.vcf', 'sitemap.xml', 'robots.txt', 'llms.txt']) read(path);
  const markup = read('pl.html').replace(/="[^"]*"/g, '=""');
  assert.doesNotMatch(markup, /<b>[xy]<\/b>/, 'content must be escaped, also inside JSON-LD');
  assert.doesNotMatch(read('index.html'), /@example\.com/, 'e-mail must not be plain text');
  assert.match(read('pl.html'), /aria-label="Język"/);
  if (process.env.OCHRA_BROWSER) {
    run(site, 'npm', 'i', '--no-save', '--no-audit', 'playwright@1', '@axe-core/playwright@4');
    try {
      run(site, 'npx', 'ochra', 'check', '--browser');
    } catch (error) {
      const lines = `${error.stderr}`.split('\n').filter((l) => !l.includes('placeholder'));
      assert.deepEqual(lines.filter((l) => l.startsWith('  ')), [], 'browser checks');
    }
    console.log('browser checks passed');
  }

  // A site can override a component and switch a page off.
  mkdirSync(join(site, 'src/components'), { recursive: true });
  writeFileSync(join(site, 'src/components/Footer.astro'), '<footer class="own">mine</footer>\n');
  writeFileSync(join(site, 'astro.config.mjs'), "import { defineConfig } from 'astro/config';\nimport ochra from '@wwj1978/ochra';\nexport default defineConfig({ integrations: [ochra({ pages: { llms: false }, components: { Footer: 'src/components/Footer.astro' } })] });\n");
  run(site, 'npm', 'run', 'build');
  assert.match(read('index.html'), /<footer class="own">mine/);
  assert.ok(!existsSync(join(site, 'dist/llms.txt')));
  assert.doesNotMatch(read('_headers'), /llms/);
  mkdirSync(join(site, 'src/pages'), { recursive: true });
  writeFileSync(join(site, 'src/pages/prices.astro'), "---\nimport Layout from '@wwj1978/ochra/components/Layout.astro';\n---\n<Layout lang=\"en\" title=\"Prices\"><h1 class=\"ds-h1\">Prices</h1></Layout>\n");
  writeFileSync(join(site, 'src/components/Footer.astro'), "---\nimport { content } from '@wwj1978/ochra/site';\nconst { lang } = Astro.props;\n---\n<footer class=\"own\">mine {content(lang).skip}</footer>\n");
  run(site, 'npm', 'run', 'build');
  assert.match(read('prices.html'), /<title>Prices<\/title>/);
  assert.match(read('prices.html'), /rel="canonical" href="https:\/\/example\.com\/prices"/);

  data.content.en.links[0].url = 'javascript:alert(1)';
  data.theme = 'Dark';
  save(data);
  fails(/theme: [\s\S]*content\.en\.links\.0\.url/, 'npm', 'run', 'build');

  // Plain messages: file and field, no stack trace.
  data.content.en.links[0].url = 'https://example.com/';
  data.theme = 'system';
  data.image = 'missing.jpg';
  save(data);
  assert.throws(() => run(site, 'npm', 'run', 'build'), (e) => {
    const out = `${e.stdout}${e.stderr}`;
    return /public\/missing\.jpg does not exist/.test(out) && !/^\s+at /m.test(out);
  });

  // Printed addresses keep their trailing slash, and a site can stay out of search engines.
  delete data.image;
  data.index = false;
  save(data);
  writeFileSync(join(site, 'astro.config.mjs'), "import { defineConfig } from 'astro/config';\nimport ochra from '@wwj1978/ochra';\nexport default defineConfig({ integrations: [ochra({ urls: 'directory', csp: { 'media-src': ['https://media.example.com'] } })] });\n");
  run(site, 'npm', 'run', 'build');
  assert.match(read('prices/index.html'), /rel="canonical" href="https:\/\/example\.com\/prices\/"/);
  assert.match(read('prices/index.html'), /name="robots" content="noindex, nofollow"/);
  assert.match(read('_headers'), /X-Robots-Tag: noindex, nofollow[\s\S]*media-src 'self' https:\/\/media\.example\.com/);
  read('pl/index.html');
  read('pl/404.html');
  assert.ok(!existsSync(join(site, 'dist/sitemap.xml')));

  checkAudit();
  console.log('e2e passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
