// All tin on the sand, whole or in pieces: one draw call for each kind of part, however
// many tanks there are. The colour of a tank, its stripes and its blinking come with each part.
//
//   const tins = makeTins({ env, many, colors })
//   tins.begin()   tins.put(kind, matrix, seat, pale)   tins.belts(matrix, [left, right])   tins.end()     every frame
//   kinds: hull, wheel, turret, gun, lid, key, gear, spring
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh,
  MeshStandardMaterial, RepeatWrapping, SphereGeometry, SRGBColorSpace, TorusGeometry,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const CREAM = '#f4ead3', DARK = '#2b2a2e', BRASS = '#d8a93f', STEEL = '#aeb4bd'
export const TOP = 0.465, R = 0.112 // the edge of the hatch, and half as high as a belt

// Every corner has a colour of its own, and how much of the tank's colour comes on top.
function part(g, color, coat = 0) {
  const o = g.index ? g.toNonIndexed() : g, n = o.attributes.position.count, own = new Float32Array(n * 3), more = new Float32Array(n * 2), c = new Color(color)
  for (let i = 0; i < n; i++) { own.set([c.r, c.g, c.b], i * 3); more[i * 2] = coat }
  o.deleteAttribute('uv')
  o.setAttribute('color', new BufferAttribute(own, 3))
  o.setAttribute('coat', new BufferAttribute(more, 2))
  return o
}
const NONE = '#000000', PALE = new Color(0.28, 0.28, 0.28)

function hull() {
  const parts = [
    part(new RoundedBoxGeometry(0.28, 0.22, 0.60, 2, 0.05).translate(0, 0.20, 0), NONE, 0.62),
    part(new RoundedBoxGeometry(0.56, 0.035, 0.62, 2, 0.015).translate(0, 0.262, 0), NONE, 1),
    part(new RoundedBoxGeometry(0.42, 0.085, 0.50, 3, 0.035).translate(0, 0.305, 0.02), NONE, 1),
    part(new BoxGeometry(0.562, 0.012, 0.624).translate(0, 0.262, 0), CREAM),
    ...[-1, 1].map((s) => part(new BoxGeometry(0.05, 0.004, 0.46).translate(s * 0.165, 0.349, 0.02), PALE, 0.72)),
  ]
  for (const s of [-1, 1]) {
    parts.push(part(new CylinderGeometry(0.045, 0.045, 0.05, 14).rotateX(Math.PI / 2).translate(s * 0.13, 0.295, -0.30), STEEL), part(new SphereGeometry(0.036, 12, 8).translate(s * 0.13, 0.295, -0.315), '#ffe9a0'))
    for (let i = 0; i < 4; i++) parts.push(part(new SphereGeometry(0.013, 6, 4).translate(s * 0.255, 0.281, -0.24 + i * 0.16), CREAM))
  }
  return mergeGeometries(parts)
}

const LONG = 0.42, WIDE = 0.145
/** The belt: a strip around two wheels, with its picture running along it. */
function belt(x) {
  const round = Math.PI * R, all = 2 * LONG + 2 * round, steps = 44, at = [], to = [], uv = [], index = []
  for (let i = 0; i <= steps; i++) {
    let s = (i / steps) * all, y, z, ny, nz
    if (s < LONG) { y = R; z = LONG / 2 - s; ny = 1; nz = 0 } else if (s < LONG + round) { const a = (s - LONG) / R; ny = Math.cos(a); nz = -Math.sin(a); y = ny * R; z = -LONG / 2 + nz * R } else if (s < 2 * LONG + round) { y = -R; z = -LONG / 2 + (s - LONG - round); ny = -1; nz = 0 } else { const a = (s - 2 * LONG - round) / R; ny = -Math.cos(a); nz = Math.sin(a); y = ny * R; z = LONG / 2 + nz * R }
    for (const side of [-1, 1]) { at.push(x + (side * WIDE) / 2, y + R, z); to.push(0, ny, nz); uv.push(side < 0 ? 0 : 1, ((i / steps) * all) / 0.09) }
    if (i < steps) { const k = i * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(to), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  g.setIndex(index)
  return g
}
/** The right one around its own middle. The left one is the same, turned round. */
function wheel() {
  const parts = [part(new RoundedBoxGeometry(WIDE - 0.02, 2 * R - 0.03, LONG + 2 * R - 0.04, 3, R - 0.02), DARK)]
  for (const z of [-LONG / 2, 0, LONG / 2]) {
    const r = z ? 0.075 : 0.058
    parts.push(part(new CylinderGeometry(r, r, 0.03, 18).rotateZ(Math.PI / 2).translate(WIDE / 2 - 0.004, 0, z), CREAM), part(new CylinderGeometry(0.02, 0.02, 0.04, 10).rotateZ(Math.PI / 2).translate(WIDE / 2 + 0.004, 0, z), BRASS))
  }
  return mergeGeometries(parts)
}
function ridges() {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = 32; c.height = 32
  g.fillStyle = '#3a383d'; g.fillRect(0, 0, 32, 32)
  g.fillStyle = '#17161a'; g.fillRect(0, 0, 32, 11)
  g.fillStyle = '#5a575e'; g.fillRect(0, 11, 32, 3)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.colorSpace = SRGBColorSpace
  return t
}
const turret = () => mergeGeometries([
  part(new CylinderGeometry(0.172, 0.195, 0.115, 30, 1, true).translate(0, TOP - 0.0575, 0), NONE, 1), part(new TorusGeometry(0.163, 0.016, 8, 30).rotateX(Math.PI / 2).translate(0, TOP, 0), CREAM),
  part(new CylinderGeometry(0.152, 0.152, 0.01, 24).translate(0, TOP - 0.045, 0), DARK), part(new RoundedBoxGeometry(0.15, 0.10, 0.10, 2, 0.03).translate(0, TOP - 0.06, -0.17), NONE, 0.75),
])
const gun = () => mergeGeometries([
  part(new CylinderGeometry(0.038, 0.044, 0.44, 16).rotateX(Math.PI / 2).translate(0, 0, -0.40), NONE, 1),
  part(new CylinderGeometry(0.058, 0.052, 0.08, 18).rotateX(Math.PI / 2).translate(0, 0, -0.615), CREAM), part(new CylinderGeometry(0.036, 0.036, 0.004, 14).rotateX(Math.PI / 2).translate(0, 0, -0.657), DARK),
])
/** The lid: a dome with one to six cream stripes, so that nobody needs the colour to know it. Each corner knows on which seats' lids it is cream: one bit for a seat. */
function lid(seats) {
  const dome = part(new SphereGeometry(0.165, 72, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1), NONE, 1), at = dome.attributes.position, coat = dome.attributes.coat
  for (let i = 0; i < at.count; i += 3) {
    const x = (at.getX(i) + at.getX(i + 1) + at.getX(i + 2)) / 3, z = (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3
    let bits = 0
    for (let stripes = 1; stripes <= seats; stripes++) {
      const a = (Math.atan2(x, -z) / (Math.PI * 2) + 1) * stripes
      if (Math.abs(a - Math.round(a)) / stripes < 0.043) bits |= 1 << (stripes - 1)
    }
    for (let k = 0; k < 3; k++) coat.setY(i + k, bits)
  }
  return mergeGeometries([dome, part(new TorusGeometry(0.166, 0.014, 8, 30).rotateX(Math.PI / 2), STEEL), part(new SphereGeometry(0.028, 12, 8).translate(0, 0.128, 0), BRASS)])
}
const key = () => mergeGeometries([
  part(new CylinderGeometry(0.014, 0.014, 0.10, 8).rotateX(Math.PI / 2).translate(0, 0, 0.03), BRASS),
  ...[-1, 1].map((s) => part(new TorusGeometry(0.045, 0.016, 8, 18).translate(s * 0.05, 0, 0.075), BRASS)),
])
const gear = () => mergeGeometries([part(new CylinderGeometry(0.065, 0.065, 0.024, 16), BRASS), ...Array.from({ length: 8 }, (_, i) => part(new BoxGeometry(0.03, 0.024, 0.024).translate(0.075, 0, 0).rotateY((i * Math.PI) / 4), BRASS))])
function spring() {
  const parts = []
  for (let i = 0; i < 5; i++) parts.push(part(new TorusGeometry(0.05, 0.010, 6, 16).rotateX(Math.PI / 2 + 0.18).translate(0, i * 0.038, 0), STEEL))
  return mergeGeometries(parts)
}

const tin = (env) => {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.30, metalness: 0.42, envMap: env, envMapIntensity: 1.15 }), cream = new Color(CREAM)
  m.onBeforeCompile = (s) => {
    s.uniforms.uCream = { value: cream }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 coat; attribute vec3 aTint; attribute vec2 aWho; uniform vec3 uCream; varying float vPale;')
      .replace('#include <color_vertex>', 'vColor = ((int(coat.y + 0.5) >> int(aWho.x + 0.5)) & 1) == 1 ? uCream : color + coat.x * aTint; vPale = aWho.y;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPale;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vPale;')
  }
  return m
}
const rubber = () => {
  const m = new MeshStandardMaterial({ map: ridges(), roughness: 0.9 })
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRun;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.y += position.x < 0.0 ? aRun.x : aRun.y;') }
  return m
}

export default function makeTins({ env, many, colors }) {
  const group = new Group(), tints = colors.map((c) => new Color(c)), coat = tin(env), brass = new MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.75, envMap: env, envMapIntensity: 1.3 })
  const each = (g, name, size, n) => { const a = new InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(DynamicDrawUsage); g.setAttribute(name, a); return a }
  // What is small throws no shadow of its own: that would be a second draw call.
  const all = (geometry, material, n, shadow) => {
    const mesh = new InstancedMesh(geometry, material, n)
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0
    group.add(mesh)
    return mesh
  }
  const painted = (geometry, n) => ({ mesh: all(geometry, coat, n, true), tint: each(geometry, 'aTint', 3, n), who: each(geometry, 'aWho', 2, n) }), plain = (geometry, n) => ({ mesh: all(geometry, brass, n, false) })
  const kinds = { hull: painted(hull(), many), wheel: painted(wheel(), many * 2), turret: painted(turret(), many), gun: painted(gun(), many), lid: painted(lid(many), many), key: plain(key(), many), gear: plain(gear(), many * 3), spring: plain(spring(), many * 2) }
  const both = mergeGeometries([belt(-0.215), belt(0.215)]), run = each(both, 'aRun', 2, many), belts = all(both, rubber(), many, false), list = Object.values(kinds)
  return {
    group,
    begin() { for (const { mesh } of list) mesh.count = 0; belts.count = 0 },
    put(kind, matrix, seat, pale = 0) {
      const { mesh, tint, who } = kinds[kind], i = mesh.count++, c = tints[seat]
      mesh.setMatrixAt(i, matrix)
      if (tint) { tint.setXYZ(i, c.r, c.g, c.b); who.setXY(i, seat, pale) }
    },
    belts(matrix, [left, right]) { const i = belts.count++; belts.setMatrixAt(i, matrix); run.setXY(i, left, right) },
    end() {
      for (const { mesh, tint, who } of list) { mesh.instanceMatrix.needsUpdate = true; if (tint) tint.needsUpdate = who.needsUpdate = true }
      belts.instanceMatrix.needsUpdate = run.needsUpdate = true
    },
  }
}
