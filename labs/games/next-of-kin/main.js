import { CASES } from "./data.js?v=1";
import { finished, group, places, says, tells, whereabouts } from "./rules.js?v=1";
import { $, el, keep, lastCase, say, showCases } from "../kit.js?v=1";

const store = keep("next-of-kin");

let at = 0;
let c = null;
let list = []; // every place on the tree
let seats = []; // the name in each empty place, or null
let hand = null; // the name being placed

const START = "Pick a name, then tap a place on the tree.";
const done = () => finished(c, seats);
const outsider = () => c.names.find((n) => !c.answer.includes(n));
const placeOfSeat = (s) => list.findIndex((p) => p.seat === s);

function open(n) {
  at = n;
  c = CASES[at];
  list = places(c.tree);
  const free = list.filter((p) => p.seat >= 0).length;
  const saved = store.get("case:" + c.id);
  seats = Array.isArray(saved) && saved.length === free ? saved : Array(free).fill(null);
  hand = c.names.find((x) => !seats.includes(x)) || c.names[0];
  store.set("at", at);
  showCases(CASES, at, store, open);
  build();
  say(done() ? verdict() : START);
}

function build() {
  const box = (x, marriedIn) => {
    if (typeof x === "string") return '<span class="printed">' + x + "</span>";
    return '<button type="button" class="place' + (marriedIn ? " in" : "") + '" id="seat' + x + '"></button>';
  };
  const branch = (node) =>
    "<li>" +
    '<div class="pair">' + box(node.who, false) + (node.partner !== undefined ? '<span class="tie"></span>' + box(node.partner, true) : "") + "</div>" +
    (node.kids ? "<ul>" + node.kids.map(branch).join("") + "</ul>" : "") +
    "</li>";
  $("tree").innerHTML = "<ul>" + branch(c.tree) + "</ul>";
  seats.forEach((_, s) => ($("seat" + s).onclick = () => tap(s)));

  $("names").replaceChildren(
    ...c.names.map((name) => {
      const b = el("button", "", name);
      b.type = "button";
      b.onclick = () => {
        hand = name;
        paint();
      };
      return b;
    }),
  );

  $("gossip").replaceChildren(...c.gossip.map((g) => el("li", "", '<span class="grow">' + says(g) + '</span><span class="mark"></span>')));
  paint();
}

function describe(s) {
  const p = list[placeOfSeat(s)];
  const nameAt = (i) => list[i].printed || seats[list[i].seat] || "an empty place";
  let text = "Generation " + (p.row + 1);
  if (p.marriedIn) text += ", married to " + nameAt(p.partner);
  else if (p.parents.length) text += ", child of " + p.parents.map(nameAt).join(" and ");
  return text + ". " + (seats[s] ? seats[s] : "Empty");
}

function paint() {
  const full = seats.every(Boolean);
  const won = done();
  seats.forEach((name, s) => {
    const b = $("seat" + s);
    b.textContent = name || "";
    b.classList.toggle("full", !!name);
    b.setAttribute("aria-label", describe(s));
  });
  [...$("names").children].forEach((b, i) => {
    const name = c.names[i];
    b.setAttribute("aria-pressed", name === hand);
    b.className = won && !seats.includes(name) ? "out" : seats.includes(name) ? "used" : "";
    b.setAttribute("aria-label", name + (seats.includes(name) ? ", on the tree" : ", not placed"));
  });
  const where = whereabouts(list, seats);
  [...$("gossip").children].forEach((li, i) => {
    const mark = li.querySelector(".mark");
    const ok = tells(c.gossip[i], list, where);
    mark.textContent = full ? (ok ? "\u2713" : "\u2717") : "";
    mark.className = "mark " + (full ? (ok ? "ok" : "bad") : "");
    mark.setAttribute("aria-label", full ? (ok ? "true" : "not true on this tree") : "");
  });
}

function tap(s) {
  if (seats[s] === hand) {
    seats[s] = null;
  } else {
    const was = seats.indexOf(hand);
    if (was >= 0) seats[was] = null;
    seats[s] = hand;
    const next = c.names.find((x) => !seats.includes(x));
    if (next && seats.filter(Boolean).length < seats.length) hand = next;
  }
  changed();
}

function verdict() {
  const who = outsider();
  return "Case closed. Everyone has a place on the tree except " + who + ". " + who + " isn't family.";
}

function changed() {
  store.set("case:" + c.id, seats);
  if (done()) {
    store.set("done:" + c.id, true);
    showCases(CASES, at, store, open);
    paint();
    return say(verdict());
  }
  paint();
  if (seats.every(Boolean)) {
    const where = whereabouts(list, seats);
    const off = c.gossip.filter((g) => !tells(g, list, where)).length;
    say("The tree is full, but " + off + (off === 1 ? " line of gossip doesn't" : " lines of gossip don't") + " fit it.");
  } else say("");
}

// A name is in the right place if its place is as good as the one in the stored answer.
const rightPlace = (name, s) => c.answer.includes(name) && group(list, placeOfSeat(s)) === group(list, placeOfSeat(c.answer.indexOf(name)));
const wrong = () => seats.flatMap((name, s) => (name && !rightPlace(name, s) ? [s] : []));

function check() {
  if (done()) return say(verdict());
  const off = wrong().length;
  const empty = seats.filter((x) => !x).length;
  if (off) say(off + (off === 1 ? " name is" : " names are") + " in the wrong place.");
  else say("Right so far. " + empty + (empty === 1 ? " place" : " places") + " still empty.");
}

function hint() {
  if (done()) return say(verdict());
  const off = wrong();
  if (off.length) {
    const name = seats[off[0]];
    seats[off[0]] = null;
    hand = name;
    changed();
    return say(name + " doesn't go there, so I've taken " + name + " off the tree.");
  }
  const name = c.answer.find((x) => !seats.includes(x));
  const home = c.answer.indexOf(name);
  const want = group(list, placeOfSeat(home));
  const s = seats[home] ? seats.findIndex((x, i) => !x && group(list, placeOfSeat(i)) === want) : home;
  seats[s] = name;
  hand = c.names.find((x) => !seats.includes(x)) || name;
  changed();
  if (!done()) say("I've put " + name + " on the tree.");
}

$("check").onclick = check;
$("hint").onclick = hint;
$("clear").onclick = () => {
  seats = seats.map(() => null);
  hand = c.names[0];
  store.set("case:" + c.id, seats);
  paint();
  say("Cleared. " + START);
};

open(lastCase(CASES, store));
