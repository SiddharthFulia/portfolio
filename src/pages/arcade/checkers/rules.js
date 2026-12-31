// Checkers: the words of the rule book, the difficulties and what Custom offers.

export const RULES = [
  { heading: 'Goal', body: 'Take all pieces of the computer, or leave it without a move. You play the red pieces at the bottom, the computer the dark ones at the top. You move first.' },
  { heading: 'Moving', body: 'Pieces stand and move on the dark squares only. A plain piece goes one square forward at an angle. Click a piece and then a ring of light, or pull the piece there.' },
  { heading: 'Jumping', body: 'If a piece of the other side is next to yours and the square behind it is free, you jump over it and take it. Who can jump must jump: the pieces that can are lifted and have a ring. If the same piece can jump again after landing, it goes on in the same move.' },
  { heading: 'Two ways', body: 'Sometimes a piece can reach the same square by two ways. Click the first square of the way you want, then the last one.' },
  { heading: 'Kings', body: 'A piece that reaches the far row gets a second piece on top and a crown, and its move ends there. A king moves and jumps forward and back.' },
  { heading: 'A draw', body: 'When both sides have made 40 moves in which nothing was taken and only kings moved, the game is a draw.' },
  { heading: 'Taking a move back', body: 'Undo, or U, takes back your last move and the answer to it, as often as you like.' },
  { heading: 'How the computer plays', body: 'It tries every move, every answer to it, and so on, as many moves ahead as the difficulty allows. Now and then it overlooks its best move and makes the next best, but never when it can jump. It counts the pieces, what a king is worth, how far the plain pieces have come and who holds the middle. While it thinks, the piece it likes best so far is lifted, and the great tit has a look at it.' },
  { heading: 'Difficulty', body: 'Easy only looks at its own next move, so it does not see what you will take. Medium looks 2 moves ahead, its move and your answer, and Hard 5. A king counts as 2, 3 or 4 pieces. All of them overlook something in one of ten turns. Custom lets you set all of that, whether you must jump, and whether one move may take several pieces.' },
]

export const DIFFICULTIES = {
  Easy:   { aiDepth: 1, slips: 1, kingValue: 2, forcedCapture: true, multiJump: true },
  Medium: { aiDepth: 2, slips: 1, kingValue: 3, forcedCapture: true, multiJump: true },
  Hard:   { aiDepth: 5, slips: 1, kingValue: 4, forcedCapture: true, multiJump: true },
}

export const CUSTOM_SCHEMA = {
  aiDepth:       { label: 'Looks ahead',               min: 1, max: 9, step: 1, default: 6 },
  slips:         { label: 'Overlooks, in 10 moves',    min: 0, max: 9, step: 1, default: 0 },
  kingValue:     { label: 'Worth of a king',           min: 2, max: 5, step: 1, default: 3 },
  forcedCapture: { label: 'You must jump',             min: 0, max: 1, step: 1, default: 1 },
  multiJump:     { label: 'Several jumps in one move', min: 0, max: 1, step: 1, default: 1 },
}
