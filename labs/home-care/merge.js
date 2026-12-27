/* Two copies of someone's homes made into one, from Car care. Pure, so tests can check it. Every copy has been through
   clean() first.
     merge(base, mine, theirs)  this device and the account, both changed since `base`, the last copy they agreed on */
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// A single value: whoever changed it wins, and this device wins a tie.
const pick = (base, mine, theirs) => same(mine, base) ? theirs : mine;

// Things with an id. One side's deletion counts unless the other side changed that thing, so an edit is never lost.
function pickList(base, mine, theirs, both = pick) {
  const find = (list, id) => list.find(x => x.id === id), out = [];
  for (const id of new Set([...theirs, ...mine].map(x => x.id))) {
    const b = find(base, id), m = find(mine, id), t = find(theirs, id);
    if (m && t) out.push(same(m, t) ? m : both(b, m, t));
    else if (!b || !same(m || t, b)) out.push(m || t);
  }
  return out;
}

// For jobs ticked off, the newest day wins when both sides changed it.
const pickMap = (base, mine, theirs, tie = (m, t) => m) => {
  const out = {};
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const b = base[k], m = mine[k], t = theirs[k];
    const v = same(m, b) ? t : same(t, b) ? m : m && t ? tie(m, t) : m || t;
    if (v) out[k] = v;
  }
  return out;
};

const LISTS = ['items', 'records', 'papers', 'own', 'notes', 'damage'];
function mergeHome(b, mine, theirs) {
  const base = b || { items: [], records: [], papers: [], own: [], notes: [], damage: [], done: {}, off: {} };
  const built = pick(base.built, mine.built, theirs.built), show = pickMap(base.show || {}, mine.show || {}, theirs.show || {});
  return {
    id: mine.id, nick: pick(base.nick, mine.nick, theirs.nick), ...(built && { built }),
    ...Object.fromEntries(LISTS.map(k => [k, pickList(base[k], mine[k], theirs[k])])),
    done: pickMap(base.done, mine.done, theirs.done, (m, t) => m > t ? m : t), off: pickMap(base.off, mine.off, theirs.off), ...(Object.keys(show).length && { show }),
  };
}

export function merge(base, mine, theirs) {
  const homes = pickList(base.homes, mine.homes, theirs.homes, mergeHome);
  return { current: homes.some(h => h.id === mine.current) ? mine.current : theirs.current, homes, pros: pickList(base.pros, mine.pros, theirs.pros) };
}
