// What lies around and below the three floors: a harbour in the evening, a pond in an
// orchard, the inside of a tower clock.
//
//   const world = makeWorld(name, floor)
//   world.group, world.sky { colours and the sun, see scene.js }, world.update(time, dt), world.deep
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group,
  IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Points, Quaternion, RingGeometry, Shape,
  ShaderMaterial, SphereGeometry, TorusGeometry, Vector3,
} from 'three'

const TAU = Math.PI * 2, UP = new Vector3(0, 1, 0)
const hash = (n) => { const s = Math.sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s) }
const matt = (color, more) => new MeshStandardMaterial({ color, roughness: 0.85, ...more })
const place = (mesh, x, y, z, turn = 0) => { mesh.position.set(x, y, z); mesh.rotation.y = turn; return mesh }

/** Many of one thing: list of [x, y, z, size or [sx, sy, sz], turn, tilt]. */
function many(geometry, material, list, { shadow = true, tint } = {}) {
  const mesh = new InstancedMesh(geometry, material, list.length), m = new Matrix4(), q = new Quaternion(), r = new Quaternion(), p = new Vector3(), s = new Vector3(), side = new Vector3(1, 0, 0)
  list.forEach(([x, y, z, size = 1, turn = 0, tilt = 0], i) => {
    q.setFromAxisAngle(UP, turn).multiply(r.setFromAxisAngle(side, tilt))
    if (Array.isArray(size)) s.set(...size); else s.setScalar(size)
    mesh.setMatrixAt(i, m.compose(p.set(x, y, z), q, s))
    if (tint) mesh.setColorAt(i, tint(i))
  })
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  return mesh
}

// Water: the colour of the depth, the sky in it, and small waves that carry the sun.
function water({ y, deep, shallow, sky, sun, waves = 1, size = 160, glitter = 1 }) {
  const uniforms = { uTime: { value: 0 }, uDeep: { value: new Color(deep) }, uShallow: { value: new Color(shallow) }, uSky: { value: new Color(sky) }, uSun: { value: new Color(sun) }, uFrom: { value: new Vector3(-0.55, 0.62, -0.56).normalize() }, uWaves: { value: waves }, uGlitter: { value: glitter }, uDrop: { value: Array.from({ length: 6 }, () => new Vector3(0, 0, 99)) } }
  const mesh = new Mesh(new PlaneGeometry(size, size).rotateX(-Math.PI / 2), new ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec3 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      varying vec3 vWorld; uniform float uTime, uWaves, uGlitter; uniform vec3 uDeep, uShallow, uSky, uSun, uFrom, uDrop[6];
      vec2 slope(vec2 p) {
        vec2 g = vec2(0.0); float a = 0.075; vec2 d = vec2(0.8, 0.6); float f = 0.55;
        for (int i = 0; i < 6; i++) { float w = dot(p, d) * f + uTime * (0.7 + 0.22 * float(i)); g += d * cos(w + 0.6 * sin(w * 0.5)) * a; d = vec2(d.x * 0.36 - d.y * 0.93, d.x * 0.93 + d.y * 0.36); f *= 1.62; a *= 0.86; }
        return g * uWaves;
      }
      vec2 dice(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      // The net of light on moving water: bright where a cell is far from its middle.
      float net(vec2 p) {
        vec2 c = floor(p), f = p - c; float d = 2.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), r = g + 0.5 + 0.38 * sin(uTime * 0.8 + 6.28318 * dice(c + g)) - f; d = min(d, dot(r, r)); }
        return d;
      }
      float lines(vec2 p) { return smoothstep(0.30, 0.95, net(p)); }
      // A thin glint in every cell, each lit for a short moment of its own.
      float glint(vec2 p) {
        vec2 c = floor(p), h = dice(c), f = p - c - 0.5 - (h - 0.5) * vec2(0.4, 0.5);
        return pow(0.5 + 0.5 * sin(uTime * (1.1 + 1.7 * h.y) + 6.28318 * h.x), 12.0) * exp(-dot(f * f, vec2(18.0, 90.0)));
      }
      void main() {
        vec2 g = slope(vWorld.xz); float ring = 0.0;
        for (int i = 0; i < 6; i++) { vec2 d = vWorld.xz - uDrop[i].xy; float r = length(d), t = uDrop[i].z, w = exp(-pow((r - 0.4 - t * 2.4) / (0.18 + t * 0.2), 2.0)) * exp(-t * 1.5); g += normalize(d + 1e-4) * w * 0.7; ring += w + 0.8 * exp(-r * r * 3.0) * exp(-t * 3.5); }
        vec3 N = normalize(vec3(-g.x, 1.0, -g.y)), V = normalize(cameraPosition - vWorld);
        float f = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0), far = smoothstep(24.0, 70.0, length(vWorld.xz));
        float hill = 0.5 + 0.5 * sin(g.x * 9.0 + g.y * 7.0);
        vec3 col = mix(uDeep, uShallow, 0.22 + 0.34 * hill * hill);
        col += uShallow * (0.75 * lines(vWorld.xz * 0.36 + g * 1.4) + 0.22 * lines(vWorld.xz * 0.85 - g)) * (1.0 - far);
        col = mix(col, uSky, clamp(f * 1.6 + far * 0.55, 0.0, 1.0));
        // The sun: glints that come and go on the waves, not a sheet of white.
        float toSun = max(dot(reflect(-V, N), uFrom), 0.0), spark = toSun < 0.8 ? 0.0 : glint(vWorld.xz * vec2(1.2, 2.3) + g * 2.0) + 0.6 * glint(vWorld.xz * vec2(2.1, 3.7) - g * 2.0 + 31.0);
        col += uSun * uGlitter * (1.6 * spark * pow(toSun, 14.0) + 0.10 * pow(toSun, 5.0));
        col = mix(col, vec3(0.92, 0.97, 0.95), clamp(ring, 0.0, 0.85) * 0.75);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  mesh.position.y = y
  let next = 0
  return {
    mesh,
    update(time, dt) { uniforms.uTime.value = time; uniforms.uDrop.value.forEach((d) => { d.z += dt }) },
    splash(x, z) { uniforms.uDrop.value[next++ % 6].set(x, z, 0) },
  }
}

// Something small in the air: petals or dust.
function drift(count, { color, size, wide, high, fall, sway, glow }) {
  const at = new Float32Array(count * 3), seed = new Float32Array(count)
  for (let i = 0; i < count; i++) { at.set([(hash(i) - 0.5) * wide, hash(i + 300) * high, (hash(i + 600) - 0.5) * wide], i * 3); seed[i] = hash(i + 900) }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(at, 3))
  g.setAttribute('aSeed', new BufferAttribute(seed, 1))
  const uniforms = { uTime: { value: 0 }, uColor: { value: new Color(color) }, uSize: { value: size } }
  const mesh = new Points(g, new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, ...(glow && { blending: AdditiveBlending }),
    vertexShader: `attribute float aSeed; uniform float uTime, uSize; varying float vSeed; varying float vTurn; varying float vClear;
      void main() { vSeed = aSeed; vec3 p = position; float t = uTime * (0.6 + 0.8 * aSeed);
        p.y = mod(p.y - t * ${fall.toFixed(2)}, ${high.toFixed(1)}) - 5.0; p.x += sin(t * 0.9 + aSeed * 40.0) * ${sway.toFixed(2)}; p.z += cos(t * 0.7 + aSeed * 70.0) * ${sway.toFixed(2)};
        vTurn = t * 2.2 + aSeed * 60.0; vClear = smoothstep(-5.0, -3.5, p.y) * smoothstep(${(high - 5).toFixed(1)}, ${(high - 7).toFixed(1)}, p.y);
        vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = uSize * (0.6 + 0.8 * aSeed) * 900.0 / -m.z; }`,
    fragmentShader: `uniform vec3 uColor; varying float vSeed, vTurn, vClear;
      void main() { vec2 p = gl_PointCoord - 0.5; float c = cos(vTurn), s = sin(vTurn); p = mat2(c, -s, s, c) * p; p.y *= ${glow ? '1.0' : '1.0 + 1.4 * abs(sin(vTurn * 0.7))'}; float r = length(p) * 2.0;
        ${glow ? 'float a = exp(-r * r * 6.0);' : 'float a = smoothstep(1.0, 0.8, r);'} gl_FragColor = vec4(uColor * (0.85 + 0.3 * vSeed), a * vClear${glow ? ' * (0.4 + 0.6 * sin(vTurn))' : ''});
        #include <colorspace_fragment>
      }`,
  }))
  mesh.frustumCulled = false
  return { mesh, update(time) { uniforms.uTime.value = time } }
}

// ── Harbour ──────────────────────────────────────────────────────────
function harbour(floor) {
  const group = new Group(), sea = water({ y: -8.6, deep: '#0d4a57', shallow: '#2f8d8b', sky: '#f6c9a0', sun: '#ffd9a0' })
  group.add(sea.mesh)
  // Two floors on posts: a post at every corner of every raft.
  const corners = new Map(), beams = []
  const rafts = {}
  floor.tiles.forEach((t) => { if (!t.level) (rafts[t.raft] ??= []).push(t) })
  Object.values(rafts).forEach((list) => {
    const x = list.reduce((a, t) => a + t.x, 0) / list.length, z = list.reduce((a, t) => a + t.z, 0) / list.length
    for (const i of [-1, 1]) for (const k of [-1, 1]) corners.set(`${(x + i * 2.32).toFixed(1)},${(z + k * 2.32).toFixed(1)}`, [x + i * 2.32, z + k * 2.32])
    for (const y of [-0.42, -5.02]) for (const i of [-1, 1]) { beams.push([x, y, z + i * 2.0, [4.6, 0.16, 0.14]]); beams.push([x + i * 2.0, y - 0.12, z, [0.14, 0.16, 4.6]]) }
  })
  const posts = [...corners.values()]
  const wood = matt('#6d4a2f'), light = matt('#8a6240')
  group.add(many(new CylinderGeometry(0.13, 0.16, 9.2, 9), wood, posts.map(([x, z], i) => [x, -4.62, z, 1, hash(i) * TAU])))
  group.add(many(new CylinderGeometry(0.17, 0.17, 0.09, 12), matt('#e9e2d2'), posts.map(([x, z]) => [x, 0.0, z])))
  group.add(many(new BoxGeometry(1, 1, 1), light, beams))
  // foam where the posts stand in the water
  group.add(many(new RingGeometry(0.17, 0.32, 18).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#d9f1ea', transparent: true, opacity: 0.3, depthWrite: false }), posts.map(([x, z], i) => [x, -8.57, z, 0.8 + 0.5 * hash(i)]), { shadow: false }))

  const far = floor.radius
  const boat = (hull, sail, x, z, turn, size) => {
    const b = new Group(), shape = new Shape()
    shape.moveTo(-1.7, -0.55); shape.quadraticCurveTo(0.4, -1.0, 2.1, 0); shape.quadraticCurveTo(0.4, 1.0, -1.7, 0.55); shape.closePath()
    const body = new Mesh(new ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3 }).rotateX(-Math.PI / 2), matt(hull))
    const inner = new Mesh(new ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(0.9, 1, 0.8), matt('#c99b66')); inner.position.y = 0.63
    const stripe = new Mesh(new ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.01, bevelSegments: 1 }).rotateX(-Math.PI / 2), matt('#f6efe0')); stripe.position.y = 0.5
    b.add(body, stripe, inner)
    for (const p of [-0.8, 0.3]) { const seat = new Mesh(new BoxGeometry(0.28, 0.06, 1.2), matt('#a97845')); seat.position.set(p, 0.72, 0); b.add(seat) }
    if (sail) {
      const mast = new Mesh(new CylinderGeometry(0.05, 0.06, 4, 8), matt('#7a5232')); mast.position.set(0.4, 2.5, 0)
      const cloth = new Shape(); cloth.moveTo(0, 0); cloth.quadraticCurveTo(-1.5, 0.3, -2.1, 0.15); cloth.quadraticCurveTo(-0.9, 1.9, 0, 3.3); cloth.closePath()
      const s = new Mesh(new ExtrudeGeometry(cloth, { depth: 0.03, bevelEnabled: false }), matt(sail, { side: 2 })); s.position.set(0.36, 1.1, 0); s.rotation.y = 0.35
      b.add(mast, s)
    }
    b.traverse((o) => { o.castShadow = o.receiveShadow = true })
    b.scale.setScalar(size)
    place(b, x, -8.9, z, turn)
    group.add(b)
    return b
  }
  const boats = [boat('#c8443a', '#fbf0dc', -far - 3.6, -far * 0.55, 0.5, 1.5), boat('#2f6f9f', '', far + 3.4, far * 0.15, 2.2, 1.35), boat('#e8a53a', '#f7ded0', far * 0.35, -far - 5.5, -0.3, 1.6), boat('#3f8f6f', '', -far * 0.4, far + 4.2, 0.2, 1.3)]
  const buoys = [[-far - 2, far * 0.7], [far + 4.5, -far * 0.75], [far * 0.8, far + 4.6]].map(([x, z], i) => {
    const b = new Group(), ball = new Mesh(new SphereGeometry(0.55, 20, 14), matt(i % 2 ? '#f4f0e6' : '#e2492f', { roughness: 0.5 })), band = new Mesh(new TorusGeometry(0.5, 0.09, 8, 24).rotateX(Math.PI / 2), matt('#f4f0e6')), top = new Mesh(new CylinderGeometry(0.05, 0.05, 0.8, 6), wood)
    top.position.y = 0.75
    b.add(ball, band, top)
    b.traverse((o) => { o.castShadow = true })
    group.add(place(b, x, -8.5, z))
    return b
  })
  return {
    group, deep: -8.6,
    sky: { back: '#f0bf9a', sun: '#ffd3a0', power: 3.1, from: [-7, 10, 5.5], above: '#ffe6cf', below: '#2d6d74', fill: 1.35, fog: [34, 95] },
    splash: sea.splash,
    update(time, dt) {
      sea.update(time, dt)
      boats.forEach((b, i) => { b.position.y = -8.9 + 0.1 * Math.sin(time * 0.9 + i * 2); b.rotation.x = 0.05 * Math.sin(time * 0.8 + i); b.rotation.z = 0.035 * Math.sin(time * 1.1 + i * 3) })
      buoys.forEach((b, i) => { b.position.y = -8.55 + 0.14 * Math.sin(time * 1.2 + i * 1.7); b.rotation.z = 0.16 * Math.sin(time + i) })
    },
  }
}

// ── Orchard ──────────────────────────────────────────────────────────
function orchard(floor) {
  const group = new Group(), far = floor.radius, pond = water({ y: -4.2, deep: '#1d4f4a', shallow: '#4f9a86', sky: '#d9ecd8', sun: '#fff3cf', waves: 0.45, glitter: 0.7 })
  group.add(pond.mesh)
  // The bank: a wide ring of grass that rises away from the water.
  const bank = new RingGeometry(far + 4.2, far + 46, 180, 10).rotateX(-Math.PI / 2), p = bank.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), wave = 1 + 0.06 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 9) + 0.012 * Math.sin(a * 23 + 2), k = (r - far - 4.2) / 10
    p.setXYZ(i, x * wave, -4.45 + 3.4 * (1 - Math.exp(-k * 1.5)) + 0.35 * Math.sin(x * 0.4) * Math.sin(z * 0.37) * Math.min(1, k * 2), z * wave)
  }
  bank.computeVertexNormals()
  // Sand at the water, then grass in tufts: drawn per point, the net of the bank is too wide for it.
  const grass = matt('#ffffff')
  grass.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSpot;
      float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float soft(vec2 p) { vec2 c = floor(p), f = p - c; f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(c), dice(c + vec2(1.0, 0.0)), f.x), mix(dice(c + vec2(0.0, 1.0)), dice(c + 1.0), f.x), f.y); }`)
      .replace('#include <color_fragment>', `
        float n = 0.5 * soft(vSpot.xz * 0.7) + 0.3 * soft(vSpot.xz * 2.6) + 0.2 * soft(vSpot.xz * 8.0);
        vec3 green = mix(vec3(0.16, 0.36, 0.07), vec3(0.42, 0.62, 0.16), smoothstep(0.25, 0.75, n)), sand = vec3(0.56, 0.42, 0.22) * (0.8 + 0.4 * soft(vSpot.xz * 5.0));
        diffuseColor.rgb = mix(sand, green, smoothstep(-4.15, -3.95, vSpot.y + 0.5 * (n - 0.5)));`)
  }
  grass.customProgramCacheKey = () => 'orchard bank'
  const lawn = new Mesh(bank, grass)
  lawn.receiveShadow = true
  group.add(lawn)
  const trunks = [], crowns = [], tints = []
  const colors = ['#ffc6d9', '#ffdbe6', '#fff1f3', '#f7a9c4'].map((v) => new Color(v))
  const n = 26
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (hash(i) - 0.5) * 0.16, r = far + 8 + hash(i + 20) * 9 + (i % 2) * 5, x = Math.cos(a) * r, z = Math.sin(a) * r, y = -4.45 + 3.4 * (1 - Math.exp(-((r - far - 4.2) / 10) * 1.5)), s = 0.95 + hash(i + 40) * 0.6
    trunks.push([x, y + 1.05 * s, z, [s, s, s], hash(i) * TAU, 0.07])
    for (let k = 0; k < 7; k++) { const b = (k / 6) * TAU, o = k === 6 ? 0 : 1.0; crowns.push([x + Math.cos(b) * o * s, y + (k === 6 ? 3.5 : 2.55 + 0.35 * hash(i * 9 + k)) * s, z + Math.sin(b) * o * s, s * (0.95 + 0.35 * hash(i * 7 + k)), hash(k + i) * TAU]); tints.push(colors[Math.floor(hash(i * 3 + k) * 4)]) }
  }
  group.add(many(new CylinderGeometry(0.13, 0.24, 2.4, 8), matt('#6b4b3a'), trunks))
  const puff = new IcosahedronGeometry(1, 3), q = puff.attributes.position
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 1 + 0.09 * Math.sin(x * 9 + y * 5) * Math.sin(z * 8 + y * 7); q.setXYZ(i, x * k, y * k * 0.82, z * k) }
  puff.computeVertexNormals()
  group.add(many(puff, matt('#ffffff', { roughness: 1 }), crowns, { tint: (i) => tints[i] }))
  // lily pads and their flowers
  const pads = [], flowers = []
  for (let i = 0; i < 46; i++) { const a = hash(i + 70) * TAU, r = Math.sqrt(hash(i + 140)) * (far + 3.4), x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.35 + 0.5 * hash(i + 200); pads.push([x, -4.17, z, s, hash(i) * TAU]); if (i % 4 === 0) flowers.push([x, -4.05, z, s * 0.5, hash(i) * TAU]) }
  group.add(many(new CircleGeometry(1, 22, 0.25, TAU - 0.5).rotateX(-Math.PI / 2), matt('#5f9f55'), pads, { shadow: false }))
  group.add(many(new ConeGeometry(0.6, 0.55, 7, 1, true).rotateX(Math.PI), matt('#fff0f6', { side: 2, emissive: '#5a2f42', emissiveIntensity: 0.25 }), flowers, { shadow: false }))
  const petals = drift(170, { color: '#ffd3e2', size: 0.13, wide: (far + 12) * 2, high: 17, fall: 0.75, sway: 0.8 })
  group.add(petals.mesh)
  return {
    group, deep: -4.2,
    sky: { back: '#cfe6dc', sun: '#fff0cc', power: 3.0, from: [-6.5, 11, 4.5], above: '#e9f6ff', below: '#5f8a56', fill: 1.4, fog: [36, 90] },
    splash: pond.splash,
    update(time, dt) { pond.update(time, dt); petals.update(time) },
  }
}

// ── Clockwork ────────────────────────────────────────────────────────
function gear(radius, teeth, thick, spokes) {
  const shape = new Shape(), deep = radius * 0.11, n = teeth * 4
  for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, r = i % 4 < 2 ? radius : radius - deep, b = a + (i % 4 === 1 ? -0.12 / teeth : i % 4 === 0 ? 0.12 / teeth : 0) * TAU * 0.4; const x = Math.cos(b) * r, y = Math.sin(b) * r; if (i) shape.lineTo(x, y); else shape.moveTo(x, y) }
  for (let k = 0; k < spokes; k++) {
    const hole = new Shape(), a0 = (k / spokes) * TAU + 0.16, a1 = ((k + 1) / spokes) * TAU - 0.16, r0 = radius * 0.28, r1 = radius * 0.74
    hole.absarc(0, 0, r1, a0, a1, false)
    hole.absarc(0, 0, r0, a1 - 0.1, a0 + 0.1, true)
    hole.closePath()
    shape.holes.push(hole)
  }
  return new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 20 }).rotateX(-Math.PI / 2)
}
function clockwork(floor) {
  const group = new Group(), far = floor.radius
  // The face of the clock shines from below.
  const face = new Mesh(new CircleGeometry(far + 9, 72).rotateX(-Math.PI / 2), new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uFar: { value: far + 9 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uTime, uFar;
      float hand(vec2 p, float a, float l, float w) { vec2 d = vec2(sin(a), -cos(a)); float along = dot(p, d), side = abs(p.x * d.y - p.y * d.x); return smoothstep(w, w * 0.6, side * (1.0 + 0.6 * along / l)) * step(-l * 0.12, along) * step(along, l); }
      void main() {
        float r = length(vP) / uFar, a = atan(vP.x, -vP.y), n = a / 6.28318 * 60.0, w = fwidth(n);
        float minute = smoothstep(0.10 + w, 0.10, abs(fract(n + 0.5) - 0.5)) * step(0.86, r) * step(r, 0.90);
        float five = abs(fract(n / 5.0 + 0.5) - 0.5) * 5.0, hour = smoothstep(0.30 + w, 0.30, five) * step(0.70, r) * step(r, 0.84);
        float rings = smoothstep(0.008, 0.004, abs(r - 0.92)) + smoothstep(0.006, 0.003, abs(r - 0.67));
        float ink = max(max(minute, hour), max(rings, max(hand(vP, uTime * 0.05, uFar * 0.80, 0.24), hand(vP, uTime * 0.0042 + 2.0, uFar * 0.55, 0.38))));
        vec3 col = mix(vec3(1.0, 0.62, 0.24) * 0.62, vec3(0.5, 0.20, 0.05) * 0.35, smoothstep(0.0, 1.0, r)) * (0.94 + 0.06 * sin(uTime * 1.3));
        col = mix(col, vec3(0.05, 0.025, 0.02), ink * 0.92) * smoothstep(1.0, 0.96, r);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  face.position.y = -7.2
  group.add(face)
  const brass = matt('#a8742f', { metalness: 0.75, roughness: 0.42 }), steel = matt('#4b5163', { metalness: 0.7, roughness: 0.5 }), dark = matt('#6b3f1d', { metalness: 0.7, roughness: 0.5 })
  const gears = [
    [gear(5.2, 28, 0.35, 6), brass, -far * 0.62, -4.4, -far * 0.5, 0.16], [gear(3.3, 18, 0.35, 5), steel, -far * 0.62 + 7.9, -4.4, -far * 0.5 - 1.6, -0.25], [gear(4.1, 22, 0.35, 5), dark, far * 0.7, -5.1, far * 0.45, -0.2],
    [gear(6.5, 34, 0.5, 7), steel, far + 4.5, -3.4, -far * 0.65, 0.11], [gear(5.4, 28, 0.5, 6), brass, -far - 5, -2.8, far * 0.35, -0.13], [gear(3.6, 20, 0.4, 5), dark, -far * 0.1, -5.2, far + 3.0, 0.22],
  ].map(([g, m, x, y, z, speed]) => { const mesh = new Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; group.add(place(mesh, x, y, z)); return { mesh, speed } })
  // The axle that carries the hub, and pillars around the hall.
  const axle = new Mesh(new CylinderGeometry(0.75, 1.05, 7, 24), brass)
  group.add(place(axle, 0, -3.72, 0))
  group.add(many(new TorusGeometry(1.02, 0.13, 10, 32).rotateX(Math.PI / 2), brass, [[0, -0.7, 0], [0, -2.4, 0, 1.05], [0, -4.6, 0, 1.1]]))
  const pillars = Array.from({ length: 12 }, (_, i) => { const a = ((i + 0.5) / 12) * TAU, r = far + 8.4; return [Math.cos(a) * r, -1, Math.sin(a) * r, 1, -a] })
  group.add(many(new CylinderGeometry(0.55, 0.65, 16, 14), matt('#3a2a33'), pillars))
  group.add(many(new CylinderGeometry(0.85, 0.85, 0.5, 14), brass, pillars.flatMap(([x, , z]) => [[x, -4, z], [x, 1.2, z]])))
  const lamps = pillars.filter((_, i) => i % 2).map(([x, , z]) => [x * 0.955, 2.1, z * 0.955, 0.3])
  group.add(many(new SphereGeometry(1, 16, 12), new MeshBasicMaterial({ color: '#ffd08a' }), lamps, { shadow: false }))
  // The light around them, always facing the eye.
  const halo = new BufferGeometry()
  halo.setAttribute('position', new BufferAttribute(new Float32Array(lamps.flatMap(([x, y, z]) => [x, y, z])), 3))
  const glow = new Points(halo, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = 2.6 * projectionMatrix[1][1] * 450.0 / -m.z; }',
    fragmentShader: 'void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.62, 0.26) * 0.7 * exp(-r * r * 5.0) * (1.0 - r * r), 1.0); }',
  }))
  glow.frustumCulled = false
  group.add(glow)
  const dust = drift(130, { color: '#ffcf8a', size: 0.075, wide: far * 2.6, high: 14, fall: -0.16, sway: 0.9, glow: true })
  group.add(dust.mesh)
  return {
    group, deep: -7.2,
    sky: { back: '#120d18', sun: '#ffdca6', power: 3.2, from: [-5, 12, 5], above: '#8ea0d8', below: '#c56a24', fill: 1.05, fog: [26, 62] },
    update(time) { face.material.uniforms.uTime.value = time; gears.forEach(({ mesh, speed }) => { mesh.rotation.y = time * speed }); dust.update(time) },
  }
}

export default (name, floor) => ({ harbour, orchard, clockwork })[name](floor)
