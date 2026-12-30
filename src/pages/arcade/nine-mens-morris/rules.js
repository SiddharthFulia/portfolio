// Nine Men's Morris: the words of the rule book, the difficulties and what Custom offers.

export const RULES = [
  { heading: 'Goal', body: 'Leave the computer with two stones, or with no stone that can move. You play the orange stones, the computer the blue ones. You begin.' },
  { heading: 'First: lay your stones', body: 'You and the computer take turns to lay a stone on a free point, until all nine of each side are on the board. The points where you can lay one shine.' },
  { heading: 'Mills', body: 'Three of your stones in a row along a line are a mill. Every time you close one, you take a stone of the computer. A stone that is in a mill is safe, as long as there is another one to take. The line of a closed mill keeps shining.' },
  { heading: 'Then: move', body: 'When all stones are laid, you push one of yours along a line to the next free point. Click the stone and then the point, or pull the stone there. You can open a mill and close it again.' },
  { heading: 'With three stones left', body: 'A side with only three stones may put one on any free point of the board.' },
  { heading: 'A draw', body: 'When both sides have made 50 moves in a row without a mill, the game is a draw.' },
  { heading: 'How the computer plays', body: 'On Easy it has no plan: it closes a mill if it can, gets in the way of yours, and else moves anywhere. From Medium on it tries every move, every answer to it, and so on. Now and then it overlooks its best move and makes the next best, but never when it can close a mill with it. It counts the stones, the mills, the lines where one more stone would close a mill, and how many moves each side has. While it thinks, the point it likes best so far shines blue, and the lizard runs there.' },
  { heading: 'Difficulty', body: 'On Easy it only looks at the next move, on Medium 2 moves ahead and on Hard 4, where a mill is worth more to it. In one of ten turns it overlooks something, on Easy the mill you are about to close. Custom lets you set all of that, and two rules: whether a side with three stones may go anywhere, and whether a mill you have just opened counts when you close it with your next move.' },
]

export const DIFFICULTIES = {
  Easy:   { aiDepth: 1, slips: 1, phaseEval: 0.6, millRepeat: true,  flyingEnabled: true  },
  Medium: { aiDepth: 2, slips: 1, phaseEval: 1.0, millRepeat: true,  flyingEnabled: true  },
  Hard:   { aiDepth: 4, slips: 1, phaseEval: 1.6, millRepeat: true,  flyingEnabled: true  },
}

export const CUSTOM_SCHEMA = {
  aiDepth:       { label: 'Looks ahead',              min: 1, max: 7, step: 1,   default: 4 },
  slips:         { label: 'Overlooks, in 10 moves',   min: 0, max: 9, step: 1,   default: 0 },
  phaseEval:     { label: 'Worth of a mill',          min: 0.2, max: 2.5, step: 0.1, default: 1.0 },
  millRepeat:    { label: 'A mill may close again',   min: 0, max: 1, step: 1,   default: 1 },
  flyingEnabled: { label: 'Go anywhere with three',   min: 0, max: 1, step: 1,   default: 1 },
}
