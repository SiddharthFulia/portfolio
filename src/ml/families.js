// The families of the machine learning section, in the order of the shelf, and the
// models of each from easy to hard. A model stands where it is named here; one that is
// named nowhere goes by `family` in its page.js, to the end of its row.
//
//   short  its name where a phone has little room
//   tone   the colour of the family, one of the tones of the drawings (a … h)
//   about  one sentence: what these models have in common
//
// Plain data: it is in the first download of /ml, and Node reads it for the lists.
export const FAMILIES = [
  {
    id: 'linear', name: 'Linear models', short: 'Linear', tone: 'a', about: 'A weighted sum of the columns. Quick, easy to read, and the first thing to try.',
    models: ['linear-regression', 'logistic-regression', 'perceptron', 'polynomial-regression', 'ridge-regression', 'lasso', 'elastic-net', 'softmax-regression', 'linear-discriminant-analysis', 'quantile-regression', 'poisson-regression'],
  },
  {
    id: 'neighbours', name: 'Neighbours and kernels', short: 'Neighbours', tone: 'b', about: 'New rows are judged by the known rows that are most like them.',
    models: ['k-nearest-neighbours', 'linear-svm', 'kernel-svm', 'kernel-ridge', 'gaussian-process'],
  },
  {
    id: 'chance', name: 'Chance and evidence', short: 'Chance', tone: 'c', about: 'Every row moves a probability a little. The answer says how sure it is.',
    models: ['gaussian-naive-bayes', 'text-naive-bayes', 'bayesian-linear-regression'],
  },
  {
    id: 'trees', name: 'Trees and ensembles', short: 'Trees', tone: 'd', about: 'Questions with two answers, one after the other. Many trees together are hard to beat on tables.',
    models: ['decision-tree', 'regression-tree', 'random-forest', 'adaboost', 'gradient-boosting', 'second-order-boosting', 'isolation-forest'],
  },
  {
    id: 'clustering', name: 'Finding groups', short: 'Groups', tone: 'e', about: 'No right answers are given. The model finds which rows belong together.',
    models: ['k-means', 'gaussian-mixture', 'dbscan', 'hierarchical-clustering', 'mean-shift', 'spectral-clustering'],
  },
  {
    id: 'reduction', name: 'Fewer dimensions', short: 'Dimensions', tone: 'f', about: 'Many columns become two or three, and as much as possible is kept.',
    models: ['pca', 'independent-components', 'kernel-pca', 'self-organising-map', 't-sne', 'umap', 'matrix-factorisation'],
  },
  {
    id: 'neural', name: 'Neural networks', short: 'Networks', tone: 'g', about: 'Layers of simple units that learn their own columns from the raw ones.',
    models: ['neural-network', 'convolutional-network', 'residual-network', 'recurrent-network', 'lstm', 'gru', 'autoencoder'],
  },
  {
    id: 'sequences', name: 'Words and sequences', short: 'Sequences', tone: 'h', about: 'What comes next depends on what came before. From letter chains to the transformer.',
    models: ['markov-chain', 'hidden-markov-model', 'word-embeddings', 'attention', 'transformer'],
  },
  {
    id: 'making', name: 'Making new things', short: 'Making', tone: 'b', about: 'They learn what the data look like, then draw new examples of their own.',
    models: ['variational-autoencoder', 'gan', 'diffusion-model', 'flow-matching'],
  },
  {
    id: 'reward', name: 'Learning by reward', short: 'Reward', tone: 'd', about: 'Nobody shows the right move. The model tries, and keeps what paid off.',
    models: ['bandits', 'q-learning', 'sarsa', 'policy-gradient', 'deep-q-network'],
  },
  {
    id: 'time', name: 'Time and physics', short: 'Time', tone: 'c', about: 'Values that follow each other, and laws of motion learned from them.',
    models: ['exponential-smoothing', 'autoregression', 'kalman-filter', 'neural-ode', 'physics-informed-network'],
  },
  {
    id: 'training', name: 'Ways to train', short: 'Training', tone: 'a', about: 'How a model gets from a bad guess to a good one, and how to stop in time.',
    models: ['gradient-descent', 'stochastic-gradient-descent', 'momentum', 'adam-family', 'learning-rate-schedules', 'newton-and-lbfgs', 'backpropagation', 'loss-functions', 'regularisation', 'early-stopping', 'cross-validation', 'batch-norm-and-dropout'],
  },
]

export const LEVELS = [null, { name: 'Beginner' }, { name: 'Intermediate' }, { name: 'Advanced' }]

const PLACE = new Map(FAMILIES.flatMap((f) => f.models.map((slug, i) => [slug, { id: f.id, i }])))
const BY_ID = new Map(FAMILIES.map((f) => [f.id, f]))

/** The family of a model: by its slug, else by what its page says, else the last one. */
export const familyOf = (slug, said) => BY_ID.get(PLACE.get(slug)?.id ?? said) ?? FAMILIES.at(-1)

/** Sorts { slug, family } as the shelf shows them. */
export const inOrder = (list) => {
  const row = (m) => FAMILIES.indexOf(familyOf(m.slug, m.family))
  return [...list].sort((a, b) => row(a) - row(b) || (PLACE.get(a.slug)?.i ?? 99) - (PLACE.get(b.slug)?.i ?? 99) || a.slug.localeCompare(b.slug))
}
