/* The estimate check: compares each line of a shop's quote with this car's own history
   and typical intervals. It never judges the price or the shop, only the timing. */
import { JOBS, SERVICES } from './data.js?v=3';
import { nice, num, plural, since } from './util.js?v=3';

const SKIP = /^(sub ?)?total\b|^(sales )?tax\b|shop suppl|hazard|disposal|environmental|^fees?\b|^discount|^coupon/i;

// "Oil change 79.99", "Brake pads: $240" or just "Coolant flush", one per line.
export function readLines(text) {
  return text.split('\n').map(row => row.trim()).filter(Boolean).slice(0, 20).map(row => {
    const m = row.match(/^(.*?\D)[\s:.\-–]*\$?\s?(\d[\d,]*(?:\.\d{1,2})?)$/);
    const ok = m && /[a-z]/i.test(m[1]) && /(\s|\$|:)\$?[\d,.]+$/.test(row);
    return ok ? { name: m[1].replace(/[\s:.\-–$]+$/, '').slice(0, 60), price: Number(m[2].replace(/,/g, '')) } : { name: row.slice(0, 60), price: null };
  }).filter(x => !SKIP.test(x.name));
}

export const writeLines = lines => lines.map(x => x.name + (x.price == null ? '' : ` ${x.price.toFixed(2)}`)).join('\n');

const lastDone = (c, job) => c.records
  .filter(r => (job.key && r.items.includes(job.key)) || (r.other && r.other.split(',').some(w => JOBS.find(j => j.re.test(w)) === job)))
  .sort((a, b) => b.date.localeCompare(a.date))[0];

// tone: ok (makes sense), ask (get an answer first), wait (probably can wait)
export function judge(c, line) {
  const job = JOBS.find(j => j.re.test(line.name));
  if (!job) return { tone: 'ask', head: 'Ask to see the problem', text: 'This looks like a repair, not routine upkeep. It may well be needed, so ask for the proof.', ask: `What did you test to know it needs “${line.name}”? Can you show me?` };
  if (c.electric && job.gas) return { tone: 'wait', head: 'Your car shouldn’t need this', text: 'Your car is saved here as fully electric, and this is for gas engines.', ask: `Why does an electric car need “${line.name}”?` };
  const last = lastDone(c, job), when = last && `${nice(last.date)}, ${last.miles <= c.miles ? `${num(c.miles - last.miles)} miles ago` : `at ${num(last.miles)} miles`}`;
  if (job.kind === 'extra') return { tone: 'wait', head: 'Often optional', text: job.note, ask: job.ask };
  if (job.kind === 'repair') {
    return last && since(last.date) < 730
      ? { tone: 'ask', head: 'You had this done before', text: `Your records show it on ${when}. Parts and labor often carry a warranty.`, ask: `I had this done ${nice(last.date)}. Is it covered by a warranty? ${job.ask}` }
      : { tone: 'ask', head: 'Ask for proof first', text: job.note, ask: job.ask };
  }
  const every = [job.miles && `${num(job.miles)} miles`, job.months && (job.months % 12 ? plural(job.months, 'month') : plural(job.months / 12, 'year'))].filter(Boolean).join(' or ');
  if (last) {
    const used = Math.max(job.miles ? (c.miles - last.miles) / job.miles : 0, since(last.date) / (job.months * 30.4));
    if (used >= 1) return { tone: 'ok', head: 'Makes sense now', text: `You last did this ${when}. It’s usually due every ${every}.`, ask: job.ask };
    if (used >= 0.75) return { tone: 'ok', head: 'Coming due soon', text: `You last did this ${when}. It’s usually due every ${every}, so now is fine if you’re there anyway.`, ask: job.ask };
    return { tone: 'wait', head: 'You did this recently', text: `Your records show it on ${when}. It’s usually due every ${every}.`, ask: `I had this done ${nice(last.date)}. What changed since then?` };
  }
  const age = (new Date().getFullYear() - Number(c.year)) * 12;
  if (job.miles && c.miles < job.miles * 0.85 && age < job.months) return { tone: 'wait', head: 'Seems early', text: `It’s usually first due around ${every}, and your car has ${num(c.miles)} miles.`, ask: job.ask };
  return { tone: 'ask', head: 'No record of it here', text: `It’s usually due every ${every}. If it’s been longer than that, it makes sense.`, ask: job.key && SERVICES[job.key] ? `When was this last due? ${job.ask}` : job.ask };
}

export function review(c, lines) {
  const rows = lines.map(x => ({ ...x, ...judge(c, x) })), waits = rows.filter(r => r.tone === 'wait');
  const sum = a => a.reduce((t, r) => t + (r.price || 0), 0);
  return { rows, waits: waits.length, waitCost: sum(waits), cost: sum(rows), priced: rows.every(r => r.price != null) };
}
