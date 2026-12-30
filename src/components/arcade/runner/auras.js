// What a power-up looks like on the one who has it, the soft shadow at the
// feet, and the dust of the shoes. Nothing here costs anything while it is not
// seen; everything that moves does so on the graphics card.
import {
  BufferAttribute, BufferGeometry, CircleGeometry, Color, Group, IcosahedronGeometry, InstancedBufferAttribute,
  InstancedBufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3,
} from 'three'
import { HITS } from './hits'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const { cos, sin, PI, min, max, random } = Math
const END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>'
// Light that also covers a little: it keeps its colour on a bright ground.
const glow = (more) => new ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, ...more })
const COVER = 'gl_FragColor = vec4(gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a * 0.75);'

// ── the shadow at the feet ──────────────────────────────────────────
function makeSpot() {
  const spot = new Mesh(new CircleGeometry(0.5, 28).rotateX(-PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uDark: { value: 0.5 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vAt; uniform float uDark; void main() { float d = 1.0 - min(1.0, length(vAt)); gl_FragColor = vec4(0.01, 0.01, 0.03, d * d * (3.0 - 2.0 * d) * uDark); }',
  }))
  spot.renderOrder = 1
  return spot
}

// ── the shield: a shell of small panes that flies apart when it saves ──
function makeShell() {
  const g = new IcosahedronGeometry(1, 4), p = g.attributes.position
  const middle = new Float32Array(p.count * 3), corner = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i += 3) {
    for (let k = 0; k < 3; k++) {
      const c = (p.array[i * 3 + k] + p.array[i * 3 + 3 + k] + p.array[i * 3 + 6 + k]) / 3
      for (let v = 0; v < 3; v++) middle[(i + v) * 3 + k] = c
    }
    corner.set([1, 0, 0, 0, 1, 0, 0, 0, 1], i * 3)
  }
  g.setAttribute('middle', new BufferAttribute(middle, 3))
  g.setAttribute('corner', new BufferAttribute(corner, 3))
  const u = { uTime: { value: 0 }, uIn: { value: 0 }, uBurst: { value: 0 }, uColor: { value: new Color('#59d6ff') } }
  const shell = new Mesh(g, glow({
    uniforms: u,
    vertexShader: `
      attribute vec3 middle; attribute vec3 corner;
      uniform float uBurst, uIn, uTime;
      varying vec3 vCorner; varying float vEdge, vHigh, vFade;
      void main() {
        float odd = fract(sin(dot(middle, vec3(12.9, 78.2, 37.7))) * 4375.5);
        vec3 p = mix(position, middle + (position - middle) * (1.0 - uBurst * 0.75), step(0.001, uBurst));
        p += normalize(middle) * uBurst * (0.5 + 1.3 * odd) + vec3(0.0, -0.9 * uBurst * uBurst, 1.1 * uBurst * odd);
        p *= uIn;
        vec4 at = modelViewMatrix * vec4(p, 1.0);
        vec3 n = normalize(normalMatrix * normalize(middle));
        vEdge = 1.0 - abs(dot(n, normalize(at.xyz)));
        vCorner = corner; vHigh = middle.y; vFade = 1.0 - uBurst;
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uTime, uBurst;
      varying vec3 vCorner; varying float vEdge, vHigh, vFade;
      void main() {
        float d = min(vCorner.x, min(vCorner.y, vCorner.z));
        float line = 1.0 - smoothstep(0.0, fwidth(d) * 1.6, d);
        float band = smoothstep(0.86, 1.0, sin(vHigh * 3.2 - uTime * 2.4));
        float a = pow(vEdge, 2.4) * 0.85 + line * (0.05 + 0.28 * band + 0.5 * uBurst) + 0.035 + 0.35 * uBurst;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), pow(vEdge, 5.0) * 0.6), a * vFade);
        ${END}
        gl_FragColor = vec4(gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a * 0.45);
      }`,
  }))
  shell.scale.set(0.78, 1.0, 0.78)
  shell.position.y = 0.86
  return { shell, u }
}

// Many narrow bands in one net: way(i, t) gives a point, `side` runs across.
function bands(many, parts, way, wide) {
  const pos = [], along = [], idx = []
  for (let i = 0; i < many; i++) for (let k = 0; k <= parts; k++) {
    const t = k / parts, a = way(i, t), b = way(i, min(1, t + 0.02)), c = way(i, max(0, t - 0.02))
    const d = [b[0] - c[0], b[1] - c[1], b[2] - c[2]], l = Math.hypot(d[0], d[2]) || 1, w = wide(i, t)
    // half of them stand, half of them lie, so that one sees them from everywhere
    const s = i % 2 ? [0, w, 0] : [(-d[2] / l) * w, 0, (d[0] / l) * w]
    for (const o of [-1, 1]) { pos.push(a[0] + s[0] * o, a[1] + s[1] * o, a[2] + s[2] * o); along.push(t, o, (i * 0.618) % 1) }
    if (k) { const n = pos.length / 3; idx.push(n - 4, n - 3, n - 2, n - 3, n - 1, n - 2) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('along', new BufferAttribute(new Float32Array(along), 3))
  g.setIndex(idx)
  return g
}
const BAND = 'attribute vec3 along; varying vec3 vAlong; void main() { vAlong = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'

// ── the magnet: lines that run in from ahead ────────────────────────
function makePull() {
  const u = { uTime: { value: 0 }, uIn: { value: 0 }, uColor: { value: new Color('#ff5a2b') } }
  const g = bands(16, 14, (i, t) => {
    const a = ((i + 0.5) / 16 - 0.5) * PI * 1.35, r = 0.28 + 1.55 * (1 - t) ** 1.25, y = 0.85 + (0.75 * sin(i * 2.4)) * (1 - t) ** 1.6 + 0.25 * sin(t * PI) * cos(i * 1.7)
    return [sin(a + t * 0.55) * r, y, -cos(a + t * 0.55) * r]
  }, (i, t) => 0.02 * sin(PI * min(1, t + 0.1)) + 0.006)
  const mesh = new Mesh(g, glow({
    side: 2, uniforms: u, vertexShader: BAND,
    fragmentShader: `
      varying vec3 vAlong; uniform float uTime, uIn; uniform vec3 uColor;
      void main() {
        float run = fract(vAlong.x * 1.1 - uTime * 1.5 + vAlong.z * 7.0);
        float head = smoothstep(0.45, 0.98, run) * (1.0 - smoothstep(0.98, 1.0, run));
        float a = (head * 0.95 + 0.06) * (1.0 - vAlong.y * vAlong.y) * smoothstep(0.0, 0.2, vAlong.x) * (1.0 - smoothstep(0.85, 1.0, vAlong.x));
        gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.95, 0.85), smoothstep(0.75, 1.0, head) * 0.55), a * uIn);
        ${END}
        ${COVER}
      }`,
  }))
  return { mesh, u }
}

// ── boost and sprint: wind that tears past ──────────────────────────
function makeWind() {
  const u = { uTime: { value: 0 }, uIn: { value: 0 }, uColor: { value: new Color('#ffc22e') } }
  const g = bands(26, 2, (i, t) => {
    const a = i * 2.39996, r = 0.55 + 0.75 * ((i * 0.37) % 1), long = 3.6
    return [cos(a) * r, 0.85 + sin(a) * r * 0.85, -2.2 + long * t + ((i * 0.23) % 1) * 1.4]
  }, (i) => 0.009 + 0.011 * ((i * 0.71) % 1))
  const mesh = new Mesh(g, glow({
    side: 2, uniforms: u, vertexShader: BAND,
    fragmentShader: `
      varying vec3 vAlong; uniform float uTime, uIn; uniform vec3 uColor;
      void main() {
        float run = fract(vAlong.x * 0.8 - uTime * (2.2 + vAlong.z) + vAlong.z * 9.0);
        float a = smoothstep(0.5, 0.95, run) * (1.0 - smoothstep(0.95, 1.0, run)) * (1.0 - vAlong.y * vAlong.y) * sin(vAlong.x * 3.1416);
        gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.12), a * uIn);
        ${END}
        ${COVER}
      }`,
  }))
  return { mesh, u }
}

// ── stars that circle over a head that has been hit ─────────────────
const STARS = 5
function makeStars() {
  const pos = [], star = [], idx = []
  for (let i = 0; i < STARS; i++) {
    const from = star.length / 2
    pos.push(0, 0, 0)
    star.push(i, 0)
    for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2, r = k % 2 ? 0.5 : 1; pos.push(sin(a) * r, cos(a) * r, 0); star.push(i, 1) }
    for (let k = 0; k < 10; k++) idx.push(from, from + 1 + ((k + 1) % 10), from + 1 + k)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('star', new BufferAttribute(new Float32Array(star), 2))
  g.setIndex(idx)
  const u = { uTime: { value: 0 }, uIn: { value: 0 }, uAt: { value: new Vector3() }, uWide: { value: 0.27 } }
  const mesh = new Mesh(g, new ShaderMaterial({
    uniforms: u,
    vertexShader: `
      attribute vec2 star; uniform float uTime, uIn, uWide; uniform vec3 uAt;
      varying float vRim, vOdd;
      void main() {
        float a = star.x * ${((PI * 2) / STARS).toFixed(4)} + uTime * 4.6, odd = mod(star.x, 2.0);
        vec3 p = uAt + vec3(cos(a), 0.16 * sin(a * 2.0 + uTime) + 0.12 * sin(a), sin(a)) * uWide * (0.55 + 0.45 * uIn);
        vec4 at = modelViewMatrix * vec4(p, 1.0);
        float turn = sin(uTime * 3.0 + star.x * 2.1) * 0.5, c = cos(turn), s = sin(turn);
        at.xy += mat2(c, s, -s, c) * position.xy * uWide * (0.24 - 0.07 * odd) * uIn;
        at.z += 0.02;
        vRim = star.y; vOdd = odd;
        gl_Position = projectionMatrix * at;
      }`,
    // a dark line round a bright star: it is seen before any background
    fragmentShader: `
      varying float vRim, vOdd;
      void main() {
        float w = fwidth(vRim);
        vec3 c = mix(mix(vec3(1.0, 0.62, 0.05), vec3(1.0, 0.8, 0.35), vOdd), vec3(1.0, 0.95, 0.7), smoothstep(0.62, 0.0, vRim));
        gl_FragColor = vec4(mix(c, vec3(0.13, 0.05, 0.02), smoothstep(0.76 - w, 0.76 + w, vRim)), 1.0);
        ${END}
      }`,
  }))
  mesh.frustumCulled = false
  return { mesh, u }
}

// ── dust: puffs that stay where they were kicked up ─────────────────
const PUFFS = 56
function makeDust() {
  const quad = new BufferGeometry()
  quad.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
  quad.setIndex([0, 1, 2, 0, 2, 3])
  const g = new InstancedBufferGeometry()
  g.index = quad.index
  g.setAttribute('position', quad.attributes.position)
  const born = new InstancedBufferAttribute(new Float32Array(PUFFS * 4).fill(-9), 4), way = new InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4)
  g.setAttribute('born', born)
  g.setAttribute('way', way)
  const u = { uTime: { value: 0 }, uRoot: { value: new Vector2() }, uColor: { value: new Color('#cfc4b4') } }
  const mesh = new Mesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `
      attribute vec4 born, way; uniform float uTime; uniform vec2 uRoot;
      varying vec2 vAt; varying float vLeft, vWhite;
      void main() {
        float age = (uTime - born.w) / 0.55;
        vLeft = 1.0 - clamp(age, 0.0, 1.0); vAt = position.xy;
        float t = max(age, 0.0) * 0.55, slow = (1.0 - exp(-4.0 * t)) / 4.0;
        vWhite = step(way.w, 0.0);
        vec3 p = born.xyz + vec3(way.x * slow, way.y * slow, way.z * t);
        p.xy -= uRoot;
        vec4 at = modelViewMatrix * vec4(p, 1.0);
        at.xy += position.xy * abs(way.w) * (0.45 + 1.1 * min(1.0, age)) * step(0.0, age) * step(age, 1.0);
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      varying vec2 vAt; varying float vLeft, vWhite; uniform vec3 uColor;
      void main() {
        float d = 1.0 - dot(vAt, vAt);
        if (d <= 0.0) discard;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), vWhite) * (0.8 + 0.25 * vAt.y), d * d * vLeft * vLeft * (0.55 + 0.3 * vWhite));
        ${END}
      }`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  let n = 0, last = -9
  const puff = (x, y, z, vx, vy, vz, size) => {
    if (calm.matches) return
    born.setXYZW(n, x, y, z, u.uTime.value)
    way.setXYZW(n, vx, vy, vz, size)
    n = (n + 1) % PUFFS
    born.needsUpdate = way.needsUpdate = true
    last = u.uTime.value
  }
  return { mesh, u, puff, get busy() { return u.uTime.value - last < 0.6 } }
}

export default function makeAura() {
  const group = new Group()
  const spot = makeSpot(), dust = makeDust()
  group.add(spot, dust.mesh)
  const parts = {}
  const need = (kind) => {
    if (!parts[kind]) {
      parts[kind] = { shield: makeShell, magnet: makePull, boost: makeWind, stars: makeStars }[kind]()
      group.add(parts[kind].shell ?? parts[kind].mesh)
    }
    return parts[kind]
  }
  const has = { shield: 0, magnet: 0, boost: 0 }
  const foot = [1, 1], seat = { x: 0, y: 0, z: 0.12 }
  let time = 0, burst = 0, streak = 0

  return {
    group, dust: dust.u.uColor.value,
    /** A cloud of chalk out of a bag at (x, y, z). */
    chalk(x, y, z) { for (let k = 0; k < 22; k++) { const a = k * 2.4, s = 0.6 + 1.6 * random(); dust.puff(x + cos(a) * 0.05, y, z + sin(a) * 0.05, cos(a) * s, (0.3 + random()) * 2.4, sin(a) * s * 0.6, -(0.12 + random() * 0.14)) } },
    saved() { if (parts.shield) { burst = 0.001; has.shield = 1 } },
    /** Makes and shows every part for one picture. */
    warm() { for (const k of ['shield', 'magnet', 'boost', 'stars']) { const { shell, mesh, u } = need(k); u.uIn.value = 1; (shell ?? mesh).visible = true } dust.mesh.visible = true },
    /** powers { magnet, shield, boost, sprint }: seconds each still has, move, speed, spots of the rig, at (place in the world), high (above the floor), dizzy 0..1 with the crown of the head */
    update(dt, { powers, move, speed, spots, at, high: y, landed, scale, dizzy, crown }) {
      time += dt
      spot.position.set(0, 0.012 - y, move === 'slide' ? 0.08 : 0)
      spot.scale.setScalar((move === 'slide' || move in HITS ? 1.5 : 1.05) * scale * (1 + y * 0.35))
      spot.material.uniforms.uDark.value = 0.62 * max(0.12, 1 - y * 0.62)

      for (const k of ['shield', 'magnet', 'boost']) {
        const left = powers?.[k] || (k === 'boost' && powers?.sprint) || 0, on = left > 0 && !(k === 'shield' && burst > 0)
        if (on) need(k)
        const part = parts[k]
        if (!part) continue
        has[k] = on ? min(1, has[k] + dt * 3.6) : max(0, has[k] - dt * (k === 'shield' && burst ? 0 : 4))
        const mesh = part.shell ?? part.mesh, u = part.u
        // the last two seconds come and go
        const waning = on && left < 2 ? 0.62 + 0.38 * cos(left * PI * 4) : 1
        mesh.visible = has[k] > 0 && !(k === 'boost' && calm.matches)
        if (!calm.matches || k === 'shield') u.uTime.value = time
        if (k === 'shield') {
          if (burst > 0) { burst += dt / 0.55; if (burst >= 1) { burst = 0; has.shield = 0; mesh.visible = false } }
          u.uBurst.value = burst
          const s = has[k]
          u.uIn.value = s * (1 + 0.35 * sin(s * PI)) * (0.985 + 0.015 * sin(time * 5)) * (on ? 0.9 + 0.1 * waning : 1)
          mesh.position.y = 0.86 * scale - (move === 'slide' ? 0.3 : 0)
        } else {
          u.uIn.value = has[k] * waning
          if (k === 'boost') u.uColor.value.set(powers?.sprint && !powers.boost ? '#6fe05f' : '#ffc22e')
        }
      }

      if (dizzy > 0.01) need('stars')
      if (parts.stars) {
        const { mesh, u } = parts.stars
        mesh.visible = dizzy > 0.01
        if (mesh.visible) { u.uIn.value = min(1, dizzy * (1 + 0.5 * sin(min(1, dizzy) * PI))); u.uAt.value.copy(crown); u.uWide.value = 0.27 * scale; if (!calm.matches) u.uTime.value = time }
      }

      // dust: a little with every step, more on landing, a trail while sliding
      dust.u.uTime.value = time
      dust.u.uRoot.value.set(at.x, y)
      const X = at.x
      if (speed > 0.5 && y < 0.05) {
        const back = speed * 0.4 // the air goes along with the runner for a while
        for (let i = 0; i < 2; i++) {
          const f = spots.foot[i], down = f.y < 0.12 ? 1 : 0
          if (move === 'run' && down && !foot[i] && speed > 4) for (let k = 0; k < 3; k++) dust.puff(X + f.x + (random() - 0.5) * 0.1, 0.05, f.z + 0.06, (random() - 0.5) * 0.9, 0.5 + random() * 0.6, back * (0.7 + 0.6 * random()), 0.08 + random() * 0.06)
          foot[i] = down
        }
        if (landed === 0) for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; dust.puff(X + cos(a) * 0.14, 0.05, sin(a) * 0.12, cos(a) * 3.2, 0.55, back * 0.6 + sin(a) * 1.6, 0.13 + random() * 0.08) }
        if (move === 'slide') {
          streak += dt
          if (streak > 0.016) {
            streak = 0
            const from = random() < 0.5 ? spots.hand[spots.hand[0].y < spots.hand[1].y ? 0 : 1] : seat
            dust.puff(X + from.x + (random() - 0.5) * 0.18, 0.05, from.z, (random() - 0.5) * 2.2, 0.5 + random() * 1.1, back * (0.3 + 0.7 * random()), 0.12 + random() * 0.12)
          }
        }
      }
      dust.mesh.visible = dust.busy
    },
    dispose() { group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() }) },
  }
}
