/* Home care: what's in a home, what it needs, and when. A sibling of Car care, for a homeowner who doesn't know houses.
   Homes are saved in this browser, and in the person's account once they sign in (account.js).
   Outside calls: the federal recall service (recalls.js), the photo reader for receipts (reader.js) and the app's own API.
   Screens are in SCREENS near the end. Forms open in one <dialog>. */
import { EVERY, KINDS, OWN, SHUTOFFS, TASKS, TRADES, WALK } from './data.js';
import { housePic, icon, scene } from './art.js';
import { MOST, blank, clean } from './clean.js';
import { SAVED, connect } from './account.js';
import { due as dueFor, ending, tasksFor } from './due.js';
import { same } from './merge.js';
import { pdf } from './pdf.js';
import { photos } from './photos.js';
import { LOOKUP, recallsFor } from './recalls.js';
import { isPdf, pagesOf, readReceipt, shrink } from './reader.js';
import { $, ago, day, esc, id, iso, list, money, nice, plural } from './util.js';

let state = blank();
try { state = clean(JSON.parse(localStorage.getItem(SAVED))); } catch { /* start fresh */ }
const store = () => { try { localStorage.setItem(SAVED, JSON.stringify(state)); } catch { /* private mode: keep going in memory */ } };
const save = () => { store(); account.changed(); };
const home = () => state.homes.find(h => h.id === state.current) || state.homes[0];
const today = () => iso(new Date());
const byId = (all, el) => all.find(x => x.id === el.dataset.id);

/* ---------- Bits of screen ---------- */

const chip = (tone, text) => `<span class="chip ${tone}">${text}</span>`;
const picture = (pid, cls = 'thumb', alt = '') => `<img class="${cls}" data-pic="${esc(pid)}" alt="${esc(alt)}">`;
const thumbs = (pics, name) => pics?.length ? `<button type="button" class="thumbs" data-do="see" data-pics="${esc(pics.join(' '))}" data-name="${esc(name)}" aria-label="Look at the ${plural(pics.length, 'photo')} of ${esc(name)}">${pics.map(p => picture(p)).join('')}</button>` : '';
const field = (label, name, value = '', attrs = '') => `<label class="f">${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const select = (label, name, options, value) => `<label class="f">${label}<select name="${name}">${Object.entries(options).map(([k, v]) => `<option value="${esc(k)}" ${String(value) === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`;
const area = (label, name, value = '', max = 300) => `<label class="f">${label}<textarea name="${name}" maxlength="${max}">${esc(value)}</textarea></label>`;
const little = (what, text, more = '', label = '') => `<button type="button" class="plain small" data-do="${what}" ${more} ${label ? `aria-label="${esc(label)}"` : ''}>${text}</button>`;
const away = (url, words, cls = 'plain') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${words}</a>`;

const itemName = i => i.name || [i.brand, KINDS[i.kind].one].filter(Boolean).join(' ').replace(/^./, c => c.toUpperCase());
const work = r => [...r.items.map(k => TASKS[k].name), r.other].filter(Boolean).join(', ');
const sorted = h => [...h.records].sort((a, b) => b.date.localeCompare(a.date));

function paintPics(root) {
  for (const img of root.querySelectorAll('img[data-pic]:not([src])')) {
    photos.url(img.dataset.pic).then(url => { if (url) img.src = url; else img.outerHTML = '<span class="nopic small">Photo not here yet. It may still be on its way from your other device.</span>'; });
  }
}

/* ---------- Screens ---------- */

function startScreen() {
  return `<div class="stack narrow">
    <div class="tight"><h1 class="huge">Look after your house without learning about houses.</h1><p class="lead">Take a walk around with your phone. After that, this keeps your records and tells you what’s due.</p></div>
    <form class="card" id="startForm"><h2>Start with a name</h2>
      ${field('What do you call it?', 'nick', '', 'required maxlength="40" autocomplete="off" placeholder="Our house"')}
      ${field('Year it was built, if you know', 'built', '', 'type="number" inputmode="numeric" min="1700" max="2100"')}
      <button class="btn wide big">Start</button>
      <p class="soft small">No address needed. ${account.signedIn ? 'It’s saved to your account.' : 'It’s saved on this device until you sign in.'}</p></form>
    ${account.signedIn ? '' : `<section class="card tight"><h2>Already have an account?</h2><p>The one you use for Car care works here too.</p><button class="google" data-do="signIn">${GOOGLE}Continue with Google</button></section>`}</div>`;
}

const GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.500 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M47 24.500c0-1.600-.2-3.100-.4-4.500H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.800 47 24.500z"/><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>';

function homeScreen(h) {
  const all = dueFor(h), now = [...all, ...ending(h)].filter(x => x.group === 'now'), unknown = all.filter(x => x.group === 'unknown');
  const left = WALK.filter(k => k !== 'other' && !h.items.some(i => i.kind === k || (['tank', 'tankless'].includes(k) && ['tank', 'tankless'].includes(i.kind))));
  const say = now.length ? `${plural(now.length, 'thing')} due now` : unknown.length ? `${plural(unknown.length, 'job')} with no date yet` : 'Nothing is due now';
  return `<div class="stack">
    <section class="dash"><div><h1>${esc(h.nick)}</h1><p>${[h.built && `Built in ${h.built}`, plural(h.items.length, 'thing') + ' saved', plural(h.records.length, 'record')].filter(Boolean).join(', ')}</p></div>
      <div class="when"><span>${say}</span><a class="btn" href="#due">See what’s due</a></div></section>
    ${state.homes.length > 1 ? `<div class="row">${state.homes.filter(x => x !== h).map(x => `<button class="btn2" data-do="pick" data-id="${esc(x.id)}">Go to ${esc(x.nick)}</button>`).join('')}</div>` : ''}
    <section class="tight"><div class="head"><h2>What’s in it</h2>${h.items.length ? '<button class="btn2" data-do="addItem">Add something</button>' : ''}</div>
      ${h.items.length ? `<div class="things">${h.items.map(i => `<button class="thing" data-do="item" data-id="${esc(i.id)}"><span class="tile">${icon(KINDS[i.kind].icon)}</span><b>${esc(itemName(i))}</b><span class="soft small">${esc([i.place, i.model && `Model ${i.model}`].filter(Boolean).join(', ') || (i.photos ? 'Photo saved' : 'Tap to add its details'))}</span></button>`).join('')}</div>` : ''}
      ${left.length ? `<h3>${h.items.length ? 'Still to walk to' : 'Walk around and take a photo of each label'}</h3><p class="soft">Stop whenever you like. Skip what you don’t have.</p>
      <div class="things">${left.map(k => `<button class="thing todo" data-do="addItem" data-kind="${k}"><span class="tile">${icon(KINDS[k].icon)}</span><b class="lone">${KINDS[k].name}</b></button>`).join('')}${h.items.length ? '' : `<button class="thing todo" data-do="addItem" data-kind="other"><span class="tile">${icon('repair')}</span><b class="lone">Something else</b></button>`}</div>` : ''}</section>
    <section class="tight"><h2>Where to shut things off</h2><p class="soft">Save these before you need them, so anyone at home can find them.</p>
      <div class="things">${Object.entries(SHUTOFFS).map(([k, s]) => `<button class="thing ${h.off[k] ? '' : 'todo'}" data-do="shutoff" data-key="${k}"><span class="tile">${icon(s.icon)}</span><b>${s.name}</b><span class="soft small">${esc(h.off[k]?.where || (h.off[k] ? 'Photo saved' : 'Not saved yet'))}</span></button>`).join('')}</div></section>
    <div class="links">${little('editHome', 'Edit this home')}${state.homes.length < MOST.homes ? little('addHome', 'Add another home') : ''}</div></div>`;
}

const TONE = { now: 'stop', unknown: 'soon', later: 'fine' };
function dueCard(x) {
  const src = x.src ? `<p class="soft small">How often: ${away(x.src[1], x.src[0], '')}. Your own manual comes first.</p>` : '';
  return `<div class="card item ${x.group}"><span class="tile">${icon(x.icon)}</span><div><h3>${esc(x.name)}</h3>
    <p class="num">${x.text}${x.from === 'made' ? ', 10 years after your oldest one was made' : ''}</p>${x.when ? `<p class="soft small">${x.when}</p>` : ''}
    ${x.what ? `<details><summary>What it is</summary><p>${x.what}</p>${x.ask ? `<p class="gap">Say to them:</p><p class="say">${x.ask}</p>` : ''}${src}</details>` : ''}
    <div class="links">${little('did', x.group === 'unknown' ? 'I know when it was done' : 'It’s done', `data-key="${esc(x.key)}"`, `${x.name}: it’s done`)}${x.group === 'unknown' ? '' : little('remind', 'Remind me', `data-key="${esc(x.key)}"`, `Remind me: ${x.name}`)}${x.self ? '' : `<a class="plain small" href="#pros">Find my pro</a>`}${x.own ? little('dropOwn', 'Remove', `data-id="${esc(x.key)}"`, `Remove ${x.name}`) : ''}</div></div></div>`;
}

function dueScreen(h) {
  const all = dueFor(h), papers = ending(h), group = g => all.filter(x => x.group === g);
  const paperCard = p => `<div class="card item ${p.group}"><span class="tile">${icon('paper')}</span><div><h3>${esc(p.name)}</h3><p class="num">${p.text}</p><div class="links"><a class="plain small" href="#records">See the paper</a></div></div></div>`;
  const block = (title, tone, cards) => cards.length ? `<section class="tight"><div class="head"><h2>${title}</h2>${chip(tone, cards.length)}</div><div class="grid">${cards.join('')}</div></section>` : '';
  return `<div class="stack"><div class="tight"><h1>What’s due</h1><p class="lead">These are typical times for most homes. The manual for what you own comes first.</p></div>
    ${block('Due now', 'stop', [...group('now').map(dueCard), ...papers.filter(p => p.group === 'now').map(paperCard)])}
    ${block('We don’t know yet', 'soon', group('unknown').map(dueCard))}
    ${block('Later', 'fine', [...group('later').map(dueCard), ...papers.filter(p => p.group === 'later').map(paperCard)])}
    ${h.items.some(i => i.kind === 'hvac') && h.items.some(i => ['tank', 'tankless'].includes(i.kind)) ? '' : '<p class="soft">Add your heating, cooling and water heater under Home, and their upkeep shows up here.</p>'}
    <section class="card tight"><h2>Add your own</h2><p>Gutters, the dryer vent, the septic tank. How often depends on your house, so you choose.</p><div><button class="btn2" data-do="addOwn">Add a reminder of my own</button></div></section></div>`;
}

function recordsScreen(h) {
  const recs = sorted(h), spent = recs.reduce((t, r) => t + r.total, 0);
  return `<div class="stack"><div class="head"><h1>Records</h1><div class="row"><button class="btn" data-do="receipt">${icon('camera')}Add a receipt</button><button class="btn2" data-do="manual">Type one in</button></div></div>
    ${recs.length ? `<div class="card stats num"><p><b>${recs.length}</b>${recs.length === 1 ? 'record' : 'records'}</p><p><b>${money(Math.round(spent))}</b>spent on the house</p><p><b>${day(recs.at(-1).date).getFullYear()}</b>first record</p></div>
      <ol class="timeline">${recs.map(r => { const part = h.items.find(i => i.id === r.part); return `<li><span class="tile">${icon(part ? KINDS[part.kind].icon : TASKS[r.items[0]]?.icon || 'repair')}</span><div class="card"><div class="head top"><h3>${esc(work(r))}</h3><b class="num">${r.total ? money(r.total) : 'No cost'}</b></div><p class="soft small num">${esc([nice(r.date), r.pro, part && itemName(part)].filter(Boolean).join(', '))}</p>${r.note ? `<p class="small lines">${esc(r.note)}</p>` : ''}${thumbs(r.photos, work(r))}<div class="links">${little('editRecord', 'Edit', `data-id="${esc(r.id)}"`, `Edit ${work(r)}`)}${little('dropRecord', 'Remove', `data-id="${esc(r.id)}"`, `Remove ${work(r)}`)}</div></div></li>`; }).join('')}</ol>`
    : `<div class="card empty">${housePic}<p>No records yet. One old invoice is a good start, even from years ago.</p></div>`}
    <section class="tight"><div class="head"><h2>Papers</h2><button class="btn2" data-do="addPaper">Add a paper</button></div><p class="soft">Warranties, permits, insurance, HOA rules and manuals. Add the day one runs out and it shows up in What’s due.</p>
      ${h.papers.length ? `<div class="grid">${h.papers.map(p => `<div class="card"><h3>${esc(p.name)}</h3>${p.ends ? `<p class="soft small num">${p.ends < today() ? 'Ran out' : 'Runs out'} ${nice(p.ends)}</p>` : ''}${p.note ? `<p class="small lines">${esc(p.note)}</p>` : ''}${thumbs(p.photos, p.name)}<div class="links">${little('editPaper', 'Edit', `data-id="${esc(p.id)}"`, `Edit ${p.name}`)}${little('dropPaper', 'Remove', `data-id="${esc(p.id)}"`, `Remove ${p.name}`)}</div></div>`).join('')}</div>` : ''}</section>
    ${recs.length || h.items.length ? `<section class="card sunny tight">${icon('records')}<h2>Hand over the history</h2><p>Selling, or hiring someone new? Save a clean list of what’s in the house and the work it’s had.</p><fieldset><legend>Include</legend><label class="opt"><input type="checkbox" id="incCost">What I paid</label><label class="opt"><input type="checkbox" id="incSerial">Serial numbers</label></fieldset><div><button class="btn" data-do="pdf">Save as PDF</button></div></section>` : ''}</div>`;
}

function prosScreen() {
  const near = k => away(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent({ electric: 'electrician', hvac: 'heating and cooling repair', roof: 'roofer', plumber: 'plumber' }[k])}`, TRADES[k], 'btn2');
  return `<div class="stack"><div class="head"><h1>My pros</h1><button class="btn" data-do="addPro">Add someone</button></div>
    ${state.pros.length ? `<div class="grid">${state.pros.map(p => { const tel = p.phone.replace(/[^\d+]/g, ''); return `<div class="card tight"><div><h3>${esc(p.name)}</h3><p class="soft small">${TRADES[p.trade]}</p></div>${p.note ? `<p class="small lines">${esc(p.note)}</p>` : ''}${tel || p.site ? `<div class="row">${tel ? `<a class="btn" href="tel:${esc(tel)}">Call</a><a class="btn2" href="sms:${esc(tel)}">Text</a>` : ''}${p.site ? away(p.site, 'Website', 'btn2') : ''}</div>` : ''}<div class="links">${little('editPro', 'Edit', `data-id="${esc(p.id)}"`, `Edit ${p.name}`)}${little('dropPro', 'Remove', `data-id="${esc(p.id)}"`, `Remove ${p.name}`)}</div></div>`; }).join('')}</div>`
    : `<div class="card empty">${icon('pros')}<p>Save the plumber you liked, so you’re not searching with water on the floor.</p></div>`}
    <section class="tight"><h2>Don’t have one?</h2><p class="soft">These open a map search. We don’t earn anything from it.</p><div class="row">${['plumber', 'electric', 'hvac', 'roof'].map(near).join('')}</div></section></div>`;
}

const SCREENS = { home: homeScreen, due: dueScreen, records: recordsScreen, pros: prosScreen };
const TABS = [['home', 'Home'], ['due', 'What’s due'], ['records', 'Records'], ['pros', 'My pros']];
const route = () => { const r = location.hash.slice(1); return !home() ? 'start' : Object.hasOwn(SCREENS, r) ? r : 'home'; };

const WORDS = { loading: ['wait', 'Opening…'], saving: ['wait', 'Saving…'], saved: ['ok', 'Saved'], waiting: ['wait', 'Not sent yet'], expired: ['wait', 'Sign in again'], too_big: ['wait', 'Account full'], reload: ['wait', 'Reload'] };
const paintTop = () => {
  const [tone, words] = WORDS[account.status] || ['', ''];
  $('#top').innerHTML = `<div class="bar"><a class="brand" href="#home">Home care</a><div class="corner">${account.signedIn ? `<button class="who ${tone}" data-do="account"><i></i>${words || 'Account'}</button>` : '<button class="who" data-do="signInSheet">Sign in</button>'}</div></div>`;
};

function render() {
  const h = home(), r = route(), wide = r === 'start' || r === 'home';
  document.body.classList.toggle('solo', !h);
  document.body.classList.toggle('hashero', wide);
  document.title = `${h ? TABS.find(([k]) => k === r)[1] : 'Start'} | Home care`;
  $('#hero').innerHTML = wide ? scene() : '';
  paintTop();
  $('#tabs').innerHTML = h ? TABS.map(([k, n]) => `<a href="#${k}" ${r === k ? 'aria-current="page"' : ''}>${icon(k)}<span>${n}</span></a>`).join('') : '';
  $('#main').innerHTML = h ? SCREENS[r](h) : startScreen();
  paintPics($('#main'));
}
const commit = msg => { save(); render(); if (msg) toast(msg); };
let toastT;
function toast(m) { $('#toast').textContent = m; clearTimeout(toastT); toastT = setTimeout(() => { $('#toast').textContent = ''; }, 3500); }

/* ---------- The form sheet ---------- */

const sheet = $('#sheet');
let onSubmit = null, opened = 0;
function open(heading, body, submitLabel, fn, closeLabel = 'Cancel') {
  onSubmit = fn; opened++;
  sheet.setAttribute('aria-label', heading);
  sheet.innerHTML = `<form><div class="sheethead"><h2>${esc(heading)}</h2><button type="button" class="x" data-do="close" aria-label="Close">${icon('x')}</button></div><div class="sheetbody">${body}</div><div class="row sheetfoot">${submitLabel ? `<button class="btn">${submitLabel}</button>` : ''}<button type="button" class="btn2" data-do="close">${closeLabel}</button></div></form>`;
  paintPics(sheet);
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
sheet.addEventListener('submit', e => { e.preventDefault(); if (onSubmit?.(new FormData(e.target)) !== false) sheet.close(); });
sheet.addEventListener('close', () => { account.formClosed(); });
const sure = (heading, words, yes, fn) => open(heading, `<p>${words} This can’t be undone.</p>`, yes, fn, 'Keep it');

// The photos on a form. The pictures are saved as they're picked; the form keeps their ids.
const picker = (label, note = '') => `<div class="tight"><div class="thumbs edit" id="picks"></div><div><input type="file" id="pics" accept="image/*" multiple><label for="pics" class="btn2 wide">${icon('camera')}${label}</label></div>${note ? `<p class="soft small">${note}</p>` : ''}</div>`;
let picked = [];
function paintPicks() {
  $('#picks').innerHTML = picked.map((p, i) => `<div>${picture(p, 'thumb', `Photo ${i + 1}`)}<button type="button" class="x" data-do="unpick" data-id="${esc(p)}" aria-label="Take out photo ${i + 1}">${icon('x')}</button></div>`).join('');
  paintPics($('#picks'));
}
const usePicks = start => { picked = [...(start || [])]; paintPicks(); };
const keep = async file => photos.add(await shrink(file, 1600, [0.82, 0.65, 0.45], 550 * 1024));
async function addPics(files) {
  const mine = opened;
  for (const f of files) {
    if (picked.length >= MOST.pics) { toast(`That’s the most one can hold, ${MOST.pics}.`); break; }
    try { const p = await keep(f); if (mine !== opened || !$('#picks')) return; picked.push(p); paintPicks(); } catch { toast('That picture couldn’t be opened. Try a JPEG or a screenshot of it.'); }
  }
}
const withPics = x => { if (picked.length) x.photos = [...picked]; else delete x.photos; return x; };

/* ---------- Things in the house ---------- */

function itemForm(kind, i = null) {
  const h = home(), k = KINDS[kind], fresh = !i;
  open(fresh ? `Add your ${k.one}` : `Edit ${itemName(i)}`, `<p>${k.label}</p>
    ${picker('Take a photo of the label', 'Then copy the brand and model from it into the boxes below.')}
    ${kind === 'other' ? field('What is it?', 'name', i?.name, 'required maxlength="40" placeholder="Garage door opener"') : field('What do you call it?', 'name', i?.name, `maxlength="40" placeholder="Leave blank for “${esc(itemName({ kind, brand: '' }))}”"`)}
    <div class="two">${field('Brand', 'brand', i?.brand, 'maxlength="40" autocomplete="off"')}${field('Model number', 'model', i?.model, 'maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false"')}</div>
    <div class="two">${field('Serial number', 'serial', i?.serial, 'maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false"')}${field('Year it was made', 'year', i?.year, `type="number" inputmode="numeric" min="1900" max="${new Date().getFullYear() + 1}"`)}</div>
    ${field('Where is it?', 'place', i?.place, 'maxlength="40" placeholder="Basement"')}${area('Notes', 'note', i?.note)}
    <p class="soft small">Everything here is optional. “I don’t know” is a fine answer.</p>`, 'Save', fd => {
    const next = i || { id: id(), kind };
    for (const f of ['name', 'brand', 'model', 'serial', 'place', 'note']) { const v = fd.get(f).trim(); if (v) next[f] = v; else delete next[f]; }
    const y = Number(fd.get('year')); if (y) next.year = y; else delete next.year;
    withPics(next);
    const at = home().items.findIndex(x => x.id === next.id);
    if (at >= 0) home().items[at] = next; else h.items.push(next);
    commit('Saved.');
  });
  usePicks(i?.photos);
}

function itemSheet(i) {
  const h = home(), k = KINDS[i.kind], recs = sorted(h).filter(r => r.part === i.id), facts = [['Brand', i.brand], ['Model', i.model], ['Serial number', i.serial], ['Made in', i.year], ['Where', i.place]].filter(x => x[1]);
  const words = [i.brand, i.model].filter(Boolean).join(' ');
  open(itemName(i), `${thumbs(i.photos, itemName(i))}
    ${facts.length ? `<ul class="list">${facts.map(([n, v]) => `<li><span class="soft">${n}</span><br><b>${esc(v)}</b></li>`).join('')}</ul>` : '<p>Nothing saved about it yet.</p>'}${i.note ? `<p class="lines">${esc(i.note)}</p>` : ''}
    ${k.recall.length ? '<section class="tight"><h3>Recalls</h3><div id="recalls" role="status"></div></section>' : ''}
    ${words ? `<div>${away(`https://www.google.com/search?q=${encodeURIComponent(`${words} ${k.one} owner’s manual`)}`, 'Find its manual', 'btn2 wide')}</div>` : ''}
    ${recs.length ? `<section><h3>Work on it</h3><ul class="list">${recs.map(r => `<li>${esc(work(r))}<br><span class="soft small num">${esc([nice(r.date), r.pro].filter(Boolean).join(', '))}</span></li>`).join('')}</ul></section>` : ''}
    <div class="links">${little('editItem', 'Edit', `data-id="${esc(i.id)}"`)}${little('dropItem', 'Remove', `data-id="${esc(i.id)}"`)}</div>`, 'Add work on it', () => { setTimeout(() => recordForm({ part: i.id }), 0); }, 'Close');
  if (k.recall.length) paintRecalls(i);
}

async function paintRecalls(i) {
  const box = $('#recalls'), check = away(LOOKUP, 'Check the official list');
  if (!i.brand && !i.model) { box.innerHTML = `<p>Add its brand and model, and the app looks for recalls. ${check}</p>`; return; }
  box.innerHTML = '<p>Looking at the federal recall list…</p>';
  try {
    const all = await recallsFor(i), exact = all.filter(r => r.how === 'model'), brand = all.filter(r => r.how === 'brand');
    const rows = rs => `<ul class="list">${rs.map(r => `<li>${away(r.url, esc(r.title), '')}<br><span class="soft small num">${nice(r.date)}</span></li>`).join('')}</ul>`;
    box.innerHTML = `${exact.length ? `<div class="lit stop"><h3>Your model number is in ${exact.length === 1 ? 'a recall' : `${exact.length} recalls`}</h3><p>Open the notice and compare the model and the date on your label. If it matches, stop using it until you’ve read what to do.</p></div>${rows(exact)}` : ''}
      ${brand.length ? `<p>${exact.length ? 'Other recalls that name' : `Your model number ${i.model ? 'isn’t written in any we found' : 'isn’t saved yet'}. These name`} the same brand, so compare the model:</p>${rows(brand.slice(0, 6))}${brand.length > 6 ? `<p class="soft small">And ${brand.length - 6} more.</p>` : ''}` : ''}
      ${all.length ? '' : '<p>We didn’t find this brand or model in the recalls we searched. That doesn’t prove there isn’t one.</p>'}<p>${check}</p>`;
  } catch { box.innerHTML = `<p>The recall list didn’t answer just now. ${check}</p>`; }
}

/* ---------- Records ---------- */

const PDFS = ',application/pdf,.pdf';
function receiptPick(note = '') {
  open('Add a receipt', `${note ? `<p class="bad" role="alert">${note}</p>` : ''}<p>Take a photo of an invoice or receipt, or choose a PDF. The app reads what it can, and you check it before it saves.</p>
    <div><input type="file" id="scan" accept="image/*${PDFS}"><label for="scan" class="btn wide">${icon('camera')}Take a photo, or choose a file</label></div>
    <p class="soft small">It goes to our computer to be read, then it’s deleted there. Any location saved in it is removed first.</p>
    <button type="button" class="btn2 wide" data-do="manual">No receipt, I’ll type it in</button>`, '', () => false);
}

async function onScan(file) {
  open('Reading it…', '<p role="status">This takes a few seconds, or up to a minute when our computer is busy.</p>', '', () => false);
  const mine = opened;
  let pics = [], f = null, note = '';
  try {
    const blobs = isPdf(file) ? await pagesOf(file) : [await shrink(file)];
    for (const b of blobs) pics.push(await keep(b));
    for (const b of blobs) {
      const got = await readReceipt(b);
      if (!got) { note = 'Photo reading is off right now, so please type this one in. The photo is kept with it.'; break; }
      f = { shop: f?.shop || got.shop, phone: f?.phone || got.phone, date: f?.date || got.date, other: f?.other || got.other, total: Math.max(Number(f?.total) || 0, Number(got.total) || 0) };
    }
  } catch (e) {
    note = e?.name === 'PasswordException' ? 'That PDF is locked with a password. Save a copy without one, or type it in.' : pics.length ? 'That one couldn’t be read, so please type it in. The photo is kept with it.' : 'That file couldn’t be opened. Try a photo of it, or type it in.';
  }
  if (mine !== opened || !sheet.open) return;
  const blanks = f ? [!f.other && 'work that was done', !f.shop && 'company', !(f.date && f.date <= today()) && 'date', !f.total && 'total'].filter(Boolean) : [];
  recordForm({ pro: f?.shop, date: f ? (f.date <= today() ? f.date : '') || '' : undefined, total: f?.total, other: f?.other, photos: pics, phone: f?.phone }, null, note || `Here is what the app read. Is it right? Check what was done most of all, and anything handwritten.${blanks.length ? ` It couldn’t find the ${list(blanks)}.` : ''}`);
}

function recordForm(f = {}, r = null, note = '') {
  const h = home(), now = today(), from = r || f, jobs = tasksFor(h).filter(([k]) => k !== 'test' || from.items?.includes(k));
  open(r ? 'Edit the record' : 'Add a record', `${note ? `<p>${note}</p>` : ''}
    ${field('What was done?', 'other', from.other, 'maxlength="120" placeholder="Fixed the leak under the sink"')}
    <fieldset><legend>Was it any of these?</legend>${jobs.map(([k, t]) => `<label class="opt"><input type="checkbox" name="items" value="${k}" ${from.items?.includes(k) ? 'checked' : ''}>${t.name}</label>`).join('')}<p class="bad" id="need" role="alert"></p></fieldset>
    ${h.items.length ? select('What was it on?', 'part', { '': 'The house in general', ...Object.fromEntries(h.items.map(i => [i.id, itemName(i)])) }, from.part || '') : ''}
    <div class="two">${field('Date', 'date', from.date ?? now, `type="date" required max="${now}"`)}${field('Total ($)', 'total', from.total ? Number(from.total).toFixed(2) : '', 'type="number" inputmode="decimal" min="0" max="9999999" step="0.01"')}</div>
    ${field('Who did it?', 'pro', from.pro, 'maxlength="60" list="proNames" placeholder="Or: done myself"')}<datalist id="proNames">${state.pros.map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>
    ${area('Notes', 'note', from.note)}${picker('Add photos')}`, 'Save record', fd => {
    const items = fd.getAll('items'), other = fd.get('other').trim();
    if (!items.length && !other) { $('#need').textContent = 'Say what was done, or tick one of these.'; $('#need').scrollIntoView({ block: 'center' }); return false; }
    const pro = fd.get('pro').trim(), known = state.pros.some(p => p.name.toLowerCase() === pro.toLowerCase()) || home().records.some(x => x.pro.toLowerCase() === pro.toLowerCase());
    const next = withPics({ id: r?.id || id(), date: fd.get('date'), pro, total: Number(fd.get('total')) || 0, items, other, ...(fd.get('part') && { part: fd.get('part') }), ...(fd.get('note').trim() && { note: fd.get('note').trim() }) });
    const recs = home().records, at = recs.findIndex(x => x.id === next.id);
    if (at >= 0) recs[at] = next; else recs.push(next);
    save();
    if (route() === 'records') render(); else location.hash = 'records';
    toast('Saved. What’s due is updated.');
    if (!r && pro && !known && !/\b(myself|me|self|diy)\b/i.test(pro)) setTimeout(() => { if (!sheet.open) proForm({ name: pro, phone: f.phone || '' }, null, `Save ${esc(pro)} so you can find them again?`); }, 150);
  });
  usePicks(from.photos);
}

/* ---------- Papers, pros, shutoffs, reminders ---------- */

function paperForm(p = null) {
  open(p ? 'Edit the paper' : 'Add a paper', `${field('What is it?', 'name', p?.name, 'required maxlength="60" placeholder="Roof warranty"')}${field('The day it runs out, if it does', 'ends', p?.ends, 'type="date"')}${area('Notes', 'note', p?.note)}${picker('Add photos of its pages')}`, 'Save', fd => {
    const next = withPics({ id: p?.id || id(), name: fd.get('name').trim(), ...(fd.get('ends') && { ends: fd.get('ends') }), ...(fd.get('note').trim() && { note: fd.get('note').trim() }) });
    const all = home().papers, at = all.findIndex(x => x.id === next.id);
    if (at >= 0) all[at] = next; else all.push(next);
    commit('Saved.');
  });
  usePicks(p?.photos);
}

function proForm(from = {}, p = null, note = '') {
  open(p ? `Edit ${p.name}` : 'Save someone', `${note ? `<p>${note}</p>` : ''}${field('Name', 'name', from.name, 'required maxlength="60"')}${select('What they do', 'trade', TRADES, from.trade || 'plumber')}
    <div class="two">${field('Phone', 'phone', from.phone, 'type="tel" maxlength="24"')}${field('Website', 'site', from.site, 'maxlength="200" inputmode="url" autocapitalize="none"')}</div>${area('Notes', 'note', from.note)}<p class="bad" id="siteErr" role="alert"></p>`, 'Save', fd => {
    let site = fd.get('site').trim();
    if (site) { try { site = new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`).href; } catch { $('#siteErr').textContent = 'That website should look like example.com.'; return false; } }
    const next = { id: p?.id || id(), name: fd.get('name').trim(), trade: fd.get('trade'), phone: fd.get('phone').trim(), site, ...(fd.get('note').trim() && { note: fd.get('note').trim() }) };
    const at = state.pros.findIndex(x => x.id === next.id);
    if (at >= 0) state.pros[at] = next; else state.pros.push(next);
    commit('Saved.');
  }, p || !note ? 'Cancel' : 'No thanks');
}

function shutoffForm(k) {
  const s = SHUTOFFS[k], was = home().off[k];
  open(s.name, `<p>${s.why}</p>${area('Where is it, and what turns it off?', 'where', was?.where, 200)}${picker('Take a photo of it')}`, 'Save', fd => {
    const next = withPics({ ...(fd.get('where').trim() && { where: fd.get('where').trim() }) });
    if (next.where || next.photos) home().off[k] = next; else delete home().off[k];
    commit('Saved.');
  });
  usePicks(was?.photos);
}

function ownForm() {
  open('A reminder of your own', `${field('What is it?', 'name', '', 'required maxlength="60" list="ownNames" autocomplete="off" placeholder="Clean the gutters"')}<datalist id="ownNames">${OWN.map(o => `<option value="${o}">`).join('')}</datalist>${select('How often?', 'months', EVERY, 12)}${field('Last done, if you know', 'last', '', `type="date" max="${today()}"`)}`, 'Save', fd => {
    home().own.push({ id: id(), name: fd.get('name').trim(), months: Number(fd.get('months')), last: fd.get('last') || '' });
    commit('Saved.');
  });
}

function homeForm(h = null) {
  open(h ? 'Edit this home' : 'Add a home', `${field('What do you call it?', 'nick', h?.nick, 'required maxlength="40"')}${field('Year it was built, if you know', 'built', h?.built, 'type="number" inputmode="numeric" min="1700" max="2100"')}${h ? `<div>${little('dropHome', 'Remove this home')}</div>` : ''}`, 'Save', fd => { saveHome(fd, h); });
}
function saveHome(fd, h) {
  const built = Number(fd.get('built')), nick = fd.get('nick').trim() || 'My home';
  if (h) { const now = home(); now.nick = nick; if (built) now.built = built; else delete now.built; }
  else { const next = { id: id(), nick, ...(built && { built }), items: [], records: [], papers: [], own: [], done: {}, off: {} }; state.homes.push(next); state.current = next.id; }
  commit(h ? 'Saved.' : '');
}

// A reminder for the calendar on the phone or computer.
function remindSheet(key) {
  const x = dueFor(home()).find(d => d.key === key), soon = ago(-1), on = x.by > soon ? x.by : soon;
  open('Add to calendar', `<p><b>${esc(x.name)}</b><br><span class="soft num">${x.text}</span></p>${field('Remind me on', 'date', on, `type="date" required min="${today()}"`)}
    <label class="opt"><input type="radio" name="where" value="file" checked>Apple, Outlook or another calendar</label><label class="opt"><input type="radio" name="where" value="google">Google Calendar</label>`, 'Add it', fd => {
    const date = fd.get('date').replace(/-/g, ''), name = `${x.name}: ${home().nick}`, note = x.ask ? `Say to them: ${x.ask}` : x.what;
    if (fd.get('where') === 'google') { window.open(`https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: name, details: note, dates: `${date}T090000/${date}T093000` })}`, '_blank', 'noopener'); return; }
    const t = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
    const fold = l => [...l].reduce((a, ch) => { if (a.at(-1).length >= 60) a.push(' '); a[a.length - 1] += ch; return a; }, ['']).join('\r\n');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Thompson SWE//Home care//EN', 'BEGIN:VEVENT', `UID:${id()}${id()}@thompsonswe.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${date}T090000`, 'DURATION:PT30M', `SUMMARY:${t(name)}`, `DESCRIPTION:${t(note)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t(name)}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
    download(new Blob([`${lines.map(fold).join('\r\n')}\r\n`], { type: 'text/calendar;charset=utf-8' }), 'home-reminder.ics', 'Open the file to add it to your calendar.');
  });
}

function didSheet(key) {
  const x = dueFor(home()).find(d => d.key === key);
  open(x.name, `${field('When was it done?', 'date', today(), `type="date" required max="${today()}"`)}${x.own ? '' : '<p class="soft small">Paid someone? <button type="button" class="plain small" data-do="recordFor" data-key="' + esc(key) + '">Add a record with the cost</button></p>'}`, 'Save', fd => {
    const h = home(), own = h.own.find(o => o.id === key);
    if (own) own.last = fd.get('date'); else h.done[key] = fd.get('date');
    commit('Saved. What’s due is updated.');
  });
}

function download(blob, name, msg) {
  const url = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  toast(msg);
}

function historyPdf() {
  const h = home(), cost = $('#incCost').checked, serial = $('#incSerial').checked, recs = sorted(h);
  const lines = [...(h.items.length ? [{ section: 'What’s in the house' }] : []), ...h.items.map(i => ({ head: itemName(i), detail: [i.brand && `Brand ${i.brand}`, i.model && `Model ${i.model}`, serial && i.serial && `Serial ${i.serial}`, i.year && `Made in ${i.year}`, i.place].filter(Boolean).join('. ') })),
    ...(recs.length ? [{ section: 'Work done' }] : []), ...recs.map(r => ({ head: work(r), detail: [nice(r.date), r.pro].filter(Boolean).join('. '), right: cost ? (r.total ? money(r.total) : 'No cost') : '' }))];
  return pdf(`Home history: ${h.nick}`, `${h.built ? `Built in ${h.built}. ` : ''}${plural(h.items.length, 'thing')} and ${plural(recs.length, 'record')}, as of ${nice(today())}.`, lines, 'Entered by the owner and not independently verified. Made with Home care.');
}

/* ---------- Account ---------- */

function signInSheet() {
  open('Keep your home safe', `<p>Sign in and your home is saved to your account, on every device you use. It’s the same sign-in as Car care.</p>${state.homes.length ? `<p><b>${esc(list(state.homes.map(h => h.nick)))}</b> will be added to your account.</p>` : ''}<button type="button" class="google" data-do="signIn">${GOOGLE}Continue with Google</button><p class="soft small">Your homes are kept apart from your cars. Nobody else can see them.</p>`, '', () => false, 'Not now');
}
function accountSheet() {
  const say = { loading: 'Opening your account…', saving: 'Sending your latest changes…', saved: 'Everything is saved to your account.', waiting: 'Your latest changes are on this device and haven’t reached your account. The app keeps trying.', expired: 'You’ve been signed out. Sign in again to send your latest changes.', too_big: 'Your account is full, so the latest changes are only on this device. Removing old records makes room.', reload: 'There’s a newer version of this app. Reload the page to keep saving.' }[account.status] || '';
  open('Your account', `<p class="any"><b>${esc(account.email)}</b></p><p>${say}</p>${account.status === 'expired' ? `<button type="button" class="google" data-do="signIn">${GOOGLE}Continue with Google</button>` : ''}
    <p class="soft small">This is the same sign-in as <a href="https://car.thompsonswe.com/">Car care</a>.</p><button type="button" class="btn2 wide" data-do="signOut">Sign out</button><div>${little('erase', 'Delete my homes from my account')}</div>`, '', () => false, 'Close');
}

/* ---------- Taps ---------- */

const drop = (key, name) => el => { const x = byId(home()[key], el); sure(`Remove ${name(x)}?`, 'It goes for good.', 'Remove it', () => { const h = home(); h[key] = h[key].filter(y => y.id !== x.id); commit('Removed.'); }); };
const actions = {
  close() { sheet.close(); },
  signInSheet, account: accountSheet,
  signIn() { account.signIn().catch(() => toast('Sign-in didn’t start. Please try again.')); },
  async signOut() { if (!(await account.signOut())) sure('Sign out anyway?', 'Your latest changes haven’t reached your account. Signing out clears them from this device.', 'Sign out anyway', () => { account.signOut(true); }); },
  erase() { sure('Delete your homes?', 'Every home, record and photo here is deleted from your account and from this device. Your cars in Car care stay.', 'Delete them', () => { account.erase().catch(() => toast('That didn’t go through. Please try again.')); }); },
  pick(el) { state.current = el.dataset.id; commit(); scrollTo(0, 0); },
  addHome() { homeForm(); }, editHome() { homeForm(home()); },
  dropHome() { const h = home(); sure(`Remove ${h.nick}?`, 'Its things, records, papers and photos go too.', 'Remove it', () => { state.homes = state.homes.filter(x => x.id !== h.id); state.current = state.homes[0]?.id || null; commit('Removed.'); }); },
  addItem(el) {
    if (home().items.length >= MOST.items) { toast(`That’s the most one home can hold, ${MOST.items}.`); return; }
    if (el.dataset.kind) { itemForm(el.dataset.kind); return; }
    open('What are you adding?', `<div class="picks">${WALK.map(k => `<button type="button" data-do="addItem" data-kind="${k}">${icon(KINDS[k].icon)}<span>${KINDS[k].name}</span></button>`).join('')}</div>`, '', () => false);
  },
  item(el) { itemSheet(byId(home().items, el)); },
  editItem(el) { const i = byId(home().items, el); itemForm(i.kind, structuredClone(i)); },
  dropItem: el => { const i = byId(home().items, el); sure(`Remove ${itemName(i)}?`, 'Its records stay.', 'Remove it', () => { const h = home(); h.items = h.items.filter(x => x.id !== i.id); h.records.forEach(r => { if (r.part === i.id) delete r.part; }); commit('Removed.'); }); },
  shutoff(el) { shutoffForm(el.dataset.key); },
  receipt() { receiptPick(); }, manual() { recordForm(); }, recordFor(el) { recordForm({ items: [el.dataset.key] }); },
  editRecord(el) { recordForm({}, byId(home().records, el)); }, dropRecord: drop('records', work),
  addPaper() { if (home().papers.length < MOST.papers) paperForm(); else toast(`That’s the most one home can hold, ${MOST.papers}.`); }, editPaper(el) { paperForm(byId(home().papers, el)); }, dropPaper: drop('papers', p => p.name),
  addPro() { if (state.pros.length < MOST.pros) proForm(); else toast(`That’s the most you can save, ${MOST.pros}.`); }, editPro(el) { const p = byId(state.pros, el); proForm(p, p); },
  dropPro(el) { const p = byId(state.pros, el); sure(`Remove ${p.name}?`, 'Records that name them stay.', 'Remove them', () => { state.pros = state.pros.filter(x => x.id !== p.id); commit('Removed.'); }); },
  addOwn() { if (home().own.length < MOST.own) ownForm(); else toast(`That’s the most one home can hold, ${MOST.own}.`); }, dropOwn: drop('own', o => o.name),
  did(el) { didSheet(el.dataset.key); }, remind(el) { remindSheet(el.dataset.key); },
  unpick(el) { picked = picked.filter(p => p !== el.dataset.id); paintPicks(); },
  see(el) { open(el.dataset.name, el.dataset.pics.split(' ').map((p, i) => picture(p, 'full', `Photo ${i + 1}`)).join(''), '', () => false, 'Close'); },
  pdf() { download(historyPdf(), `${home().nick} history`.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.pdf', 'PDF saved.'); },
};
document.addEventListener('click', e => { const el = e.target.closest('[data-do]'); if (el) actions[el.dataset.do](el); });
document.addEventListener('submit', e => { if (e.target.id === 'startForm') { e.preventDefault(); saveHome(new FormData(e.target)); scrollTo(0, 0); } });
document.addEventListener('change', e => {
  const files = [...(e.target.files || [])];
  if (!files.length) return;
  e.target.value = '';
  if (e.target.id === 'scan') onScan(files[0]); else if (e.target.id === 'pics') addPics(files);
});
addEventListener('hashchange', () => { if (sheet.open) sheet.close(); render(); scrollTo(0, 0); });

/* ---------- Start ---------- */

// Another copy of the homes, from the account. Never swapped under an open form: account.js waits for busy() to end.
function replace(next) {
  if (same(clean(state), next)) return;
  state = structuredClone(next);
  store(); render();
}
// Only the corner button changes with the account's status, except on the start screen, which offers the sign-in.
function accountChanged(message) {
  if (!home() && !sheet.open && !$('#startForm input')?.value) render(); else { paintTop(); }
  if (message) toast(message);
}
const account = connect({ saved: () => state, replace, busy: () => sheet.open, changed: accountChanged });
render();
account.start().catch(() => { /* the app works on this device without it */ });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { /* the app works without it */ });
