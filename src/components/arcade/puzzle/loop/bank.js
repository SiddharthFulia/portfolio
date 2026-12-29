// Puzzles made ahead of time by make.mjs, stored as text at six bits a letter.
// A puzzle is two square pictures: which cells its loop goes around, and which
// cells show their clue. The clues themselves follow from the loop.
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

export const pack = (cells) => {
  let text = ''
  for (let i = 0; i < cells.length; i += 6) text += LETTERS[[0, 1, 2, 3, 4, 5].reduce((n, k) => n | (cells[i + k] ? 1 << k : 0), 0)]
  return text
}
const unpack = (text, count) => Array.from({ length: count }, (_, i) => (LETTERS.indexOf(text[Math.floor(i / 6)]) >> (i % 6)) & 1)

// One of the eight ways to turn or mirror an n x n picture.
export const turn = (cells, n, way) => cells.map((_, i) => {
  let r = Math.floor(i / n), c = i % n
  if (way & 1) r = n - 1 - r
  if (way & 2) c = n - 1 - c
  return cells[way & 4 ? c * n + r : r * n + c]
})

const letters = (n) => Math.ceil((n * n) / 6)
export const count = (text, a, b) => text.length / (letters(a) + letters(b))

// Puzzle number `id`, turned `way`: [inside (a x a), shown (b x b)].
export function take(text, a, b, id, way) {
  const at = id * (letters(a) + letters(b))
  return [turn(unpack(text.slice(at, at + letters(a)), a * a), a, way), turn(unpack(text.slice(at + letters(a)), b * b), b, way)]
}
