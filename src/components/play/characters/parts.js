// Which corner of a modelled person belongs to what. The body comes as one mesh
// with its colours at the corners (arcade/runner/people.js); for other colours and
// another hat one has to know what is skin, hair, jacket or bag.
//
// Every stuff there has a colour of its own, darkened where parts lie close to each
// other, and a roughness of its own. Both together tell the parts apart.
import { rgb } from '../../arcade/runner/build'
import { BONES } from '../../arcade/runner/joints'
import { PEOPLE } from '../shared/look.js'

export const PART = { stay: 0, skin: 1, hair: 2, brow: 3, lips: 4, top: 5, legs: 6, shoes: 7 }
export const WEARS = { body: 0, hat: 1, bag: 2 }

const FACE = new Set(BONES.map((name, i) => (/^(eye|lid|low|brow|lip|jaw|pinch|grit|howl)/.test(name) ? i : -1)))

// Lapels, linings and trims: they take a darker tone of the part they belong to.
const TRIM = {
  anton: ['#3a4468'], marta: ['#d95c17'], teo: ['#315a92'], hedda: ['#a3702a', '#dba64f'], kwame: ['#7d2b25'],
}

// Hats and bags: r is the roughness in hundredths, w the pattern, (x, y, z) the
// place on the standing body, hex the colour if it is one of the person's own.
const BAG = {
  ines: ({ r }) => r === 60 || r === 45,
  anton: ({ r }) => r === 40 || r === 60 || r === 30,
  teo: ({ r, w }) => w === 4 || w === 6 || r === 60,
  hedda: ({ r, z, green, hex }) => z > -0.5 && (r === 70 || r === 40 || green || (r === 60 && hex !== PEOPLE.hedda.hair)),
  kwame: ({ r }) => r === 55 || r === 70 || r === 60,
  ayla: ({ w }) => w === 5,
  bruno: ({ r, w, y, z }) => z > -0.5 && w === 0 && (r === 30 || r === 25 || (y > 0.7 && (r === 60 || r === 50)) || (y > 0.4 && r === 80) || (y > 0.95 && r === 90)),
  lin: ({ r, y, z }) => r === 65 || r === 60 || (r === 85 && z > 0.125 && y > 0.1),
}
const HAT = {
  marta: ({ r, glow }) => r === 32 || r === 35 || glow > 1,
  noor: ({ r }) => r === 35 || r === 40,
  teo: ({ r, w, y }) => r === 90 && w === 0 && y > 1.2,
  hedda: ({ r, w, y, z }) => w === 2 || (r === 85 && y > 1.2 && z > 0.17),
  bruno: ({ r, w, y }) => r === 85 && w === 0 && y > 1.1,
}
const none = () => false

/**
 * { part, wears, shade }: a number of PART and one of WEARS for every corner, and
 * how its colour differs from the plain colour of the part: factors for r, g, b.
 */
export default function partsOf(who, geometry) {
  const { position: { array: P, count }, color: { array: C }, surf: { array: F }, rest: { array: R }, skinIndex: { array: K } } = geometry.attributes
  const person = PEOPLE[who], isBag = BAG[who] ?? none, isHat = HAT[who] ?? none
  const known = [
    ...['hair', 'top', 'legs', 'shoes'].map((name) => ({ name, hex: person[name], tone: 1 })),
    ...(TRIM[who] ?? []).map((hex) => ({ name: 'top', hex, tone: 0.72 })),
  ].map((k) => ({ ...k, c: rgb(k.hex) }))
  const skin = rgb(person.skin), light = (c) => 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]
  const part = new Uint8Array(count), wears = new Uint8Array(count), shade = new Float32Array(count * 3).fill(1)
  const v = {}

  for (let i = 0; i < count; i++) {
    const a = i * 3, c = [C[a], C[a + 1], C[a + 2]], face = FACE.has(K[i * 4])
    const as = (name, by) => { part[i] = PART[name]; for (let j = 0; j < 3; j++) shade[a + j] = by(j) }
    if (F[a + 2] > 0) { as(F[a + 2] > 0.9 ? 'skin' : 'lips', (j) => c[j] / skin[j]); continue }

    Object.assign(v, { r: Math.round(F[a] * 100), glow: F[a + 1], w: R[i * 4 + 3], x: P[a], y: P[a + 1], z: P[a + 2], green: c[1] > c[0] * 1.2 && c[1] > c[2] * 1.3 })
    // How dark it is at this spot says the green channel; the other two have to agree.
    let found = null, off = 0.015
    for (const k of known) {
      const lit = c[1] / k.c[1]
      if (lit > 1.02 || lit < 0.38) continue
      const dim = lit + (1 - lit) * 0.06, e = (Math.abs(c[0] - k.c[0] * dim) + Math.abs(c[2] - k.c[2] * dim)) / (k.c[0] + k.c[2])
      if (e < off) { off = e; found = k; v.lit = [dim, lit, dim] }
    }
    v.hex = found?.hex
    if (!face) wears[i] = isHat(v) ? WEARS.hat : isBag(v) ? WEARS.bag : WEARS.body

    if (face && v.r === 90) as('brow', () => 0.72)
    // Noor's curls get lighter towards their ends, so no single colour finds them.
    else if (who === 'noor' && v.r === 85 && v.y > 1.1 && !face) as('hair', () => Math.min(1.25, Math.max(0.3, (light(c) / light(known[0].c)) ** 0.4)))
    else if (found?.name === 'hair') { if (v.w === 7 || (!face && (v.r === 60 || v.r === 65))) as('hair', (j) => v.lit[j]) }
    else if (found) as(found.name, (j) => v.lit[j] * found.tone)
  }
  return { part, wears, shade }
}
