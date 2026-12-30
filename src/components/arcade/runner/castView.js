// The chosen figure in the scene, and the camera from the choosing to the run.
//
//   const cast = makeCast(stage, { id })
//   cast.choose(id, dir)      another one steps in, from the side of the arrow
//   cast.start({ swing })     it turns and runs, the camera swings behind it;
//                             swing: false for the next run after a crash
//   cast.wait()               back to the choosing
//   each frame:
//     cast.root               the game moves it: position.x and position.y
//     cast.update(dt, pose)   while it is being chosen, the figure does what it likes
//     cast.aim(dt, { x, y, z, tx, ty, tz, fov })   where the game wants its camera
//   cast.choosing             nobody runs yet
//   cast.here                 the body is there. A slow phone needs a moment for it:
//                             the camera waits, and so should the run
import { Group, MathUtils, Vector3 } from 'three'
import body from './bodies'
import { CASTS } from './casts'
import { makeFigure } from './figures'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const ease = (t) => t * t * (3 - 2 * t)
const SWING = 1.15 // seconds
const FOV = 38, WORDS = 232, TALLEST = 1.8
const LAMP = 0.85
const HOP = 0.52, HIGH = 0.26 // seconds and metres of the hop with which somebody comes in
const HOPPING = { move: 'jump', t: 0 }, WAITING = { move: 'idle' }

export default function makeCast(stage, { id }) {
  const root = new Group()
  stage.scene.add(root)
  const made = new Map()
  const get = (who) => {
    if (!made.has(who)) made.set(who, makeFigure(who))
    return made.get(who)
  }
  let figure = get(id), choosing = true, k = 0, swinging = 0
  let came = 1, side = 1
  root.add(figure.root)
  // The others get their bodies meanwhile, so that they step in at once.
  figure.ready.then(async () => {
    for (const { id: who } of Object.values(CASTS).find((c) => c.some((x) => x.id === id))) await body(who)
  })
  const at = new Vector3(), to = new Vector3(), near = new Vector3(), look = new Vector3()

  // The camera stays on the side where it will follow the run, so the world
  // ahead is the background and the figure turns round to the player. It fills
  // the free part of the picture: left of the words, on a tall stage above them.
  const shot = () => {
    const { w, h } = stage.size
    if (h <= w * 0.95) { near.set(-0.2, 1.05, 3.55); look.set(0.55, 0.8, 0); return }
    // the words take WORDS pixels below, the score some above
    const high = (TALLEST * h) / Math.max(200, h - WORDS - 56), low = high * (0.5 - WORDS / h)
    near.set(-0.4, low + 0.45, high / (2 * Math.tan(MathUtils.degToRad(FOV / 2))))
    look.set(0, low, 0)
  }

  return {
    root,
    get figure() { return figure },
    get choosing() { return choosing },
    get here() { return figure.here },
    choose(next, dir = 1) {
      const other = get(next)
      if (other === figure) return
      root.remove(figure.root)
      figure = other
      root.add(figure.root)
      side = dir
      came = calm.matches ? 1 : 0
    },
    start({ swing = true } = {}) {
      choosing = false
      swinging = swing && !calm.matches ? SWING : 0.001
    },
    wait() { choosing = true; k = 0; root.position.set(0, 0, 0) },
    update(dt, pose) {
      if (!choosing && k < 1 && figure.here) k = Math.min(1, k + dt / swinging)
      if (figure.here) came = Math.min(1, came + dt / HOP)
      const turned = choosing ? 1 : 1 - ease(Math.min(1, k * 1.6))
      figure.lamp = LAMP * turned
      const left = 1 - came // of the hop: all movement happens in the air
      figure.root.rotation.y = Math.PI * turned + (1 - ease(came)) * side * -1.3
      figure.root.position.set(left * side * 0.62, 4 * HIGH * came * left, 0)
      HOPPING.t = came
      figure.update(dt, !choosing ? pose : left ? HOPPING : WAITING)
    },
    aim(dt, chase) {
      const { camera } = stage
      at.set(chase.x, chase.y, chase.z)
      to.set(chase.tx, chase.ty, chase.tz)
      let { fov } = chase
      if (k < 1) {
        shot()
        const e = ease(k)
        // round the figure, not through it
        const a = Math.atan2(near.x, near.z), b = Math.atan2(at.x, at.z)
        const angle = a + MathUtils.euclideanModulo(b - a, Math.PI * 2) * e
        const r = MathUtils.lerp(Math.hypot(near.x, near.z), Math.hypot(at.x, at.z), e)
        at.set(Math.sin(angle) * r, MathUtils.lerp(near.y, at.y, e), Math.cos(angle) * r)
        to.lerpVectors(look, to, e)
        fov = MathUtils.lerp(FOV, fov, e)
      }
      camera.position.copy(at)
      camera.lookAt(to)
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
    },
    dispose() { made.forEach((f) => f.dispose()); stage.scene.remove(root) },
  }
}
