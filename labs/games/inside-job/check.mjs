// Proves every case in data.js has exactly one answer: of all the routes through the museum
// that take every gem, exactly one makes exactly one guard a liar, and none makes them all honest.
// Run from the repo root:  node labs/games/inside-job/check.mjs

import { CASES } from "./data.js";
import { legal, liars, missed, name, says } from "./rules.js";

let bad = 0;
const fail = (c, why) => {
  bad++;
  console.error("FAIL " + c.id + ": " + why);
};

function routes(m) {
  const n = m.w * m.h;
  const out = [];
  const seen = Array(n).fill(false);
  const route = [];
  (function walk(c) {
    seen[c] = true;
    route.push(c);
    if (c === m.out) {
      if (!missed(route, m).length) out.push(route.slice());
    } else {
      const r = Math.floor(c / m.w);
      const k = c % m.w;
      if (r > 0 && !seen[c - m.w]) walk(c - m.w);
      if (r < m.h - 1 && !seen[c + m.w]) walk(c + m.w);
      if (k > 0 && !seen[c - 1]) walk(c - 1);
      if (k < m.w - 1 && !seen[c + 1]) walk(c + 1);
    }
    seen[c] = false;
    route.pop();
  })(m.in);
  return out;
}

for (const c of CASES) {
  c.guards.forEach((g) => says(g.claim, c));
  if (!legal(c.answer, c) || missed(c.answer, c).length) fail(c, "the stored route is not a legal route that takes every gem");
  const all = routes(c);
  const honest = all.filter((r) => liars(r, c).length === 0);
  const oneLiar = all.filter((r) => liars(r, c).length === 1);
  if (honest.length) fail(c, honest.length + " routes make every guard honest");
  if (oneLiar.length !== 1) fail(c, oneLiar.length + " routes make exactly one guard a liar");
  else if (oneLiar[0].join() !== c.answer.join()) fail(c, "the stored route is not the real one");
  const who = liars(c.answer, c);
  console.log(
    (bad ? "     " : "ok   ") + c.id + ": " + all.length + " routes take every gem, 1 leaves exactly one liar (" + c.guards[who[0]].name + "), route " + c.answer.map((x) => name(x, c.w)).join(" "),
  );
}
process.exit(bad ? 1 : 0);
