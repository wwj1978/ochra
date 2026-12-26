import type { APIRoute } from 'astro';
import data from 'virtual:ochra/site';

// Built only when "vcard" is true in site.json.
export const getStaticPaths = () => (data.vcard ? [{ params: { card: 'contact' } }] : []);

const escape = (value: string) => value.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n');

export const GET: APIRoute = ({ site }) => {
  const parts = data.name.trim().split(/\s+/);
  const family = parts.length > 1 ? parts.pop()! : '';
  const lines = [
    'BEGIN:VCARD', 'VERSION:3.0',
    `N:${escape(family)};${escape(parts.join(' '))};;;`,
    `FN:${escape(data.name)}`,
    data.email && `EMAIL;TYPE=INTERNET:${escape(data.email)}`,
    data.phone && `TEL:${escape(data.phone)}`,
    `URL:${site}`,
    'END:VCARD', '',
  ];
  return new Response(lines.filter((line) => line !== false && line !== undefined).join('\r\n'));
};
