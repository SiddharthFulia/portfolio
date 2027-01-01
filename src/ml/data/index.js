// All data sets of the machine learning section. The list is light; the numbers come with load().
//   sets                       every set: { id, title, about, task, also, rows, columns, classes, size, source, licence, made, load }
//   setOf(id)                  one of them, or undefined
//   creditOf(id)               who made it, where it is from, its licence and what was changed, as one text for a file; '' for what was made here
//   loadSet(id, options)       the data: { id, title, columns, X, y, n, d, names, target, classes, … }, see shape.js
// size: bytes the browser fetches for it (compressed). Made sets are 0: they are worked out on the spot from a seed.
// Made sets take { rows, seed, noise }; real ones have no options.
// Sets of other people also have `changes` (what is different here, and known faults) and some a `notice` that has to stay with them.
// CC BY asks that a page shows all four: source, licence, both with their link, and the changes.

const UCI = 'https://archive.ics.uci.edu/dataset/'
const BY = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }
const CC0 = { name: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' }
const OWN = { name: 'Made here, free to use', url: null }

const whole = (v, low, high, def) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(high, Math.max(low, Math.round(+v))) : def)

const made = (id, title, task, rows, columns, classes, noise, about, more = {}) => {
  const set = { id, title, about, task, also: [], rows, columns, classes, size: 0, source: { name: 'Made from a seed on this page', url: null }, licence: OWN, made: true, noise, rowsFrom: 10, rowsTo: 200000, ...more }
  set.load = async (options = {}) => {
    const { make } = await import('./made.js')
    const wide = Number.isFinite(+options.noise) && options.noise !== null && options.noise !== undefined ? Math.min(1000, Math.max(0, +options.noise)) : noise
    return make(id, title, { rows: whole(options.rows, set.rowsFrom, set.rowsTo, rows), seed: whole(options.seed, 0, 4294967295, 1), noise: wide })
  }
  return set
}
const real = (id, title, task, rows, columns, classes, size, source, licence, about, fetchIt, more = {}) => ({
  id, title, about, task, also: [], rows, columns, classes, size, source, licence, made: false, ...more,
  load: async () => (await import('./real.js')).unpack(id, title, (await fetchIt()).default),
})
const LARGE = { rowsChoice: [10000, 100000, 1000000], rowsFrom: 1000, rowsTo: 1000000, large: true }

export const sets = [
  // Lines and curves
  made('line', 'Line with noise', 'regression', 80, 1, 0, 1, 'Points around the line y = 2 + 0.7x. The first set to try for anything that predicts a number.'),
  made('line-outliers', 'Line with outliers', 'regression', 80, 1, 0, 0.6, 'The same line, but every tenth point lies far above it. Shows which models let a few points pull them away.', { also: ['anomaly'] }),
  made('line-widening', 'Line with widening noise', 'regression', 200, 1, 0, 0.6, 'The same line, with more noise the further right you go. Made for models that predict a range.'),
  made('curve', 'Curve', 'regression', 120, 1, 0, 0.35, 'A wave on a slope. No straight line fits it, so it shows underfitting and overfitting.'),
  made('counts', 'Visitors by hours of sun', 'regression', 200, 1, 0, 0, 'Whole numbers that are never negative and grow by a factor with each hour of sun. Made for Poisson regression.'),
  made('flats', 'Flats and their rent', 'regression', 60, 12, 0, 120, 'Rent of invented flats by 12 columns. Three say how large, three how far, one how old, and five say nothing.'),
  // Groups in the plane
  made('blobs', 'Three blobs', 'clustering', 300, 2, 3, 1, 'Three round groups that hardly touch. Easy on purpose: every method should find them.', { also: ['classification'] }),
  made('blobs-stretched', 'Stretched blobs', 'clustering', 300, 2, 3, 0.8, 'Three long, leaning groups. Methods that measure plain distance cut them across.', { also: ['classification'] }),
  made('blobs-density', 'Blobs of different density', 'clustering', 300, 2, 3, 1, 'A tight group, a middle one and a wide one. No single distance suits all three.', { also: ['classification', 'anomaly'] }),
  made('strays', 'Two groups with strays', 'anomaly', 300, 2, 2, 1, 'Two groups, and one point in twenty thrown anywhere. The label says which points are strays.', { also: ['clustering'] }),
  made('moons', 'Two moons', 'classification', 300, 2, 2, 0.1, 'Two half circles that reach into each other. No straight line can separate them.', { also: ['clustering', 'generation'] }),
  made('circles', 'Two rings', 'classification', 300, 2, 2, 0.06, 'A ring inside a ring. Easy as soon as the distance to the middle is known.', { also: ['clustering', 'reduction'] }),
  made('ring-of-eight', 'Ring of eight groups', 'generation', 400, 2, 8, 0.1, 'Eight small groups on a circle. The usual test whether a model that makes things forgets some of the groups.', { also: ['clustering', 'classification'] }),
  made('spirals', 'Two spirals', 'classification', 500, 2, 2, 0.02, 'Two arms wound around each other. A hard test for a border that has to bend many times.', { also: ['clustering'] }),
  made('xor', 'Four corners (XOR)', 'classification', 300, 2, 2, 0.05, 'Opposite corners belong together. One straight line is right only half of the time.'),
  // Shapes folded into three dimensions, and mixed signals
  made('swiss-roll', 'Swiss roll', 'reduction', 800, 3, 0, 0.2, 'A flat sheet rolled up in space. y tells how far along the sheet a point lies.', { also: ['regression'] }),
  made('s-curve', 'S-curve', 'reduction', 800, 3, 0, 0.03, 'A flat sheet bent into an S. Gentler than the roll, and good to compare with it.', { also: ['regression'] }),
  made('mixed-signals', 'Two mixed signals', 'reduction', 500, 2, 0, 0.05, 'Two microphones that each hear both a wave and a saw. The true signals are in `hidden`.', { also: ['sequence'] }),
  // One after the other in time
  made('series', 'Season and trend', 'sequence', 192, 1, 0, 2, 'Sixteen years of monthly visitors: a slow rise, a yearly rhythm and noise.', { also: ['regression'] }),
  made('random-walk', 'Noisy walk', 'sequence', 200, 1, 0, 1.5, 'Something wanders, and every measurement of its place is off. The true places are in `hidden`.'),
  made('track', 'Noisy track', 'sequence', 200, 1, 0, 6, 'Something moves at a speed that changes by chance, measured every second. True place and speed are in `hidden`.'),
  made('weather', 'Hidden weather', 'sequence', 300, 1, 3, 0, 'What a friend did each day, from which the weather is to be guessed. y holds the true weather.'),
  made('dice', 'Fair die and loaded die', 'sequence', 600, 1, 2, 0, 'Rolls of a die that is secretly exchanged for a loaded one now and then. y says which die it was.', { rowsFrom: 50 }),
  made('mark', 'Remember the mark', 'sequence', 8000, 1, 3, 0, 'A red or a blue mark, up to 40 quiet steps, then a question: which one was it? Made to test a memory.', { rowsFrom: 100 }),
  made('noisy-wave', 'Wave with noise', 'sequence', 1000, 1, 0, 0.2, 'Two waves of different length on top of each other, measured with noise. y is the next measurement.', { rowsFrom: 50 }),
  made('spiral-path', 'Four points on a spiral', 'sequence', 240, 3, 4, 0.05, 'Four points that turn around the middle and fall towards it. Time jumps back to 0 where a new path begins.', { rowsFrom: 40, rowsTo: 5000 }),
  made('pendulum', 'A pendulum with friction', 'sequence', 240, 3, 4, 0.05, 'Angle and speed of a pendulum, let go from four heights. The true states are in `hidden`.', { rowsFrom: 40, rowsTo: 5000 }),
  made('predator-prey', 'Predators and prey', 'sequence', 240, 3, 4, 0.05, 'Two kinds of animals: more prey feeds more predators, more predators leave less prey. Four starts.', { rowsFrom: 40, rowsTo: 5000 }),
  // People and films
  made('ratings', 'Film ratings', 'recommend', 900, 2, 0, 0.3, 'Sixty people gave stars to some of forty invented films. Two hidden tastes explain most of it.', { rowsFrom: 200, rowsTo: 2400 }),
  // The same in large
  made('line-large', 'Ten columns, large', 'regression', 10000, 10, 0, 1, 'A weighted sum of ten columns plus noise. Three of the weights are zero.', LARGE),
  made('moons-large', 'Two moons, large', 'classification', 10000, 2, 2, 0.15, 'The two moons with up to a million points.', { also: ['clustering'], ...LARGE }),
  made('blobs-large', 'Six blobs, large', 'clustering', 10000, 2, 6, 1, 'Six groups in the plane with up to a million points.', { also: ['classification'], ...LARGE }),
  made('mixture-large', 'Ten groups in eight columns, large', 'clustering', 10000, 8, 10, 1, 'Ten groups of different size and shape. Two of the eight columns say nothing about the group.', { also: ['classification', 'reduction'], ...LARGE }),
  // Measured in the real world
  real('penguins', 'Palmer penguins', 'classification', 333, 4, 3, 2350, { name: 'Horst, Hill and Gorman: palmerpenguins', url: 'https://allisonhorst.github.io/palmerpenguins/' }, CC0,
    'Bill, flipper and weight of 333 penguins of three species, measured near Palmer Station, Antarctica.', () => import('./real/penguins.js'), { also: ['clustering', 'reduction', 'regression'],
      changes: 'Left out: 11 of the 344 birds, 2 without measurements and 9 without a sex, and the columns island, sex and year.' }),
  real('iris', 'Iris', 'classification', 150, 4, 3, 1000, { name: 'R. A. Fisher, UCI Machine Learning Repository', url: `${UCI}53/iris` }, BY,
    'Sepals and petals of 150 irises of three species, from a paper of 1936. Two misprints of the UCI copy are corrected.', () => import('./real/iris.js'), { also: ['clustering', 'reduction'],
      changes: 'Rows 35 and 38 are corrected as the source itself describes it. Two of the 150 flowers have the same four numbers.' }),
  real('wine', 'Wine', 'classification', 178, 13, 3, 4290, { name: 'Aeberhard and Forina, UCI Machine Learning Repository', url: `${UCI}109/wine` }, BY,
    'Thirteen chemical measurements of 178 Italian wines of three grape varieties. The columns have very different scales.', () => import('./real/wine.js'), { also: ['clustering', 'reduction'],
      changes: 'The numbers are as in the source, which does not name the three varieties. Some columns have clearer names.' }),
  real('breast-cancer', 'Breast cancer (diagnostic)', 'classification', 569, 30, 2, 41990, { name: 'Wolberg, Mangasarian, Street and Street, UCI Machine Learning Repository', url: `${UCI}17/breast+cancer+wisconsin+diagnostic` }, BY,
    'Thirty measurements of cell nuclei in 569 samples, benign or malignant. For learning only, never for a diagnosis.', () => import('./real/breast-cancer.js'), { also: ['reduction', 'anomaly'],
      changes: 'The numbers are as in the source, without the column of patient numbers.' }),
  real('digits', 'Handwritten digits, 8 × 8', 'pictures', 1797, 64, 10, 44690, { name: 'Alpaydin and Kaynak, UCI Machine Learning Repository', url: `${UCI}80/optical+recognition+of+handwritten+digits` }, BY,
    '1,797 digits written by 13 people, as pictures of 8 × 8 points with 17 shades of grey.', () => import('./real/digits.js'), { also: ['classification', 'clustering', 'reduction', 'generation'],
      changes: 'Only the test part of the source, 1,797 of its 5,620 pictures. The numbers are unchanged.' }),
  real('auto-mpg', 'Cars and their fuel', 'regression', 392, 6, 0, 3670, { name: 'R. Quinlan, UCI Machine Learning Repository', url: `${UCI}9/auto+mpg` }, BY,
    'How far 392 cars of 1970 to 1982 get with a gallon, by weight, power and four more columns.', () => import('./real/auto-mpg.js'), {
      changes: 'Left out: 6 of the 398 cars, because their horsepower is missing, and the columns origin and name.' }),
  real('concrete', 'Strength of concrete', 'regression', 1030, 8, 0, 9600, { name: 'I-Cheng Yeh, UCI Machine Learning Repository', url: `${UCI}165/concrete+compressive+strength` }, BY,
    'Pressure that 1,030 samples of concrete withstood, by their recipe and age. Age and water do not work in a straight line.', () => import('./real/concrete.js'), {
      changes: 'The numbers are as in the source. 25 rows repeat an earlier one, and some recipes appear with different strengths.',
      notice: 'Copyright Prof. I-Cheng Yeh. Published in: I-Cheng Yeh, Modeling of strength of high performance concrete using artificial neural networks, Cement and Concrete Research 28 (12), 1797-1808, 1998.' }),
  real('co2', 'Carbon dioxide on Mauna Loa', 'sequence', 612, 1, 0, 3160, { name: 'Xin Lan, NOAA Global Monitoring Laboratory', url: 'https://gml.noaa.gov/ccgg/trends/' }, { name: 'Freely available to the public', url: 'https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_mm_mlo.csv' },
    'Mean of each month from 1975 to 2025. It rises faster and faster, and every year it falls while the north is green.', () => import('./real/co2.js'), { also: ['regression'],
      changes: 'Only 1975 to 2025. NOAA worked out December 1975 and April 1984 from the months around them, and measured on nearby Maunakea from December 2022 to 4 July 2023.' }),
  // Words
  real('messages', 'Short messages', 'classification', 256, 300, 2, 5820, { name: 'Written for this page', url: null }, OWN,
    '256 invented messages, 96 of them like spam. The columns count the words that occur at least twice.', () => import('./real/messages.js')),
  real('sentences', 'Simple sentences', 'sequence', 19142, 1, 180, 10760, { name: 'Written for this page', url: null }, OWN,
    '2,400 invented sentences, word by word, with "." behind each. y is the word that follows.', () => import('./real/sentences.js'), { also: ['generation'] }),
  real('sonnets', 'Shakespeare\'s sonnets', 'sequence', 93983, 1, 38, 39080, { name: 'W. Shakespeare, 1609, text of Project Gutenberg no. 1041', url: 'https://www.gutenberg.org/ebooks/1041' }, { name: 'Public domain', url: 'https://creativecommons.org/publicdomain/mark/1.0/' },
    'All 154 sonnets, letter by letter. y is the letter that follows.', () => import('./real/sonnets.js'), { also: ['generation'],
      changes: 'Only the poems, without their numbers and the texts around them, with straight quotes and short dashes.' }),
  // Too large for a page: it lies where the graphics card is, and only runs there can use it.
  {
    id: 'fashion-mnist', title: 'Fashion-MNIST', task: 'pictures', also: ['classification', 'generation', 'reduction'], rows: 70000, columns: 784, classes: 10, size: 0, made: false, only: 'gpu',
    about: '70,000 grey pictures of clothes, 28 × 28 points, in ten kinds. Only for training on the graphics card.',
    source: { name: 'Zalando Research: Fashion-MNIST', url: 'https://github.com/zalandoresearch/fashion-mnist' }, licence: { name: 'MIT', url: 'https://github.com/zalandoresearch/fashion-mnist/blob/master/LICENSE' },
    changes: 'The pictures are as in the source.', notice: 'The MIT License (MIT). Copyright © 2017 Zalando SE, https://tech.zalando.com',
    load: async () => { throw Object.assign(new Error('Fashion-MNIST is only on the computer with the graphics card. Choose "Graphics card" to train on it.'), { friendly: true, code: 'input' }) },
  },
]

const byId = new Map(sets.map((s) => [s.id, s]))
export const setOf = (id) => byId.get(id)
export function creditOf(id) {
  const s = byId.get(id)
  if (!s?.source.url) return ''
  return [`${s.title}: ${s.source.name}, ${s.source.url}`, `Licence: ${s.licence.name}, ${s.licence.url}`, s.notice, s.changes].filter(Boolean).join('\n')
}
export async function loadSet(id, options) {
  const set = byId.get(id)
  if (!set) throw new Error(`There is no data set called "${String(id).slice(0, 40)}".`)
  return set.load(options)
}
