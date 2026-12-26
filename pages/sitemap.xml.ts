import type { APIRoute } from 'astro';
import { home, homeLanguages } from '../lib/site';

export const GET: APIRoute = ({ site }) => {
  const urls = homeLanguages.map((l) => `  <url><loc>${new URL(home(l), site)}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
};
