/* The page a buyer sees. It reads the car out of the link and stores nothing.
   Anyone can write such a link, so every value is checked and escaped. */
import { PAINTS, SHAPES, carArt, scene } from './art.js?v=3';
import { TOP, qrSvg, unpack } from './share.js?v=3';
import { $, esc, isDate, money, nice, num, plural } from './util.js?v=3';

const whole = (v, top) => Number.isInteger(v) && v >= 0 && v <= top ? v : 0;
const text = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';

function read(d) {
  if (d?.v !== 1 || !text(d.t, 80)) return null;
  const phone = text(d.f, 24);
  return {
    title: text(d.t, 80), miles: whole(d.m, 999999), guess: d.g === 1, on: isDate(d.on) ? d.on : '', price: whole(d.p, 999999), phone, tel: phone.replace(/[^\d+]/g, ''),
    look: { shape: Object.hasOwn(SHAPES, d.l?.[0]) ? d.l[0] : 'sedan', paint: Object.hasOwn(PAINTS, d.l?.[1]) ? d.l[1] : 'blue' }, count: whole(d.n, 9999),
    records: (Array.isArray(d.r) ? d.r : []).slice(0, TOP).filter(r => Array.isArray(r) && isDate(r[0])).map(r => ({ date: r[0], miles: whole(r[1], 999999), shop: text(r[2], 50), work: text(r[3], 200) })),
  };
}

const page = c => {
  const more = Math.max(0, c.count - c.records.length), first = c.records.at(-1);
  return `<div class="stack"><section class="offer"><div><h1 class="huge">${esc(c.title)}</h1><p class="lead num">${c.guess ? 'About ' : ''}${num(c.miles)} miles${c.on ? ` as of ${nice(c.on)}` : ''}</p></div>
      <div class="when">${c.price ? `<b class="price num">${money(c.price)}</b>` : ''}${c.tel ? `<a class="btn" href="tel:${esc(c.tel)}">Call ${esc(c.phone)}</a>` : ''}</div></section>
    <section class="tight"><h2>${first ? `${plural(c.count || c.records.length, 'service record')}` : 'No service records'}</h2>
      ${first ? `<ol class="timeline">${c.records.map(r => `<li><div class="card"><h3>${esc(r.work)}</h3><p class="soft num">${nice(r.date)} at ${num(r.miles)} miles${r.shop ? `, ${esc(r.shop)}` : ''}</p></div></li>`).join('')}</ol>` : ''}
      ${more ? `<p>Plus ${plural(more, 'older record')}. Ask the owner for the full PDF.</p>` : ''}</section>
    <section class="card tight"><h2>Before you buy</h2><p>The owner entered these records, and nobody has verified them. Ask to see the receipts, have a mechanic you choose look at the car, and check the VIN for open recalls at <a href="https://www.nhtsa.gov/recalls">NHTSA</a>.</p></section>
    <p class="soft small">Made with the <a href="./">Car care demo</a> from Thompson SWE Labs. Everything on this page came inside the link you opened.</p></div>`;
};

const sign = (c, link) => `<div class="noprint head"><p>This prints on one page. Tape it inside the window.</p><button class="btn" id="print">Print it</button></div>
  <section class="sign"><p class="fs">For sale</p><h1>${esc(c.title)}</h1><p class="facts num">${c.guess ? 'About ' : ''}${num(c.miles)} miles${c.price ? `<b>${money(c.price)}</b>` : ''}</p>
    <div class="signrow"><div>${qrSvg(link)}</div><div><p class="scan">Scan to see its service history</p><svg class="carpic" viewBox="-6 -4 312 126" aria-hidden="true">${carArt(c.look)}</svg></div></div>
    ${c.phone ? `<p class="call num">${esc(c.phone)}</p>` : ''}</section>`;

async function show() {
  let c = null;
  try { c = read(await unpack(location.hash.slice(1))); } catch { /* cut-off or mistyped link */ }
  if (!c) { $('#main').innerHTML = '<div class="stack"><h1>This link looks cut off</h1><p>Ask the owner to send it again, or scan the code on the sign once more.</p></div>'; return; }
  document.title = `${c.title} for sale`;
  if (new URLSearchParams(location.search).has('sign')) {
    document.body.classList.add('signpage');
    $('#main').innerHTML = sign(c, `${location.origin}${location.pathname}${location.hash}`);
    $('#print').addEventListener('click', () => print());
  } else {
    $('#hero').innerHTML = scene(c.look, 'green', `Drawing of the ${esc(c.title)}`);
    $('#main').innerHTML = page(c);
  }
}
addEventListener('hashchange', show);
show();
