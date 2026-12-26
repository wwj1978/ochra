import type { APIRoute } from 'astro';
import { home, homeLanguages, site as data } from '../lib/site';

export const GET: APIRoute = ({ site }) => {
  const address = (l: string) => new URL(home(l), site);
  const alternates = homeLanguages.length > 1
    ? homeLanguages.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${address(l)}"/>`).join('')
    : '';
  const urls = homeLanguages.map((l) => `  <url><loc>${address(l)}</loc>${data.updated ? `<lastmod>${data.updated}</lastmod>` : ''}${alternates}</url>`).join('\n');
  const namespace = alternates ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : '';
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${namespace}>\n${urls}\n</urlset>\n`);
};
