// The rules of Wordle, without a picture. A mark is one letter per place of a
// guess: g right spot, y wrong spot, x not in the word (or no further copy of
// it). A game is its list of guesses: [{ guess, mark }].
import { ANSWERS, EVERYDAY, VALID_GUESSES } from '../wordleWords.js'

export const COLS = 5
const COMMON = new Set(ANSWERS)

export function pickAnswer(everyday, random = Math.random) {
  const words = everyday ? EVERYDAY : ANSWERS
  return words[Math.floor(random() * words.length)]
}

// The right spots are taken out first. What is left of the answer is then given
// to the other letters from the left, one copy each: NAANA against CANAL gets
// no more N and A than the word has.
export function markGuess(guess, answer) {
  const mark = Array.from(guess, (ch, i) => (ch === answer[i] ? 'g' : 'x')), left = {}
  Array.from(answer, (ch, i) => { if (mark[i] !== 'g') left[ch] = (left[ch] || 0) + 1 })
  return mark.map((m, i) => (m === 'x' && left[guess[i]]-- > 0 ? 'y' : m)).join('')
}

// What a key shows: the best its letter has ever been.
export function keyMarks(history) {
  const best = {}
  for (const { guess, mark } of history) for (let i = 0; i < COLS; i++) if (!best[guess[i]] || 'xyg'.indexOf(mark[i]) > 'xyg'.indexOf(best[guess[i]])) best[guess[i]] = mark[i]
  return best
}

// Hard mode: a letter in its right spot stays there, and every letter found is
// used again, as often as one guess has found it.
function breaksHints(guess, history) {
  const fixed = [], least = new Map()
  for (const { guess: old, mark } of history) {
    const found = {}
    Array.from(mark, (m, i) => {
      if (m === 'g') fixed[i] = old[i]
      if (m !== 'x') found[old[i]] = (found[old[i]] || 0) + 1
    })
    for (const [ch, n] of Object.entries(found)) least.set(ch, Math.max(least.get(ch) || 0, n))
  }
  for (let i = 0; i < COLS; i++) if (fixed[i] && fixed[i] !== guess[i]) return `Letter ${i + 1} must be ${fixed[i].toUpperCase()}`
  for (const [ch, n] of least) if (guess.split(ch).length - 1 < n) return n > 1 ? `Use ${ch.toUpperCase()} ${n} times` : `Use the letter ${ch.toUpperCase()}`
  return null
}

// Why a guess is not taken, in words for the player, or null.
export function refusal(guess, history, { hard, common }) {
  if (guess.length < COLS) return 'Not enough letters'
  if (common && !COMMON.has(guess)) return 'Not a common word'
  if (!VALID_GUESSES.has(guess)) return 'Not in the word list'
  return hard ? breaksHints(guess, history) : null
}

const SQUARES = { g: '🟩', y: '🟨', x: '⬛' }
export const shareText = (history, { won, rows, hard }) =>
  [`Wordle · Codex  ${won ? history.length : 'X'}/${rows}${hard ? '*' : ''}`, ...history.map(({ mark }) => Array.from(mark, (m) => SQUARES[m]).join(''))].join('\n')
