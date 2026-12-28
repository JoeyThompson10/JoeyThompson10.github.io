// The rules of Inside Job, read by both the page and the checking script.
//
// The museum is a grid of rooms, `w` to a row. A route is a list of room numbers: it starts at
// the IN door, ends at the OUT door, moves up, down, left or right, never enters a room twice,
// and passes through every room that holds a gem. Each guard makes one claim about the route.
// Exactly one guard is lying.

export const name = (i, w) => "ABCDEFGH"[Math.floor(i / w)] + ((i % w) + 1);

const rowOf = (i, w) => Math.floor(i / w);
const colOf = (i, w) => i % w;

export const next = (a, b, w) => Math.abs(rowOf(a, w) - rowOf(b, w)) + Math.abs(colOf(a, w) - colOf(b, w)) === 1;

// Is this claim true of this complete route?
export function tells(claim, route, museum) {
  const { w } = museum;
  const [kind, a, b] = claim;
  const at = route.indexOf(a);
  if (kind === "row") return route.filter((c) => rowOf(c, w) === a).length === b;
  if (kind === "col") return route.filter((c) => colOf(c, w) === a).length === b;
  if (kind === "quiet") return at < 0;
  if (kind === "tripped") return at >= 0;
  if (kind === "rooms") return route.length === a;
  if (kind === "before") {
    const cell = (gem) => museum.gems.find((g) => g.kind === gem).cell;
    return route.indexOf(cell(a)) < route.indexOf(cell(b));
  }
  if (kind === "straight" || kind === "turned") {
    if (at <= 0 || at >= route.length - 1) return false;
    const line = Math.abs(route[at - 1] - route[at + 1]);
    const isStraight = line === 2 || line === 2 * w;
    return kind === "straight" ? isStraight : !isStraight;
  }
  throw new Error("Unknown claim: " + kind);
}

// The claim in the guard's own words.
export function says(claim, museum) {
  const { w } = museum;
  const [kind, a, b] = claim;
  const rooms = (n) => (n === 0 ? "Nobody came through it." : "The thief came through " + n + " of its rooms.");
  if (kind === "row") return "I had row " + "ABCDEFGH"[a] + ". " + rooms(b);
  if (kind === "col") return "I had column " + (a + 1) + ". " + rooms(b);
  if (kind === "quiet") return "The floor sensor in " + name(a, w) + " never went off.";
  if (kind === "tripped") return "The floor sensor in " + name(a, w) + " went off.";
  if (kind === "rooms") return "The doors logged it. The thief was in exactly " + a + " rooms, counting the first and the last.";
  if (kind === "before") return "The " + a + "'s alarm rang before the " + b + "'s.";
  if (kind === "straight") return "My camera caught the thief in " + name(a, w) + ", going straight through.";
  if (kind === "turned") return "My camera caught the thief in " + name(a, w) + ", turning a corner.";
  throw new Error("Unknown claim: " + kind);
}

// A full, legal route: door to door, one step at a time, no room twice.
export function legal(route, museum) {
  const { w, h } = museum;
  if (route[0] !== museum.in || route[route.length - 1] !== museum.out) return false;
  if (new Set(route).size !== route.length) return false;
  if (route.some((c) => c < 0 || c >= w * h)) return false;
  return route.every((c, i) => i === 0 || next(route[i - 1], c, w));
}

export const missed = (route, museum) => museum.gems.filter((g) => !route.includes(g.cell));

// Which guards' claims are false on this route.
export const liars = (route, museum) => museum.guards.flatMap((g, i) => (tells(g.claim, route, museum) ? [] : [i]));
