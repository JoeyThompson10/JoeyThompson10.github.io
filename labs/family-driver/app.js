/* Family driver demo. Everything lives in this browser; there is no server.
   Screens: welcome, drive, cars, car detail, family. Forms open in one <dialog>. */
(() => {
  'use strict';

  const KEY = 'family-driver-demo-v1';
  // Georgia, Class D: 40 supervised hours, 6 of them at night. https://dds.georgia.gov/node/1306
  const GOAL = { total: 40, night: 6 };

  // Typical intervals, not any manufacturer's schedule. The screen says so.
  const SERVICES = {
    oil: { name: 'Oil change', miles: 5000, months: 6 },
    rotate: { name: 'Tire rotation', miles: 6000, months: 6 },
    brakes: { name: 'Brake inspection', miles: 12000, months: 12 },
    air: { name: 'Engine air filter', miles: 15000, months: 24 },
    wipers: { name: 'Wiper blades', months: 12 },
    battery: { name: 'Battery test', months: 12 },
    rinse: { name: 'Underbody rinse', months: 3 },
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
  const nice = s => day(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const hm = min => { const h = Math.floor(min / 60), m = min % 60; return h ? (m ? `${h} hr ${m} min` : `${h} hr`) : `${m} min`; };
  const hrs = min => (Math.floor(min / 6) / 10).toString();

  let state = null;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch { /* start fresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep going in memory */ } };

  function sample() {
    const drives = [[2, 55, 0, 'Grocery run'], [4, 40, 1, 'Home from practice'], [8, 90, 0, 'Highway, light rain'], [11, 60, 0, 'Parallel parking'],
      [15, 75, 1, 'Dinner across town'], [18, 120, 0, 'Trip to the lake'], [22, 60, 0, 'School and back'], [25, 105, 0, 'Interstate practice'],
      [29, 50, 1, 'Neighborhood at night'], [33, 150, 0, 'Weekend drive'], [38, 90, 0, 'Downtown'], [44, 60, 0, 'First time on a main road'], [49, 45, 0, 'Empty parking lot']];
    return {
      role: 'teen', active: null,
      family: { parent: 'Dana', teen: 'Riley', zip: '30303', code: 'ROAD-4827', joined: true },
      drives: drives.map(([d, min, night, note]) => ({ id: id(), date: ago(d), min, night: !!night, adult: 'Dana', note })),
      cars: [{
        id: id(), name: '2016 Honda Civic', miles: 84210, records: [
          { id: id(), date: ago(205), miles: 78900, shop: 'Main Street Auto', total: 64.5, items: ['oil', 'rotate'] },
          { id: id(), date: ago(290), miles: 76400, shop: 'Done at home', total: 21.99, items: ['air'] },
          { id: id(), date: ago(300), miles: 76100, shop: 'Main Street Auto', total: 0, items: ['brakes'] },
        ],
      }],
    };
  }

  /* ---------- Rules ---------- */

  function totals() {
    const night = state.drives.filter(d => d.night).reduce((a, d) => a + d.min, 0);
    const total = state.drives.reduce((a, d) => a + d.min, 0);
    return { night, total, day: total - night };
  }

  // Rough climate from the first digits of a ZIP code. Good enough to show the idea.
  function climate(zip) {
    const a = zip[0], b = Number(zip.slice(0, 2));
    if ('37'.includes(a) || b === 29 || (b >= 85 && b <= 89))
      return { key: 'battery', why: 'Long hot summers wear a battery out early. A shop can test it in a few minutes, often for free.' };
    if (a === '9' && b < 97)
      return { key: 'wipers', why: 'Months of sun dry out the rubber before the rain comes back.' };
    return { key: 'rinse', why: 'Road salt sits under the car and starts rust. Rinse it off through the winter.' };
  }

  function due(car) {
    const cl = climate(state.family.zip);
    const out = [...BASE, cl.key].map(k => {
      const s = SERVICES[k];
      const last = car.records.filter(r => r.items.includes(k)).sort((a, b) => b.miles - a.miles || b.date.localeCompare(a.date))[0];
      const row = { key: k, name: s.name, why: k === cl.key ? cl.why : '' };
      if (!last) return { ...row, rank: 0, text: 'No record yet', sub: 'Add the last receipt, or have it checked.' };
      const by = day(last.date); by.setMonth(by.getMonth() + s.months);
      const days = Math.round((by - day(iso(new Date()))) / 864e5);
      const miles = s.miles ? last.miles + s.miles - car.miles : Infinity;
      const late = miles <= 0 || days <= 0;
      const text = miles <= 0 ? `Due now, ${num(-miles)} miles over` : days <= 0 ? `Due now, since ${nice(iso(by))}`
        : s.miles ? `In ${num(miles)} miles, or by ${nice(iso(by))}` : `By ${nice(iso(by))}`;
      return { ...row, late, rank: late ? -1 : Math.min(miles / (s.miles || 1), days / (s.months * 30)), text, sub: `Last done ${nice(last.date)}` };
    });
    return out.sort((a, b) => a.rank - b.rank);
  }

  /* ---------- Screens ---------- */

  function welcome() {
    return `<div class="stack" style="padding-top:2.5rem">
      <div class="tight"><h1>From learner’s permit to a car that’s looked after.</h1>
      <p>Log practice hours together. Then keep the car’s records in the same place.</p></div>
      <div class="tight">
        <button class="btn wide big" data-do="sample">Look around with a sample family</button>
        <button class="btn2 wide big" data-do="setup">Set up my own family</button>
      </div>
      <p class="soft small">This is an early demo. What you type stays in this browser and is not sent anywhere. <a href="/labs/">Thompson SWE Labs</a></p>
    </div>`;
  }

  function road() {
    const t = totals();
    const dayGoal = GOAL.total - GOAL.night;
    const nightH = t.night / 60, dayH = t.day / 60 + Math.max(0, nightH - GOAL.night);
    const cell = (h, i, n) => `<i class="${n ? 'n' : ''}" style="--f:${Math.round(Math.min(1, Math.max(0, h - i)) * 100)}%"></i>`;
    const dashes = Array.from({ length: dayGoal }, (_, i) => cell(dayH, i, false)).join('') + Array.from({ length: GOAL.night }, (_, i) => cell(nightH, i, true)).join('');
    const left = Math.max(0, GOAL.total * 60 - t.total), nLeft = Math.max(0, GOAL.night * 60 - t.night);
    const msg = !left && !nLeft ? 'All the hours are done.' : left ? `${hm(left)} to go${nLeft ? `, with at least ${hm(nLeft)} of it at night` : '. Night hours are done'}.` : `${hm(nLeft)} of night driving to go.`;
    return `<section class="road" aria-label="Practice hours">
      <p><span class="count">${hrs(t.total)}</span> <span class="of">of ${GOAL.total} hours</span></p>
      <div class="lanes" aria-hidden="true">${dashes}</div>
      <p class="key num"><span style="--c:var(--day)">Day ${hm(t.day)}</span><span style="--c:var(--night)">Night ${hm(t.night)} of ${GOAL.night} hr</span></p>
      <p style="margin-top:.5rem">${msg}</p>
    </section>`;
  }

  function driveScreen() {
    const f = state.family, teen = state.role === 'teen';
    const list = [...state.drives].sort((a, b) => b.date.localeCompare(a.date));
    let action;
    if (state.active) action = `<section class="card stack"><div class="tight"><h2>${teen ? 'Drive in progress' : `${esc(f.teen)} is driving`}</h2>
        <p class="clock" id="clock">0:00</p></div>
        ${teen ? '<button class="btn wide big" data-do="stop">Stop and save</button><p class="soft small">Put the phone away while you drive. The timer keeps counting if you close this page.</p>' : `<p class="soft">Started at ${new Date(state.active).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}. The app never tracks where.</p>`}</section>`;
    else if (!f.joined) action = invite();
    else action = `<div class="tight">${teen ? '<button class="btn wide big" data-do="start">Start a drive</button>' : ''}
        <button class="btn2 wide" data-do="addDrive">Add a past drive</button></div>`;
    return `<div class="stack"><h1>${teen ? 'Your practice hours' : `${esc(f.teen)}’s practice hours`}</h1>
      ${road()}${action}
      <section class="tight"><div class="head"><h2>Drive log</h2>${list.length ? '<button class="plain" data-do="logPdf">Save log as PDF</button>' : ''}</div>
      ${list.length ? `<ul class="list">${list.map(d => `<li><div><h3>${esc(d.note || (d.night ? 'Night drive' : 'Day drive'))}</h3><p class="soft small">${nice(d.date)} with ${esc(d.adult)}</p></div><div class="end num"><p>${hm(d.min)}</p><p class="soft small">${d.night ? 'Night' : 'Day'}</p></div></li>`).join('')}</ul>` : '<p class="soft">No drives yet. The first one shows up here for both of you.</p>'}</section>
      <p class="soft small">Georgia asks for ${GOAL.total} supervised hours, ${GOAL.night} of them at night, before a Class D license. It does not require a log; a parent swears to the hours. <a href="https://dds.georgia.gov/node/1306">Georgia DDS</a></p></div>`;
  }

  const invite = () => `<section class="card stack"><div class="tight"><h2>Invite ${esc(state.family.teen)}</h2>
    <p>${esc(state.family.teen)} joins with this code, and you both see the same hours.</p><p class="clock">${esc(state.family.code)}</p>
    <p class="soft small">The code is for show in this demo. Tap below to see what ${esc(state.family.teen)} would see.</p></div>
    <button class="btn wide" data-do="join">Join as ${esc(state.family.teen)}</button></section>`;

  function carsScreen() {
    return `<div class="stack"><h1>Family cars</h1>
      ${state.cars.length ? state.cars.map(c => { const n = due(c)[0]; return `<a class="card carlink" href="#car/${c.id}"><div><h2>${esc(c.name)}</h2><p class="soft num">${num(c.miles)} miles</p><p class="${n.late ? 'bad' : ''}">${esc(n.name)}: ${n.text.replace(/^[DIBN]/, x => x.toLowerCase())}</p></div><span aria-hidden="true">›</span></a>`; }).join('') : '<p class="soft">Add the car your teen is learning in. Its records will be ready when they get their license.</p>'}
      <button class="${state.cars.length ? 'btn2' : 'btn'} wide" data-do="addCar">Add a car</button></div>`;
  }

  function carScreen(c) {
    const recs = [...c.records].sort((a, b) => b.date.localeCompare(a.date));
    return `<div class="stack"><div><a href="#cars">All cars</a><h1 style="margin-top:.5rem">${esc(c.name)}</h1>
      <p class="num">${num(c.miles)} miles <button class="plain" data-do="miles" style="margin-left:.5rem">Update</button></p></div>
      <button class="btn wide big" data-do="receipt">Add a receipt</button>
      <section class="tight"><h2>What’s due next</h2><ul class="list">${due(c).map(d => `<li><div><h3>${esc(d.name)}</h3><p class="${d.late ? 'bad' : ''} num">${d.text}</p>
        ${d.why ? `<p class="small">For your area (${esc(state.family.zip)}): ${d.why}</p>` : ''}<p class="soft small">${d.sub}</p></div></li>`).join('')}</ul>
        <p class="soft small">These are typical intervals. Your owner’s manual has the right ones for this car.</p></section>
      <section class="tight"><div class="head"><h2>Service history</h2>${recs.length ? '<button class="plain" data-do="carPdf">Save history as PDF</button>' : ''}</div>
      ${recs.length ? `<ul class="list">${recs.map(r => `<li><div><h3>${r.items.map(k => SERVICES[k].name).join(', ')}</h3><p class="soft small num">${nice(r.date)} at ${num(r.miles)} miles</p><p class="soft small">${esc(r.shop)}</p></div><p class="end num">${r.total ? money(r.total) : 'No charge'}</p></li>`).join('')}</ul>` : '<p class="soft">No records yet. Add a receipt to start the history.</p>'}</section></div>`;
  }

  function familyScreen() {
    const f = state.family;
    return `<div class="stack"><h1>Family</h1>
      <ul class="list"><li><h3>${esc(f.parent)}</h3><p class="soft">Parent</p></li><li><h3>${esc(f.teen)}</h3><p class="soft">${f.joined ? 'Teen driver' : 'Not joined yet'}</p></li><li><h3>Home ZIP code</h3><p class="soft num">${esc(f.zip)}</p></li></ul>
      ${f.joined ? '' : invite()}
      <section class="card tight"><h2>What do you think?</h2><p>Three quick questions. Your answers open as an email to Joey.</p><button class="btn wide" data-do="feedback">Answer three questions</button></section>
      <section class="tight"><h2>What the app keeps</h2><p>Drive times, car records and a ZIP code. No location, and nothing about a teen that the teen can’t see.</p>
      <p class="soft small">In this demo it all stays in this browser, so two phones do not share a family yet.</p>
      <div><button class="plain" data-do="reset">Start the demo over</button></div></section></div>`;
  }

  /* ---------- Render ---------- */

  let tick;
  const route = () => location.hash.slice(1).split('/');
  const car = () => state.cars.find(c => c.id === route()[1]);

  function render() {
    clearInterval(tick);
    document.body.classList.toggle('solo', !state);
    if (!state) { $('#top').innerHTML = ''; $('#tabs').innerHTML = ''; $('#main').innerHTML = welcome(); return; }
    const f = state.family, r = route()[0];
    const tab = r === 'car' ? 'cars' : ['cars', 'family'].includes(r) ? r : 'drive';
    $('#top').innerHTML = `<div class="bar"><span class="demo">${f.joined ? 'Demo: view as' : 'Demo'}</span>${f.joined ? `<div class="who">${['parent', 'teen'].map(k => `<button data-do="role" data-v="${k}" aria-pressed="${state.role === k}">${esc(f[k])}</button>`).join('')}</div>` : ''}</div>`;
    $('#tabs').innerHTML = [['drive', 'Drive'], ['cars', 'Cars'], ['family', 'Family']].map(([k, n]) => `<a href="#${k}" ${tab === k ? 'aria-current="page"' : ''}>${n}</a>`).join('');
    $('#main').innerHTML = r === 'car' && car() ? carScreen(car()) : tab === 'cars' ? carsScreen() : tab === 'family' ? familyScreen() : driveScreen();
    if (state.active && $('#clock')) {
      const show = () => { const s = Math.max(0, Math.floor((Date.now() - state.active) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; $('#clock').textContent = `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`; };
      show(); tick = setInterval(show, 1000);
    }
  }

  function commit(msg) { save(); render(); if (msg) toast(msg); }
  let toastT;
  function toast(m) { $('#toast').textContent = m; clearTimeout(toastT); toastT = setTimeout(() => { $('#toast').textContent = ''; }, 3500); }

  const sheet = $('#sheet');
  let onSubmit = null;
  function open(title, body, submitLabel, fn) {
    onSubmit = fn;
    sheet.setAttribute('aria-label', title);
    sheet.innerHTML = `<form><h2>${esc(title)}</h2>${body}<div class="row">${submitLabel ? `<button class="btn">${submitLabel}</button>` : ''}<button type="button" class="btn2" data-do="close">Cancel</button></div></form>`;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  }
  sheet.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (onSubmit(fd) !== false) { sheet.close(); }
  });

  const field = (label, name, value = '', attrs = '') => `<label class="f">${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;

  function driveForm(title, d, done) {
    open(title, `${d.hint ? `<p class="soft small">${d.hint}</p>` : ''}
      <div class="two">${field('Date', 'date', d.date, `type="date" required max="${iso(new Date())}"`)}${field('Minutes', 'min', d.min, 'type="number" inputmode="numeric" min="1" max="720" step="1" required')}</div>
      <fieldset><legend>When was it?</legend><div class="row"><label class="opt"><input type="radio" name="night" value="" ${d.night ? '' : 'checked'}>Daytime</label><label class="opt"><input type="radio" name="night" value="1" ${d.night ? 'checked' : ''}>Night</label></div></fieldset>
      ${field('Adult in the car', 'adult', state.family.parent, 'required maxlength="40"')}${field('What did you practice? (optional)', 'note', '', 'maxlength="60"')}`,
    'Save drive', fd => {
      state.drives.push({ id: id(), date: fd.get('date'), min: Number(fd.get('min')), night: !!fd.get('night'), adult: fd.get('adult').trim(), note: fd.get('note').trim() });
      done?.(); commit('Drive saved. You both see it.');
    });
  }

  const SAMPLE = { shop: 'Peachtree Tire & Lube', total: 142.86, items: ['oil', 'rotate', 'battery'] };
  let photoUrl;
  function receiptPick() {
    open('Add a receipt', `<p>Take a photo and the app fills in the record. You check it before it saves.</p>
      <button type="button" class="btn wide" data-do="useSample">Try it with a sample receipt</button>
      <div><input type="file" id="photo" accept="image/*"><label for="photo" class="btn2 wide">Use my own photo</label></div>
      <button type="button" class="btn2 wide" data-do="manual">No receipt, I did it myself</button>`, '', () => false);
  }
  function receiptForm(kind) {
    const c = car(), s = kind === 'sample' ? SAMPLE : { shop: kind === 'manual' ? 'Done at home' : '', total: '', items: [] };
    const top = kind === 'sample' ? `<div class="receipt" role="img" aria-label="Sample receipt"><p><b>PEACHTREE TIRE &amp; LUBE</b></p><p>${nice(iso(new Date()))}</p><hr><div><span>Odometer</span><span>${num(c.miles + 40)}</span></div><div><span>Synthetic oil + filter</span><span>79.99</span></div><div><span>Rotate 4 tires</span><span>24.95</span></div><div><span>Battery test</span><span>29.95</span></div><div><span>Tax</span><span>7.97</span></div><hr><div><b>TOTAL</b><b>142.86</b></div></div><p>Here is what the app would read from it. Is it right?</p>`
      : kind === 'photo' ? `<img class="shot" alt="Your receipt" src="${photoUrl}"><p>Reading real photos is not built yet. Fill this one in by hand to see how the record looks. The photo is not saved or sent anywhere.</p>` : '';
    open(kind === 'manual' ? 'Add work you did' : 'Check the record', `${top}
      <fieldset><legend>Work done</legend>${Object.entries(SERVICES).map(([k, v]) => `<label class="opt"><input type="checkbox" name="items" value="${k}" ${s.items.includes(k) ? 'checked' : ''}>${v.name}</label>`).join('')}<p class="bad" id="need" role="alert"></p></fieldset>
      <div class="two">${field('Date', 'date', iso(new Date()), `type="date" required max="${iso(new Date())}"`)}${field('Mileage', 'miles', kind === 'sample' ? c.miles + 40 : c.miles, 'type="number" inputmode="numeric" min="0" max="999999" step="1" required')}</div>
      <div class="two">${field('Shop', 'shop', s.shop, 'required maxlength="50"')}${field('Total ($)', 'total', s.total, 'type="number" inputmode="decimal" min="0" max="99999" step="0.01"')}</div>`,
    'Save record', fd => {
      const items = fd.getAll('items');
      if (!items.length) { $('#need').textContent = 'Pick at least one kind of work.'; $('#need').scrollIntoView({ block: 'center' }); return false; }
      const miles = Number(fd.get('miles'));
      c.records.push({ id: id(), date: fd.get('date'), miles, shop: fd.get('shop').trim(), total: Number(fd.get('total')) || 0, items });
      c.miles = Math.max(c.miles, miles);
      commit('Record saved. What’s due is updated.');
    });
  }

  /* ---------- PDF: a small text-only writer, so nothing has to be downloaded ---------- */

  function pdf(filename, title, sub, lines, foot) {
    // Standard PDF fonts cover Latin-1 only; anything else prints as "?".
    const clean = s => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[^\x20-\x7e\xa0-\xff]/g, '?');
    const put = (x, y, size, bold, s) => `BT /F${bold ? 2 : 1} ${size} Tf ${x} ${y} Td (${clean(s).replace(/[\\()]/g, '\\$&')}) Tj ET\n`;
    const pages = [];
    let y = 0, buf = '';
    const fresh = () => { if (buf) pages.push(buf); buf = put(54, 32, 9, 0, foot); y = 730; };
    fresh();
    buf += put(54, y, 20, 1, title); y -= 20;
    buf += put(54, y, 11, 0, sub); y -= 34;
    for (const [head, detail, right] of lines) {
      if (y < 80) fresh();
      buf += put(54, y, 12, 1, head) + (right ? put(470, y, 11, 0, right) : '') + put(54, y - 15, 10.5, 0, detail);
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
    const url = URL.createObjectURL(new Blob([Uint8Array.from(out, c => c.charCodeAt(0))], { type: 'application/pdf' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast('PDF saved.');
  }

  /* ---------- Actions ---------- */

  const newFamily = fd => {
    state = { role: 'parent', active: null, drives: [], cars: [], family: { parent: fd.get('parent').trim(), teen: fd.get('teen').trim(), zip: fd.get('zip'), code: `ROAD-${1000 + Math.floor(Math.random() * 9000)}`, joined: false } };
    location.hash = 'drive'; commit();
  };

  const actions = {
    sample() { state = sample(); location.hash = 'drive'; commit(); scrollTo(0, 0); },
    setup() { open('Set up your family', `${field('Your first name', 'parent', '', 'required maxlength="20" autocomplete="off"')}${field('Your teen’s first name', 'teen', '', 'required maxlength="20" autocomplete="off"')}
      ${field('Home ZIP code', 'zip', '', 'required inputmode="numeric" pattern="[0-9]{5}" maxlength="5" title="Five digits" autocomplete="off"')}<p class="soft small">The ZIP code sets car care for your weather. This demo uses Georgia’s driving hours for everyone.</p>`, 'Create family', newFamily); },
    join() { state.family.joined = true; state.role = 'teen'; location.hash = 'drive'; commit(`You’re in as ${state.family.teen}.`); scrollTo(0, 0); },
    role(el) { state.role = el.dataset.v; commit(); $(`[data-do=role][data-v=${state.role}]`).focus(); },
    start() { state.active = Date.now(); commit(); },
    stop() {
      const from = new Date(state.active), h = from.getHours();
      driveForm('Save this drive', { date: iso(from), min: Math.min(720, Math.max(1, Math.round((Date.now() - from) / 60000))), night: h >= 19 || h < 6, hint: 'Just trying it out? Change the minutes to see the road fill in.' }, () => { state.active = null; });
      $('#sheet .row:last-child').insertAdjacentHTML('beforeend', '<button type="button" class="plain" data-do="discard">Discard this drive</button>');
    },
    discard() { state.active = null; sheet.close(); commit('Drive discarded.'); },
    addDrive() { driveForm('Add a past drive', { date: iso(new Date()), min: '', night: false }); },
    logPdf() {
      const t = totals(), f = state.family;
      pdf('driving-log.pdf', `Supervised driving log: ${f.teen}`, `${hm(t.total)} total, ${hm(t.night)} at night. Goal: ${GOAL.total} hours, ${GOAL.night} at night (Georgia).`,
        [...state.drives].sort((a, b) => a.date.localeCompare(b.date)).map(d => [`${nice(d.date)}, ${d.night ? 'night' : 'day'}`, `With ${d.adult}${d.note ? `. ${d.note}` : ''}`, hm(d.min)]), `Entered by the family. Printed ${nice(iso(new Date()))} from a demo app.`);
    },
    addCar() { open('Add a car', `${field('Year, make and model', 'name', '', 'required maxlength="40" placeholder="2016 Honda Civic"')}${field('Mileage now', 'miles', '', 'type="number" inputmode="numeric" min="0" max="999999" step="1" required')}`, 'Add car', fd => { const c = { id: id(), name: fd.get('name').trim(), miles: Number(fd.get('miles')), records: [] }; state.cars.push(c); save(); location.hash = `car/${c.id}`; toast('Car added.'); }); },
    miles() { const c = car(); open('Update mileage', field('Mileage now', 'miles', c.miles, 'type="number" inputmode="numeric" min="0" max="999999" step="1" required'), 'Save', fd => { c.miles = Number(fd.get('miles')); commit('Mileage updated.'); }); },
    receipt: receiptPick,
    useSample() { receiptForm('sample'); },
    manual() { receiptForm('manual'); },
    carPdf() {
      const c = car();
      pdf('car-history.pdf', `Service history: ${c.name}`, `${num(c.miles)} miles as of ${nice(iso(new Date()))}. ${c.records.length} record${c.records.length === 1 ? '' : 's'}.`,
        [...c.records].sort((a, b) => b.date.localeCompare(a.date)).map(r => [r.items.map(k => SERVICES[k].name).join(', '), `${nice(r.date)} at ${num(r.miles)} miles. ${r.shop}`, r.total ? money(r.total) : 'No charge']), 'Entered by the owner and not independently verified. Made with a demo app.');
    },
    feedback() {
      const q = ['Which screen confused you?', 'Which part would you open every week?', 'What did you expect to find that wasn’t there?'];
      open('Three questions', q.map((t, i) => `<label class="f">${t}<textarea name="q${i}"></textarea></label>`).join(''), 'Open email to Joey', fd => {
        const body = q.map((t, i) => `${t}\n${fd.get(`q${i}`).trim() || '(skipped)'}`).join('\n\n');
        location.href = `mailto:joey@thompsonswe.com?subject=${encodeURIComponent('Family driver demo feedback')}&body=${encodeURIComponent(body)}`;
      });
    },
    reset() { open('Start the demo over?', '<p>This clears every drive and car record in this browser.</p>', 'Clear and start over', () => { state = null; try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } history.replaceState(null, '', location.pathname); render(); scrollTo(0, 0); }); },
    close() { sheet.close(); },
  };

  document.addEventListener('click', e => { const el = e.target.closest('[data-do]'); if (el) actions[el.dataset.do](el); });
  document.addEventListener('change', e => {
    if (e.target.id !== 'photo' || !e.target.files[0]) return;
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = URL.createObjectURL(e.target.files[0]);
    receiptForm('photo');
  });
  addEventListener('hashchange', () => { if (sheet.open) sheet.close(); render(); scrollTo(0, 0); });
  render();
})();
