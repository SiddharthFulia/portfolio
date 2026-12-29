// What a hand is doing, worked out from its 21 points.
import HANDS from './samples/hands.json'

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

// Detect a pinch — thumb tip + index tip within a small radius.
// Threshold is in normalized image coordinates; ~0.05 is a tight pinch.
export const isPinching = (lm) => lm && dist(lm[4], lm[8]) < 0.055

// Which fingers are extended? A finger is out when its tip is further from the
// wrist than its middle joint, whichever way the hand is turned.
export const fingersUp = (lm) => {
  if (!lm) return { thumb: false, index: false, middle: false, ring: false, pinky: false }
  const out = (tip, joint) => dist(lm[tip], lm[0]) > dist(lm[joint], lm[0])
  return {
    thumb:  Math.abs(lm[4].x - lm[2].x) > 0.04,
    index:  out(8, 6),
    middle: out(12, 10),
    ring:   out(16, 14),
    pinky:  out(20, 18),
  }
}

// Classify the 4 hand gestures used by the Filters mode. Returns one of
// 'fist' | 'peace' | 'point' | 'open' | null. Order matters — peace must
// be matched before "point" since both have the index finger up.
export const classifyGesture = (fingers) => {
  if (!fingers) return null
  const { thumb, index, middle, ring, pinky } = fingers
  const up = [thumb, index, middle, ring, pinky].filter(Boolean).length
  if (up === 0) return 'fist'
  if (index && middle && !ring && !pinky) return 'peace'
  if (index && !middle && !ring && !pinky) return 'point'
  if (up >= 4) return 'open'
  return null
}

export const GESTURE_NAMES = { fist: 'Fist', peace: 'Peace sign', point: 'Pointing', open: 'Open hand' }

// The two hands of the Creation of Adam, read once with the same model.
const points = (list) => list.map(([x, y]) => ({ x, y }))
export const PAINTED = { adam: points(HANDS.adam), god: points(HANDS.god) }
