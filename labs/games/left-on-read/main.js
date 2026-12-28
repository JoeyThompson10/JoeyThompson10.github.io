import { CASES } from "./data.js?v=1";
import { NOBODY, forced, holds, leakOf } from "./rules.js?v=1";
import { $, el, keep, lastCase, say, showCases } from "../kit.js?v=1";

const store = keep("left-on-read");

let at = 0;
let chat = null;
let senders = [];
let hand = 0; // the person being handed messages

const START = "Pick a person, then tap the messages they sent.";
const done = () => holds(chat, senders);

function open(n) {
  at = n;
  chat = CASES[at];
  const saved = store.get("case:" + chat.id);
  senders = Array.isArray(saved) && saved.length === chat.messages.length ? saved : Array(chat.messages.length).fill(NOBODY);
  hand = 0;
  store.set("at", at);
  showCases(CASES, at, store, open);
  build();
  say(done() ? verdict() : START);
}

function build() {
  const short = (t) => (t.length > 46 ? t.slice(0, 44).trimEnd() + "\u2026" : t);
  const bar = el("div", "bar", chat.group + "<small>" + chat.people.length + " people, " + chat.messages.length + " messages</small>");
  const thread = el("div", "thread");
  chat.messages.forEach((m, i) => {
    const reply = m.tells.find(([kind]) => kind === "reply");
    const b = el(
      "button",
      "msg",
      '<span class="face"></span><span class="bubble"><span class="who"></span>' +
        (reply ? '<span class="quote">Replying to: \u201c' + short(chat.messages[reply[1]].text) + "\u201d</span>" : "") +
        m.text +
        "</span>",
    );
    b.type = "button";
    b.id = "msg" + i;
    b.onclick = () => {
      senders[i] = senders[i] === hand ? NOBODY : hand;
      changed();
    };
    thread.appendChild(b);
  });
  $("chat").replaceChildren(bar, thread);

  $("people").replaceChildren(
    ...chat.people.map((p, n) => {
      const facts = p.facts.map((f) => chat.facts[f][0]).join(" and ") + ".";
      const b = el(
        "button",
        "",
        '<span class="swatch" style="background:var(--h' + n + ')">' + p.name[0] + "</span>" +
          '<span class="grow"><strong>' + p.name + "</strong> " + facts + "</span>" +
          '<span class="mark"></span>',
      );
      b.type = "button";
      b.onclick = () => {
        hand = n;
        paint();
      };
      return b;
    }),
  );
  paint();
}

function paint() {
  const won = done();
  const leak = won ? leakOf(chat, senders) : -1;
  chat.messages.forEach((m, i) => {
    const b = $("msg" + i);
    const s = senders[i];
    const p = s === NOBODY ? null : chat.people[s];
    b.className = "msg" + (p ? " set" : "") + (p && s === leak ? " leak" : "");
    const face = b.querySelector(".face");
    face.textContent = p ? p.name[0] : i + 1;
    face.style.background = p ? "var(--h" + s + ")" : "";
    b.querySelector(".bubble").style.background = p ? "var(--h" + s + ")" : "";
    b.querySelector(".who").textContent = p ? p.name : "";
    b.setAttribute("aria-label", "Message " + (i + 1) + ", " + (p ? "from " + p.name : "sender not set") + ": " + m.text);
  });
  [...$("people").children].forEach((b, n) => {
    const sent = senders.filter((s) => s === n).length;
    b.setAttribute("aria-pressed", n === hand);
    const mark = b.querySelector(".mark");
    mark.textContent = sent + " sent";
    mark.className = "mark" + (sent > 2 ? " bad" : "");
  });
}

function verdict() {
  const who = chat.people[leakOf(chat, senders)].name;
  return "Case closed. Everyone sent two messages except " + who + ", who sent one and screenshotted the rest. " + who + " is the leak.";
}

function changed() {
  store.set("case:" + chat.id, senders);
  if (done()) {
    store.set("done:" + chat.id, true);
    showCases(CASES, at, store, open);
    paint();
    return say(verdict());
  }
  paint();
  say("");
}

const wrong = () => senders.flatMap((s, i) => (s !== NOBODY && s !== chat.answer[i] ? [i] : []));

function check() {
  if (done()) return say(verdict());
  const off = wrong().length;
  const left = senders.filter((s) => s === NOBODY).length;
  if (off) say(off + (off === 1 ? " message has" : " messages have") + " the wrong name on it.");
  else say("Right so far. " + left + (left === 1 ? " message" : " messages") + " to go.");
}

function hint() {
  if (done()) return say(verdict());
  const off = wrong();
  if (off.length) {
    const was = chat.people[senders[off[0]]].name;
    senders[off[0]] = NOBODY;
    changed();
    return say("Message " + (off[0] + 1) + " isn't " + was + "'s, so I've cleared it. Try Hint again.");
  }
  const f = forced(chat, senders);
  if (!f) return check();
  senders[f.message] = f.person;
  hand = f.person;
  changed();
  if (!done()) say("Message " + (f.message + 1) + ": " + f.why);
}

$("check").onclick = check;
$("hint").onclick = hint;
$("clear").onclick = () => {
  senders = senders.map(() => NOBODY);
  store.set("case:" + chat.id, senders);
  paint();
  say("Cleared. " + START);
};

open(lastCase(CASES, store));
