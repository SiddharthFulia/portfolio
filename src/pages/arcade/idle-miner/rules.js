export const RULES = [
  { heading: 'Goal', body: 'Dig gold, and buy people and machines that dig for you. When it slows down, start again in a new mountain where everything counts more. Nine goals lead from the first stroke to owning all twelve kinds of helpers. The first three take a few minutes, the last ones days: the mine digs on while you are away.' },
  { heading: 'Digging', body: 'Press the rock, or hold it: every stroke brings gold at once. Space and Enter do the same. After a prestige a stroke brings as much more as everything else.' },
  { heading: 'Rooms', body: 'Every room of the mountain is something to buy: press it, or hold it to go on buying. The keys 1 to 9, 0, - and = buy the twelve in their order. A room opens as soon as you own the one before it.' },
  { heading: 'What they bring', body: 'Wooden Pickaxe, 15 gold: 0.1 a second.\nStone, 100: 1.\nIron, 1.1K: 8.\nGold, 12K: 47.\nDiamond, 130K: 260.\nAnd so on to the Planetary Core, 14T: 65M a second.\nEach one you buy makes the next of its kind dearer: ×1.15 on Medium.' },
  { heading: 'Prestige', body: 'You begin again without gold, people and machines, and keep a multiplier for good. It grows by 1 when you have mined 1B in all (100M on Easy, 10B on Hard), by 2 at four times that, by 3 at nine times, and so on.' },
  { heading: 'While you are away', body: 'The mine goes on digging: for up to 12 hours on Medium, 24 on Easy, 6 on Hard.' },
  { heading: 'Difficulty', body: 'Easy starts with 500 gold, and things grow dearer by only ×1.10. Hard starts with nothing and grows by ×1.20. Your mine stays when you switch.' },
]
// prestigeThreshold is a power of ten, like the Custom slider.
export const DIFFICULTIES = {
  Easy: { startGold: 500, costMult: 1.1, prestigeThreshold: 8, offlineCap: 24 },
  Medium: { startGold: 0, costMult: 1.15, prestigeThreshold: 9, offlineCap: 12 },
  Hard: { startGold: 0, costMult: 1.2, prestigeThreshold: 10, offlineCap: 6 },
}
export const CUSTOM_SCHEMA = {
  startGold: { label: 'Starting gold', min: 0, max: 5000, step: 100, default: 0 },
  costMult: { label: 'Each one dearer by ×', min: 1.05, max: 1.3, step: 0.01, default: 1.15 },
  prestigeThreshold: { label: 'Prestige at 10 to the power of', min: 6, max: 15, step: 1, default: 9 },
  offlineCap: { label: 'Digs without you for (hours)', min: 1, max: 48, step: 1, default: 12 },
}
