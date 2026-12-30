// Names for what the core (src/lib/hands) reads, and the two painted hands of
// the Creation of Adam, read once with the same model.
import HANDS from './samples/hands.json'

export const GESTURE_NAMES = { fist: 'Fist', peace: 'Peace sign', point: 'Pointing', open: 'Open hand', thumb: 'Thumb out' }

const points = (list) => list.map(([x, y]) => ({ x, y }))
export const PAINTED = { adam: points(HANDS.adam), god: points(HANDS.god) }
