// The search of /ml: names first, then the kind of model, then what is said about it. It takes other
// spellings, one word for two, plurals, whole questions, and a slip of one or two letters.
//
//   search(words)  → { list: the models, the best first, as: what it was read as, if that is something else }
import { FAMILIES, LEVELS } from '../../families.js'
import { MODELS } from '../../list.js'

// what somebody calls a model of this kind, though its card does not
const TASKS = {
  regression: 'predict a number numeric house price', classification: 'sort into classes predict a class classify classifier category label', clustering: 'find groups cluster segments customers', reduction: 'fewer columns map dimensionality dimension compress compression',
  anomaly: 'odd rows outliers strays anomalies credit card fraud novelty', sequence: 'time text forecast', pictures: 'images photos', generation: 'make new generative synthetic', control: 'games reward agent rl reinforcement learning', recommend: 'films ratings taste recommender recommendation', lesson: 'how training works',
}
const KIND = { neural: 'deep learning net', making: 'generative ai images', clustering: 'unsupervised', reduction: 'unsupervised', trees: 'tabular', time: 'time series forecasting', reward: 'reinforcement learning rl' }
const MORE = {
  'random-forest': 'bagging ensemble', adaboost: 'ensemble', 'gradient-boosting': 'ensemble xgboost', 'second-order-boosting': 'ensemble catboost',
  transformer: 'llm large language model bert chatgpt nlp translate translation', attention: 'llm large language model nlp translate translation', 'word-embeddings': 'nlp natural language vectors', 'text-naive-bayes': 'nlp natural language', 'markov-chain': 'nlp text',
  pca: 'svd singular value decomposition eigenvectors', 'matrix-factorisation': 'svd singular value decomposition recommender system', lstm: 'nlp', gru: 'nlp',
  'convolutional-network': 'images photos computer vision handwriting face recognition', 'residual-network': 'images computer vision face recognition', 'neural-network': 'images digits handwriting recognition ann artificial brain neuron', perceptron: 'brain neuron', autoencoder: 'compress compression',
  regularisation: 'overfitting generalisation', 'early-stopping': 'overfitting', 'cross-validation': 'overfitting generalisation test error', 'batch-norm-and-dropout': 'overfitting', 'polynomial-regression': 'overfitting curve fitting', 'ridge-regression': 'overfitting', lasso: 'overfitting feature selection',
  'gradient-descent': 'optimiser optimisation', 'stochastic-gradient-descent': 'optimiser optimisation', momentum: 'optimiser optimisation', 'adam-family': 'optimiser optimisation', 'newton-and-lbfgs': 'optimiser optimisation', backpropagation: 'chain rule autograd', 'loss-functions': 'cross entropy mse hinge huber',
  'exponential-smoothing': 'forecasting sales stock market', autoregression: 'forecasting sales stock market', 'kalman-filter': 'tracking sensor', 'variational-autoencoder': 'latent', gan: 'deepfake', 'diffusion-model': 'stable diffusion',
}
const LEARNS = { number: 'regression', class: 'classification', either: 'classification regression' }

// one form for every spelling, on both sides: no accents, British, and no s of a plural
const one = (w) => (w.length > 3 ? w.replace(/(ss|x|ch|sh)es$/, '$1').replace(/([^s])s$/, '$1') : w)
export const plain = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/[^a-z0-9ε-λ]+/g, ' ').trim()
  .replace(/neighbor/g, 'neighbour').replace(/([a-z]{3})(i|y)z(e|a|i)/g, '$1$2s$3').replace(/\bmodeling/g, 'modelling').split(' ').map(one).join(' ')

// small words of a question, and what stands for every model
const FILLER = new Set('a an and any are be best can did do does example explain for from how i in is it me model my of on or should tell that the this to use used using was we what when where which who why will with work you your'.split(' ').map(one))
const ALL = new Set(['machine learning', 'ml', 'ai', 'artificial intelligence', 'algorithm', 'machine learning algorithm', 'machine learning model', 'model', 'method', 'everything', 'all'])

const ROWS = MODELS.map((m) => {
  const names = [m.title, m.slug, ...m.also].map(plain), family = FAMILIES.find((f) => f.id === m.family), y = m.needs?.y
  const kind = plain([family.name, m.task, TASKS[m.task], KIND[family.id], MORE[m.slug], LEARNS[y], y && y !== 'none' ? 'supervised' : '', y === 'none' ? 'unsupervised' : '', LEVELS[m.level]?.name, m.level === 1 ? 'easy simple' : ''].join(' '))
  return { m, names: names.map((n) => ` ${n} `), close: names.map((n) => n.replace(/ /g, '')), kind: ` ${kind} `, about: ` ${plain(m.about)} ` }
})
const KNOWN = [...new Set(ROWS.flatMap((r) => [...r.names, ...r.close, r.kind].join(' ').split(' ')))].filter((w) => w.length > 2)

/** 0 … how much one word says about a model: a whole word of its name, the beginning of one, its kind, what is said about it. */
const worth = (r, w) => (r.names.some((n) => n.includes(` ${w} `)) ? 3 : r.close.some((n) => n === w) ? 3 : w.length > 1 && r.names.some((n) => n.includes(` ${w}`)) ? 2 : r.kind.includes(` ${w} `) ? 1.5 : w.length > 2 && r.kind.includes(` ${w}`) ? 1.2 : w.length > 3 && r.close.some((n) => n.includes(w)) ? 1 : r.about.includes(` ${w}`) ? 0.8 : 0)
function ask(text) {
  const words = text.split(' '), joined = words.join('')
  return ROWS.map((r) => {
    const each = words.map((w) => worth(r, w)), called = r.names.includes(` ${text} `) || r.close.includes(joined)
    if (!called && each.some((v) => !v)) return [0, r.m]
    return [1 + each.reduce((a, b) => a + b, 0) + (called ? 20 : r.names.some((n) => n.startsWith(` ${text}`)) ? 5 : 0), r.m]
  }).filter(([s]) => s).sort((a, b) => b[0] - a[0]).map(([, m]) => m)
}

/** How many letters to change, add, leave out or swap, at most `most` + 1. */
function apart(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return most + 1
  let before = [], row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1)
    }
    before = row; row = next
  }
  return row[b.length]
}
/** The known word that is meant: itself, one that begins so, or the nearest one. */
function meant(w) {
  if (w.length < 4 || KNOWN.some((k) => k.startsWith(w))) return w
  const most = w.length > 6 ? 2 : 1, near = w.length < 6 ? KNOWN.filter((k) => k[0] === w[0]) : KNOWN // brain is no train
  let best = null, least = most + 1
  for (const k of near) { const d = apart(w, k, most) + (k[0] === w[0] ? 0 : 0.5); if (d < least) { least = d; best = k } }
  return best ?? w
}

export function search(words) {
  const text = plain(words)
  if (!text) return { list: words.trim() ? [] : MODELS, as: null }
  if (ALL.has(text)) return { list: MODELS, as: null }
  const list = ask(text)
  if (list.length) return { list, as: null }
  const said = text.split(' ').filter((w) => !FILLER.has(w)).join(' ')
  if (!said) return { list: MODELS, as: null }
  const rest = said === text ? [] : ask(said)
  if (rest.length) return { list: rest, as: null }
  const near = said.split(' ').map(meant).join(' '), found = near === said ? [] : ask(near), named = found[0] && ROWS.find((r) => r.m === found[0]).close.includes(near.replace(/ /g, ''))
  return { list: found, as: named ? found[0].title : found.length ? near : null }
}
