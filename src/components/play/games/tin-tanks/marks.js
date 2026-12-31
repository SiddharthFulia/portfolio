// What the tanks leave in the sand, the marbles they fire, and the dots that show where the own gun points.
import {
  BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  ShaderMaterial, SphereGeometry, Vector3, CircleGeometry,
} from 'three'

export const PRINT = 0.16 // metres of belt in one print: laid end to end they make one track

/** Prints of the belts. They are blown away within some seconds. */
export function makeTracks(most = 1500, lasts = 7) {
  const born = new InstancedBufferAttribute(new Float32Array(most).fill(-99), 1), time = { value: 0 }
  born.setUsage(DynamicDrawUsage)
  const g = new PlaneGeometry(0.13, PRINT).rotateX(-Math.PI / 2)
  g.setAttribute('aBorn', born)
  const mesh = new InstancedMesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uTime: time },
    vertexShader: 'attribute float aBorn; uniform float uTime; varying vec2 vUv; varying float vLeft; void main() { vUv = uv; vLeft = 1.0 - (uTime - aBorn) / ' + lasts.toFixed(1) + '; gl_Position = vLeft > 0.0 ? projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }',
    fragmentShader: 'varying vec2 vUv; varying float vLeft; void main() { float ridge = smoothstep(0.30, 0.50, abs(fract(vUv.y * 3.0) - 0.5) * 2.0), side = smoothstep(0.0, 0.14, min(vUv.x, 1.0 - vUv.x)); gl_FragColor = vec4(0.36, 0.24, 0.12, side * (0.15 + 0.27 * ridge) * min(1.0, vLeft * 1.6)); }',
  }), most)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  const m = new Matrix4()
  let next = 0
  return {
    mesh,
    add(x, z, turn, now) {
      for (const s of [-0.215, 0.215]) {
        mesh.setMatrixAt(next, m.makeRotationY(turn).setPosition(x + Math.cos(turn) * s, 0.006, z - Math.sin(turn) * s))
        born.array[next] = now
        next = (next + 1) % most
      }
      mesh.instanceMatrix.needsUpdate = true
      born.needsUpdate = true
    },
    step(now) { time.value = now },
    clear() { born.array.fill(-99); born.needsUpdate = true },
  }
}

const POINTS = 15, HIGH = 0.30
/** The marbles with their tails. */
export function makeMarbles(many, colors, env) {
  const ball = new InstancedMesh(new SphereGeometry(1, 20, 14), new MeshStandardMaterial({ roughness: 0.08, metalness: 0.1, envMap: env, envMapIntensity: 1.7 }), many), list = Array.from({ length: many }, () => ({ on: false, tail: [], left: 0 }))
  ball.castShadow = true
  ball.frustumCulled = false
  const at = new Float32Array(many * POINTS * 6), shade = new Float32Array(many * POINTS * 8), g = new BufferGeometry(), index = []
  for (let k = 0; k < many; k++) for (let i = 0; i < POINTS - 1; i++) { const a = (k * POINTS + i) * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  g.setIndex(index)
  g.setAttribute('position', new BufferAttribute(at, 3).setUsage(DynamicDrawUsage))
  g.setAttribute('color', new BufferAttribute(shade, 4).setUsage(DynamicDrawUsage))
  const tails = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: 2, toneMapped: false }))
  tails.frustumCulled = false
  const m = new Matrix4(), c = new Color(), pale = colors.map((color) => new Color(color).lerp(new Color('#ffffff'), 0.25))
  for (let k = 0; k < many; k++) ball.setColorAt(k, c.copy(pale[Math.floor((k * colors.length) / many)]).lerp(new Color('#ffffff'), 0.2))
  let clock = 0
  return {
    ball, tails, high: HIGH,
    set(k, x, z, size) { const b = list[k]; if (!b.on) { b.tail.length = 0; b.on = true } b.x = x; b.z = z; b.size = size; b.left = 1 },
    off(k) { list[k].on = false },
    step(dt) {
      clock += dt
      const sample = clock > 1 / 75
      if (sample) clock = 0
      let moved = false
      list.forEach((b, k) => {
        if (!b.on && !b.tail.length) { if (b.still) return; b.still = true } else b.still = false // nothing of it is left to see
        moved = true
        ball.setMatrixAt(k, b.on ? m.makeScale(b.size, b.size, b.size).setPosition(b.x, HIGH, b.z) : m.makeScale(0, 0, 0))
        if (sample) { if (b.on) b.tail.unshift([b.x, b.z]); else b.tail.pop(); if (b.tail.length > POINTS - 1) b.tail.pop() }
        const tint = pale[Math.floor((k * colors.length) / many)], n = b.tail.length
        for (let i = 0; i < POINTS; i++) {
          const p = i === 0 && b.on ? [b.x, b.z] : b.tail[Math.min(n - 1, Math.max(0, i - (b.on ? 1 : 0)))] ?? [0, 0], q = b.tail[Math.min(n - 1, i)] ?? p, o = b.tail[Math.min(n - 1, i + 1)] ?? q
          let dx = q[0] - o[0], dz = q[1] - o[1]
          const d = Math.hypot(dx, dz) || 1, wide = n > 1 ? 0.075 * (1 - i / POINTS) : 0, v = (k * POINTS + i) * 6, w = (k * POINTS + i) * 8, strong = i >= n ? 0 : 0.62 * (1 - i / POINTS)
          dx = (dx / d) * wide; dz = (dz / d) * wide
          at[v] = p[0] - dz; at[v + 1] = HIGH; at[v + 2] = p[1] + dx; at[v + 3] = p[0] + dz; at[v + 4] = HIGH; at[v + 5] = p[1] - dx
          for (const s of [0, 4]) { shade[w + s] = tint.r; shade[w + s + 1] = tint.g; shade[w + s + 2] = tint.b; shade[w + s + 3] = strong }
        }
      })
      if (moved) ball.instanceMatrix.needsUpdate = g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true
    },
    clear() { for (const b of list) { b.on = false; b.tail.length = 0 } },
  }
}

/** Dots from the muzzle to the first wall and a little further, the way a marble would go. */
export function makeSight(most = 26) {
  const mesh = new InstancedMesh(new CircleGeometry(1, 14).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#fffaf0', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), most), m = new Matrix4(), v = new Vector3()
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  return {
    mesh,
    show(points) {
      for (let i = 0; i < most; i++) { const p = points[i], s = p ? p[2] : 0; mesh.setMatrixAt(i, m.makeScale(s, s, s).setPosition(p ? v.set(p[0], HIGH, p[1]) : v.set(0, 0, 0))) }
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
