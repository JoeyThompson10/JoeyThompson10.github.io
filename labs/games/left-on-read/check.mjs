// Proves every case in data.js has exactly one answer, that it is the stored one, and that it can
// be worked out one message at a time with no guessing.
// Run from the repo root:  node labs/games/left-on-read/check.mjs
//
// It cannot read English. Whether each message's words really say what its `tells` claim is for
// a person to check.

import { CASES } from "./data.js";
import { NOBODY, forced, holds, leakOf, solve } from "./rules.js";

let bad = 0;
const fail = (c, why) => {
  bad++;
  console.error("FAIL " + c.id + ": " + why);
};

for (const c of CASES) {
  const names = c.people.map((p) => p.name);
  if (c.messages.length !== 2 * c.people.length - 1) fail(c, "needs two messages each, less one");
  c.people.forEach((p) => p.facts.forEach((f) => c.facts[f] || fail(c, p.name + " has an unknown fact: " + f)));
  c.messages.forEach((m, i) =>
    m.tells.forEach(([kind, x]) => {
      if (kind === "names" && !names.includes(x)) fail(c, "message " + (i + 1) + " names a stranger");
      if (kind === "names" && !m.text.includes(x)) fail(c, "message " + (i + 1) + " is said to name " + x + " but does not");
      if (["is", "isnt", "you", "youNot"].includes(kind) && !c.facts[x]) fail(c, "message " + (i + 1) + " uses an unknown fact");
      if (kind === "reply" && !(x >= 0 && x < i)) fail(c, "message " + (i + 1) + " replies to a message that is not before it");
      if ((kind === "you" || kind === "youNot") && i === 0) fail(c, "the first message cannot talk back to anyone");
    }),
  );
  // a name in the words that is missing from the tells would be a clue the checker cannot see
  c.messages.forEach((m, i) => names.forEach((n) => m.text.includes(n) && !m.tells.some(([k, x]) => k === "names" && x === n) && fail(c, "message " + (i + 1) + " mentions " + n + " without a tell")));

  if (!holds(c, c.answer)) fail(c, "the stored answer breaks a rule");
  const found = solve(c);
  if (found.length !== 1) fail(c, found.length + " answers");
  else if (found[0].join() !== c.answer.join()) fail(c, "the stored answer is not the real one");

  const senders = Array(c.messages.length).fill(NOBODY);
  for (let f = forced(c, senders); f; f = forced(c, senders)) {
    if (c.answer[f.message] !== f.person) fail(c, "a forced step is wrong");
    senders[f.message] = f.person;
  }
  if (senders.includes(NOBODY)) fail(c, "cannot be finished without guessing");
  console.log((bad ? "     " : "ok   ") + c.id + ": 1 answer, " + c.messages.length + " messages, the leak is " + c.people[leakOf(c, c.answer)].name);
}
process.exit(bad ? 1 : 0);
