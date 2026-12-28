// The cases. Each one is proven by check.mjs to have exactly one answer, and to be solvable one
// message at a time with no guessing.
//
// facts:    each thing a profile can say, as [how to say it is true, how to say it is not].
// people:   who is in the chat, and which facts are true of each. Anything not listed is not true.
// messages: `text` is what was sent. `tells` is what those words give away; rules.js explains
//           each kind. The words and the tells have to agree, so change them together.
// answer:   who sent each message, as a position in `people`.

export const CASES = [
  {
    id: "lake-house",
    title: "The lake house",
    story: "Four friends, one weekend away, and somebody told Tyler. Tyler was very much not invited.",
    group: "Lake house (NO Tyler)",
    facts: {
      car: ["has a car", "has no car"],
      veg: ["is vegetarian", "eats meat"],
      dog: ["owns the dog", "does not own the dog"],
      sat: ["works Saturdays", "has Saturdays off"],
    },
    people: [
      { name: "Dani", facts: ["car", "veg"] },
      { name: "Priya", facts: ["car", "sat"] },
      { name: "Marcus", facts: ["dog"] },
      { name: "Jo", facts: ["veg", "sat"] },
    ],
    messages: [
      { text: "Who's driving on Saturday? I've got the whole day free and three spare seats in my car.", tells: [["is", "car"], ["isnt", "sat"]] },
      { text: "Not me. I'm at work till two, and somebody will have to fetch me from the station because I don't have a car.", tells: [["is", "sat"], ["isnt", "car"]] },
      { text: "Marcus, is the dog coming again? The back seat of my car still smells of lake.", tells: [["names", "Marcus"], ["is", "car"]] },
      { text: "She's my dog. Where I go, she goes.", tells: [["is", "dog"]] },
      { text: "She can ride in my car. I'm vegetarian, not a monster.", tells: [["reply", 3], ["is", "car"], ["is", "veg"]] },
      { text: "Can we stop somewhere with a vegetarian option for me? I am not living on gas station fries again.", tells: [["is", "veg"]] },
      { text: "Dani, you're driving, you pick. I'll have been at work since six, so I'll eat anything.", tells: [["names", "Dani"], ["is", "sat"]] },
    ],
    answer: [0, 3, 1, 2, 0, 3, 1],
  },
  {
    id: "surprise-party",
    title: "The surprise party",
    story: "Five people planned a surprise party for Sam. Sam walked in on Friday already knowing about the cake.",
    group: "Sam's 30th (shhh)",
    facts: {
      flat: ["lives with Sam", "does not live with Sam"],
      bakes: ["bakes", "does not bake"],
      van: ["has a van", "has no van"],
      nights: ["works nights", "works days"],
    },
    people: [
      { name: "Dani", facts: ["flat"] },
      { name: "Priya", facts: ["bakes"] },
      { name: "Marcus", facts: ["nights"] },
      { name: "Jo", facts: ["bakes", "van"] },
      { name: "Teo", facts: ["van", "nights"] },
    ],
    messages: [
      { text: "Sam's home at seven on Friday. I'll keep her out of the apartment till then. We live together, she won't suspect a thing.", tells: [["is", "flat"]] },
      { text: "I'll bake the cake. Lemon, three layers.", tells: [["is", "bakes"]] },
      { text: "Priya, your last cake was soup. I live with Sam, I still hear about it.", tells: [["names", "Priya"], ["is", "flat"]] },
      { text: "I can bring the chairs over in my van after lunch. I finish work at noon.", tells: [["is", "van"], ["isnt", "nights"]] },
      { text: "I can't help set up, I'm on nights all week. And I've no van, so I can't carry anything either.", tells: [["is", "nights"], ["isnt", "van"]] },
      { text: "Make it chocolate, Sam hates lemon. I'd bake it myself, but I'll be driving chairs around in my van all afternoon.", tells: [["reply", 1], ["is", "bakes"], ["is", "van"]] },
      { text: "Marcus, can you get balloons? Not the sad ones from last year.", tells: [["names", "Marcus"]] },
      { text: "On it. I'll grab them on my way home from my night shift.", tells: [["is", "nights"]] },
      { text: "And nobody tell Sam. Teo, I mean you. I am not spending two days baking for a surprise she already knows about.", tells: [["names", "Teo"], ["is", "bakes"]] },
    ],
    answer: [0, 1, 0, 3, 2, 3, 4, 2, 1],
  },
  {
    id: "the-ex",
    title: "The ex",
    story: "Everything said in this chat reaches Dani's ex within the hour. Five people are in it. One of them is forwarding it.",
    group: "do NOT add Tyler",
    facts: {
      gym: ["climbs", "does not climb"],
      cat: ["has a cat", "has no cat"],
      away: ["is in Lisbon this week", "is in town this week"],
      bar: ["works at the bar", "does not work at the bar"],
    },
    people: [
      { name: "Dani", facts: ["cat"] },
      { name: "Priya", facts: ["gym", "away"] },
      { name: "Marcus", facts: ["bar"] },
      { name: "Jo", facts: ["gym", "cat"] },
      { name: "Teo", facts: ["bar", "away"] },
    ],
    messages: [
      { text: "Tyler just liked a photo of my cat. I only ever posted it in here. I don't climb and I don't work at the bar, so I never see his friends. Who showed him?", tells: [["is", "cat"], ["isnt", "gym"], ["isnt", "bar"]] },
      { text: "Not me. I've been in Lisbon since Monday and my phone barely works.", tells: [["is", "away"]] },
      { text: "Same, I'm in Lisbon too. But somebody in here is still talking to him.", tells: [["is", "away"]] },
      { text: "You climb with his sister every Tuesday. I'm stuck in town all week, I notice these things.", tells: [["you", "gym"], ["isnt", "away"]] },
      { text: "We climb at the same wall, that's all, and I'm in Lisbon. You work at the bar, Marcus. You pour him a pint every Friday.", tells: [["reply", 3], ["is", "gym"], ["is", "away"], ["names", "Marcus"], ["you", "bar"]] },
      { text: "I work at the bar. I can't refuse to serve the man.", tells: [["is", "bar"]] },
      { text: "Can everyone stop. Jo, you've been very quiet.", tells: [["names", "Jo"]] },
      { text: "I'm here. I was feeding my cat.", tells: [["is", "cat"]] },
      { text: "I fly back from Lisbon on Sunday. If this is still going on then, I'm leaving the group.", tells: [["is", "away"]] },
    ],
    answer: [0, 4, 1, 2, 1, 2, 0, 3, 4],
  },
];
