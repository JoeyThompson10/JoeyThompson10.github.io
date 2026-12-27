/* Appliance recalls, from the US Consumer Product Safety Commission's free recall service. It can't be searched by model:
   the model numbers are in each recall's description, and the company named is often not the brand on the label. So this
   asks for a kind of product and looks for the brand and model in the words. Only the kind of product is sent.
   A blank result never means "no recalls", and the screens say so. */
import { KINDS } from './data.js';

const API = 'https://www.saferproducts.gov/RestWebServices/Recall';
export const LOOKUP = 'https://www.cpsc.gov/Recalls';
const flat = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const words = r => [r.Title, r.Description, ...(r.Products || []).flatMap(p => [p.Name, p.Description, p.Model])].filter(Boolean).join(' ');

// 'model': its model number is in the recall. 'brand': the brand is, so the owner has to compare. Pure, so tests can check it.
export function match(item, recall) {
  const all = words(recall), model = flat(item.model), brand = String(item.brand || '').trim();
  const named = brand.length > 1 && new RegExp(`(^|[^a-z0-9])${brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`, 'i').test(all);
  if (model.length >= 5 && /\d/.test(model) && all.toUpperCase().split(/[\s,;()]+/).some(w => flat(w) === model)) return 'model';
  return named ? 'brand' : '';
}

const asked = new Map();
function get(product) {
  if (!asked.has(product)) {
    const p = fetch(`${API}?format=json&ProductName=${encodeURIComponent(product)}`, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(25000) }).then(r => { if (!r.ok) throw new Error(`recalls answered ${r.status}`); return r.json(); });
    p.catch(() => asked.delete(product));
    asked.set(product, p);
  }
  return asked.get(product);
}

// { list: [{ how, title, date, url }] }, exact models first, then newest.
export async function recallsFor(item) {
  const got = (await Promise.all(KINDS[item.kind].recall.map(get))).flat(), seen = new Set(), out = [];
  for (const r of got) {
    if (seen.has(r.RecallID)) continue;
    seen.add(r.RecallID);
    const how = match(item, r);
    if (how) out.push({ how, title: r.Title, date: String(r.RecallDate).slice(0, 10), url: /^https:\/\/www\.cpsc\.gov\//.test(r.URL) ? r.URL : LOOKUP });
  }
  return out.sort((a, b) => (a.how === 'model' ? 0 : 1) - (b.how === 'model' ? 0 : 1) || b.date.localeCompare(a.date));
}
