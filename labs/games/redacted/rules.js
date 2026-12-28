// The rules of Redacted, read by both the page and the checking script.
//
// The letter describes four stops, in the order they happened. At each stop the writer met one
// person, in one room, and handed over one thing. Those twelve words are blacked out, and each
// black bar is exactly as long as its word. Five people are named in the word list: the writer
// met four of them, and the fifth is the writer. Every unredacted line in the letter is true.
//
// A filled-in letter is { who: [4 names], where: [4 rooms], what: [4 things] }, in stop order.
// A claim names things as [kind, word], where kind is "who", "where" or "what".

export const STOPS = 4;
export const KINDS = ["who", "where", "what"];

const stopOf = ([kind, word], letter) => letter[kind].indexOf(word); // -1 for the writer, who met nobody called that

// Is this line true of this filled-in letter? A line saying what did NOT happen to someone is
// also true when that someone is the writer.
export function tells(claim, letter) {
  const [type, a, b] = claim;
  const x = stopOf(a, letter);
  if (type === "at") return x === b;
  if (type === "notAt") return x !== b;
  const y = stopOf(b, letter);
  if (type === "same") return x >= 0 && x === y;
  if (type === "apart") return x !== y || x < 0;
  if (type === "before") return x >= 0 && y >= 0 && x < y;
  if (type === "next") return x >= 0 && y === x + 1;
  throw new Error("Unknown line: " + type);
}

const ORD = ["first", "second", "third", "last"];
const stopName = ([kind, word]) => (kind === "who" ? "my meeting with " + word : kind === "where" ? "my stop in the " + word : "handing over the " + word);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// The line as the writer put it.
export function says(claim) {
  const [type, a, b] = claim;
  const pair = type === "same" || type === "apart" ? [a, b].sort((p, q) => KINDS.indexOf(p[0]) - KINDS.indexOf(q[0])) : null;
  if (type === "same") {
    const [[k1, w1], [k2, w2]] = pair;
    if (k1 === "who" && k2 === "where") return "I met " + w1 + " in the " + w2 + ".";
    if (k1 === "who" && k2 === "what") return w1 + " got the " + w2 + ".";
    return "The " + w2 + " changed hands in the " + w1 + ".";
  }
  if (type === "apart") {
    const [[k1, w1], [k2, w2]] = pair;
    if (k1 === "who" && k2 === "where") return "I did not meet " + w1 + " in the " + w2 + ".";
    if (k1 === "who" && k2 === "what") return w1 + " did not get the " + w2 + ".";
    return "The " + w2 + " never went near the " + w1 + ".";
  }
  if (type === "before") return cap(stopName(a)) + " came before " + stopName(b) + ".";
  if (type === "next") return cap(stopName(b)) + " came straight after " + stopName(a) + ".";
  if (type === "at" || type === "notAt") {
    const [kind, word] = a;
    const is = type === "at" ? " was " : " was not ";
    if (kind === "who") return word + is + "the " + ORD[b] + " person I met.";
    if (kind === "where") return "The " + word + is + "my " + ORD[b] + " stop.";
    return "The " + word + is + "the " + ORD[b] + " thing to go.";
  }
  throw new Error("Unknown line: " + type);
}

// Does every word exactly fill its bar? The bars are as long as the words of the true letter.
export const fitsBars = (letter, c) => KINDS.every((k) => letter[k].every((w, i) => w.length === c.answer[k][i].length));

export const writerOf = (letter, c) => c.words.who.find((p) => !letter.who.includes(p));

function orders(words, n) {
  const out = [];
  (function go(got) {
    if (got.length === n) return out.push(got);
    for (const w of words) if (!got.includes(w)) go([...got, w]);
  })([]);
  return out;
}

// Every way to fill in the letter that fits the bars and keeps every line true.
export function solve(c) {
  const found = [];
  for (const who of orders(c.words.who, STOPS)) {
    for (const where of orders(c.words.where, STOPS)) {
      for (const what of orders(c.words.what, STOPS)) {
        const letter = { who, where, what };
        if (fitsBars(letter, c) && c.lines.every((l) => tells(l, letter))) found.push(letter);
      }
    }
  }
  return found;
}
