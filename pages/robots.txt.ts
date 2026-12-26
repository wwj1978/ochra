import type { APIRoute } from 'astro';
import { enabled } from 'virtual:ochra/site';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n${enabled.sitemap ? `\nSitemap: ${new URL('/sitemap.xml', site)}\n` : ''}`);
