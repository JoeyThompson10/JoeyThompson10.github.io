// Proves every case in data.js has exactly one answer: one way to fill the bars that fits their
// lengths and keeps every line of the letter true, and so one writer.
// Run from the repo root:  node labs/games/redacted/check.mjs

import { CASES } from "./data.js";
import { KINDS, STOPS, fitsBars, says, solve, tells, writerOf } from "./rules.js";

let bad = 0;
const fail = (c, why) => {
  bad++;
  console.error("FAIL " + c.id + ": " + why);
};

for (const c of CASES) {
  c.lines.forEach(says);
  for (const k of KINDS) {
    if (c.answer[k].length !== STOPS || c.answer[k].some((w) => !c.words[k].includes(w))) fail(c, "the stored " + k + " words are not from the word list");
    if (new Set(c.words[k]).size !== c.words[k].length) fail(c, "a word is listed twice");
  }
  if (c.words.who.length !== STOPS + 1) fail(c, "needs exactly five people");
  if (!c.lines.every((l) => tells(l, c.answer))) fail(c, "the stored answer breaks a line of the letter");
  const found = solve(c);
  if (found.length !== 1) fail(c, found.length + " answers");
  else if (JSON.stringify(found[0]) !== JSON.stringify(c.answer)) fail(c, "the stored answer is not the real one");
  const writer = writerOf(c.answer, c);
  const loose = solve({ ...c, lines: [] }).length;
  const twins = c.words.who.filter((p) => p !== writer && p.length === writer.length).length;
  if (!twins) fail(c, "the bar lengths alone give the writer away");
  console.log((bad ? "     " : "ok   ") + c.id + ": 1 answer (" + loose + " fit the bars before reading a line), " + c.lines.length + " lines, written by " + writer);
}
process.exit(bad ? 1 : 0);
