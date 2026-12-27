/* A small PDF, written by hand, from Car care. */
export function pdf(title, sub, lines, foot) {
  // Standard PDF fonts cover Latin-1 only; anything else prints as "?".
  const clean = s => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[^\x20-\x7e\xa0-\xff]/g, '?');
  const put = (x, y, size, bold, s) => `BT /F${bold ? 2 : 1} ${size} Tf ${x} ${y} Td (${clean(s).replace(/[\\()]/g, '\\$&')}) Tj ET\n`;
  const pages = [];
  let y = 0, buf = '';
  const fresh = () => { if (buf) pages.push(buf); buf = put(54, 32, 9, 0, foot); y = 730; };
  fresh();
  buf += put(54, y, 20, 1, title); y -= 20;
  buf += put(54, y, 11, 0, sub); y -= 34;
  const wrap = (s, n) => s.split(' ').reduce((a, w) => { if (a.at(-1) && (a.at(-1) + w).length > n) a.push(''); a[a.length - 1] += `${w} `; return a; }, ['']);
  for (const x of lines) {
    if (x.section) { if (y < 130) fresh(); buf += put(54, y, 14, 1, x.section); y -= 24; continue; }
    const heads = wrap(x.head, 58), details = x.detail ? wrap(x.detail, 88) : [];
    if (y < 70 + heads.length * 15 + details.length * 14) fresh();
    heads.forEach((s, i) => { buf += put(54, y, 12, 1, s) + (i === 0 && x.right ? put(470, y, 11, 0, x.right) : ''); y -= 15; });
    details.forEach(s => { buf += put(54, y, 10.5, 0, s); y -= 14; });
    buf += `0.8 G 54 ${y + 4} m 558 ${y + 4} l S\n`; y -= 14;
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
