/* Small helpers shared by the app and the for-sale page. */
export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const num = n => Number(n).toLocaleString('en-US');
export const money = n => Number(n).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2 });
export const id = () => Math.random().toString(36).slice(2, 9);
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
export const addMonths = (s, n) => { const d = day(s), at = d.getDate(); d.setMonth(d.getMonth() + n); if (d.getDate() !== at) d.setDate(0); return iso(d); };
export const since = s => Math.round((day(iso(new Date())) - day(s)) / 864e5);
export const nice = s => day(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const list = a => new Intl.ListFormat('en').format(a);
export const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(day(s)) === s;
