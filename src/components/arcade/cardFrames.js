// Which part of a game's preview its card shows. The previews are pictures of
// the stage, 8:5 like the card. Most cards show all of it; a board that is
// taller than it is wide, or that has buttons beside it, comes closer.
//
// slug: [left, top, width] in percent of the picture; the height follows. Good
// for the picture and for the clip, so nothing jumps when the clip starts.
const FRAMES = {
  breakout: [8, 8, 84],
  frogger: [18, 14, 64],
  tetris: [20, 38, 60],
  twenty48: [4, 38, 60],
  sudoku: [4, 19, 60],
  minesweeper: [7, 20, 60],
  wordle: [1, 1, 60],
  slitherlink: [4, 34, 60],
  nurikabe: [4, 2, 60],
  nonogram: [4, 8, 60],
  hitori: [5, 20, 60],
  masyu: [5, 20, 60],
  kakuro: [5, 34, 60],
  'lights-out': [5, 36, 60],
  'bridges-hashi': [4, 4, 60],
  'peg-solitaire': [7, 20, 60],
  'rush-hour': [3, 22, 60],
  sokoban: [20, 18, 60],
  checkers: [20, 20, 60],
  'chinese-checkers': [20, 20, 60],
  'connect-four': [17, 20, 66],
  reversi: [18, 14, 64],
  'nine-mens-morris': [18, 14, 64],
  pinball: [24, 3, 52],
  'doodle-jump': [20, 26, 60],
  'icy-tower': [22, 34, 56],
  flappy: [8, 14, 78],
  galaga: [20, 6, 60],
  pacman: [19, 30, 62],
  centipede: [20, 2, 60],
  tempest: [15, 10, 70],
  'bullet-hell': [22, 2, 56],
  'city-builder': [6, 26, 62],
  'mini-rts': [2, 2, 58],
  'farming-sim': [6, 20, 66],
  'idle-miner': [6, 32, 66],
  'fishing-sim': [0, 0, 74],
}

export function cardFrame(slug) {
  const f = FRAMES[slug]
  return f && { poster: f, clip: f }
}
