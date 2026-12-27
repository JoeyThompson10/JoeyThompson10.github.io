/* Car care demo. Cars and records live in this browser.
 Outside calls: NHTSA's free VIN and recall lookups, and the photo relay, which
 hands a photo to a model on Joey's PC and gets the fields back.
 Screens are in SCREENS near the end. Short forms open in one <dialog>.
 Bump ?v= here, in quote.js, sale.js and the two pages when a file changes. */
import { BASE, LIGHTS, RENEWALS, RISKS, SERVICES, STATES, lookUpCode, risksFor, stateOf } from './data.js?v=3';
import { PAINTS, SHAPES, carArt, climateMap, icon, lamp, scene } from './art.js?v=3';
import { readLines, review, writeLines } from './quote.js?v=3';
import { MOST, pdfPages } from './pages.js?v=7';
import { TOP, pack, qrSvg } from './share.js?v=3';
import { $, addMonths, ago, day, esc, id, isDate, iso, list, money, nice, num, plural, since } from './util.js?v=3';

const KEY = 'car-care-demo-v1';
const title = c => `${c.year} ${c.make} ${c.model}`;
// NHTSA shouts. HONDA becomes Honda; BMW and GMC stay.
const calm = s => s.length > 3 ? s.toLowerCase().replace(/(^|[\s-])\w/g, x => x.toUpperCase()) : s;

const blank = () => ({ zip: '', current: null, cars: [], shops: [] });
let state = blank();
try { state = JSON.parse(localStorage.getItem(KEY)) || state; localStorage.removeItem('family-driver-demo-v1'); } catch { /* start fresh */ }
// Fill in what older saved data lacks.
state.shops ||= [];
const PAINT_KEYS = Object.keys(PAINTS);
const fillIn = (c, i) => { c.log ||= [{ date: c.milesOn, miles: c.miles }]; c.renew ||= {}; c.links ||= []; c.look ||= { shape: 'sedan', paint: PAINT_KEYS[i % 3 === 0 ? 1 : i % 3 === 1 ? 0 : 5] }; return c; };
state.cars.forEach(fillIn);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep going in memory */ } };
// A car someone sold or gave away stays saved, with c.gone set, but leaves every screen except the Garage's list.
const cars = () => state.cars.filter(c => !c.gone);
const car = () => cars().find(c => c.id === state.current) || cars()[0];

const sampleCar = () => ({
  id: id(), look: { shape: 'sedan', paint: 'blue' }, renew: { reg: ago(-19), ins: ago(-96) }, links: [], year: '2016', make: 'Honda', model: 'Civic', vin: '', electric: false, miles: 84210, milesOn: ago(41), log: [{ date: ago(41), miles: 84210 }], recalls: null, records: [
    { id: id(), date: ago(205), miles: 78900, shop: 'Main Street Auto', total: 64.5, items: ['oil', 'rotate'] },
    { id: id(), date: ago(290), miles: 76400, shop: 'Done at home', total: 21.99, items: ['air'] },
    { id: id(), date: ago(300), miles: 76100, shop: 'Main Street Auto', total: 0, items: ['brakes'] },
    { id: id(), date: ago(410), miles: 72300, shop: 'Main Street Auto', total: 189, items: [], other: 'Transmission fluid' },
  ],
});

/* ---------- NHTSA lookups (free, no key) ---------- */

async function get(url) {
  const r = await fetch(url, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(`NHTSA answered ${r.status}`);
  return r.json();
}

const shapeOf = s => /pickup|truck/i.test(s) ? 'truck' : /van/i.test(s) ? 'van' : /utility|suv|crossover/i.test(s) ? 'suv' : /hatch|wagon/i.test(s) ? 'hatch' : 'sedan';

async function decode(vin) {
  const x = (await get(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${encodeURIComponent(vin)}?format=json`)).Results[0];
  if (!x.Make || !x.Model || !x.ModelYear) return null;
  return { vin, year: x.ModelYear, make: calm(x.Make), model: x.Model, shape: shapeOf(x.BodyClass), electric: /electric/i.test(x.FuelTypePrimary) && !x.FuelTypeSecondary, doubt: x.ErrorCode.split(',').some(c => c.trim() === '1') };
}

async function checkRecalls(c) {
  c.recalls = { state: 'loading' };
  try {
    const q = new URLSearchParams({ make: c.make, model: c.model, modelYear: c.year });
    const list = (await get(`https://api.nhtsa.gov/recalls/recallsByVehicle?${q}`)).results;
    c.recalls = { state: 'done', on: iso(new Date()), list: list.map(r => ({ part: calm(r.Component.split(':')[0]), risk: r.Consequence, campaign: r.NHTSACampaignNumber })) };
  } catch { c.recalls = { state: 'failed' }; }
  save();
  if (car() === c && route() === 'due') paintRecalls(c);
}

/* ---------- Rules ---------- */

// What this ZIP code's climate adds to the list. Always at least one, so the idea shows.
function climate(zip) {
  const risks = Object.entries(risksFor(zip)).sort((a, b) => b[1] - a[1]);
  const strong = risks.filter(([, v], i) => v >= 2 || i === 0), out = {};
  for (const [k] of strong) out[RISKS[k].key] ||= RISKS[k].why;
  return out;
}

const servicesFor = c => Object.entries(SERVICES).filter(([, s]) => !(c.electric && s.gas));

function due(c) {
  const cl = climate(state.zip), fits = servicesFor(c).map(([k]) => k);
  return [...BASE, ...Object.keys(cl)].filter(k => fits.includes(k)).map(k => {
    const s = SERVICES[k];
    const last = c.records.filter(r => r.items.includes(k)).sort((a, b) => b.date.localeCompare(a.date))[0];
    const row = { ...s, key: k, why: cl[k] || '' };
    if (!last) return { ...row, group: 'unknown', rank: 0, text: 'No record yet' };
    const by = day(addMonths(last.date, s.months));
    const days = -since(iso(by));
    const miles = s.miles ? last.miles + s.miles - c.miles : Infinity;
    const late = miles <= 0 || days <= 0;
    const text = miles < 0 ? `${num(-miles)} miles overdue` : miles === 0 ? 'Due today' : days <= 0 ? `Was due ${nice(iso(by))}`
      : s.miles ? `In ${num(miles)} miles, or by ${nice(iso(by))}` : `By ${nice(iso(by))}`;
    return { ...row, group: late ? 'now' : 'later', rank: Math.min(miles / (s.miles || 1), days / (s.months * 30)), text, last, by: iso(by) };
  }).sort((a, b) => a.rank - b.rank);
}

// Paperwork with a date: due now inside 30 days.
const renewals = c => Object.entries(RENEWALS).filter(([k]) => c.renew[k]).map(([k, x]) => {
  const left = -since(c.renew[k]);
  return { ...x, key: k, by: c.renew[k], group: left <= 30 ? 'now' : 'later', text: left < 0 ? `Expired ${nice(c.renew[k])}` : left === 0 ? 'Expires today' : left <= 60 ? `Expires in ${plural(left, 'day')}, on ${nice(c.renew[k])}` : `Expires ${nice(c.renew[k])}` };
}).sort((a, b) => a.by.localeCompare(b.by));

const summary = c => {
  const d = due(c), now = [...d, ...renewals(c)].filter(x => x.group === 'now').length, un = d.filter(x => x.group === 'unknown').length;
  return now ? { tone: 'stop', text: `${plural(now, 'thing')} due now` } : un ? { tone: 'soon', text: `${plural(un, 'thing')} with no record yet` } : { tone: 'fine', text: 'Nothing due right now' };
};

// Guess today's mileage from how fast real odometer readings have climbed.
// Confirmed guesses are never treated as readings, so a guess can't feed the next one.
function estimate(c) {
  const pts = [...c.records, ...c.log].filter(p => since(p.date) <= 550).sort((a, b) => a.date.localeCompare(b.date) || a.miles - b.miles);
  if (pts.length < 2) return null;
  const a = pts[0], b = pts.at(-1), days = since(a.date) - since(b.date), rate = (b.miles - a.miles) / days;
  if (days < 14 || !(rate > 0 && rate < 300)) return null;
  const total = Math.round((b.miles + rate * since(b.date)) / 10) * 10;
  return total > c.miles ? { total, added: total - c.miles } : null;
}

function setMiles(c, miles, guess = false) {
  c.miles = miles; c.milesOn = iso(new Date()); c.guess = guess;
  if (!guess) c.log = [...c.log.filter(p => p.date !== c.milesOn), { date: c.milesOn, miles }];
}

function nudge(c, stale) {
  if (stale < 30) return '';
  const e = estimate(c);
  return `<section class="card tight">${e ? `<h2>About ${num(e.added)} more miles?</h2><p>It’s been ${plural(stale, 'day')} since your last update. Going by your past entries, you should be near <b class="num">${num(e.total)}</b>. No location tracking, just math.</p>`
    : `<h2>Still about ${num(c.miles)} miles?</h2><p>What’s due depends on this number, and it’s been ${plural(stale, 'day')}.</p>`}
    <div class="row"><button class="btn" data-do="${e ? 'milesGuess' : 'miles'}">${e ? 'That’s close' : 'Update it'}</button><button class="btn2" data-do="${e ? 'miles' : 'milesOk'}">${e ? 'Enter exact miles' : 'Still right'}</button></div></section>`;
}

/* ---------- Screens ---------- */

const TONES = { stop: 'Stop', soon: 'Soon', fine: 'Not urgent' };
const chip = (tone, text) => `<span class="chip ${tone}">${text}</span>`;
const land = () => { const r = risksFor(state.zip); return r.salt >= 2 ? 'snow' : r.heat >= 3 || r.sun >= 3 ? 'warm' : 'green'; };
const carPic = c => `<svg class="carpic" viewBox="-6 -4 312 126" aria-hidden="true">${carArt(c.look)}</svg>`;
const photoNote = '<p class="soft small">Your photo goes to Joey’s computer to be read, then it’s deleted. Any location saved in it is removed first.</p>';
const TAKES_PDF = ['inspection', 'estimate'];
const photoInput = (kind, label, cls) => `<div><input type="file" id="photo" data-kind="${kind}" accept="image/*${TAKES_PDF.includes(kind) ? ',application/pdf,.pdf' : ''}"><label for="photo" class="${cls} wide">${icon('camera')}${label}</label></div>${TAKES_PDF.includes(kind) ? photoNote.replace('Your photo goes', 'Your photo or PDF goes') : photoNote}`;

function addScreen() {
  const first = !cars().length;
  return `<div class="stack narrow">
    ${first ? '<div class="tight"><h1 class="huge">Look after your car without learning about cars.</h1><p class="lead">Add your car, snap your receipts, and see what it needs and when.</p></div>' : '<div><a href="#garage">Garage</a><h1 class="gap">Add a car</h1></div>'}
    <form class="card" id="vinForm">
      ${first ? '<h2>Add your car</h2>' : ''}
      <label class="f">VIN<input class="vin" name="vin" required maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="vinHelp"></label>
      <p class="soft small" id="vinHelp">It’s the 17-character code on your insurance card and registration. It’s also on the dashboard, seen through the windshield on the driver’s side.</p>
      <p class="bad" id="vinErr" role="alert" hidden></p>
      <button class="btn wide big">Find my car</button>
      <button type="button" class="btn2 wide" data-do="manualCar">I don’t have the VIN</button>
    </form>
    ${first ? `<div class="tight"><button class="btn2 wide" data-do="sample">Look around with a sample car</button><button class="plain" data-do="loadBackup">Open a copy I saved before</button></div>
    ${goneCars()}
    <p class="soft small">This is an early demo. Your VIN and the car’s make, model and year are looked up with NHTSA, the US road safety agency. Photos you choose go to Joey’s computer to be read, then they’re deleted. Everything else stays in this browser. <a href="/labs/">Thompson SWE Labs</a></p>` : ''}
  </div>`;
}

const GONE = { sold: ['I sold it', 'Sold'], gave: ['I gave it to someone', 'Given away'], wrecked: ['It was wrecked', 'Wrecked'], other: ['Another reason', 'Put away'] };
const goneCars = () => {
  const gone = state.cars.filter(c => c.gone);
  return gone.length ? `<section class="tight"><h2>Cars you put away</h2><ul class="list">${gone.map(c => `<li class="head"><div><b>${esc(title(c))}</b><p class="soft small num">${GONE[c.gone.why][1]}, ${nice(c.gone.on)}. ${plural(c.records.length, 'record')} kept.</p></div><div class="links"><button class="plain small" data-do="bringBack" data-id="${esc(c.id)}" aria-label="Bring back the ${esc(title(c))}">Bring back</button><button class="plain small bad" data-do="deleteCar" data-id="${esc(c.id)}" aria-label="Delete the ${esc(title(c))}">Delete</button></div></li>`).join('')}</ul></section>` : '';
};

function garageScreen() {
  return `<div class="stack"><h1>Garage</h1>
    <div class="grid">${cars().map(c => { const s = summary(c); return `<article class="card carcard"><button class="open" data-do="openCar" data-id="${esc(c.id)}">${carPic(c)}<b>${esc(title(c))}</b><span class="soft num">${num(c.miles)} miles</span>${chip(s.tone, s.text)}</button><div class="links"><button class="plain small" data-do="look" data-id="${esc(c.id)}" aria-label="Change how the ${esc(title(c))} looks">Change its look</button><button class="plain small" data-do="putAway" data-id="${esc(c.id)}" aria-label="Remove the ${esc(title(c))}">Remove car</button></div></article>`; }).join('')}
      <a class="card addcar" href="#add"><span aria-hidden="true">+</span>Add another car</a></div>
    ${goneCars()}
    <section class="tight"><h2>My mechanics</h2>
      ${state.shops.length ? `<ul class="grid plainlist">${state.shops.map(x => `<li class="card">${shopCard(x, askFor(car()))}<button class="plain small" data-do="editShop" data-id="${esc(x.id)}" aria-label="Edit ${esc(x.name)}">Edit</button></li>`).join('')}</ul>` : '<p>Save the shop you use, and you can call or text them right from what’s due.</p>'}
      <div><button class="btn2" data-do="addShop">Add a mechanic</button></div></section>
    <div class="grid">
      ${installed() ? '' : `<section class="card tight">${icon('phone')}<h2>Put it on your phone</h2><p>Add an icon to your home screen, and it opens like any other app.</p><div><button class="btn2" data-do="install">Show me how</button></div></section>`}
      <section class="card tight">${icon('save')}<h2>Switching phones?</h2><p>Your cars save by themselves on this phone or computer. To move them to another one, or just to be safe, save a copy.${safariNote()}</p><div class="row"><button class="btn2" data-do="backup">Save a copy</button><button class="btn2" data-do="loadBackup">Open a copy</button></div></section>
      <section class="card sunny tight"><h2>What do you think?</h2><p>Three quick questions. Your answers open as an email to Joey.</p><div><button class="btn" data-do="feedback">Answer three questions</button></div></section></div>
    <section><p class="soft small">This is a demo. Your cars, records and mechanics are kept in this browser only, so they won’t show up on another phone. Lookups send the VIN, or the make, model and year, to NHTSA. Photos go to Joey’s computer to be read, then they’re deleted.</p>
    <button class="plain" data-do="reset">Start the demo over</button></section></div>`;
}

function dueScreen(c) {
  const rows = due(c), papers = renewals(c), stale = since(c.milesOn);
  const item = d => `<li class="card item ${d.group}"><span class="tile">${icon(d.key)}</span><div><h3>${d.name}</h3>${d.group === 'now' ? `<button class="plain bad num" data-do="book" data-key="${d.key}">${d.text}. Book it</button>` : `<p class="num">${d.text}</p>`}
    ${d.last ? `<div class="life" aria-hidden="true"><i style="width:${Math.round(Math.min(1, Math.max(0.03, 1 - d.rank)) * 100)}%"></i></div>` : ''}
    ${d.why ? `<p class="small soft">For your area (${esc(state.zip)}): ${d.why}</p>` : ''}
    <button class="plain small" data-do="remind" data-key="${d.key}" aria-label="Add to calendar: ${d.name}">Add to calendar</button>
    <details><summary>What is this?</summary><p>${d.what}</p><p class="gap"><b>Say to the shop:</b> “${d.ask}”</p>${d.last ? `<p class="soft small num gap">Last done ${nice(d.last.date)} at ${num(d.last.miles)} miles.</p>` : ''}${d.group === 'now' ? '' : `<button class="plain" data-do="book" data-key="${d.key}">Contact my mechanic</button>`}</details></div></li>`;
  const paper = p => `<li class="card item ${p.group}"><span class="tile">${icon(p.key)}</span><div><h3>${p.name}</h3><p class="num ${p.group === 'now' ? 'bad' : ''}">${p.text}</p><div class="links"><button class="plain small" data-do="renewed" data-key="${p.key}" aria-label="I renewed it: ${p.name}">I renewed it</button><button class="plain small" data-do="remind" data-key="${p.key}" data-paper="1" aria-label="Add to calendar: ${p.name}">Add to calendar</button></div></div></li>`;
  const group = (k, h, note = '') => { const g = [...papers.filter(p => p.group === k && k === 'now').map(paper), ...rows.filter(d => d.group === k).map(item)]; return g.length ? `<section class="tight"><h2>${h}</h2>${note}<ul class="grid plainlist">${g.join('')}</ul></section>` : ''; };
  const later = papers.filter(p => p.group === 'later');
  return `<div class="stack">
    <section class="dash"><div><h1>${esc(title(c))}</h1>
      <p class="odo" role="img" aria-label="${num(c.miles)} miles">${String(c.miles).padStart(6, '0').split('').map(x => `<i>${x}</i>`).join('')}<span>miles</span></p></div>
      <div class="when"><span>${c.guess ? 'Estimated. ' : ''}${stale ? `Updated ${plural(stale, 'day')} ago` : 'Updated today'}</span><button class="btn" data-do="miles">Update mileage</button></div></section>
    ${nudge(c, stale)}
    ${group('now', 'Do now')}
    ${group('unknown', 'We don’t know yet', '<p>Add the last receipt if you have it. If you don’t, ask the shop to check these on your next visit.</p>')}
    ${group('later', 'Coming up')}
    <section class="tight"><h2>Paperwork</h2>
      ${later.length ? `<ul class="grid plainlist">${later.map(paper).join('')}</ul>` : ''}
      ${papers.length ? '' : '<p>Add your registration, insurance and emissions dates, and they join this list before they run out.</p>'}
      <div><button class="btn2" data-do="papers">${papers.length ? 'Change dates' : 'Add renewal dates'}</button></div></section>
    <section class="tight" id="recalls"></section>
    ${climateBox()}
    <p class="soft small">These are typical intervals. Your owner’s manual has the right ones for this car.</p></div>`;
}

let mapOf = '';
function climateBox() {
  const st = stateOf(state.zip), risks = risksFor(state.zip), order = Object.keys(RISKS).sort((a, b) => risks[b] - risks[a]);
  const on = mapOf || order[0], column = 3 + ['heat', 'sun', 'salt', 'cold'].indexOf(on), words = ['Very low', 'Low', 'Medium', 'High'];
  return `<section class="card climate" id="climate"><div class="tight"><h2>${st ? `What ${STATES[st][0]} does to a car` : 'What your climate does to a car'}</h2>
      <p>${risks[on] >= 2 ? `${RISKS[on].why} That’s why “${SERVICES[RISKS[on].key].name.toLowerCase()}” is on your list.` : `${RISKS[on].name} isn’t a big worry where you live.`}</p>
      <div class="risks" role="group" aria-label="Show on the map">${order.map(k => `<button data-do="risk" data-key="${k}" aria-pressed="${k === on}"><span>${RISKS[k].name}</span><i aria-hidden="true" class="dots r${risks[k]}"></i><span class="soft">${words[risks[k]]}</span></button>`).join('')}</div>
      <p class="small"><b>Stand-in data.</b> These are rough guesses by state, made to show the idea. Real climate numbers by ZIP code come next.</p>
      <div><button class="plain" data-do="zip">Change ZIP code (${esc(state.zip) || 'none yet'})</button></div></div>
    <div>${climateMap(STATES, column, st)}<p class="scale small" aria-hidden="true"><span>Lower ${RISKS[on].name.toLowerCase()} risk</span><i class="r0"></i><i class="r1"></i><i class="r2"></i><i class="r3"></i><span>Higher</span></p></div></section>`;
}

/* ---------- Second opinions: a quote, a light or a code ---------- */

function checkScreen(c) {
  const q = c.quote;
  return `<div class="stack"><div class="tight"><h1>Get a second opinion</h1><p class="lead">For when the shop, the dashboard or a code reader says something you don’t understand.</p></div>
    <div class="grid three">
      <section class="card ask quote">${icon('quote')}<h2>The shop gave me a quote</h2><p>See which jobs make sense for this car, which can probably wait, and what to ask.</p><button class="btn wide" data-do="quote">Check a quote</button>${q ? `<a class="plainlink" href="#quote">Open the one from ${nice(q.on)}</a>` : ''}</section>
      <section class="card ask light">${icon('bulb')}<h2>A warning light came on</h2><p>Find out what it means and whether it’s safe to keep driving.</p><button class="btn wide" data-do="light">Check a light</button></section>
      <form class="card ask code" id="codeForm">${icon('code')}<h2>I have a trouble code</h2><label class="f">Code, like P0420<input class="vin" name="code" required maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><p class="bad" id="codeErr" role="alert" hidden></p><button class="btn wide">Explain it</button></form>
    </div>
    <p class="soft small">This is general guidance from your own records and typical intervals. It isn’t a diagnosis, and it doesn’t judge prices.</p></div>`;
}

const VERDICT = { ok: ['fine', 'Makes sense'], ask: ['soon', 'Ask first'], wait: ['wait', 'Can probably wait'] };
function quoteScreen(c) {
  if (!c.quote) return checkScreen(c);
  const { rows, waits, waitCost, cost, priced } = review(c, c.quote.lines), asks = rows.filter(r => r.tone === 'ask').length;
  const big = waits ? `${waits} of ${plural(rows.length, 'job')} can probably wait` : asks ? `Ask about ${asks} of ${plural(rows.length, 'job')} before you say yes` : 'This quote fits your car’s history';
  return `<div class="stack"><div class="tight"><a href="#check">Second opinions</a><h1 class="gap">${big}</h1>
      <p class="lead num">${c.quote.shop ? `${esc(c.quote.shop)}, ` : ''}${nice(c.quote.on)}.${cost ? ` ${waitCost ? `That’s ${money(waitCost)} of the ${money(cost)} listed${priced ? '' : ', though some jobs have no price'}.` : `${money(cost)} listed${priced ? '' : ', though some jobs have no price'}.`}` : ''}</p></div>
    <div class="split" role="img" aria-label="${rows.filter(r => r.tone === 'ok').length} make sense, ${asks} to ask about, ${waits} can probably wait">${['ok', 'ask', 'wait'].map(t => rows.filter(r => r.tone === t).map(() => `<i class="${VERDICT[t][0]}"></i>`).join('')).join('')}</div>
    ${['ok', 'ask', 'wait'].map(t => { const g = rows.filter(r => r.tone === t); return g.length ? `<section class="tight"><h2>${VERDICT[t][1]}</h2><ul class="grid plainlist">${g.map(r => `<li class="card verdict ${VERDICT[t][0]}"><div class="head top"><h3>${esc(r.name)}</h3>${r.price == null ? '' : `<b class="num">${money(r.price)}</b>`}</div><p><b>${r.head}.</b> ${r.text}</p><p class="say">“${esc(r.ask)}”</p></li>`).join('')}</ul></section>` : ''; }).join('')}
    <div class="row"><button class="btn" data-do="copyAsks">Copy the questions</button><button class="btn2" data-do="editQuote">Fix the list</button><button class="btn2" data-do="dropQuote">Remove this quote</button></div>
    <p class="soft small">Based on ${plural(c.records.length, 'record')} saved here and typical intervals. A mechanic who has seen the car may know something this doesn’t, so ask before you decide. Never put off brakes, tires, steering or a red warning light.</p></div>`;
}

function paintRecalls(c) {
  const r = c.recalls, link = '<a href="https://www.nhtsa.gov/recalls">Check your exact car at NHTSA</a>';
  let body;
  if (!r || r.state === 'loading') body = '<p class="soft">Checking with NHTSA. This can take a few seconds…</p>';
  else if (r.state === 'failed') body = `<p>The recall check didn’t go through. ${link}, or <button class="plain" data-do="recalls">try again</button>.</p>`;
  else if (!r.list.length) body = `<p>None listed for a ${esc(title(c))}. ${link} to be sure.</p>`;
  else body = `<p>${plural(r.list.length, 'recall')} went out for the ${esc(title(c))}. Some may not apply to yours, or may already be fixed. ${link}. A dealer usually does the repair for free.</p>
    <details><summary>See what they cover</summary><ul class="list">${r.list.map(x => `<li class="block"><h3>${esc(x.part)}</h3><p class="small">${esc(x.risk)}</p><p class="soft small">Campaign ${esc(x.campaign)}</p></li>`).join('')}</ul></details>`;
  $('#recalls').innerHTML = `<h2>Safety recalls</h2>${body}`;
}

const sorted = c => [...c.records].sort((a, b) => b.date.localeCompare(a.date));
const work = r => [...r.items.map(k => SERVICES[k].name), r.other].filter(Boolean).join(', '); // raw text: escape it in HTML

/* A link the shop texted: the address, plus what the owner's screenshots of it said. */
const CONDITION = { now: ['stop', 'Needs attention'], soon: ['soon', 'Watch it'], good: ['fine', 'Looks good'] };
const condition = s => s ? chip(...CONDITION[s]) : '<span class="chip unclear">Not clear, check the report</span>';
function linkCards(c) {
  if (!c.links.length) return '';
  return `<section class="tight"><h2>From the shop</h2><ul class="grid plainlist">${[...c.links].sort((a, b) => b.on.localeCompare(a.on)).map(x => {
    const of = s => x.items.filter(i => i.status === s), key = esc(x.id), name = esc(x.shop);
    return `<li class="card tight"><div><h3>${name}</h3><p class="soft small num">Sent ${nice(x.on)}</p></div>
      ${x.items.length ? `<div class="chips">${Object.entries(CONDITION).filter(([k]) => of(k).length).map(([k, [tone, label]]) => chip(tone, `${of(k).length} ${label.toLowerCase()}`)).join('')}${of(null).length ? `<span class="chip unclear">${of(null).length} not clear</span>` : ''}</div>
      <details><summary>What the shop found</summary><ul class="list">${['now', 'soon', 'good', null].flatMap(of).map(i => `<li><b>${esc(i.name)}</b> ${condition(i.status)}${i.note ? `<p class="small">${esc(i.note)}</p>` : ''}</li>`).join('')}</ul></details>`
        : `<p class="small">${x.url ? 'Only the link is saved so far. Shops’ links stop working after a while, so add a PDF or screenshots to keep what it says.' : 'Add the PDF or screenshots, and the app lists what the shop found.'}</p>`}
      <div class="row">${x.url ? `<a class="btn2" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Open the link</a>` : ''}<button class="btn2" data-do="linkShots" data-id="${key}">Add pages</button></div>
      <div class="links">${of('now').length + of('soon').length ? `<button class="plain small" data-do="linkQuote" data-id="${key}">Get a second opinion</button>` : ''}<button class="plain small" data-do="removeLink" data-id="${key}" aria-label="Remove the report from ${name}, ${nice(x.on)}">Remove</button></div></li>`;
  }).join('')}</ul></section>`;
}

function recordsScreen(c) {
  const recs = sorted(c), spent = recs.reduce((t, r) => t + (r.total || 0), 0);
  return `<div class="stack"><div class="head"><h1>Records</h1><div class="row"><button class="btn" data-do="receipt">${icon('camera')}Add a receipt</button><button class="btn2" data-do="addLink">Add a shop report</button></div></div>
    ${linkCards(c)}
    ${recs.length ? `<div class="card stats num"><p><b>${recs.length}</b>${recs.length === 1 ? 'record' : 'records'}</p><p><b>${money(Math.round(spent))}</b>spent on care</p><p><b>${day(recs.at(-1).date).getFullYear()}</b>first record</p></div>
    <ol class="timeline">${recs.map(r => `<li><span class="tile">${icon(r.items[0] || 'repair')}</span><div class="card"><div class="head top"><h3>${esc(work(r))}</h3><b class="num">${r.total ? money(r.total) : 'No cost'}</b></div><p class="soft small num">${nice(r.date)} at ${num(r.miles)} miles, ${esc(r.shop)}</p><button class="plain small" data-do="removeRecord" data-id="${esc(r.id)}" aria-label="Remove ${esc(work(r))}, ${nice(r.date)}">Remove</button></div></li>`).join('')}</ol>` : `<div class="card empty">${carPic(c)}<p>No records yet. Even one old receipt helps the app work out what’s due.</p></div>`}</div>`;
}

function exportScreen(c) {
  const recs = sorted(c);
  if (!recs.length) return `<div class="stack"><h1>Share</h1><div class="card empty">${carPic(c)}<p>There’s nothing to hand over yet. Add a receipt and this car’s history starts here.</p><button class="btn" data-do="receipt">Add a receipt</button></div></div>`;
  return `<div class="stack"><div class="tight"><h1>Hand over the history</h1><p class="lead">Selling the car, or seeing a new shop? Give them a clean record of its care.</p></div>
    <div class="grid">
      <section class="card sunny tight">${carPic(c)}<h2>Selling it? Put it in the window</h2><p>Make a page for this car with its service history, and a sign with a QR code buyers can scan.</p><div><button class="btn wide" data-do="sell">Make a for-sale page</button></div></section>
      <section class="card tight">${icon('records')}<h2>Service history as a PDF</h2><p class="num">${plural(recs.length, 'record')} since ${day(recs.at(-1).date).getFullYear()}, up to ${num(c.miles)} miles.</p>
        <fieldset><legend>Include</legend>${c.vin ? '<label class="opt"><input type="checkbox" id="incVin" checked>The VIN</label>' : ''}<label class="opt"><input type="checkbox" id="incCost">What I paid</label></fieldset>
        <div class="row"><button class="btn" data-do="pdf">Save as PDF</button>${canShare() ? '<button class="btn2" data-do="share">Share it</button>' : ''}</div>
        <p class="soft small">The PDF says the owner entered these records and nobody has verified them.</p></section></div></div>`;
}

/* ---------- Render ---------- */

const SCREENS = { add: addScreen, garage: garageScreen, due: dueScreen, check: checkScreen, quote: quoteScreen, records: recordsScreen, export: exportScreen };
const TABS = [['garage', 'Garage'], ['due', 'What’s due'], ['check', 'Check'], ['records', 'Records'], ['export', 'Share']];
const route = () => { const r = location.hash.slice(1); return !cars().length ? 'add' : Object.hasOwn(SCREENS, r) ? r : 'garage'; };

function render() {
  const r = route(), c = car(), tab = r === 'quote' ? 'check' : r, wide = r === 'due' || (r === 'add' && !c);
  document.body.classList.toggle('solo', !c);
  document.title = `${r === 'add' ? 'Add your car' : TABS.find(([k]) => k === tab)[1]} | Car care demo`;
  $('#hero').innerHTML = wide ? scene(c ? c.look : { shape: 'hatch', paint: 'red' }, c ? land() : 'green', c ? `Drawing of your ${esc(title(c))}` : '') : '';
  $('#top').innerHTML = c ? `<div class="bar">${['garage', 'add'].includes(r) ? '<span></span>' : `<a class="pick" href="#garage">${esc(title(c))}</a>`}<span class="demo">Demo</span></div>` : '';
  $('#tabs').innerHTML = c ? TABS.map(([k, n]) => `<a href="#${k}" ${tab === k ? 'aria-current="page"' : ''}>${icon(k)}<span>${n}</span></a>`).join('') : '';
  $('#main').innerHTML = SCREENS[r](c);
  document.body.classList.toggle('hashero', wide);
  if (r === 'due') { if (!c.recalls || c.recalls.state === 'loading') checkRecalls(c); paintRecalls(c); }
}

function go(r) { if (location.hash === `#${r}`) { render(); scrollTo(0, 0); } else location.hash = r; }
function commit(msg) { save(); render(); if (msg) toast(msg); }
let toastT;
function toast(m) { $('#toast').textContent = m; clearTimeout(toastT); toastT = setTimeout(() => { $('#toast').textContent = ''; }, 3500); }

const sheet = $('#sheet');
let onSubmit = null;
function open(heading, body, submitLabel, fn, closeLabel = 'Cancel') {
  onSubmit = fn;
  sheet.setAttribute('aria-label', heading);
  sheet.innerHTML = `<form><h2>${esc(heading)}</h2>${body}<div class="row">${submitLabel ? `<button class="btn">${submitLabel}</button>` : ''}<button type="button" class="btn2" data-do="close">${closeLabel}</button></div></form>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
sheet.addEventListener('submit', e => {
  e.preventDefault();
  if (onSubmit(new FormData(e.target)) !== false) sheet.close();
});

const field = (label, name, value = '', attrs = '') => `<label class="f">${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const MILES = 'type="number" inputmode="numeric" min="0" max="999999" step="1" required';

/* ---------- Adding a car ---------- */

async function findCar(form) {
  const vin = form.vin.value.toUpperCase().replace(/[\s-]/g, ''), err = $('#vinErr'), btn = form.querySelector('.btn');
  const say = m => { err.textContent = m; err.hidden = false; };
  err.hidden = true;
  if (!/^[A-Z0-9]{17}$/.test(vin)) return say(`A VIN has 17 letters and numbers. This one has ${vin.length}.`);
  if (/[IOQ]/.test(vin)) return say('VINs never use the letters I, O or Q. Try a 1 or a 0 instead.');
  btn.disabled = true; btn.textContent = 'Looking it up…';
  let found, failed = false;
  try { found = await decode(vin); } catch { failed = true; }
  if (!form.isConnected) return; // they moved on while it was loading
  btn.disabled = false; btn.textContent = 'Find my car';
  if (failed) return say('The lookup didn’t go through. Try again, or tap “I don’t have the VIN” to type the car in.');
  if (!found) return say('No car matched that VIN. Check each character, or type the car in instead.');
  confirmCar(found);
}

function confirmCar(found) {
  const body = found ? `<p><b>${esc(title(found))}</b></p>${found.doubt ? '<p class="bad">One character in that VIN looks off. If this isn’t your car, cancel and check it.</p>' : ''}`
    : `<div class="two">${field('Year', 'year', '', `type="number" inputmode="numeric" min="1950" max="${new Date().getFullYear() + 2}" required`)}${field('Make', 'make', '', 'required maxlength="20" placeholder="Honda"')}</div>${field('Model', 'model', '', 'required maxlength="24" placeholder="Civic"')}
    <label class="opt"><input type="checkbox" name="electric">It’s fully electric</label>`;
  open(found ? 'Is this your car?' : 'Tell us about your car', `${body}${field('Mileage now', 'miles', '', MILES)}
    ${state.zip ? '' : `${field('Home ZIP code', 'zip', '', 'required inputmode="numeric" pattern="[0-9]{5}" maxlength="5" title="Five digits" autocomplete="off"')}<p class="soft small">The ZIP code is only for weather. Heat and road salt change what a car needs.</p>`}`, 'Add this car', fd => {
    const b = found || { vin: '', year: fd.get('year'), make: fd.get('make').trim(), model: fd.get('model').trim(), electric: !!fd.get('electric') };
    const c = { id: id(), vin: b.vin, year: b.year, make: b.make, model: b.model, electric: b.electric, look: { shape: b.shape || 'sedan', paint: PAINT_KEYS[state.cars.length % 3 === 0 ? 1 : state.cars.length % 3 === 1 ? 0 : 5] }, renew: {}, links: [], miles: Number(fd.get('miles')), milesOn: iso(new Date()), log: [{ date: iso(new Date()), miles: Number(fd.get('miles')) }], recalls: null, records: [] };
    if (fd.get('zip')) state.zip = fd.get('zip');
    state.cars.push(c); state.current = c.id; save(); go('due'); toast('Car added.');
  });
}

/* ---------- Mechanics ---------- */

// The words to text or say: the tapped job first, then anything else that is overdue.
function askFor(c, key) {
  const jobs = [...new Set([key, ...due(c).filter(d => d.group === 'now').map(d => d.key)].filter(Boolean))].map(k => SERVICES[k].name.toLowerCase());
  const want = jobs.length ? list(jobs) : 'a checkup';
  return `Hi, I’d like to make an appointment for my ${title(c)} (${num(c.miles)} miles). I need: ${want}. When could you fit me in?`;
}

function shopCard(x, text) {
  const tel = x.phone.replace(/[^\d+]/g, '');
  return `<h3>${esc(x.name)}</h3>${x.hours ? `<p class="soft small">Hours: ${esc(x.hours)}</p>` : ''}
    <div class="row acts">${tel ? `<a class="btn" href="tel:${tel}">Call</a>` : ''}${tel && x.texts ? `<a class="btn2" href="sms:${tel}?&body=${encodeURIComponent(text)}">Text</a>` : ''}${x.site ? `<a class="btn2" href="${esc(x.site)}" target="_blank" rel="noopener noreferrer">Website</a>` : ''}</div>`;
}

function bookSheet(key) {
  const text = askFor(car(), key);
  open(`Book: ${SERVICES[key].name.toLowerCase()}`, `<div class="tight"><h3>What to say</h3><p>${esc(text)}</p></div>
    <ul class="list">${state.shops.map(x => `<li class="block">${shopCard(x, text)}</li>`).join('')}</ul>
    <button type="button" class="plain" data-do="addShop" data-key="${key}">Add another mechanic</button>`, '', () => false, 'Close');
}

function shopForm(x, key) {
  open(x ? 'Edit mechanic' : 'Add a mechanic', `${key && !state.shops.length ? '<p>Save your mechanic once, then you can book from here.</p>' : ''}
    ${field('Shop or person', 'name', x?.name, 'required maxlength="50" autocomplete="off"')}
    ${field('Phone', 'phone', x?.phone, 'type="tel" maxlength="24" autocomplete="off"')}
    <label class="opt"><input type="checkbox" name="texts" ${x?.texts ? 'checked' : ''}>This number takes texts</label>
    ${field('Website or booking page', 'site', x?.site, 'inputmode="url" maxlength="200" autocapitalize="none" autocomplete="off"')}
    ${field('Hours (optional)', 'hours', x?.hours, 'maxlength="60" autocomplete="off" placeholder="Mon to Fri, 8 to 5"')}
    <p class="bad" id="shopErr" role="alert"></p>
    ${x ? `<button type="button" class="plain" data-do="removeShop" data-id="${x.id}">Remove this mechanic</button>` : ''}`, 'Save', fd => {
    const say = m => { $('#shopErr').textContent = m; return false; };
    const phone = fd.get('phone').trim(), digits = phone.replace(/\D/g, '').length;
    let site = fd.get('site').trim();
    if (!phone && !site) return say('Add a phone number or a website so you can reach them.');
    if (phone && (digits < 10 || digits > 15)) return say('Check the phone number. Include the area code.');
    if (site) {
      try {
        const u = new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`);
        if (!u.hostname.includes('.')) throw new Error('not a site');
        site = u.href;
      } catch { return say('Check the website. It should look like myshop.com.'); }
    }
    const next = { id: x?.id || id(), name: fd.get('name').trim(), phone, texts: !!fd.get('texts'), site, hours: fd.get('hours').trim() };
    state.shops = x ? state.shops.map(y => y.id === x.id ? next : y) : [...state.shops, next];
    commit('Mechanic saved.');
    if (key) { bookSheet(key); return false; }
  });
}

/* ---------- Receipts ---------- */

const RELAY = 'https://6fomm76cr3mnnc4gnejwui6nke0cuyvq.lambda-url.us-east-1.on.aws';
const pause = ms => new Promise(done => setTimeout(done, ms));
let photoUrl, scan = 0;

// Redrawing the photo makes it small enough to send and drops its hidden data, such as GPS.
async function shrink(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  const blob = await new Promise(done => cv.toBlob(done, 'image/jpeg', 0.88));
  if (!blob) throw new Error('could not shrink the photo');
  return blob;
}

// Returns the fields, or null when nothing is there to read it (the PC is off or busy).
async function readPhoto(blob, kind) {
  const ask = async (path, body) => {
    const res = await fetch(RELAY + path, { signal: AbortSignal.timeout(15000), ...(body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) });
    if (!res.ok) throw new Error(`relay answered ${res.status}`);
    return res.json();
  };
  const job = await ask('/jobs', { kind });
  if (!job.online) return null;
  const form = new FormData();
  Object.entries(job.upload.fields).forEach(([k, v]) => form.append(k, v));
  form.append('file', blob);
  if (!(await fetch(job.upload.url, { method: 'POST', body: form, signal: AbortSignal.timeout(45000) })).ok) throw new Error('upload failed');
  await ask(`/jobs/${job.id}/ready`, {});
  for (const end = Date.now() + (kind === 'light' ? 100000 : 60000); Date.now() < end;) {
    await pause(1200);
    const now = await ask(`/jobs/${job.id}`);
    if (now.status === 'done') return now.fields;
    if (now.status === 'failed') break;
  }
  throw new Error('not read');
}

async function onPhoto(file, kind) {
  const run = ++scan, show = {
    odometer: milesForm,
    receipt: f => receiptForm('photo', f),
    estimate: f => quoteForm(f, true),
    inspection: inspectionForm,
    light: f => (f.lights || []).some(k => LIGHTS[k]) ? lightResult(f.lights, true) : lightPick(f.note || 'The app couldn’t read a light clearly in that photo. That doesn’t mean the car is fine. If a light is on, tap the matching picture, or call a shop.'),
  }[kind];
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) { await onPdf(file, kind, run, show); return; }
  showing(file);
  open('Reading your photo…', `<img class="shot" alt="Your photo" src="${photoUrl}"><p role="status">${kind === 'light' ? 'This usually takes a few seconds, or up to a minute with several lights.' : 'This usually takes a few seconds.'}</p>`, '', () => false);
  let result;
  try {
    const fields = await readPhoto(await shrink(file), kind);
    result = fields || { note: OFF[kind] || 'Photo reading is off right now, so please type this one in.' };
  } catch { result = { note: `That photo couldn’t be read. Try a sharper one, or ${{ light: 'tap the matching picture', inspection: 'keep your screenshot and add it later' }[kind] || 'type it in'}.` }; }
  if (run === scan && sheet.open) show(result);
}
const OFF = { light: 'Photo reading is off right now, so please tap the matching picture.', inspection: 'Photo reading is off right now. Keep your file and add it later.' };
const showing = blob => { if (photoUrl) URL.revokeObjectURL(photoUrl); photoUrl = URL.createObjectURL(blob); };

// Reads a PDF one page at a time, then shows everything it found together.
async function onPdf(file, kind, run, show) {
  const live = () => run === scan && sheet.open, or = kind === 'inspection' ? 'add screenshots instead' : 'type it in';
  open('Reading your PDF…', '<div id="pdfPic"></div><p role="status" id="pdfStep">Opening it…</p>', '', () => false);
  let doc;
  try { doc = await pdfPages(file); } catch (e) {
    if (live()) show({ note: e.name === 'PasswordException' ? `That PDF is locked with a password. Save a copy without one, or ${or}.` : `That PDF couldn’t be opened. Try saving it again, or ${or}.` });
    return;
  }
  const n = doc.pictures.length, read = [];
  let missed = 0;
  for (const [i, blob] of doc.pictures.entries()) {
    if (!live()) return;
    if (i === 0) { showing(blob); $('#pdfPic').innerHTML = `<img class="shot" alt="First page" src="${photoUrl}">`; }
    $('#pdfStep').textContent = n > 1 ? `Reading part ${i + 1} of ${n}. Each takes a few seconds.` : 'This usually takes a few seconds.';
    try {
      const fields = await readPhoto(blob, kind);
      if (!fields) { if (live()) show({ note: OFF[kind] || 'Photo reading is off right now, so please type this one in.' }); return; }
      read.push(fields);
    } catch { missed++; }
  }
  if (!live()) return;
  if (!read.length) { show({ note: `That PDF couldn’t be read. Try again, or ${or}.` }); return; }
  const warn = [missed && `${missed} of ${n} parts couldn’t be read, so some of it is missing.`, doc.cut && `It’s a long PDF, so only the first ${MOST} parts were read.`].filter(Boolean).join(' ');
  show({ shop: read.map(f => f.shop).find(Boolean), items: read.flatMap(f => f.items || []), lines: read.flatMap(f => f.lines || []), warn });
}

function milesForm(f) {
  const c = car(), got = f && f.miles != null;
  open('Update mileage', `${f ? `<img class="shot" alt="Your dashboard" src="${photoUrl}"><p>${got ? 'Here is what the app read. Is it right?' : f.note || 'The mileage wasn’t clear in that photo, so please type it in.'}</p>` : '<p>It’s the total on the dashboard, not the trip meter.</p>'}
    ${got && f.miles < c.miles ? `<p class="bad">That’s lower than the ${num(c.miles)} you had before. Please double-check it.</p>` : ''}
    ${f ? '' : photoInput('odometer', 'Take a photo of the dashboard', 'btn2')}${field('Mileage now', 'miles', got ? f.miles : f ? '' : c.miles, MILES)}`, 'Save', fd => { setMiles(c, Number(fd.get('miles'))); commit('Mileage updated.'); });
}

function receiptPick() {
  open('Add a receipt', `<p>Take a photo and the app fills in the record. You check it before it saves.</p>
    ${photoInput('receipt', 'Take or choose a photo', 'btn')}
    <button type="button" class="btn2 wide" data-do="useSample">Try it with a sample receipt</button>
    <button type="button" class="btn2 wide" data-do="manual">No receipt, I’ll type it in</button>`, '', () => false);
}

/* ---------- Links from the shop ----------
   The app only saves the address. It can't read the page itself: shop software blocks other
   sites and bars automated reading, so the owner opens it and adds screenshots. */

// Finds the link, and the shop's name when the text says "your inspection from ...".
function readMessage(text) {
  const raw = text.match(/https?:\/\/[^\s<>"]+/i)?.[0] || text.match(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s<>"]+/i)?.[0];
  let url = '';
  try { if (raw) url = new URL(/^https?:/i.test(raw) ? raw.replace(/[.,!?)]+$/, '') : `https://${raw.replace(/[.,!?)]+$/, '')}`).href; } catch { /* not a link */ }
  const shop = text.replace(raw || '', '\n').match(/\bfrom\s+([^\n:!?]{2,50}?)\s*(?:[:!?\n.]|$)/i)?.[1] || '';
  return { url: url.length <= 500 ? url : '', shop: shop === shop.toUpperCase() ? shop.toLowerCase().replace(/(^|[\s-])\w/g, x => x.toUpperCase()) : shop };
}

function linkForm() {
  const c = car(), today = iso(new Date());
  open('Add a shop report', `<p>Did the shop send you an inspection? Paste the link or the whole text message. If you only have a PDF or screenshots, leave this blank.</p>
    <label class="f">Link or message (optional)<textarea name="msg" rows="4" maxlength="2000" autocapitalize="none"></textarea></label>
    <div class="two">${field('Shop', 'shop', '', 'required maxlength="50" autocomplete="off"')}${field('Date sent', 'on', today, `type="date" required max="${today}"`)}</div>
    <p class="bad" id="linkErr" role="alert"></p><p class="soft small">Anyone who has the link can open it, so it stays in this browser and is left off your for-sale page.</p>`, 'Next', fd => {
    const { url } = readMessage(fd.get('msg'));
    if (!url && fd.get('msg').trim()) { $('#linkErr').textContent = 'There’s no link in that. It should start with https://.'; return false; }
    const x = (url && c.links.find(l => l.url === url)) || { id: id(), url, items: [] };
    Object.assign(x, { shop: fd.get('shop').trim(), on: fd.get('on') });
    c.links = [...c.links.filter(l => l !== x), x];
    save(); render(); linkShots(x);
    return false;
  });
  const form = sheet.querySelector('form');
  form.msg.addEventListener('input', () => { const { shop } = readMessage(form.msg.value); if (shop) form.shop.value = shop; $('#linkErr').textContent = ''; });
}

let shotsFor = null; // the link that the next screenshot belongs to
function linkShots(x, note = '') {
  shotsFor = x.id;
  open('Keep what it says', `${note ? `<p><b>${note}</b></p>` : x.url ? '<p><b>The link is saved.</b> Shops’ links stop working after a while, so keep a copy now.</p>' : ''}
    <ol class="steps">${x.url ? `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Open the link</a> and tap open any folded sections.</li>` : ''}<li>If the page has a download or print button, save it as a PDF. If not, take screenshots with the section headings showing, and let them overlap a little.</li><li>Add the PDF or each screenshot here.</li></ol>
    ${photoInput('inspection', 'Add a screenshot or PDF', 'btn')}`, '', () => false, x.items.length ? 'Done' : 'Later');
}

function inspectionForm(f) {
  const x = car().links.find(l => l.id === shotsFor), found = (f.items || []).filter(i => i && i.name);
  if (!x) { sheet.close(); return; }
  if (!found.length) { linkShots(x, f.note || 'No inspection items were clear in that. Try another page or screenshot.'); return; }
  open('Check what it read', `<img class="shot" alt="The report" src="${photoUrl}">${f.warn ? `<p class="bad">${f.warn}</p>` : ''}<p>Compare these with the report. Untick anything that’s wrong, and trust the report over this list.</p>
    <fieldset><legend>${plural(found.length, 'item')}</legend>${found.map((i, n) => `<label class="opt found"><input type="checkbox" name="keep" value="${n}" checked><span>${esc(i.name)} ${condition(i.status)}${i.note ? `<br><span class="soft small">${esc(i.note)}</span>` : ''}</span></label>`).join('')}</fieldset>`, 'Keep these', fd => {
    const kept = fd.getAll('keep').map(n => found[n]).map(({ name, status, note }) => ({ name, status: status || null, note: note || '' }));
    // Overlapping screenshots repeat items. Keep the more serious status, and any note.
    const rank = [null, 'good', 'soon', 'now'];
    for (const i of kept) {
      const had = x.items.find(o => o.name.toLowerCase() === i.name.toLowerCase());
      if (!had) x.items.push(i);
      else Object.assign(had, { status: rank.indexOf(i.status) > rank.indexOf(had.status) ? i.status : had.status, note: i.note || had.note });
    }
    x.items = x.items.slice(0, 200);
    save(); render(); linkShots(x, `${plural(x.items.length, 'item')} saved from this report.`);
    return false;
  });
}

function receiptForm(kind, f = {}) {
  const c = car(), odo = c.miles + 40, today = iso(new Date());
  const lines = [['oil', 'Synthetic oil + filter', 79.99], ['rotate', 'Rotate 4 tires', 24.95], ['battery', 'Battery test', 29.95]].filter(([k]) => !(c.electric && SERVICES[k].gas));
  const sum = lines.reduce((a, l) => a + l[2], 0);
  const s = kind === 'sample' ? { shop: 'Peachtree Tire & Lube', total: sum.toFixed(2), items: lines.map(l => l[0]) } : { shop: f.shop || '', total: f.total || '', items: f.services || [] };
  const blanks = [!f.shop && 'shop', !(f.date && f.date <= today) && 'date', f.miles == null && 'mileage', !f.total && 'total'].filter(Boolean);
  const when = kind === 'photo' ? (f.date && f.date <= today ? f.date : '') : today;
  const top = kind === 'sample' ? `<div class="receipt" role="img" aria-label="Sample receipt from Peachtree Tire &amp; Lube"><p><b>PEACHTREE TIRE &amp; LUBE</b></p><p>${nice(today)}</p><hr><div><span>Odometer</span><span>${num(odo)}</span></div>${lines.map(l => `<div><span>${l[1]}</span><span>${l[2]}</span></div>`).join('')}<hr><div><b>TOTAL</b><b>${sum.toFixed(2)}</b></div></div><p>Here is what the app would read from it. Is it right?</p>`
    : kind === 'photo' ? `<img class="shot" alt="Your receipt" src="${photoUrl}"><p>${f.note || `Here is what the app read. Is it right?${blanks.length ? ` It couldn’t find the ${list(blanks)}.` : ''}`}</p>` : '';
  open(kind === 'manual' ? 'Add a record' : 'Check the record', `${top}
    <fieldset><legend>Work done</legend>${servicesFor(c).map(([k, v]) => `<label class="opt"><input type="checkbox" name="items" value="${k}" ${s.items.includes(k) ? 'checked' : ''}>${v.name}</label>`).join('')}${field('Something else', 'other', f.other || '', 'maxlength="60"')}<p class="bad" id="need" role="alert"></p></fieldset>
    <div class="two">${field('Date', 'date', when, `type="date" required max="${today}"`)}${field('Mileage then', 'miles', kind === 'sample' ? odo : kind === 'photo' ? f.miles ?? '' : c.miles, MILES)}</div>
    <div class="two">${field('Shop', 'shop', s.shop, 'required maxlength="50" placeholder="Or: done at home"')}${field('Total ($)', 'total', s.total, 'type="number" inputmode="decimal" min="0" max="99999" step="0.01"')}</div>`,
  'Save record', fd => {
    const items = fd.getAll('items'), other = fd.get('other').trim();
    if (!items.length && !other) { $('#need').textContent = 'Pick the work that was done, or type it in.'; $('#need').scrollIntoView({ block: 'center' }); return false; }
    const miles = Number(fd.get('miles')), date = fd.get('date');
    c.records.push({ id: id(), date, miles, shop: fd.get('shop').trim(), total: Number(fd.get('total')) || 0, items, other });
    if (miles > c.miles) { c.miles = miles; c.guess = false; c.milesOn = date > c.milesOn ? date : c.milesOn; }
    save(); go('records'); toast('Saved. What’s due is updated.');
  });
}

/* ---------- Checking a quote, a light or a code ---------- */

const SAMPLE_QUOTE = 'Synthetic oil change 89.95\nTire rotation 24.95\nTransmission fluid flush 249.00\nFuel system cleaning 159.00\nFront brake pads 285.00\nCabin air filter 64.00';

function quotePick() {
  open('Check a quote', `<p>Take a photo of the shop’s estimate, or choose its PDF, before you say yes to it.</p>
    ${photoInput('estimate', 'Choose a photo or PDF', 'btn')}
    <button type="button" class="btn2 wide" data-do="sampleQuote">Try it with a sample quote</button>
    <button type="button" class="btn2 wide" data-do="typeQuote">I’ll type it in</button>`, '', () => false);
}

function quoteForm(f = {}, photo = false) {
  const c = car(), text = f.text ?? writeLines((f.lines || []).filter(x => x && x.name));
  open(photo ? 'Check the list' : 'The shop’s quote', `${photo ? `<img class="shot" alt="The quote" src="${photoUrl}">${f.warn ? `<p class="bad">${f.warn}</p>` : ''}<p>${f.note || (text ? 'Here is what the app read. Check each job and price against the paper, and fix anything that’s off.' : 'No jobs were clear in that, so please type them in.')}</p>` : ''}
    <label class="f">Jobs, one per line, with the price at the end<textarea name="lines" rows="7" required placeholder="Oil change 79.99&#10;Brake pads 240">${esc(text)}</textarea></label>
    ${field('Shop (optional)', 'shop', f.shop || '', 'maxlength="50" autocomplete="off"')}
    <p class="bad" id="quoteErr" role="alert"></p>`, 'Check it', fd => {
    const lines = readLines(fd.get('lines'));
    if (!lines.length) { $('#quoteErr').textContent = 'Type at least one job, like “Oil change 79.99”.'; return false; }
    c.quote = { on: iso(new Date()), shop: fd.get('shop').trim(), lines };
    save(); go('quote');
  });
}

const lampGrid = () => `<div class="lamps">${Object.entries(LIGHTS).map(([k, x]) => `<button type="button" class="${x.tone}" data-do="lamp" data-key="${k}">${lamp(k)}<span>${x.name}</span></button>`).join('')}</div>`;

function lightPick(note = '') {
  open('Which light is it?', `${note ? `<p>${note}</p>` : ''}${photoInput('light', 'Take a photo of the light', 'btn')}
    <p><b>Or tap the picture that matches.</b> If any light is red, treat it as serious.</p>${lampGrid()}`, '', () => false, 'Close');
}

function lightResult(keys, photo) {
  const order = ['stop', 'soon', 'fine'], found = keys.filter(k => LIGHTS[k]).sort((a, b) => order.indexOf(LIGHTS[a].tone) - order.indexOf(LIGHTS[b].tone));
  open(found.length > 1 ? `${found.length} lights are on` : LIGHTS[found[0]].name, `${photo ? `<img class="shot" alt="Your dashboard" src="${photoUrl}"><p>The app can miss a light or mix two up. Compare these with your dashboard, and look up any it left out.</p>` : ''}
    ${found.map(k => { const x = LIGHTS[k]; return `<section class="lit ${x.tone}"><div class="face">${lamp(k)}<div>${found.length > 1 ? `<span>${x.name}</span>` : ''}<h3>${x.go}</h3></div></div><p>${x.what}</p><p><b>What to do:</b> ${x.act}</p></section>`; }).join('')}
    <p class="soft small">Light meanings vary a little by car. Your owner’s manual has the exact list.</p>
    ${found.includes('engine') ? '<button type="button" class="btn2 wide" data-do="toCode">I have the code</button>' : ''}
    <button type="button" class="btn2 wide" data-do="light">That’s not my light</button>
    ${state.shops.length ? '<button type="button" class="btn2 wide" data-do="shops">Contact my mechanic</button>' : ''}`, '', () => false, 'Close');
}

function explain(form) {
  const x = lookUpCode(form.code.value), err = $('#codeErr');
  err.hidden = !!x;
  if (!x) { err.textContent = 'A code is a letter and four characters, like P0420.'; return; }
  open(`${x.code}: ${x.name}`, `<p>${chip(x.tone, { stop: 'Don’t put this off', soon: 'Book a shop soon', fine: 'Can wait for your next visit' }[x.tone])}</p>
    <p>${x.what}</p>${x.causes ? `<p><b>Often caused by:</b> ${x.causes}.</p>` : ''}
    <p class="say">“${x.ask}”</p>
    ${x.known ? '' : `<p><a href="https://www.google.com/search?q=${encodeURIComponent(`${x.code} ${title(car())}`)}" target="_blank" rel="noopener noreferrer">Search the web for ${x.code} on a ${esc(title(car()))}</a></p>`}
    <p class="soft small">A code is a clue, not a diagnosis. It says which system noticed a problem, not which part to buy.</p>`, '', () => false, 'Close');
}

/* ---------- Calendar and paperwork ---------- */

const stamp = (date, time) => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`;

function calendarFile(e) {
  const t = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Thompson SWE Labs//Car care demo//EN', 'BEGIN:VEVENT', `UID:${id()}${id()}@thompsonswe.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${stamp(e.date, e.time)}`, 'DURATION:PT30M', `SUMMARY:${t(e.name)}`, `DESCRIPTION:${t(e.note)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t(e.name)}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  // Calendar files want lines of 75 bytes or fewer. 60 characters leaves room for curly quotes.
  const fold = l => [...l].reduce((a, ch) => { if (a.at(-1).length >= 60) a.push(' '); a[a.length - 1] += ch; return a; }, ['']).join('\r\n');
  return new Blob([lines.map(fold).join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
}

function remindSheet(key, paper) {
  const c = car(), d = (paper ? renewals(c) : due(c)).find(x => x.key === key), soon = ago(-2);
  let on = d.group === 'later' ? iso(new Date(day(d.by).getTime() - 14 * 864e5)) : soon;
  if (on < soon) on = soon;
  const name = paper ? `Renew ${d.name.toLowerCase()}: ${title(c)}` : `${d.name}: ${title(c)}`;
  const note = paper ? `${d.text}.` : `${d.text}.\nSay to the shop: ${d.ask}`;
  open('Add to calendar', `<p><b>${esc(name)}</b><br><span class="soft num">${d.text}</span></p>
    <div class="two">${field('Remind me on', 'date', on, `type="date" required min="${iso(new Date())}"`)}${field('At', 'time', '09:00', 'type="time" required')}</div>
    <label class="opt"><input type="radio" name="where" value="file" checked>Apple, Outlook or another calendar</label>
    <label class="opt"><input type="radio" name="where" value="google">Google Calendar</label>`, 'Add it', fd => {
    const e = { name, note, date: fd.get('date'), time: fd.get('time') };
    if (fd.get('where') === 'google') {
      const [h, m] = e.time.split(':').map(Number), end = h * 60 + m + 30 > 1439 ? '23:59' : `${String(Math.floor((h * 60 + m + 30) / 60)).padStart(2, '0')}:${String((m + 30) % 60).padStart(2, '0')}`;
      window.open(`https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: name, details: note, dates: `${stamp(e.date, e.time)}/${stamp(e.date, end)}` })}`, '_blank', 'noopener');
    } else download(calendarFile(e), 'car-reminder.ics', 'Open the file to add it to your calendar.');
  });
}

function paperForm(done) {
  const c = car(), next = { ...c.renew };
  if (done) next[done] = addMonths(next[done] > ago(180) ? next[done] : iso(new Date()), RENEWALS[done].months);
  open(done ? `New ${RENEWALS[done].name.toLowerCase()} date` : 'Renewal dates', `<p>${done ? 'Check the new date on your paperwork.' : 'Copy the expiration dates from your paperwork. Leave any blank that you don’t need. Not every state has emissions tests.'}</p>
    ${Object.entries(RENEWALS).filter(([k]) => !done || k === done).map(([k, x]) => field(`${x.name} runs out`, k, next[k] || '', 'type="date" min="2000-01-01" max="2099-12-31"')).join('')}`, 'Save', fd => {
    for (const [k, v] of fd) { if (v) c.renew[k] = v; else delete c.renew[k]; }
    commit('Dates saved.');
  });
}

/* ---------- Looks, install and backup ---------- */

function lookSheet(c) {
  const pic = l => `<svg class="carpic" viewBox="-6 -4 312 126" aria-hidden="true">${carArt(l)}</svg>`;
  open('Make it look like yours', `<div id="lookPic">${pic(c.look)}</div>
    <fieldset><legend>Type</legend><div class="pills">${Object.entries(SHAPES).map(([k, n]) => `<label><input type="radio" name="shape" value="${k}" ${c.look.shape === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>
    <fieldset><legend>Color</legend><div class="pills paints">${Object.entries(PAINTS).map(([k, [n, hex]]) => `<label><input type="radio" name="paint" value="${k}" aria-label="${n}" ${c.look.paint === k ? 'checked' : ''}><span style="background:${hex}"></span></label>`).join('')}</div></fieldset>`, 'Save', fd => { c.look = { shape: fd.get('shape'), paint: fd.get('paint') }; commit('Looking good.'); });
  sheet.querySelector('form').addEventListener('change', e => { const fd = new FormData(e.currentTarget); $('#lookPic').innerHTML = pic({ shape: fd.get('shape'), paint: fd.get('paint') }); });
}

let askInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); askInstall = e; });
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const onApple = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Safari clears a site's saved data after 7 days of use without a visit, except for home screen apps.
const safariNote = () => onApple() && !installed() ? ' On iPhone and iPad, the browser can erase them if you don’t visit for a week, so save a copy.' : '';

function installSheet() {
  if (askInstall) { askInstall.prompt(); askInstall = null; return; }
  open('Put it on your phone', onApple() ? `<ol class="steps"><li><b>Save a copy of your cars first.</b> On iPhone, the home screen app starts empty.</li><li>In Safari, tap the Share button, then “Add to Home Screen”.</li><li>Open it from your home screen and tap “Open a copy I saved before”.</li></ol><button type="button" class="btn2 wide" data-do="backup">Save a copy</button>`
    : '<ol class="steps"><li>Open this page in Chrome on your phone.</li><li>Tap the menu with three dots.</li><li>Tap “Add to Home screen” or “Install app”.</li></ol><p class="soft small">Another phone starts empty. To bring your cars along, use “Save a copy” in the Garage.</p>', '', () => false, 'Close');
}

// A backup is a file from outside, so rebuild it field by field and keep only what fits.
function fromBackup(raw) {
  const text = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '', arr = (v, n) => Array.isArray(v) ? v.slice(0, n).filter(x => x && typeof x === 'object') : [];
  const miles = v => Number.isFinite(v) && v >= 0 && v <= 999999 ? Math.round(v) : 0, cash = v => Number.isFinite(v) && v >= 0 && v <= 99999 ? v : 0, today = iso(new Date());
  const date = v => isDate(v) && v <= today ? v : today;
  // Ids stay the same, so a restored car is still recognised as the same car.
  const seen = new Set(), keep = v => { const k = typeof v === 'string' && /^[a-z0-9]{4,40}$/.test(v) && !seen.has(v) ? v : id(); seen.add(k); return k; };
  if (raw?.app !== 'car-care-demo' || !raw.data) return null;
  const cars = arr(raw.data.cars, 30).filter(c => /^\d{4}$/.test(c.year) && text(c.make, 20) && text(c.model, 40)).map((c, i) => fillIn({
    id: keep(c.id), year: String(c.year), make: text(c.make, 20), model: text(c.model, 40), vin: /^[A-Z0-9]{17}$/.test(c.vin) ? c.vin : '', electric: c.electric === true, miles: miles(c.miles), milesOn: date(c.milesOn), guess: c.guess === true, recalls: null,
    ...(Array.isArray(c.log) && { log: arr(c.log, 500).filter(p => isDate(p.date)).map(p => ({ date: p.date, miles: miles(p.miles) })) }),
    records: arr(c.records, 1000).map(r => ({ id: keep(r.id), date: date(r.date), miles: miles(r.miles), shop: text(r.shop, 50), total: cash(r.total), items: (Array.isArray(r.items) ? r.items : []).filter(k => Object.hasOwn(SERVICES, k)), other: text(r.other, 60) })).filter(r => r.items.length || r.other),
    ...(Object.hasOwn(GONE, c.gone?.why) && { gone: { why: c.gone.why, on: date(c.gone.on) } }),
    renew: Object.fromEntries(Object.keys(RENEWALS).filter(k => isDate(c.renew?.[k])).map(k => [k, c.renew[k]])),
    links: arr(c.links, 200).filter(x => (x.url === '' || (/^https?:\/\//i.test(x.url) && x.url.length <= 500)) && isDate(x.on)).map(x => ({ id: keep(x.id), url: x.url, shop: text(x.shop, 50) || 'Shop', on: x.on, items: arr(x.items, 200).filter(i => text(i.name, 60)).map(i => ({ name: text(i.name, 60), status: Object.hasOwn(CONDITION, i.status) ? i.status : null, note: text(i.note, 120) })) })),
    look: { shape: Object.hasOwn(SHAPES, c.look?.shape) ? c.look.shape : 'sedan', paint: Object.hasOwn(PAINTS, c.look?.paint) ? c.look.paint : 'blue' },
    ...(c.quote && isDate(c.quote.on) && arr(c.quote.lines, 20).length && { quote: { on: c.quote.on, shop: text(c.quote.shop, 50), lines: arr(c.quote.lines, 20).map(x => ({ name: text(x.name, 60), price: Number.isFinite(x.price) ? x.price : null })).filter(x => x.name) } }),
  }, i));
  if (!cars.length) return null;
  const shops = arr(raw.data.shops, 50).filter(x => text(x.name, 50)).map(x => ({ id: keep(x.id), name: text(x.name, 50), phone: text(x.phone, 24), texts: x.texts === true, site: /^https?:\/\//i.test(x.site) ? text(x.site, 200) : '', hours: text(x.hours, 60) }));
  return { zip: /^\d{5}$/.test(raw.data.zip) ? raw.data.zip : '', current: (cars.find(c => c.id === raw.data.current) || cars[0]).id, cars, shops };
}

const copyFile = type => new File([JSON.stringify({ app: 'car-care-demo', saved: iso(new Date()), data: state }, null, 1)], `my-cars-${iso(new Date())}.${type === 'text/plain' ? 'txt' : 'json'}`, { type });

function backupSheet() {
  const shares = (() => { try { return navigator.canShare({ files: [copyFile('text/plain')] }); } catch { return false; } })();
  open('Save a copy of your cars', `<p>You don’t need this day to day. Your cars are already saved on this device.${safariNote()}</p>
    <p>A copy is one small file with your ${cars().length === 1 ? 'car' : 'cars'}, records and mechanics. It helps if you get a new phone or clear your browser.</p>
    ${shares ? `<button type="button" class="btn wide" data-do="shareBackup">Email or text it to myself</button><button type="button" class="btn2 wide" data-do="saveBackup">Save it on this device</button>` : '<button type="button" class="btn wide" data-do="saveBackup">Save the file</button>'}
    <h3>To use it later</h3><ol class="steps"><li>Open this page on the other phone or computer.</li><li>Tap “Open a copy”, then choose the file.</li></ol>`, '', () => false, 'Done');
}

function backupPick() {
  open('Open a saved copy', `<p>Choose the file you saved. Its name starts with “my-cars” or “car-care-backup”, and it’s usually in Downloads or Files. If you emailed it to yourself, save it from the email first.</p><div><input type="file" id="backup" accept=".json,.txt,application/json,text/plain"><label for="backup" class="btn wide">Choose the file</label></div><p class="bad" id="backupErr" role="alert"></p>`, '', () => false);
}

/* ---------- Removing a car ---------- */

function putAwaySheet(c) {
  open(`Remove the ${title(c)}?`, `<fieldset><legend>What happened to it?</legend>${Object.entries(GONE).map(([k, [label]], i) => `<label class="opt"><input type="radio" name="why" value="${k}" ${i ? '' : 'checked'}>${label}</label>`).join('')}</fieldset>
    <p><b>Put it away</b> takes it off your home page and keeps its records. You can bring it back any time.</p>
    <button type="button" class="plain bad" data-do="deleteCar" data-id="${esc(c.id)}">Delete it for good instead</button>`, 'Put it away', fd => { c.gone = { why: fd.get('why'), on: iso(new Date()) }; save(); go(cars().length ? 'garage' : 'add'); toast('Put away. Its records are safe.'); });
}

function deleteSheet(c) {
  open(`Delete the ${title(c)}?`, `<p>This erases the car, its ${plural(c.records.length, 'record')} and everything else saved for it. This can’t be undone.</p>`, 'Delete it for good', () => { state.cars = state.cars.filter(x => x !== c); save(); go(cars().length ? 'garage' : 'add'); toast('Car deleted.'); }, 'Keep it');
}

async function onBackup(file) {
  let next = null;
  try { next = file.size < 5e6 ? fromBackup(JSON.parse(await file.text())) : null; } catch { /* not a backup */ }
  if (!next) { $('#backupErr').textContent = 'That file isn’t a copy from this app.'; return; }
  const use = () => { state = next; save(); go('garage'); toast('Your saved copy is open.'); };
  if (!state.cars.length) { sheet.close(); use(); return; }
  open('Replace what’s here?', `<p>The copy has ${plural(next.cars.length, 'car')}: ${esc(list(next.cars.map(title)))}.</p><p>It replaces the ${plural(state.cars.length, 'car')} in this browser now. This can’t be undone.</p>`, 'Replace it', use);
}

/* ---------- For-sale page ---------- */

const saleData = c => { const recs = sorted(c); return { v: 1, t: title(c), m: c.miles, g: c.guess ? 1 : 0, on: c.milesOn, n: recs.length, p: c.sale?.price || 0, f: c.sale?.phone || '', l: [c.look.shape, c.look.paint], r: recs.slice(0, TOP).map(r => [r.date, r.miles, r.shop, work(r)]) }; };

function sellForm() {
  const c = car();
  open('Make a for-sale page', `<p>Anyone who scans the code or has the link can see this car’s name, mileage and service history. The VIN and what you paid for work are left out.</p>
    ${field('Asking price (optional)', 'price', c.sale?.price || '', 'type="number" inputmode="numeric" min="0" max="999999" step="1"')}
    ${field('Phone to show buyers (optional)', 'phone', c.sale?.phone, 'type="tel" maxlength="24" autocomplete="off"')}
    <p class="soft small">Nothing is uploaded. The whole page travels inside the link, so once you share it, it can’t be taken back or updated.</p>`, 'Make it', fd => {
    c.sale = { price: Number(fd.get('price')) || 0, phone: fd.get('phone').trim() };
    save(); saleSheet(c);
    return false;
  });
}

async function saleSheet(c) {
  const data = await pack(saleData(c)), link = `${new URL('sale.html', location.href.split('#')[0])}#${data}`;
  open('Your for-sale page', `<div class="qrbox">${qrSvg(link)}<p>Scan it with your phone to try it.</p></div>
    ${c.records.length > TOP ? `<p>It shows the newest ${TOP} of ${c.records.length} records, so the code stays easy to scan.</p>` : ''}
    <a class="btn wide" href="${link.replace('#', '?sign=1#')}" target="_blank" rel="noopener">Print a window sign</a>
    <a class="btn2 wide" href="${link}" target="_blank" rel="noopener">See the page</a>
    <button type="button" class="btn2 wide" data-do="copyLink">Copy the link</button>`, '', () => false, 'Done');
  saleLink = link;
}
let saleLink = '';

async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); }
  catch { open('Copy this', `<label class="f">Select it all, then copy<textarea rows="8" readonly>${esc(text)}</textarea></label>`, '', () => false, 'Close'); }
}

/* ---------- PDF: a small text-only writer, so nothing has to be downloaded ---------- */

function pdf(title, sub, lines, foot) {
  // Standard PDF fonts cover Latin-1 only; anything else prints as "?".
  const clean = s => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[^\x20-\x7e\xa0-\xff]/g, '?');
  const put = (x, y, size, bold, s) => `BT /F${bold ? 2 : 1} ${size} Tf ${x} ${y} Td (${clean(s).replace(/[\\()]/g, '\\$&')}) Tj ET\n`;
  const pages = [];
  let y = 0, buf = '';
  const fresh = () => { if (buf) pages.push(buf); buf = put(54, 32, 9, 0, foot); y = 730; };
  fresh();
  buf += put(54, y, 20, 1, title); y -= 20;
  buf += put(54, y, 11, 0, sub); y -= 34;
  const wrap = s => s.split(' ').reduce((a, w) => { if ((a.at(-1) + w).length > 58) a.push(''); a[a.length - 1] += `${w} `; return a; }, ['']);
  for (const [head, detail, right] of lines) {
    const rows = wrap(head);
    if (y < 80 + rows.length * 15) fresh();
    rows.slice(0, -1).forEach(r => { buf += put(54, y, 12, 1, r); y -= 15; });
    buf += put(54, y, 12, 1, rows.at(-1)) + (right ? put(470, y, 11, 0, right) : '') + put(54, y - 15, 10.5, 0, detail);
    buf += `0.8 G 54 ${y - 25} m 558 ${y - 25} l S\n`; y -= 43;
  }
  pages.push(buf);
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}]>>`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>'];
  pages.forEach((p, i) => objs.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${6 + i * 2} 0 R>>`, `<</Length ${p.length}>>stream\n${p}endstream`));
  let out = '%PDF-1.4\n'; const at = [];
  objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map(n => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return new Blob([Uint8Array.from(out, c => c.charCodeAt(0))], { type: 'application/pdf' });
}

function download(blob, name, msg) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  toast(msg);
}

function historyPdf() {
  const c = car(), recs = sorted(c), cost = $('#incCost').checked, vin = $('#incVin')?.checked;
  return pdf(`Service history: ${title(c)}`, `${vin ? `VIN ${c.vin}. ` : ''}${c.guess ? 'About ' : ''}${num(c.miles)} miles as of ${nice(c.milesOn)}. ${plural(recs.length, 'record')}.`,
    recs.map(r => [work(r), `${nice(r.date)} at ${num(r.miles)} miles. ${r.shop}`, cost ? (r.total ? money(r.total) : 'No cost') : '']), 'Entered by the owner and not independently verified. Made with a demo app.');
}
const pdfName = () => `${title(car())} history`.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.pdf';
function canShare() { try { return navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }); } catch { return false; } }

/* ---------- Actions ---------- */

const actions = {
  sample() {
    const c = sampleCar(), shop = 'Main Street Auto (sample)';
    state.cars.push(c); state.current = c.id; state.zip ||= '30303'; // add to what's saved: there may be cars put away
    if (!state.shops.some(x => x.name === shop)) state.shops.push({ id: id(), name: shop, phone: '404-555-0142', texts: true, site: 'https://example.com/', hours: 'Mon to Fri, 8 to 5' });
    save(); go('due');
  },
  book(el) { const k = el.dataset.key; if (state.shops.length) bookSheet(k); else shopForm(null, k); },
  addShop(el) { shopForm(null, el.dataset.key); },
  editShop(el) { shopForm(state.shops.find(x => x.id === el.dataset.id)); },
  removeShop(el) { state.shops = state.shops.filter(x => x.id !== el.dataset.id); sheet.close(); commit('Mechanic removed.'); },
  manualCar() { confirmCar(null); },
  openCar(el) { state.current = el.dataset.id; save(); go('due'); },
  miles() { milesForm(); },
  milesGuess() { const c = car(); setMiles(c, estimate(c).total, true); commit('Mileage updated. Fix it any time.'); },
  milesOk() { const c = car(); setMiles(c, c.miles); commit('Thanks. You’re up to date.'); },
  recalls() { const c = car(); checkRecalls(c); paintRecalls(c); },
  remind(el) { remindSheet(el.dataset.key, !!el.dataset.paper); },
  papers() { paperForm(); },
  renewed(el) { paperForm(el.dataset.key); },
  risk(el) { mapOf = el.dataset.key; const y = scrollY; $('#climate').outerHTML = climateBox(); scrollTo(0, y); $(`#climate [data-key="${mapOf}"]`).focus(); },
  zip() { open('Your ZIP code', `${field('Home ZIP code', 'zip', state.zip, 'required inputmode="numeric" pattern="[0-9]{5}" maxlength="5" title="Five digits" autocomplete="off"')}<p class="soft small">It’s only for weather, and it stays in this browser.</p>`, 'Save', fd => { state.zip = fd.get('zip'); mapOf = ''; commit('Updated for your area.'); }); },
  look(el) { lookSheet(state.cars.find(x => x.id === el.dataset.id)); },
  install: installSheet,
  backup: backupSheet,
  saveBackup() { const f = copyFile('application/json'); download(f, f.name, 'Saved. Look in Downloads or Files.'); },
  shareBackup() { navigator.share({ files: [copyFile('text/plain')], title: 'My cars' }).catch(e => { if (e.name !== 'AbortError') toast('Sharing didn’t work. Save it on this device instead.'); }); },
  putAway(el) { putAwaySheet(state.cars.find(x => x.id === el.dataset.id)); },
  deleteCar(el) { deleteSheet(state.cars.find(x => x.id === el.dataset.id)); },
  bringBack(el) { const c = state.cars.find(x => x.id === el.dataset.id); delete c.gone; state.current = c.id; save(); go('garage'); toast('It’s back in your garage.'); },
  loadBackup: backupPick,
  quote: quotePick,
  sampleQuote() { quoteForm({ text: SAMPLE_QUOTE, shop: 'Quick Stop Auto (sample)' }); },
  typeQuote() { quoteForm(); },
  editQuote() { const q = car().quote; quoteForm({ lines: q.lines, shop: q.shop }); },
  dropQuote() { open('Remove this quote?', '<p>Your records stay as they are.</p>', 'Remove it', () => { delete car().quote; save(); go('check'); }); },
  copyAsks() { const c = car(); copy(`About my ${title(c)} (${num(c.miles)} miles):\n${review(c, c.quote.lines).rows.map(r => `- ${r.name}: ${r.ask}`).join('\n')}`, 'Copied. Paste it into a text to the shop.'); },
  light() { lightPick(); },
  lamp(el) { lightResult([el.dataset.key]); },
  toCode() { sheet.close(); if (route() !== 'check') go('check'); setTimeout(() => $('#codeForm input')?.focus(), 50); },
  shops() { sheet.close(); go('garage'); },
  sell: sellForm,
  copyLink() { copy(saleLink, 'Link copied.'); },
  addLink: linkForm,
  linkShots(el) { linkShots(car().links.find(x => x.id === el.dataset.id), 'Add what the shop’s report says.'); },
  linkQuote(el) { const x = car().links.find(l => l.id === el.dataset.id); quoteForm({ shop: x.shop, lines: x.items.filter(i => i.status === 'now' || i.status === 'soon').slice(0, 20).map(i => ({ name: i.name, price: null })) }); },
  removeLink(el) { const c = car(), x = c.links.find(l => l.id === el.dataset.id); open('Remove this report?', `<p>${esc(x.shop)}, ${nice(x.on)}. What you saved from it goes too. This can’t be undone.</p>`, 'Remove it', () => { c.links = c.links.filter(l => l !== x); commit('Report removed.'); }); },
  receipt: receiptPick,
  useSample() { receiptForm('sample'); },
  manual() { receiptForm('manual'); },
  removeRecord(el) { const c = car(), r = c.records.find(x => x.id === el.dataset.id); open('Remove this record?', `<p>${esc(work(r))}, ${nice(r.date)}. This can’t be undone.</p>`, 'Remove it', () => { c.records = c.records.filter(x => x !== r); commit('Record removed.'); }); },
  pdf() { download(historyPdf(), pdfName(), 'PDF saved.'); },
  share() { navigator.share({ files: [new File([historyPdf()], pdfName(), { type: 'application/pdf' })] }).catch(e => { if (e.name !== 'AbortError') toast('Sharing didn’t work. Save the PDF instead.'); }); },
  feedback() {
    const q = ['Which screen confused you?', 'What would bring you back to this app?', 'What did you expect to find that wasn’t there?'];
    open('Three questions', q.map((t, i) => `<label class="f">${t}<textarea name="q${i}"></textarea></label>`).join(''), 'Open email to Joey', fd => {
      const body = q.map((t, i) => `${t}\n${fd.get(`q${i}`).trim() || '(skipped)'}`).join('\n\n');
      location.href = `mailto:joey@thompsonswe.com?subject=${encodeURIComponent('Car care demo feedback')}&body=${encodeURIComponent(body)}`;
    });
  },
  reset() { open('Start the demo over?', '<p>This clears every car, record and mechanic in this browser, even cars you put away. To take out just one car, use “Remove car” on it.</p>', 'Clear and start over', () => { state = blank(); try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } history.replaceState(null, '', location.pathname); render(); scrollTo(0, 0); }); },
  close() { sheet.close(); },
};

document.addEventListener('click', e => { const el = e.target.closest('[data-do]'); if (el) actions[el.dataset.do](el); });
document.addEventListener('submit', e => { if (e.target.id === 'vinForm') { e.preventDefault(); findCar(e.target); } if (e.target.id === 'codeForm') { e.preventDefault(); explain(e.target); } });
document.addEventListener('change', e => {
  if (!e.target.files?.[0]) return;
  if (e.target.id === 'backup') onBackup(e.target.files[0]);
  if (e.target.id === 'photo') onPhoto(e.target.files[0], e.target.dataset.kind);
});
addEventListener('hashchange', () => { if (sheet.open) sheet.close(); render(); scrollTo(0, 0); });
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* the app works without it */ });
