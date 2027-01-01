// Which models go with a table and a question, the fitting ones first, each with one sentence why.
//
//   facts   { task, y: 'number' | 'class' | 'none', n, d, classes, target, large }      what is known of the table; large: n rows are only its beginning
//   advise(models, facts)  → { first: [{ model, why }], more: [{ model, why, part }], not: [{ model, why }] }      part: it can't read a large table in pieces
//   whyNot(model, facts)   → null, or the sentence that says why it can't take these data
//   rowsFor(model, n)      how many of n rows it learns from here
const many = (v) => Math.round(v).toLocaleString('en-US')

export const TASKS = [
  { id: 'classification', label: 'Predict a category', verb: 'predict', say: 'Every row belongs to one of a few kinds. The model learns to name the kind of a new row.' },
  { id: 'regression', label: 'Predict a number', verb: 'predict', say: 'Every row has a number you care about, such as a price. The model learns to guess it for a new row.' },
  { id: 'clustering', label: 'Find groups', verb: 'find groups', say: 'No column is the answer. The model puts rows together that are alike.' },
  { id: 'anomaly', label: 'Find unusual rows', verb: 'find unusual rows', say: 'No column is the answer. The model looks for rows that are unlike all others.' },
  { id: 'reduction', label: 'Make fewer columns', verb: 'make fewer columns', say: 'Many columns become two or three that keep as much as possible, so that you can see the rows in one picture.' },
]
/** What a model is, without what it learns on its own page: “Here it learns to read digits.” is not said of somebody else's rows. */
export const aboutHere = (text) => text?.replace(/ Here it [^.]*\./g, '')
export const taskOf = (id) => TASKS.find((t) => t.id === id) ?? TASKS[0]

// In the order they are worth trying on a table. `from`, `to`: rows between which a model is a good first choice.
const FIRST = {
  classification: [
    ['random-forest', 'Many small trees vote. Right most of the time on tables, without any setting.', { from: 80 }],
    ['logistic-regression', 'One straight border and a probability for every row. Quick, and you can read its weights.'],
    ['softmax-regression', 'A straight border between every two kinds. Quick, and you can read its weights.'],
    ['second-order-boosting', 'Each new tree mends the mistakes of the trees before it. Often the best on tables.', { from: 200 }],
    ['k-nearest-neighbours', 'Looks up the known rows that are most like the new one. Nothing to train.', { to: 20000 }],
    ['gaussian-naive-bayes', 'Learns from very few rows, in one pass over the table.'],
    ['neural-network', 'Finds borders of any shape. It wants some hundred rows or more.', { from: 300 }],
    ['decision-tree', 'A few questions with two answers each. You can follow every decision.'],
    ['gradient-boosting', 'Small trees in a row, each one fitted to what is still wrong.', { from: 200 }],
    ['kernel-svm', 'Draws the border with the widest free strip, also a bent one.', { to: 5000 }],
  ],
  regression: [
    ['linear-regression', 'A weighted sum of the columns. Quick, easy to read, and the one to beat.'],
    ['random-forest', 'Many small trees, and the average of what they say. Right most of the time, without any setting.', { from: 80 }],
    ['regression-tree', 'A few questions with two answers each lead to a number. You can follow every step.'],
    ['ridge-regression', 'A weighted sum that stays calm when columns say the same thing twice.'],
    ['gradient-boosting', 'Small trees in a row, each one fitted to what is still wrong.', { from: 100 }],
    ['second-order-boosting', 'Each new tree mends the mistakes of the trees before it.', { from: 200 }],
    ['neural-network', 'Bends to any shape. It wants some hundred rows or more.', { from: 300 }],
    ['k-nearest-neighbours', 'The average of the known rows that are most like the new one.', { to: 20000 }],
    ['polynomial-regression', 'A curve instead of a straight line, for one or a few columns.'],
    ['lasso', 'A weighted sum that leaves out the columns it does not need.'],
    ['gaussian-process', 'A smooth curve that also says how sure it is at every place.', { to: 1000 }],
    ['kernel-ridge', 'A smooth curve through the rows, of any shape.', { to: 3000 }],
    ['bayesian-linear-regression', 'A line with an honest range around it.'],
  ],
  clustering: [
    ['k-means', 'You say how many groups, it finds their centres. Quick on any table.'],
    ['gaussian-mixture', 'Groups may be stretched and overlap. Each row gets a probability for every group.'],
    ['dbscan', 'Finds the number of groups by itself, in any shape, and leaves strays alone.', { to: 20000 }],
    ['hierarchical-clustering', 'Joins the nearest rows step by step, so you see groups within groups.', { to: 2000 }],
  ],
  anomaly: [
    ['isolation-forest', 'Cuts the table at random. Unusual rows are alone after a few cuts.'],
    ['gaussian-mixture', 'Learns where rows usually lie. What lies far outside is unusual.'],
    ['dbscan', 'Rows without enough neighbours belong to no group.', { to: 20000 }],
    ['autoencoder', 'Learns to rebuild usual rows. Unusual ones come out wrong.', { from: 300 }],
  ],
  reduction: [
    ['pca', 'Turns the table so that the first columns hold most of the differences. One pass, always the same answer.'],
    ['umap', 'Keeps neighbours together. Good for seeing groups in many columns.', { from: 50 }],
    ['t-sne', 'Keeps near rows near. The classic picture of many columns in two.', { to: 5000 }],
    ['kernel-pca', 'Like PCA, for shapes that are bent.', { to: 2000 }],
    ['independent-components', 'Takes mixed signals apart into the ones they were made of.'],
    ['self-organising-map', 'Lays the rows out on a small map.'],
    ['autoencoder', 'A network squeezes the columns through a narrow middle.', { from: 300 }],
  ],
}

// What a set that only the graphics card has is for, and who learns from it there: the models whose own page names it (`large.gpu`).
const CARD = {
  'fashion-mnist': { answer: 'the kind of clothes', models: [
    ['convolutional-network', 'Looks for the same small pattern everywhere in a picture. The usual choice for pictures.'],
    ['residual-network', 'Many layers, with a way around each of them, so that a deep network still learns.'],
    ['neural-network', 'Takes the points as a plain list. Good to see what the two others gain.'],
    ['autoencoder', 'Squeezes every picture into a few numbers and draws it again from them.'],
  ] },
}
export const modelsOnCard = (id) => CARD[id]?.models.map(([slug]) => slug) ?? []
/** The facts of such a set, as factsOf() of asks.js gives them for a table. The model says what is asked. */
export function factsOnCard(set, model) {
  const asks = !(model?.task === 'reduction' && modelsOnCard(set.id).includes(model.slug)), answer = asks ? { name: CARD[set.id].answer } : null
  return { only: set.id, task: asks ? 'classification' : 'reduction', answer, asks, used: Array.from({ length: set.columns }, (_, at) => ({ at })), large: null, rows: set.rows, y: asks ? 'class' : 'none', n: set.rows, d: set.columns, classes: set.classes, target: answer?.name, gaps: 0 }
}

const OTHERS = {
  pictures: 'It learns from pictures, not from a table.',
  sequence: 'It learns from text or from values in their order.',
  generation: 'It makes new examples. Its own page shows how.',
  control: 'It learns by trying, not from a table.',
  recommend: 'It needs a table of people, things and stars.',
  lesson: 'Its page explains one idea. There is nothing to use afterwards.',
}
const WORDS = new Set(['text-naive-bayes', 'word-embeddings'])
const ASKED = { classification: 'category', regression: 'number' }

export function whyNot(model, { task, y, n, d, classes, target, only }) {
  if (only) return modelsOnCard(only).includes(model.slug) ? null : 'These pictures lie on the graphics card, and it has other models for them.'
  const { needs } = model
  if (OTHERS[model.task] && !FIRST[task]?.some(([slug]) => slug === model.slug)) return OTHERS[model.task]
  if (!needs) return OTHERS.lesson
  if (WORDS.has(model.slug)) return 'It learns from words in a text, not from a table.'
  const either = needs.y === 'either' && ASKED[task] && ASKED[model.task], suits = model.task === task || either || FIRST[task]?.some(([slug]) => slug === model.slug)
  if (!suits || (needs.y !== 'none' && !either && needs.y !== y)) {
    if (ASKED[task] && model.task === 'regression') return `It predicts a number, and ${target ? `“${target}”` : 'the answer'} is a category.`
    if (ASKED[task] && model.task === 'classification') return `It predicts a category, and ${target ? `“${target}”` : 'the answer'} is a number.`
    if (model.task === 'clustering') return 'It finds groups. Change the question to use it.'
    if (model.task === 'anomaly') return 'It finds unusual rows. Change the question to use it.'
    if (model.task === 'reduction') return 'It makes fewer columns. Change the question to use it.'
    return `It needs a ${needs.y === 'class' ? 'category' : 'number'} to predict.`
  }
  const [least] = needs.rows ?? [1], [thin, wide] = needs.features ?? [1, Infinity], most = needs.classes?.[1]
  if (n < least) return `It needs at least ${many(least)} rows, here are ${many(n)}.`
  if (d < thin) return `It needs at least ${many(thin)} columns, here ${d === 1 ? 'is 1' : `are ${many(d)}`}.`
  if (d > wide) return `It takes at most ${many(wide)} columns, here are ${many(d)}.`
  if (y === 'class' && most && classes > most) return most === 2 ? `It tells two categories apart, here are ${many(classes)}.` : `It takes at most ${many(most)} categories, here are ${many(classes)}.`
  return null
}

export const rowsFor = (model, n) => Math.min(n, model?.needs?.rows?.[1] ?? Infinity)

export function advise(models, facts) {
  if (facts.only) return { first: CARD[facts.only].models.map(([slug, why]) => ({ model: models.find((m) => m.slug === slug), why, part: false })).filter((a) => a.model), more: [], not: [] }
  const order = new Map((FIRST[facts.task] ?? []).map(([slug, why, when = {}], i) => [slug, { why, at: i + ((facts.n < (when.from ?? 0)) || (facts.n > (when.to ?? Infinity)) ? 20 : 0) }]))
  const fit = [], not = []
  for (const model of models) {
    const why = whyNot(model, facts), known = order.get(model.slug)
    if (why) not.push({ model, why })
    else { const part = !!facts.large && !model.stream; fit.push({ model, part, why: known?.why ?? aboutHere(model.about), at: (known?.at ?? 40) + (part ? 100 : 0) }) }
  }
  fit.sort((a, b) => a.at - b.at)
  const first = Math.min(4, fit.filter((a) => !a.part).length || 4)
  return { first: fit.slice(0, first), more: fit.slice(first), not }
}
