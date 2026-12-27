/* Photos of the home: labels, receipts, papers and shutoffs. From Car care. The saved home (localStorage) only holds their ids, because
   it has no room for pictures. The pictures are in this browser's IndexedDB, and for someone signed in, in their
   account too (api/photos.mjs). A photo never changes: a new picture gets a new id, so copies can't disagree.

   INFO: { id, at, sent }, `sent` being the account that has it, or ''.   DATA: { id, bytes } */
const DB = 'home-care-photos', INFO = 'info', DATA = 'data';
const DAY = 864e5, MOST_COPY = 60e6; // a saved copy bigger than this could be too much for a phone to open

const done = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let opening;
const db = () => opening ||= new Promise((ok, no) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore(INFO, { keyPath: 'id' }); r.result.createObjectStore(DATA, { keyPath: 'id' }); };
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opening = null; }; ok(r.result); };
  r.onerror = () => { opening = null; no(r.error); };
});
async function change(fn) {
  const t = (await db()).transaction([INFO, DATA], 'readwrite');
  fn(t.objectStore(INFO), t.objectStore(DATA));
  await new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); });
}
const get = async (store, id) => done((await db()).transaction(store).objectStore(store).get(id));

const isPhoto = b => isJpeg(b) && b.length <= 600 * 1024; // else it's a part of an original file
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => b.toString(36).padStart(2, '0')).join('');
const isJpeg = b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
export const to64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s); };
const from64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

let info = new Map(); // what this device has, so "is everything sent?" can be answered at once
let ask = null; // the API call for a signed-in person, or null
let owner = '';
const urls = new Map();

async function load() {
  try { info = new Map((await done((await db()).transaction(INFO).objectStore(INFO).getAll())).map(x => [x.id, x])); } catch { /* no storage: photos can't be added */ }
}

async function keep(id, bytes, sent = '') {
  const x = { id, at: Date.now(), sent };
  await change((i, d) => { i.put(x); d.put({ id, bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }); });
  info.set(id, x);
}

// The picture's bytes, from this device or else from the account. Null when neither has it.
async function bytesOf(id) {
  let row = null;
  try { row = await get(DATA, id); } catch { /* no storage */ }
  if (row) return new Uint8Array(row.bytes);
  if (!ask) return null;
  const mine = owner;
  let bytes;
  try { bytes = from64((await ask(`/me/photos/${id}`)).data); } catch { return null; }
  if (mine === owner) await keep(id, bytes, mine).catch(() => { /* shown, just not kept here */ });
  return bytes;
}

export const photos = {
  load,
  // Who's signed in, and how to call the API for them.
  account(email, request) { owner = email; ask = email ? request : null; },

  async add(blob) {
    const id = newId();
    await keep(id, new Uint8Array(await blob.arrayBuffer()));
    return id;
  },
  // An original file, kept byte for byte in parts. Returns their ids, in order.
  async addFile(blob, size) {
    const ids = [];
    for (let at = 0; at < blob.size; at += size) ids.push(await this.add(blob.slice(at, at + size)));
    return ids;
  },
  // Null when a part isn't on this device or in the account yet.
  async file({ name, type, parts }) {
    const got = [];
    for (const id of parts) { const b = await bytesOf(id); if (!b) return null; got.push(b); }
    return new File(got, name, { type });
  },
  url(id) {
    if (!urls.has(id)) {
      const p = bytesOf(id).then(b => { if (!b) urls.delete(id); return b && URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); });
      urls.set(id, p);
    }
    return urls.get(id);
  },

  unsent: (ids, email) => ids.filter(id => info.has(id) && info.get(id).sent !== email),
  // Sends what the account doesn't have. Throws like request() does, so the caller can try again later.
  async send(ids) {
    for (const id of this.unsent(ids, owner)) {
      const row = await get(DATA, id);
      if (!row) { info.delete(id); continue; }
      await ask(`/me/photos/${id}`, { method: 'PUT', body: { data: to64(new Uint8Array(row.bytes)), ...(!isPhoto(new Uint8Array(row.bytes)) && { kind: 'file' }) } });
      await this.mark(id, owner);
    }
  },
  async mark(id, sent) {
    const x = { ...info.get(id), sent };
    await change(i => { i.put(x); });
    info.set(id, x);
  },
  // Another device may have deleted a photo from the account that a merge then brought back: send it again.
  async compare(ids) {
    if (!ids.length) return;
    const there = new Set((await ask('/me/photos')).ids);
    for (const id of ids) if (info.get(id)?.sent === owner && !there.has(id)) await this.mark(id, '');
  },

  // Deletes what nothing uses any more. The age keeps a photo just added to a form that isn't saved yet.
  async prune(used, age = DAY) {
    const old = [...info.values()].filter(x => !used.has(x.id) && Date.now() - x.at >= age).map(x => x.id);
    if (!old.length) return;
    try { await change((i, d) => { for (const id of old) { i.delete(id); d.delete(id); } }); } catch { return; }
    for (const id of old) { info.delete(id); urls.get(id)?.then(u => u && URL.revokeObjectURL(u)); urls.delete(id); }
  },

  // For a saved copy: { id: base64 }, how many couldn't be had, and how many didn't fit.
  async pack(ids) {
    const out = {};
    let missed = 0, size = 0, over = 0;
    for (const id of ids) {
      if (size > MOST_COPY) { over++; continue; }
      const b = await bytesOf(id);
      if (b) { out[id] = to64(b); size += b.length; } else missed++;
    }
    return { out, missed, over };
  },
  async unpack(saved, ids, parts = []) {
    for (const id of ids) {
      if (info.has(id) || typeof saved?.[id] !== 'string') continue;
      let bytes;
      try { bytes = from64(saved[id]); } catch { continue; }
      if (isJpeg(bytes) || parts.includes(id)) await keep(id, bytes);
    }
  },
};
