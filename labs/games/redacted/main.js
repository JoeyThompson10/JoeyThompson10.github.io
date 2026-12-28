import { CASES } from "./data.js?v=1";
import { KINDS, STOPS, says, writerOf } from "./rules.js?v=1";
import { $, el, keep, lastCase, say, showCases } from "../kit.js?v=1";

const store = keep("redacted");

// How each stop is written. {who}, {where} and {what} become black bars.
const STOP_LINES = [
  "First I met {who} in the {where} and handed over the {what}.",
  "Next I found {who} in the {where} and left the {what} there.",
  "After that, {who} was waiting in the {where} for the {what}.",
  "Last of all I saw {who} in the {where} and gave up the {what}.",
];
const NOUN = { who: "a person", where: "a room", what: "a thing" };
const LABEL = { who: "People", where: "Rooms", what: "Things" };
const ORD = ["first", "second", "third", "last"];
const SMUDGE = 7; // the signature bar's length says nothing

let at = 0;
let c = null;
let fill = null; // { who: [4], where: [4], what: [4], sign: name or null }
let hand = null; // [kind, word]

const START = "Pick a word, then tap the black bar it belongs under.";
const empty = () => ({ who: Array(STOPS).fill(null), where: Array(STOPS).fill(null), what: Array(STOPS).fill(null), sign: null });
const writer = () => writerOf(c.answer, c);
const used = (kind, word) => fill[kind].includes(word) || (kind === "who" && fill.sign === word);
const stopsRight = () => KINDS.every((k) => fill[k].every((w, i) => w === c.answer[k][i]));
const done = () => stopsRight() && fill.sign === writer();

function open(n) {
  at = n;
  c = CASES[at];
  const saved = store.get("case:" + c.id);
  fill = saved && KINDS.every((k) => Array.isArray(saved[k]) && saved[k].length === STOPS) ? saved : empty();
  hand = null;
  store.set("at", at);
  showCases(CASES, at, store, open);
  build();
  say(done() ? verdict() : START);
}

const bar = (kind, i) => '<button type="button" class="bar" data-kind="' + kind + '" data-i="' + i + '"></button>';

function build() {
  let html = "<p>" + c.opens + "</p>";
  STOP_LINES.forEach((line, i) => {
    html += '<p class="stop">' + line.replace(/\{(\w+)\}/g, (_, kind) => bar(kind, i)) + "</p>";
  });
  html += "<ul>" + c.lines.map((l) => "<li>" + says(l) + "</li>").join("") + "</ul>";
  html += "<p>Four of the five names belong under those bars. The fifth is mine.</p>";
  html += '<p class="sign">' + bar("sign", 0) + "</p>";
  $("letter").innerHTML = html;
  $("letter").querySelectorAll(".bar").forEach((b) => (b.onclick = () => tap(b.dataset.kind, Number(b.dataset.i))));

  $("bank").replaceChildren(
    ...KINDS.map((kind) => {
      const row = el("div", "row", '<span class="label">' + LABEL[kind] + "</span>");
      for (const word of c.words[kind]) {
        const b = el("button", "", word);
        b.type = "button";
        b.dataset.kind = kind;
        b.dataset.word = word;
        b.onclick = () => {
          hand = [kind, word];
          paint();
        };
        row.appendChild(b);
      }
      return row;
    }),
  );
  paint();
}

function paint() {
  $("letter").querySelectorAll(".bar").forEach((b) => {
    const kind = b.dataset.kind;
    const i = Number(b.dataset.i);
    const word = kind === "sign" ? fill.sign : fill[kind][i];
    const length = kind === "sign" ? SMUDGE : c.answer[kind][i].length;
    b.style.width = Math.max(length, word ? word.length : 0) + 0.8 + "ch";
    b.textContent = word || "";
    b.classList.toggle("full", !!word);
    b.setAttribute(
      "aria-label",
      kind === "sign"
        ? "The signature, smudged. " + (word || "Empty")
        : "Blacked out: " + NOUN[kind] + ", " + length + " letters, at the " + ORD[i] + " stop. " + (word || "Empty"),
    );
  });
  $("bank").querySelectorAll("button").forEach((b) => {
    const { kind, word } = b.dataset;
    b.setAttribute("aria-pressed", !!hand && hand[0] === kind && hand[1] === word);
    b.classList.toggle("used", used(kind, word));
  });
}

function lift(kind, word) {
  const i = fill[kind].indexOf(word);
  if (i >= 0) fill[kind][i] = null;
  if (kind === "who" && fill.sign === word) fill.sign = null;
}

function tap(kind, i) {
  const now = kind === "sign" ? fill.sign : fill[kind][i];
  if (!hand) {
    if (!now) return say("Pick a word from the list first.");
    lift(kind === "sign" ? "who" : kind, now);
    return changed();
  }
  const [hk, word] = hand;
  const wants = kind === "sign" ? "who" : kind;
  if (hk !== wants) return say("That bar hides " + NOUN[wants] + ". " + word + " is " + NOUN[hk] + ".");
  if (now === word) {
    lift(hk, word);
    return changed();
  }
  if (kind !== "sign") {
    const length = c.answer[kind][i].length;
    if (word.length !== length) return say(word + " has " + word.length + " letters. That bar covers " + length + ".");
  }
  lift(hk, word);
  if (kind === "sign") fill.sign = word;
  else fill[kind][i] = word;
  const next = c.words[hk].find((w) => !used(hk, w));
  hand = next ? [hk, next] : null;
  changed();
}

function verdict() {
  return "Case closed. " + writer() + " is the one name that belongs under no bar. " + writer() + " wrote it.";
}

function changed() {
  store.set("case:" + c.id, fill);
  if (done()) {
    store.set("done:" + c.id, true);
    showCases(CASES, at, store, open);
    paint();
    return say(verdict());
  }
  paint();
  if (stopsRight() && !fill.sign) say("Every bar is right. Now sign it: whose name is left over?");
  else say("");
}

// Every bar in reading order, with what is in it and what should be.
function bars() {
  const out = [];
  for (let i = 0; i < STOPS; i++) for (const k of KINDS) out.push({ kind: k, i, has: fill[k][i], want: c.answer[k][i] });
  out.push({ kind: "sign", i: 0, has: fill.sign, want: writer() });
  return out;
}

function check() {
  if (done()) return say(verdict());
  const all = bars();
  const off = all.filter((b) => b.has && b.has !== b.want).length;
  const left = all.filter((b) => !b.has).length;
  if (off) say(off + (off === 1 ? " bar has" : " bars have") + " the wrong word under it.");
  else say("Right so far. " + left + (left === 1 ? " bar" : " bars") + " to go.");
}

function hint() {
  if (done()) return say(verdict());
  const b = bars().find((x) => x.has !== x.want);
  const kind = b.kind === "sign" ? "who" : b.kind;
  lift(kind, b.want);
  if (b.kind === "sign") fill.sign = b.want;
  else fill[b.kind][b.i] = b.want;
  hand = null;
  changed();
  if (!done()) say(b.kind === "sign" ? "The letter is signed " + b.want + "." : "At the " + ORD[b.i] + " stop, the " + (b.kind === "who" ? "person" : b.kind === "where" ? "room" : "thing") + " is " + (b.kind === "who" ? "" : "the ") + b.want + ".");
}

$("check").onclick = check;
$("hint").onclick = hint;
$("clear").onclick = () => {
  fill = empty();
  hand = null;
  store.set("case:" + c.id, fill);
  paint();
  say("Cleared. " + START);
};

open(lastCase(CASES, store));
