// Real data sets are packed as text, one line for each column: whole numbers, and how many of their digits stand behind the point.
// A whole number divided by a power of ten is exactly the number that the source wrote.
// Pictures of digits are one sign for each point instead, 0 to g for 0 to 16. Messages, sentences and the sonnets are kept as the texts they are.
import { shape } from './shape.js'
import { countsOf, vocabularyOf } from './words.js'

const list = (text) => text.split(text.includes(' ') ? ' ' : '')

function fromMessages(id, title, { target, y: labels, texts }) {
  const words = vocabularyOf(texts)
  return shape({ id, title, columns: words, target, X: countsOf(texts, words), y: Float64Array.from(labels, Number), n: texts.length, texts })
}

// One row for each letter: X is the letter, y the one that follows.
function fromLetters(id, title, { text }) {
  const lower = text.toLowerCase(), alphabet = [...new Set(lower)].sort(), place = new Map(alphabet.map((c, i) => [c, i])), n = lower.length - 1
  const all = Float64Array.from(lower, (c) => place.get(c))
  return shape({ id, title, columns: [{ name: 'letter', kind: 'class', classes: alphabet }], target: { name: 'next letter', kind: 'class', classes: alphabet }, X: all.slice(0, n), y: all.slice(1), n, text })
}

// One row for each word, and a "." behind each sentence: X is the word, y the one that follows.
function fromLines(id, title, { lines }) {
  const words = lines.split('\n').flatMap((line) => [...line.split(' '), '.']), classes = [...new Set(words)].sort(), place = new Map(classes.map((w, i) => [w, i])), n = words.length - 1
  const all = Float64Array.from(words, (w) => place.get(w))
  return shape({ id, title, columns: [{ name: 'word', kind: 'class', classes }], target: { name: 'next word', kind: 'class', classes }, X: all.slice(0, n), y: all.slice(1), n, text: lines })
}

export function unpack(id, title, packed) {
  if (packed.texts) return fromMessages(id, title, packed)
  if (packed.text) return fromLetters(id, title, packed)
  if (packed.lines) return fromLines(id, title, packed)
  const { columns, target, places, yPlaces = 0, data, points, y: labels, ...rest } = packed
  const d = columns.length, y = Float64Array.from(list(labels), Number), n = y.length
  const X = new Float64Array(n * d)
  if (points) for (let i = 0; i < n * d; i++) { const c = points.charCodeAt(i); X[i] = c < 58 ? c - 48 : c - 87 }
  else {
    data.forEach((line, j) => {
      const by = 10 ** places[j]
      line.split(' ').forEach((v, i) => { X[i * d + j] = v / by })
    })
  }
  if (yPlaces) { const by = 10 ** yPlaces; for (let i = 0; i < n; i++) y[i] /= by }
  return shape({ id, title, columns, target, X, y, n, ...rest })
}
