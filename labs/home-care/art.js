/* Drawings: the house in its scene and the icons. All inline SVG, so colors come from app.css and night mode is only a
   change of variables. The hills, trees and sky are Car care's. */
const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 -8 h6 v10 h-6z" fill="var(--trunk)"/><path d="M0 -66 L18 -34 H10 L24 -6 H-24 L-10 -34 H-18Z" fill="var(--leaf)"/><path d="M0 -66 L18 -34 H10 L24 -6 H4Z" fill="#000" opacity=".13"/></g>`;
const pane = (x, y, w, h) => `<rect class="window" x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/><path d="M${x + w / 2} ${y} v${h} M${x} ${y + h / 2} h${w}" stroke="var(--trim)" stroke-width="3"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="none" stroke="var(--trim)" stroke-width="4"/>`;

// 260 wide, standing on y = 0.
const house = `<ellipse cx="0" cy="2" rx="160" ry="7" fill="#000" opacity=".2"/>
  <rect x="62" y="-150" width="22" height="44" fill="var(--brick)"/><rect x="58" y="-154" width="30" height="8" rx="2" fill="var(--roof)"/>
  <rect x="-120" y="-86" width="240" height="86" fill="var(--wall)"/><rect x="-120" y="-12" width="240" height="12" fill="var(--brick)"/>
  <path d="M-138 -82 L-96 -138 H96 L138 -82Z" fill="var(--roof)"/><path d="M-138 -82 H138 V-76 H-138Z" fill="#000" opacity=".18"/>
  <path d="M-92 -82 L-40 -134 L12 -82Z" fill="var(--wall)"/><path d="M-100 -78 L-40 -140 L20 -78" fill="none" stroke="var(--trim)" stroke-width="7" stroke-linejoin="round"/>
  <circle class="window" cx="-40" cy="-100" r="9"/><circle cx="-40" cy="-100" r="9" fill="none" stroke="var(--trim)" stroke-width="3.500"/>
  <rect x="-60" y="-62" width="40" height="62" rx="2" fill="var(--day)"/><circle cx="-28" cy="-30" r="2.800" fill="#1b2a33"/><rect x="-68" y="-5" width="56" height="7" fill="#aab4ba"/>
  ${pane(-106, -62, 32, 32)}${pane(4, -62, 40, 34)}${pane(62, -62, 40, 34)}
  <g fill="var(--leaf)"><circle cx="8" cy="-8" r="12"/><circle cx="26" cy="-10" r="14"/><circle cx="46" cy="-8" r="12"/><circle cx="98" cy="-9" r="13"/><circle cx="114" cy="-7" r="10"/></g>`;

export const housePic = `<svg class="housepic" viewBox="-165 -160 330 172" aria-hidden="true">${house}</svg>`;

export const scene = () => `<svg class="scene" viewBox="0 0 1200 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="sky" x2="0" y2="1"><stop class="sky1"/><stop class="sky2" offset="1"/></linearGradient></defs>
  <rect width="1200" height="330" fill="url(#sky)"/>
  <g class="stars" fill="#fff">${[[90, 40], [210, 90], [330, 30], [452, 72], [560, 28], [905, 34], [1010, 96], [1130, 50], [390, 118]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.6 : 2.4}"/>`).join('')}</g>
  <circle class="sun" cx="840" cy="72" r="34"/>
  <g class="clouds" fill="#fff"><path d="M332 92 q4 -22 28 -20 q10 -22 36 -14 q22 -6 28 16 q22 0 22 18z"/><path d="M930 122 q4 -18 24 -16 q10 -18 32 -10 q20 -2 22 14 q14 0 16 12z"/></g>
  <path d="M0 208 C130 130 250 140 380 186 C520 110 660 120 790 186 C920 128 1060 130 1200 192 V330 H0Z" fill="var(--far)"/>
  <path d="M0 262 C170 226 330 240 500 256 C700 236 930 236 1200 258 V330 H0Z" fill="var(--near)"/>
  ${tree(330, 262, 1.1)}${tree(374, 270, 1.45)}${tree(836, 266, 1.4)}${tree(882, 270, 1)}${tree(120, 262, 1.2)}${tree(1080, 266, 1.3)}
  <path d="M548 298 C552 312 540 322 520 332 H628 C604 318 590 310 588 298Z" fill="#c9cfc9" opacity=".75"/>
  <g transform="translate(600 298) scale(1.12)">${house}</g></svg>`;

/* 24 by 24, drawn with the text color */
const ICONS = {
  home: '<path d="M3 11.500 12 4l9 7.500M5.500 10v10h13V10M10 20v-6h4v6"/>',
  due: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M9 15l2 2 4-4"/>',
  records: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  pros: '<circle cx="12" cy="9" r="4"/><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0M7 8.500h10M12 5V3"/>',
  camera: '<path d="M4 7.500h4L9.500 5h5L16 7.500h4V19H4z"/><circle cx="12" cy="13" r="3.500"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  swap: '<path d="M8 9.500l4-4 4 4M8 14.500l4 4 4-4"/>',
  repair: '<path d="M14.500 6.500a4 4 0 0 1 5-1l-2.700 2.700.500 2 2 .500L21 8.500a4 4 0 0 1-5.500 4.500L8 20.500 4 16.500 11.500 9a4 4 0 0 1 3-2.500z"/>',
  drop: '<path d="M12 3.500c3.500 4.500 6 7.300 6 10.500a6 6 0 0 1-12 0c0-3.200 2.500-6 6-10.500zM9 14.500a3 3 0 0 0 3 3"/>',
  air: '<path d="M4 6h16v12H4zM8 6v12M12 6v12M16 6v12"/>',
  flame: '<path d="M12 3c1 4 6 5.500 6 11a6 6 0 0 1-12 0c0-2.500 1.200-4 2.500-5.500.500 1.500 1.300 2 2 2C11 8 10.500 5.500 12 3z"/>',
  bolt: '<path d="M13 3 5.500 13.500H11L10 21l8-11h-5.500z"/>',
  alarm: '<circle cx="12" cy="13" r="6.500"/><circle cx="12" cy="13" r="2"/><path d="M4.500 6.500 7 4.500M19.500 6.500 17 4.500M12 3.500V2"/>',
  fridge: '<path d="M6 3h12v18H6zM6 10h12M9 6v1.500M9 13v3"/>',
  range: '<path d="M4 4h16v16H4zM4 9h16M7 6.500h.01M10.500 6.500h.01M14 6.500h.01M17 6.500h.01M7.500 12h9v5h-9z"/>',
  dish: '<path d="M4 4h16v16H4zM4 8h16M7 6h4M12 11.500v2M9 16.500a3 3 0 0 1 6 0z"/>',
  washer: '<path d="M4 3h16v18H4zM4 7.500h16M7 5.200h.01M10 5.200h.01"/><circle cx="12" cy="14" r="4.200"/><path d="M8.300 14c1.200-1 2.500-1 3.700 0s2.500 1 3.700 0"/>',
  dryer: '<path d="M4 3h16v18H4zM4 7.500h16M16 5.200h.01"/><circle cx="12" cy="14" r="4.200"/><path d="M12 12a2 2 0 1 0 2 2"/>',
  paper: '<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h4"/>',
  recall: '<path d="M12 4 21.500 20h-19zM12 10v4.500M12 17.200v.1"/>',
};
export const icon = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.repair}</svg>`;
