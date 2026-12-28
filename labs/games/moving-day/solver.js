// Works out every answer a flat has, for the checking script. An answer is which room each
// piece goes in and which piece is left out. It goes room by room: for every set of pieces
// whose squares add up to the room, can they be laid out there with every demand kept?

import { keeps, turns } from "./rules.js";

export function answers(flat) {
  const { w, plan, pieces } = flat;
  const h = plan.length / w;
  const rules = flat.demands.map((d) => d.rule);
  const isPiece = (x) => pieces.some((p) => p.id === x);
  const wanted = new Set(rules.flatMap((r) => r.slice(1).filter(isPiece)));
  const letters = [...new Set(plan)].filter((ch) => ch !== ".");
  const shapes = pieces.map((p) => turns(p.shape));

  // Can exactly these pieces fill this room, keeping every demand that is only about them?
  function fits(letter, set) {
    const cells = [...plan].flatMap((ch, i) => (ch === letter ? [i] : []));
    const inside = new Set(set.map((n) => pieces[n].id));
    const mine = rules.filter((r) => inside.has(r[1]) && (!isPiece(r[2]) || inside.has(r[2])));
    const owner = new Map();
    const placed = {};
    const fill = () => {
      const at = cells.find((c) => !owner.has(c));
      if (at === undefined) return mine.every((r) => keeps(r, placed, flat));
      const r = Math.floor(at / w);
      const k = at % w;
      for (const n of set) {
        if (placed[pieces[n].id]) continue;
        for (const t of shapes[n]) {
          const [r0, k0] = t[0];
          const got = [];
          for (const [tr, tk] of t) {
            const rr = r + tr - r0;
            const kk = k + tk - k0;
            if (rr < 0 || rr >= h || kk < 0 || kk >= w) break;
            const c = rr * w + kk;
            if (plan[c] !== letter || owner.has(c)) break;
            got.push(c);
          }
          if (got.length !== t.length) continue;
          got.forEach((c) => owner.set(c, n));
          placed[pieces[n].id] = got;
          const ok = fill();
          delete placed[pieces[n].id];
          got.forEach((c) => owner.delete(c));
          if (ok) return true;
        }
      }
      return false;
    };
    return fill();
  }

  // For each room, every set of pieces that fills it.
  const size = (n) => pieces[n].shape.length;
  const options = letters.map((letter) => {
    const area = [...plan].filter((ch) => ch === letter).length;
    const sets = [];
    for (let mask = 1; mask < 1 << pieces.length; mask++) {
      const set = pieces.map((_, n) => n).filter((n) => mask & (1 << n));
      if (set.reduce((a, n) => a + size(n), 0) === area && fits(letter, set)) sets.push(mask);
    }
    return sets;
  });

  // Hand a set to each room so that no piece is used twice and exactly one is left over.
  const out = [];
  const all = (1 << pieces.length) - 1;
  (function give(i, used, picked) {
    if (i === letters.length) {
      const left = all & ~used;
      if (left === 0 || left & (left - 1)) return; // must be exactly one piece
      const spare = pieces[Math.log2(left)];
      if (wanted.has(spare.id)) return;
      const rooms = {};
      picked.forEach((mask, j) => pieces.forEach((p, n) => mask & (1 << n) && (rooms[p.id] = letters[j])));
      // demands about two pieces in different rooms
      const fake = Object.fromEntries(Object.entries(rooms).map(([id, letter]) => [id, [plan.indexOf(letter)]]));
      const apartOk = rules.every((r) => {
        if (!isPiece(r[2]) || rooms[r[1]] === rooms[r[2]]) return true;
        return r[0] === "apart" && keeps(r, fake, flat);
      });
      if (apartOk) out.push({ rooms, spare: spare.id });
      return;
    }
    for (const mask of options[i]) if (!(mask & used)) give(i + 1, used | mask, [...picked, mask]);
  })(0, 0, []);
  return out;
}
