// Proves every case in data.js has exactly one answer, and that it is the one stored.
// Run from the repo root:  node labs/games/ill-will/check.mjs
// It tries every way to cut the estate into five joined pieces of five, and every way to hand them out.

import { CASES, HEIRS } from "./data.js";
import { CELLS, SIZE, connected, heirlooms, passes, says } from "./rules.js";

const near = (c) => {
  const out = [];
  if (c >= SIZE) out.push(c - SIZE);
  if (c < CELLS - SIZE) out.push(c + SIZE);
  if (c % SIZE) out.push(c - 1);
  if (c % SIZE < SIZE - 1) out.push(c + 1);
  return out;
};

// Every joined piece of five squares, as a bitmask.
let pieces = new Set(Array.from({ length: CELLS }, (_, c) => 1 << c));
for (let n = 1; n < SIZE; n++) {
  const grown = new Set();
  for (const p of pieces) for (let c = 0; c < CELLS; c++) if (p & (1 << c)) for (const d of near(c)) if (!(p & (1 << d))) grown.add(p | (1 << d));
  pieces = grown;
}
const cellsOf = (p) => Array.from({ length: CELLS }, (_, c) => c).filter((c) => p & (1 << c));
const byLowest = Array.from({ length: CELLS }, () => []);
for (const p of pieces) byLowest[cellsOf(p)[0]].push(p);

// Every way to cover the estate with five of them.
const cuts = [];
(function cut(used, chosen) {
  if (chosen.length === SIZE) return cuts.push(chosen.map(cellsOf));
  let low = 0;
  while (used & (1 << low)) low++;
  for (const p of byLowest[low]) if (!(p & used)) cut(used | p, [...chosen, p]);
})(0, []);

const orders = [];
(function order(rest, got) {
  if (!rest.length) return orders.push(got);
  rest.forEach((x, i) => order([...rest.slice(0, i), ...rest.slice(i + 1)], [...got, x]));
})([0, 1, 2, 3, 4], []);

let bad = 0;
const fail = (c, why) => {
  bad++;
  console.error("FAIL " + c.id + ": " + why);
};

console.log(pieces.size + " pieces, " + cuts.length + " ways to cut the estate");
for (const c of CASES) {
  if (c.map.length !== CELLS || c.answer.length !== CELLS) fail(c, "map or answer is not 25 squares");
  if ([...c.map].filter((f) => f === "h").length !== HEIRS.length + 1) fail(c, "needs exactly six heirlooms");
  if ([...c.hints].sort((a, b) => a - b).join() !== Array.from({ length: CELLS }, (_, i) => i).join()) fail(c, "hints must name every square once");
  c.will.forEach(says);

  const answers = [];
  for (const cutUp of cuts) {
    for (const who of orders) {
      // who[i] is the heir given piece i
      if (!cutUp.every((cells, i) => passes(c.will[who[i]], cells, c.map))) continue;
      const loot = cutUp.map((cells) => heirlooms(cells, c.map)).sort().join("");
      if (loot !== "11112") continue;
      const grid = Array(CELLS);
      cutUp.forEach((cells, i) => cells.forEach((x) => (grid[x] = who[i])));
      answers.push(grid.join(""));
    }
  }
  if (answers.length !== 1) fail(c, answers.length + " answers");
  else if (answers[0] !== c.answer) fail(c, "the stored answer is not the real one");
  for (let h = 0; h < HEIRS.length; h++) {
    const mine = [...c.answer].flatMap((o, i) => (Number(o) === h ? [i] : []));
    if (mine.length !== SIZE || !connected(mine)) fail(c, HEIRS[h] + "'s land is not one piece of five");
  }
  const forger = HEIRS.find((_, h) => [...c.answer].filter((o, i) => Number(o) === h && c.map[i] === "h").length === 2);
  console.log((answers.length === 1 ? "ok   " : "     ") + c.id + ": " + answers.length + " answer, forger " + forger);
}
process.exit(bad ? 1 : 0);
