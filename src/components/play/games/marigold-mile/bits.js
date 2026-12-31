// Small things that fly: petals, dust, scraps of kite paper. And the warm air: a swirl
// where it waits, streaks along somebody it carries.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three'

export const PETALS = ['#ff9a1f', '#ffc93f', '#ff7a2a', '#ffe08a'], DUST = ['#e8cfae', '#d9b78e', '#f2e2c6'], PAPER = ['#e5243f', '#ffd23f', '#1b6fd0', '#12a08c', '#ff4f9a', '#ffffff']

// Drawn once before anybody needs it: the program is ready then, and nothing halts in the race.
const early = (mesh) => { let drawn = false; mesh.onAfterRender = () => { drawn = true }; return (show) => { mesh.visible = show || !drawn } }

export default function makeBits(most = 260) {
  const mesh = new InstancedMesh(new PlaneGeometry(1, 0.72), new MeshStandardMaterial({ roughness: 0.85, side: DoubleSide }), most), list = Array.from({ length: most }, () => ({ left: 0 }))
  const m = new Matrix4(), q = new Quaternion(), at = new Vector3(), big = new Vector3(), color = new Color()
  mesh.frustumCulled = false
  for (let i = 0; i < most; i++) { mesh.setMatrixAt(i, m.makeScale(0, 0, 0)); mesh.setColorAt(i, color.set('#fff')) }
  const show = early(mesh)
  let next = 0, busy = false
  return {
    mesh,
    burst(x, y, z, { n = 6, colors = DUST, speed = 1.5, up = 2, life = 0.7, size = 0.07, wide = 0.4, along = 0, fall = 9 }) {
      for (let k = 0; k < n; k++) {
        const a = Math.random() * 6.283, o = Math.random(), v = speed * (0.4 + 0.8 * Math.random()), i = next++ % most
        Object.assign(list[i], { x: x + Math.cos(a) * o * wide, y: y + Math.random() * 0.1, z: z + Math.sin(a) * o * wide, vx: Math.cos(a) * v, vy: up * (0.4 + 0.9 * Math.random()), vz: Math.sin(a) * v - along, left: life * (0.6 + 0.7 * Math.random()), life, fall, size: size * (0.6 + 0.8 * Math.random()), turn: a, spin: 9 * (Math.random() - 0.5) })
        mesh.setColorAt(i, color.set(colors[Math.floor(Math.random() * colors.length)]))
      }
      mesh.instanceColor.needsUpdate = true
      busy = true
      show(true)
    },
    step(dt) {
      show(busy)
      if (!busy) return
      busy = false
      list.forEach((b, i) => {
        if (b.left <= 0) return
        b.left -= dt
        b.vy = Math.max(b.fall < 5 ? -1.1 : -9, b.vy - b.fall * dt)
        b.vx *= 1 - dt * 1.6; b.vz *= 1 - dt * 1.6
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.turn += b.spin * dt
        const k = b.left > 0 ? b.size * Math.min(1, b.left / (b.life * 0.45)) : 0
        q.set(Math.sin(b.turn) * 0.7, Math.cos(b.turn * 0.7) * 0.7, Math.sin(b.turn * 1.3) * 0.5, 0.3).normalize()
        mesh.setMatrixAt(i, m.compose(at.set(b.x, b.y, b.z), q, big.setScalar(k)))
        busy = true
      })
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}

/** The warm air that waits over a lane: three bands that wind forwards, and petals that ride in them. */
export function makeGusts(gusts, lane) {
  const P = [], U = [], turns = 1.15, long = 2.5, N = 44
  for (let b = 0; b < 3; b++) for (let i = 0; i < N; i++) for (const [a, w] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const u = (i + a) / N, t = u * turns * 6.283 + (b * 6.283) / 3, r = 0.5 + 0.24 * Math.sin(u * Math.PI), z = (0.5 - u) * long + (w - 0.5) * 0.3
    P.push(Math.cos(t) * r, Math.sin(t) * r, z); U.push(u, w)
  }
  const petal = (k) => { const u = (k * 0.137) % 1; for (const [a, w] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { P.push((a - 0.5) * 0.13, (w - 0.5) * 0.1, u); U.push(2 + (k % 3), k) } }
  for (let k = 0; k < 15; k++) petal(k)
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2))
  const time = { value: 0 }, material = new MeshBasicMaterial({ transparent: true, depthWrite: false, side: DoubleSide })
  material.defines = { USE_UV: '' }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aGust; uniform float uTime; varying vec2 vSpot; varying float vOn;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSpot = uv; vOn = aGust.y;
        if (uv.x > 1.5) { float u = fract(position.z - uTime * 0.0 + uTime * 0.42 + aGust.x), t = u * 7.2 + uv.y * 2.1 + uTime * 1.2, r = 0.42 + 0.2 * fract(uv.y * 0.37), k = uTime * 5.0 + uv.y;
          vec2 s = position.xy * smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.88, 1.0, u)); transformed = vec3(cos(t) * r + s.x * cos(k), sin(t) * r + s.y, (0.5 - u) * 2.7 + s.x * sin(k)); }
        else { float a = uTime * 2.4 + aGust.x * 6.0; transformed.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy; }
        transformed *= 1.0 + (1.0 - vOn) * 0.9;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; varying vec2 vSpot; varying float vOn;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vSpot.x > 1.5) { diffuseColor = vec4(vSpot.x < 2.5 ? vec3(1.0, 0.33, 0.02) : vSpot.x < 3.5 ? vec3(1.0, 0.60, 0.05) : vec3(1.0, 0.86, 0.45), vOn); }
        else { float u = vSpot.x, e = abs(vSpot.y - 0.5) * 2.0, run = 0.45 + 0.55 * smoothstep(0.1, 1.0, fract(u * 1.6 - uTime * 1.3));
          diffuseColor = vec4(mix(vec3(1.0, 0.66, 0.16), vec3(1.0, 0.95, 0.74), run), (1.0 - e * e) * run * smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.8, 1.0, u)) * 0.9 * vOn); }`)
  }
  material.customProgramCacheKey = () => 'marigold gust'
  const mesh = new InstancedMesh(g, material, Math.max(1, gusts.length)), on = new Float32Array(Math.max(1, gusts.length) * 2), m = new Matrix4()
  gusts.forEach((w, i) => { mesh.setMatrixAt(i, m.makeTranslation((w.lane - 1) * lane, 0.92, -w.d - 0.3)); on.set([i * 0.37, 1], i * 2) })
  const kept = new InstancedBufferAttribute(on, 2)
  g.setAttribute('aGust', kept)
  mesh.count = gusts.length
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  const taken = new Map()
  return {
    mesh,
    /** Somebody went through this one: it opens and is gone, for this player only. */
    take(i) { if (!taken.has(i)) taken.set(i, 0) },
    update(t, dt) {
      time.value = t
      for (const [i, k] of taken) if (k < 1) { const now = Math.min(1, k + dt * 3.4); taken.set(i, now); on[i * 2 + 1] = 1 - now; kept.needsUpdate = true }
    },
  }
}

/** Air that rushes past a runner, from front to back. */
export function makeStreaks(n = 22) {
  const mesh = new InstancedMesh(new PlaneGeometry(0.016, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: new Color('#fff3d6'), transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }), n), m = new Matrix4()
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  const show = early(mesh)
  return {
    mesh,
    update(t, x, z, much) {
      show(much > 0.01)
      if (much <= 0.01) return
      mesh.material.opacity = 0.75 * much
      for (let i = 0; i < n; i++) {
        const u = (i * 0.618 + t * (2.2 + (i % 5) * 0.25)) % 1, a = i * 2.399, r = 0.5 + ((i * 0.37) % 1) * 0.75, long = 0.7 + (i % 4) * 0.35
        m.makeScale(1, 1, long * Math.sin(u * Math.PI))
        m.setPosition(x + Math.cos(a) * r, 0.95 + Math.sin(a) * r * 0.8, z - 3.4 + u * 6.2)
        mesh.setMatrixAt(i, m)
      }
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
