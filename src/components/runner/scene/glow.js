// Round soft lights that always look at the camera.
//   lamps(air, [[x, y, z, size, '#color', power], …], { mirror })   one mesh that stands still
//   const s = sparks(stage, air)     everything that flies: s.burst, s.dust, s.halo, s.update
import { BufferAttribute, BufferGeometry, Color, CustomBlending, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor } from 'three'
import { WATER } from './air'
import { dice } from './kit'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const tint = new Color()

export function lamps(air, list, { mirror = false } = {}) {
  // in the water the same light hangs upside down, longer and weaker
  const all = mirror ? list.flatMap((l) => [l, [l[0], 2 * WATER - l[1], l[2], l[3] * 0.9, l[4], l[5] * 0.5, 2.6]]) : list
  const n = all.length, at = new Float32Array(n * 12), corner = new Float32Array(n * 8), color = new Float32Array(n * 12), idx = []
  all.forEach(([x, y, z, size, hex, power, tall = 1], i) => {
    tint.set(hex).convertLinearToSRGB()
    for (let k = 0; k < 4; k++) {
      at.set([x, y, z], (i * 4 + k) * 3)
      corner.set([(k === 1 || k === 2 ? 1 : -1) * size, (k > 1 ? 1 : -1) * size * tall], (i * 4 + k) * 2)
      color.set([tint.r * power, tint.g * power, tint.b * power], (i * 4 + k) * 3)
    }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(at, 3))
  g.setAttribute('uv', new BufferAttribute(corner, 2))
  g.setAttribute('hue', new BufferAttribute(color, 3))
  g.setIndex(idx)
  const mesh = new Mesh(g, air.shader({
    light: true,
    head: 'attribute vec3 hue; varying vec3 vHue; varying vec2 vEnd;',
    vertex: 'vHue = hue; vEnd = sign(uv);',
    paint: `float d = max(0.0, 1.0 - length(vEnd)); d = d * d;
      c = vec4(vHue * (d * 0.42 + pow(d, 5.0) * 0.9) * (1.0 - smoothstep(uFar * 0.55, uFar * 1.1, length(vView))), 1.0);`,
  }))
  mesh.material.side = DoubleSide // some sections of the way are mirrored
  // the corners are pushed out after the bend, on the screen
  const { onBeforeCompile } = mesh.material
  mesh.material.onBeforeCompile = (shader) => {
    onBeforeCompile(shader)
    shader.vertexShader = shader.vertexShader.replace('gl_Position = projectionMatrix * mvPosition; }', 'mvPosition.xy += uv; mvPosition.xyz *= 1.0 - 0.3 * abs(uv.x) / length(mvPosition.xyz); gl_Position = projectionMatrix * mvPosition; }')
  }
  mesh.material.customProgramCacheKey = () => 'lamps'
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  return mesh
}

const GLOW = 0, DUST = 1, SHARD = 2, RING = 3
export function sparks(stage, air, most = 260) {
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(8), 2))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const attr = (name, n) => { const a = new InstancedBufferAttribute(new Float32Array(most * n), n).setUsage(DynamicDrawUsage); g.setAttribute(name, a); return a }
  const at = attr('at', 3), color = attr('hue', 3), how = attr('how', 4) // size, strength, kind, turn
  const mesh = new Mesh(g, air.shader({
    transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    head: 'attribute vec3 at, hue; attribute vec4 how; varying vec3 vHue; varying vec4 vHow;',
    vertex: '',
    paint: `vec2 q = vHow.xy; float d = length(q), kind = vHow.w, power = vHow.z;
      if (kind > 2.5) { float w = smoothstep(0.16, 0.0, abs(d - 0.8)); c = vec4(vHue * w * power, 0.0); }
      else if (kind > 1.5) { float k = step(abs(q.x) + abs(q.y) * 0.8, 0.8); c = vec4(vHue * power * k * (0.8 + 0.5 * q.y), k * power * 0.55); }
      else if (kind > 0.5) { float k = smoothstep(1.0, 0.0, d) * power; c = vec4(vHue * k, k * 0.8); }
      else { float k = pow(max(0.0, 1.0 - d), 2.2) * 0.8 + smoothstep(0.30, 0.10, d) * 0.9; c = vec4(vHue * k * power, 0.0); }`,
  }))
  const bent = mesh.material.onBeforeCompile
  mesh.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vHue = hue; vHow = vec4(position.xy, how.y, how.z);
      float cs = cos(how.w), sn = sin(how.w); vec2 p = position.xy * how.x; if (how.z > 1.5 && how.z < 2.5) p.y *= 0.3 + 0.7 * abs(sin(how.w * 2.3));
      vec4 mvPosition = viewMatrix * vec4(at, 1.0);
      mvPosition.xyz *= 1.0 - 0.5 * how.x / max(1.0, length(mvPosition.xyz)); // in front of what it belongs to
      mvPosition.xy += vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
      gl_Position = projectionMatrix * mvPosition;`)
    bent(shader)
  }
  mesh.material.customProgramCacheKey = () => 'sparks'
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  stage.scene.add(mesh)

  const list = [], r = dice(3331)
  const halos = [] // of this frame, eight numbers each
  const add = (kind, n, { x, y, z, hue = '#ffffff', size = 0.1, speed = 2, up = 1, fall = 5, life = 0.6, ride = 1, wide = 0.2, tall = 0.1, drag = 1.5, grow = 0, power = 1 }) => {
    if (calm.matches) return
    n = Math.ceil(n * (stage.quality > 1 ? 1 : 0.5))
    for (let i = 0; i < n && list.length < most - 90; i++) {
      const a = r() * 6.283, v = speed * (0.4 + r() * 0.8)
      if (hue.isColor) tint.copy(hue); else tint.set(Array.isArray(hue) ? hue[i % hue.length] : hue)
      tint.convertLinearToSRGB()
      list.push({
        kind, x: x + (r() - 0.5) * wide, y: y + (r() - 0.5) * tall, z: z + (r() - 0.5) * wide, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (0.5 + r()),
        fall, drag, grow, power, size: size * (0.6 + r() * 0.8), life: life * (0.6 + r() * 0.7), t: 0, ride, r: tint.r, g: tint.g, b: tint.b, turn: r() * 6, spin: (r() - 0.5) * 12,
      })
    }
  }
  const put = (i, x, y, z, red, green, blue, size, power, kind, turn) => { at.setXYZ(i, x, y, z); color.setXYZ(i, red, green, blue); how.setXYZW(i, size, power, kind, turn) }
  return {
    mesh,
    burst: (n, set) => add(GLOW, n, { size: 0.09, up: 3, fall: 8, life: 0.55, speed: 3, ...set }),
    dust: (n, set) => add(DUST, n, { size: 0.2, up: 0.7, fall: 0.5, life: 0.5, speed: 0.8, drag: 3, grow: 2, power: 0.34, ...set }),
    shards: (n, set) => add(SHARD, n, { size: 0.12, up: 3.4, fall: 9, life: 0.9, speed: 3.6, drag: 0.8, ...set }),
    ring: (set) => add(RING, 1, { size: 0.5, speed: 0, up: 0, fall: 0, life: 0.45, grow: 3, drag: 0, wide: 0, tall: 0, ...set }),
    halo(x, y, z, size, hue, power) { halos.push(x, y, z, hue.x, hue.y, hue.z, size, power) },
    clear() { list.length = 0 },
    /** `flow`: metres the ground has moved towards the camera. */
    update(dt, flow) {
      let n = 0
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]
        p.t += dt
        if (p.t >= p.life) { list[i] = list[list.length - 1]; list.pop(); continue }
        const k = Math.exp(-p.drag * dt)
        p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.fall * dt
        p.x += p.vx * dt; p.z += p.vz * dt + flow * p.ride; p.y = Math.max(0.03, p.y + p.vy * dt); p.turn += p.spin * dt
      }
      for (const p of list) {
        const left = 1 - p.t / p.life
        put(n++, p.x, p.y, p.z, p.r, p.g, p.b, p.grow ? p.size * (1 + (1 - left) * p.grow) : p.size * (0.4 + left * 0.6), p.power * (p.kind === GLOW ? Math.min(1, left * 2.5) : left * left), p.kind, p.turn)
      }
      for (let i = 0; i < halos.length && n < most; i += 8) put(n++, halos[i], halos[i + 1], halos[i + 2], halos[i + 3], halos[i + 4], halos[i + 5], halos[i + 6], halos[i + 7], GLOW, 0)
      halos.length = 0
      g.instanceCount = n
      mesh.visible = n > 0
      if (n) at.needsUpdate = color.needsUpdate = how.needsUpdate = true
    },
  }
}
