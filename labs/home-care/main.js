/* Home care: what's in a home, what it needs, and when. A sibling of Car care, for a homeowner who doesn't know houses.
   Homes are saved in this browser, and in the person's account once they sign in (account.js).
   Outside calls: the federal recall service (recalls.js), the photo reader for receipts (reader.js) and the app's own API.
   Screens are in SCREENS near the end. Forms open in one <dialog>. */
import { EVERY, KINDS, OWN, SHUTOFFS, TASKS, TRADES, WALK } from './data.js';
import { housePic, icon, scene } from './art.js';
import { MOST, blank, clean, partIds, photoIds } from './clean.js';
import { FEEDBACK } from './config.js';
import { SAVED, connect } from './account.js';
import { due as dueFor, ending, tasksFor, tasksLeft } from './due.js';
import { cameBack, comeBack, sendFeedback } from './feedback.js';
import { readCard, writeCard } from './card.js';
import { merge, same } from './merge.js';
import { PART, fileName, isPdf, isTooBig } from './originals.js';
import { pdf } from './pdf.js';
import { photos } from './photos.js';
import { readContact, readPlace } from './place.js';
import { LOOKUP, recallsFor } from './recalls.js';
import { pagesOf, readReceipt, shrink } from './reader.js';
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
const thumbs = (pics, name, files) => pics?.length ? `<button type="button" class="thumbs" data-do="see" data-pics="${esc(pics.join(' '))}" data-parts="${esc((files || []).map(f => f.parts[0]).join(' '))}" data-name="${esc(name)}" aria-label="Look at the ${plural(pics.length, 'photo')} of ${esc(name)}">${pics.map(p => picture(p)).join('')}</button>` : '';
const field = (label, name, value = '', attrs = '') => `<label class="f">${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const select = (label, name, options, value) => `<label class="f">${label}<select name="${name}">${Object.entries(options).map(([k, v]) => `<option value="${esc(k)}" ${String(value) === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`;
const area = (label, name, value = '', max = 300) => `<label class="f">${label}<textarea name="${name}" maxlength="${max}">${esc(value)}</textarea></label>`;
const little = (what, text, more = '', label = '') => `<button type="button" class="plain small" data-do="${what}" ${more} ${label ? `aria-label="${esc(label)}"` : ''}>${text}</button>`;
// A map search in the phone's own map app: Apple Maps on iPhone and iPad, whichever one is the default on Android. A computer gets a page.
const onApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const mapLink = (what, words, cls) => {
  const q = encodeURIComponent(what);
  if (onApple) return `<a class="${cls}" href="https://maps.apple.com/?q=${q}">${words}</a>`;
  if (/Android/.test(navigator.userAgent)) return `<a class="${cls}" href="geo:0,0?q=${q}">${words}</a>`;
  return away(`https://www.google.com/maps/search/?api=1&query=${q}`, words, cls);
};
const away = (url, words, cls = 'plain') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${words}</a>`;

const itemName = i => i.name || [i.brand, KINDS[i.kind].one].filter(Boolean).join(' ').replace(/^./, c => c.toUpperCase());
const work = r => [...r.items.map(k => TASKS[k].name), r.other].filter(Boolean).join(', ');
const sorted = h => [...h.records].sort((a, b) => b.date.localeCompare(a.date));

const own = (what, x, name) => `data-id="${esc(x.id)}" aria-label="${what} ${esc(name)}"`;
const links = (x, name, verbs) => `<div class="links">${Object.entries(verbs).map(([say, act]) => `<button type="button" class="plain small" data-do="${act}" ${own(say, x, name)}>${say}</button>`).join('')}</div>`;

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
    ${account.signedIn ? '' : `<section class="card tight"><h2>Already have an account?</h2><p>The one you use for Car care works here too.</p><button class="google" data-do="signIn">${GOOGLE}Continue with Google</button></section>`}
    <div class="links">${little('loadBackup', 'Open a saved copy')}</div></div>`;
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
    <section class="tight"><div class="head"><h2>Notes</h2><button class="btn2" data-do="addNote">Add a note</button></div>${h.notes.length ? `<div class="grid">${[...h.notes].sort((a, b) => b.on.localeCompare(a.on)).map(n => `<div class="card"><p class="lines">${esc(n.text)}</p><p class="soft small num">${nice(n.on)}</p>${links(n, `the note from ${nice(n.on)}`, { Edit: 'editNote', Share: 'sendNote', Remove: 'dropNote' })}</div>`).join('')}</div>` : '<p class="soft">Paint colors, filter sizes, a noise you heard, a question for the plumber.</p>'}</section>
    <div class="links">${little('editHome', 'Edit this home')}${state.homes.length < MOST.homes ? little('addHome', 'Add another home') : ''}${little('backup', 'Save a copy')}${little('loadBackup', 'Open a saved copy')}${FEEDBACK ? little('feedback', 'Tell us what you think') : ''}</div></div>`;
}

const TONE = { now: 'stop', unknown: 'soon', later: 'fine' };
function dueCard(x) {
  const src = x.src ? `<p class="soft small">${x.srcFor || 'How often'}: ${away(x.src[1], x.src[0], '')}. Your own manual comes first.</p>` : '';
  return `<div class="card item ${x.group}"><span class="tile">${icon(x.icon)}</span><div><h3>${esc(x.name)}</h3>
    <p class="num">${x.text}${x.from === 'made' ? ', 10 years after your oldest one was made' : ''}</p>${x.when ? `<p class="soft small">${x.when}</p>` : ''}
    ${x.what ? `<details><summary>What it is</summary><p>${x.what}</p>${x.ask ? `<p class="gap">Say to them:</p><p class="say">${x.ask}</p>` : ''}${src}</details>` : ''}
    <div class="links">${little('did', x.group === 'unknown' ? 'I know when it was done' : 'It’s done', `data-key="${esc(x.key)}"`, `${x.name}: it’s done`)}${x.group === 'unknown' ? '' : little('remind', 'Remind me', `data-key="${esc(x.key)}"`, `Remind me: ${x.name}`)}${x.self && !x.own ? '' : little('book', 'Call or text a pro', `data-key="${esc(x.key)}"`, `Call or text a pro: ${x.name}`)}${x.own ? little('dropOwn', 'Remove', `data-id="${esc(x.key)}"`, `Remove ${x.name}`) : x.always ? '' : little('hideJob', 'Not for my home', `data-key="${esc(x.key)}"`, `Not for my home: ${x.name}`)}</div></div></div>`;
}

function dueScreen(h) {
  const all = dueFor(h), more = tasksLeft(h), papers = ending(h), group = g => all.filter(x => x.group === g);
  const paperCard = p => `<div class="card item ${p.group}"><span class="tile">${icon('paper')}</span><div><h3>${esc(p.name)}</h3><p class="num">${p.text}</p><div class="links"><a class="plain small" href="#records">See the paper</a></div></div></div>`;
  const block = (title, tone, cards) => cards.length ? `<section class="tight"><div class="head"><h2>${title}</h2>${chip(tone, cards.length)}</div><div class="grid">${cards.join('')}</div></section>` : '';
  return `<div class="stack"><div class="tight"><h1>What’s due</h1><p class="lead">These are typical times for most homes. The manual for what you own comes first.</p></div>
    ${block('Due now', 'stop', [...group('now').map(dueCard), ...papers.filter(p => p.group === 'now').map(paperCard)])}
    ${block('We don’t know yet', 'soon', group('unknown').map(dueCard))}
    ${block('Later', 'fine', [...group('later').map(dueCard), ...papers.filter(p => p.group === 'later').map(paperCard)])}
    ${more.length ? `<section class="card tight"><h2>More jobs, if you have these</h2><p>Add the ones that fit your home.</p><div class="links">${more.map(([k, t]) => little('showJob', t.name, `data-key="${k}"`, `Add: ${t.name}`)).join('')}</div></section>` : ''}
    <section class="card tight"><h2>Add your own</h2><p>The roof, pest treatment, the garage door. How often depends on your house, so you choose.</p><div><button class="btn2" data-do="addOwn">Add a reminder of my own</button></div></section></div>`;
}

function recordsScreen(h) {
  const recs = sorted(h), spent = recs.reduce((t, r) => t + r.total, 0);
  return `<div class="stack"><div class="head"><h1>Records</h1><div class="row"><button class="btn" data-do="receipt">${icon('camera')}Add a receipt</button><button class="btn2" data-do="manual">Type one in</button></div></div>
    ${recs.length ? `<div class="card stats num"><p><b>${recs.length}</b>${recs.length === 1 ? 'record' : 'records'}</p><p><b>${money(Math.round(spent))}</b>spent on the house</p><p><b>${day(recs.at(-1).date).getFullYear()}</b>first record</p></div>
      <ol class="timeline">${recs.map(r => { const part = h.items.find(i => i.id === r.part); return `<li><span class="tile">${icon(part ? KINDS[part.kind].icon : TASKS[r.items[0]]?.icon || 'repair')}</span><div class="card"><div class="head top"><h3>${esc(work(r))}</h3><b class="num">${r.total ? money(r.total) : 'No cost'}</b></div><p class="soft small num">${esc([nice(r.date), r.pro, part && itemName(part)].filter(Boolean).join(', '))}</p>${r.note ? `<p class="small lines">${esc(r.note)}</p>` : ''}${thumbs(r.photos, work(r), r.files)}${links(r, work(r), { Edit: 'editRecord', Share: 'sendRecord', Remove: 'dropRecord' })}</div></li>`; }).join('')}</ol>`
    : `<div class="card empty">${housePic}<p>No records yet. One old invoice is a good start, even from years ago.</p></div>`}
    <section class="tight"><div class="head"><h2>Papers</h2><button class="btn2" data-do="addPaper">Add a paper</button></div><p class="soft">Warranties, permits, insurance, HOA rules and manuals. Add the day one runs out and it shows up in What’s due.</p>
      ${h.papers.length ? `<div class="grid">${h.papers.map(p => `<div class="card"><h3>${esc(p.name)}</h3>${p.ends ? `<p class="soft small num">${p.ends < today() ? 'Ran out' : 'Runs out'} ${nice(p.ends)}</p>` : ''}${p.note ? `<p class="small lines">${esc(p.note)}</p>` : ''}${thumbs(p.photos, p.name, p.files)}${links(p, p.name, { Edit: 'editPaper', Share: 'sendPaper', Remove: 'dropPaper' })}</div>`).join('')}</div>` : ''}</section>
    <section class="tight"><div class="head"><h2>Damage</h2><button class="btn2" data-do="addDamage">Add damage</button></div><p class="soft">Dated photos of a leak, a storm or a crack, for your insurance or whoever fixes it.</p>
      ${h.damage.length ? `<div class="grid">${[...h.damage].sort((a, b) => b.date.localeCompare(a.date)).map(d => { const name = `Damage, ${nice(d.date)}`; return `<div class="card"><h3 class="num">${nice(d.date)}</h3>${d.note ? `<p class="lines">${esc(d.note)}</p>` : ''}${thumbs(d.photos, name)}${links(d, name, { Edit: 'editDamage', Share: 'sendDamage', Remove: 'dropDamage' })}</div>`; }).join('')}</div>` : ''}</section>
    ${recs.length || h.items.length ? `<section class="card sunny tight">${icon('records')}<h2>Hand over the history</h2><p>Selling, or hiring someone new? Save a clean list of what’s in the house and the work it’s had.</p><fieldset><legend>Include</legend><label class="opt"><input type="checkbox" id="incCost">What I paid</label><label class="opt"><input type="checkbox" id="incSerial">Serial numbers</label></fieldset><div><button class="btn" data-do="pdf">Save as PDF</button></div></section>` : ''}</div>`;
}

// How to reach someone, here and when booking. text: the message to start a text with.
function proCard(p, text = '') {
  const dial = t => t.replace(/[^\d+]/g, ''), tel = dial(p.phone), sms = dial(p.textPhone || p.phone);
  return `<div><h3>${esc(p.name)}</h3>${p.trade === 'other' ? '' : `<p class="soft small">${TRADES[p.trade]}</p>`}</div>${p.note ? `<p class="small lines">${esc(p.note)}</p>` : ''}${p.hours ? `<p class="soft small">Hours: ${esc(p.hours)}</p>` : ''}${p.address ? `<p class="small">${mapLink(`${p.name}, ${p.address}`, esc(p.address), '')}</p>` : ''}
    ${tel || sms || p.site ? `<div class="row">${tel ? `<a class="btn" href="tel:${esc(tel)}">Call</a>` : ''}${sms ? `<a class="btn2" href="sms:${esc(sms)}${text ? `?&body=${encodeURIComponent(text)}` : ''}">Text</a>` : ''}${p.site ? away(p.site, 'Website', 'btn2') : ''}</div>` : ''}`;
}

function prosScreen() {
  const near = k => mapLink({ electric: 'electrician', hvac: 'heating and cooling repair', roof: 'roofer', plumber: 'plumber' }[k], TRADES[k], 'btn2');
  return `<div class="stack"><div class="head"><h1>My pros</h1><button class="btn" data-do="addPro">Add someone</button></div>
    ${state.pros.length ? `<div class="grid">${state.pros.map(p => `<div class="card tight">${proCard(p)}${links(p, p.name, { Edit: 'editPro', Share: 'sendPro', Remove: 'dropPro' })}</div>`).join('')}</div>`
    : `<div class="card empty">${icon('pros')}<p>Save the plumber you liked, so you’re not searching with water on the floor.</p></div>`}
    <section class="tight"><h2>Don’t have one?</h2><p class="soft">These search in your maps app. We don’t earn anything from it.</p><div class="row">${['plumber', 'electric', 'hvac', 'roof'].map(near).join('')}</div></section></div>`;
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
sheet.addEventListener('submit', e => { e.preventDefault(); if (adding && $('#picks')) { toast('Your photos are still being saved. Try again in a moment.'); return; } if (onSubmit?.(new FormData(e.target)) !== false) sheet.close(); });
sheet.addEventListener('close', () => { account.formClosed(); });
const sure = (heading, words, yes, fn) => open(heading, `<p>${words} This can’t be undone.</p>`, yes, fn, 'Keep it');

// The photos on a form. The pictures are saved as they're picked; the form keeps their ids.
// With `pdf`, a PDF is welcome too: its pages become pictures, and the file itself is kept with them.
const PDFS = ',application/pdf,.pdf';
const picker = (label, note = '', pdf = false) => `<div class="tight"><div class="thumbs edit" id="picks"></div><div><input type="file" id="pics" accept="image/*${pdf ? PDFS : ''}" multiple><label for="pics" class="btn2 wide">${icon('camera')}${label}</label></div>${note ? `<p class="soft small">${note}</p>` : ''}</div>`;
let picked = [], pickedFiles = [];
const fileOf = p => pickedFiles.find(f => f.pics.includes(p));
function paintPicks() {
  // A PDF shows as its first page, with its name.
  const shown = picked.filter(p => { const f = fileOf(p); return !f || f.pics.find(x => picked.includes(x)) === p; });
  $('#picks').innerHTML = shown.map((p, i) => { const f = fileOf(p), name = esc(f?.name || `photo ${i + 1}`); return `<div>${picture(p, 'thumb', f?.name || `Photo ${i + 1}`)}${f ? `<span class="small">${name}</span>` : ''}<button type="button" class="x" data-do="unpick" data-id="${esc(p)}" aria-label="Take out ${name}">${icon('x')}</button></div>`; }).join('');
  paintPics($('#picks'));
}
const usePicks = (start, files) => { picked = [...(start || [])]; pickedFiles = [...(files || [])]; paintPicks(); };
const keep = async file => photos.add(await shrink(file, 1600, [0.82, 0.65, 0.45], 550 * 1024));
// A PDF's pages as pictures, and the file itself when it fits.
async function keepPdf(file, room = MOST.pics) {
  const { pictures, cut } = await pagesOf(file), pics = [];
  for (const b of pictures.slice(0, room)) pics.push(await keep(b));
  if (isTooBig(file)) return { pictures, pics, trouble: `That PDF is over 24 MB, so only pictures of ${cut ? 'its first pages' : 'its pages'} were kept.` };
  try { return { pictures, pics, file: { name: fileName(file.name), type: 'application/pdf', parts: await photos.addFile(file, PART), pics } }; } catch { return { pictures, pics, trouble: 'There’s no room here for the PDF itself, so only pictures of its pages were kept.' }; }
}
const pdfTrouble = e => e?.name === 'PasswordException' ? 'That PDF is locked with a password. Save a copy without one, or add photos of the pages.' : 'That PDF couldn’t be opened. Try saving it again, or add photos of the pages.';
let adding = 0; // files still being saved: the form waits for them
async function addPics(files) {
  const mine = opened;
  adding++;
  try { await addEach(files, mine); } finally { adding--; }
}
async function addEach(files, mine) {
  for (const f of files) {
    if (picked.length >= MOST.pics) { toast(`That’s the most one can hold, ${MOST.pics}.`); break; }
    if (isPdf(f)) {
      try {
        const got = await keepPdf(f, MOST.pics - picked.length);
        if (mine !== opened || !$('#picks')) return;
        picked.push(...got.pics); if (got.file) pickedFiles.push(got.file);
        paintPicks(); if (got.trouble) toast(got.trouble);
      } catch (e) { toast(pdfTrouble(e)); }
      continue;
    }
    try { const p = await keep(f); if (mine !== opened || !$('#picks')) return; picked.push(p); paintPicks(); } catch { toast('That picture couldn’t be opened. Try a JPEG or a screenshot of it.'); }
  }
}
const withPics = x => { if (picked.length) x.photos = [...picked]; else delete x.photos; if (pickedFiles.length) x.files = [...pickedFiles]; else delete x.files; return x; };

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
    <div class="links">${little('editItem', 'Edit', `data-id="${esc(i.id)}"`)}${little('sendItem', 'Share', `data-id="${esc(i.id)}"`)}${little('dropItem', 'Remove', `data-id="${esc(i.id)}"`)}</div>`, 'Add work on it', () => { setTimeout(() => recordForm({ part: i.id }), 0); }, 'Close');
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

function receiptPick(note = '') {
  open('Add a receipt', `${note ? `<p class="bad" role="alert">${note}</p>` : ''}<p>Take a photo of an invoice or receipt, or choose a PDF. The app reads what it can, and you check it before it saves.</p>
    <div><input type="file" id="scan" accept="image/*${PDFS}"><label for="scan" class="btn wide">${icon('camera')}Take a photo, or choose a file</label></div>
    <p class="soft small">It goes to our computer to be read, then it’s deleted there. Any location saved in it is removed first.</p>
    <button type="button" class="btn2 wide" data-do="manual">No receipt, I’ll type it in</button>`, '', () => false);
}

async function onScan(file) {
  open('Reading it…', '<p role="status">This takes a few seconds, or up to a minute when our computer is busy.</p>', '', () => false);
  const mine = opened;
  let pics = [], files = [], f = null, note = '', lost = '';
  try {
    let blobs;
    if (isPdf(file)) { const got = await keepPdf(file); blobs = got.pictures; pics = got.pics; files = got.file ? [got.file] : []; lost = got.trouble || ''; }
    else { blobs = [await shrink(file)]; pics.push(await keep(blobs[0])); }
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
  recordForm({ pro: f?.shop, date: f ? (f.date <= today() ? f.date : '') || '' : undefined, total: f?.total, other: f?.other, photos: pics, files, phone: f?.phone }, null, note || `Here is what the app read. Is it right? Check what was done most of all, and anything handwritten.${blanks.length ? ` It couldn’t find the ${list(blanks)}.` : ''}`);
  if (lost) toast(lost);
}

function recordForm(f = {}, r = null, note = '') {
  const h = home(), now = today(), from = r || f, jobs = tasksFor(h).filter(([k]) => !['test', 'co', 'filter'].includes(k));
  for (const k of from.items || []) if (!jobs.some(([j]) => j === k)) jobs.push([k, TASKS[k]]); // never drop what a record already says
  open(r ? 'Edit the record' : 'Add a record', `${note ? `<p>${note}</p>` : ''}
    ${field('What was done?', 'other', from.other, 'maxlength="120" placeholder="Fixed the leak under the sink"')}
    <fieldset><legend>Was it any of these?</legend>${jobs.map(([k, t]) => `<label class="opt"><input type="checkbox" name="items" value="${k}" ${from.items?.includes(k) ? 'checked' : ''}>${t.name}</label>`).join('')}<p class="bad" id="need" role="alert"></p></fieldset>
    ${h.items.length ? select('What was it on?', 'part', { '': 'The house in general', ...Object.fromEntries(h.items.map(i => [i.id, itemName(i)])) }, from.part || '') : ''}
    <div class="two">${field('Date', 'date', from.date ?? now, `type="date" required max="${now}"`)}${field('Total ($)', 'total', from.total ? Number(from.total).toFixed(2) : '', 'type="number" inputmode="decimal" min="0" max="9999999" step="0.01"')}</div>
    ${field('Who did it?', 'pro', from.pro, 'maxlength="60" list="proNames" placeholder="Or: done myself"')}<datalist id="proNames">${state.pros.map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>
    ${area('Notes', 'note', from.note)}${picker('Add photos or a PDF', '', true)}`, 'Save record', fd => {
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
  usePicks(from.photos, from.files);
}

/* ---------- Papers, pros, shutoffs, reminders ---------- */

function paperForm(p = null) {
  open(p ? 'Edit the paper' : 'Add a paper', `${field('What is it?', 'name', p?.name, 'required maxlength="60" placeholder="Roof warranty"')}${field('The day it runs out, if it does', 'ends', p?.ends, 'type="date"')}${area('Notes', 'note', p?.note)}${picker('Add photos of its pages, or a PDF', 'A PDF is kept as it is, so you can save or send the real one later.', true)}`, 'Save', fd => {
    const next = withPics({ id: p?.id || id(), name: fd.get('name').trim(), ...(fd.get('ends') && { ends: fd.get('ends') }), ...(fd.get('note').trim() && { note: fd.get('note').trim() }) });
    const all = home().papers, at = all.findIndex(x => x.id === next.id);
    if (at >= 0) all[at] = next; else all.push(next);
    commit('Saved.');
  });
  usePicks(p?.photos, p?.files);
}

// p: the one to edit, or null. then: what to do once it's saved, such as going back to booking.
function proForm(from = {}, p = null, note = '', then = null) {
  open(p ? `Edit ${p.name}` : 'Save someone', `${note ? `<p>${note}</p>` : ''}
    <div class="row">${canPick ? '<button type="button" class="btn2" data-do="pickContact">From my contacts</button>' : '<input type="file" id="cardFile" accept=".vcf,text/vcard,text/x-vcard"><label for="cardFile" class="btn2">From a contact file</label>'}<button type="button" class="btn2" data-do="pastePlace">Paste from maps</button></div>
    <label class="f" id="pasteBox" hidden>Paste their details here<textarea name="place" rows="3" maxlength="5000" autocapitalize="none" autocomplete="off"></textarea></label><div id="proNote" role="status"></div>
    ${!canPick && onApple ? '<p class="soft small">To make a contact file: in Contacts, open the person, tap Share Contact, then Save to Files.</p>' : ''}
    ${field('Name', 'name', from.name, 'required maxlength="60" autocomplete="off"')}${select('<span>What they do <span class="soft thin">(optional)</span></span>', 'trade', { other: 'Not listed, or not sure', ...Object.fromEntries(Object.entries(TRADES).filter(([k]) => k !== 'other')) }, from.trade || 'other')}
    <div class="two">${field('Phone', 'phone', from.phone, 'type="tel" maxlength="24" autocomplete="off"')}${field('Different number for texts', 'textPhone', from.textPhone, 'type="tel" maxlength="24" autocomplete="off"')}</div>
    ${field('Website or booking page', 'site', from.site, 'maxlength="200" inputmode="url" autocapitalize="none" autocomplete="off"')}
    <div class="two">${field('Hours', 'hours', from.hours, 'maxlength="60" autocomplete="off" placeholder="Mon to Fri, 8 to 5"')}${field('Address', 'address', from.address, 'maxlength="120" autocomplete="off"')}</div>
    ${area('Notes, only for you', 'note', from.note)}<p class="bad" id="proErr" role="alert"></p>`, 'Save', fd => {
    const say = m => { $('#proErr').textContent = m; return false; }, got = k => fd.get(k).trim();
    const odd = t => { const n = t.replace(/\D/g, '').length; return t && (n < 10 || n > 15); };
    if (odd(got('phone')) || odd(got('textPhone'))) return say(`Check the ${odd(got('phone')) ? 'phone number' : 'number for texts'}. Include the area code.`);
    let site = got('site');
    if (site) { try { const u = new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`); if (!u.hostname.includes('.')) throw new Error('not a site'); site = u.href; } catch { return say('That website should look like example.com.'); } }
    const next = { id: p?.id || id(), name: got('name'), trade: fd.get('trade'), phone: got('phone'), site, ...Object.fromEntries(['textPhone', 'hours', 'address', 'note'].filter(got).map(k => [k, got(k)])) };
    const at = state.pros.findIndex(x => x.id === next.id);
    if (at >= 0) state.pros[at] = next; else state.pros.push(next);
    commit('Saved.');
    if (then) { then(); return false; }
  }, p || !note || then ? 'Cancel' : 'No thanks');
  sheet.querySelector('form').elements.place.addEventListener('input', e => { if (e.target.value.trim()) fillPlace(e.target.value); });
}

// The phone's own contact list, in Chrome and other Android browsers. The page only gets the one that's picked.
const canPick = 'contacts' in navigator && 'ContactsManager' in window;
const PRO_FIELDS = { name: 'name', phone: 'phone number', address: 'address', site: 'website', hours: 'hours' };

// Puts what was found into the open form and says what's there. Nothing is saved until they tap Save.
function fillPro(found) {
  const el = sheet.querySelector('form').elements, mine = x => x.value.trim() !== '' && x.value !== x.dataset.filled;
  // A different business than the last one filled in: its details shouldn't mix with the old one's.
  if (found.name && el.name.dataset.filled && found.name !== el.name.dataset.filled) for (const k of Object.keys(PRO_FIELDS)) if (!mine(el[k])) el[k].value = '';
  $('#proErr').textContent = '';
  return Object.keys(PRO_FIELDS).filter(k => {
    if (!found[k] || (k === 'name' && mine(el.name))) return false; // keep a name they typed
    el[k].value = el[k].dataset.filled = found[k];
    return true;
  });
}
function showContact(c) {
  const put = fillPro({ ...c, phone: c.phones[0] });
  $('#proNote').innerHTML = `<p>${put.length ? `${filled(put)} ` : ''}${c.phones.length ? 'Check it before you save.' : 'That contact has no phone number.'}</p>${c.phones.length > 1 ? `<p class="small">This contact has more than one number. Use a different one:</p><div class="links">${c.phones.map(t => little('usePhone', esc(t), `data-tel="${esc(t)}"`)).join('')}</div>` : ''}`;
}
async function onCard(file) {
  const form = sheet.querySelector('form'), c = file.size < 5e6 ? readCard(await file.text().catch(() => '')) : null;
  if (!form.isConnected) return;
  if (c) showContact(c); else $('#proNote').innerHTML = '<p>That isn’t a contact file. It should end in .vcf.</p>';
}
const filled = got => `Filled in the ${list(got.map(k => PRO_FIELDS[k]))}.`;
function fillPlace(text) {
  const got = fillPro(readPlace(text)), el = sheet.querySelector('form').elements;
  $('#proNote').innerHTML = got.length ? `<p>${filled(got)} ${el.phone.value || el.site.value ? 'Check it before you save.' : 'Copy the phone number too, then paste again.'}</p>`
    : '<p>No contact details in that. In your maps app, copy the phone number, address or website, then paste it here.</p>';
  return got.length > 0;
}

// What to say about a job, and who to say it to. The ones who do that kind of work come first.
function askFor(x) {
  const i = home().items.find(y => x.for?.includes(y.kind)), what = i && [i.brand, i.model].filter(Boolean).join(' ');
  return `Hi, I need some work done at my house. ${x.ask || `The job: ${x.name.toLowerCase()}.`}${what ? ` It’s a ${what}${i.year ? ` from ${i.year}` : ''}.` : ''} When could you come?`;
}
function bookSheet(key) {
  const x = dueFor(home()).find(d => d.key === key), text = askFor(x), fits = p => x.trade && p.trade === x.trade;
  const first = state.pros.filter(fits), rest = state.pros.filter(p => !fits(p)), cards = ps => `<ul class="list">${ps.map(p => `<li class="tight">${proCard(p, text)}</li>`).join('')}</ul>`;
  open(x.name, `<div class="tight"><h3>What to say</h3><p class="say">${esc(text)}</p><p class="soft small">“Text” starts a message with these words. You send it.</p></div>
    ${first.length ? cards(first) : x.trade ? `<p>You haven’t saved anyone for ${TRADES[x.trade].toLowerCase()} yet.</p>` : ''}
    ${rest.length ? x.trade ? `<details><summary>Everyone else you’ve saved</summary>${cards(rest)}</details>` : cards(rest) : ''}
    <div class="links">${little('addProFor', 'Save someone new', `data-key="${esc(key)}"`)}</div>`, '', () => false, 'Close');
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
  open('A reminder of your own', `${field('What is it?', 'name', '', 'required maxlength="60" list="ownNames" autocomplete="off" placeholder="Service the garage door"')}<datalist id="ownNames">${OWN.map(o => `<option value="${o}">`).join('')}</datalist>${select('How often?', 'months', EVERY, 12)}${field('Last done, if you know', 'last', '', `type="date" max="${today()}"`)}`, 'Save', fd => {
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
  else { const next = { id: id(), nick, ...(built && { built }), items: [], records: [], papers: [], own: [], notes: [], damage: [], done: {}, off: {} }; state.homes.push(next); state.current = next.id; }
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

function setJob(key, how, words) { const h = home(); h.show = { ...h.show, [key]: how }; commit(words); }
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

/* ---------- Notes and damage ---------- */

const put = (key, next) => { const all = home()[key], at = all.findIndex(x => x.id === next.id); if (at >= 0) all[at] = next; else all.push(next); };
function noteForm(n = null) {
  open(n ? 'Edit the note' : 'Add a note', `<label class="f">Your note<textarea name="text" rows="6" required maxlength="${MOST.note}">${esc(n?.text || '')}</textarea></label>`, 'Save', fd => {
    const text = fd.get('text').trim();
    if (!text) return false;
    put('notes', { id: n?.id || id(), on: n?.on || today(), text });
    commit('Saved.');
  });
}
function damageForm(d = null) {
  open(d ? 'Edit damage' : 'Add damage', `${picker('Add photos')}${area('What happened?', 'note', d?.note)}${field('Date', 'date', d?.date || today(), `type="date" required max="${today()}"`)}<p class="bad" id="harmErr" role="alert"></p>
    <p class="soft small">Any location saved in a photo is removed. Keep the originals on your phone if you’re making an insurance claim.</p>`, 'Save', fd => {
    const next = withPics({ id: d?.id || id(), date: fd.get('date'), note: fd.get('note').trim() });
    if (!next.note && !next.photos) { $('#harmErr').textContent = 'Add a photo, or say what happened.'; return false; }
    put('damage', next);
    commit('Saved.');
  });
  usePicks(d?.photos);
}

/* ---------- Sharing one thing ---------- */

const canSend = files => { try { return Boolean(navigator.share) && (!files?.length || navigator.canShare({ files })); } catch { return false; } };
const allFiles = () => state.homes.flatMap(h => [...h.records, ...h.papers]).flatMap(x => x.files || []);
// A PDF goes as it is, in place of the pictures made from it.
const sendable = x => { const docs = x.files || [], inDocs = docs.flatMap(f => f.pics); return { ids: (x.photos || []).filter(p => !inDocs.includes(p)), docs }; };
const noteExtra = note => note ? [['note', 'My note', `Note: ${note}`, false]] : [];
const proWords = p => [p.name, p.phone && `Phone: ${p.phone}`, p.textPhone && `Texts: ${p.textPhone}`, p.address, p.site, p.hours && `Hours: ${p.hours}`].filter(Boolean);

// extras: [name, label, words, ticked], what the owner may add. Costs, serial numbers and private notes start unticked.
async function shareSheet(heading, text, { extras = [], ids = [], docs = [], more = '' } = {}) {
  const count = ids.length + docs.length, word = docs.length ? 'file' : 'photo';
  open(heading, `<p class="say lines" id="sendText"></p>
    ${extras.length || count ? `<fieldset><legend>Include</legend>${extras.map(([k, label, , on]) => `<label class="opt"><input type="checkbox" name="${k}" ${on ? 'checked' : ''}>${label}</label>`).join('')}${count ? `<label class="opt"><input type="checkbox" name="photos" checked>${plural(count, word)}</label>` : ''}</fieldset>` : ''}
    <button type="button" class="btn wide" id="sendGo">Send it</button><div class="row"><a class="btn2" id="sendSms">Text</a><a class="btn2" id="sendMail">Email</a><button type="button" class="btn2" id="sendCopy">Copy</button></div>${more}
    <p class="soft small" id="sendNote" role="status"></p>`, '', () => false, 'Close');
  const form = sheet.querySelector('form'), go = $('#sendGo');
  let files = [], words = text;
  const draw = () => {
    const fd = new FormData(form), along = fd.get('photos') && files.length;
    words = [text, ...extras.filter(([k]) => fd.get(k)).map(x => x[2])].join('\n');
    $('#sendText').textContent = words;
    $('#sendSms').href = `sms:?&body=${encodeURIComponent(words)}`;
    $('#sendMail').href = `mailto:?subject=${encodeURIComponent(`${home().nick}: ${text.split('\n')[0]}`.slice(0, 100))}&body=${encodeURIComponent(words)}`;
    go.hidden = !canSend(along ? files : []);
    $('#sendNote').textContent = count && fd.get('photos') ? go.hidden ? `This browser can’t send ${word}s along. Open them and save them first, then attach them.` : `The ${plural(count, word).replace(/^\d+ /, '')} ${count === 1 ? 'goes' : 'go'} along with “Send it”. The other buttons send only the words.` : '';
  };
  form.addEventListener('change', draw);
  go.addEventListener('click', () => navigator.share({ title: heading, text: words, ...(new FormData(form).get('photos') && files.length && { files }) }).catch(e => { if (e.name !== 'AbortError') toast('Sharing didn’t work. Try copying it instead.'); }));
  $('#sendCopy').addEventListener('click', () => navigator.clipboard.writeText(words).then(() => toast('Copied.'), () => toast('Copying didn’t work. Press and hold the words to copy them.')));
  draw();
  if (!count) return;
  // Phones only open their share menu right after a tap, so the files are made ready before it.
  go.disabled = true;
  const got = await Promise.all([...docs.map(f => photos.file(f).catch(() => null)), ...ids.map(async (x, i) => { try { const u = await photos.url(x); return u && new File([await (await fetch(u)).blob()], `photo-${i + 1}.jpg`, { type: 'image/jpeg' }); } catch { return null; } })]);
  files = got.filter(Boolean);
  if (!form.isConnected) return;
  go.disabled = false; draw();
  if (files.length < count) $('#sendNote').textContent = `${plural(count - files.length, word)} couldn’t be opened, so ${count - files.length === 1 ? 'it isn’t' : 'they aren’t'} included.`;
}
const send = {
  record(r) {
    const pro = state.pros.find(p => p.name.toLowerCase() === r.pro.toLowerCase()), part = home().items.find(i => i.id === r.part);
    shareSheet('Share this record', [work(r), part && itemName(part), nice(r.date), r.pro].filter(Boolean).join('\n'), { ...sendable(r), extras: [...(r.total ? [['cost', 'What I paid', `Cost: ${money(r.total)}`, false]] : []), ...(pro ? [['pro', `How to reach ${esc(pro.name)}`, proWords(pro).slice(1).join('\n'), true]] : []), ...noteExtra(r.note)] });
  },
  paper(p) { shareSheet('Share this paper', [p.name, p.ends && `${p.ends < today() ? 'Ran out' : 'Runs out'} ${nice(p.ends)}`].filter(Boolean).join('\n'), { ...sendable(p), extras: noteExtra(p.note) }); },
  damage(d) { shareSheet('Share this damage', [`Damage on ${nice(d.date)}`, d.note].filter(Boolean).join('\n'), sendable(d)); },
  note(n) { shareSheet('Share this note', n.text); },
  pro(p) { shareSheet(`Share ${p.name}`, [...proWords(p).slice(0, 1), ...(p.trade === 'other' ? [] : [TRADES[p.trade]]), ...proWords(p).slice(1)].join('\n'), { extras: noteExtra(p.note), more: `<button type="button" class="btn2 wide" data-do="proCard" data-id="${esc(p.id)}">Send as a contact</button>` }); },
  item(i) { shareSheet(`Share the ${KINDS[i.kind].one}`, [itemName(i), i.brand && `Brand: ${i.brand}`, i.model && `Model: ${i.model}`, i.year && `Made in ${i.year}`, i.place && `Where: ${i.place}`].filter(Boolean).join('\n'), { ...sendable(i), extras: [...(i.serial ? [['serial', 'Serial number', `Serial number: ${i.serial}`, false]] : []), ...noteExtra(i.note)] }); },
};

/* ---------- A saved copy ---------- */

let copied = {}; // the photos that go in the copy, made ready when its sheet opens
const copyFile = type => new File([JSON.stringify({ app: 'home-care', saved: today(), data: clean(state), ...(Object.keys(copied).length && { photos: copied }) }, null, 1)], `my-home-${today()}.${type === 'text/plain' ? 'txt' : 'json'}`, { type });
async function backupSheet() {
  const ids = photoIds(state);
  let missed = 0, over = 0;
  copied = {};
  if (ids.length) {
    open('Save a copy', '<p role="status">Getting your photos ready…</p>', '', () => false, 'Cancel');
    const mine = opened, got = await photos.pack(ids);
    if (mine !== opened || !sheet.open) return;
    copied = got.out; missed = got.missed; over = got.over;
  }
  const shares = canSend([copyFile('text/plain')]);
  open('Save a copy', `<p>You don’t need this day to day. Everything is already saved ${account.signedIn ? 'in your account' : 'on this device'}.</p><p>A copy is one file with your ${state.homes.length === 1 ? 'home' : 'homes'}, records${ids.length ? ', photos' : ''} and pros. It helps if you get a new phone or clear your browser. Anyone you give it to can read all of it.</p>
    ${missed ? `<p class="bad">${plural(missed, 'photo')} couldn’t be included. Get online and open this again to try once more.</p>` : ''}${over ? '<p class="bad">Your photos and PDFs didn’t all fit in one copy. Save the ones that matter most on their own too.</p>' : ''}
    ${shares ? '<button type="button" class="btn wide" data-do="shareBackup">Send it to myself</button><button type="button" class="btn2 wide" data-do="saveBackup">Save it on this device</button>' : '<button type="button" class="btn wide" data-do="saveBackup">Save the file</button>'}
    <h3>To use it later</h3><ol class="steps"><li>Open this page on the other phone or computer.</li><li>Tap “Open a saved copy”, then choose the file.</li></ol>`, '', () => false, 'Done');
}
function backupPick() {
  open('Open a saved copy', '<p>Choose the file you saved. Its name starts with “my-home”, and it’s usually in Downloads or Files. If you sent it to yourself, save it from the message first.</p><p>What’s in it is added to what’s here. Nothing here is removed.</p><div><input type="file" id="backup" accept=".json,.txt,application/json,text/plain"><label for="backup" class="btn wide">Choose the file</label></div><p class="bad" id="backupErr" role="alert"></p>', '', () => false);
}
const count = g => g.homes.length + g.pros.length + g.homes.reduce((n, h) => n + ['items', 'records', 'papers', 'own', 'notes', 'damage'].reduce((m, k) => m + h[k].length, 0), 0);
async function onBackup(file) {
  let raw = null;
  try { raw = file.size < 250e6 ? JSON.parse(await file.text()) : null; } catch { /* not a copy */ }
  const theirs = raw?.app === 'home-care' ? clean(raw.data) : blank();
  if (!theirs.homes.length && !theirs.pros.length) { if ($('#backupErr')) $('#backupErr').textContent = 'That file isn’t a copy from this app.'; return; }
  // Where both have the same thing and it differs, this device's stays.
  const all = merge(blank(), clean(state), theirs), next = clean(all);
  if (count(next) < count(all)) { $('#backupErr').textContent = 'There isn’t room for everything in that copy, so nothing was added.'; return; }
  let whole = true;
  try { await photos.unpack(raw.photos, photoIds(next), partIds(next)); } catch { whole = false; }
  state = next; sheet.close(); commit(whole ? 'Your saved copy is open.' : 'Your saved copy is open, but this device has no room for all its photos.');
}

/* ---------- Account ---------- */

function startSignIn() { account.signIn().catch(() => toast('Sign-in didn’t start. Please try again.')); }
function feedbackSheet() { sendFeedback({ open, sheet, field, toast, me: account.me, google: GOOGLE }); }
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
  signIn: startSignIn,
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
  sendRecord(el) { send.record(byId(home().records, el)); }, sendPaper(el) { send.paper(byId(home().papers, el)); }, sendDamage(el) { send.damage(byId(home().damage, el)); }, sendNote(el) { send.note(byId(home().notes, el)); }, sendPro(el) { send.pro(byId(state.pros, el)); }, sendItem(el) { send.item(byId(home().items, el)); },
  addNote() { if (home().notes.length < MOST.notes) noteForm(); else toast(`That’s the most one home can hold, ${MOST.notes}.`); }, editNote(el) { noteForm(byId(home().notes, el)); }, dropNote: drop('notes', () => 'this note'),
  addDamage() { if (home().damage.length < MOST.damage) damageForm(); else toast(`That’s the most one home can hold, ${MOST.damage}.`); }, editDamage(el) { damageForm(byId(home().damage, el)); }, dropDamage: drop('damage', () => 'this damage'),
  backup() { backupSheet(); }, loadBackup() { backupPick(); }, saveBackup() { const f = copyFile('application/json'); download(f, f.name, 'Saved. Look in Downloads or Files.'); },
  shareBackup() { navigator.share({ files: [copyFile('text/plain')], title: 'My home' }).catch(e => { if (e.name !== 'AbortError') toast('Sharing didn’t work. Save it on this device instead.'); }); },
  feedback: feedbackSheet, feedbackSignIn() { comeBack(); startSignIn(); },
  editRecord(el) { recordForm({}, byId(home().records, el)); }, dropRecord: drop('records', work),
  addPaper() { if (home().papers.length < MOST.papers) paperForm(); else toast(`That’s the most one home can hold, ${MOST.papers}.`); }, editPaper(el) { paperForm(byId(home().papers, el)); }, dropPaper: drop('papers', p => p.name),
  addPro() { if (state.pros.length < MOST.pros) proForm(); else toast(`That’s the most you can save, ${MOST.pros}.`); }, editPro(el) { const p = byId(state.pros, el); proForm(p, p); },
  addProFor(el) { const { key } = el.dataset; proForm({ trade: dueFor(home()).find(d => d.key === key).trade || 'other' }, null, '', () => bookSheet(key)); },
  book(el) { bookSheet(el.dataset.key); },
  async pickContact() {
    const form = sheet.querySelector('form');
    let got;
    try {
      const has = await navigator.contacts.getProperties();
      [got] = await navigator.contacts.select(['name', 'tel', 'address'].filter(k => has.includes(k)));
    } catch { if (form.isConnected) $('#proNote').innerHTML = '<p>Your contacts didn’t open. You can type the details instead.</p>'; return; }
    if (!got || !form.isConnected) return; // closed without choosing
    showContact(readContact(got));
  },
  proCard(el) {
    const p = byId(state.pros, el), file = new File([writeCard(p, p.trade === 'other' ? '' : TRADES[p.trade])], `${p.name.replace(/[^\p{L}\p{N}]+/gu, ' ').trim() || 'contact'}.vcf`, { type: 'text/vcard' });
    if (canSend([file])) navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') download(file, file.name, 'Saved. Look in Downloads or Files.'); });
    else download(file, file.name, 'Saved. Look in Downloads or Files, then attach it to your message.');
  },
  usePhone(el) { const p = sheet.querySelector('form').elements.phone; p.value = p.dataset.filled = el.dataset.tel; toast('Number changed.'); },
  async pastePlace() {
    const form = sheet.querySelector('form');
    let text = '';
    try { text = await navigator.clipboard.readText(); } catch { /* not allowed: they paste it themselves */ }
    if (!form.isConnected || (text.trim() && fillPlace(text))) return;
    $('#pasteBox').hidden = false;
    if (!text.trim()) $('#proNote').innerHTML = '<p>In your maps app, copy their phone number, address or website. Then paste it in the box.</p>';
    form.elements.place.focus();
  },
  dropPro(el) { const p = byId(state.pros, el); sure(`Remove ${p.name}?`, 'Records that name them stay.', 'Remove them', () => { state.pros = state.pros.filter(x => x.id !== p.id); commit('Removed.'); }); },
  addOwn() { if (home().own.length < MOST.own) ownForm(); else toast(`That’s the most one home can hold, ${MOST.own}.`); }, dropOwn: drop('own', o => o.name),
  hideJob(el) { const { key } = el.dataset; setJob(key, 'no', 'Taken off your list. It’s under “More jobs” if you want it back.'); }, showJob(el) { setJob(el.dataset.key, 'yes', 'Added to your list.'); },
  did(el) { didSheet(el.dataset.key); }, remind(el) { remindSheet(el.dataset.key); },
  unpick(el) { const gone = fileOf(el.dataset.id)?.pics || [el.dataset.id]; picked = picked.filter(p => !gone.includes(p)); pickedFiles = pickedFiles.filter(f => !f.pics.some(p => gone.includes(p))); paintPicks(); },
  see(el) { const files = allFiles().filter(f => el.dataset.parts.split(' ').includes(f.parts[0])); open(el.dataset.name, files.map(f => `<button type="button" class="btn2 wide" data-do="original" data-part="${esc(f.parts[0])}">Save ${esc(f.name)}</button>`).join('') + el.dataset.pics.split(' ').map((p, i) => picture(p, 'full', `Photo ${i + 1}`)).join(''), '', () => false, 'Close'); },
  async original(el) {
    const f = allFiles().find(x => x.parts[0] === el.dataset.part);
    el.disabled = true;
    const file = f && await photos.file(f).catch(() => null);
    el.disabled = false;
    if (file) download(file, file.name, 'Saved. Look in Downloads or Files.'); else toast('That PDF isn’t here yet. It may still be on its way from your other device.');
  },
  pdf() { download(historyPdf(), `${home().nick} history`.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.pdf', 'PDF saved.'); },
};
document.addEventListener('click', e => { const el = e.target.closest('[data-do]'); if (el) actions[el.dataset.do](el); });
document.addEventListener('submit', e => { if (e.target.id === 'startForm') { e.preventDefault(); saveHome(new FormData(e.target)); scrollTo(0, 0); } });
document.addEventListener('change', e => {
  const files = [...(e.target.files || [])];
  if (!files.length) return;
  e.target.value = '';
  if (e.target.id === 'scan') onScan(files[0]); else if (e.target.id === 'pics') addPics(files); else if (e.target.id === 'cardFile') onCard(files[0]); else if (e.target.id === 'backup') onBackup(files[0]);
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
account.start().catch(() => { /* the app works on this device without it */ })
  .then(() => { if (cameBack() && FEEDBACK && !sheet.open) feedbackSheet(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { /* the app works without it */ });
