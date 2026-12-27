/* Google sign-in through the hosted pages Car care uses (authorization code + PKCE), from Car care's framework. There's no
   secret here. The refresh token keeps someone signed in for 30 days. */
import { API, CLIENT, HOME, SIGN_IN } from './config.js';

const STORE = 'home-care.auth', PENDING = 'home-care.pkce', RETRY = 'home-care.linkRetry';
const KEEP = 30 * 60e3;
export class SignedOutError extends Error {}

const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* storage blocked */ } };
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const random = n => b64(crypto.getRandomValues(new Uint8Array(n)));

function claims(token) {
  try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch { return null; }
}
export function session() {
  const c = claims(read(STORE)?.idToken || '');
  return c ? { email: c.email, name: c.name || '', expires: c.exp * 1000 } : null;
}

export async function signIn() {
  const verifier = random(48), state = random(16);
  const challenge = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const waiting = Object.fromEntries(Object.entries(read(PENDING) || {}).filter(([, v]) => Date.now() - v.at < KEEP));
  write(PENDING, { ...waiting, [state]: { verifier, at: Date.now() } });
  location.assign(`${SIGN_IN}/oauth2/authorize?${new URLSearchParams({ client_id: CLIENT, response_type: 'code', scope: 'openid email profile', redirect_uri: HOME, code_challenge: challenge, code_challenge_method: 'S256', state, identity_provider: 'Google' })}`);
}

const token = body => fetch(`${SIGN_IN}/oauth2/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: CLIENT, ...body }) });

// Finishes a sign-in when the page was opened by one. Returns what to tell the person, or ''. Words from the address are never shown.
export async function finishSignIn() {
  const p = new URLSearchParams(location.search), code = p.get('code'), error = p.get('error');
  if (!code && !error) return '';
  history.replaceState(null, '', location.pathname + location.hash);
  const all = read(PENDING) || {}, mine = all[p.get('state')];
  delete all[p.get('state')];
  write(PENDING, Object.keys(all).length ? all : null);
  if (error) {
    // The first Google sign-in for an email that already had an account only joins the two. The next one goes through.
    if (/already found an entry for username/i.test(p.get('error_description') || '') && !read(RETRY)) { write(RETRY, 1); await signIn(); return new Promise(() => {}); }
    return error === 'access_denied' ? 'Sign-in was cancelled.' : 'Sign-in didn’t go through. Please try again.';
  }
  if (!mine) return session() ? '' : 'That sign-in ran out. Please try again.';
  try {
    const res = await token({ grant_type: 'authorization_code', code, redirect_uri: HOME, code_verifier: mine.verifier });
    if (!res.ok) throw new Error('refused');
    const t = await res.json();
    write(STORE, { idToken: t.id_token, refreshToken: t.refresh_token });
    write(RETRY, null);
    return '';
  } catch { return 'Sign-in didn’t complete. Please try again.'; }
}

let refreshing = null;
async function refresh() {
  const t = read(STORE);
  if (!t?.refreshToken) return null;
  const res = await token({ grant_type: 'refresh_token', refresh_token: t.refreshToken });
  if (!res.ok) { if (res.status < 500) { write(STORE, null); return null; } throw new Error('sign-in is busy'); }
  const next = { ...t, idToken: (await res.json()).id_token };
  write(STORE, next);
  return next.idToken;
}
async function idToken(force) {
  const s = session();
  if (!s) return null;
  if (!force && s.expires - Date.now() > 60e3) return read(STORE).idToken;
  return refreshing ||= refresh().finally(() => { refreshing = null; });
}

// A call to the API as the signed-in person. An error's message is the API's code for it.
export async function request(path, { method = 'GET', body } = {}) {
  for (const force of [false, true]) {
    const t = await idToken(force);
    if (!t) break;
    const res = await fetch(`${API}${path}`, { method, headers: { authorization: `Bearer ${t}`, ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }) });
    if (res.status === 401) continue;
    if (res.ok) return res.json();
    throw new Error((await res.json().catch(() => ({}))).error || String(res.status));
  }
  throw new SignedOutError('signed out');
}

export function signOut() {
  write(STORE, null);
  location.assign(`${SIGN_IN}/logout?${new URLSearchParams({ client_id: CLIENT, logout_uri: HOME })}`);
}
