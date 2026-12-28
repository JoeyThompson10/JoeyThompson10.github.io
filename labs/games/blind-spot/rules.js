// The rules of Blind Spot, read by both the page and the checking script.
//
// A deck is a grid of parking spaces. In the map:
//   .      a space a car could be in
//   #      a pillar, which blocks every camera's view
//   0-9    a camera on a pillar, and how many cars it can see
// A camera looks along its row and its column, both ways, until a pillar, another camera or the outer wall.
// Cars do not hide other cars. `rows` is the gate counter for each aisle: how many cars are parked in it.
// Exactly one car is in a space no camera can see.

export const UNKNOWN = 0;
export const CAR = 1;
export const CLEAR = 2;

export const name = (i, w) => "ABCDEFGH"[Math.floor(i / w)] + ((i % w) + 1);

export function read(deck) {
  const { w, h, map } = deck;
  const open = (i) => map[i] === ".";
  const spaces = [...map].flatMap((ch, i) => (ch === "." ? [i] : []));
  const seen = new Set();
  const facts = [];

  [...map].forEach((ch, i) => {
    if (ch < "0" || ch > "9") return;
    const view = [];
    const r = Math.floor(i / w);
    const k = i % w;
    for (const [dr, dk] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      let rr = r + dr;
      let kk = k + dk;
      while (rr >= 0 && rr < h && kk >= 0 && kk < w && open(rr * w + kk)) {
        view.push(rr * w + kk);
        rr += dr;
        kk += dk;
      }
    }
    view.forEach((c) => seen.add(c));
    facts.push({ kind: "camera", at: i, cells: view, n: Number(ch), label: "The camera at " + name(i, w) });
  });

  deck.rows.forEach((n, r) => {
    const cells = spaces.filter((c) => Math.floor(c / w) === r);
    facts.push({ kind: "aisle", at: r, cells, n, label: "Aisle " + "ABCDEFGH"[r] });
  });

  const blind = spaces.filter((c) => !seen.has(c));
  facts.push({ kind: "blind", at: -1, cells: blind, n: 1, label: "The blind spots" });

  return { spaces, blind, facts };
}

// Is every fact true of this full set of cars?
export function holds(deck, cars) {
  const has = new Set(cars);
  return read(deck).facts.every((f) => f.cells.filter((c) => has.has(c)).length === f.n);
}

// One square that can be worked out right now from a single fact, or null.
// `marks` holds UNKNOWN, CAR or CLEAR for every square.
export function forced(deck, marks) {
  const { w } = deck;
  for (const f of read(deck).facts) {
    const cars = f.cells.filter((c) => marks[c] === CAR).length;
    const open = f.cells.filter((c) => marks[c] === UNKNOWN);
    if (!open.length) continue;
    const need = f.n - cars;
    const them = f.kind === "blind" ? "hold" : f.kind === "aisle" ? "holds" : "sees";
    if (need === 0) {
      const all = f.n === 0 ? "no cars at all" : "all " + f.n + " of its cars already";
      const text =
        f.kind === "blind"
          ? "The one car in a blind spot is already found, so " + name(open[0], w) + " is empty."
          : f.label + " " + (f.kind === "aisle" ? "has " : "sees ") + all + ", so " + name(open[0], w) + " is empty.";
      return { cell: open[0], mark: CLEAR, why: text };
    }
    if (need === open.length) {
      const text =
        f.kind === "blind"
          ? "Exactly one car is in a blind spot, and " + name(open[0], w) + " is the only blind spot left."
          : f.label + " " + them + " " + f.n + (f.n === 1 ? " car" : " cars") + " and has only " + open.length + (open.length === 1 ? " space" : " spaces") + " left to find " + (need === 1 ? "it" : "them") + " in, so " + name(open[0], w) + " has a car.";
      return { cell: open[0], mark: CAR, why: text };
    }
  }
  return null;
}
