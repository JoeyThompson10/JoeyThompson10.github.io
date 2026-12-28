// The cases. Each one is proven by check.mjs to have exactly one answer, and to be solvable
// one square at a time with no guessing.
//
// map:    the deck, read left to right, top to bottom, `w` squares to a row.
//         . parking space, # pillar, 0-9 a camera and how many cars it sees
// rows:   the gate counter for each aisle, top to bottom
// answer: the squares that hold a car, counted from 0

export const CASES = [
  {
    id: "level-1",
    title: "Level 1",
    story: "Someone walked out of the arena with the cash box and drove off. The getaway car is still parked on this level, in the one spot no camera covers.",
    w: 5,
    h: 5,
    map: "..3.2......##..2...1.....",
    rows: [2, 1, 3, 0, 1],
    answer: [1, 3, 7, 10, 13, 14, 20],
  },
  {
    id: "level-2",
    title: "Level 2",
    story: "Same garage, a bigger level and one more camera. The driver knew exactly where to leave it.",
    w: 6,
    h: 6,
    map: "....3...5..##..............33..3#...",
    rows: [1, 4, 2, 0, 3, 0],
    answer: [1, 6, 7, 9, 10, 16, 17, 25, 26, 29],
  },
  {
    id: "roof",
    title: "The roof",
    story: "Six cameras and a lot of pillars. Half of them point at nothing useful, which is how the garage got robbed in the first place.",
    w: 6,
    h: 6,
    map: "..3...11..#...13#............##.2...",
    rows: [3, 0, 1, 4, 0, 1],
    answer: [3, 4, 5, 17, 18, 19, 20, 21, 33],
  },
];
