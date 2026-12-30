// Soft random fields, the same every time for a seed: clouds, nebulae, rock,
// moss.
//
//   const n = makeNoise(7)       n(x, y) in 0..1, one bump per unit
//   n.fine(x, y, 5)              with five layers, each half as large
//   painted(w, h, (x, y) => [r, g, b, a])     a small canvas, point by point
//                                (0..255); scaled up it is soft and costs nothing
//   smooth(a, b, v)              0 below a, 1 above b, soft between
export function makeNoise(seed = 1) {
  const at = (x, y) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177)
    h = Math.imul(h ^ (h >>> 13), 1103515245)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295
  }
  const n = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
    const up = at(i, j) * (1 - a) + at(i + 1, j) * a, low = at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a
    return up * (1 - b) + low * b
  }
  n.fine = (x, y, layers = 5) => {
    let sum = 0, all = 0, weight = 1
    for (let k = 0; k < layers; k++) { sum += n(x + k * 17.3, y - k * 9.1) * weight; all += weight; weight *= 0.5; x *= 2; y *= 2 }
    return sum / all
  }
  return n
}

// The same a few milliseconds at a time, while a game runs: go(4) works for four
// of them and gives the canvas once it is finished.
export function paintSlowly(w, h, color) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d'), img = g.createImageData(w, h)
  let y = 0
  return {
    go(ms = Infinity) {
      for (const until = performance.now() + ms; y < h && performance.now() < until; y++) for (let x = 0; x < w; x++) img.data.set(color(x, y), (y * w + x) * 4)
      if (y < h) return null
      g.putImageData(img, 0, 0)
      return c
    },
  }
}
export const painted = (w, h, color) => paintSlowly(w, h, color).go()
export const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
