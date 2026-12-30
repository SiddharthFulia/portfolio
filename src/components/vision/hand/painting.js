// The page before a camera runs: the two painted hands are read like a camera
// picture, and the mouse or a finger plays the fingertip.
import { onto } from '../../../lib/hands'
import { PAINTED } from '../handReading'

const PICTURE = { width: 1280, height: 800 }
export const HANDS = Object.values(PAINTED)
export const TIP = PAINTED.god[8]                       // where the painted finger points
/** From a point of the painting to CSS pixels of the box that shows it. */
export const inPainting = (box) => onto(box, PICTURE)
/** Where a pointer is, in CSS pixels of the element it is on. */
export const under = (e) => { const r = e.currentTarget.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
