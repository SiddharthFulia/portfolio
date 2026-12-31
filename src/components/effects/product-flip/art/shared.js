// Figures that stand on more than one label.
import { box, poly } from './brush'

const LEAF = [0, -1, 0.16, -0.6, 0.36, -0.72, 0.3, -0.28, 0.6, -0.54, 0.66, -0.32, 0.98, -0.34, 0.8, -0.04, 0.94, 0.08, 0.46, 0.36, 0.52, 0.54, 0.07, 0.44, 0.05, 1]
const both = [...LEAF]
for (let i = LEAF.length - 2; i >= 0; i -= 2) both.push(-LEAF[i], LEAF[i + 1])
export const maple = (k) => (c, p) => poly(c, p[k], both)

export const beacon = (stripe = 'a', lamp = 'c') => (c, p) => {
  poly(c, p.hi, [-0.28, 1, -0.17, -0.5, 0.17, -0.5, 0.28, 1]); poly(c, p[stripe], [-0.2, -0.1, 0.2, -0.1, 0.225, 0.22, -0.225, 0.22]); poly(c, p[stripe], [-0.25, 0.56, 0.25, 0.56, 0.28, 0.9, -0.28, 0.9])
  box(c, p[lamp], -0.14, -0.78, 0.28, 0.28); poly(c, p[stripe], [-0.24, -0.76, 0, -1, 0.24, -0.76]); box(c, p.ink, -0.25, -0.53, 0.5, 0.08)
}
