/* Car care demo. Cars and records live in this browser.
   Outside calls: NHTSA's free VIN and recall lookups, and the photo relay, which
   hands a photo to a model on Joey's PC and gets the fields back.
   Screens: garage, due, records, export, add. Short forms open in one <dialog>. */
(() => {
  'use strict';

  const KEY = 'car-care-demo-v1';

  // Typical intervals, not any manufacturer's schedule. The screen says so.
  // gas: true means a fully electric car skips it.
  const SERVICES = {
    oil: { name: 'Oil change', miles: 5000, months: 6, gas: true, what: 'Oil keeps the engine’s moving parts from grinding on each other. Old oil stops protecting it, and engine damage is one of the most expensive repairs there is.', ask: 'An oil and filter change, using the oil type my owner’s manual lists.' },
    rotate: { name: 'Tire rotation', miles: 6000, months: 6, what: 'The shop swaps your tires between positions so they wear evenly and last longer.', ask: 'A tire rotation, and tell me how much tread is left.' },
    brakes: { name: 'Brake inspection', miles: 12000, months: 12, what: 'Brake pads wear thin with use. Catching it early costs much less than waiting for grinding.', ask: 'A brake inspection. Show me the pad measurements before you recommend anything.' },
    air: { name: 'Engine air filter', miles: 15000, months: 24, gas: true, what: 'It keeps dirt out of the engine. On many cars you can change it at home without tools.', ask: 'Show me the old filter. If it’s dirty, replace it.' },
    wipers: { name: 'Wiper blades', months: 12, what: 'The rubber cracks and starts to smear, right when you need to see.', ask: 'New wiper blades in my car’s size. Many parts stores put them on for free.' },
    battery: { name: 'Battery test', months: 12, what: 'A weak battery gives little warning before the car won’t start.', ask: 'A battery test, and a printout of the result.' },
    rinse: { name: 'Underbody rinse', months: 3, what: 'Washing the underside stops rust from eating into the parts you can’t see.', ask: 'A car wash that includes the underbody.' },
  };
  const BASE = ['oil', 'rotate', 'brakes', 'air'];

  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const num = n => Number(n).toLocaleString('en-US');
  const money = n => Number(n).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const id = () => Math.random().toString(36).slice(2, 9);
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
  const since = s => Math.round((day(iso(new Date())) - day(s)) / 864e5);
  const nice = s => day(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const title = c => `${c.year} ${c.make} ${c.model}`;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  // NHTSA shouts. HONDA becomes Honda; BMW and GMC stay.
  const calm = s => s.length > 3 ? s.toLowerCase().replace(/(^|[\s-])\w/g, x => x.toUpperCase()) : s;

  const blank = () => ({ zip: '', current: null, cars: [], shops: [] });
  let state = blank();
  try { state = JSON.parse(localStorage.getItem(KEY)) || state; localStorage.removeItem('family-driver-demo-v1'); } catch { /* start fresh */ }
  // Fill in what older saved data lacks.
  state.shops ||= [];
  state.cars.forEach(c => { c.log ||= [{ date: c.milesOn, miles: c.miles }]; });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep going in memory */ } };
  const car = () => state.cars.find(c => c.id === state.current) || state.cars[0];

  const sampleCar = () => ({
    id: id(), year: '2016', make: 'Honda', model: 'Civic', vin: '', electric: false, miles: 84210, milesOn: ago(41), log: [{ date: ago(41), miles: 84210 }], recalls: null, records: [
      { id: id(), date: ago(205), miles: 78900, shop: 'Main Street Auto', total: 64.5, items: ['oil', 'rotate'] },
      { id: id(), date: ago(290), miles: 76400, shop: 'Done at home', total: 21.99, items: ['air'] },
      { id: id(), date: ago(300), miles: 76100, shop: 'Main Street Auto', total: 0, items: ['brakes'] },
    ],
  });

  /* ---------- NHTSA lookups (free, no key) ---------- */

  async function get(url) {
    const r = await fetch(url, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(25000) });
    if (!r.ok) throw new Error(`NHTSA answered ${r.status}`);
    return r.json();
  }

  async function decode(vin) {
    const x = (await get(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${encodeURIComponent(vin)}?format=json`)).Results[0];
    if (!x.Make || !x.Model || !x.ModelYear) return null;
    return { vin, year: x.ModelYear, make: calm(x.Make), model: x.Model, electric: /electric/i.test(x.FuelTypePrimary) && !x.FuelTypeSecondary, doubt: x.ErrorCode.split(',').some(c => c.trim() === '1') };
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

  // Rough climate from the first digits of a ZIP code. Good enough to show the idea.
  function climate(zip) {
    const a = zip[0], b = Number(zip.slice(0, 2));
    if ('37'.includes(a) || b === 29 || (b >= 85 && b <= 89))
      return { key: 'battery', why: 'Long hot summers wear a battery out early.' };
    if (a === '9' && b < 97)
      return { key: 'wipers', why: 'Months of sun dry out the rubber before the rain comes back.' };
    return { key: 'rinse', why: 'Winter road salt sits under the car and starts rust.' };
  }

  const servicesFor = c => Object.entries(SERVICES).filter(([, s]) => !(c.electric && s.gas));

  function due(c) {
    const cl = climate(state.zip), fits = servicesFor(c).map(([k]) => k);
    return [...BASE, cl.key].filter(k => fits.includes(k)).map(k => {
      const s = SERVICES[k];
      const last = c.records.filter(r => r.items.includes(k)).sort((a, b) => b.date.localeCompare(a.date))[0];
      const row = { ...s, key: k, why: k === cl.key ? cl.why : '' };
      if (!last) return { ...row, group: 'unknown', rank: 0, text: 'No record yet' };
      const by = day(last.date); by.setMonth(by.getMonth() + s.months);
      const days = -since(iso(by));
      const miles = s.miles ? last.miles + s.miles - c.miles : Infinity;
      const late = miles <= 0 || days <= 0;
      const text = miles < 0 ? `${num(-miles)} miles overdue` : miles === 0 ? 'Due today' : days <= 0 ? `Was due ${nice(iso(by))}`
        : s.miles ? `In ${num(miles)} miles, or by ${nice(iso(by))}` : `By ${nice(iso(by))}`;
      return { ...row, group: late ? 'now' : 'later', rank: Math.min(miles / (s.miles || 1), days / (s.months * 30)), text, last };
    }).sort((a, b) => a.rank - b.rank);
  }

  const summary = c => {
    const d = due(c), now = d.filter(x => x.group === 'now').length, un = d.filter(x => x.group === 'unknown').length;
    return now ? { bad: true, text: `${plural(now, 'thing')} due now` } : un ? { text: `${plural(un, 'thing')} with no record yet` } : { text: 'Nothing due right now' };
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

  function addScreen() {
    const first = !state.cars.length;
    return `<div class="stack" ${first ? 'style="padding-top:2rem"' : ''}>
      ${first ? '<div class="tight"><h1>Look after your car without learning about cars.</h1><p>Add your car, snap your receipts, and see what it needs and when.</p></div>' : '<div><a href="#garage">Garage</a><h1 style="margin-top:.5rem">Add a car</h1></div>'}
      <form class="card" id="vinForm">
        ${first ? '<h2>Add your car</h2>' : ''}
        <label class="f">VIN<input class="vin" name="vin" required maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="vinHelp"></label>
        <p class="soft small" id="vinHelp">It’s the 17-character code on your insurance card and registration. It’s also on the dashboard, seen through the windshield on the driver’s side.</p>
        <p class="bad" id="vinErr" role="alert" hidden></p>
        <button class="btn wide big">Find my car</button>
        <button type="button" class="btn2 wide" data-do="manualCar">I don’t have the VIN</button>
      </form>
      ${first ? `<div><button class="btn2 wide" data-do="sample">Look around with a sample car</button></div>
      <p class="soft small">This is an early demo. Your VIN and the car’s make, model and year are looked up with NHTSA, the US road safety agency. Photos you choose go to Joey’s computer to be read, then they’re deleted. Everything else stays in this browser. <a href="/labs/">Thompson SWE Labs</a></p>` : ''}
    </div>`;
  }

  function garageScreen() {
    return `<div class="stack"><h1>Garage</h1>
      ${state.cars.map(c => { const s = summary(c); return `<button class="card carlink" data-do="openCar" data-id="${c.id}"><span><b>${esc(title(c))}</b><span class="soft num">${num(c.miles)} miles</span><span class="${s.bad ? 'bad' : ''}">${s.text}</span></span><span aria-hidden="true">›</span></button>`; }).join('')}
      <a class="btn2 wide" href="#add">Add another car</a>
      <section class="tight"><h2>My mechanics</h2>
        ${state.shops.length ? `<ul class="list">${state.shops.map(x => `<li class="block">${shopCard(x, askFor(car()))}<button class="plain small" data-do="editShop" data-id="${x.id}" aria-label="Edit ${esc(x.name)}">Edit</button></li>`).join('')}</ul>` : '<p>Save the shop you use, and you can call or text them right from what’s due.</p>'}
        <div><button class="btn2 wide" data-do="addShop">Add a mechanic</button></div></section>
      <section class="card tight"><h2>What do you think?</h2><p>Three quick questions. Your answers open as an email to Joey.</p><button class="btn wide" data-do="feedback">Answer three questions</button></section>
      <section><p class="soft small">This is a demo. Your cars, records and mechanics are kept in this browser only, so they won’t show up on another phone. Lookups send the VIN, or the make, model and year, to NHTSA. Photos go to Joey’s computer to be read, then they’re deleted.</p>
      <button class="plain" data-do="reset">Start the demo over</button></section></div>`;
  }

  function dueScreen(c) {
    const list = due(c), stale = since(c.milesOn);
    const item = d => `<li class="block"><h3>${d.name}</h3>${d.group === 'now' ? `<button class="plain bad num" data-do="book" data-key="${d.key}">${d.text}. Book it</button>` : `<p class="num">${d.text}</p>`}
      ${d.why ? `<p class="small">For your area (${esc(state.zip)}): ${d.why}</p>` : ''}
      <details><summary>What is this?</summary><p>${d.what}</p><p style="margin:.5rem 0"><b>Say to the shop:</b> “${d.ask}”</p>${d.last ? `<p class="soft small num">Last done ${nice(d.last.date)} at ${num(d.last.miles)} miles.</p>` : ''}${d.group === 'now' ? '' : `<button class="plain" data-do="book" data-key="${d.key}">Contact my mechanic</button>`}</details></li>`;
    const group = (k, h, note = '') => { const g = list.filter(d => d.group === k); return g.length ? `<section class="tight"><h2>${h}</h2>${note}<ul class="list">${g.map(item).join('')}</ul></section>` : ''; };
    return `<div class="stack">
      <section class="dash"><h1>${esc(title(c))}</h1>
        <p class="odo" role="img" aria-label="${num(c.miles)} miles">${String(c.miles).padStart(6, '0').split('').map(x => `<i>${x}</i>`).join('')}<span>miles</span></p>
        <div class="head"><span>${c.guess ? 'Estimated. ' : ''}${stale ? `Updated ${plural(stale, 'day')} ago` : 'Updated today'}</span><button class="plain" data-do="miles">Update mileage</button></div></section>
      ${nudge(c, stale)}
      ${group('now', 'Do now')}
      ${group('unknown', 'We don’t know yet', '<p>Add the last receipt if you have it. If you don’t, ask the shop to check these on your next visit.</p>')}
      ${group('later', 'Coming up')}
      <section class="tight" id="recalls"></section>
      <p class="soft small">These are typical intervals. Your owner’s manual has the right ones for this car.</p></div>`;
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

  function recordsScreen(c) {
    const recs = sorted(c);
    return `<div class="stack"><h1>Records</h1><button class="btn wide big" data-do="receipt">Add a receipt</button>
      ${recs.length ? `<ul class="list">${recs.map(r => `<li class="block"><div class="head" style="flex-wrap:nowrap;align-items:start"><h3>${esc(work(r))}</h3><p class="num" style="flex:none">${r.total ? money(r.total) : 'No cost'}</p></div><p class="soft small num">${nice(r.date)} at ${num(r.miles)} miles, ${esc(r.shop)}</p><button class="plain small" data-do="removeRecord" data-id="${r.id}" aria-label="Remove ${esc(work(r))}, ${nice(r.date)}">Remove</button></li>`).join('')}</ul>` : '<p class="soft">No records yet. Even one old receipt helps the app work out what’s due.</p>'}</div>`;
  }

  function exportScreen(c) {
    const recs = sorted(c);
    if (!recs.length) return `<div class="stack"><h1>Export</h1><p>There’s nothing to hand over yet. Add a receipt and this car’s history starts here.</p><button class="btn wide" data-do="receipt">Add a receipt</button></div>`;
    return `<div class="stack"><div class="tight"><h1>Hand over the history</h1><p>Selling the car, or seeing a new shop? Give them a clean record of its care.</p></div>
      <div class="card stats num"><p><b>${recs.length}</b>${recs.length === 1 ? 'record' : 'records'}</p><p><b>${num(c.miles)}</b>miles</p><p><b>${day(recs.at(-1).date).getFullYear()}</b>first record</p></div>
      <fieldset><legend>Include</legend>${c.vin ? '<label class="opt"><input type="checkbox" id="incVin" checked>The VIN</label>' : ''}<label class="opt"><input type="checkbox" id="incCost">What I paid</label></fieldset>
      <div class="tight"><button class="btn wide big" data-do="pdf">Save as PDF</button>${canShare() ? '<button class="btn2 wide" data-do="share">Share it</button>' : ''}</div>
      <p class="soft small">The PDF says the owner entered these records and nobody has verified them.</p></div>`;
  }

  /* ---------- Render ---------- */

  const TABS = [['garage', 'Garage'], ['due', 'What’s due'], ['records', 'Records'], ['export', 'Export']];
  const route = () => { const r = location.hash.slice(1); return !state.cars.length ? 'add' : r === 'add' || TABS.some(([k]) => k === r) ? r : 'garage'; };

  function render() {
    const r = route(), c = car();
    document.body.classList.toggle('solo', !c);
    document.title = `${r === 'add' ? 'Add your car' : TABS.find(([k]) => k === r)[1]} | Car care demo`;
    $('#top').innerHTML = c ? `<div class="bar">${['garage', 'add'].includes(r) ? '<span></span>' : `<a class="pick" href="#garage">${esc(title(c))}</a>`}<span class="demo">Demo</span></div>` : '';
    $('#tabs').innerHTML = c ? TABS.map(([k, n]) => `<a href="#${k}" ${r === k ? 'aria-current="page"' : ''}>${n}</a>`).join('') : '';
    $('#main').innerHTML = { add: addScreen, garage: garageScreen, due: dueScreen, records: recordsScreen, export: exportScreen }[r](c);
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
      const c = { id: id(), vin: b.vin, year: b.year, make: b.make, model: b.model, electric: b.electric, miles: Number(fd.get('miles')), milesOn: iso(new Date()), log: [{ date: iso(new Date()), miles: Number(fd.get('miles')) }], recalls: null, records: [] };
      if (fd.get('zip')) state.zip = fd.get('zip');
      state.cars.push(c); state.current = c.id; save(); go('due'); toast('Car added.');
    });
  }

  /* ---------- Mechanics ---------- */

  // The words to text or say: the tapped job first, then anything else that is overdue.
  function askFor(c, key) {
    const jobs = [...new Set([key, ...due(c).filter(d => d.group === 'now').map(d => d.key)].filter(Boolean))].map(k => SERVICES[k].name.toLowerCase());
    const want = jobs.length ? new Intl.ListFormat('en').format(jobs) : 'a checkup';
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

  const photoButton = (kind, label, cls) => `<div><input type="file" id="photo" data-kind="${kind}" accept="image/*"><label for="photo" class="${cls} wide">${label}</label></div>
    <p class="soft small">Your photo goes to Joey’s computer to be read, then it’s deleted. Any location saved in it is removed first.</p>`;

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
    for (const end = Date.now() + 60000; Date.now() < end;) {
      await pause(1200);
      const now = await ask(`/jobs/${job.id}`);
      if (now.status === 'done') return now.fields;
      if (now.status === 'failed') break;
    }
    throw new Error('not read');
  }

  async function onPhoto(file, kind) {
    const run = ++scan, show = kind === 'odometer' ? milesForm : f => receiptForm('photo', f);
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = URL.createObjectURL(file);
    open('Reading your photo…', `<img class="shot" alt="Your photo" src="${photoUrl}"><p role="status">This usually takes a few seconds.</p>`, '', () => false);
    let result;
    try {
      const fields = await readPhoto(await shrink(file), kind);
      result = fields || { note: 'Photo reading is off right now, so please type this one in.' };
    } catch { result = { note: 'That photo couldn’t be read. Try a sharper one, or type it in.' }; }
    if (run === scan && sheet.open) show(result);
  }

  function milesForm(f) {
    const c = car(), got = f && f.miles != null;
    open('Update mileage', `${f ? `<img class="shot" alt="Your dashboard" src="${photoUrl}"><p>${got ? 'Here is what the app read. Is it right?' : f.note || 'The mileage wasn’t clear in that photo, so please type it in.'}</p>` : '<p>It’s the total on the dashboard, not the trip meter.</p>'}
      ${got && f.miles < c.miles ? `<p class="bad">That’s lower than the ${num(c.miles)} you had before. Please double-check it.</p>` : ''}
      ${f ? '' : photoButton('odometer', 'Take a photo of the dashboard', 'btn2')}${field('Mileage now', 'miles', got ? f.miles : f ? '' : c.miles, MILES)}`, 'Save', fd => { setMiles(c, Number(fd.get('miles'))); commit('Mileage updated.'); });
  }

  function receiptPick() {
    open('Add a receipt', `<p>Take a photo and the app fills in the record. You check it before it saves.</p>
      ${photoButton('receipt', 'Take or choose a photo', 'btn')}
      <button type="button" class="btn2 wide" data-do="useSample">Try it with a sample receipt</button>
      <button type="button" class="btn2 wide" data-do="manual">No receipt, I’ll type it in</button>`, '', () => false);
  }

  function receiptForm(kind, f = {}) {
    const c = car(), odo = c.miles + 40, today = iso(new Date());
    const lines = [['oil', 'Synthetic oil + filter', 79.99], ['rotate', 'Rotate 4 tires', 24.95], ['battery', 'Battery test', 29.95]].filter(([k]) => !(c.electric && SERVICES[k].gas));
    const sum = lines.reduce((a, l) => a + l[2], 0);
    const s = kind === 'sample' ? { shop: 'Peachtree Tire & Lube', total: sum.toFixed(2), items: lines.map(l => l[0]) } : { shop: f.shop || '', total: f.total || '', items: f.services || [] };
    const blanks = [!f.shop && 'shop', !(f.date && f.date <= today) && 'date', f.miles == null && 'mileage', !f.total && 'total'].filter(Boolean);
    const when = kind === 'photo' ? (f.date && f.date <= today ? f.date : '') : today;
    const top = kind === 'sample' ? `<div class="receipt" role="img" aria-label="Sample receipt from Peachtree Tire &amp; Lube"><p><b>PEACHTREE TIRE &amp; LUBE</b></p><p>${nice(today)}</p><hr><div><span>Odometer</span><span>${num(odo)}</span></div>${lines.map(l => `<div><span>${l[1]}</span><span>${l[2]}</span></div>`).join('')}<hr><div><b>TOTAL</b><b>${sum.toFixed(2)}</b></div></div><p>Here is what the app would read from it. Is it right?</p>`
      : kind === 'photo' ? `<img class="shot" alt="Your receipt" src="${photoUrl}"><p>${f.note || `Here is what the app read. Is it right?${blanks.length ? ` It couldn’t find the ${new Intl.ListFormat('en').format(blanks)}.` : ''}`}</p>` : '';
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

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast('PDF saved.');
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
    sample() { const c = sampleCar(); Object.assign(state, { zip: '30303', current: c.id, cars: [c], shops: [{ id: id(), name: 'Main Street Auto (sample)', phone: '404-555-0142', texts: true, site: 'https://example.com/', hours: 'Mon to Fri, 8 to 5' }] }); save(); go('due'); },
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
    receipt: receiptPick,
    useSample() { receiptForm('sample'); },
    manual() { receiptForm('manual'); },
    removeRecord(el) { const c = car(), r = c.records.find(x => x.id === el.dataset.id); open('Remove this record?', `<p>${esc(work(r))}, ${nice(r.date)}. This can’t be undone.</p>`, 'Remove it', () => { c.records = c.records.filter(x => x !== r); commit('Record removed.'); }); },
    pdf() { download(historyPdf(), pdfName()); },
    share() { navigator.share({ files: [new File([historyPdf()], pdfName(), { type: 'application/pdf' })] }).catch(e => { if (e.name !== 'AbortError') toast('Sharing didn’t work. Save the PDF instead.'); }); },
    feedback() {
      const q = ['Which screen confused you?', 'What would bring you back to this app?', 'What did you expect to find that wasn’t there?'];
      open('Three questions', q.map((t, i) => `<label class="f">${t}<textarea name="q${i}"></textarea></label>`).join(''), 'Open email to Joey', fd => {
        const body = q.map((t, i) => `${t}\n${fd.get(`q${i}`).trim() || '(skipped)'}`).join('\n\n');
        location.href = `mailto:joey@thompsonswe.com?subject=${encodeURIComponent('Car care demo feedback')}&body=${encodeURIComponent(body)}`;
      });
    },
    reset() { open('Start the demo over?', '<p>This clears every car, record and mechanic in this browser.</p>', 'Clear and start over', () => { state = blank(); try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } history.replaceState(null, '', location.pathname); render(); scrollTo(0, 0); }); },
    close() { sheet.close(); },
  };

  document.addEventListener('click', e => { const el = e.target.closest('[data-do]'); if (el) actions[el.dataset.do](el); });
  document.addEventListener('submit', e => { if (e.target.id === 'vinForm') { e.preventDefault(); findCar(e.target); } });
  document.addEventListener('change', e => {
    if (e.target.id !== 'photo' || !e.target.files[0]) return;
    onPhoto(e.target.files[0], e.target.dataset.kind);
  });
  addEventListener('hashchange', () => { if (sheet.open) sheet.close(); render(); scrollTo(0, 0); });
  render();
})();
