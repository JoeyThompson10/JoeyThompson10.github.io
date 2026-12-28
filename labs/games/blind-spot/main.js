import { CASES } from "./data.js?v=1";
import { CAR, CLEAR, UNKNOWN, forced, name, read } from "./rules.js?v=1";
import { $, el, keep, lastCase, say, showCases, svg } from "../kit.js?v=1";

const store = keep("blind-spot");
const CAR_ART = svg('<path d="M3 15l2-6h14l2 6v3H3z"/><path d="M6.5 9l1-3h9l1 3"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="16.5" cy="18" r="1.5"/>');

let at = 0;
let deck = null;
let info = null;
let marks = [];
let lit = -1; // the camera whose view is being shown

const START = "Tap a space once for a car, twice to mark it empty.";

function open(n) {
  at = n;
  deck = CASES[at];
  info = read(deck);
  const saved = store.get("case:" + deck.id);
  marks = Array.isArray(saved) && saved.length === deck.map.length ? saved : Array(deck.map.length).fill(UNKNOWN);
  lit = -1;
  store.set("at", at);
  showCases(CASES, at, store, open);
  build();
  say(solved() ? verdict() : START);
}

function build() {
  const { w, h, map } = deck;
  const grid = $("deck");
  grid.style.gridTemplateColumns = "2.6rem repeat(" + w + ", minmax(0, 1fr))";
  const kids = [el("span", "head", "")];
  for (let k = 0; k < w; k++) kids.push(el("span", "head", String(k + 1)));
  for (let r = 0; r < h; r++) {
    const label = el("span", "aisle", "<b>" + deck.rows[r] + "</b>" + "ABCDEFGH"[r]);
    label.id = "aisle" + r;
    kids.push(label);
    for (let k = 0; k < w; k++) {
      const i = r * w + k;
      const ch = map[i];
      if (ch === "#") {
        kids.push(el("span", "pillar"));
      } else if (ch === ".") {
        const b = el("button", "space" + (info.blind.includes(i) ? " blind" : ""));
        b.type = "button";
        b.id = "sq" + i;
        b.onclick = () => {
          marks[i] = (marks[i] + 1) % 3;
          changed();
        };
        kids.push(b);
      } else {
        const b = el("button", "cam", ch);
        b.type = "button";
        b.id = "sq" + i;
        b.onclick = () => {
          lit = lit === i ? -1 : i;
          paint();
        };
        kids.push(b);
      }
    }
  }
  grid.replaceChildren(...kids);
  paint();
}

function paint() {
  const { w } = deck;
  const done = solved();
  const view = lit < 0 ? [] : info.facts.find((f) => f.kind === "camera" && f.at === lit).cells;
  for (const i of info.spaces) {
    const b = $("sq" + i);
    const m = marks[i];
    b.innerHTML = m === CAR ? CAR_ART : m === CLEAR ? '<span class="dot"></span>' : "";
    b.classList.toggle("lit", view.includes(i));
    b.classList.toggle("getaway", done && m === CAR && info.blind.includes(i));
    b.setAttribute(
      "aria-label",
      "Space " + name(i, w) + (info.blind.includes(i) ? ", blind spot" : "") + ", " + (m === CAR ? "car" : m === CLEAR ? "marked empty" : "not decided"),
    );
  }
  for (const f of info.facts) {
    const cars = f.cells.filter((c) => marks[c] === CAR).length;
    const state = cars > f.n ? "over" : cars === f.n && !f.cells.some((c) => marks[c] === UNKNOWN) ? "done" : "";
    if (f.kind === "camera") {
      const b = $("sq" + f.at);
      b.className = "cam " + state + (lit === f.at ? " lit" : "");
      b.setAttribute("aria-label", "Camera at " + name(f.at, w) + ", sees " + f.n + (f.n === 1 ? " car" : " cars") + ". " + cars + " placed in its view. Tap to show what it sees.");
      b.setAttribute("aria-pressed", lit === f.at);
    } else if (f.kind === "aisle") {
      const a = $("aisle" + f.at);
      a.className = "aisle " + state;
      a.setAttribute("aria-label", "Aisle " + "ABCDEFGH"[f.at] + ", " + f.n + (f.n === 1 ? " car" : " cars"));
    }
  }
}

const isCar = (i) => deck.answer.includes(i);
const solved = () => info.spaces.every((i) => (marks[i] === CAR) === isCar(i));
const wrong = () => info.spaces.filter((i) => (marks[i] === CAR && !isCar(i)) || (marks[i] === CLEAR && isCar(i)));

function verdict() {
  const getaway = deck.answer.find((i) => info.blind.includes(i));
  return "Case closed. The car in " + name(getaway, deck.w) + " is the only one no camera can see. That's the getaway car.";
}

function changed() {
  store.set("case:" + deck.id, marks);
  if (solved()) {
    store.set("done:" + deck.id, true);
    showCases(CASES, at, store, open);
    paint();
    say(verdict());
  } else {
    paint();
    say("");
  }
}

function check() {
  if (solved()) return say(verdict());
  const n = wrong().length;
  const left = deck.answer.filter((i) => marks[i] !== CAR).length;
  if (n) say(n + (n === 1 ? " space is" : " spaces are") + " marked wrong.");
  else say("Right so far. " + left + (left === 1 ? " car" : " cars") + " still to find.");
}

function hint() {
  if (solved()) return say(verdict());
  const off = wrong();
  if (off.length) {
    marks[off[0]] = UNKNOWN;
    changed();
    return say(name(off[0], deck.w) + " was marked wrong, so I've wiped it. Try Hint again.");
  }
  const f = forced(deck, marks);
  if (!f) return check();
  marks[f.cell] = f.mark;
  changed();
  if (!solved()) say(f.why);
}

$("check").onclick = check;
$("hint").onclick = hint;
$("clear").onclick = () => {
  marks = Array(deck.map.length).fill(UNKNOWN);
  store.set("case:" + deck.id, marks);
  paint();
  say("Cleared. " + START);
};

open(lastCase(CASES, store));
