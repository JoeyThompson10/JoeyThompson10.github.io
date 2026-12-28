// The cases. Each one was checked by labs/games/ill-will/check.mjs to have exactly one answer.
//
// map:    the estate, 25 squares read left to right, top to bottom.
//         . open land, h heirloom, t tree, p pond, c chapel, g greenhouse
// will:   one clause per heir, in the order of HEIRS. What each kind means is in rules.js.
// answer: who gets each square, as a position in HEIRS.
// hints:  the order the Hint button gives squares away, which is an order they can be worked out in.

export const HEIRS = ["Vivian", "Basil", "Rafe", "Prue", "Margot"];

export const CASES = [
  {
    id: "orchard",
    title: "The orchard",
    story: "Great-aunt Odile left her orchard to five relatives who can't stand each other. Her will is oddly specific.",
    map: "ch.h.hht..h.t.h........tt",
    answer: "0002401024311243112433324",
    will: [
      ["has", "c"],
      ["inland"],
      ["rows", 5],
      ["count", "t", 0],
      ["corners", 2],
    ],
    hints: [6, 0, 22, 23, 19, 4, 24, 9, 14, 18, 3, 8, 13, 1, 2, 5, 21, 10, 7, 12, 15, 17, 20, 16, 11],
  },
  {
    id: "lake-house",
    title: "The lake house",
    story: "Uncle Barnaby's lake house comes with three ponds, a greenhouse, and the same five relatives.",
    map: "hh.ph.t.hth...g..cpht..tp",
    answer: "2044420334203342013120111",
    will: [
      ["cols", 1],
      ["has", "c"],
      ["corners", 2],
      ["inland"],
      ["count", "p", 1],
    ],
    hints: [8, 17, 16, 1, 21, 6, 11, 0, 3, 18, 7, 12, 13, 20, 5, 10, 15, 4, 19, 2, 22, 23, 24, 9, 14],
  },
  {
    id: "vineyard",
    title: "The old vineyard",
    story: "Cousin Ptolemy never liked any of them, and his will proves it.",
    map: ".t...tthhhp...cp..g.hthhp",
    answer: "0033100031222312443124441",
    will: [
      ["count", "t", 3],
      ["rows", 5],
      ["count", "p", 2],
      ["has", "g"],
      ["rows", 2],
    ],
    hints: [18, 1, 5, 6, 7, 10, 15, 19, 4, 24, 9, 14, 0, 16, 17, 21, 22, 2, 3, 8, 13, 20, 11, 12, 23],
  },
];
