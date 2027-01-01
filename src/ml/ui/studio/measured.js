// Start settings and times for a set that lies only on the graphics card. The settings of the models are made for small sets in a
// browser: with 70,000 pictures some of them would learn for twenty minutes. All numbers here were measured on the card.
//
//   settingsOn('fashion-mnist', 'residual-network')           → { params, seconds }: what differs from the model's own start, and its time
//   secondsOn('fashion-mnist', 'residual-network', params, way) → seconds of such a run, about; null when nothing is known of it
const ROWS = 56_000 // learned from; the other 14,000 are kept back for the test
const LOADS = 4     // seconds before the first step and after the last one

// step: milliseconds of one step
const ON = {
  'fashion-mnist': {
    'convolutional-network': {
      params: { filters: 32, rounds: 10, size: 64, pace: 0.003 }, seconds: 26,
      step: (p) => (1.4 + 7.5e-4 * p.filters * p.size) * (p.window === '5' ? 1.5 : 1),
    },
    'neural-network': {
      params: { width: 128, act: 'relu', rounds: 20, size: 128, pace: 0.002 }, seconds: 22,
      step: (p) => 1.4 + 0.5 * p.depth,
    },
    'residual-network': {
      params: { width: 64, act: 'relu', rounds: 15, size: 128, pace: 0.002 }, seconds: 73,
      step: (p) => 1.4 + 0.5 * p.depth + 0.004 * p.depth * p.width,
    },
    autoencoder: {
      params: { width: 128, rounds: 20, size: 128, rate: 0.005 }, seconds: 37,
      step: (p) => 2 + 0.5 * p.depth,
    },
  },
}

const of = (set, model) => ON[set]?.[model] ?? null

export function settingsOn(set, model) {
  const here = of(set, model)
  return here && { params: here.params, seconds: here.seconds }
}

export function secondsOn(set, model, params, way) {
  const here = of(set, model)
  if (!here || !(params?.rounds > 0)) return null
  const rows = Math.round(ROWS * (1 - (params.aside ?? 0))), all = here.whole?.[way] // every step sees all rows
  const steps = all ? params[all.of] : params.rounds * Math.ceil(rows / Math.max(1, params.size))
  return LOADS + (steps * (all ? all.step(params) : here.step(params))) / 1000
}
