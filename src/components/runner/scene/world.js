// The way through the three places: what stands at its sides, the great hands
// that carry lamps, gardens and ice, and the gate of two hands before each place.
//
//   const world = makeWorld(stage, air)
//   await world.ready()                 the hands are carved beside the page
//   world.build(0)                      a place; the others when there is time
//   world.show(way, now)                moves everything, mixes the light
import { Color, Group, Mesh } from 'three'
import garden, { island, tree } from './garden'
import { lamps } from './glow'
import hands, { mirrored } from './hands'
import kit, { dice } from './kit'
import north, { crystals } from './north'
import { LONG, placeAt, PLACES } from './places'
import sea from './sea'

const SECTION = 100, SETS = [sea, garden, north]
const tone = new Color()

// Where a hand stands: [metres into the place, x, height of the wrist, size, turned]
const BOWLS = [[24, 10.5, 2.4, 4.6, -0.55], [78, -13, 3.6, 5.4, 0.6], [150, 15, 4.4, 6.2, -0.6], [214, -12, 2.8, 5, 0.5], [282, 13.5, 3.6, 5.6, -0.6], [342, -16, 4.6, 6.4, 0.6]]
const FAR = [[95, 52, 9, 15, -0.5], [190, -58, 11, 17, 0.5], [310, 60, 10, 16, -0.5], [385, -50, 8, 14, 0.5]]
const PALM = [0, 0.235, 0.32] // the middle of what lies in the hand, in its own measure
const GATE = 7.4 // size of the hands of the gate

export default function makeWorld(stage, air) {
  const { scene } = stage, fine = stage.quality > 2, built = [], solid = air.solid(), wet = air.solid({ mirror: 1, side: 1 })
  const load = [ // light that comes from what the hand carries
    { at: PALM, color: '#ffb266', power: 1.5 }, { at: PALM, color: '#ffd9e4', power: 0.15 }, { at: PALM, color: '#58ffd0', power: 1.2 },
  ].map((lamp) => [air.solid({ lamp, stone: true }), air.solid({ lamp, stone: true, mirror: 1, side: 1 })])
  const spark = { at: [0.1, 1.0, 0], color: '#ffe0a8', power: 6 }, gates = [air.solid({ lamp: spark, stone: true }), air.solid({ lamp: spark, stone: true, mirror: 1, side: 1 })]
  let carved = null
  const ready = () => hands().then((h) => { carved = { bowl: h.bowl, wobl: mirrored(h.bowl), far: h.far, raf: mirrored(h.far), reach: h.reach, hcaer: mirrored(h.reach) } })

  const still = (mesh) => { mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); return mesh }

  function build(i) {
    if (built[i]) return
    const wetToo = !PLACES[i].clouds, group = new Group(), sections = []
    const sets = [SETS[i](11 + i * 50, SECTION, fine), SETS[i](97 + i * 50, SECTION, fine)]
    const models = sets.map((s) => ({ solid: s.solid, lamps: s.lamps.length ? lamps(air, s.lamps, { mirror: wetToo }) : null }))
    for (let k = 0; k < LONG / SECTION; k++) {
      const part = new Group(), { solid: g, lamps: l } = models[k % 2]
      part.position.z = -k * SECTION
      part.scale.x = k > 1 ? -1 : 1
      part.add(still(new Mesh(g, solid)))
      if (wetToo) part.add(Object.assign(still(new Mesh(g, wet)), { renderOrder: -4 }))
      if (l) { const m = new Mesh(l.geometry, l.material); m.frustumCulled = false; m.renderOrder = 5; part.add(m) }
      group.add(part)
      sections.push({ part, from: k * SECTION, to: (k + 1) * SECTION })
    }

    // the hands, each only while it can be seen
    const all = [...BOWLS, ...FAR], standing = []
    all.forEach(([z, x, y, s, turn], n) => {
      const near = fine && n < BOWLS.length, g = carved[(near ? ['bowl', 'wobl'] : ['far', 'raf'])[x > 0 ? 0 : 1]]
      for (const [m, order] of wetToo ? [[load[i][0], 0], [load[i][1], -4]] : [[load[i][0], 0]]) {
        const mesh = new Mesh(g, m)
        mesh.position.set(x, y, -z)
        mesh.rotation.y = turn
        mesh.scale.setScalar(s)
        mesh.updateMatrix()
        mesh.matrixAutoUpdate = false
        mesh.frustumCulled = false
        mesh.renderOrder = order
        group.add(mesh)
        standing.push({ part: mesh, from: z - 10, to: z + 10 })
      }
    })
    // and what they carry
    const b = kit(), glows = [], r = dice(5 + i)
    for (const [z, x, y, s, turn] of all) {
      const c = Math.cos(turn), sn = Math.sin(turn), [px, py, pz] = PALM.map((v) => v * s), gx = x + px * c + pz * sn, gz = -z - px * sn + pz * c, gy = y + py
      if (i === 0) {
        b.look('#ffd9a0', { glow: 1.6 }).ball(gx, gy, gz, 0.225 * s, 24)
        glows.push([gx, gy, gz, 1.15 * s, '#ffb870', 0.5])
      } else if (i === 1) {
        island(b, gx, gy - 0.02 * s, gz, 0.33 * s, 300 + z)
        tree(b, r, gx, gy, gz, 0.95 * s, z)
        tree(b, r, gx + 0.16 * s, gy, gz - 0.1 * s, 0.6 * s, z + 3)
      } else {
        crystals(b, r, gx, gy - 0.16 * s, gz, 0.85 * s, 6)
        glows.push([gx, gy + 0.2 * s, gz, 1.2 * s, '#6dffd4', 0.5])
      }
    }
    const goods = b.done()
    group.add(still(new Mesh(goods, solid)))
    if (wetToo) group.add(Object.assign(still(new Mesh(goods, wet)), { renderOrder: -4 }))

    // The gate: two hands reach for each other over the path, and light jumps between them.
    if (i || built.length) {
      const y = 8.2, tips = 0.55
      for (const [name, side] of [['reach', -1], ['hcaer', 1]]) for (const [m, order] of wetToo || PLACES[(i + 2) % 3].clouds === 0 ? [[gates[0], 0], [gates[1], -4]] : [[gates[0], 0]]) {
        const mesh = new Mesh(carved[name], m)
        mesh.position.set(side * (tips + 0.86 * GATE), y - side * 0.35, 0)
        mesh.rotation.set(0, 0, side * 1.42)
        mesh.scale.setScalar(GATE)
        mesh.frustumCulled = false
        mesh.renderOrder = order
        group.add(mesh)
      }
      glows.push([0, y + 0.9, 0.1, 4.2, '#ffd9a0', 0.7], [0, y + 0.9, 0.1, 1.1, '#fff4dc', 1.2])
    }
    if (glows.length) group.add(lamps(air, glows, { mirror: wetToo }))
    scene.add(group)
    built[i] = { group, sections: [...sections, ...standing] }
  }

  return {
    ready, build,
    get built() { return built.length },
    show(way, eye) {
      const n = Math.floor(way / LONG), into = way - n * LONG, here = placeAt(way)
      // the light turns with the gate: the last metres before it and the first behind it
      const k = into > LONG - 34 ? (into - (LONG - 34)) / 60 : into < 26 && n > 0 ? (into + 34) / 60 : -1
      const e = k < 0 ? 0 : k * k * (3 - 2 * k), was = (here + 2) % 3
      if (into < 26 && n > 0) air.mix(was, here, e); else air.mix(here, (here + 1) % 3, Math.max(0, e))
      tone.copy(air.now.stone)
      for (const [m, w] of load) { m.color.copy(tone); w.color.copy(tone).multiplyScalar(0.8) }
      gates[0].color.copy(tone); gates[1].color.copy(tone)
      for (const p of built) if (p) p.group.visible = false
      for (let j = Math.floor((way - eye - 14) / LONG); j <= n + 1; j++) {
        const p = j >= 0 && built[((j % 3) + 3) % 3]
        if (!p || j * LONG - way > air.now.far + 20) continue
        p.group.visible = true
        p.group.position.z = way - j * LONG
        for (const { part, from, to } of p.sections) { const at = way - j * LONG; part.visible = to > at - eye - 3 && from < at + air.now.far + 10 }
      }
      return { place: here, into }
    },
  }
}
