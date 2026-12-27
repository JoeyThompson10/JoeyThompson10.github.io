/* What the app saves, rebuilt field by field. Everything read from outside goes through here: this browser's copy and the
   account's. Two cleaned copies with the same contents are the same JSON, which merge.js relies on.
   A new saved field goes here, in merge.js if it's a list, and raises APP, or an older page
   still open in a tab would drop it. */
import { EVERY, KINDS, SHUTOFFS, TASKS, TRADES } from './data.js';
import { MOST_PARTS, PDF, fileName } from './originals.js';
import { id, isDate, iso } from './util.js';

export const APP = 3;
export const MOST = { homes: 10, pros: 50, items: 100, records: 1000, papers: 100, own: 30, notes: 100, damage: 100, pics: 8, note: 2000 };
export const blank = () => ({ current: null, homes: [], pros: [] });

const text = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
const arr = (v, n) => Array.isArray(v) ? v.slice(0, n).filter(x => x && typeof x === 'object') : [];
const past = v => { const today = iso(new Date()); return isDate(v) && v <= today ? v : today; };
const pic = v => typeof v === 'string' && /^[a-z0-9]{8,40}$/.test(v) ? v : '';
const web = v => typeof v === 'string' && /^https?:\/\//i.test(v) && v.length <= 200 ? v : '';
const pics = v => [...new Set((Array.isArray(v) ? v : []).map(pic).filter(Boolean))].slice(0, MOST.pics);
const cash = v => Number.isFinite(v) && v >= 0 && v <= 9999999 ? v : 0;
const year = v => Number.isInteger(v) && v >= 1700 && v <= new Date().getFullYear() + 1 ? v : 0;
const some = (k, v) => (Array.isArray(v) ? v.length : v) ? { [k]: v } : {}; // an empty field is left out

// An original with a part missing is no use, so it's dropped whole. The pictures made from it stay.
const originals = v => some('files', arr(v, MOST.pics).filter(f => f.type === PDF && Array.isArray(f.parts) && f.parts.length && f.parts.length <= MOST_PARTS && f.parts.every(pic)).map(f => ({ name: fileName(text(f.name, 80)), type: PDF, parts: f.parts, pics: pics(f.pics) })));

export const isSaved = g => Boolean(g) && typeof g === 'object' && Array.isArray(g.homes);

export function clean(g) {
  if (!isSaved(g)) return blank();
  const used = new Set();
  const keep = v => { const x = typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && !used.has(v) ? v : id(); used.add(x); return x; };
  const home = h => {
    const items = arr(h.items, MOST.items).map(i => ({ id: keep(i.id), kind: Object.hasOwn(KINDS, i.kind) ? i.kind : 'other', ...some('name', text(i.name, 40)), ...some('brand', text(i.brand, 40)), ...some('model', text(i.model, 40)), ...some('serial', text(i.serial, 40)), ...some('year', year(i.year)), ...some('place', text(i.place, 40)), ...some('note', text(i.note, 300)), ...some('photos', pics(i.photos)) }));
    const part = v => items.some(i => i.id === v) ? v : '';
    const done = Object.fromEntries(Object.keys(TASKS).filter(k => isDate(h.done?.[k])).map(k => [k, past(h.done[k])]));
    const show = Object.fromEntries(Object.keys(TASKS).filter(k => ['yes', 'no'].includes(h.show?.[k])).map(k => [k, h.show[k]])); // jobs put on or taken off What's due
    const off = Object.fromEntries(Object.keys(SHUTOFFS).map(k => [k, { ...some('where', text(h.off?.[k]?.where, 200)), ...some('photos', pics(h.off?.[k]?.photos)) }]).filter(([, v]) => v.where || v.photos));
    return {
      id: keep(h.id), nick: text(h.nick, 40) || 'My home', ...some('built', year(h.built)), items,
      records: arr(h.records, MOST.records).map(r => ({ id: keep(r.id), date: past(r.date), pro: text(r.pro, 60), total: cash(r.total), items: Object.keys(TASKS).filter(k => Array.isArray(r.items) && r.items.includes(k)), other: text(r.other, 120), ...some('part', part(r.part)), ...some('note', text(r.note, 300)), ...some('photos', pics(r.photos)), ...originals(r.files) })).filter(r => r.items.length || r.other),
      papers: arr(h.papers, MOST.papers).map(p => ({ id: keep(p.id), name: text(p.name, 60), ...(isDate(p.ends) && { ends: p.ends }), ...some('note', text(p.note, 300)), ...some('photos', pics(p.photos)), ...originals(p.files) })).filter(p => p.name),
      own: arr(h.own, MOST.own).map(o => ({ id: keep(o.id), name: text(o.name, 60), months: Object.hasOwn(EVERY, o.months) ? Number(o.months) : 12, last: isDate(o.last) ? past(o.last) : '' })).filter(o => o.name),
      notes: arr(h.notes, MOST.notes).map(n => ({ id: keep(n.id), on: past(n.on), text: text(n.text, MOST.note) })).filter(n => n.text),
      damage: arr(h.damage, MOST.damage).map(d => ({ id: keep(d.id), date: past(d.date), note: text(d.note, 300), ...some('photos', pics(d.photos)) })).filter(d => d.note || d.photos),
      done, off, ...(Object.keys(show).length && { show }),
    };
  };
  const homes = arr(g.homes, MOST.homes).map(home);
  return {
    current: (homes.find(h => h.id === g.current) || homes[0])?.id || null, homes,
    pros: arr(g.pros, MOST.pros).filter(p => text(p.name, 60)).map(p => ({ id: keep(p.id), name: text(p.name, 60), trade: Object.hasOwn(TRADES, p.trade) ? p.trade : 'other', phone: text(p.phone, 24), site: web(p.site), ...some('textPhone', text(p.textPhone, 24)), ...some('hours', text(p.hours, 60)), ...some('address', text(p.address, 120)), ...some('note', text(p.note, 300)) })),
  };
}

const kept = g => (g?.homes || []).flatMap(h => [...h.items, ...h.records, ...h.papers, ...(h.damage || []), ...Object.values(h.off)]);
export const partIds = g => [...new Set(kept(g).flatMap(x => (x.files || []).flatMap(f => f.parts)))]; // the parts of original files (originals.js)
// Every photo in use, and every part of an original.
export const photoIds = g => [...new Set([...kept(g).flatMap(x => x.photos || []), ...partIds(g)])];
