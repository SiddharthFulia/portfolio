// The end of a match: the best three on a podium, the others beside it, and
// everybody does what they do. For studio.js.
//
//   makePodium([{ name, look, place }], { day })      place 1 may be shared; best first
import { AmbientLight, BoxGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, DynamicDrawUsage, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, SpotLight, SRGBColorSpace, Vector3 } from 'three'
import makeAvatar from '../characters/avatar'
import headAt from './headAt'
import { PLAIN, shine } from './studio'

const { sin, cos, PI, max, min, floor } = Math
const STEPS = [[0, 0.42], [-0.86, 0.28], [0.86, 0.17]], WIDE = 0.8, DEEP = 0.72
const TONES = ['#f2c14e', '#cfd4e2', '#d08a55'], PAPER = ['#ffb340', '#ff5d86', '#e067d8', '#6fd7ff', '#fff3d6', '#7ce0a5']

const number = (n) => {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 128
  const g = c.getContext('2d', PLAIN)
  g.fillStyle = '#ffffff'
  g.font = '600 92px Geist, system-ui, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(n, 128, 70)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

export default function makePodium(people, { day = false } = {}) {
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.1, 40), things = []
  const keep = (x) => { things.push(x); return x }
  scene.add(new HemisphereLight(day ? '#ffffff' : '#9a9ae0', day ? '#d8b594' : '#6a4048', day ? 2 : 1.25), new AmbientLight('#ffffff', 0.12))
  const front = new DirectionalLight('#ffe9cb', day ? 1.7 : 1), back = new DirectionalLight('#ff7fb0', day ? 0.7 : 1.5), spot = new SpotLight('#ffd9a0', day ? 26 : 46, 12, 0.62, 0.7, 1.4)
  front.position.set(-2, 3, 5); back.position.set(2.5, 2.6, -3); spot.position.set(0.4, 5, 3.4); spot.target.position.set(0, 0.5, 0)
  spot.castShadow = true
  spot.shadow.mapSize.set(1024, 1024)
  spot.shadow.radius = 5
  spot.shadow.normalBias = 0.02
  scene.add(front, back, spot, spot.target)

  const all = people.slice(0, 8), top = Math.min(3, all.length), n = all.length - top
  const floorGlow = new Mesh(keep(new CircleGeometry(1, 64).rotateX(-PI / 2)), keep(new MeshStandardMaterial({ color: day ? '#e8c39c' : '#4a2637', roughness: 0.9 })))
  floorGlow.scale.set(2.35, 1, 1.5)
  floorGlow.receiveShadow = true
  scene.add(floorGlow)

  // One step for each of the best three; who shares a place stands on the same height.
  const guests = all.map((p, i) => {
    const avatar = makeAvatar(p.look, { cheap: all.length > 4, shadow: true })
    let x, y = 0, z = 0.05
    if (i < 3) {
      const [sx] = STEPS[i], high = STEPS[min(2, p.place - 1)][1]
      x = top === 2 ? (i ? 0.46 : -0.46) : sx
      y = high
      const box = new Mesh(keep(new BoxGeometry(WIDE, high, DEEP)), keep(new MeshPhysicalMaterial({ color: day ? '#fff6e8' : '#382238', roughness: 0.35, clearcoat: 0.8, envMap: shine() })))
      const lip = new Mesh(keep(new BoxGeometry(WIDE + 0.03, 0.022, DEEP + 0.03)), keep(new MeshStandardMaterial({ color: TONES[min(2, p.place - 1)], roughness: 0.28, metalness: 0.7, envMap: shine(), envMapIntensity: 1.5 })))
      const face = new Mesh(keep(new PlaneGeometry(0.34, 0.17)), keep(new MeshBasicMaterial({ map: keep(number(p.place)), color: TONES[min(2, p.place - 1)], transparent: true })))
      box.position.set(x, high / 2, 0); lip.position.set(x, high - 0.0095, 0); face.position.set(x, high / 2 - 0.01, DEEP / 2 + 0.003)
      box.castShadow = box.receiveShadow = lip.castShadow = lip.receiveShadow = true
      scene.add(box, lip, face)
    } else {
      const k = i - 3, side = k % 2 ? 1 : -1
      x = side * (1.55 + floor(k / 2) * 0.5); z = 0.35 + floor(k / 2) * 0.16
    }
    avatar.root.position.set(x, y && y + 0.0015, z)
    avatar.root.rotation.y = PI - x * 0.16
    scene.add(avatar.root)
    return { avatar, place: p.place, x, clap: 1.2 + i * 0.7 }
  })
  const drew = all.length > 1 && all.every((p) => p.place === 1)

  // paper from above
  const papers = 90, paper = new InstancedMesh(keep(new PlaneGeometry(0.034, 0.05)), keep(new MeshStandardMaterial({ side: 2, roughness: 0.7 })), papers), m = new Matrix4(), q = new Quaternion(), at = new Vector3(), one = new Vector3(1, 1, 1), axis = new Vector3()
  paper.instanceMatrix.setUsage(DynamicDrawUsage)
  paper.frustumCulled = false
  for (let i = 0; i < papers; i++) paper.setColorAt(i, new Color(PAPER[i % PAPER.length]))
  scene.add(paper)
  let t = 0
  const wide = n ? 2.1 + floor((n - 1) / 2) * 0.5 : top === 2 ? 1.15 : 1.5
  const set = {
    scene, camera, ready: Promise.all(guests.map((g) => g.avatar.ready)),
    fit(aspect) {
      const tan = Math.tan((camera.fov * PI) / 360), tall = 2.65, d = max(wide / (tan * aspect), tall / 2 / tan)
      camera.aspect = aspect
      camera.position.set(0, 1.25 + d * 0.06, d + 0.4)
      camera.lookAt(0, 1.06, 0)
      camera.updateProjectionMatrix()
    },
    spots(aspect) {
      set.fit(aspect)
      camera.updateMatrixWorld()
      return guests.map(({ avatar: { root, height } }) => headAt(at, camera, root.position.x, root.position.y + height + 0.1, root.position.z))
    },
    update(dt) {
      t += dt
      for (const g of guests) {
        const pose = g.place === 1 ? { move: drew ? 'proud' : 'win' } : { move: g.place <= 3 && all.length > 2 ? 'proud' : all.length === 2 ? 'sad' : 'stand', gaze: [-g.x * 0.35, 0.1] }
        // The others clap for the winner now and then.
        if (g.place > 1 && all.length > 2 && (g.clap -= dt) < 0) { g.avatar.react('clap'); g.clap = 5 + (g.place % 3) }
        g.avatar.update(dt || 1 / 60, pose)
      }
      for (let i = 0; i < papers; i++) {
        const a = i * 2.39996, fall = 0.32 + (i % 7) * 0.05, y = 3.1 - ((t * fall + i * 0.171) % 3.1), s = i * 1.7 + t * (1.5 + (i % 5) * 0.4)
        at.set(cos(a) * (0.4 + (i % 11) * 0.19) + 0.1 * sin(s), y, sin(a) * 0.9 - 0.2)
        paper.setMatrixAt(i, m.compose(at, q.setFromAxisAngle(axis.set(cos(a), 0.5, sin(a)).normalize(), s * 2), t > 0.15 ? one : axis.set(0, 0, 0)))
      }
      paper.instanceMatrix.needsUpdate = true
    },
    dispose() { guests.forEach((g) => g.avatar.dispose()); things.forEach((x) => x.dispose()); paper.dispose(); spot.shadow.map?.dispose() },
  }
  return set
}
