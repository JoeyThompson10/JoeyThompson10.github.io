// Proves every case in data.js has exactly one answer: one way to share the pieces out between
// the rooms with every demand kept, and one piece left over. Also checks the stored layout.
// Run from the repo root:  node labs/games/moving-day/check.mjs

import { CASES } from "./data.js";
import { finished, says, sits } from "./rules.js";
import { answers } from "./solver.js";

let bad = 0;
const fail = (c, why) => {
  bad++;
  console.error("FAIL " + c.id + ": " + why);
};

for (const c of CASES) {
  c.demands.forEach((d) => says(d.rule, c));
  if (new Set(c.pieces.map((p) => p.id)).size !== c.pieces.length) fail(c, "two pieces share an id");
  for (const p of c.pieces) if (c.answer[p.id] && !sits(p, c.answer[p.id], c)) fail(c, "the stored " + p.name + " does not sit");
  if (!finished(c.answer, c)) fail(c, "the stored layout is not a finished flat");

  const found = answers(c);
  const spare = c.pieces.find((p) => !c.answer[p.id]);
  if (found.length !== 1) fail(c, found.length + " answers");
  else {
    if (found[0].spare !== spare.id) fail(c, "the stored leftover is not the real one");
    for (const [id, room] of Object.entries(found[0].rooms)) if (c.plan[c.answer[id][0]] !== room) fail(c, "the stored " + id + " is in the wrong room");
  }
  const loose = answers({ ...c, demands: [] }).length;
  console.log((bad ? "     " : "ok   ") + c.id + ": " + found.length + " answer (" + loose + " with no demands), " + c.pieces.length + " pieces, left over: " + spare.owner + "'s " + spare.name);
}
process.exit(bad ? 1 : 0);
