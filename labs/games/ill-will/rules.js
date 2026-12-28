// What a clause in the will means. The page and the checking script both read this file,
// so the words on screen and the test behind them cannot drift apart.

export const SIZE = 5;
export const CELLS = SIZE * SIZE;

const CORNERS = [0, SIZE - 1, CELLS - SIZE, CELLS - 1];
const row = (c) => Math.floor(c / SIZE);
const col = (c) => c % SIZE;
const onEdge = (c) => row(c) === 0 || row(c) === SIZE - 1 || col(c) === 0 || col(c) === SIZE - 1;
const count = (cells, test) => cells.filter(test).length;
const distinct = (cells, of) => new Set(cells.map(of)).size;

export const FEATURES = {
  h: { one: "heirloom", many: "heirlooms" },
  t: { one: "tree", many: "trees" },
  p: { one: "pond", many: "ponds" },
  c: { one: "chapel", many: "chapels" },
  g: { one: "greenhouse", many: "greenhouses" },
};

const WORDS = ["no", "one", "two", "three", "four", "five"];

// Does this piece of land keep the clause? `cells` are square numbers, `map` is the 25-letter estate.
export function passes(rule, cells, map) {
  const [kind, a, b] = rule;
  if (kind === "has") return cells.some((c) => map[c] === a);
  if (kind === "count") return count(cells, (c) => map[c] === a) === b;
  if (kind === "corners") return count(cells, (c) => CORNERS.includes(c)) === a;
  if (kind === "rows") return distinct(cells, row) === a;
  if (kind === "cols") return distinct(cells, col) === a;
  if (kind === "inland") return !cells.some(onEdge);
  throw new Error("Unknown clause: " + kind);
}

// The clause in plain words, to follow the heir's name.
export function says(rule) {
  const [kind, a, b] = rule;
  if (kind === "has") return "gets the " + FEATURES[a].one + ".";
  if (kind === "count") {
    if (b === 0) return "gets no " + FEATURES[a].many + ".";
    return "gets exactly " + WORDS[b] + " " + (b === 1 ? FEATURES[a].one : FEATURES[a].many) + ".";
  }
  if (kind === "corners") {
    if (a === 0) return "gets no corners of the estate.";
    return "gets exactly " + WORDS[a] + " " + (a === 1 ? "corner" : "corners") + " of the estate.";
  }
  if (kind === "rows" || kind === "cols") {
    const line = kind === "rows" ? "row" : "column";
    if (a === SIZE) return "has land in all " + WORDS[SIZE] + " " + line + "s.";
    if (a === 1) return "has land in only one " + line + ".";
    return "has land in exactly " + WORDS[a] + " " + line + "s.";
  }
  if (kind === "inland") return "gets nothing on the outer edge.";
  throw new Error("Unknown clause: " + kind);
}

// One piece: every square can be reached from every other by steps up, down, left or right.
export function connected(cells) {
  if (!cells.length) return false;
  const mine = new Set(cells);
  const seen = new Set([cells[0]]);
  const todo = [cells[0]];
  while (todo.length) {
    const c = todo.pop();
    const next = [];
    if (row(c) > 0) next.push(c - SIZE);
    if (row(c) < SIZE - 1) next.push(c + SIZE);
    if (col(c) > 0) next.push(c - 1);
    if (col(c) < SIZE - 1) next.push(c + 1);
    for (const n of next) {
      if (mine.has(n) && !seen.has(n)) {
        seen.add(n);
        todo.push(n);
      }
    }
  }
  return seen.size === mine.size;
}

export const heirlooms = (cells, map) => count(cells, (c) => map[c] === "h");
