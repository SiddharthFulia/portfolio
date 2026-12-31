// Chinese Checkers: the words of the rule book, the difficulties and what Custom offers.

export const RULES = [
  { heading: 'Goal', body: 'Bring all ten of your marbles into the point of the star across from you, before the other side has done the same. You play the blue marbles at the bottom and begin; your goal is the point at the top.' },
  { heading: 'A step', body: 'Move a marble into a free hole right beside it. Click the marble and then a shining hole, or pull it there.' },
  { heading: 'Jumps', body: 'Or jump over a marble next to it, yours or not, into the free hole straight behind. From there the marble may jump on in the same move, as often as it can. Holes you reach with a step shine white, holes you reach with jumps shine gold. No marble is ever taken.' },
  { heading: 'Marbles left behind', body: 'If the other side leaves marbles standing in your goal, fill the holes around them: the goal counts when it is full and more than half of its marbles are yours.' },
  { heading: 'Home is home', body: 'A marble that has come into its goal may still move inside it, but not leave it. Every marble that comes home lights a star beside the board.' },
  { heading: 'Two players', body: 'With "2 players" you share the screen: blue moves first, then red.' },
  { heading: 'How the computer plays', body: 'It looks at every move of every marble and counts how far all marbles of both sides still have to go. From Medium on it follows its ten best moves, your ten best answers, and so on. Now and then it overlooks its best move and makes the next best, but never the one that wins. The comet flies to the hole it is looking at.' },
  { heading: 'Difficulty', body: 'Easy takes one of its three best moves. Medium and Hard look 3 moves ahead, Master 4. Medium overlooks something in four of ten turns, Hard in one, Master never. Hard and Master like long rows of jumps, and the holes have four tones: jumps always end on the tone they started from. Custom lets you set all of it.' },
]

export const DIFFICULTIES = {
  Easy:   { aiLookahead: 1, slips: 0, chainStyle: 0, hexColorMode: false },
  Medium: { aiLookahead: 3, slips: 4, chainStyle: 0, hexColorMode: false },
  Hard:   { aiLookahead: 3, slips: 1, chainStyle: 1, hexColorMode: true  },
  Master: { aiLookahead: 4, slips: 0, chainStyle: 1, hexColorMode: true  },
}

export const CUSTOM_SCHEMA = {
  aiLookahead:  { label: 'How good it is',            min: 1, max: 4, step: 1, default: 2 },
  slips:        { label: 'Overlooks, in 10 moves',    min: 0, max: 9, step: 1, default: 0 },
  chainStyle:   { label: 'It likes long jumps',       min: 0, max: 1, step: 1, default: 1 },
  hexColorMode: { label: 'Holes in four tones',       min: 0, max: 1, step: 1, default: 0 },
}
