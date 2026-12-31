// The place: a round stage of polished wood under a dark hall, a brass rail with
// bulbs around it, and the lights everybody is after.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, DynamicDrawUsage, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Points, RingGeometry, ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry,
} from 'three'
import floorPicture from './floor'

const TAU = Math.PI * 2
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

// The dark hall: the stage spills a little warm light over the first rows.
function hallPicture(near) {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = c.height = 512
  const glow = g.createRadialGradient(256, 256, 256 * near, 256, 256, 256)
  for (const [at, color] of [[0, '#3a1d24'], [0.16, '#28141d'], [0.45, '#150c18'], [1, '#0b0710']]) glow.addColorStop(at, color)
  g.fillStyle = glow; g.fillRect(0, 0, 512, 512)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

const LIGHTS_VERTEX = `
  attribute vec3 what; attribute vec3 tint; uniform float uTime, uPixels; varying vec3 vTint; varying float vBig;
  void main() {
    vec3 p = position; float t = uTime * 1.7 + what.y;
    p.y += sin(t) * 0.12;
    vec4 at = modelViewMatrix * vec4(p, 1.0);
    vBig = what.z; vTint = tint;
    gl_PointSize = what.x * uPixels / -at.z * (0.94 + 0.06 * sin(uTime * 5.0 + what.y * 3.0));
    gl_Position = projectionMatrix * at;
  }`
const LIGHTS_FRAGMENT = `
  uniform float uTime, uCore; varying vec3 vTint; varying float vBig;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0; float d = length(q);
    if (d > 1.0) discard;
    float core = smoothstep(0.24, 0.12, d), halo = pow(max(0.0, 1.0 - d), 2.6);
    float a = atan(q.y, q.x), rays = vBig * pow(max(0.0, 1.0 - d), 1.6) * (0.5 + 0.5 * cos(a * 8.0 + uTime * 1.5));
    gl_FragColor = vec4(vTint * (halo * 0.9 + rays * 0.7) + vec3(1.0, 0.96, 0.88) * core * uCore, 1.0);
    #include <colorspace_fragment>
  }`

/** Points of light in one draw call. set(i, x, y, z, size, color, big) with size 0 for none. `core`: how white they are in the middle. */
export function makeLights(many, core = 1) {
  const geometry = new BufferGeometry(), position = new Float32Array(many * 3), what = new Float32Array(many * 3), tint = new Float32Array(many * 3)
  for (const [name, a] of [['position', position], ['what', what], ['tint', tint]]) geometry.setAttribute(name, new BufferAttribute(a, 3).setUsage(DynamicDrawUsage))
  const uniforms = { uTime: { value: 0 }, uCore: { value: core }, uPixels: { value: 600 } }
  const points = new Points(geometry, new ShaderMaterial({ uniforms, vertexShader: LIGHTS_VERTEX, fragmentShader: LIGHTS_FRAGMENT, transparent: true, depthWrite: false, blending: AdditiveBlending }))
  points.frustumCulled = false
  for (let i = 0; i < many; i++) what[i * 3 + 1] = (i * 2.399) % TAU
  return {
    points, uniforms,
    set(i, x, y, z, size, color, big = 0) {
      const k = i * 3
      position[k] = x; position[k + 1] = y; position[k + 2] = z
      what[k] = size; what[k + 2] = big
      tint[k] = color.r; tint[k + 1] = color.g; tint[k + 2] = color.b
    },
    done() { for (const name of ['position', 'what', 'tint']) geometry.attributes[name].needsUpdate = true },
  }
}

export default function buildStage(stage, radius) {
  const { scene } = stage
  stage.air('#0b0710', radius * 2.4, radius * 5.5)
  const lamps = stage.light({ from: [radius * 0.5, radius * 1.5, radius * 0.35], sun: '#ffe9cf', power: 2.7, sky: '#b9a8ff', ground: '#3a2030', fill: 0.95, reach: radius * 0.8 })
  // The runner's sun looks a few metres ahead; this one follows whom the camera follows.
  Object.assign(lamps.sun.shadow.camera, { far: radius * 5 })
  lamps.sun.shadow.camera.updateProjectionMatrix()

  const floor = new Mesh(new CircleGeometry(radius, 96), new MeshStandardMaterial({ map: floorPicture(stage.quality > 1 ? 2048 : 1024), roughness: 0.42, metalness: 0.05, depthWrite: false }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  const step = new Mesh(new RingGeometry(radius, radius * 1.12, 96), new MeshStandardMaterial({ color: '#1c1018', roughness: 0.8, depthWrite: false }))
  step.rotation.x = -Math.PI / 2
  step.position.y = -0.5
  const hall = new Mesh(new CircleGeometry(radius * 5, 48), new MeshBasicMaterial({ map: hallPicture(0.2), depthWrite: false }))
  hall.rotation.x = -Math.PI / 2
  hall.position.y = -1.2
  // Everything else lies on top of these three. They don't count for the depth, or they would cut the lamps and lights in half.
  hall.renderOrder = -3
  step.renderOrder = -2
  floor.renderOrder = -1
  const rail = new Mesh(new TorusGeometry(radius + 0.25, 0.3, 14, 160), new MeshStandardMaterial({ color: '#d7a24e', roughness: 0.26, metalness: 0.85, emissive: '#5a3510', emissiveIntensity: 0.6 }))
  rail.rotation.x = Math.PI / 2
  rail.position.y = 0.12
  rail.castShadow = true
  scene.add(hall, step, floor, rail)

  // A shaded lamp on every table around the stage, in rows that rise towards the back. Wide and
  // dim, without the white core of the lights on the stage: nobody shall want to eat them.
  const roll = dice(97), rows = [1.24, 1.42, 1.63, 1.88, 2.18, 2.55], tables = rows.map((r) => Math.round(r * radius * 0.95))
  const lamplight = makeLights(tables.reduce((a, b) => a + b, 0), 0), shine = new Color()
  let next = 0
  rows.forEach((r, row) => {
    for (let k = 0; k < tables[row]; k++) {
      const a = ((k + roll() * 0.55 + (row % 2) * 0.5) / tables[row]) * TAU, far = radius * (r + (roll() - 0.5) * 0.07)
      shine.set(roll() < 0.72 ? '#c9803a' : '#b4553f').multiplyScalar((0.3 - row * 0.032) * (0.5 + roll() * 0.5))
      lamplight.set(next++, Math.cos(a) * far, -0.7 + row * 0.35, Math.sin(a) * far, 3 + roll() * 1.6, shine)
    }
  })
  lamplight.done()
  scene.add(lamplight.points)

  const many = Math.round(radius * 2.6)
  const bulbs = new InstancedMesh(new SphereGeometry(0.17, 12, 8), new MeshBasicMaterial({ color: '#ffffff' }), many)
  const m = new Matrix4(), warm = new Color('#ffcf8a'), dim = new Color('#6b4a2c'), c = new Color(), lit = new Color()
  for (let i = 0; i < many; i++) { const a = (i / many) * TAU; bulbs.setMatrixAt(i, m.makeTranslation(Math.cos(a) * (radius + 0.25), 0.48, Math.sin(a) * (radius + 0.25))); bulbs.setColorAt(i, warm) }
  bulbs.frustumCulled = false
  scene.add(bulbs)
  let party = 0
  const partyColor = new Color('#ffcf8a')

  return {
    sun: lamps.sun,
    /** The bulbs run around once in this colour. */
    cheer(color) { party = 1; partyColor.copy(color) },
    update(dt, now, x, z, pixels) {
      lamplight.uniforms.uTime.value = now * 0.4
      lamplight.uniforms.uPixels.value = pixels
      lamps.sun.position.set(x + radius * 0.5, radius * 1.5, z + radius * 0.35)
      lamps.sun.target.position.set(x, 0, z)
      party = Math.max(0, party - dt * 0.55)
      for (let i = 0; i < many; i++) {
        const k = i / many, run = party ? Math.max(0, 1 - Math.abs((((k * 2 - now * 1.4) % 1) + 1) % 1 - 0.5) * 4) : 0
        lit.copy(partyColor).multiplyScalar(1.6)
        bulbs.setColorAt(i, c.copy(dim).lerp(warm, 0.62 + 0.3 * Math.sin(now * 2 + i * 1.7)).lerp(lit, run * Math.min(1, party * 2)))
      }
      bulbs.instanceColor.needsUpdate = true
    },
  }
}
