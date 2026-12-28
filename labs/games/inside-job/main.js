import { CASES } from "./data.js?v=1";
import { legal, liars, missed, name, next, says } from "./rules.js?v=1";
import { $, el, keep, lastCase, say, showCases, svg } from "../kit.js?v=1";

const store = keep("inside-job");

const GEMS = {
  ruby: '<path d="M12 3l8 9-8 9-8-9z"/>',
  emerald: '<path d="M8 4h8l4 4v8l-4 4H8l-4-4V8z"/>',
  sapphire: '<circle cx="12" cy="12" r="8.5"/><path d="M8 10q4-4 8 0" fill="none"/>',
  pearl: '<circle cx="12" cy="12" r="6"/>',
};
const gemArt = (kind) => svg(GEMS[kind], 'class="gem-' + kind + '"');

let at = 0;
let m = null; // the museum
let route = [];

const START = "The route starts at IN. Tap the next room.";
const done = () => route[route.length - 1] === m.out;
const solved = () => route.join() === m.answer.join();

function open(n) {
  at = n;
  m = CASES[at];
  const saved = store.get("case:" + m.id);
  route = Array.isArray(saved) && saved[0] === m.in ? saved : [m.in];
  store.set("at", at);
  showCases(CASES, at, store, open);
  build();
  report(true);
}

function build() {
  const { w, h } = m;
  $("legend").replaceChildren(...m.gems.map((g) => el("li", "", gemArt(g.kind) + g.kind)));

  const grid = $("museum");
  grid.style.gridTemplateColumns = "1.6rem repeat(" + w + ", minmax(0, 1fr))";
  const kids = [el("span", "head", "")];
  for (let k = 0; k < w; k++) kids.push(el("span", "head", String(k + 1)));
  for (let r = 0; r < h; r++) {
    kids.push(el("span", "head", "ABCDEFGH"[r]));
    for (let k = 0; k < w; k++) {
      const i = r * w + k;
      const b = el("button");
      b.type = "button";
      b.id = "room" + i;
      b.onclick = () => tap(i);
      kids.push(b);
    }
  }
  grid.replaceChildren(...kids);

  $("guards").replaceChildren(
    ...m.guards.map((g) => el("li", "", '<span class="grow"><strong>' + g.name + ":</strong> " + says(g.claim, m) + '</span><span class="mark"></span>')),
  );
  paint();
}

function paint() {
  const { w, h } = m;
  for (let i = 0; i < w * h; i++) {
    const b = $("room" + i);
    const p = route.indexOf(i);
    const gem = m.gems.find((g) => g.cell === i);
    let inner = "";
    if (p >= 0) {
      for (const j of [p - 1, p + 1]) {
        if (j < 0 || j >= route.length) continue;
        const d = route[j] - i;
        inner += '<span class="seg ' + (d === -w ? "n" : d === w ? "s" : d === -1 ? "w" : "e") + '"></span>';
      }
    }
    if (i === m.in) inner += '<span class="door">IN</span>';
    if (i === m.out) inner += '<span class="door">OUT</span>';
    if (gem) inner += gemArt(gem.kind);
    b.innerHTML = inner;
    b.className = (p >= 0 ? "on" : "") + (p === route.length - 1 ? " end" : "");
    b.setAttribute(
      "aria-label",
      "Room " + name(i, w) + (i === m.in ? ", the IN door" : "") + (i === m.out ? ", the OUT door" : "") + (gem ? ", " + gem.kind : "") + (p >= 0 ? ", stop " + (p + 1) + " on the route" : ""),
    );
  }
  const lying = done() ? liars(route, m) : null;
  [...$("guards").children].forEach((li, i) => {
    const mark = li.querySelector(".mark");
    mark.textContent = lying ? (lying.includes(i) ? "lying" : "true") : "";
    mark.className = "mark " + (lying ? (lying.includes(i) ? "bad" : "ok") : "");
  });
}

function tap(i) {
  const p = route.indexOf(i);
  const end = route[route.length - 1];
  if (p >= 0) route = route.slice(0, p + 1);
  else if (done()) return say("The route already ends at OUT. Tap a room on it to go back.");
  else if (next(end, i, m.w)) route.push(i);
  else return say("That room isn't next to " + name(end, m.w) + ", where the route ends now.");
  changed();
}

function changed() {
  store.set("case:" + m.id, route);
  if (solved()) {
    store.set("done:" + m.id, true);
    showCases(CASES, at, store, open);
  }
  paint();
  report(false);
}

// What to tell the player about the route as it stands.
function report(first) {
  if (!done()) return say(first && route.length === 1 ? START : "");
  if (!legal(route, m)) return say("");
  const left = missed(route, m);
  if (left.length) return say("That route leaves the " + left.map((g) => g.kind).join(" and the ") + " behind. The thief took every gem.");
  const lying = liars(route, m);
  if (lying.length === 0) return say("On that route every guard is telling the truth. One of them isn't.");
  if (lying.length > 1) return say("On that route " + lying.length + " guards are lying. Only one is.");
  const who = m.guards[lying[0]].name;
  say("Case closed. Only " + who + "'s story breaks. " + who + " was in on it.");
}

const goodUpTo = () => {
  let n = 0;
  while (n < route.length && route[n] === m.answer[n]) n++;
  return n;
};

function check() {
  if (done()) return report(false);
  const n = goodUpTo();
  if (n < route.length) say("The route goes wrong after " + name(route[n - 1], m.w) + ".");
  else say("Right so far. " + (m.answer.length - n) + " rooms to go.");
}

function hint() {
  if (solved()) return report(false);
  const n = goodUpTo();
  if (n < route.length) {
    const from = name(route[n - 1], m.w);
    route = route.slice(0, n);
    changed();
    return say("The route went wrong after " + from + ", so I've cut it back to there.");
  }
  route.push(m.answer[n]);
  changed();
  if (!solved()) say("From " + name(route[n - 1], m.w) + " the thief went to " + name(route[n], m.w) + ".");
}

$("check").onclick = check;
$("hint").onclick = hint;
$("clear").onclick = () => {
  route = [m.in];
  store.set("case:" + m.id, route);
  paint();
  say("Cleared. " + START);
};

open(lastCase(CASES, store));
