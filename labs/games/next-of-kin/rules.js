// The rules of Next of Kin, read by both the page and the checking script.
//
// A tree is nested: { who, partner, kids }. `who` is the blood relative, `partner` the person
// who married in, `kids` their children. A number is an empty place to be filled; a string is a
// name already printed on the tree. `seats[n]` is the name the player has put in place n, or null.
// Gossip is only ever about this tree: "never had kids" means no kids on it.

// Flatten the tree into a list of places, each knowing its parents, partner and children.
export function places(tree) {
  const list = [];
  (function walk(node, row, parents) {
    const add = (x, marriedIn) => {
      list.push({ seat: typeof x === "number" ? x : -1, printed: typeof x === "string" ? x : null, row, parents, partner: -1, marriedIn, kids: (node.kids || []).length });
      return list.length - 1;
    };
    const a = add(node.who, false);
    const couple = [a];
    if (node.partner !== undefined) {
      const b = add(node.partner, true);
      list[a].partner = b;
      list[b].partner = a;
      list[b].parents = [];
      couple.push(b);
    }
    (node.kids || []).forEach((kid) => walk(kid, row + 1, couple));
  })(tree, 0, []);
  return list;
}

// Where everyone is: name -> place number. Printed names are always there.
export function whereabouts(list, seats) {
  const at = new Map();
  list.forEach((p, i) => {
    const name = p.printed || seats[p.seat];
    if (name) at.set(name, i);
  });
  return at;
}

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// Is this piece of gossip true, with people where they are now?
export function tells(claim, list, at) {
  const [kind, a, b, c] = claim;
  const A = at.has(a) ? list[at.get(a)] : null;
  const B = at.has(b) ? list[at.get(b)] : null;
  const childOf = (kid, parent) => at.has(kid) && at.has(parent) && list[at.get(kid)].parents.includes(at.get(parent));
  const siblings = () => A && B && a !== b && A.parents.length > 0 && same(A.parents, B.parents);

  if (kind === "child") return childOf(a, b);
  if (kind === "notChild") return !childOf(a, b);
  if (kind === "siblings") return !!siblings();
  if (kind === "notSiblings") return !siblings();
  if (kind === "married") return !!A && !!B && A.partner === at.get(b);
  if (kind === "marriedIn") return !!A && A.marriedIn;
  if (kind === "kids") return !!A && A.kids === b;
  if (kind === "noKids") return !A || A.kids === 0;
  if (kind === "single") return !A || A.partner < 0;
  if (kind === "sameGen") return !!A && !!B && A.row === B.row;
  if (kind === "oneOf") return childOf(a, c) !== childOf(b, c);
  if (kind === "grandchild") return !!A && !!B && A.parents.some((p) => list[p].parents.includes(at.get(b)));
  if (kind === "cousins") {
    if (!A || !B || !A.parents.length || !B.parents.length || same(A.parents, B.parents)) return false;
    const pa = list[A.parents[0]];
    const pb = list[B.parents[0]];
    return pa.parents.length > 0 && same(pa.parents, pb.parents);
  }
  throw new Error("Unknown gossip: " + kind);
}

// The gossip in plain words.
export function says(claim) {
  const [kind, a, b, c] = claim;
  if (kind === "child") return a + " is " + b + "'s kid.";
  if (kind === "notChild") return a + " is not " + b + "'s kid.";
  if (kind === "siblings") return a + " and " + b + " are siblings.";
  if (kind === "notSiblings") return a + " and " + b + " do not have the same parents.";
  if (kind === "married") return a + " and " + b + " are married.";
  if (kind === "marriedIn") return a + " married into the family.";
  if (kind === "kids") return a + " has exactly " + ["no", "one", "two", "three", "four"][b] + (b === 1 ? " kid." : " kids.");
  if (kind === "noKids") return a + " never had kids.";
  if (kind === "single") return a + " never married.";
  if (kind === "sameGen") return a + " and " + b + " are the same generation.";
  if (kind === "oneOf") return "One of " + a + " and " + b + " is " + c + "'s kid. The other is not.";
  if (kind === "grandchild") return a + " is " + b + "'s grandchild.";
  if (kind === "cousins") return a + " and " + b + " are first cousins.";
  throw new Error("Unknown gossip: " + kind);
}

// Two places are as good as each other when swapping them changes nothing: brothers and
// sisters with no partner and no kids. Places with the same group are interchangeable.
export function group(list, i) {
  const p = list[i];
  return !p.marriedIn && p.partner < 0 && p.kids === 0 && p.parents.length ? "kid-of-" + p.parents[0] : "place-" + i;
}

// Full tree, every line of gossip true.
export function finished(c, seats) {
  if (seats.some((s) => !s) || new Set(seats).size !== seats.length) return false;
  const list = places(c.tree);
  const at = whereabouts(list, seats);
  return c.gossip.every((g) => tells(g, list, at));
}

// Who is who's relation, written so that two trees that only differ by swapping
// interchangeable places come out the same.
export function shape(c, seats) {
  const list = places(c.tree);
  const nameAt = (i) => list[i].printed || seats[list[i].seat];
  return list
    .filter((p) => p.seat >= 0)
    .map((p) => seats[p.seat] + "<" + p.parents.map(nameAt).sort().join("+") + ">" + (p.partner >= 0 ? nameAt(p.partner) : ""))
    .sort()
    .join(" ");
}

// Every different finished tree. Used by the checking script; `limit` stops the search early.
export function solve(c, limit = Infinity) {
  const list = places(c.tree);
  const free = list.flatMap((p, i) => (p.seat >= 0 ? [i] : []));
  const found = new Map();
  for (const out of c.names) {
    const names = c.names.filter((n) => n !== out);
    if (names.length !== free.length) throw new Error("There must be exactly one more name than places");
    const seats = Array(free.length).fill(null);
    const mentions = (g) => g.slice(1).filter((x) => typeof x === "string" && names.includes(x));
    (function sit(k) {
      if (found.size >= limit) return;
      if (k === free.length) {
        if (finished(c, seats)) found.set(shape(c, seats), seats.slice());
        return;
      }
      const seat = list[free[k]].seat;
      for (const name of names) {
        if (seats.includes(name)) continue;
        seats[seat] = name;
        const at = whereabouts(list, seats);
        // gossip can be judged once everyone it names (bar the one left out) is on the tree
        if (c.gossip.every((g) => mentions(g).some((x) => !at.has(x)) || tells(g, list, at))) sit(k + 1);
        seats[seat] = null;
      }
    })(0);
  }
  return [...found.values()];
}
