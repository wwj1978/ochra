import { z } from 'astro/zod';
import { STRINGS } from './strings.mjs';

const line = z.string().trim().min(1, 'must not be empty').regex(/^[^\r\n]*$/, 'must be a single line');
const optionalLine = z.string().regex(/^[^\r\n]*$/, 'must be a single line').default('');
// Web, mail, phone and same-site addresses only. "//host" and "/\host" leave the site, so they are refused.
export const SAFE_URL = /^(https:\/\/[^\s\\]+|mailto:\S+|tel:[+\d]+|\/(?![/\\])[^\s\\]*|#\S*)$/i;
const asset = z.string().regex(/^([\w.-]+)?$/, 'use a plain file name').default('');

const link = z.strictObject({
  title: line,
  url: z.string().regex(SAFE_URL, 'must start with https://, mailto:, tel:, / or #')
    .refine((url) => !url.startsWith('https:') || URL.canParse(url), 'is not a valid address'),
  profile: z.boolean().default(false),
  note: optionalLine,
});

const ui = Object.fromEntries(Object.keys(STRINGS.en).map((key) => [key, line.optional()]));
const content = z.strictObject({
  headline: line,
  description: line,
  title: line.optional(),
  notFoundDescription: line.optional(),
  meta: z.array(line).default([]),
  photoAlt: optionalLine,
  links: z.array(link).default([]),
  ...ui,
});

export const siteSchema = z.strictObject({
  url: z.string().regex(/^https:\/\/[^/\s]+\/?$/, 'use the https:// address of the site, without a path'),
  type: z.enum(['person', 'organization']).default('person'),
  languages: z.array(z.string().regex(/^[a-z]{2}(-[a-z]{2})?$/, 'use codes like "en" or "pl"')).min(1),
  theme: z.enum(['system', 'light', 'dark']).default('system'),
  name: line,
  email: z.union([z.literal(''), z.email()]).default(''),
  phone: z.string().regex(/^(\+?[\d ]+)?$/, 'digits, spaces and a leading + only').default(''),
  vcard: z.boolean().default(false),
  index: z.boolean().default(true),
  updated: z.iso.date('use YYYY-MM-DD').optional(),
  card: z.strictObject({
    fileName: z.string().regex(/^[a-z0-9-]+$/, 'lowercase letters, digits and "-"').default('contact'),
    photo: asset,
    urls: z.array(z.strictObject({ label: line, url: z.string().regex(/^https:\/\/[^\s\\]+$/, 'must start with https://') })).default([]),
    city: optionalLine, country: optionalLine, note: optionalLine,
    org: optionalLine, kind: z.enum(['home', 'work']).default('home'),
  }).prefault({}),
  photo: asset,
  logo: asset,
  image: asset,
  content: z.record(z.string(), content),
});

/** Validates site.json and fills interface texts. Throws one readable message listing every problem. */
export function parseSite(input) {
  const result = siteSchema.safeParse(input);
  const problems = result.success
    ? []
    : result.error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`);
  if (result.success) {
    const site = result.data;
    if (new Set(site.languages).size !== site.languages.length) problems.push('languages: listed twice');
    for (const lang of Object.keys(site.content)) if (!site.languages.includes(lang)) problems.push(`content.${lang}: not listed in "languages"`);
    for (const lang of site.languages) {
      const entry = site.content[lang];
      if (!entry) { problems.push(`content.${lang}: missing`); continue; }
      const merged = { ...STRINGS[lang.slice(0, 2)], ...entry };
      for (const key of Object.keys(ui)) if (!merged[key]) problems.push(`content.${lang}.${key}: required for this language`);
      if (site.photo && !merged.photoAlt) problems.push(`content.${lang}.photoAlt: describe the photo`);
      site.content[lang] = merged;
    }
    if (!problems.length) return site;
  }
  throw new Error(`site.json is not valid:\n  ${problems.join('\n  ')}`);
}
