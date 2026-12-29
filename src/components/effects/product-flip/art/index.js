import arcadeRetro from './arcadeRetro'
import puzzle from './puzzle'
import boardPhysics from './boardPhysics'
import strategySim from './strategySim'
import { box, dot, star, field } from './brush'

const ART = { ...arcadeRetro, ...puzzle, ...boardPhysics, ...strategySim }

// Anything new in the registry gets a plain token until it is drawn.
const FALLBACK = {
  bits: [(c, p) => star(c, p.a, 0, 0, 0.9), (c, p) => dot(c, p.b, 0, 0, 0.7), (c, p) => box(c, p.c, -0.7, -0.7, 1.4, 1.4, 0.3)],
  art(c, p) { field(c, p.bg); dot(c, p.b, 50, 31, 25); dot(c, p.hi, 50, 31, 20); star(c, p.a, 50, 32, 15) },
}
export const artFor = (slug) => ART[slug] ?? FALLBACK
export const drawnSlugs = () => Object.keys(ART)
