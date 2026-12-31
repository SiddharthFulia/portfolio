// What a power-up looks like on the one who has it, the soft shadow at the
// feet, and the dust of the shoes. Nothing here costs anything while it is not
// seen; everything that moves does so on the graphics card.
//
// Several go together, so each has a place of its own: the shield is a clear
// bubble, its second layer a ring of plates round it, the magnet pulls low in
// front and shows its sign at the shoulder, boost and sprint blow behind the feet.
import {
  BufferAttribute, BufferGeometry, CircleGeometry, Color, Group, IcosahedronGeometry, InstancedBufferAttribute,
  InstancedBufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3,
} from 'three'
import { HITS } from './hits'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const { cos, sin, PI, min, max, random, sqrt } = Math
const END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>'
// Light that also covers a little: it keeps its colour on a bright ground.
const glow = (more) => new ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, ...more })
// No tone curve on it: a power-up has the colour it is known by, in every game.
const LIGHT = '#include <colorspace_fragment>\n gl_FragColor = vec4(gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a * 0.86);'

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
// `uFill`: how much of a pane is seen, for the plates of the second layer.
const pane = (geometry, middle, corner, fill) => {
  geometry.setAttribute('middle', new BufferAttribute(middle, 3))
  geometry.setAttribute('corner', new BufferAttribute(corner, 3))
  const u = { uTime: { value: 0 }, uIn: { value: 0 }, uShow: { value: 1 }, uFill: { value: fill }, uBurst: { value: 0 }, uColor: { value: new Color() } }
  const mesh = new Mesh(geometry, glow({
    uniforms: u, side: fill ? 2 : 0,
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
      uniform vec3 uColor; uniform float uTime, uBurst, uShow, uFill;
      varying vec3 vCorner; varying float vEdge, vHigh, vFade;
      void main() {
        float d = min(vCorner.x, min(vCorner.y, vCorner.z));
        float line = 1.0 - smoothstep(0.0, fwidth(d) * 1.6, d);
        float band = smoothstep(0.86, 1.0, sin(vHigh * 3.2 - uTime * 2.4));
        float a = pow(vEdge, 2.6) * 0.85 + line * (0.04 + 0.26 * band + 0.5 * uBurst + uFill) + 0.02 + 0.35 * uBurst + uFill * 0.3;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), max(pow(vEdge, 5.0) * 0.4, line * uFill * 0.8)), min(1.0, a) * vFade * uShow);
        ${LIGHT}
      }`,
  }))
  return { mesh, u }
}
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
  const part = pane(g, middle, corner, 0)
  part.mesh.scale.set(0.78, 1.0, 0.78)
  return part
}
// The second layer: plates in a ring that goes round outside the shell.
const PLATES = 9
function makePlates() {
  const pos = [], middle = [], corner = []
  for (let i = 0; i < PLATES; i++) {
    const a = (i / PLATES) * PI * 2, at = (da, y, r = 1) => [sin(a + da) * r, y, cos(a + da) * r], wide = (PI / PLATES) * 0.84
    const rim = [at(-wide, 0), at(-wide * 0.62, 0.15), at(wide * 0.62, 0.15), at(wide, 0), at(wide * 0.62, -0.15), at(-wide * 0.62, -0.15)], m = at(0, 0, 1.015)
    for (let k = 0; k < 6; k++) { pos.push(...m, ...rim[k], ...rim[(k + 1) % 6]); for (let n = 0; n < 3; n++) middle.push(...at(0, 0)); corner.push(1, 1, 1, 0, 0, 0, 0, 0, 0) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  return pane(g, new Float32Array(middle), new Float32Array(corner), 0.5)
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

// ── the magnet: field lines low in front, and its sign at the shoulder ─
// The sign is part of the same net: `along.z` from 2 on is its colour.
function makePull() {
  const u = { uTime: { value: 0 }, uIn: { value: 0 }, uShow: { value: 1 }, uSign: { value: new Vector3() }, uSize: { value: 0.1 }, uColor: { value: new Color() } }
  const lines = bands(14, 16, (i, t) => { // loops from far ahead in to the feet, a side for each pole
    const o = i % 2 ? 1 : -1, n = (i >> 1) / 6, a = t * PI, r = 0.4 + 1.0 * n
    return [o * (0.12 + r * 0.72 * sin(a) ** 0.8), 0.1 + 0.1 * n + 0.26 * sin(a) * (1 - 0.5 * n), -0.28 - r * (1 + cos(a)) * 0.82]
  }, (i, t) => 0.008 + 0.017 * sin(PI * t))
  const P = [...lines.attributes.position.array], A = [...lines.attributes.along.array], idx = [...lines.index.array]
  // a horseshoe: a dark one, a coloured one on it, light tips
  const shoe = (tone, from, to, r0, r1, down) => {
    const way = [], n = 12
    if (from < 0) way.push([1, 0, -down])
    for (let k = 0; k <= n; k++) { const a = (max(0, from) + (min(1, to) - max(0, from)) * (k / n)) * PI; way.push([cos(a), sin(a), 0]) }
    if (to > 1) way.push([-1, 0, -down])
    way.forEach(([c, s, y], k) => {
      P.push(c * r0, s * r0 + y, 0, c * r1, s * r1 + y, 0)
      A.push(0, 0, tone, 0, 0, tone)
      if (k) { const m = P.length / 3; idx.push(m - 4, m - 3, m - 2, m - 3, m - 1, m - 2) }
    })
  }
  shoe(2, -1, 2, 0.34, 1.16, 0.96)
  shoe(3, -1, 2, 0.5, 1, 0.8)
  for (const o of [-1, 1]) { const m = P.length / 3; for (const [x, y] of [[0.5, -0.46], [1, -0.46], [0.5, -0.8], [1, -0.8]]) { P.push(x * o, y, 0); A.push(0, 0, 4) } idx.push(m, m + 1, m + 2, m + 1, m + 3, m + 2) }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3))
  g.setAttribute('along', new BufferAttribute(new Float32Array(A), 3))
  g.setIndex(idx)
  const mesh = new Mesh(g, glow({
    side: 2, uniforms: u,
    vertexShader: `
      attribute vec3 along; uniform vec3 uSign; uniform float uIn, uSize, uTime; varying vec3 vAlong;
      void main() {
        vAlong = along;
        vec4 at = modelViewMatrix * vec4(along.z > 1.5 ? uSign : position, 1.0);
        float turn = 0.35 + 0.16 * sin(uTime * 3.1);
        if (along.z > 1.5) { at.xy += mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy * uSize * uIn; at.z += along.z * 0.002; }
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      varying vec3 vAlong; uniform float uTime, uIn, uShow; uniform vec3 uColor;
      void main() {
        if (vAlong.z > 1.5) {
          gl_FragColor = vec4(vAlong.z > 3.5 ? vec3(0.95, 0.93, 0.88) : vAlong.z > 2.5 ? uColor : vec3(0.1, 0.02, 0.02), min(1.0, uShow * 1.5));
          #include <colorspace_fragment>
          gl_FragColor.rgb *= gl_FragColor.a;
          return;
        }
        float run = fract(uTime * -0.9 + abs(vAlong.x - 0.5) * -1.6 + vAlong.z * 7.0);
        float head = smoothstep(0.4, 0.95, run) * (1.0 - smoothstep(0.95, 1.0, run));
        float a = (head * 0.95 + 0.14) * (1.0 - vAlong.y * vAlong.y) * smoothstep(0.0, 0.12, vAlong.x) * (1.0 - smoothstep(0.88, 1.0, vAlong.x));
        gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.95, 0.85), smoothstep(0.75, 1.0, head) * 0.55), a * uIn * uShow);
        ${LIGHT}
      }`,
  }))
  return { mesh, u }
}

// ── boost and sprint: a jet behind the shoes, and wind while alone ───
const JET = 18
function makeWind() {
  const u = { uTime: { value: 0 }, uIn: { value: 0 }, uShow: { value: 1 }, uAlone: { value: 1 }, uColor: { value: new Color() } }
  const g = bands(JET + 14, 3, (i, t) => {
    if (i < JET) {
      const o = i % 2 ? 1 : -1, n = ((i >> 1) + 0.5) / (JET / 2), a = i * 2.39996, r = 0.05 + 0.26 * t * sqrt(n)
      return [o * 0.1 + cos(a) * r, 0.1 + 0.3 * t * n + sin(a) * r * 0.45 * t, 0.12 + (1.1 + 1.3 * ((i * 0.37) % 1)) * t]
    }
    const a = i * 2.39996, r = 0.8 + 0.5 * ((i * 0.37) % 1)
    return [cos(a) * r, 0.95 + sin(a) * r * 0.75, -1.6 + 3.6 * t + ((i * 0.23) % 1)]
  }, (i, t) => (i < JET ? 0.03 * (1 - t * 0.75) : 0.012))
  // the wind is told from the jet by `along.z`
  const al = g.attributes.along, each = al.count / (JET + 14)
  for (let i = JET * each; i < al.count; i++) al.array[i * 3 + 2] += 2
  const mesh = new Mesh(g, glow({
    side: 2, uniforms: u, vertexShader: BAND,
    fragmentShader: `
      varying vec3 vAlong; uniform float uTime, uIn, uShow, uAlone; uniform vec3 uColor;
      void main() {
        float wind = step(1.5, vAlong.z), odd = fract(vAlong.z);
        float run = fract(vAlong.x * mix(1.4, 0.8, wind) - uTime * (2.4 + odd) + odd * 9.0);
        float puff = smoothstep(0.15, 0.8, run) * (1.0 - smoothstep(0.85, 1.0, run));
        float a = mix((0.25 + 0.75 * puff) * (1.0 - vAlong.x) * smoothstep(0.0, 0.08, vAlong.x), smoothstep(0.5, 0.95, run) * (1.0 - smoothstep(0.95, 1.0, run)) * sin(vAlong.x * 3.1416) * uAlone * 0.8, wind);
        gl_FragColor = vec4(mix(uColor, vec3(1.0), mix(0.75 * (1.0 - smoothstep(0.0, 0.3, vAlong.x)), 0.12, wind)), a * (1.0 - vAlong.y * vAlong.y) * uIn * uShow);
        ${LIGHT}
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

const KINDS = ['shield', 'plates', 'magnet', 'boost']
export default function makeAura() {
  const group = new Group()
  const spot = makeSpot(), dust = makeDust()
  group.add(spot, dust.mesh)
  const parts = {}
  const need = (kind) => {
    if (!parts[kind]) {
      parts[kind] = { shield: makeShell, plates: makePlates, magnet: makePull, boost: makeWind, stars: makeStars }[kind]()
      parts[kind].mesh.frustumCulled = false // it moves in the shader, and warm() has to draw it wherever one looks
      group.add(parts[kind].mesh)
    }
    return parts[kind]
  }
  const has = { shield: 0, plates: 0, magnet: 0, boost: 0 }, burst = { shield: 0, plates: 0 }
  const tones = { shield: new Color('#59d6ff'), magnet: new Color('#ff4a2b'), boost: new Color('#ffc22e'), sprint: new Color('#6fe05f') }
  const foot = [1, 1], seat = { x: 0, y: 0, z: 0.12 }
  let time = 0, streak = 0, crowd = 0, ground = 1

  return {
    group, dust: dust.u.uColor.value,
    /** The dust of somebody who comes down at (x, z). */
    thud(x, z) { for (let k = 0; k < 10; k++) { const a = k * 0.628; dust.puff(x + cos(a) * 0.2, 0.05, z + sin(a) * 0.2, cos(a) * 2.6, 0.7, sin(a) * 2, 0.12 + random() * 0.09) } },
    /** A cloud of chalk out of a bag at (x, y, z). */
    chalk(x, y, z) { for (let k = 0; k < 22; k++) { const a = k * 2.4, s = 0.6 + 1.6 * random(); dust.puff(x + cos(a) * 0.05, y, z + sin(a) * 0.05, cos(a) * s, (0.3 + random()) * 2.4, sin(a) * s * 0.6, -(0.12 + random() * 0.14)) } },
    /** Other colours for a game: { shield, magnet, boost, sprint }, each '#rrggbb'. */
    tint(more) { for (const k in more) tones[k]?.set(more[k]) },
    /** The outermost layer flies apart; what is under it stays. */
    saved() { const k = parts.plates && has.plates > 0.4 && !burst.plates ? 'plates' : 'shield'; if (parts[k]) { burst[k] = 0.001; has[k] = 1 } },
    /** Makes and shows every part for one picture. */
    warm() { for (const k of ['shield', 'plates', 'magnet', 'boost', 'stars']) { const { mesh, u } = need(k); u.uIn.value = 1; mesh.visible = true } dust.mesh.visible = true },
    /** powers { magnet, shield, boost, sprint }: seconds each still has, and the layers of
     *  the shield; spots of the rig, at: place in the world, high: above the floor,
     *  dizzy 0..1 with the crown of the head, lies: where the body is over the ground
     *  after a hit, y below 0 is over a hole */
    update(dt, { powers, move, speed, spots, at, high: y, landed, scale, dizzy, crown, lies }) {
      time += dt
      ground = min(1, max(0, ground + (at.y > -0.05 && lies.y >= 0 ? dt : -dt) / 0.05)) // no ground, no shadow
      spot.visible = ground > 0
      spot.position.set(lies.x, 0.012 - y, move === 'slide' ? 0.08 : lies.z)
      spot.scale.setScalar((move === 'slide' || move in HITS ? 1.5 : 1.05) * scale * (1 + y * 0.35))
      spot.material.uniforms.uDark.value = 0.62 * max(0.12, 1 - y * 0.62) * ground

      const slide = move === 'slide' ? 0.3 : 0, full = max(has.shield, 0) + has.magnet + has.boost
      crowd += (max(0, full - 1) - crowd) * min(1, dt * 6) // how many others there are
      for (const k of KINDS) {
        const left = (k === 'plates' ? (powers?.layers > 1 && powers.shield) : k === 'boost' ? powers?.boost || powers?.sprint : powers?.[k]) || 0
        const on = left > 0 && !(burst[k] > 0)
        if (on) need(k)
        const part = parts[k]
        if (!part) continue
        const { mesh, u } = part, flies = burst[k] > 0
        has[k] = on ? min(1, has[k] + dt * 3.6) : max(0, has[k] - dt * (flies ? 0 : 4))
        mesh.visible = has[k] > 0
        if (!mesh.visible) continue
        // the last second and a half blinks, faster and faster, but never more than three times a second
        const gone = 1.5 - left, ends = on && gone > 0 ? 0.5 + 0.5 * cos(PI * gone * (calm.matches ? 2 : 3.6 + 0.8 * gone)) : 1
        u.uShow.value = (0.12 + 0.88 * ends) * (1 - 0.16 * min(2, crowd))
        if (!calm.matches || flies) u.uTime.value = time
        if (k in burst) {
          if (flies) { burst[k] += dt / 0.55; if (burst[k] >= 1) { burst[k] = 0; has[k] = 0; mesh.visible = false } }
          u.uColor.value.copy(tones.shield)
          u.uBurst.value = burst[k]
          const s = has[k], pop = s * (1 + 0.35 * sin(s * PI))
          u.uIn.value = pop * (0.985 + 0.015 * sin(time * 5))
          mesh.position.y = (k === 'plates' ? 0.8 : 0.86) * scale - slide
          if (k === 'plates') { mesh.scale.setScalar(0.98); if (!calm.matches) mesh.rotation.set(0.16 * sin(time * 1.3), time * 1.1, 0.16 * cos(time * 1.3)) }
        } else {
          u.uIn.value = has[k]
          if (k === 'boost') { u.uColor.value.copy(tones[powers?.boost || !powers?.sprint ? 'boost' : 'sprint']); u.uAlone.value = calm.matches ? 0 : max(0, 1 - crowd) } else {
            u.uColor.value.copy(tones.magnet)
            const c = spots.chest
            u.uSign.value.set(c.x + 0.4 * scale, c.y + 0.27 * scale + 0.025 * sin(time * 2.6), c.z - 0.02)
            u.uSize.value = 0.085 * scale
          }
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
