// The rules of Moving Day, read by both the page and the checking script.
//
// The flat is a grid, `w` squares to a row. `plan` gives the room each square belongs to, one
// letter per square, with "." for squares that are not floor. A piece of furniture is a shape
// made of squares. It can be turned and flipped, must sit inside one room, and cannot overlap
// another piece. Every square of floor ends up covered, and exactly one piece does not fit.
// What a case has one answer to is which room each piece ends up in, and which piece is left
// out. Where a piece sits inside its room is up to the player, as long as every demand is kept.
//
// `placed` maps a piece's id to the squares it covers.

const key = (cells) => cells.map(([r, k]) => r + "," + k).sort().join(" ");

function settle(cells) {
  const r0 = Math.min(...cells.map((c) => c[0]));
  const k0 = Math.min(...cells.map((c) => c[1]));
  return cells.map(([r, k]) => [r - r0, k - k0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

// Every way a shape can be turned and flipped, each once.
export function turns(shape) {
  const seen = new Map();
  let s = shape;
  for (let flip = 0; flip < 2; flip++) {
    for (let t = 0; t < 4; t++) {
      s = settle(s.map(([r, k]) => [k, -r]));
      seen.set(key(s), s);
    }
    s = settle(s.map(([r, k]) => [r, -k]));
  }
  return [...seen.values()];
}

const toGrid = (cells, w) => cells.map((c) => [Math.floor(c / w), c % w]);

// Do these squares make this piece's shape, inside a single room?
export function sits(piece, cells, flat) {
  if (cells.length !== piece.shape.length) return false;
  if (new Set(cells.map((c) => flat.plan[c])).size !== 1 || flat.plan[cells[0]] === ".") return false;
  const mine = key(settle(toGrid(cells, flat.w)));
  return turns(piece.shape).some((t) => key(t) === mine);
}

const roomOf = (id, placed, flat) => (placed[id] ? flat.plan[placed[id][0]] : null);

function touching(a, b, w) {
  return a.some((x) => b.some((y) => Math.abs(Math.floor(x / w) - Math.floor(y / w)) + Math.abs((x % w) - (y % w)) === 1));
}

// Is this demand kept? A demand about a piece that has not been placed is not kept.
export function keeps(rule, placed, flat) {
  const [kind, a, b] = rule;
  if (!placed[a]) return false;
  if (kind === "in") return roomOf(a, placed, flat) === b;
  if (kind === "notin") return roomOf(a, placed, flat) !== b;
  if (kind === "window") return placed[a].some((c) => flat.windows.includes(c));
  if (kind === "nowindow") return !placed[a].some((c) => flat.windows.includes(c));
  if (!placed[b]) return false;
  if (kind === "with") return roomOf(a, placed, flat) === roomOf(b, placed, flat);
  if (kind === "apart") return roomOf(a, placed, flat) !== roomOf(b, placed, flat);
  if (kind === "touch") return roomOf(a, placed, flat) === roomOf(b, placed, flat) && touching(placed[a], placed[b], flat.w);
  throw new Error("Unknown demand: " + kind);
}

// The demand in plain words.
export function says(rule, flat) {
  const [kind, a, b] = rule;
  const the = (id) => "the " + flat.pieces.find((p) => p.id === id).name;
  const The = (id) => "The " + flat.pieces.find((p) => p.id === id).name;
  if (kind === "in") return The(a) + " goes in the " + flat.rooms[b] + ".";
  if (kind === "notin") return The(a) + " stays out of the " + flat.rooms[b] + ".";
  if (kind === "window") return The(a) + " goes by a window.";
  if (kind === "nowindow") return The(a) + " stays away from the windows.";
  if (kind === "with") return The(a) + " and " + the(b) + " share a room.";
  if (kind === "apart") return The(a) + " and " + the(b) + " are in different rooms.";
  if (kind === "touch") return The(a) + " goes right up against " + the(b) + ".";
  throw new Error("Unknown demand: " + kind);
}

// Everything in place: floor covered, every placed piece sits, one piece left out, every demand kept.
export function finished(placed, flat) {
  const floor = [...flat.plan].flatMap((ch, i) => (ch === "." ? [] : [i]));
  const used = Object.values(placed).flat();
  if (used.length !== floor.length || new Set(used).size !== used.length) return false;
  if (flat.pieces.filter((p) => !placed[p.id]).length !== 1) return false;
  if (!flat.pieces.every((p) => !placed[p.id] || sits(p, placed[p.id], flat))) return false;
  return flat.demands.every((d) => keeps(d.rule, placed, flat));
}
