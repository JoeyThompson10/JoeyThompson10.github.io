/* The PDF behind a receipt or a paper, kept byte for byte beside the small pictures the app shows. From Car care. It's too big
   for one save, so it's cut into parts, and each part is stored, sent and deleted just like a photo (photos.js).
     { name, type, parts: [photo ids, in order], pics: [ids of the pictures made from it] }
   Photos aren't kept this way: the full-size ones carry the location they were taken at. */
export const PART = 3 * 1024 * 1024; // the API takes no more at once
export const MOST_PARTS = 8;
export const PDF = 'application/pdf';

export const isPdf = file => file.type === PDF || /\.pdf$/i.test(file.name || '');
// A name that's safe to save under on any device.
export function fileName(name) {
  const base = String(name || '').replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[^\p{L}\p{N} ()._-]+/gu, ' ').replace(/\s+/g, ' ').replace(/^[. ]+/, '').trim().slice(0, 60).trim();
  return `${base || 'original'}.pdf`;
}
export const isTooBig = file => file.size > PART * MOST_PARTS;
