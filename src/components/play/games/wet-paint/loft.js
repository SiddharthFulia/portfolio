// The painter's loft around the cloth: a concrete floor with the stains of years, rolls
// of linen, tins, a ladder, and the windows that the wet paint mirrors.
import {
  BoxGeometry, BufferAttribute, CanvasTexture, Color, CylinderGeometry, EquirectangularReflectionMapping, Group, Mesh, MeshStandardMaterial,
  PlaneGeometry, RepeatWrapping, SRGBColorSpace,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
const dice = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647

/** What shines: roof windows with bars between the panes, straight ahead and high, and a dim room. */
export function windows() {
  const [c, g] = canvas(1024, 512), sky = g.createLinearGradient(0, 0, 0, 512)
  sky.addColorStop(0, '#8d8496'); sky.addColorStop(0.45, '#75697a'); sky.addColorStop(0.55, '#5a4d57'); sky.addColorStop(1, '#4a3f45')
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 512)
  g.filter = 'blur(1.5px)'
  // Ahead is a quarter of the way round. Six panes across, three up.
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const x = 256 - 171 + i * 57, y = 34 + j * 45
    g.fillStyle = ['#ffffff', '#f3f8ff', '#fff6e4'][j]
    g.fillRect(x + 5, y + 4, 47, 37)
  }
  g.filter = 'blur(10px)'
  g.fillStyle = '#ffd9a6'; g.fillRect(700, 120, 150, 70) // a warm lamp behind
  const t = new CanvasTexture(c)
  t.mapping = EquirectangularReflectionMapping
  t.colorSpace = SRGBColorSpace
  return t
}

function concrete(inks) {
  const [c, g] = canvas(1024, 1024), r = dice(977)
  g.fillStyle = '#8f8a92'; g.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 900; i++) { const v = 118 + r() * 44, s = 14 + r() * 90; g.fillStyle = `rgba(${v},${v - 4},${v + 4},.10)`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, s, s * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill() }
  g.strokeStyle = 'rgba(60,54,64,.32)'; g.lineWidth = 3
  for (const at of [0, 512]) { g.beginPath(); g.moveTo(at, 0); g.lineTo(at, 1024); g.moveTo(0, at); g.lineTo(1024, at); g.stroke() }
  // Old paint: rings of tins, drops, a dragged brush.
  const old = [...inks, '#e9e3d8', '#d7a23a', '#3c8f7c']
  for (let i = 0; i < 26; i++) {
    const x = r() * 1024, y = r() * 1024, s = 12 + r() * 16
    g.globalAlpha = 0.28 + r() * 0.3; g.strokeStyle = g.fillStyle = old[Math.floor(r() * old.length)]
    if (i % 3) for (let k = 0; k < 12; k++) { const a = r() * 7, d = r() ** 2 * 60; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + r() * 5, 0, 7); g.fill() } else { g.lineWidth = 3; g.beginPath(); g.arc(x, y, s, r() * 6, r() * 6 + 4); g.stroke() }
  }
  g.globalAlpha = 1
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

const painted = (geometry, color) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, n = g.attributes.position.count, c = new Color(color), out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) out.set([c.r, c.g, c.b], i * 3)
  g.deleteAttribute('uv')
  g.setAttribute('color', new BufferAttribute(out, 3))
  return g
}

export default function makeLoft({ W, H, inks, env }) {
  const group = new Group(), map = concrete(inks)
  map.repeat.set(28, 28)
  const ground = new Mesh(new PlaneGeometry(224, 224).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map, roughness: 0.82, envMap: env, envMapIntensity: 0.55 }))
  ground.receiveShadow = true
  ground.position.y = -0.012
  group.add(ground)

  const parts = [], r = dice(4711), add = (g, color) => parts.push(painted(g, color))
  const edgeX = W / 2 + 1.15, edgeZ = H / 2 + 1.15
  // A tin: the body, paint in it, a drip over the rim.
  const tin = (x, z, size, ink, lies = 0) => {
    const make = (g) => { if (lies) g.rotateZ(Math.PI / 2).rotateY(lies).translate(x, 0.3 * size, z); else g.translate(x, 0, z); return g }
    add(make(new CylinderGeometry(0.3 * size, 0.29 * size, 0.62 * size, 20).translate(0, lies ? 0 : 0.31 * size, 0)), '#b9bcc4')
    if (lies) return
    add(make(new CylinderGeometry(0.265 * size, 0.265 * size, 0.02, 20).translate(0, 0.625 * size, 0)), ink)
    add(make(new CylinderGeometry(0.305 * size, 0.300 * size, 0.24 * size, 20).translate(0, 0.33 * size, 0)), '#f1ebdf')
    add(make(new BoxGeometry(0.09 * size, 0.42 * size, 0.02).translate(0, 0.42 * size, 0.305 * size)), ink)
  }
  // Both ends belong to a team: its tins stand there.
  for (const side of [-1, 1]) {
    const ink = inks[side < 0 ? 0 : 1]
    for (let i = 0; i < 9; i++) tin(side * (edgeX + 0.55 + r() * 1.3), (i - 4) * (H / 9) + (r() - 0.5) * 0.9, 0.85 + r() * 0.5, ink, i === 6 ? 0.6 + r() : 0)
  }
  // Rolls of linen and a ladder at the far side, boards leaning over each other.
  for (let i = 0; i < 5; i++) {
    const long = 3.2 + r() * 2.4, x = -W / 2 + 2 + i * (W / 5) + r(), z = -edgeZ - 0.7 - (i % 2) * 0.55
    add(new CylinderGeometry(0.26, 0.26, long, 18).rotateZ(Math.PI / 2).rotateY((r() - 0.5) * 0.3).translate(x, 0.26, z), ['#e4d9c2', '#d9cbb0', '#efe6d4'][i % 3])
    add(new CylinderGeometry(0.07, 0.07, long + 0.12, 10).rotateZ(Math.PI / 2).translate(x, 0.26, z - 0.01), '#8a6a4a')
  }
  const lx = W * 0.22, lz = edgeZ + 1.0
  for (const s of [-0.26, 0.26]) add(new BoxGeometry(4.4, 0.08, 0.1).translate(lx, 0.06, lz + s), '#c99b5e')
  for (let i = 0; i < 9; i++) add(new BoxGeometry(0.07, 0.05, 0.5).translate(lx - 1.9 + i * 0.47, 0.07, lz), '#b98a4f')
  for (let i = 0; i < 6; i++) tin(-W * 0.32 + i * 0.75 + r() * 0.3, edgeZ + 0.7 + r() * 0.8, 0.8 + r() * 0.45, ['#e9e3d8', '#d7a23a', ...inks][Math.floor(r() * 4)], i === 4 ? 1.2 : 0)

  const things = new Mesh(mergeGeometries(parts), new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05, envMap: env, envMapIntensity: 0.8 }))
  things.castShadow = things.receiveShadow = true
  group.add(things)
  return { group }
}
