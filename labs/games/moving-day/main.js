import { CASES } from "./data.js?v=2";
import { finished, keeps, says, sits } from "./rules.js?v=1";
import { $, el, keep, lastCase, say, showCases } from "../kit.js?v=1";

const store = keep("moving-day");

let at = 0;
let flat = null;
let hand = 0; // the piece being laid
let laid = []; // which piece covers each square, -1 for none

const START = "Pick a piece, then tap squares to lay it down.";
const cellsOf = (n) => laid.flatMap((p, c) => (p === n ? [c] : []));
const roomName = (c) => flat.rooms[flat.plan[c]];

// The pieces that are down in their proper shape, as rules.js wants them.
function placed() {
  const out = {};
  flat.pieces.forEach((p, n) => {
    const cells = cellsOf(n);
    if (cells.length && sits(p, cells, flat)) out[p.id] = cells;
  });
  return out;
}

const done = () => finished(placed(), flat) && laid.every((p, c) => flat.plan[c] === "." || p >= 0);
const spare = () => flat.pieces.find((p) => !flat.answer[p.id]);
const rightRoom = (p, cells) => flat.answer[p.id] && flat.plan[cells[0]] === flat.plan[flat.answer[p.id][0]];

function open(n) {
  at = n;
  flat = CASES[at];
  const saved = store.get("case:" + flat.id);
  laid = Array.isArray(saved) && saved.length === flat.plan.length ? saved : Array(flat.plan.length).fill(-1);
  hand = 0;
  store.set("at", at);
  showCases(CASES, at, store, open);
  build();
  say(done() ? verdict() : START);
}

function build() {
  const { w, plan } = flat;
  const h = plan.length / w;
  const grid = $("flat");
  grid.style.gridTemplateColumns = "repeat(" + w + ", minmax(0, 1fr))";
  const firstOf = {};
  [...plan].forEach((ch, i) => ch !== "." && !(ch in firstOf) && (firstOf[ch] = i));
  const room = (r, k) => (r < 0 || r >= h || k < 0 || k >= w ? "." : plan[r * w + k]);

  grid.replaceChildren(
    ...[...plan].map((ch, i) => {
      if (ch === ".") return el("span", "void");
      const r = Math.floor(i / w);
      const k = i % w;
      const sides = { n: room(r - 1, k), e: room(r, k + 1), s: room(r + 1, k), w: room(r, k - 1) };
      const b = el("button");
      b.type = "button";
      b.id = "sq" + i;
      b.dataset.walls = Object.keys(sides).filter((d) => sides[d] !== ch).map((d) => "w" + d).join(" ");
      let extra = firstOf[ch] === i ? '<span class="room">' + flat.rooms[ch] + "</span>" : "";
      if (flat.windows.includes(i)) {
        const out = Object.keys(sides).find((d) => sides[d] === ".");
        if (out) extra += '<span class="win ' + out + '"></span>';
      }
      b.dataset.extra = extra;
      b.onclick = () => {
        laid[i] = laid[i] === hand ? -1 : hand;
        changed();
      };
      return b;
    }),
  );

  $("tray").replaceChildren(
    ...flat.pieces.map((p, n) => {
      const rows = Math.max(...p.shape.map((s) => s[0])) + 1;
      const cols = Math.max(...p.shape.map((s) => s[1])) + 1;
      let dots = "";
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) dots += '<i class="' + (p.shape.some((s) => s[0] === r && s[1] === k) ? "" : "off") + '"></i>';
      const b = el(
        "button",
        "",
        '<span class="swatch" style="background:var(--p' + n + ')">' + (n + 1) + "</span>" +
          "<span>" + p.name + '<span class="whose">' + p.owner + "'s</span></span>" +
          '<span class="shape" style="grid-template-columns:repeat(' + cols + ',8px)">' + dots + "</span>",
      );
      b.type = "button";
      b.onclick = () => {
        hand = n;
        paint();
      };
      return b;
    }),
  );

  $("windows").hidden = !flat.windows.length;
  $("demands").replaceChildren(
    ...flat.demands.map((d) => el("li", "", '<span class="grow"><strong>' + d.who + ":</strong> " + says(d.rule, flat) + '</span><span class="mark"></span>')),
  );
  paint();
}

function paint() {
  const { w } = flat;
  const down = placed();
  laid.forEach((p, i) => {
    const b = $("sq" + i);
    if (!b) return;
    b.className = b.dataset.walls + (p >= 0 ? " laid" : "");
    b.style.background = p >= 0 ? "var(--p" + p + ")" : "";
    b.innerHTML = b.dataset.extra + (p >= 0 ? p + 1 : "");
    b.setAttribute(
      "aria-label",
      roomName(i) + ", row " + (Math.floor(i / w) + 1) + ", column " + ((i % w) + 1) + (flat.windows.includes(i) ? ", by a window" : "") + ", " + (p >= 0 ? flat.pieces[p].name : "bare floor"),
    );
  });
  [...$("tray").children].forEach((b, n) => {
    const p = flat.pieces[n];
    const have = cellsOf(n).length;
    const sat = !!down[p.id];
    b.className = sat ? "sat" : "";
    b.setAttribute("aria-pressed", n === hand);
    b.setAttribute("aria-label", p.owner + "'s " + p.name + ", " + p.shape.length + (p.shape.length === 1 ? " square" : " squares") + ", " + (sat ? "in place in the " + roomName(down[p.id][0]) : have + " laid"));
  });
  [...$("demands").children].forEach((li, i) => {
    const ok = keeps(flat.demands[i].rule, down, flat);
    const mark = li.querySelector(".mark");
    mark.textContent = ok ? "\u2713" : "";
    mark.className = "mark " + (ok ? "ok" : "");
  });
}

function verdict() {
  const s = spare();
  return "Case closed. Everything fits except " + s.owner + "'s " + s.name + ". It's going to the curb.";
}

function changed() {
  store.set("case:" + flat.id, laid);
  if (done()) {
    store.set("done:" + flat.id, true);
    showCases(CASES, at, store, open);
    paint();
    say(verdict());
  } else {
    paint();
    say("");
  }
}

// Pieces that are down in their shape but in the wrong room, or should not be in the flat at all.
const misplaced = () => {
  const down = placed();
  return flat.pieces.filter((p) => down[p.id] && !rightRoom(p, down[p.id]));
};

function check() {
  if (done()) return say(verdict());
  const down = placed();
  const off = misplaced().length;
  const bare = laid.filter((p, c) => flat.plan[c] !== "." && p < 0).length;
  const broken = flat.demands.filter((d) => down[d.rule[1]] && (d.rule.length < 3 || !flat.pieces.some((p) => p.id === d.rule[2]) || down[d.rule[2]]) && !keeps(d.rule, down, flat)).length;
  if (off) say(off + (off === 1 ? " piece is" : " pieces are") + " in the wrong room, or shouldn't be in the apartment at all.");
  else if (broken) say("Every piece that's down is in the right room, but " + broken + (broken === 1 ? " demand is" : " demands are") + " broken. Try moving things around inside their rooms.");
  else {
    const n = Object.keys(down).length;
    say("Right so far. " + n + (n === 1 ? " piece" : " pieces") + " down, " + bare + (bare === 1 ? " square" : " squares") + " of floor still bare.");
  }
}

function lay(p) {
  const n = flat.pieces.indexOf(p);
  laid = laid.map((x) => (x === n ? -1 : x));
  flat.answer[p.id].forEach((c) => (laid[c] = n));
}

function hint() {
  if (done()) return say(verdict());
  const down = placed();
  const s = spare();
  const n = flat.pieces.indexOf(s);
  if (laid.includes(n)) {
    laid = laid.map((x) => (x === n ? -1 : x));
    changed();
    return say(s.owner + "'s " + s.name + " is the piece that doesn't fit. I've taken it out.");
  }
  const next = flat.pieces.find((p) => flat.answer[p.id] && !(down[p.id] && rightRoom(p, down[p.id])));
  if (!next) {
    flat.pieces.forEach((p) => flat.answer[p.id] && lay(p));
    changed();
    return done() ? undefined : say("");
  }
  // Put it where the stored answer has it, and line up its roommates there too so nothing overlaps.
  const letter = flat.plan[flat.answer[next.id][0]];
  flat.pieces.forEach((p) => {
    if (p === next) return;
    if (down[p.id] && rightRoom(p, down[p.id]) && flat.plan[down[p.id][0]] === letter) lay(p);
  });
  lay(next);
  // anything else still lying across those squares is in the way
  const keepers = new Set(flat.pieces.filter((p) => flat.answer[p.id] && flat.plan[flat.answer[p.id][0]] === letter).map((p) => flat.pieces.indexOf(p)));
  laid = laid.map((x, c) => (flat.plan[c] === letter && x >= 0 && !(keepers.has(x) && flat.answer[flat.pieces[x].id].includes(c)) ? -1 : x));
  changed();
  if (!done()) say("The " + next.name + " goes in the " + flat.rooms[letter] + ".");
}

$("check").onclick = check;
$("hint").onclick = hint;
$("clear").onclick = () => {
  laid = Array(flat.plan.length).fill(-1);
  store.set("case:" + flat.id, laid);
  paint();
  say("Cleared. " + START);
};

open(lastCase(CASES, store));
