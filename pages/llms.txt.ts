import type { APIRoute } from 'astro';
import site from 'virtual:ochra/site';
import { content, defaultLang } from '../lib/site';

// The e-mail address is left out on purpose.
const plain = (value: string) => value.replace(/[[\]()<>]/g, '');

export const GET: APIRoute = ({ site: base }) => {
  const text = content(defaultLang);
  const links = text.links.map((l) => `- [${plain(l.title)}](${new URL(l.url, base)})${l.note ? `: ${plain(l.note)}` : ''}`);
  return new Response([`# ${site.name}`, '', `> ${text.description}`, '', `## ${text.linksTitle}`, '', ...links, ''].join('\n'));
};
