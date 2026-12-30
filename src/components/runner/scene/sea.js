// What stands in the moonlit sea: reeds that carry light, paper boats, stones.
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import kit, { dice, rock } from './kit'

export const tube = (points, r, long = 10, sides = 5) => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), long, r, sides)

// A sheet folded into a boat: two sides that lean out, a sail in the middle.
function boat(b, x, y, z, turn, size) {
  const side = [[-1, 0.42, 0], [-0.62, -0.1, 0], [0.62, -0.1, 0], [1, 0.42, 0], [0, 0.40, 0.44]]
  b.look('#fff3e2', { glow: 0.5 })
  b.sheet(x, y, z, turn, size, [
    [side[0], side[1], side[4]], [side[1], side[2], side[4]], [side[2], side[3], side[4]],
  ])
  b.look('#ffe2c2', { glow: 0.85 }).sheet(x, y, z, turn, size, [[[-0.42, 0.34, 0], [0.42, 0.34, 0], [0, 0.98, 0]]])
}

export default function sea(seed, long) {
  const b = kit(), r = dice(seed), lamps = []
  for (let z = -4, i = 0; z > -long; z -= 11.5, i++) for (const side of [-1, 1]) {
    // three reeds from one foot, bent over by what they carry
    const x = side * (4.7 + r() * 0.9), z0 = z - (side > 0 ? 5.5 : 0) - r() * 2
    b.look('#2a2b48', { gloss: 0.5 }).add(rock(seed + i * 7 + side, 0.4), x, -0.72, z0, { size: [0.55, 0.32, 0.5] })
    for (let k = 0; k < 3; k++) {
      const h = 1.1 + r() * 1.7 + (k === 1 ? 0.7 : 0), lean = -side * (0.25 + r() * 0.55), dz = (k - 1) * 0.34 + r() * 0.2, bow = 0.25 + r() * 0.3
      const end = [x + lean + -side * bow, h - 0.12, z0 + dz * 2]
      b.look('#5a5583', { gloss: 0.6 }).add(tube([[x, -0.7, z0 + dz * 0.4], [x + lean * 0.25, h * 0.45, z0 + dz], [x + lean * 0.7, h * 0.93, z0 + dz * 1.6], [x + lean - side * bow * 0.55, h * 1.02, z0 + dz * 1.9], end], 0.026, 16))
      const size = 0.085 + r() * 0.05
      b.look('#ffcf8a', { glow: 2.4 }).ball(end[0], end[1] - size * 0.9, end[2], size, 9, { size: [1, 1.25, 1] })
      lamps.push([end[0], end[1] - size, end[2], 0.62 + size * 3, k === 1 ? '#ff9d6e' : '#ffc072', 0.95])
    }
  }
  for (let z = -10; z > -long; z -= 17) {
    const side = r() < 0.5 ? -1 : 1, x = side * (7.5 + r() * 9)
    boat(b, x, -0.5, z - r() * 6, (r() - 0.5) * 1.4, 0.8 + r() * 0.5)
    lamps.push([x, 0.15, z, 1.7, '#ffb070', 0.5])
  }
  for (let z = -6; z > -long; z -= 14) {
    const side = r() < 0.5 ? -1 : 1, x = side * (9 + r() * 22), s = 0.7 + r() * 2
    b.look('#33335a', { gloss: 0.35 }).add(rock(seed + Math.round(z), 0.45, 2), x, -0.9, z - r() * 6, { size: [s, s * 0.55, s * 0.9] })
  }
  return { solid: b.done(), lamps }
}
