export const RULES = [
  { heading: 'Goal', body: 'Fill the catch book: ten kinds of fish in four waters. Every catch brings XP, and XP opens deeper water and better lures. With the tenth kind the book is full, and you can fish on for as long as you like. Your log is kept.' },
  { heading: 'Cast', body: 'Hold on the water. A marker runs down to show how deep the lure will go, and which fish take it there. Dark shapes are fish you have not caught yet. Let go to cast.' },
  { heading: 'Strike', body: 'Fish come from both sides and look at the lure. When one bites, a ring runs down for half a second. Press before it is gone.' },
  { heading: 'Reel in', body: 'Turn left, right, left, right. Each right turn brings the fish 8 m nearer and takes 6 % off the line. The same side twice adds 15 %. The fish pulls all the time, a heavy one harder. At 100 % the line snaps. Under 5 % it goes slack and the fish gets off, unless it is within 30 m.\nHolding turns by itself, about five times a second. That is enough for every fish on Easy and Medium, if you start at once.' },
  { heading: 'Waters', body: 'Shallow, to 30 m: minnow, perch.\nMid Water, to 60 m, from 80 XP: bass, trout, catfish.\nDeep Sea, to 90 m, from 300 XP: tuna, swordfish, grouper, shark.\nAbyss, to 100 m, from 900 XP: anglerfish.' },
  { heading: 'Lures', body: 'Basic: minnow and perch.\nSpinner, from 100 XP: also bass, trout and catfish.\nJig, from 400 XP: also tuna, swordfish and grouper.\nDeep-Sea, from 1,200 XP: also shark and anglerfish.\nWith a better lure the fish bite sooner, twice as fast with the last one.' },
  { heading: 'Difficulty', body: 'Easy: casts reach all the way down, a strong line, and the rare fish of each water twice as often. Medium: casts reach 96 m, and the line is a little weaker. Hard: casts reach 70 m, a weak line, rare fish half as often, and only the five kinds of the upper two waters. Your log goes on with every difficulty.' },
]
export const DIFFICULTIES = {
  Easy: { castCeiling: 1, lineStrength: 1.4, fishVariety: 10, rareFishRate: 2 },
  Medium: { castCeiling: 0.96, lineStrength: 1.2, fishVariety: 10, rareFishRate: 1 },
  Hard: { castCeiling: 0.7, lineStrength: 0.7, fishVariety: 5, rareFishRate: 0.5 },
}
export const CUSTOM_SCHEMA = {
  castCeiling: { label: 'How deep a cast goes', min: 0.4, max: 1, step: 0.05, default: 0.9 },
  lineStrength: { label: 'Strength of the line', min: 0.5, max: 2, step: 0.1, default: 1 },
  fishVariety: { label: 'Kinds of fish', min: 3, max: 10, step: 1, default: 10 },
  rareFishRate: { label: 'Rare fish', min: 0.1, max: 3, step: 0.1, default: 1 },
}
