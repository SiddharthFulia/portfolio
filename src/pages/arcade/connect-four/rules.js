// Connect Four: the words of the rule book, the difficulties and what Custom offers.

export const RULES = [
  { heading: 'Goal', body: 'Be the first to line up four of your discs in a row — horizontally, vertically or diagonally — on the 7-column, 6-row board.' },
  { heading: 'How discs fall', body: 'Choose a column to drop your disc. It lands on the lowest empty place in that column. You cannot leave a disc in mid-air — gravity always applies.' },
  { heading: 'Turn order', body: 'You (gold) move first unless you let the computer begin ("It begins"). After each of your discs the computer drops one of its own. If all 42 places fill without four in a row, the game is a draw.' },
  { heading: 'Winning lines', body: 'There are 69 possible fours on the board. Blocks are as important as attacks — two columns your opponent would have to close at the same time usually decide the game.' },
  { heading: 'How the computer plays', body: 'On Easy it has no plan: it takes a four, closes yours, and drops its other discs anywhere. From Medium on it tries every column, then every answer to it, and so on, as many moves ahead as the difficulty allows. Now and then it overlooks its best column and takes the next best, but never when that is its four. While it thinks, its disc hovers over the column it likes best so far.' },
  { heading: 'Difficulty', body: 'On Easy it only sees fours, in one of ten turns it does not see yours, and you can undo three times. Medium looks 4 moves ahead with one undo, Hard 7 without undo, and there the computer says what it thinks of its position. Both overlook something in one of ten turns. In Custom you set all of that yourself, and a time per move if you like: when it runs out, a disc drops in a random column.' },
  { heading: 'Warn me', body: 'With this on, the place where the computer would have four with its next disc is marked. It is off until you turn it on.' },
]

export const DIFFICULTIES = {
  Easy:   { aiDepth: 1, slips: 1, moveTimer: 0, undoCount: 3, showAnalysis: false },
  Medium: { aiDepth: 4, slips: 1, moveTimer: 0, undoCount: 1, showAnalysis: false },
  Hard:   { aiDepth: 7, slips: 1, moveTimer: 0, undoCount: 0, showAnalysis: true  },
}

export const CUSTOM_SCHEMA = {
  aiDepth:      { label: 'Looks ahead', min: 1, max: 9,  step: 1, default: 6 },
  slips:        { label: 'Overlooks, in 10 moves', min: 0, max: 9, step: 1, default: 0 },
  moveTimer:    { label: 'Seconds, 0 = off', min: 0, max: 60, step: 5, default: 20 },
  undoCount:    { label: 'Undos', min: 0, max: 10, step: 1, default: 1 },
  showAnalysis: { label: 'Show its opinion', min: 0, max: 1, step: 1, default: 0 },
}
