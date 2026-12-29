// Which part of a game's preview its card shows. The previews are pictures of
// the whole page; on a card that leaves the game a small spot in the middle.
//
// slug: [left, top, width of the poster, left, top, width of the clip], in
// percent of the picture. The height follows, since all are 8:5. The clip is
// recorded in a smaller window, so the board sits elsewhere in it; the two
// frames show the same part of the board, and nothing jumps when it starts.
// Previews retaken at the usual sizes (1600x1000, 1280x800) keep their frame
// as long as the game's layout stays the same.
const FRAMES = {
  breakout: [27.8, 14.3, 60.6, 27.7, 16.8, 65],
  'space-invaders': [27.8, 16.6, 60.6, 27.7, 19.3, 65],
  asteroids: [28.4, 13.9, 49.7, 28.3, 16.4, 53.3],
  'missile-command': [27.8, 14.3, 60.6, 27.7, 16.8, 65],
  frogger: [33.8, 16.6, 48.8, 35.8, 18.6, 48.8],
  tetris: [48.1, 45.7, 20.1, 47.6, 57.1, 25.2],
  twenty48: [44.8, 16.4, 26.6, 43.5, 20.4, 33.3],
  sudoku: [29.1, 19.4, 30.8, 23.8, 24.3, 38.4],
  minesweeper: [44.4, 19.2, 27.4, 43, 24, 34.2],
  wordle: [47.5, 16, 21.3, 46.9, 20, 26.6],
  slitherlink: [41.4, 15.3, 37.5, 41.4, 15.3, 37.5],
  nurikabe: [42.2, 14.8, 35.9, 42.2, 14.8, 35.9],
  nonogram: [34.7, 24.9, 39.3, 34.7, 24.9, 39.3],
  hitori: [41.8, 17.9, 36.7, 41.8, 17.9, 36.7],
  masyu: [41.8, 22.8, 36.7, 41.8, 22.8, 36.7],
  kakuro: [29.7, 24.6, 41.9, 29.7, 24.6, 41.9],
  'lights-out': [41.9, 32.8, 36.4, 41.9, 32.8, 36.4],
  'bridges-hashi': [41.4, 24, 37.5, 41.4, 24, 37.5],
  'peg-solitaire': [38.6, 21.2, 43.1, 38.6, 21.2, 43.1],
  'rush-hour': [39.6, 20.7, 41.1, 39.6, 20.7, 41.1],
  'connect-four': [41.2, 27.8, 33.8, 39, 34.7, 42.3],
  reversi: [45.6, 12.5, 25, 44.5, 15.6, 31.3],
  checkers: [43.5, 12.8, 29.3, 41.9, 16, 36.6],
  'nine-mens-morris': [42.5, 20, 31.3, 40.6, 25, 39.1],
  'chinese-checkers': [37.5, 27.6, 41.3, 39.5, 30.1, 41.3],
  pinball: [41.8, 13.4, 32.7, 43.8, 15.5, 32.7],
  golf: [28.4, 12.5, 59.3, 23.1, 15.7, 74.2],
  'angry-slings': [31.2, 8.2, 53.9, 26.5, 10.3, 67.4],
  'rope-cutter': [28.1, 8.2, 60, 30.2, 10.3, 60],
  'line-rider': [31.2, 8.2, 53.9, 26.5, 10.3, 67.4],
  flappy: [39.4, 18.3, 37.5, 41.4, 20.3, 37.5],
  'doodle-jump': [41.4, 25.1, 33.3, 43.5, 27.2, 33.4],
  'icy-tower': [41.7, 25.4, 32.8, 43.8, 27.4, 32.8],
  'subway-runner': [39.4, 47, 37.5, 41.4, 49.1, 37.5],
  'temple-runner': [39.4, 39, 37.5, 41.4, 41.1, 37.5],
  pacman: [44.1, 19.8, 28, 42.7, 24.8, 35],
  centipede: [43.1, 10.9, 30, 41.4, 13.6, 37.5],
  tempest: [33.7, 8.6, 48.8, 29.7, 10.8, 61],
  galaga: [42.4, 14.4, 31.5, 42.9, 17.1, 34.5],
  defender: [36.1, 12.7, 44, 32.6, 15.9, 55],
  'tower-defense': [29, 8.2, 58.2, 23.8, 10.3, 72.8],
  'mini-rts': [31.4, 8.2, 53.4, 26.8, 10.3, 66.8],
  'city-builder': [29, 8.2, 58.2, 23.8, 10.3, 72.8],
  'snake-ai': [47.5, 13.8, 39.8, 49.6, 15.8, 39.8],
  sokoban: [45.5, 15.3, 25, 44.4, 19.1, 31.3],
  whack: [27.8, 14.2, 60.8, 22.2, 17.8, 75.9],
  simon: [28, 12.5, 60.2, 22.5, 15.6, 75.3],
  reaction: [27.8, 15.2, 60.6, 22.3, 18.9, 75.8],
  'rhythm-tap': [38.1, 48.2, 40, 40.2, 50.3, 40],
  'bullet-hell': [40.3, 9, 35.8, 37.8, 11.3, 44.7],
  'game-of-life': [28.9, 9.9, 39.8, 23.6, 12.4, 49.7],
  powder: [28.9, 9.9, 39.8, 23.6, 12.4, 49.7],
  'idle-miner': [28.9, 30.2, 33.8, 23.6, 37.8, 42.2],
  'farming-sim': [28.8, 21.2, 37.9, 23.5, 26.4, 47.3],
  'fishing-sim': [28.9, 9.9, 37.6, 23.7, 12.4, 47],
}

export const cardFrame = (slug) => {
  const f = FRAMES[slug]
  return f && { poster: f.slice(0, 3), clip: f.slice(3) }
}
