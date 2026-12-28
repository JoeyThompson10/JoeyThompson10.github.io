// Proves every case in data.js has exactly one answer: one way to fill the tree that makes every
// line of gossip true (not counting swaps of brothers and sisters who are otherwise identical),
// and so one person left without a place.
// Run from the repo root:  node labs/games/next-of-kin/check.mjs

import { CASES } from "./data.js";
import { finished, places, says, shape, solve } from "./rules.js";

let bad = 0;
const fail = (c, why) => {
  bad++;
  console.error("FAIL " + c.id + ": " + why);
};

for (const c of CASES) {
  c.gossip.forEach(says);
  const free = places(c.tree).filter((p) => p.seat >= 0).length;
  if (c.names.length !== free + 1) fail(c, "needs exactly one more name than places");
  if (c.answer.length !== free || c.answer.some((n) => !c.names.includes(n))) fail(c, "the stored answer does not fill the tree from the names");
  if (!finished(c, c.answer)) fail(c, "the stored answer breaks a line of gossip");
  const found = solve(c, 3);
  if (found.length !== 1) fail(c, found.length + " answers (stopped looking at 3)");
  else if (shape(c, found[0]) !== shape(c, c.answer)) fail(c, "the stored answer is not the real one");
  const out = c.names.find((n) => !c.answer.includes(n));
  console.log((bad ? "     " : "ok   ") + c.id + ": 1 answer, " + free + " places, " + c.gossip.length + " lines of gossip, not family: " + out);
}
process.exit(bad ? 1 : 0);
