// Fails on likely secrets or personal data in files that would be published.
// Private words of your own (domains, names): one per line in the untracked file .scan-deny.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const PATTERNS = {
  'private key': /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  token: /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{40,}|sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|xox[baprs]-[\w-]{10,}|eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,})\b/,
  'assigned secret': /[\w-]*(api[_-]?key|secret|token|passw(or)?d)["']?\s*[:=]\s*["']?(?!\$\{|process\.|<)[A-Za-z0-9_+\/=.-]{12,}/i,
  'credentials in URL': /[a-z]+:\/\/[^\s/:@'"]+:[^\s/:@'"]+@/i,
  'e-mail address': /[\w.+-]+@(?!example\.(com|org|net))[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}\b(?![\/:])/i,
  'local path': /(\/home\/(?!user\b)\w+|\/Users\/\w+)\//,
};

export function scanText(text, deny = []) {
  const found = Object.entries(PATTERNS).filter(([, re]) => re.test(text)).map(([name]) => name);
  if (deny.some((word) => text.toLowerCase().includes(word.toLowerCase()))) found.push('word from .scan-deny');
  return found;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const deny = existsSync('.scan-deny') ? readFileSync('.scan-deny', 'utf8').split('\n').map((l) => l.trim()).filter(Boolean) : [];
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z']).toString().split('\0').filter(Boolean);
  // The scanner's own test builds its samples at run time, so no file needs to be excluded.
  const problems = files.filter((f) => existsSync(f) && !/(^|\/)(package-lock\.json)$/.test(f))
    .flatMap((f) => scanText(readFileSync(f, 'utf8'), deny).map((name) => `${f}: ${name}`));
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`scan: ${files.length} files clean`);
}
