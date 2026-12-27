/* What a home needs and when, from its own records and typical intervals. Pure, so tests can check it. */
import { TASKS } from './data.js';
import { addMonths, nice, plural, since } from './util.js';

const later = (a, b) => !a ? b : !b ? a : a > b ? a : b;

// The day a job was last done: ticked off, or on a record. A new filter counts as having looked at the filter.
export function lastDone(h, key) {
  const day = h.records.filter(r => r.items.includes(key)).reduce((d, r) => later(d, r.date), h.done?.[key] || ''), { counts } = TASKS[key];
  return counts ? later(day, lastDone(h, counts)) : day;
}

// The owner's own choice (show) comes first. A reminder they wrote with the same name takes the place of ours.
const listed = (h, key, t) => {
  if (!t.always && h.own?.some(o => o.name.trim().toLowerCase() === t.name.toLowerCase())) return false;
  if (h.show?.[key] && !t.always) return h.show[key] === 'yes';
  return !t.for || h.items.some(i => t.for.includes(i.kind));
};
export const tasksFor = h => Object.entries(TASKS).filter(([key, t]) => listed(h, key, t));
export const tasksLeft = h => Object.entries(TASKS).filter(([key, t]) => !listed(h, key, t) && !h.own?.some(o => o.name.trim().toLowerCase() === t.name.toLowerCase()));

function row(base, last, from) {
  if (!last) return { ...base, group: 'unknown', rank: 0, text: 'No record yet' };
  const by = addMonths(last, base.months), left = -since(by);
  const text = left < 0 ? `Was due ${nice(by)}` : left === 0 ? 'Due today' : left <= 45 ? `In ${plural(left, 'day')}` : `By ${nice(by)}`;
  return { ...base, last, by, from, group: left <= 0 ? 'now' : 'later', rank: left, text };
}

export function due(h) {
  const known = tasksFor(h).map(([key, t]) => {
    let last = lastDone(h, key), from = 'done';
    // Alarms are replaced by age, so the year on the back counts when there's no record. The oldest one decides.
    if (key === 'alarms' && !last) {
      const years = h.items.filter(i => i.kind === 'alarm' && i.year).map(i => i.year).sort();
      if (years.length) { last = `${years[0]}-01-01`; from = 'made'; }
    }
    return row({ ...t, key }, last, from);
  });
  const own = (h.own || []).map(o => row({ key: o.id, own: true, name: o.name, months: o.months, icon: 'due', self: true, what: '' }, o.last, 'done'));
  return [...known, ...own].sort((a, b) => a.rank - b.rank);
}

// Papers with an end date: due now inside 30 days.
export const ending = h => (h.papers || []).filter(p => p.ends).map(p => {
  const left = -since(p.ends);
  return { ...p, left, group: left <= 30 ? 'now' : 'later', text: left < 0 ? `Ran out ${nice(p.ends)}` : left === 0 ? 'Runs out today' : left <= 60 ? `Runs out in ${plural(left, 'day')}` : `Runs out ${nice(p.ends)}` };
}).sort((a, b) => a.ends.localeCompare(b.ends));
