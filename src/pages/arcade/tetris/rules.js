// Tetris: the words of the rule book, the difficulties and what Custom offers.

export const RULES = [
  { heading: 'Goal', body: 'Seven shapes of glass fall into a mould ten columns wide and twenty rows high. Fill a row from side to side and it melts away. With enough rows you have won, 25 on Easy and 60 on Medium and Hard, and you can go on for more. The game ends when a new piece finds no room at the top.' },
  { heading: 'Controls', body: '← and → move the piece, held down they keep going. ↑ or X turns it, Z turns it back. ↓ lets it fall faster, Space drops it at once. C or Shift puts it on the Hold rack, once for each piece. P pauses.\nWith a finger or the mouse: drag to move, tap to turn, flick down or swipe up to drop, tap the Hold rack to hold.' },
  { heading: 'Scoring', body: 'One row pays 100, two 300, three 500, four at once 800, each times the level. Rows cleared by one piece after the other pay 50 more each time, times the level. Every row a piece falls pays 1 point with ↓ and 2 with Space.' },
  { heading: 'T-spins', body: 'Turn the T last, so that three of the four corners around its middle are taken: that is a T-spin. With one, two or three rows it pays 800, 1,200 or 1,600, without a row 400. If a corner beside its nose is free it is a small one and pays 100 without a row, 200 with one and 400 with two.' },
  { heading: 'Back to back', body: 'Four rows at once, or a T-spin with a row, pays half as much again if the clear before it was one of the two as well.' },
  { heading: 'Levels', body: 'The trough under the mould shows the way to the next level: every ten rows it is full. Each level is faster, burns with another flame and pays more. A piece takes 0.8 seconds for a row in level 1, 0.4 in level 6 and 0.05 in level 15.' },
  { heading: 'What comes next', body: 'The rack on the right shows the next pieces. All seven shapes come once, in any order, before one comes again. The pale outline at the bottom shows where the piece will land.' },
  { heading: 'Help of the furnace', body: 'On Easy the game does not end the first three times the mould is full: the lowest ten rows melt away, and you go on. They do not count as filled and pay nothing.' },
  { heading: 'Difficulty', body: 'Easy shows five pieces in advance, waits longer before a piece sets and helps three times. Medium shows three. Hard starts at level 5, shows one and hardly waits. With Custom you set all of it yourself.' },
]

export const DIFFICULTIES = {
  Easy:   { startLevel: 1, previewCount: 5, lockDelay: 700, clearDelay: 300, goal: 25, melts: 3 },
  Medium: { startLevel: 1, previewCount: 3, lockDelay: 500, clearDelay: 200, goal: 60, melts: 0 },
  Hard:   { startLevel: 5, previewCount: 1, lockDelay: 250, clearDelay: 80,  goal: 60, melts: 0 },
}

export const CUSTOM_SCHEMA = {
  startLevel:   { label: 'Starting level',    min: 1,  max: 15,  step: 1,  default: 1 },
  previewCount: { label: 'Pieces in advance',   min: 0,  max: 6,   step: 1,  default: 3 },
  lockDelay:    { label: 'Time to set (ms)',  min: 100,max: 1200,step: 50, default: 500 },
  clearDelay:   { label: 'Melting time (ms)', min: 0,  max: 500, step: 20, default: 200 },
  goal:         { label: 'Rows to win',       min: 10, max: 200, step: 5,  default: 60 },
  melts:        { label: 'Help of the furnace', min: 0, max: 5,  step: 1,  default: 0 },
}
