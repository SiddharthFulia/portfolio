// Small things every table game draws with.
import { getTier } from '../../../lib/perfTier'
import { shade } from './paint'

export const TAU = Math.PI * 2
export const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
export const lively = () => !calm.matches && getTier() !== 'low' // may the place itself move
export const inOut = (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p))
export const chance = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) } // the same for the same i

const canvasOf = ({ w, h, data }) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(data, w, h), 0, 0); return c }
export const soft = canvasOf(shade(64, 0.3, 0.85)), tight = canvasOf(shade(64, 0.74, 0.62))

// The shadow of a round piece at height z; the light comes from the upper left.
export const drop = (g, x, y, z = 0, size = 1) => {
  const far = size * (1 + z * 0.35)
  g.globalAlpha = 1 - Math.min(0.55, z * 0.5)
  g.drawImage(soft, x + 0.075 * size + z * 0.3 - far / 2, y + 0.1 * size + z * 0.38 - far / 2, far, far)
  if (z < 0.05) g.drawImage(tight, x + (0.02 - 0.46) * size, y + (0.03 - 0.46) * size, size * 0.92, size * 0.92)
  g.globalAlpha = 1
}

// Where the keys stand.
export const keyMark = (g, x, y, half = 0.47, round = 0.14) => {
  for (const [color, wide] of [['rgb(0 0 0 / 0.65)', 0.11], ['#fff', 0.05]]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.roundRect(x - half, y - half, half * 2, half * 2, round); g.stroke() }
}
