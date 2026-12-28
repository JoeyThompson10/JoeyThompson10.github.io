// The cases. Each one is proven by check.mjs to have exactly one answer.
//
// words:  everything that could be under a black bar. Five people: four were met, one wrote the letter.
// opens:  how the letter begins.
// lines:  the plain statements in the letter. What every kind of line means is in rules.js.
// answer: who, where and what at each of the four stops, in order. Each bar is as long as its word.

export const CASES = [
  {
    id: "desk",
    title: "The letter in the desk",
    story: "Found in the back of Great-aunt Odile's writing desk, with half the words inked over. Somebody spent a night handing out her things.",
    opens: "To whoever reads this. Before the will was read I gave four of Odile's things to four of the family, one after another. I have blacked out what I cannot bear to see written down. The rest is true.",
    words: {
      who: ["Vivian","Basil","Rafe","Prue","Margot"],
      where: ["attic","cellar","pantry","study"],
      what: ["deed","key","map","ring"],
    },
    lines: [
      ["next",["where","study"],["what","deed"]],
      ["apart",["where","cellar"],["what","key"]],
      ["before",["where","cellar"],["who","Margot"]],
      ["before",["who","Margot"],["who","Vivian"]],
      ["notAt",["who","Rafe"],0],
    ],
    answer: {
      who: ["Prue","Margot","Vivian","Basil"],
      where: ["cellar","pantry","study","attic"],
      what: ["map","ring","key","deed"],
    },
  },
  {
    id: "hymn-book",
    title: "The letter in the hymn book",
    story: "It fell out of a hymn book at Uncle Barnaby's funeral. Same handwriting as the last one? Nobody will say.",
    opens: "Barnaby asked me to do this before he went. Four things, four people, four corners of the estate. I did it in a single night, in this order, and I am not sorry.",
    words: {
      who: ["Vivian","Basil","Rafe","Prue","Margot"],
      where: ["chapel","larder","orchard","stable"],
      what: ["ledger","locket","seal","watch"],
    },
    lines: [
      ["apart",["who","Vivian"],["what","watch"]],
      ["before",["who","Prue"],["who","Rafe"]],
      ["next",["what","seal"],["what","ledger"]],
      ["notAt",["where","larder"],3],
      ["before",["where","chapel"],["where","stable"]],
      ["apart",["who","Basil"],["where","chapel"]],
    ],
    answer: {
      who: ["Prue","Rafe","Basil","Margot"],
      where: ["orchard","chapel","larder","stable"],
      what: ["seal","ledger","locket","watch"],
    },
  },
  {
    id: "clock",
    title: "The letter in the clock",
    story: "Taped inside the case of Cousin Ptolemy's clock, which stopped the night he died.",
    opens: "If you have found this, the clock has stopped and so have I. Four things left the house that night and I carried every one of them, to four people, in the order set down here.",
    words: {
      who: ["Vivian","Basil","Rafe","Prue","Margot"],
      where: ["kitchen","library","parlor","vestry"],
      what: ["brooch","clock","medal","teapot"],
    },
    lines: [
      ["next",["who","Basil"],["where","vestry"]],
      ["before",["what","medal"],["who","Basil"]],
      ["before",["where","library"],["what","teapot"]],
      ["apart",["who","Prue"],["what","medal"]],
      ["apart",["who","Margot"],["what","brooch"]],
      ["notAt",["where","kitchen"],0],
    ],
    answer: {
      who: ["Vivian","Rafe","Basil","Prue"],
      where: ["library","parlor","kitchen","vestry"],
      what: ["brooch","medal","clock","teapot"],
    },
  },
];
