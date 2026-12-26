import type { APIRoute } from 'astro';
import data from 'virtual:ochra/site';
import photo from 'virtual:ochra/card-photo';
import { vcard } from '../lib/vcard.mjs';

// Built only when "vcard" is true in site.json.
export const getStaticPaths = () => (data.vcard ? [{ params: { card: data.card.fileName } }] : []);

export const GET: APIRoute = ({ site }) => new Response(vcard({
  name: data.name, email: data.email, phone: data.phone, url: site,
  urls: data.card.urls, city: data.card.city, country: data.card.country, note: data.card.note,
  org: data.card.org, kind: data.card.kind,
  photo: photo ? Buffer.from(photo, 'base64') : undefined,
}));
