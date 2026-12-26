/* Drawings: the car in its scene, the icons and the climate map. All inline SVG, so
   colors come from app.css and night mode is only a change of variables. */

export const PAINTS = { red: ['Red', '#c8372d'], blue: ['Blue', '#2468b0'], silver: ['Silver', '#aab4ba'], white: ['White', '#eef0ee'], black: ['Black', '#2c3338'], green: ['Green', '#2f6b4f'], yellow: ['Yellow', '#eeb211'], tan: ['Tan', '#b59b78'] };
export const SHAPES = { sedan: 'Sedan', hatch: 'Hatchback', suv: 'SUV', truck: 'Pickup', van: 'Van' };

// Body outline, then windows, then door seams. Every car faces right, 300 wide, wheels at 62 and 238.
const ARCHES = 'L267 90 A29 29 0 0 0 209 90 L91 90 A29 29 0 0 0 33 90 L16 90 Q7 90 7 81';
const BODY = {
  sedan: [`M7 72 C7 57 14 51 40 48 L78 44 C98 22 120 13 150 13 C184 13 204 25 224 44 L268 50 C288 53 294 62 294 76 L294 82 Q293 90 284 90 ${ARCHES} Z`,
    'M92 44 C106 29 122 21 145 21 L145 44 Z M153 21 C178 21 194 30 210 44 L153 44 Z', 'M149 21 V84 M92 46 Q86 62 91 76 M211 46 L213 66'],
  hatch: [`M8 70 C8 48 20 24 44 17 C62 12 84 11 122 11 C162 11 192 25 216 44 L266 51 C288 54 294 62 294 76 L294 82 Q293 90 284 90 ${ARCHES} Z`,
    'M40 44 C46 31 56 22 76 20 L136 19 L136 44 Z M144 19 C170 20 186 29 203 44 L144 44 Z', 'M140 20 V84 M78 46 Q80 62 91 74 M204 46 L208 66'],
  suv: [`M8 68 C8 40 14 12 34 8 C56 4 140 4 168 5 C194 6 206 20 224 42 L270 48 C289 51 294 60 294 74 L294 82 Q293 90 284 90 ${ARCHES} Z`,
    'M28 41 C30 24 34 14 46 13 L82 12 L82 41 Z M90 12 L142 12 L142 41 L90 41 Z M150 12 C182 11 192 20 209 41 L150 41 Z', 'M146 12 V84 M86 12 V62 M210 43 L212 66 M44 5 H160'],
  truck: [`M7 48 L118 48 L122 14 Q124 6 134 6 L178 6 C200 6 210 20 226 42 L272 48 C290 51 294 60 294 74 L294 82 Q293 90 284 90 ${ARCHES} Z`,
    'M131 41 L134 14 L160 13 L160 41 Z M168 13 C190 12 196 22 211 41 L168 41 Z', 'M120 48 V84 M164 13 V84 M212 43 L213 66 M7 54 H118'],
  van: [`M8 72 L13 18 Q15 5 30 5 L180 5 C212 6 236 32 254 47 L280 54 C291 57 294 64 294 76 L294 82 Q293 90 284 90 ${ARCHES} Z`,
    'M25 41 L28 13 L82 13 L82 41 Z M90 13 L142 13 L142 41 L90 41 Z M150 13 L180 13 C204 14 218 28 231 41 L150 41 Z', 'M146 13 V84 M86 13 V62 M232 43 L226 66 M92 52 H142'],
};
let uid = 0;

export function carArt(look = {}) {
  const [body, glass, seams] = BODY[look.shape] || BODY.sedan, paint = (PAINTS[look.paint] || PAINTS.blue)[1], n = `c${++uid}`;
  const wheel = x => `<g transform="translate(${x} 90)"><circle r="24" fill="#14191d"/><circle r="15.5" fill="#cfd6d9"/><circle r="13" fill="#8b969c"/>${[0, 72, 144, 216, 288].map(a => `<path d="M-2.4 -2 L-3 -13 H3 L2.4 -2Z" fill="#e6eaec" transform="rotate(${a})"/>`).join('')}<circle r="3.6" fill="#59646b"/></g>`;
  return `<defs><clipPath id="${n}"><path d="${body}"/></clipPath><linearGradient id="${n}g" x2="0.3" y2="1"><stop stop-color="#cfe9f2"/><stop offset="1" stop-color="#4d7284"/></linearGradient></defs>
    <ellipse cx="150" cy="113" rx="152" ry="6" fill="#000" opacity=".28"/>
    <path class="beam" d="M290 64 L470 40 V122 L290 74 Z"/>
    <path d="M36 84 H266 V98 H36Z M33 92 A29 29 0 0 1 91 92Z M209 92 A29 29 0 0 1 267 92Z" fill="#11161a"/>
    <path d="${body}" fill="${paint}"/>
    <g clip-path="url(#${n})"><path d="M0 68 H300 V92 H0Z" fill="#000" opacity=".2"/><path d="M0 50 C90 45 210 46 300 58 V62 C210 51 90 50 0 56Z" fill="#fff" opacity=".28"/><path d="M0 0 H300 V11 C200 8 90 8 0 26Z" fill="#fff" opacity=".22"/></g>
    <path d="${glass}" fill="url(#${n}g)"/><path d="${seams}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.6"/>
    <path d="M124 56 h13 M188 56 h13" stroke="#000" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/>
    <path class="lamp" d="M276 55 Q290 57 292 68 L280 66 Q274 62 276 55Z"/><path d="M8 58 Q16 56 20 59 L18 69 L7 70Z" fill="#a8180f"/><path d="M284 80 h10 M7 80 h12" stroke="#000" stroke-opacity=".35" stroke-width="3"/>
    ${wheel(62)}${wheel(238)}`;
}

/* The scene: sky, two ranges of hills, the road, and the car on it.
   land is snow, warm or green, from the owner's own climate. */
export function scene(look, land = 'green', label = '') {
  const tree = (x, y, s) => land === 'warm'
    ? `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0 Q-1 -30 4 -58 L8 -57 Q4 -28 4 0Z" fill="var(--trunk)"/><path d="M6 -58 Q-14 -72 -26 -54 Q-12 -62 6 -56 Q-10 -56 -16 -40 Q-4 -54 7 -55 Q14 -52 20 -38 Q20 -54 8 -58 Q26 -62 36 -50 Q28 -72 6 -58Z" fill="var(--leaf)"/></g>`
    : `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 -8 h6 v10 h-6z" fill="var(--trunk)"/><path d="M0 -66 L18 -34 H10 L24 -6 H-24 L-10 -34 H-18Z" fill="var(--leaf)"/><path d="M0 -66 L18 -34 H10 L24 -6 H4Z" fill="#000" opacity=".13"/>${land === 'snow' ? '<path d="M0 -66 L9 -50 L3 -53 L-2 -48 L-9 -50Z" fill="#fff" opacity=".9"/>' : ''}</g>`;
  return `<svg class="scene ${land}" viewBox="0 0 1200 330" preserveAspectRatio="xMidYMax slice" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>
    <defs><linearGradient id="sky" x2="0" y2="1"><stop class="sky1"/><stop class="sky2" offset="1"/></linearGradient></defs>
    <rect width="1200" height="330" fill="url(#sky)"/>
    <g class="stars" fill="#fff">${[[90, 40], [210, 90], [330, 30], [452, 72], [560, 28], [700, 84], [905, 34], [1010, 96], [1130, 50], [390, 118], [640, 122]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.6 : 2.4}"/>`).join('')}</g>
    <circle class="sun" cx="790" cy="78" r="34"/>
    <g class="clouds" fill="#fff"><path d="M392 92 q4 -22 28 -20 q10 -22 36 -14 q22 -6 28 16 q22 0 22 18z"/><path d="M930 122 q4 -18 24 -16 q10 -18 32 -10 q20 -2 22 14 q14 0 16 12z"/></g>
    ${land === 'snow' ? '<path d="M0 214 L150 120 L250 180 L400 96 L560 196 L700 132 L820 190 L980 104 L1200 206 V330 H0Z" fill="var(--far)"/><path d="M400 96 L452 129 L424 124 L404 138 L384 122 L362 118Z M980 104 L1040 132 L1006 128 L982 144 L960 126 L936 128Z M150 120 L186 142 L160 138 L142 150 L118 140Z" fill="#fff" opacity=".9"/>'
    : '<path d="M0 208 C130 130 250 140 380 186 C520 110 660 120 790 186 C920 128 1060 130 1200 192 V330 H0Z" fill="var(--far)"/>'}
    <path d="M0 246 C170 186 330 206 500 236 C700 190 930 196 1200 240 V330 H0Z" fill="var(--near)"/>
    ${tree(330, 238, .9)}${tree(372, 244, 1.15)}${tree(846, 238, 1.1)}${tree(888, 242, .8)}${tree(120, 240, 1.2)}${tree(1080, 244, 1.2)}
    <rect y="252" width="1200" height="78" fill="var(--asphalt)"/><rect y="252" width="1200" height="4" fill="#fff" opacity=".35"/>
    <path d="M0 312 H1200" stroke="#f2b705" stroke-width="6" stroke-dasharray="70 46"/>
    <g transform="translate(441 169) scale(1.06)">${carArt(look)}</g></svg>`;
}

/* ---------- Icons: 24 by 24, drawn with the text color ---------- */

const ICONS = {
  garage: '<path d="M3 10.5 12 4l9 6.5V20H3zM7 20v-6h10v6M7 17h10"/>',
  due: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M9 15l2 2 4-4"/>',
  check: '<path d="M12 3l8 3v6c0 5-3.5 7.8-8 9-4.500-1.200-8-4-8-9V6zM9 12l2.200 2.200L15.500 10"/>',
  records: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  export: '<path d="M12 15V4M8 7.500 12 3.500l4 4M5 12v8h14v-8"/>',
  oil: '<path d="M12 3.500c3.500 4.500 6 7.300 6 10.500a6 6 0 0 1-12 0c0-3.200 2.500-6 6-10.500zM9 14.500a3 3 0 0 0 3 3"/>',
  rotate: '<circle cx="12" cy="12" r="4"/><path d="M4.500 9.500A8 8 0 0 1 19 8M19.500 14.500A8 8 0 0 1 5 16M19.500 4v4.500H15M4.500 20v-4.500H9"/>',
  brakes: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3"/><path d="M12 6v.01M17.200 9v.01M17.200 15v.01M12 18v.01M6.800 15v.01M6.800 9v.01"/>',
  air: '<path d="M4 6h16v12H4zM8 6v12M12 6v12M16 6v12"/>',
  wipers: '<path d="M3 15a9.500 9.500 0 0 1 18 0zM12 15l5-6.500"/>',
  battery: '<path d="M3 8h18v11H3zM6 8V5h3v3M15 8V5h3v3M6.500 13.500h3M14.500 13.500h3M16 12v3"/>',
  rinse: '<path d="M5 9h14l-1.500-4h-11zM5 9v4h14V9M7 17v.01M12 16v.01M17 17v.01M9.500 20v.01M14.500 20v.01"/>',
  reg: '<path d="M3 6h18v12H3zM6.500 10h6M6.500 14h4M16 10.500h1.500v3H16z"/>',
  ins: '<path d="M4 12a8 8 0 0 1 16 0zM12 12v6a2 2 0 0 1-4 0M12 3v1"/>',
  emis: '<path d="M3 16h8v-4H3zM11 14h3M17 13.500a2.500 2.500 0 1 0-1-4.500M17 13.500h2M18 17h2"/>',
  phone: '<path d="M7 3h10v18H7zM11 18h2"/>',
  save: '<path d="M12 4v11M8 11.500l4 4 4-4M5 19h14"/>',
  camera: '<path d="M4 7.500h4L9.500 5h5L16 7.500h4V19H4z"/><circle cx="12" cy="13" r="3.500"/>',
  quote: '<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h4"/>',
  bulb: '<path d="M12 3a6 6 0 0 0-3.500 10.900V17h7v-3.100A6 6 0 0 0 12 3zM9.500 20h5"/>',
  code: '<path d="M4 7h16l-2 10H6zM8 11h.01M12 11h.01M16 11h.01M10 14h.01M14 14h.01"/>',
  repair: '<path d="M14.500 6.500a4 4 0 0 1 5-1l-2.700 2.700.500 2 2 .500L21 8.500a4 4 0 0 1-5.500 4.500L8 20.500 4 16.500 11.500 9a4 4 0 0 1 3-2.500z"/>',
};
export const icon = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.repair}</svg>`;

/* Dashboard symbols, 48 by 48, simplified from the standard ones. */
const T = (s, y = 28, size = 13) => `<text x="24" y="${y}" font-size="${size}">${s}</text>`;
const RING = '<circle cx="24" cy="24" r="12"/><path d="M8 12a20 20 0 0 0 0 24M40 12a20 20 0 0 1 0 24"/>';
const DASH = {
  engine: '<path d="M14 18h5v-4h-4M19 14h8M23 14v4h7l4 4h4v-3h3v13h-3v-3h-4v5H20l-4-4h-4v-9zM8 21v9M8 26h4"/>',
  oil: '<path d="M6 19l6 2 4-3h8l4 4 12-6-9 16H14v-9M16 18v-4M13 14h7M42 24v.01M42 29c1.500 2 1.500 4 0 4s-1.500-2 0-4"/>',
  temp: '<path d="M24 8v20M24 12h6M24 18h6M8 34c3-3 5-3 8 0s5 3 8 0 5-3 8 0 5 3 8 0M8 41c3-3 5-3 8 0s5 3 8 0 5-3 8 0 5 3 8 0"/><circle cx="24" cy="28" r="2.500" fill="currentColor"/>',
  brake: `${RING}<path d="M24 17v8M24 30.500v.01"/>`,
  battery: '<path d="M7 16h34v20H7zM12 16v-5h6v5M30 16v-5h6v5M12 26h6M30 26h6M33 23v6"/>',
  abs: `${RING}${T('ABS', 28, 11)}`,
  airbag: '<circle cx="15" cy="11" r="4"/><path d="M12 19l4 13h13M16 32l-6-2M29 32l6 9M17 22l6 4"/><circle cx="33" cy="21" r="7"/>',
  eps: '<circle cx="20" cy="24" r="13"/><circle cx="20" cy="24" r="4"/><path d="M7.500 21l8.700 2M32.500 21l-8.700 2M20 28v9M42 14v14M42 34v.01"/>',
  tpms: '<path d="M14 38C5 28 7 16 12 10M34 38c9-10 7-22 2-28M13 38h22M17 38v4M24 38v4M31 38v4M24 15v11M24 32v.01"/>',
  traction: '<path d="M14 21l3-8h14l3 8M10 21h28v9H10zM15 30v3M33 30v3M15 25.500h.01M33 25.500h.01M16 37c4 1-4 4 0 6M32 37c4 1-4 4 0 6"/>',
  glow: '<path d="M4 28h7c0-14 10-14 10-3 0 7-6 7-6 0 0-14 12-14 12 0 0 7-6 7-6 0 0-14 16-14 16 3h7"/>',
  wrench: '<path d="M29 11a9 9 0 0 1 10-1l-6 6 1 4 4 1 5-5a9 9 0 0 1-12 10L17 40a4 4 0 0 1-6-6l14-14a9 9 0 0 1 4-9z"/>',
  fuel: '<path d="M10 40V10h16v30M7 40h22M14 15h8v8h-8zM26 25h4v9a3 3 0 0 0 6 0V18l-5-5"/>',
  washer: '<path d="M6 36C10 22 38 22 42 36zM24 30V16M24 16c-1-6-8-7-11-2M24 16c1-6 8-7 11-2M13 19v.01M35 19v.01M18 8v.01M30 8v.01"/>',
  belt: '<circle cx="24" cy="10" r="5"/><path d="M14 42V24c0-7 20-7 20 0v18M16 21l17 16"/><circle cx="24" cy="33" r="3.500"/>',
  door: '<path d="M18 8h12l3 9v20l-3 4H18l-3-4V17zM15 20L5 27M33 20l10 7M17 18h14M18 32h12"/>',
};
export const lamp = name => `<svg class="lampic" viewBox="0 0 48 48" aria-hidden="true">${DASH[name]}</svg>`;

/* ---------- Climate map: one square per state ---------- */

export function climateMap(states, column, mine) {
  const s = 44, g = 4;
  return `<svg class="usmap" viewBox="0 0 ${11 * (s + g) - g + 6} ${8 * (s + g) - g + 6}" aria-hidden="true"><g transform="translate(3 3)">${Object.entries(states).map(([k, r]) => `<g transform="translate(${r[1] * (s + g)} ${r[2] * (s + g)})" class="r${r[column]} ${k === mine ? 'mine' : ''}"><rect width="${s}" height="${s}" rx="7"/><text x="${s / 2}" y="${s / 2 + 5.5}">${k}</text></g>`).join('')}</g></svg>`;
}
