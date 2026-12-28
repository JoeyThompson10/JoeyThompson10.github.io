// The cases. Each one is proven by check.mjs to have exactly one answer.
//
// tree:   { who, partner, kids }. A number is an empty place; a string is a name already on the tree.
//         `who` is the blood relative, `partner` the one who married in.
// names:  everyone who turned up. There is one more name than there are places.
// gossip: what people are saying. What every kind of line means is in rules.js.
// answer: the name for each place, by number. The name that is missing is the one who is not family.

export const CASES = [
  {
    id: "pell",
    title: "The Pell wake",
    story: "Hester and Amos Pell are gone, and six people have come to hear the will read. The family tree only has room for five.",
    tree: { who: "Hester", partner: "Amos", kids: [
      { who: 0, partner: 1, kids: [
        { who: 2 },
        { who: 3 },
      ] },
      { who: 4 },
    ] },
    names: ["Dot","Fern","Gus","Ines","Opal","Walt"],
    gossip: [
      ["siblings","Dot","Gus"],
      ["grandchild","Fern","Hester"],
      ["noKids","Walt"],
      ["oneOf","Gus","Opal","Dot"],
    ],
    answer: ["Dot","Ines","Fern","Opal","Gus"],
  },
  {
    id: "garrow",
    title: "The Garrow reunion",
    story: "Maud and Silas Garrow had two children and three grandchildren. Eight people are sitting in the family pew.",
    tree: { who: "Maud", partner: "Silas", kids: [
      { who: 0, partner: 1, kids: [
        { who: 2 },
        { who: 3 },
      ] },
      { who: 4, partner: 5, kids: [
        { who: 6 },
      ] },
    ] },
    names: ["Clem","Etta","Hugh","Iris","Jem","Lola","Ned","Pia"],
    gossip: [
      ["single","Etta"],
      ["cousins","Lola","Pia"],
      ["siblings","Lola","Ned"],
      ["siblings","Iris","Jem"],
      ["kids","Jem",1],
      ["oneOf","Ned","Hugh","Clem"],
    ],
    answer: ["Iris","Clem","Lola","Ned","Jem","Hugh","Pia"],
  },
  {
    id: "voss",
    title: "Four generations of Voss",
    story: "Agnes and Otto Voss lived to meet a great-grandchild. Eleven people say they are family. Ten of them are.",
    tree: { who: "Agnes", partner: "Otto", kids: [
      { who: 0, partner: 1, kids: [
        { who: 2 },
        { who: 3 },
      ] },
      { who: 4, partner: 5, kids: [
        { who: 6, partner: 7, kids: [
          { who: 8 },
        ] },
      ] },
      { who: 9 },
    ] },
    names: ["Bea","Cal","Dee","Eli","Flo","Gil","Hal","Ivy","Jon","Kit","Lou"],
    gossip: [
      ["noKids","Ivy"],
      ["married","Bea","Gil"],
      ["child","Cal","Flo"],
      ["siblings","Flo","Ivy"],
      ["cousins","Dee","Gil"],
      ["noKids","Jon"],
      ["kids","Lou",1],
      ["child","Kit","Gil"],
      ["oneOf","Eli","Jon","Agnes"],
    ],
    answer: ["Flo","Hal","Dee","Cal","Eli","Lou","Gil","Bea","Kit","Ivy"],
  },
];
