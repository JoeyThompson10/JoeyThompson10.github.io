// The cases. Each one is proven by check.mjs to have exactly one route that makes exactly one guard a liar.
//
// Rooms are numbered from 0, left to right, top to bottom, `w` to a row.
// in, out: the rooms with the doors.  gems: where each gem was.
// guards:  each guard's claim. What every kind of claim means is in rules.js.
// answer:  the route, door to door.

export const CASES = [
  {
    id: "east-gallery",
    title: "The east gallery",
    story: "Two gems gone from a gallery with four guards on duty. One of the four let the thief in, and is lying to cover it.",
    w: 4,
    h: 4,
    in: 2,
    out: 13,
    gems: [
      { kind: "ruby", cell: 7 },
      { kind: "emerald", cell: 1 },
    ],
    guards: [
      { name: "Okafor", claim: ["straight",10] },
      { name: "Lindqvist", claim: ["rooms",11] },
      { name: "Mendez", claim: ["row",2,3] },
      { name: "Tran", claim: ["row",3,0] },
    ],
    answer: [2,1,0,4,5,6,7,11,10,9,13],
  },
  {
    id: "jewel-wing",
    title: "The jewel wing",
    story: "Three gems this time, and five guards who all swear they did their jobs. Four of them did.",
    w: 5,
    h: 5,
    in: 15,
    out: 3,
    gems: [
      { kind: "ruby", cell: 2 },
      { kind: "emerald", cell: 24 },
      { kind: "sapphire", cell: 21 },
    ],
    guards: [
      { name: "Whitlock", claim: ["row",2,2] },
      { name: "Abara", claim: ["before","ruby","emerald"] },
      { name: "Kowalski", claim: ["col",0,1] },
      { name: "Nair", claim: ["row",1,2] },
      { name: "Delacroix", claim: ["quiet",18] },
    ],
    answer: [15,16,21,22,23,24,19,14,13,8,7,2,3],
  },
  {
    id: "vault-floor",
    title: "The vault floor",
    story: "Four gems, six guards, and a thief who clearly knew the building. Somebody drew them a map.",
    w: 5,
    h: 5,
    in: 5,
    out: 23,
    gems: [
      { kind: "ruby", cell: 11 },
      { kind: "emerald", cell: 20 },
      { kind: "sapphire", cell: 2 },
      { kind: "pearl", cell: 7 },
    ],
    guards: [
      { name: "Brandt", claim: ["before","emerald","ruby"] },
      { name: "Osei", claim: ["row",3,3] },
      { name: "Vasquez", claim: ["quiet",6] },
      { name: "Hale", claim: ["turned",19] },
      { name: "Imani", claim: ["col",2,3] },
      { name: "Roark", claim: ["col",3,2] },
    ],
    answer: [5,10,15,20,21,16,11,12,7,2,3,4,9,14,19,24,23],
  },
];
