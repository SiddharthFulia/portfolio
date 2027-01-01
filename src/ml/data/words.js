// Texts as counts of words. No imports: the page, the server and scripts/ml/data/sets.py follow the same three rules.

// Lower case, split at everything that is not a letter, a digit or an apostrophe. Curly apostrophes become straight, those at the ends go.
export function wordsOf(text) {
  const parts = String(text).replace(/[\u2018\u2019]/g, '\'').toLowerCase().split(/[^\p{L}\p{M}\p{N}']+/u)
  const out = []
  for (const part of parts) { const word = part.replace(/^'+|'+$/g, ''); if (word) out.push(word) }
  return out
}

// The words that occur at least `least` times in all texts together, at most `most` of them (the most frequent), in the order of their letters' codes.
export function vocabularyOf(texts, { least = 2, most = 300 } = {}) {
  const times = new Map()
  for (const text of texts) for (const word of wordsOf(text)) times.set(word, (times.get(word) || 0) + 1)
  const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
  return [...times].filter(([, k]) => k >= least).sort((a, b) => b[1] - a[1] || byCode(a[0], b[0])).slice(0, most).map(([word]) => word).sort(byCode)
}

// How often each word of the vocabulary stands in each text: n × d, row after row. Words that are not in it are not counted.
export function countsOf(texts, vocabulary) {
  const d = vocabulary.length, place = new Map(vocabulary.map((word, j) => [word, j])), X = new Float64Array(texts.length * d)
  texts.forEach((text, i) => { for (const word of wordsOf(text)) { const j = place.get(word); if (j !== undefined) X[i * d + j] += 1 } })
  return X
}
