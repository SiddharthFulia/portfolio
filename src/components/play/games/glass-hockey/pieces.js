// What moves on the table: the mallets, the puck, its trail and the sparks.
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  PlaneGeometry, Points, ShaderMaterial, Vector2, Vector3,
} from 'three'
import { glass, OUT, TEAMS } from './glass.js'

const lathe = (points, segments = 56) => new LatheGeometry(points.map(([r, h]) => new Vector2(r, h)), segments)

// ── Mallet ───────────────────────────────────────────────────────────
const MALLET_SHAPE = [[0.066, 0], [0.0705, 0.002], [0.072, 0.006], [0.072, 0.0135], [0.0705, 0.0175], [0.067, 0.0193], [0.060, 0.0190], [0.050, 0.0172], [0.041, 0.0172], [0.034, 0.020], [0.0285, 0.026], [0.0255, 0.034], [0.0252, 0.041], [0.0268, 0.048], [0.0288, 0.0535], [0.0290, 0.058], [0.0265, 0.0618], [0.021, 0.0636], [0.012, 0.0628], [0, 0.0622]]
const MALLET = /* glsl */`
uniform vec3 uTint, uAt; uniform float uStruck, uOwn;
void main() {
  vec3 N = normalize(vNormal), V = normalize(cameraPosition - vWorld);
  float r = length(vP), h = vHeight, up = clamp(dot(N, V), 0.0, 1.0), f = mirror(up);
  // Light stands in thick glass where one looks along it.
  vec3 col = uTint * (0.045 + 0.40 * pow(1.0 - up, 2.2));
  float ring = exp(-pow((r - 0.0605) / 0.0030, 2.0)) * step(h, 0.03);
  float foot = exp(-pow((h - 0.003) / 0.004, 2.0)) * smoothstep(0.066, 0.071, r);
  float top = smoothstep(0.055, 0.0605, h), dot_ = top * (1.0 - smoothstep(0.0085, 0.0105, r)), cap = top * exp(-pow((r - 0.0195) / 0.0018, 2.0));
  col += uTint * (ring * (1.25 + 2.2 * uStruck) + foot * 0.8 + cap * 0.9);
  col += mix(uTint * 0.5, vec3(1.0, 0.98, 0.94) * 1.5, uOwn) * dot_;
  vec2 to = uPuck.xy - uAt.xy; float d = length(to);
  float faces = clamp(dot(normalize(vP + 1e-5), to / max(d, 1e-4)), 0.0, 1.0);
  col += uPuckTint * uPuck.z * faces * faces * exp(-max(0.0, d - 0.117) * 16.0) * (0.14 + 0.5 * step(0.06, r)) * (1.0 - top);
  col += room(reflect(-V, N), 0.0) * f * 1.35 + uTint * uStruck * 0.10;
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}`
let malletShape = null
export function makeMallet(light, team, own) {
  malletShape ??= lathe(MALLET_SHAPE)
  const uniforms = { uTint: { value: new Color(TEAMS[team]) }, uAt: { value: new Vector3() }, uStruck: { value: 0 }, uOwn: { value: own ? 1 : 0 } }
  const mesh = new Mesh(malletShape, glass(light, MALLET, { uniforms }))
  mesh.position.y = 0.002
  mesh.renderOrder = 2
  return {
    mesh,
    set(x, y, struck) { mesh.position.x = x; mesh.position.z = -y; uniforms.uAt.value.set(x, y, 0); uniforms.uStruck.value = struck },
  }
}

// ── Puck ─────────────────────────────────────────────────────────────
const PUCK_SHAPE = [[0.040, 0], [0.0435, 0.0015], [0.045, 0.004], [0.045, 0.0125], [0.0435, 0.0150], [0.0405, 0.0162], [0.033, 0.0158], [0.022, 0.0146], [0, 0.0142]]
const PUCK = /* glsl */`
uniform float uLit, uAngle, uSpin;
void main() {
  vec3 N = normalize(vNormal), V = normalize(cameraPosition - vWorld);
  float r = length(vP), h = vHeight, up = clamp(dot(N, V), 0.0, 1.0), f = mirror(up), a = atan(vP.y, vP.x) - uAngle;
  float blur = clamp(abs(uSpin) * 0.012, 0.0, 0.42);
  float third = abs(fract(a * 3.0 / 6.28318) - 0.5) * 2.0;
  float arms = smoothstep(0.62 - blur, 0.70 + blur, third) * smoothstep(0.0115, 0.0135, r) * (1.0 - smoothstep(0.0285, 0.0305, r));
  float ring = exp(-pow((r - 0.0375) / 0.0024, 2.0)) * step(0.012, h), side = smoothstep(0.0425, 0.0448, r);
  vec3 hot = mix(uPuckTint, vec3(1.0), 0.55);
  vec3 col = uPuckTint * (0.05 + 0.30 * pow(1.0 - up, 2.0)) + hot * uLit * (ring * 2.6 + side * 0.85 + arms * 0.62);
  col += room(reflect(-V, N), 0.0) * f * 1.2;
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}`
const HALO = /* glsl */`
varying vec2 vUv; uniform vec3 uPuckTint; uniform float uLit, uLate;
void main() {
  vec2 p = vUv * 2.0 - 1.0; float r = length(p);
  vec3 col = uPuckTint * uLit * 0.34 * exp(-r * r * 7.0) * smoothstep(1.0, 0.6, r);
  // The time runs out on this side: a ring around the puck closes.
  float ring = exp(-pow((r - 0.62) / 0.022, 2.0)), a = atan(p.x, p.y) / 6.28318 + 0.5;
  float left = 1.0 - clamp((uLate - 0.57) / 0.43, 0.0, 1.0);
  col += vec3(1.0, 0.25, 0.30) * ring * step(0.571, uLate) * (0.16 + 1.5 * step(a, left));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`
const PLAIN = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
const shine = { transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }

export function makePuck(light) {
  const uniforms = { uLit: { value: 1 }, uAngle: { value: 0 }, uSpin: { value: 0 }, uLate: { value: 0 } }
  const group = new Group(), body = new Mesh(lathe(PUCK_SHAPE), glass(light, PUCK, { uniforms }))
  const halo = new Mesh(new PlaneGeometry(0.26, 0.26).rotateX(-Math.PI / 2), new ShaderMaterial({ ...shine, vertexShader: PLAIN, fragmentShader: HALO, uniforms: { ...light, ...uniforms } }))
  halo.position.y = 0.019
  halo.renderOrder = 5
  body.renderOrder = 3
  group.add(body, halo)
  return {
    group,
    set({ x, y, high = 0, size = 1, lit = 1, angle = 0, spin = 0, late = 0 }) {
      group.position.set(x, 0.0025 + high, -y)
      group.scale.setScalar(size)
      group.visible = size > 0.01
      uniforms.uLit.value = lit; uniforms.uAngle.value = angle; uniforms.uSpin.value = spin; uniforms.uLate.value = late
    },
  }
}

// ── Trail ────────────────────────────────────────────────────────────
// The way of the puck, bent by its spin, as a ribbon that gets thin and dark.
const POINTS = 44, LASTS = 0.42
export function makeTrail(light) {
  const position = new Float32Array(POINTS * 6), age = new Float32Array(POINTS * 4), index = []
  for (let i = 0; i < POINTS - 1; i++) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3).setUsage(DynamicDrawUsage))
  geometry.setAttribute('aAge', new Float32BufferAttribute(age, 2).setUsage(DynamicDrawUsage))
  geometry.setIndex(index)
  const mesh = new Mesh(geometry, new ShaderMaterial({
    ...shine, side: DoubleSide, uniforms: light,
    vertexShader: 'attribute vec2 aAge; varying vec2 vAge; void main() { vAge = aAge; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uPuckTint; varying vec2 vAge;
      void main() { float k = 1.0 - vAge.x, side = 1.0 - vAge.y * vAge.y;
        vec3 col = uPuckTint * k * k * (0.55 * side + 0.75 * pow(side, 6.0)) + vec3(1.0) * pow(k, 6.0) * pow(side, 8.0) * 0.5;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  const p = geometry.attributes.position.array, g = geometry.attributes.aAge.array
  let points = []
  return {
    mesh,
    clear() { points = [] },
    add(x, y, time, speed) {
      const last = points[0]
      if (last && Math.hypot(x - last.x, y - last.y) > 0.2) points = []
      points.unshift({ x, y, time, wide: Math.min(1, speed / 1.6) })
      while (points.length > POINTS || (points.length && time - points.at(-1).time > LASTS)) points.pop()
      const n = points.length
      for (let i = 0; i < POINTS; i++) {
        const a = points[Math.min(i, n - 1)], before = points[Math.max(0, Math.min(i, n - 1) - 1)], after = points[Math.min(n - 1, i + 1)]
        const dx = before.x - after.x, dy = before.y - after.y, len = Math.hypot(dx, dy)
        const old = Math.min(1, (time - a.time) / LASTS), w = len > 1e-5 ? 0.036 * a.wide * (1 - old) ** 0.8 / len : 0
        p.set([a.x - dy * w, 0.006, -(a.y + dx * w), a.x + dy * w, 0.006, -(a.y - dx * w)], i * 6)
        g.set([old, -1, old, 1], i * 4)
      }
      mesh.visible = n > 2
      geometry.attributes.position.needsUpdate = geometry.attributes.aAge.needsUpdate = true
    },
  }
}

// ── Sparks ───────────────────────────────────────────────────────────
const SPARKS = 160
export function makeSparks(scale) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(SPARKS * 3), 3).setUsage(DynamicDrawUsage))
  geometry.setAttribute('aTint', new Float32BufferAttribute(new Float32Array(SPARKS * 4), 4).setUsage(DynamicDrawUsage))
  const mesh = new Points(geometry, new ShaderMaterial({
    ...shine, uniforms: { uScale: scale },
    vertexShader: 'attribute vec4 aTint; varying vec4 vTint; uniform float uScale; void main() { vTint = aTint; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = uScale * (0.006 + 0.012 * aTint.a) / -m.z; }',
    fragmentShader: 'varying vec4 vTint; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vTint.rgb * vTint.a * exp(-r * r * 5.0) * 1.6, 1.0);\n#include <colorspace_fragment>\n}',
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  const at = geometry.attributes.position.array, tint = geometry.attributes.aTint.array
  const all = Array.from({ length: SPARKS }, () => ({ left: 0, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, c: null }))
  let next = 0
  return {
    mesh,
    /** `n` of them at x, y, away in the direction of angle, spread over `wide`. */
    burst(n, x, y, color, { angle = 0, wide = Math.PI * 2, speed = 0.8, up = 0.5, life = 0.45 } = {}) {
      for (let i = 0; i < n; i++) {
        const s = all[next++ % SPARKS], a = angle + (Math.random() - 0.5) * wide, v = speed * (0.25 + Math.random() * 0.9)
        Object.assign(s, { left: life * (0.5 + Math.random() * 0.7), life, x, y, z: 0.015, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: Math.random() * up, c: color })
      }
    },
    step(dt) {
      all.forEach((s, i) => {
        if (s.left <= 0) { tint[i * 4 + 3] = 0; return }
        s.left -= dt
        const slow = Math.exp(-dt * 2.6)
        s.vx *= slow; s.vy *= slow; s.vz -= 1.7 * dt
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt
        if (s.z < 0.004) { s.z = 0.004; s.vz *= -0.45 }
        at.set([s.x, s.z, -s.y], i * 3)
        tint.set([s.c.r, s.c.g, s.c.b, Math.max(0, s.left / s.life)], i * 4)
      })
      geometry.attributes.position.needsUpdate = geometry.attributes.aTint.needsUpdate = true
    },
  }
}
