import { CASES, HEIRS } from "./data.js?v=1";
import { CELLS, FEATURES, SIZE, connected, passes, says } from "./rules.js?v=1";

const ART = {
  h: '<path d="M7 4h10l4 6-9 10L3 10z"/><path d="M3 10h18M10 4l-2 6 4 10 4-10-2-6"/>',
  t: '<path d="M12 3l5 7h-3l5 7H5l5-7H7z"/><path d="M12 17v4"/>',
  p: '<ellipse cx="12" cy="13" rx="9" ry="5"/><path d="M8 13q2-2 4 0t4 0"/>',
  c: '<path d="M12 2v5M10 4h4M6 21v-9l6-5 6 5v9z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
  g: '<path d="M4 21V10l8-6 8 6v11zM4 14h16M12 4v17"/>',
};

const icon = (f) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  ART[f] +
  "</svg>";

const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html) n.innerHTML = html;
  return n;
};

// Saved on this device only. If the browser refuses, the game still plays; it just forgets.
const store = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem("ill-will:" + key));
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem("ill-will:" + key, JSON.stringify(value));
    } catch {
      /* private mode or full storage */
    }
  },
};

let at = 0; // which case
let hand = 0; // which heir is being handed land
let land = []; // who holds each square, -1 for nobody

const now = () => CASES[at];
const held = (heir) => land.flatMap((o, c) => (o === heir ? [c] : []));

function open(n) {
  at = n;
  hand = 0;
  const saved = store.get("case:" + now().id);
  land = Array.isArray(saved) && saved.length === CELLS ? saved : Array(CELLS).fill(-1);
  store.set("at", at);
  build();
  say(solved() ? verdict() : "Pick an heir, then tap squares to hand them land.");
}

function build() {
  const c = now();

  const cases = $("cases");
  cases.replaceChildren(
    ...CASES.map((k, i) => {
      const b = el("button");
      b.textContent = "Case " + (i + 1) + (store.get("done:" + k.id) ? " \u2713" : "");
      b.setAttribute("aria-pressed", i === at);
      b.onclick = () => open(i);
      return b;
    }),
  );

  $("title").textContent = "Case " + (at + 1) + ": " + c.title;
  $("story").textContent = c.story;

  const seen = [...new Set(c.map)].filter((f) => f !== ".");
  $("legend").replaceChildren(
    ...Object.keys(FEATURES)
      .filter((f) => seen.includes(f))
      .map((f) => el("li", "", icon(f) + FEATURES[f].one)),
  );

  $("board").replaceChildren(
    ...[...c.map].map((f, i) => {
      const b = el("button", "", (f === "." ? "" : icon(f)) + '<span class="who" aria-hidden="true"></span>');
      b.onclick = () => {
        land[i] = land[i] === hand ? -1 : hand;
        changed();
      };
      return b;
    }),
  );

  $("heirs").replaceChildren(
    ...HEIRS.map((name, h) => {
      const b = el(
        "button",
        "",
        '<span class="swatch o' + h + '" aria-hidden="true">' + name[0] + "</span>" +
          '<span class="clause"><strong>' + name + "</strong> " + says(c.will[h]) + "</span>" +
          '<span class="tally"></span>',
      );
      b.onclick = () => {
        hand = h;
        paint();
      };
      return b;
    }),
  );

  paint();
}

function paint() {
  const c = now();
  const cells = $("board").children;
  for (let i = 0; i < CELLS; i++) {
    const b = cells[i];
    const o = land[i];
    const r = Math.floor(i / SIZE);
    const k = i % SIZE;
    b.className =
      (o < 0 ? "" : "o" + o) +
      (k < SIZE - 1 && land[i + 1] !== o ? " wall-r" : "") +
      (r < SIZE - 1 && land[i + SIZE] !== o ? " wall-b" : "");
    b.querySelector(".who").textContent = o < 0 ? "" : HEIRS[o][0];
    const what = c.map[i] === "." ? "open land" : FEATURES[c.map[i]].one;
    b.setAttribute("aria-label", "Row " + (r + 1) + ", column " + (k + 1) + ", " + what + ", " + (o < 0 ? "nobody's yet" : HEIRS[o] + "'s"));
  }
  const cards = $("heirs").children;
  HEIRS.forEach((name, h) => {
    const mine = held(h);
    const whole = mine.length === SIZE && connected(mine);
    const kept = whole && passes(c.will[h], mine, c.map);
    cards[h].setAttribute("aria-pressed", h === hand);
    cards[h].querySelector(".tally").textContent = kept ? "\u2713" : mine.length + "/" + SIZE;
    cards[h].querySelector(".tally").setAttribute("aria-label", kept ? "clause kept" : mine.length + " of " + SIZE + " squares");
  });
}

const solved = () => land.every((o, i) => o === Number(now().answer[i]));

function verdict() {
  const c = now();
  const forger = HEIRS.findIndex((_, h) => held(h).filter((i) => c.map[i] === "h").length === 2);
  return "Case closed. " + HEIRS[forger] + " walked off with two heirlooms, so " + HEIRS[forger] + " forged the will.";
}

function say(text) {
  $("status").textContent = text;
}

function changed() {
  store.set("case:" + now().id, land);
  paint();
  if (solved()) {
    store.set("done:" + now().id, true);
    build();
    say(verdict());
  } else if (!land.includes(-1)) {
    check();
  } else {
    say("");
  }
}

function check() {
  if (solved()) return say(verdict());
  const wrong = land.filter((o, i) => o >= 0 && o !== Number(now().answer[i])).length;
  const left = land.filter((o) => o < 0).length;
  if (wrong) say(wrong + (wrong === 1 ? " square is" : " squares are") + " with the wrong heir.");
  else say("Right so far. " + left + (left === 1 ? " square" : " squares") + " to go.");
}

function hint() {
  const c = now();
  const i = c.hints.find((x) => land[x] !== Number(c.answer[x]));
  if (i === undefined) return check();
  land[i] = Number(c.answer[i]);
  changed();
  if (!solved()) say("Row " + (Math.floor(i / SIZE) + 1) + ", column " + ((i % SIZE) + 1) + " goes to " + HEIRS[land[i]] + ".");
}

$("check").onclick = check;
$("hint").onclick = hint;
$("clear").onclick = () => {
  land = Array(CELLS).fill(-1);
  store.set("case:" + now().id, land);
  paint();
  say("Cleared. Pick an heir, then tap squares.");
};

const last = store.get("at");
open(Number.isInteger(last) && last >= 0 && last < CASES.length ? last : 0);
