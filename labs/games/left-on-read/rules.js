// The rules of Left on Read, read by both the page and the checking script.
//
// A chat is a list of messages with the names hidden. `senders[i]` is who the player says sent
// message i (a position in `people`), or -1. The ground rules:
//   1. Nobody sends two messages in a row.
//   2. Nobody uses their own name, so a message that names someone was not sent by them.
//   3. Everyone tells the truth, and the profiles say everything that matters about each person.
//      If a profile does not say it, it is not so.
//   4. Nobody replies to their own message.
//   5. Everyone sent exactly two messages, except the leak, who sent one.
//
// Each message carries `tells`: what its words give away, as a list of
//   ["names", person]   it mentions this person by name
//   ["is", fact]        the sender says this about themselves
//   ["isnt", fact]      the sender says this is not true of them
//   ["reply", n]        it is a reply to message n (counted from 0)
//   ["you", fact]       it says this to whoever sent the message just before
//   ["youNot", fact]    it says the sender just before is not this

export const NOBODY = -1;

const has = (chat, p, fact) => chat.people[p].facts.includes(fact);

// Could this person have sent this message, going only by what the message itself says
// and what the next message says back to it?
export function fits(chat, i, p) {
  const name = chat.people[p].name;
  for (const [kind, x] of chat.messages[i].tells) {
    if (kind === "names" && x === name) return false;
    if (kind === "is" && !has(chat, p, x)) return false;
    if (kind === "isnt" && has(chat, p, x)) return false;
  }
  const after = chat.messages[i + 1];
  for (const [kind, x] of after ? after.tells : []) {
    if (kind === "you" && !has(chat, p, x)) return false;
    if (kind === "youNot" && has(chat, p, x)) return false;
  }
  return true;
}

// Why this person cannot have sent this message, as the end of a sentence that starts with
// their name ("has no car"), or null if they still could have.
export function ruledOut(chat, senders, i, p) {
  const person = chat.people[p];
  const says = (fact, yes) => chat.facts[fact][yes ? 0 : 1];
  for (const [kind, x] of chat.messages[i].tells) {
    if (kind === "names" && x === person.name) return "is named in it";
    if (kind === "is" && !has(chat, p, x)) return says(x, false);
    if (kind === "isnt" && has(chat, p, x)) return says(x, true);
    if (kind === "reply" && senders[x] === p) return "would be replying to their own message";
  }
  const after = chat.messages[i + 1];
  for (const [kind, x] of after ? after.tells : []) {
    if (kind === "you" && !has(chat, p, x)) return says(x, false) + ", and the next message is talking to someone who " + says(x, true);
    if (kind === "youNot" && has(chat, p, x)) return says(x, true) + ", and the next message is talking to someone who " + says(x, false);
  }
  for (let j = 0; j < chat.messages.length; j++) {
    if (senders[j] === p && chat.messages[j].tells.some(([kind, x]) => kind === "reply" && x === i)) return "replied to it";
  }
  if (senders[i - 1] === p) return "sent the message before it";
  if (senders[i + 1] === p) return "sent the message after it";
  if (senders.filter((s, j) => s === p && j !== i).length >= 2) return "already has two messages";
  return null;
}

// Does a full set of senders keep every rule?
export function holds(chat, senders) {
  const n = chat.people.length;
  if (senders.length !== chat.messages.length || senders.some((s) => s < 0 || s >= n)) return false;
  for (let i = 0; i < senders.length; i++) {
    if (!fits(chat, i, senders[i])) return false;
    if (i && senders[i] === senders[i - 1]) return false;
    for (const [kind, x] of chat.messages[i].tells) if (kind === "reply" && senders[x] === senders[i]) return false;
  }
  const counts = chat.people.map((_, p) => senders.filter((s) => s === p).length).sort();
  return counts[0] === 1 && counts.slice(1).every((k) => k === 2);
}

export const leakOf = (chat, senders) => chat.people.findIndex((_, p) => senders.filter((s) => s === p).length === 1);

// Every full set of senders that keeps every rule.
export function solve(chat) {
  const out = [];
  const senders = Array(chat.messages.length).fill(NOBODY);
  (function go(i) {
    if (i === senders.length) {
      if (holds(chat, senders)) out.push(senders.slice());
      return;
    }
    for (let p = 0; p < chat.people.length; p++) {
      if (!fits(chat, i, p) || senders[i - 1] === p || senders.filter((s) => s === p).length >= 2) continue;
      senders[i] = p;
      go(i + 1);
      senders[i] = NOBODY;
    }
  })(0);
  return out;
}

// One message whose sender can be worked out right now, with the reason, or null.
export function forced(chat, senders) {
  const people = chat.people.map((_, p) => p);
  const open = senders.flatMap((s, i) => (s === NOBODY ? [i] : []));
  const could = (i) => people.filter((p) => !ruledOut(chat, senders, i, p));

  // A message only one person can have sent.
  for (const i of open) {
    const left = could(i);
    if (left.length === 1) {
      const why = people.filter((p) => p !== left[0]).map((p) => chat.people[p].name + " " + ruledOut(chat, senders, i, p));
      return { message: i, person: left[0], why: "Only " + chat.people[left[0]].name + " can have sent it. " + why.join(". ") + "." };
    }
  }
  // A person who has sent nothing and has only one message left they could have sent.
  for (const p of people) {
    if (senders.includes(p)) continue;
    const mine = open.filter((i) => could(i).includes(p));
    if (mine.length === 1) return { message: mine[0], person: p, why: "Everyone sent at least one message, and this is the only one left that " + chat.people[p].name + " can have sent." };
  }
  // Once someone is known to be the leak, everyone else needs two.
  const leak = people.find((p) => senders.filter((s) => s === p).length === 1 && !open.some((i) => could(i).includes(p)));
  if (leak !== undefined) {
    for (const p of people) {
      const got = senders.filter((s) => s === p).length;
      const mine = open.filter((i) => could(i).includes(p));
      if (p !== leak && got + mine.length === 2 && mine.length) {
        return { message: mine[0], person: p, why: chat.people[leak].name + " can't have sent anything else, so everyone else sent two. " + chat.people[p].name + " needs this one to get there." };
      }
    }
  }
  return null;
}
