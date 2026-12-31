// Reversi: the words of the rule book, the difficulties and what Custom offers.

export const RULES = [
  { heading: 'Goal', body: 'Have more stones with your side up than the computer when nobody can move any more. You are slate, the computer is mother-of-pearl.' },
  { heading: 'Starting position', body: 'Four stones lie crosswise in the middle: pearl on d4 and e5, slate on e4 and d5. You move first.' },
  { heading: 'Your move', body: 'Lay a stone so that one or more stones of the computer lie in a straight line between it and another stone of yours, along a row, a column or a diagonal. All of them turn over and are yours. The squares where that is possible have a grain of gold. Point at one, or keep your finger on it, and the stones that would turn lift a little.' },
  { heading: 'Passing', body: 'Without a possible move you pass, and so does the computer. When neither of you can move, the game is over, usually with a full board. As many stones on both sides is a draw.' },
  { heading: 'Corners', body: 'A stone in a corner can never be turned again, so the four corners are the best squares. The squares next to a free corner are the most dangerous: from there the other side gets into it.' },
  { heading: 'How the computer plays', body: 'On Easy it takes a corner if it can, else the move that turns the most stones. From Medium on it tries every move, every answer to it, and so on, but no more than 12,000 boards. It counts corners and edges, how many moves each side has, and how many stones stand open. With few empty squares left it plays the game through to the last stone, as far as those boards allow. Now and then it overlooks its best move and takes the next best, but never when that is a corner. While it thinks, the dragonfly hovers over the square it likes best so far.' },
  { heading: 'Difficulty', body: 'Easy only looks at its own next move, Medium 2 moves ahead and Hard 3. Medium plays the last 6 empty squares through to the end, Hard the last 8. Medium overlooks something in four of ten turns, Easy and Hard in one. Custom lets you set how far it looks, how often it overlooks something, from how many empty squares it counts to the end, and what squares and free moves are worth to it.' },
]

export const DIFFICULTIES = {
  Easy:   { aiDepth: 1, slips: 1, endgameEmpties: 0, posWeightMul: 0.5, mobilityMul: 0.5 },
  Medium: { aiDepth: 2, slips: 4, endgameEmpties: 6, posWeightMul: 1.0, mobilityMul: 1.0 },
  Hard:   { aiDepth: 3, slips: 1, endgameEmpties: 8, posWeightMul: 1.5, mobilityMul: 2.0 },
}

export const CUSTOM_SCHEMA = {
  aiDepth:        { label: 'Looks ahead',              min: 1, max: 9,  step: 1,   default: 6 },
  slips:          { label: 'Overlooks, in 10 moves',   min: 0, max: 9,  step: 1,   default: 0 },
  endgameEmpties: { label: 'Counts to the end from',   min: 4, max: 12, step: 1,   default: 10 },
  posWeightMul:   { label: 'Worth of good squares',    min: 0, max: 3,  step: 0.1, default: 1.0 },
  mobilityMul:    { label: 'Worth of free moves',      min: 0, max: 3,  step: 0.1, default: 1.0 },
}
