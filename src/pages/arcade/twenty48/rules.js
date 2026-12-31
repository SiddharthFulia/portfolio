// 2048: the words of the rule book, the difficulties and what Custom offers.

export const RULES = [
  { heading: 'Goal', body: 'Slide the tiles until two with the same number meet: they become one tile with the sum. Make the target tile, 2048 on Medium. After that you can go on for bigger ones.' },
  { heading: 'Controls', body: 'The arrow keys or WASD slide all tiles to one side, held down they go on. With a finger or the mouse, swipe anywhere on the bench. U or Z takes a move back. Space or P pauses.' },
  { heading: 'Scoring', body: 'Every tile you make pays its number: 4 and 4 become 8 and pay 8 points. Each size of the board has a best score of its own.' },
  { heading: 'New tiles', body: 'After every move one new tile lies on a random free place. Nine times out of ten it is a 2, else a 4.' },
  { heading: 'The woods', body: 'Every number is a wood of its own, from birch for 2 to ebony with brass for 2048. The board of samples shows which ones you have made in this game and which one is the target.' },
  { heading: 'The end', body: 'The game ends when the board is full and no two neighbours are equal. You can still take back a move then, if one is left. On Easy it is five at once, enough to try another way.' },
  { heading: 'Difficulty', body: 'Easy asks for 256 on a board of 4 × 4, and you can go back up to 20 moves. Medium asks for 2048 on the same board, with 5 moves. Hard is 5 × 5 with 4096 and a single move. With Custom you set all of it yourself.' },
]

export const DIFFICULTIES = {
  Easy:   { size: 4, undoBudget: 20, target: 256 },
  Medium: { size: 4, undoBudget: 5,  target: 2048 },
  Hard:   { size: 5, undoBudget: 1,  target: 4096 },
}

export const CUSTOM_SCHEMA = {
  size:       { label: 'Tiles in a row',   min: 3,   max: 6,    step: 1,   default: 4 },
  undoBudget: { label: 'Moves to go back', min: 0,   max: 30,   step: 1,   default: 5 },
  target:     { label: 'Target tile',      min: 512, max: 8192, step: 512, default: 2048 },
}
