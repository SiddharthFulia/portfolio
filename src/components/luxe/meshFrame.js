// How a model is stood up, lit and framed. The large viewer and the stills of
// the library both use this, so a still and the viewer show the same picture.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

// The generators write files in which Z is up, so a fox lies on its nose in
// every viewer. A quarter turn stands it on its feet; TripoSR needs the other way.
const QUARTER = { 'shap-e': -1, trellis: -1, 'trellis-v2': -1, hunyuan3d: -1, tripo: 1 }
export const standUp = (maker) => ((QUARTER[maker] || 0) * Math.PI) / 2

export const LENS = 32         // a longer lens than usual: the form is not bent
const SIZE = 1.4               // the longest side of every model, once framed
const HIGH = 0.68, WIDE = 0.8  // how much of the picture it fills at the start
const ROUND_HIGH = 0.84, ROUND_WIDE = 0.94 // and at most while it turns

const rad = (deg) => (deg * Math.PI) / 180
export const from = (turn, up) => new THREE.Vector3(
  Math.sin(rad(turn)) * Math.cos(rad(up)), Math.sin(rad(up)), Math.cos(rad(turn)) * Math.cos(rad(up)))

// A file without a material counts as rough metal by the glTF rules, which is
// nearly black. The generators only store colours, so they get a matt surface.
export function giveSurface(root) {
  root.traverse((o) => {
    if (!o.isMesh) return
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals()
    const m = o.material
    if (!m?.isMeshStandardMaterial || m.name || m.map || m.metalnessMap || m.metalness !== 1 || m.roughness !== 1) return
    m.metalness = 0
    m.roughness = 0.6
    m.side = THREE.DoubleSide // some of these meshes are open at the back
  })
  return root
}

// Where the form reads at once: a little from the side, unless it shows clearly
// more of itself from further round. A fox does, and so do people in a row.
function best(points) {
  const shows = (turn) => {
    const c = Math.cos(rad(turn)), s = Math.sin(rad(turn))
    const cells = new Set()
    for (let i = 0; i < points.length; i += 3) {
      cells.add(Math.round((points[i] * c - points[i + 2] * s) * 16) * 100 + Math.round(points[i + 1] * 16))
    }
    return cells.size
  }
  const least = shows(28) * 1.12
  const turn = [-52, 52].map((t) => [shows(t), t]).sort((a, b) => b[0] - a[0])[0]
  return from(turn[0] > least ? turn[1] : 28, 9)
}

// Puts `root` upright into a group whose middle is the origin.
//   holder  the group for the scene
//   root    what to export: the model as it stands
//   floor   the height its lowest point is at
//   points  some of its corners, for fit()
//   front   where to look from first
export function stand(root, turn = 0) {
  let up = root
  if (turn) {
    up = new THREE.Group()
    up.rotation.x = turn
    up.add(root)
  }
  up.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(up)
  const size = box.getSize(new THREE.Vector3())
  const middle = box.getCenter(new THREE.Vector3())
  const scale = SIZE / (Math.max(size.x, size.y, size.z) || 1)

  let corners = 0
  up.traverse((o) => { if (o.isMesh) corners += o.geometry.attributes.position?.count || 0 })
  const step = Math.max(1, Math.floor(corners / 2400))
  const points = []
  const p = new THREE.Vector3()
  up.traverse((o) => {
    const at = o.isMesh && o.geometry.attributes.position
    if (!at) return
    for (let i = 0; i < at.count; i += step) {
      p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).sub(middle).multiplyScalar(scale)
      points.push(p.x, p.y, p.z)
    }
  })

  const holder = new THREE.Group()
  holder.scale.setScalar(scale)
  holder.position.copy(middle).multiplyScalar(-scale)
  holder.add(up)
  return {
    holder, root: up, points,
    floor: (-size.y / 2) * scale,
    reach: Math.hypot(size.x, size.z) / 2 * scale,
    front: best(points),
  }
}

// How far away the camera has to be, looking along `way`, for the model to fill
// the picture; and where it looks for the model to sit in the middle.
export function fit(points, way, aspect, { high = HIGH, wide = WIDE, round = true } = {}) {
  const tan = Math.tan(rad(LENS) / 2)
  const right = new THREE.Vector3(0, 1, 0).cross(way)
  if (right.lengthSq() < 1e-6) right.set(1, 0, 0)
  right.normalize()
  const up = way.clone().cross(right)

  // [across, up, towards the camera], also for the model turned a little further
  const views = []
  for (let k = 0; k < (round ? 12 : 1); k++) {
    const c = Math.cos((k * Math.PI) / 6), s = Math.sin((k * Math.PI) / 6)
    const list = new Float32Array(points.length)
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i] * c + points[i + 2] * s, y = points[i + 1], z = points[i + 2] * c - points[i] * s
      list[i] = x * right.x + y * right.y + z * right.z
      list[i + 1] = x * up.x + y * up.y + z * up.z
      list[i + 2] = x * way.x + y * way.y + z * way.z
    }
    views.push(list)
  }
  const spread = (list, far, shift, lift) => {
    let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity
    for (let i = 0; i < list.length; i += 3) {
      const d = Math.max(0.05, far - list[i + 2]) * tan
      const x = (list[i] - shift) / d / aspect, y = (list[i + 1] - lift) / d
      if (x < l) l = x
      if (x > r) r = x
      if (y < b) b = y
      if (y > t) t = y
    }
    return { l, r, wide: (r - l) / 2, high: (t - b) / 2, across: (r + l) / 2, middle: (t + b) / 2 }
  }

  let near = 1, far = 40
  for (let n = 0; n < 18; n++) {
    const mid = (near + far) / 2
    const start = spread(views[0], mid, 0, 0)
    const big = start.high > high || start.wide > wide || views.some((list, k) => {
      const s = k ? spread(list, mid, 0, 0) : start
      return s.high > ROUND_HIGH || Math.max(s.r - start.across, start.across - s.l) > ROUND_WIDE
    })
    if (big) near = mid
    else far = mid
  }
  let shift = 0, lift = 0
  for (let n = 0; n < 3; n++) {
    const s = spread(views[0], far, shift, lift)
    shift += s.across * far * tan * aspect
    lift += s.middle * far * tan
  }
  return { far, target: up.multiplyScalar(lift).add(right.multiplyScalar(shift)) }
}

// Soft light from all sides without a file from the net.
export function softBox(renderer) {
  const maker = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment(renderer)
  // Dimmer than it comes: the lamps are to draw the form, not the walls.
  room.traverse((o) => {
    if (o.isPointLight) o.intensity *= 0.55
    else if (o.material?.isMeshBasicMaterial) o.material.color.multiplyScalar(0.7)
  })
  const light = maker.fromScene(room, 0.04)
  room.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() })
  maker.dispose()
  return light // dispose() it when it is no longer used
}

// Lamps for a model that looks towards +Z.
export const LAMPS = [
  { at: [2.6, 3.4, 3.2], colour: '#fff0dc', power: 2.4 },
  { at: [-3.4, 1.6, -2.4], colour: '#ff9db0', power: 2.2 },
  { at: [3.2, 1.2, -3], colour: '#a9b4ff', power: 1.6 },
]
