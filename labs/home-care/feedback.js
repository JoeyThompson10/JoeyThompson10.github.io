/* The feedback form, from Car care. What's typed stays on this device until it has been sent, so nothing is lost. */
import { API } from './config.js';
import { ASKS, BACK, FEEDBACK_MOST, KINDS, MATTERS, OFTEN, PARTS, answersFor } from './questions.js';
import { $, esc } from './util.js';

const DRAFT = 'home-care-feedback', BACK_TO_IT = 'home-care-feedback-open', MAIL = 'joey@thompsonswe.com';
const readDraft = () => { try { return JSON.parse(localStorage.getItem(DRAFT)) || {}; } catch { return {}; } };
const keepDraft = d => { try { if (d) localStorage.setItem(DRAFT, JSON.stringify(d)); else localStorage.removeItem(DRAFT); } catch { /* no room: the form still works */ } };

// "iPhone, Safari": enough to find a problem that only happens there.
function deviceName() {
  const ua = navigator.userAgent, has = r => r.test(ua), pad = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const what = has(/iPhone/) ? 'iPhone' : has(/iPad/) || pad ? 'iPad' : has(/Android/) ? (has(/Mobile/) ? 'Android phone' : 'Android tablet') : has(/Windows/) ? 'Windows computer' : has(/Mac OS/) ? 'Mac' : has(/CrOS/) ? 'Chromebook' : 'Computer';
  const browser = has(/Edg/) ? 'Edge' : has(/SamsungBrowser/) ? 'Samsung Internet' : has(/Firefox|FxiOS/) ? 'Firefox' : has(/Chrome|CriOS/) ? 'Chrome' : has(/Safari/) ? 'Safari' : '';
  return `${what}${browser && `, ${browser}`}${matchMedia('(display-mode: standalone)').matches ? ', from the home screen' : ''}`;
}

// What was typed, for whoever is signed in now. Blanks left before signing in don't hide their name and email, and one person's
// name never shows up in another's form.
function draftFor(who) {
  const d = readDraft(), by = d.by || '';
  if (by !== who) for (const k of ['name', 'reply', 'wantsReply']) if (by || !d[k]) delete d[k];
  return { ...d, by: who };
}

// Signing in leaves the page. The form opens again afterwards, with what was typed.
export const comeBack = () => { try { sessionStorage.setItem(BACK_TO_IT, '1'); } catch { /* the draft is still kept */ } };
export function cameBack() {
  try { const was = sessionStorage.getItem(BACK_TO_IT); sessionStorage.removeItem(BACK_TO_IT); return Boolean(was); } catch { return false; }
}

/* app: { open, sheet, field, toast, me, google }. me: { name, email } of someone signed in, or null. google: the button's picture. */
export function sendFeedback({ open, sheet, field, toast, me, google }) {
  let d = draftFor(me?.email || '');
  const curly = t => esc(t.replace("'", '’')), optional = ' <span class="soft thin">(optional)</span>';
  const pills = (name, all, attrs = '') => `<div class="pills">${all.map(v => `<label><input type="radio" name="${name}" value="${esc(v)}" ${d[name] === v ? 'checked' : ''} ${attrs}><span>${curly(v)}</span></label>`).join('')}</div>`;
  const area = (label, name, eg = '') => `<label class="f"><span>${label}</span><textarea name="${name}" maxlength="${FEEDBACK_MOST}" ${eg ? `placeholder="${esc(eg)}"` : ''}>${esc(d[name] || '')}</textarea></label>`;
  const rest = kind => {
    const a = ASKS[kind];
    if (!a) return '<p class="soft">Pick one, and we’ll ask the right questions.</p>';
    const reply = d.wantsReply ?? Boolean(a.reply && me?.email);
    return `${area(a.text, 'text', a.eg)}${a.more ? area(a.more + optional, 'more') : ''}
      ${a.often ? `<fieldset><legend>How often does it happen?${optional}</legend>${pills('often', OFTEN)}</fieldset>` : ''}
      ${a.matters ? `<fieldset><legend>How much does it matter to you?${optional}</legend>${pills('matters', MATTERS)}</fieldset>` : ''}
      <label class="f">Which part of the app?<select name="part"><option value="">Not sure</option>${PARTS.map(v => `<option value="${esc(v)}" ${d.part === v ? 'selected' : ''}>${curly(v)}</option>`).join('')}</select></label>
      ${a.back ? area(BACK + optional, 'back') : ''}
      ${me ? '' : `<div class="tight"><p class="soft">Sign in and we’ll fill in your name and email. What you’ve typed stays here.</p><button type="button" class="google" data-do="feedbackSignIn">${google}Continue with Google</button></div>`}
      ${field(`<span>Your name${optional}</span>`, 'name', d.name ?? me?.name ?? '', 'maxlength="60" autocomplete="name"')}
      <div class="tight"><label class="opt"><input type="checkbox" name="wantsReply" ${reply ? 'checked' : ''}><span>${a.reply || 'It’s OK to email me about this'}</span></label>
        <div id="fbReply" ${reply ? '' : 'hidden'}>${field('Your email', 'reply', d.reply ?? me?.email ?? '', `type="email" maxlength="120" autocomplete="email" ${reply ? '' : 'disabled'}`)}</div></div>
      <p class="small">People who help with the app can read this, so leave out things like your address, alarm codes or phone number. We also get the kind of phone or computer you’re using (${esc(deviceName())}).</p><p class="bad" id="fbErr" role="alert"></p>`;
  };
  open('Tell us what you think', `<fieldset><legend>What is it?</legend>${pills('kind', KINDS, 'required')}</fieldset><div class="fbrest" id="fbRest">${rest(d.kind)}</div>`, 'Send', fd => {
    const kind = fd.get('kind'), wants = fd.has('wantsReply'), ask = ASKS[kind], err = $('#fbErr'), go = sheet.querySelector('.sheetfoot .btn');
    const said = answersFor(kind, { ...Object.fromEntries([...fd].map(([k, v]) => [k, String(v).trim()])), reply: wants ? (fd.get('reply') || '').trim() : '', device: deviceName() });
    const show = () => err.scrollIntoView({ block: 'center' });
    const stop = (msg, name) => { err.textContent = msg; sheet.querySelector(`[name=${name}]`).focus({ preventScroll: true }); show(); return false; };
    if (!said.text) return stop(`Write something under “${ask.text}” first.`, 'text');
    if (wants && !said.reply) return stop('Add your email, or untick the box above it.', 'reply');
    go.disabled = true; go.textContent = 'Sending…'; err.textContent = '';
    post(said).then(() => {
      keepDraft(null);
      if (!go.isConnected) { toast('Thank you! We got it.'); return; }
      open('Thank you!', `<p>We got it. ${ask.thanks}${said.reply ? ` If we have something to tell you, we’ll write to ${esc(said.reply)}.` : ''}</p>`, '', () => false, 'Done');
    }).catch(e => {
      if (!go.isConnected) { toast('Your feedback didn’t send. It’s still in the form, so please try again.'); return; }
      go.disabled = false; go.textContent = 'Send';
      if (e.message === 'invalid_email') { stop('That email address doesn’t look right.', 'reply'); return; }
      const words = [said.text, said.more && `${ask.moreTitle}: ${said.more}`, `What it is: ${said.kind}`, said.part && `Part of the app: ${said.part}`, said.often && `How often: ${said.often}`, said.matters && `How much it matters: ${said.matters}`, said.back && `What would bring me back: ${said.back}`].filter(Boolean).join('\n\n');
      if (e.message === 'daily_limit') err.textContent = 'That’s all the feedback we can take today. Yours is saved in this form, so please send it tomorrow.';
      else err.innerHTML = `That didn’t send. Try again, or <a href="${esc(`mailto:${MAIL}?subject=${encodeURIComponent('Home care feedback')}&body=${encodeURIComponent(words)}`)}">email it instead</a>.`;
      show();
    });
    return false;
  });
  const form = sheet.querySelector('form');
  const keep = () => { const fd = new FormData(form); d = { ...d, ...Object.fromEntries(fd) }; if (form.elements.wantsReply) d.wantsReply = fd.has('wantsReply'); for (const k of ['often', 'matters']) if (form.elements[k] && !fd.has(k)) delete d[k]; keepDraft(d); };
  form.addEventListener('input', keep);
  form.addEventListener('change', e => {
    if (e.target.name === 'kind') $('#fbRest').innerHTML = rest(e.target.value);
    if (e.target.name === 'wantsReply') { const on = e.target.checked, box = $('#fbReply'); box.hidden = !on; box.querySelector('input').disabled = !on; }
    keep();
  });
}

async function post(said) {
  const res = await fetch(`${API}/feedback`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(said), signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || String(res.status));
}
