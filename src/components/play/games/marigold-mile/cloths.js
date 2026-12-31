// What hangs, and moves in the wind: washing on its line, valances, flags, and the awnings
// between the houses, which give way when somebody lands on one.
//
//   const c = makeCloths(material)      material from makeClothStuff()
//   c.sheet(x, y, z, w, h, print, { turn, folds, phase })    hangs down from y
//   c.awning(x, y, z, w, d, print)                           lies, its middle at x and z
//   c.flag(points, print)                                    three corners [x, y, z]
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshStandardMaterial, Vector2, Vector4 } from 'three'
import { makePart } from './mason'
import { cell } from './prints'

const TAU = Math.PI * 2

export function makeClothStuff(map) {
  const uniforms = { uTime: { value: 0 }, uHit: { value: new Vector4(0, 0, 9, 0) }, uWho: { value: new Vector2(0, 99) } }
  const material = new MeshStandardMaterial({ map, roughness: 0.88, side: DoubleSide, transparent: true, forceSinglePass: true })
  // What hangs between the camera and the one it follows is seen through.
  const move = `
    vSolid = 1.0;
    if (aSway.y < 0.0) { float r = distance(position.xz, uHit.xy); transformed.y += aSway.x * (0.03 * sin(uTime * 1.3 + position.x * 1.1 + position.z) - uHit.w * exp(-r * r * 0.8) * cos(uHit.z * 15.0) * exp(-uHit.z * 4.2)); }
    else { float t = uTime * 1.5 + aSway.y; transformed += normal * aSway.x * (0.085 * sin(t + (position.x + position.z) * 1.4) + 0.03 * sin(t * 2.3 + position.y * 4.0)); transformed.y += aSway.x * 0.012 * sin(t * 1.7);
      vSolid = 1.0 - 0.8 * smoothstep(-0.3, 0.5, position.z - uWho.y) * (1.0 - smoothstep(1.0, 1.7, abs(position.x - uWho.x))) * step(position.y, 2.6); }`
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aSway; uniform float uTime; uniform vec4 uHit; uniform vec2 uWho; varying float vSolid;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${move}`)
    // The sun comes through thin cloth.
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSolid;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a = vSolid;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.24, 0.20, 0.16);')
  }
  material.customProgramCacheKey = () => 'marigold cloth'
  return { material, uniforms }
}

export default function makeCloths() {
  const at = [], face = [], uv = [], sway = []
  const grid = (nx, ny, print, spot) => {
    const [u0, v0, uw, vh] = cell(print, 4, 2), one = (i, k) => { const s = spot(i / nx, k / ny); at.push(...s.p); face.push(...s.n); uv.push(u0 + uw * (s.u ?? i / nx), v0 + vh * (1 - (s.v ?? k / ny))); sway.push(s.s, s.phase) }
    for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) one(i + a, k + b)
  }
  return {
    sheet(x, y, z, w, h, print, { turn = 0, folds = 2.5, phase = 0, stiff = 0 } = {}) {
      const c = Math.cos(turn), s = Math.sin(turn)
      grid(Math.max(4, Math.round(w * 8)), 5, print, (u, v) => {
        const a = u * folds * TAU + phase, X = (u - 0.5) * w, Z = Math.sin(a) * 0.034 * (0.35 + v), slope = Math.cos(a) * folds * TAU * 0.034 * (0.35 + v) / w, l = Math.hypot(slope, 1), nx = -slope / l, nz = 1 / l
        return { p: [x + X * c + Z * s, y - v * h - 0.03 * Math.sin(u * Math.PI), z - X * s + Z * c], n: [nx * c + nz * s, 0, -nx * s + nz * c], s: (stiff ? 0.25 : 1) * v * v, phase: Math.abs(phase) % 50 }
      })
    },
    awning(x, y, z, w, d, print) {
      grid(Math.max(6, Math.round(w * 3)), 9, print, (u, v) => {
        const deep = 0.34 * d * 0.25, slope = Math.cos(v * Math.PI) * Math.PI * deep / d, l = Math.hypot(slope, 1)
        return { p: [x + (u - 0.5) * w, y - Math.sin(v * Math.PI) * deep, z + (0.5 - v) * d], n: [0, 1 / l, -slope / l], s: Math.sin(v * Math.PI), phase: -1 }
      })
    },
    flag(corners, print, phase = 0) {
      const [u0, v0, uw, vh] = cell(print, 4, 2)
      corners.forEach(([x, y, z], i) => { at.push(x, y, z); face.push(0, 0, 1); uv.push(u0 + uw * [0.1, 0.9, 0.5][i], v0 + vh * [0.9, 0.9, 0.35][i]); sway.push(i === 2 ? 1.6 : 0, phase) })
    },
    mesh(material) {
      const g = new BufferGeometry()
      for (const [name, list, n] of [['position', at, 3], ['normal', face, 3], ['uv', uv, 2], ['aSway', sway, 2]]) g.setAttribute(name, new BufferAttribute(new Float32Array(list), n))
      // The far ones first, so that they are there behind one that is seen through.
      const sides = Array.from({ length: at.length / 9 }, (_, i) => i * 3).sort((a, b) => at[a * 3 + 2] - at[b * 3 + 2])
      g.setIndex(sides.flatMap((i) => [i, i + 1, i + 2]))
      const part = makePart(new Mesh(g, material), sides.map((i) => at[i * 3 + 2]), sides.map((_, i) => i * 3).concat(sides.length * 3))
      part.mesh.renderOrder = -1
      at.length = face.length = uv.length = sway.length = 0
      return part
    },
  }
}
