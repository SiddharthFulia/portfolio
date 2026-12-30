// The rules of Simon without picture, sound or clock.
//   const game = newGame(cfg)       the first notes are there
//   press(game, id)                 'right', 'round' (the last note of it) or 'wrong'
//   grow(game)                      one more note for the next round

export const DIFFICULTIES = {
  Easy:   { startLen: 1, playbackMult: 1.5, padCount: 4 },
  Medium: { startLen: 1, playbackMult: 1.0, padCount: 4 },
  Hard:   { startLen: 3, playbackMult: 0.7, padCount: 6 },
}

// Notes of a five-note scale: whatever is pressed sounds well together.
export const PADS = {
  4: [['green', 220], ['red', 261.63], ['golden', 329.63], ['blue', 392]],
  6: [['green', 196], ['red', 220], ['golden', 261.63], ['blue', 293.66], ['violet', 329.63], ['turquoise', 392]],
}

// How long a note sounds and the rest after it: 588 ms in the first round, a
// little faster every round, never below 180.
export const tempo = (level, mult = 1) => {
  const dur = Math.max(180, (620 - level * 32) * mult)
  return { dur, gap: Math.round(dur * 0.4) }
}

export function newGame({ startLen, playbackMult }, count, any = Math.random) {
  const game = { count, mult: playbackMult, any, notes: [], at: 0, level: 1, score: 0 }
  for (let i = 0; i < Math.max(1, startLen); i++) grow(game)
  return game
}
export function grow(game) {
  game.notes.push(Math.floor(game.any() * game.count))
  game.at = 0
}
export function press(game, id) {
  if (game.notes[game.at] !== id) return 'wrong'
  if (++game.at < game.notes.length) return 'right'
  game.score += game.notes.length * 10
  game.level++
  return 'round'
}
