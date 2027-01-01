// First weights. They keep the spread of the numbers about the same from layer to layer, so that signals and
// gradients neither die out nor blow up. Xavier is made for tanh and sigmoid, He for relu.
export const STARTS = ['xavier', 'xavierNormal', 'he', 'heUniform', 'lecun', 'small', 'zero']

// nIn and nOut: how many numbers go into one output, and how many outputs one input has a part in.
export function startWeights(kind, nIn, nOut, gain = 1) {
  if (typeof kind === 'function') return kind
  const uniform = (edge) => (data, rng) => { for (let i = 0; i < data.length; i++) data[i] = gain * edge * (2 * rng.next() - 1) }
  const normal = (spread) => (data, rng) => { for (let i = 0; i < data.length; i++) data[i] = gain * spread * rng.normal() }
  switch (kind) {
    case 'xavier': return uniform(Math.sqrt(6 / (nIn + nOut)))
    case 'xavierNormal': return normal(Math.sqrt(2 / (nIn + nOut)))
    case 'he': return normal(Math.sqrt(2 / nIn))
    case 'heUniform': return uniform(Math.sqrt(6 / nIn))
    case 'lecun': return normal(Math.sqrt(1 / nIn))
    case 'small': return normal(0.02)
    case 'zero': return null
    default: throw new Error(`there is no start "${kind}"; known are ${STARTS.join(', ')}`)
  }
}
