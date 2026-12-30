// What one hand is doing, worked out from its 21 points. Everything is measured
// against the hand itself, so near and far read the same. `wide` is how much
// wider than high the camera picture is: the points run from 0 to 1 both ways.

const far = (a, b, wide) => Math.hypot((a.x - b.x) * wide, a.y - b.y)
const clamp = (n) => Math.min(1, Math.max(0, n))

/** Wrist to middle knuckle, as a share of the picture's height. */
export const sizeOf = (p, wide) => far(p[0], p[9], wide)

// A hand that leans towards the camera gets short but not narrow, so the width
// of the palm steps in there.
const measure = (p, wide) => Math.max(sizeOf(p, wide), far(p[5], p[17], wide) / 0.72) || 1e-6

/** 1 when thumb and index tip touch, 0 when they are far apart. */
export const pinchOf = (p, wide) => clamp((0.75 - far(p[4], p[8], wide) / measure(p, wide)) / 0.55)

export const PINCH_ON = 0.86, PINCH_OFF = 0.62

const corner = (a, b, c, wide) => {
  const x1 = (b.x - a.x) * wide, y1 = b.y - a.y, z1 = ((b.z || 0) - (a.z || 0)) * wide
  const x2 = (c.x - b.x) * wide, y2 = c.y - b.y, z2 = ((c.z || 0) - (b.z || 0)) * wide
  const n = Math.hypot(x1, y1, z1) * Math.hypot(x2, y2, z2)
  return n ? (Math.acos(Math.min(1, Math.max(-1, (x1 * x2 + y1 * y2 + z1 * z2) / n))) * 180) / Math.PI : 0
}

/** How straight each finger is, thumb first: 1 straight, 0 folded. */
export function straightness(p, wide) {
  const m = measure(p, wide)
  const thumb = clamp((far(p[4], p[17], wide) / m - 0.75) / 0.4)
  const four = [5, 9, 13, 17].map((k) => {
    const bend = corner(p[k], p[k + 1], p[k + 3], wide)
    const reach = far(p[k + 3], p[0], wide) / (far(p[k + 1], p[0], wide) || 1e-6)
    return clamp(Math.min((95 - bend) / 60, (reach - 0.8) / 0.4))
  })
  return [thumb, ...four]
}

/** 'fist' | 'point' | 'peace' | 'open' | 'thumb' | null out of [thumb, index, middle, ring, pinky]. */
export function gestureOf([thumb, index, middle, ring, pinky]) {
  const up = [index, middle, ring, pinky].filter(Boolean).length
  if (!up) return thumb ? 'thumb' : 'fist'
  if (index && up === 1) return 'point'
  if (index && middle && up === 2) return 'peace'
  return up === 4 || (up === 3 && thumb) ? 'open' : null
}
