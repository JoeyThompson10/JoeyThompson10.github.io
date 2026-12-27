/* From Car care. A business's details, found in text copied from a maps app: name, phone, address, website and hours.
   Pure, so tests can check it. What it finds only fills in the form, and the owner checks it before saving.
   People paste a whole listing, a shared message, or one piece at a time, so any field can be missing. */

const MAPS = /^(?:maps\.app\.goo\.gl|goo\.gl|g\.co|share\.google|maps\.google\.[a-z.]+|maps\.apple(?:\.com)?|(?:www\.)?waze\.com)$|^(?:www\.)?google\.[a-z.]+$/i;
const LINK = /(?:https?:\/\/|www\.)[^\s<>"]+/gi;
// A website copied without its https://, as maps apps show it. Only common endings, so "St.Paul" isn't one.
const BARE = /(^|[\s(])((?:[a-z0-9-]+\.)+(?:com|net|org|biz|us|info|co|shop|plumbing|repair|services|site|online)(?:\/[^\s<>"]*)?)(?=$|[\s),])/i;
const PHONE = /(^|[^\w.+/-])((?:\+?1[\s.-]*)?(?:\(\d{3}\)|\d{3})[\s.-]*\d{3}[\s.-]?\d{4}|\+\d[\d\s().-]{7,17}\d)(?!\d)(?:\s*(?:ext\.?|x)\s*\d+)?/i;
const LABEL = /^(address|phone(?: number)?|tel|mobile|website|hours|name|business)\s*:\s*/i;
const STREET = /^\d+[\w-]*\s.*\b(?:st|street|ave?|avenue|rd|road|dr|drive|blvd|boulevard|ln|lane|hwy|highway|pkwy|parkway|ct|court|pl|place|way|cir|circle|ter|terrace|trl|trail|pike|sq|square|loop|route|rte|broadway|expy|expressway|fwy|freeway)\b\.?/i;
const ZIP = /^(?:.*\s)?[A-Z][A-Za-z]+\.?\s+\d{5}(?:-\d{4})?$/;
const DAYS = /^(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?\s*(?:to|-|–|—|through)\s*(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\b.*\d/i;
// What a maps listing shows around the details: ratings, buttons, opening status, the kind of business.
const NOISE = [
  /^[\d.,()\s★☆⭐$·-]+$/, /^\d(?:[.,]\d)?\s*(?:★|⭐|stars?$|\()/i, /\breviews?\b/i,
  /^(?:open|opens|closed|closes|closing|temporarily|permanently)\b(?=$|\s*(?:now|soon|24|at\b|\d|[·⋅,]|closed|mon|tue|wed|thu|fri|sat|sun))/i,
  /^(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\b[\s:,]*(?:\d.*|closed.*|open.*)?$/i, /^\d{1,2}(?::\d\d)?\s*[ap]\.?m/i,
  /^(?:located in|plus code|menu|departments?|service options?|appointments?|identifies as)\b.*:/i,
  /^(?:directions|start|call|save|saved|share|copy|website|nearby|send to(?: your)? phone|overview|about|photos?|updates|services|products|order|book(?: online)?|message|chat|more|less|hours|address|phone|see (?:photos|all|more|outside).*|add (?:a )?(?:label|photos?|website|hours).*|suggest an edit|claim this business|own this business\??|your maps activity|dropped pin)$/i,
  /^(?:(?:emergency |residential |commercial )?(?:plumb(?:er|ing)|electrician|electrical|roof(?:er|ing)|hvac|heating|cooling|air conditioning|handyman|handy ?person|landscap(?:er|ing)|lawn care|pest control|appliance|water heater|general|gutter(?: cleaning)?|tree|septic(?: system)?|chimney|garage door|drain(?:age)?|cleaning|painter|painting|fence|repair)(?:[ ,&/]+(?:and )?(?:contractor|service|services|supplier|store|company|repair|installation|cooling|air conditioning))*|home (?:improvement|services?|builder|inspector)(?: store)?|contractor)$/i,
  /^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}\b/,
];

const plain = s => s.replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\ue000-\uf8ff]/g, '').replace(/[ \t\u00a0\u202f]+/g, ' ');
const decode = s => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return ''; } };

function readLink(raw) {
  try {
    const u = new URL(/^https?:/i.test(raw) ? raw : `https://${raw}`);
    if (!MAPS.test(u.hostname)) {
      for (const k of [...u.searchParams.keys()]) if (/^(?:utm_|gclid|fbclid)/i.test(k)) u.searchParams.delete(k);
      return { site: u.href };
    }
    // The link to the listing isn't the shop's website, but a long one has the name and address in it.
    const at = u.pathname.match(/\/place\/([^/@]+)/)?.[1], q = u.searchParams.get('name') || u.searchParams.get('q') || '';
    return { name: at ? decode(at) : /^[-\d.,\s]*$/.test(q) ? '' : q, address: u.searchParams.get('address') || '' };
  } catch { return {}; }
}

// "Name, 12 Main St, Town, GA 30303" splits where the street starts.
function readAddress(line) {
  const parts = line.split(/\s*,\s*/).filter(Boolean), end = parts.findIndex(p => ZIP.test(p));
  let at = parts.findIndex(p => STREET.test(p));
  if (at < 0 && end >= 0) { at = parts.findIndex((p, i) => i <= end && /^\d+[\w-]*\s+[A-Za-z]/.test(p)); if (at < 0) at = 0; }
  return at < 0 ? null : { before: parts.slice(0, at).join(', '), address: parts.slice(at).join(', ') };
}

export function readPlace(text) {
  const out = { name: '', phone: '', address: '', site: '', hours: '' };
  const set = (k, v) => { if (v && !out[k]) out[k] = v.trim(); };
  let linkName = '', linkAddress = '', rest = plain(String(text || '').slice(0, 5000)).replace(/[^\s@]+@[^\s@]+\.[a-z]{2,}/gi, ' ');
  rest = rest.replace(LINK, raw => {
    const x = readLink(raw.replace(/[.,!?)]+$/, ''));
    set('site', x.site); linkName ||= x.name || ''; linkAddress ||= x.address || '';
    return '\n';
  });

  const names = [];
  let open = false; // the last line was a street, so a town may follow
  for (let line of rest.split(/[\r\n]+|\s[·⋅•|]\s/)) {
    line = line.trim();
    const label = line.match(LABEL)?.[1].toLowerCase() || '';
    line = line.replace(LABEL, '').trim();
    if (DAYS.test(line)) { set('hours', line); continue; }
    if (label === 'hours') continue; // "Open, closes 6 PM" is only true today
    line = line.replace(BARE, (all, gap, raw) => { set('site', readLink(raw).site); return gap; });
    line = line.replace(PHONE, (all, gap, tel) => { set('phone', tel); return `${gap}\n`; });
    for (let bit of line.split('\n')) {
      bit = bit.replace(/^[\s,;:–—-]+|[\s,;:–—(-]+$/g, '');
      if (!/[a-z]/i.test(bit)) continue;
      if (open && (ZIP.test(bit) || /^[^,\d]+,\s*[A-Z]{2}\b/.test(bit))) { out.address += `, ${bit}`; open = false; continue; }
      if (NOISE.some(r => r.test(bit))) continue;
      const a = label === 'address' ? { before: '', address: bit } : label === 'name' ? null : readAddress(bit);
      if (a) {
        if (a.before) names.push(a.before);
        if (!out.address) { out.address = a.address; open = !/\d{5}(?:-\d{4})?\b/.test(a.address.replace(/^\d+/, '')); }
      } else if (bit.length <= 80) names.push(bit);
    }
  }
  // A maps link's place can be "Name, street, town" or only an address.
  const said = linkName && readAddress(linkName);
  set('name', names[0] || (said ? said.before : linkName));
  set('address', linkAddress || said?.address);
  const most = { name: 50, phone: 24, address: 120, site: 200, hours: 60 };
  for (const k of Object.keys(out)) out[k] = k === 'site' && out[k].length > most[k] ? '' : out[k].slice(0, most[k]).trim();
  return out;
}

// One contact from the phone's own picker. The parts of its address differ between phones.
export function readContact(c) {
  const seen = new Set(), a = c?.address?.[0];
  const phones = (c?.tel || []).map(t => plain(t).trim().slice(0, 24)).filter(t => { const k = t.replace(/\D/g, '').slice(-10); return k && !seen.has(k) && seen.add(k); });
  const lines = a ? [...(a.addressLine || []), a.city, [a.region, a.postalCode].filter(Boolean).join(' ')].filter(Boolean) : [];
  return { name: plain((c?.name || []).find(n => n.trim()) || '').trim().slice(0, 50), phones, address: lines.join(', ').replace(/\s*\n\s*/g, ', ').slice(0, 120) };
}
