// Start settings and times for a set that lies only on the graphics card. The settings of the models are made for small sets in a
// browser: with 70,000 pictures some of them would learn for twenty minutes. All numbers here were measured on the card.
//
//   settingsOn('fashion-mnist', 'residual-network', way)      → { params, seconds }: what differs from the model's own start, and its time
//   secondsOn('fashion-mnist', 'residual-network', params, way) → seconds of such a run, about; null when nothing is known of it
const ROWS = 56_000 // learned from; the other 14,000 are kept back for the test
const LOADS = 5     // seconds before the first step and after the last one

// step: milliseconds of one step. whole: the ways in which every step sees all rows, and the setting that counts those steps;
// with params and seconds where the settings of the other ways don't suit them
const ON = {
  'fashion-mnist': {
    'convolutional-network': {
      params: { filters: 32, rounds: 10, size: 64, pace: 0.003 }, seconds: 26,
      step: (p) => (1.8 + 2.3e-4 * p.filters * p.size) * (p.window === '5' ? 1.1 : 1),
    },
    'neural-network': {
      params: { width: 128, act: 'relu', rounds: 10, size: 128, pace: 0.001 }, seconds: 26, // 12 on a quiet PC, 40 on a busy one
      step: (p) => 2.6 + 0.5 * p.depth,
      whole: { descent: { of: 'rounds', step: (p) => 1.5 + 0.25 * p.depth, params: { rounds: 2000, rate: 0.2, decay: 0.001 }, seconds: 7 } }, // 88.9% right, mean of 4 starts; a rate of 0.5 can blow up
    },
    'residual-network': {
      params: { depth: 6, width: 64, act: 'relu', rounds: 15, size: 128, pace: 0.002, push: 0.002, rate: 0.005 }, seconds: 67, // its usual push and rate blow up here
      step: (p) => 1.6 + 0.5 * p.depth + 0.0045 * p.depth * p.width,
    },
    autoencoder: {
      params: { middle: 16, width: 128, rounds: 20, size: 128, rate: 0.003 }, seconds: 30,
      step: (p) => 2 + 0.6 * p.depth,
      whole: { linear: { of: 'steps', step: () => 2 } },
    },
  },
}

const of = (set, model) => ON[set]?.[model] ?? null

export function settingsOn(set, model, way) {
  const here = of(set, model), own = here?.whole?.[way]
  return here && { params: { ...here.params, ...own?.params }, seconds: own?.seconds ?? here.seconds }
}

export function secondsOn(set, model, params, way) {
  const here = of(set, model), all = here?.whole?.[way]
  if (!here) return null
  const rows = Math.round(ROWS * (1 - (params.aside ?? 0))), steps = all ? params[all.of] : params.rounds * Math.ceil(rows / params.size)
  return steps > 0 && steps < Infinity ? LOADS + (steps * (all ?? here).step(params)) / 1000 : null
}
