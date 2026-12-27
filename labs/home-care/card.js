/* Contact files (.vcf), the kind a phone makes when a contact is shared. Pure, so tests can check it.
   Reading one only fills in the form, and the owner checks it before saving. */

const unescape = s => s.replace(/\\([\\;,nN])/g, (all, c) => /n/i.test(c) ? '\n' : c);
const parts = s => (s.match(/(?:\\.|[^;\\])+|(?<=^|;)(?=;|$)/g) || []).map(x => unescape(x).trim());
const line = s => s.replace(/\s+/g, ' ').trim();
// Older Android files write letters outside English as =C3=A9.
const quoted = s => { try { return decodeURIComponent(s.replace(/%/g, '%25').replace(/=([0-9A-F]{2})/gi, '%$1')); } catch { return s; } };

// The first contact in the file: { name, phones, address, site }, or null when it isn't a contact file.
export function readCard(text) {
  const body = String(text || '').slice(0, 2e6).match(/BEGIN:VCARD\r?\n([\s\S]*?)\r?\nEND:VCARD/i)?.[1];
  if (!body) return null;
  const got = {};
  for (const raw of (/QUOTED-PRINTABLE/i.test(body) ? body.replace(/=\r?\n/g, '') : body).replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    const [, key, more, said] = raw.match(/^(?:[\w-]+\.)?([\w-]+)((?:;(?:"[^"]*"|[^:"])*)?):(.*)$/) || [];
    if (said) (got[key.toUpperCase()] ||= []).push(/QUOTED-PRINTABLE/i.test(more) ? quoted(said) : said);
  }
  const seen = new Set(), org = parts(got.ORG?.[0] || '')[0] || '', person = unescape(got.FN?.[0] || '') || parts(got.N?.[0] || '').slice(0, 2).reverse().join(' ').trim();
  const phones = (got.TEL || []).map(t => line(unescape(t).replace(/^tel:/i, '')).slice(0, 24)).filter(t => { const k = t.replace(/\D/g, '').slice(-10); return k && !seen.has(k) && seen.add(k); });
  const [, , street = '', town = '', state = '', zip = ''] = parts(got.ADR?.[0] || '');
  return { name: line(person || org).slice(0, 60), phones, address: line([street.replace(/\s*\n\s*/g, ', '), town, `${state} ${zip}`.trim()].filter(Boolean).join(', ')).slice(0, 120), site: line(unescape(got.URL?.[0] || '')).slice(0, 200) };
}

// One person as a contact file, for their phone's contacts. Notes stay out: they're only for the owner.
export function writeCard(p, trade = '') {
  const safe = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/\s*[\r\n]+\s*/g, ' ');
  return ['BEGIN:VCARD', 'VERSION:3.0', `N:;${safe(p.name)};;;`, `FN:${safe(p.name)}`, trade && `TITLE:${safe(trade)}`, p.phone && `TEL;TYPE=WORK:${safe(p.phone)}`, p.textPhone && `TEL;TYPE=CELL:${safe(p.textPhone)}`,
    p.address && `ADR;TYPE=WORK:;;${safe(p.address)};;;;`, p.site && `URL:${p.site.replace(/[\r\n]/g, '')}`, 'END:VCARD', ''].filter((x, i, all) => x || i === all.length - 1).join('\r\n');
}
