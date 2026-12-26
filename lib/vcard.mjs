// vCard 3.0. Used by the built-in /contact.vcf and by sites with their own content model.

const escape = (value) => String(value).replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n');

/** Lines are at most 75 bytes; a continuation starts with a space (RFC 2425). */
function fold(line) {
  const out = [''];
  let bytes = 0;
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (bytes + size > (out.length === 1 ? 75 : 74)) { out.push(''); bytes = 0; }
    out[out.length - 1] += character;
    bytes += size;
  }
  return out.join('\r\n ');
}

/**
 * @param {{ name: string, email?: string | string[], phone?: string, url?: string | URL,
 *   urls?: { label: string, url: string }[], city?: string, country?: string, note?: string, org?: string, kind?: 'home' | 'work',
 *   photo?: Uint8Array }} card  `photo` is a small JPEG without metadata.
 */
export function vcard({ name, email = [], phone, url, urls = [], city, country, note, photo, org, kind = 'home' }) {
  const work = kind === 'work';
  const parts = name.trim().split(/\s+/);
  const family = parts.length > 1 ? parts.pop() : '';
  const lines = [
    'BEGIN:VCARD', 'VERSION:3.0',
    `N:${escape(family)};${escape(parts.join(' '))};;;`,
    `FN:${escape(name)}`,
    org && `ORG:${escape(org)}`,
    ...[email].flat().filter(Boolean).map((address, i) => `EMAIL;TYPE=INTERNET${work ? ',WORK' : ''}${i ? '' : ',PREF'}:${escape(address)}`),
    phone && `TEL;TYPE=${work ? 'WORK' : 'CELL'},VOICE:${escape(phone)}`,
    url && `URL:${url}`,
    // "itemN" groups carry the label that phones show next to an address.
    ...urls.flatMap((entry, i) => [`item${i + 1}.URL:${String(entry.url).replace(/[\r\n]/g, '')}`, `item${i + 1}.X-ABLabel:${escape(entry.label)}`]),
    (city || country) && `ADR;TYPE=${work ? 'WORK' : 'HOME'}:;;;${escape(city ?? '')};;;${escape(country ?? '')}`,
    note && `NOTE:${escape(note)}`,
    photo && `PHOTO;ENCODING=b;TYPE=JPEG:${Buffer.from(photo).toString('base64')}`,
    'END:VCARD',
  ];
  return `${lines.filter(Boolean).map(fold).join('\r\n')}\r\n`;
}
