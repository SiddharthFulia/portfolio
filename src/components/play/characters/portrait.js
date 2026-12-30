// One character for a small picture or the dressing room: light, camera, figure.
// For studio.js. crop: head, bust (from the hips up) or full. In a still picture
// pose.react is a reaction they are in the middle of.
import { CircleGeometry, DirectionalLight, HemisphereLight, Mesh, PerspectiveCamera, Scene, ShadowMaterial } from 'three'
import makeAvatar from './avatar'

const CROPS = {
  head: { tall: 0.62, mid: (a) => a.head - 0.01 },
  bust: { tall: 0.98, mid: (a) => a.head - 0.16 },
  full: { tall: 1.86, mid: (a) => Math.max(0.79, a.height * 0.56) },
}
const SETTLE = 0.7 // seconds a still picture lives before it is taken: hair and cloth hang by then

export default function makePortrait(look, { crop = 'bust', pose = { move: 'stand' }, turn = -0.32, day = false, still = false, shadow = crop === 'full', at = SETTLE } = {}) {
  const scene = new Scene(), camera = new PerspectiveCamera(20, 1, 0.1, 30), avatar = makeAvatar(look, { shadow })
  const sky = new HemisphereLight(day ? '#ffffff' : '#d6dcff', day ? '#d8b594' : '#7a5550', day ? 2.1 : 1.6), sun = new DirectionalLight('#ffe6c2', day ? 2.3 : 2.5), rim = new DirectionalLight(day ? '#ffd3b0' : '#ff8ab4', day ? 0.9 : 1.9)
  sun.position.set(-1.8, 3, 2.8)
  rim.position.set(2.6, 2.2, -2.6)
  scene.add(sky, sun, rim, avatar.root)
  if (shadow) {
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -1.3, right: 1.3, top: 1.9, bottom: -0.6, near: 1, far: 8 })
    sun.shadow.radius = 6
    sun.shadow.normalBias = 0.02
    const floor = new Mesh(new CircleGeometry(1.6, 40).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: day ? 0.22 : 0.42 }))
    floor.receiveShadow = true
    scene.add(floor)
  }
  const { tall, mid } = CROPS[crop]
  const set = {
    scene, camera, avatar, pose, turn,
    ready: avatar.ready.then(() => { if (still && pose.react) avatar.react(pose.react); if (still) for (let t = 0; t < at; t += 1 / 30) avatar.update(1 / 30, set.pose); set.update(0) }),
    fit(aspect) {
      const y = mid(avatar), d = tall / 2 / Math.tan((camera.fov * Math.PI) / 360) / Math.min(1, aspect / (crop === 'full' ? 0.56 : 0.92))
      camera.aspect = aspect
      camera.position.set(0, y + d * 0.055, d)
      camera.lookAt(0, y, 0)
      camera.updateProjectionMatrix()
    },
    update(dt) { avatar.root.rotation.y = Math.PI + set.turn; avatar.update(dt, set.pose) },
    dispose() { avatar.dispose(); sun.shadow.map?.dispose() },
  }
  return set
}
