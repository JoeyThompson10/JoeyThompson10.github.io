// The cases. Each one is proven by check.mjs to have exactly one answer: one way to share the
// pieces out between the rooms, and one piece left over.
//
// plan:    the room each square is in, read left to right, top to bottom, `w` to a row. "." is not floor.
// windows: squares with a window. Empty when no demand mentions windows.
// pieces:  each shape is a list of [row, column] squares.
// demands: who wants what. What every kind of demand means is in rules.js.
// answer:  one finished flat, as the squares each piece covers. The piece that is missing is the one left over.

export const CASES = [
  {
    id: "alder-street",
    title: "The two-bed on Alder Street",
    story: "Maya, Theo and June are moving in together. Everything they own fits, except one thing, and nobody will say whose it is.",
    w: 5,
    plan:
      "AAABB" +
      "AAABB" +
      "LLLKK" +
      "LLLKK" +
      "LLLKK",
    rooms: { A: "bedroom", B: "office", L: "lounge", K: "kitchen" },
    windows: [],
    pieces: [
      { id: "piano", name: "piano", owner: "Maya", shape: [[0,0],[0,1],[0,2],[1,1]] },
      { id: "fish-tank", name: "fish tank", owner: "Theo", shape: [[0,0],[0,1]] },
      { id: "futon", name: "futon", owner: "June", shape: [[0,0],[0,1],[1,0],[1,1]] },
      { id: "corner-shelf", name: "corner shelf", owner: "Maya", shape: [[0,0],[0,1],[1,0]] },
      { id: "workbench", name: "workbench", owner: "Theo", shape: [[0,0],[0,1],[0,2]] },
      { id: "pool-table", name: "pool table", owner: "June", shape: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]] },
      { id: "stool", name: "stool", owner: "Maya", shape: [[0,0]] },
      { id: "desk", name: "desk", owner: "Theo", shape: [[0,0],[0,1]] },
      { id: "rug", name: "rug", owner: "June", shape: [[0,0],[0,1],[1,0],[1,1]] },
    ],
    demands: [
      { who: "June", rule: ["notin","futon","K"] },
      { who: "Theo", rule: ["touch","desk","piano"] },
      { who: "Maya", rule: ["in","stool","A"] },
    ],
    answer: {
      "piano": [10,15,16,20],
      "fish-tank": [5,6],
      "futon": [3,4,8,9],
      "corner-shelf": [17,21,22],
      "workbench": [0,1,2],
      "pool-table": [13,14,18,19,23,24],
      "stool": [7],
      "desk": [11,12],
    },
  },
  {
    id: "the-den",
    title: "The place with the den",
    story: "A year later they moved somewhere bigger, and bought more furniture than the extra room could hold.",
    w: 6,
    plan:
      "AAAKKK" +
      "AAAKKK" +
      "LLLLBB" +
      "LLLLBB" +
      "LLHHBB",
    rooms: { A: "bedroom", K: "kitchen", L: "lounge", B: "den", H: "hall" },
    windows: [0,1,5,11,12,18,24,29,23],
    pieces: [
      { id: "shoe-rack", name: "shoe rack", owner: "Maya", shape: [[0,0],[0,1]] },
      { id: "ping-pong-table", name: "ping-pong table", owner: "Theo", shape: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]] },
      { id: "bookshelf", name: "bookshelf", owner: "June", shape: [[0,0],[0,1],[0,2]] },
      { id: "bar", name: "bar", owner: "Maya", shape: [[0,0],[0,1],[0,2],[1,0]] },
      { id: "loom", name: "loom", owner: "Theo", shape: [[0,0],[0,1],[0,2],[1,1]] },
      { id: "stool", name: "stool", owner: "June", shape: [[0,0]] },
      { id: "rug", name: "rug", owner: "Maya", shape: [[0,0],[0,1],[1,0],[1,1]] },
      { id: "corner-shelf", name: "corner shelf", owner: "Theo", shape: [[0,0],[0,1],[1,0]] },
      { id: "sofa", name: "sofa", owner: "Theo", shape: [[0,0],[0,1],[0,2]] },
      { id: "lamp", name: "lamp", owner: "Maya", shape: [[0,0]] },
      { id: "TV-stand", name: "TV stand", owner: "June", shape: [[0,0],[0,1]] },
    ],
    demands: [
      { who: "Maya", rule: ["notin","shoe-rack","B"] },
      { who: "June", rule: ["window","bookshelf"] },
      { who: "June", rule: ["in","TV-stand","A"] },
      { who: "Maya", rule: ["with","rug","shoe-rack"] },
    ],
    answer: {
      "shoe-rack": [3,9],
      "ping-pong-table": [16,17,22,23,28,29],
      "bookshelf": [12,18,24],
      "bar": [2,6,7,8],
      "loom": [13,19,20,25],
      "stool": [27],
      "rug": [4,5,10,11],
      "corner-shelf": [14,15,21],
      "lamp": [26],
      "TV-stand": [0,1],
    },
  },
  {
    id: "top-floor",
    title: "The top floor",
    story: "Third apartment in three years. There's a hall now, and a kitchen with a corner cut out of it.",
    w: 6,
    plan:
      "AAA.BB" +
      "AAASBB" +
      "AALSBB" +
      "LLLSSK" +
      "LLLLKK" +
      "LLLLKK",
    rooms: { A: "bedroom", B: "office", S: "hall", L: "lounge", K: "kitchen" },
    windows: [0,1,5,11,18,30,31,35,29],
    pieces: [
      { id: "sectional", name: "sectional", owner: "Maya", shape: [[0,0],[0,1],[0,2],[1,0]] },
      { id: "dresser", name: "dresser", owner: "Theo", shape: [[0,0],[0,1]] },
      { id: "chaise", name: "chaise", owner: "June", shape: [[0,0],[0,1],[1,1],[1,2]] },
      { id: "fish-tank", name: "fish tank", owner: "Maya", shape: [[0,0],[0,1]] },
      { id: "pool-table", name: "pool table", owner: "Theo", shape: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]] },
      { id: "speaker", name: "speaker", owner: "June", shape: [[0,0]] },
      { id: "beanbag", name: "beanbag", owner: "Maya", shape: [[0,0]] },
      { id: "bar", name: "bar", owner: "Theo", shape: [[0,0],[0,1],[0,2],[1,0]] },
      { id: "sideboard", name: "sideboard", owner: "June", shape: [[0,0],[0,1],[0,2]] },
      { id: "drum-kit", name: "drum kit", owner: "Maya", shape: [[0,0],[0,1],[0,2],[1,0],[1,1]] },
      { id: "wardrobe", name: "wardrobe", owner: "Theo", shape: [[0,0],[0,1],[0,2],[0,3]] },
      { id: "corner-desk", name: "corner desk", owner: "June", shape: [[0,0],[0,1],[1,0]] },
    ],
    demands: [
      { who: "Maya", rule: ["touch","beanbag","chaise"] },
      { who: "Theo", rule: ["in","bar","A"] },
      { who: "June", rule: ["notin","speaker","A"] },
      { who: "Theo", rule: ["window","wardrobe"] },
    ],
    answer: {
      "dresser": [0,1],
      "chaise": [19,20,26,27],
      "fish-tank": [12,13],
      "pool-table": [4,5,10,11,16,17],
      "speaker": [22],
      "beanbag": [14],
      "bar": [2,6,7,8],
      "sideboard": [9,15,21],
      "drum-kit": [23,28,29,34,35],
      "wardrobe": [30,31,32,33],
      "corner-desk": [18,24,25],
    },
  },
];
