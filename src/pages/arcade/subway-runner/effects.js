// Dust, sparks, paper, bubbles and drops of paint: one mesh of little squares
// that look at the camera.
// And the wind that streams past when the runner is fast.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CustomBlending, CylinderGeometry, DynamicDrawUsage, InstancedBufferAttribute, Group, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, Color,
} from 'three'
import { random } from './places/parts'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const DUST = 0, SPARK = 1, PAPER = 2, BUBBLE = 3, DROP = 4
const tint = new Color()

export function makeBits(stage, most = 240) {
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const attr = (name, n) => { const a = new InstancedBufferAttribute(new Float32Array(most * n), n); a.setUsage(DynamicDrawUsage); g.setAttribute(name, a); return a }
  const at = attr('at', 3), color = attr('tint', 3), how = attr('how', 4) // size, strength, kind, turn
  const mesh = new Mesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec3 at, tint; attribute vec4 how; varying vec2 vAt; varying vec3 vTint; varying vec2 vHow;
      void main() { vAt = position.xy; vTint = tint; vHow = how.yz;
        float c = cos(how.w), s = sin(how.w); vec2 p = position.xy * how.x;
        if (how.z > 1.5 && how.z < 2.5) p.y *= 0.35 + 0.65 * abs(sin(how.w * 2.3));
        vec4 v = viewMatrix * vec4(at, 1.0); vHow.x *= smoothstep(0.5, 1.5, -v.z); v.xy += vec2(p.x * c - p.y * s, p.x * s + p.y * c); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec2 vAt; varying vec3 vTint; varying vec2 vHow;
      void main() { float d = length(vAt);
        if (vHow.y > 3.5) { float k = smoothstep(1.0, 0.86, d) * vHow.x; gl_FragColor = vec4(vTint * (0.82 + 0.3 * vAt.y) * k, k); return; }
        if (vHow.y > 2.5) { float k = (smoothstep(0.62, 0.9, d) * smoothstep(1.0, 0.92, d) + smoothstep(0.24, 0.1, length(vAt - vec2(-0.36, 0.4)))) * vHow.x; gl_FragColor = vec4(vTint * k, k * 0.7); return; }
        if (vHow.y > 1.5) { gl_FragColor = vec4(vTint * vHow.x, vHow.x); return; }
        if (vHow.y > 0.5) { float k = pow(max(0.0, 1.0 - d), 1.6) * 1.6 + smoothstep(0.35, 0.15, d); gl_FragColor = vec4(vTint * k * vHow.x, 0.0); return; }
        float k = smoothstep(1.0, 0.0, d) * vHow.x; gl_FragColor = vec4(vTint * k, k); }`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  stage.scene.add(mesh)
  const list = []
  const r = random(3331)

  const add = (kind, n, { x, y, z, color: hue, size = 0.1, speed = 2, up = 1, fall = 5, life = 0.6, ride = 1, wide = 1, tall = 0, drag = 1.5 }) => {
    if (calm.matches) return
    const share = stage.quality > 1 ? 1 : 0.5
    for (let i = 0; i < Math.ceil(n * share) && list.length < most; i++) {
      const a = r() * Math.PI * 2, v = speed * (0.4 + r() * 0.8)
      tint.set(Array.isArray(hue) ? hue[i % hue.length] : hue)
      if (kind !== SPARK) tint.convertLinearToSRGB()
      list.push({ kind, x: x + (r() - 0.5) * 0.2 * wide, y: y + (r() - 0.5) * tall, z: z + (r() - 0.5) * 0.2 * wide, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (0.5 + r()), fall, drag, size: size * (0.6 + r() * 0.8), life: life * (0.6 + r() * 0.7), t: 0, ride, r: tint.r, g: tint.g, b: tint.b, turn: r() * 6, spin: (r() - 0.5) * 12 })
    }
  }
  return {
    dust: (n, set) => add(DUST, n, { color: '#cfc4b4', size: 0.22, up: 0.8, fall: 0.6, life: 0.55, speed: 0.9, drag: 3, ...set }),
    sparks: (n, set) => add(SPARK, n, { color: '#ffd27a', size: 0.09, up: 3, fall: 9, life: 0.55, speed: 3, ...set }),
    paper: (n, set) => add(PAPER, n, { color: ['#e2442a', '#ffb629', '#fbf0da', '#3f8fa8'], size: 0.07, up: 4.5, fall: 3.2, life: 1.9, speed: 3.4, drag: 1.4, ...set }),
    bubbles: (n, set) => add(BUBBLE, n, { color: '#dff6ff', size: 0.07, up: 0.8, fall: -1.4, life: 1.3, speed: 1.1, drag: 2.2, ...set }),
    drops: (n, set) => add(DROP, n, { color: '#8fd3f2', size: 0.045, up: 3, fall: 9, life: 0.8, speed: 2.4, drag: 0.4, ...set }),
    clear() { list.length = 0 },
    /** `flow`: metres the ground has moved towards the camera. */
    update(dt, flow) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]
        p.t += dt
        if (p.t >= p.life) { list[i] = list[list.length - 1]; list.pop(); continue }
        const k = Math.exp(-p.drag * dt)
        p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.fall * dt
        p.x += p.vx * dt; p.z += p.vz * dt + flow * p.ride; p.y = Math.max(0.03, p.y + p.vy * dt); p.turn += p.spin * dt
      }
      list.forEach((p, i) => {
        const left = 1 - p.t / p.life
        at.setXYZ(i, p.x, p.y, p.z)
        color.setXYZ(i, p.r, p.g, p.b)
        how.setXYZW(i, p.kind === DUST ? p.size * (1 + (1 - left) * 2.2) : p.size * (0.4 + left * 0.6), p.kind === DUST ? left * left * 0.42 : Math.min(1, left * 2.5), p.kind, p.turn)
      })
      g.instanceCount = list.length
      mesh.visible = list.length > 0
      if (list.length) at.needsUpdate = color.needsUpdate = how.needsUpdate = true
    },
  }
}

// A column of light under a power-up, so that one sees from far where it is and which.
const pillar = new CylinderGeometry(0.62, 0.5, 3.4, 20, 1, true).translate(0, 1.7, 0), disc = new PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2)
export function makeBeacon(color) {
  const u = { uColor: { value: new Color(color) }, uTime: { value: 0 }, uSize: { value: 1 } }
  const light = (fragmentShader) => new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2, uniforms: u, fragmentShader,
    vertexShader: 'varying vec2 vAt; varying vec3 vOut, vSee; void main() { vAt = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vOut = normalMatrix * normal; vSee = -p.xyz; gl_Position = projectionMatrix * p; }',
  })
  const g = new Group()
  g.add(
    new Mesh(pillar, light(`uniform vec3 uColor; uniform float uTime, uSize; varying vec2 vAt; varying vec3 vOut, vSee;
      void main() { float face = abs(dot(normalize(vOut), normalize(vSee))); float rise = 0.75 + 0.25 * sin(vAt.y * 16.0 - uTime * 5.0);
        gl_FragColor = vec4(uColor * pow(1.0 - vAt.y, 1.6) * face * rise * uSize * 0.5, 1.0); }`)),
    new Mesh(disc, light(`uniform vec3 uColor; uniform float uTime, uSize; varying vec2 vAt;
      void main() { float d = length(vAt - 0.5) * 2.0, w = fract(uTime * 0.7); float ring = smoothstep(0.09, 0.0, abs(d - w)) * (1.0 - w);
        gl_FragColor = vec4(uColor * (pow(max(0.0, 1.0 - d), 2.0) * 0.8 + ring * 0.7) * uSize, 1.0); }`)),
  )
  g.children.forEach((m, i) => { m.position.y = i * 0.12; m.renderOrder = 4 })
  return { root: g, update(now, size) { u.uTime.value = (now / 1000) % 100; u.uSize.value = size }, dispose() { g.children.forEach((m) => m.material.dispose()) } }
}

export function makeWind(stage) {
  const n = 46, r = random(811), pos = new Float32Array(n * 12), seed = new Float32Array(n * 4), idx = []
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, rad = 2.6 + r() * 3.6, x = Math.cos(a) * rad, y = 2 + Math.sin(a) * rad * 0.8, w = 0.012 + r() * 0.016, tx = -Math.sin(a) * w, ty = Math.cos(a) * w, l = 2.4 + r() * 4, s = r()
    pos.set([x - tx, y - ty, 0, x + tx, y + ty, 0, x + tx * 0.2, y + ty * 0.2, -l, x - tx * 0.2, y - ty * 0.2, -l], i * 12)
    seed.set([s, s, s, s], i * 4)
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('seed', new BufferAttribute(seed, 1))
  g.setIndex(idx)
  const u = { uWay: { value: 0 }, uPower: { value: 0 } }
  const mesh = new Mesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2, uniforms: u,
    vertexShader: `attribute float seed; uniform float uWay; varying float vK;
      void main() { vec3 p = position; float z = mod(seed * 54.0 + uWay * (1.0 + seed * 0.5), 54.0) - 46.0; p.z += z; vK = smoothstep(-46.0, -24.0, z) * (position.z < -0.1 ? 0.0 : 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'uniform float uPower; varying float vK; void main() { gl_FragColor = vec4(vec3(1.0, 0.96, 0.88) * vK * uPower, 1.0); }',
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 9
  stage.scene.add(mesh)
  return {
    blow(power, flow) { u.uPower.value = power; u.uWay.value = (u.uWay.value + flow * 1.3) % 5400; mesh.visible = power > 0.01 },
  }
}
