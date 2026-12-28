// Proves every case in data.js has exactly one answer, that it is the stored one, that the
// blind-spot rule is needed, and that it can be solved one forced square at a time.
// Run from the repo root:  node labs/games/blind-spot/check.mjs

import { CASES } from "./data.js";
import { CAR, UNKNOWN, forced, holds, read } from "./rules.js";

let bad = 0;
const fail = (c, why) => {
  bad++;
  console.error("FAIL " + c.id + ": " + why);
};

function answers(deck, skipBlind) {
  const { spaces, facts: all } = read(deck);
  const facts = skipBlind ? all.filter((f) => f.kind !== "blind") : all;
  const found = [];
  const cars = [];
  (function go(i) {
    if (found.length > 1) return;
    for (const f of facts) {
      const got = f.cells.filter((c) => cars.includes(c)).length;
      const open = f.cells.filter((c) => spaces.indexOf(c) >= i).length; // squares not decided yet
      if (got > f.n || got + open < f.n) return;
    }
    if (i === spaces.length) return found.push(cars.slice());
    cars.push(spaces[i]);
    go(i + 1);
    cars.pop();
    go(i + 1);
  })(0);
  return found;
}

for (const c of CASES) {
  if (c.map.length !== c.w * c.h || c.rows.length !== c.h) fail(c, "the map or the aisle counts are the wrong size");
  if (!holds(c, c.answer)) fail(c, "the stored answer breaks a rule");
  const found = answers(c, false);
  if (found.length !== 1) fail(c, "more than one answer, or none");
  else if (found[0].join() !== c.answer.join()) fail(c, "the stored answer is not the real one");
  if (answers(c, true).length === 1) fail(c, "the blind-spot rule is not needed");

  const marks = Array(c.w * c.h).fill(UNKNOWN);
  let steps = 0;
  for (let f = forced(c, marks); f; f = forced(c, marks)) {
    marks[f.cell] = f.mark;
    if ((f.mark === CAR) !== c.answer.includes(f.cell)) fail(c, "a forced step is wrong");
    steps++;
  }
  const { spaces, blind } = read(c);
  if (spaces.some((s) => marks[s] === UNKNOWN)) fail(c, "cannot be finished without guessing");
  const getaway = c.answer.filter((s) => blind.includes(s));
  console.log((bad ? "     " : "ok   ") + c.id + ": 1 answer, " + steps + " forced steps, " + c.answer.length + " cars, " + blind.length + " blind spots, getaway car in square " + getaway);
}
process.exit(bad ? 1 : 0);
