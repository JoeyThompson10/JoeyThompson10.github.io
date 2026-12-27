/* Keeps the homes on this device and in the person's account the same, from Car care's account.js.

   Signed out, the app works on this device alone. Signed in, every change is saved here first and then sent. The API refuses a
   save made from an old copy, so this reads the newer one, merges and sends again. `link` holds which account the homes here
   belong to, and the last copy both sides agreed on, which is what a merge compares with.
   Homes saved before signing in join the account: the sign-in form says so before anyone taps the button. */
import { SignedOutError, finishSignIn, request, session, signIn, signOut } from './auth.js';
import { APP, blank, clean, photoIds } from './clean.js';
import { merge, same } from './merge.js';
import { photos } from './photos.js';

export const SAVED = 'home-care-v1';
const LINK = 'home-care-link', LEFT = 'home-care-left';
const SEND_AFTER = 800, TRY_AGAIN = 60e3;
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* private mode */ } };
const inUse = () => new Set([read(SAVED), read(LEFT)?.saved].flatMap(g => photoIds(clean(g))));

/* app: { saved(), replace(saved), busy(), changed(message) } */
export function connect(app) {
  let link = read(LINK), status = 'out', timer = 0, sending = false, again = false;
  const mine = () => clean(app.saved());
  const set = s => { if (status !== s) { status = s; app.changed(); } };
  const keepLink = next => { link = next; write(LINK, link); };
  const unsent = () => Boolean(link) && !same(mine(), link.base);
  const photosLeft = () => Boolean(link) && photos.unsent(photoIds(mine()), link.account).length > 0;
  const later = ms => { clearTimeout(timer); timer = setTimeout(sync, ms); };

  async function pull() {
    const { email } = session();
    photos.account(email, request);
    const got = await request('/me/home');
    if (app.busy()) { again = true; return; } // never swap what's under an open form
    const theirs = got.saved ? clean(got.saved) : blank();
    let next;
    if (link?.account === email && got.version >= link.version) next = merge(clean(link.base), mine(), theirs);
    else if (link && link.account !== email) {
      // Someone else signs in here. What the last person hadn't sent waits for them, and isn't shown to this one.
      if (unsent()) write(LEFT, { account: link.account, base: link.base, saved: mine() });
      next = theirs;
    } else next = merge(blank(), mine(), theirs);
    const left = read(LEFT);
    if (left?.account === email) { next = merge(clean(left.base), clean(left.saved), clean(next)); write(LEFT, null); }
    keepLink({ account: email, version: got.version, base: theirs });
    app.replace(clean(next));
    await photos.compare(photoIds(next)).catch(() => { /* asked again next time */ });
  }

  async function push() {
    const saved = mine();
    if (same(saved, link.base)) return;
    const { version } = await request('/me/home', { method: 'PUT', body: { app: APP, version: link.version, saved } });
    keepLink({ ...link, version, base: saved });
  }

  // One at a time. Reads the account when `fresh`, then sends what's new here, merging again if another device got in first.
  async function sync({ fresh = false } = {}) {
    clearTimeout(timer);
    if (sending) { again = true; return; }
    sending = true; again = false;
    try {
      const who = session()?.email;
      if (!who) { set(link ? 'expired' : 'out'); return; }
      if (fresh || link?.account !== who) { if (status !== 'saved') set('loading'); await pull(); }
      for (let tries = 0; link?.account === who && unsent(); tries++) {
        if (app.busy() && tries) { again = true; break; }
        set('saving');
        try { await push(); } catch (e) {
          if (e.message !== 'conflict' || tries >= 3) throw e;
          await pull();
        }
      }
      if (link?.account === who && !unsent()) {
        if (photosLeft()) { set('saving'); await photos.send(photoIds(mine())); }
        if (!unsent() && !photosLeft()) set('saved'); else again = true;
      }
    } catch (e) {
      if (e instanceof SignedOutError) set(link ? 'expired' : 'out');
      else { set(['too_big', 'reload'].includes(e.message) ? e.message : 'waiting'); if (status === 'waiting') later(TRY_AGAIN); }
    } finally {
      sending = false;
      if (again && !app.busy()) later(SEND_AFTER);
    }
  }

  // Signed in or out in another tab: what this one holds is out of date.
  addEventListener('storage', e => { if (e.key === LINK && read(LINK)?.account !== link?.account) location.reload(); });
  addEventListener('online', () => sync({ fresh: true }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync({ fresh: true }); else if (unsent() || photosLeft()) sync(); });

  return {
    async start() {
      const message = await finishSignIn();
      await photos.load();
      await photos.prune(inUse());
      if (message) app.changed(message);
      await sync({ fresh: true });
    },
    changed() { if (link) { write(LINK, link); if (status === 'saved' && (unsent() || photosLeft())) set('saving'); later(SEND_AFTER); } },
    formClosed() { if (again) later(0); },
    signIn,
    get status() { return status; },
    get me() { const s = session(); return s && { name: s.name, email: s.email }; },
    get email() { return link?.account || session()?.email || ''; },
    get signedIn() { return Boolean(link) || status === 'loading'; },
    // False when something here hasn't reached the account yet.
    async signOut(anyway) {
      if (!anyway && (unsent() || photosLeft())) { await sync(); if (unsent() || photosLeft()) return false; }
      keepLink(null); app.replace(blank());
      photos.account('', null);
      await photos.prune(inUse(), 0);
      signOut();
      return true;
    },
    // Deletes the homes from the account and from this device. The sign-in stays, since Car care uses it too.
    async erase() {
      await request('/me/home', { method: 'DELETE' });
      keepLink(null); app.replace(blank());
      photos.account('', null);
      await photos.prune(inUse(), 0);
      signOut();
    },
  };
}
