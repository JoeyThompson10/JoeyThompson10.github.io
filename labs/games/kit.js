// Shared by every game: finding things on the page, saving on this device, the row of case buttons.

export const $ = (id) => document.getElementById(id);

export function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
}

export const svg = (body, extra = "") =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ' +
  extra +
  ">" +
  body +
  "</svg>";

// Saved on this device only. If the browser refuses, the game still plays; it just forgets.
export function keep(game) {
  return {
    get(key) {
      try {
        return JSON.parse(localStorage.getItem(game + ":" + key));
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(game + ":" + key, JSON.stringify(value));
      } catch {
        /* private mode or full storage */
      }
    },
  };
}

export function say(text) {
  $("status").textContent = text;
}

// The "Case 1, Case 2, ..." buttons, the title and the story. `open(i)` is the game's own function.
export function showCases(cases, at, store, open) {
  $("cases").replaceChildren(
    ...cases.map((c, i) => {
      const b = el("button");
      b.type = "button";
      b.textContent = "Case " + (i + 1) + (store.get("done:" + c.id) ? " \u2713" : "");
      b.setAttribute("aria-pressed", i === at);
      b.onclick = () => open(i);
      return b;
    }),
  );
  $("title").textContent = "Case " + (at + 1) + ": " + cases[at].title;
  $("story").textContent = cases[at].story;
}

// Which case to show first: the one last open, if it is still there.
export function lastCase(cases, store) {
  const n = store.get("at");
  return Number.isInteger(n) && n >= 0 && n < cases.length ? n : 0;
}

export const A1 = (i, width) => "ABCDEFGH"[Math.floor(i / width)] + ((i % width) + 1);
