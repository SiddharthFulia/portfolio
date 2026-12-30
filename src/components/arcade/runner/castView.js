// The chosen figure in the scene, and the camera from the choosing to the run.
//
//   const cast = makeCast(stage, { id, game })   game: whose cast the others are from
//   cast.choose(id, dir)      another one steps in, from the side of the arrow
//   cast.start({ swing })     it turns and runs, the camera swings behind it;
//                             swing: false for the next run after a crash
//   cast.wait({ sore })       back to the choosing; sore: they have just been hit
//   each frame:
//     cast.root               the game moves it: position.x and position.y
//     cast.update(dt, pose)   while it is being chosen, the figure does what it likes
//     cast.aim(dt, { x, y, z, tx, ty, tz, fov })   where the game wants its camera
//   cast.choosing             nobody runs yet
//   cast.here                 the body is there. A slow phone needs a moment for it:
//                             a soft light stands in its place, the camera waits,
//                             and so should the run
import { CustomBlending, Group, MathUtils, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import body from './bodies'
import { CASTS } from './casts'
import { makeFigure } from './figures'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const ease = (t) => t * t * (3 - 2 * t)
const SWING = 1.15 // seconds
const FOV = 38, TALL = 1.86 // metres that everybody needs, with a hat and a hop
const LAMP = 0.85
const HOP = 0.52 // seconds of the hop with which somebody comes in
const HOPPING = { move: 'jump', t: 0 }, WAITING = { move: 'idle', sore: false }

// A soft light where the body will be. It comes only when the wait is felt.
function makeGlow() {
  const uniforms = { uColor: { value: null }, uShown: { value: 0 } }
  const glow = new Mesh(new PlaneGeometry(1.3, 1.9).translate(0, 0.82, 0), new ShaderMaterial({
    uniforms,
    transparent: true, depthWrite: false, fog: false,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 uColor; uniform float uShown; varying vec2 vAt;
      void main() {
        vec2 body = vec2(vAt.x / 0.62, (vAt.y + 0.16) / 0.72), head = vec2(vAt.x / 0.42, (vAt.y - 0.5) / 0.36);
        float a = (exp(-dot(body, body) * 2.4) * 0.5 + exp(-dot(head, head) * 2.6) * 0.4) * smoothstep(1.0, 0.7, max(abs(vAt.x), abs(vAt.y))) * uShown;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.45) * a, a * 0.5);
      }`,
  }))
  glow.visible = false
  let waited = 0
  return {
    glow,
    update(dt, here, color, camera) {
      waited = here ? 0 : waited + dt
      const to = waited > 0.25 ? 1 : 0, now = uniforms.uShown.value + (to - uniforms.uShown.value) * (1 - Math.exp(-dt * 6))
      uniforms.uShown.value = now
      glow.visible = now > 0.01
      if (!glow.visible) return
      uniforms.uColor.value = color
      glow.rotation.y = Math.atan2(camera.position.x - glow.parent.position.x, camera.position.z - glow.parent.position.z) - glow.parent.rotation.y
    },
  }
}

export default function makeCast(stage, { id, game }) {
  const root = new Group()
  stage.scene.add(root)
  const made = new Map()
  const get = (who) => {
    if (!made.has(who)) made.set(who, makeFigure(who))
    return made.get(who)
  }
  let figure = get(id), choosing = true, k = 0, swinging = 0
  let came = calm.matches ? 1 : 0, side = 1, reach = 0.5
  const wait = makeGlow()
  root.add(figure.root, wait.glow)
  // The others get their bodies meanwhile, so that they step in at once.
  figure.ready.then(async () => {
    for (const { id: who } of CASTS[game] ?? Object.values(CASTS).find((c) => c.some((x) => x.id === id))) await body(who)
  })
  const at = new Vector3(), to = new Vector3(), near = new Vector3(), look = new Vector3()

  // The figure fills the free part of the picture. The picker's empty .cast-room
  // says where that is; what else stands over the picture is taken off.
  const free = [0, 0, 0, 0], goal = [0, 0, 0, 0]
  let fromW = 0, fromH = 0, turns = 0
  const fits = (l, t, r, b) => Math.min((b - t) / TALL, (r - l - 8) / figure.wide) // pixels for a metre
  const measure = (w, h) => {
    const canvas = stage.renderer.domElement, box = canvas.closest('.game-stage'), room = box?.querySelector('.cast-room')
    if (!room) return false
    const c = canvas.getBoundingClientRect(), of = (el) => { const r = el.getBoundingClientRect(); return [r.left - c.left, r.top - c.top, r.right - c.left, r.bottom - c.top] }
    goal.splice(0, 4, ...of(room))
    for (const el of [box.querySelector('.game-says'), box.querySelector('.tr-missions')]) {
      const o = el && of(el), [l, t, r, b] = goal
      if (!o || o[2] - o[0] < 1 || o[0] > r || o[2] < l || o[1] > b || o[3] < t) continue
      if (o[3] < h / 2) goal[1] = o[3] + 6
      // a card in the corner: beside it or above it, where the figure can be bigger
      else if (fits(o[2], t, r, b) > fits(l, t, r, o[1] - 6)) goal[0] = o[2]
      else goal[3] = o[1] - 6
    }
    return true
  }
  // The camera stays on the side where it will follow the run, so the world
  // ahead is the background and the figure turns round to the player.
  const shot = () => {
    const { w, h } = stage.size, fresh = w !== fromW || h !== fromH
    const known = (fresh || turns++ % 20 === 0) && choosing && measure(w, h)
    if (fresh && !known) goal.splice(0, 4, 0, h * 0.07, h > w * 0.95 ? w : w * 0.6, h > w * 0.95 ? h - 236 : h * 0.93)
    fromW = w
    fromH = h
    for (let i = 0; i < 4; i++) free[i] += (goal[i] - free[i]) * (fresh ? 1 : 0.15)
    const [l, t, r, b] = free, metre = MathUtils.clamp(fits(l, t, r, b), 40, h * 0.46)
    const x = (w / 2 - (l + r) / 2) / metre, y = ((t + b) / 2 - h / 2) / metre + TALL / 2 - 0.05
    reach = MathUtils.clamp((r - l) / metre / 2 - 0.42, 0.08, 0.62)
    near.set(x - 0.32, y + 0.3, h / (2 * Math.tan(MathUtils.degToRad(FOV / 2)) * metre))
    look.set(x, y, 0)
  }

  return {
    root,
    get figure() { return figure },
    get choosing() { return choosing },
    get here() { return figure.here },
    choose(next, dir = 1) {
      const other = get(next)
      WAITING.sore = false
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
    wait({ sore = false } = {}) { choosing = true; k = 0; WAITING.sore = sore; root.position.set(0, 0, 0) },
    update(dt, pose) {
      if (!choosing && k < 1 && figure.here) k = Math.min(1, k + dt / swinging)
      if (figure.here) came = Math.min(1, came + dt / HOP)
      const turned = choosing ? 1 : 1 - ease(Math.min(1, k * 1.6))
      figure.lamp = LAMP * turned
      const left = 1 - came // of the hop: all movement happens in the air
      figure.root.rotation.y = Math.PI * turned + (1 - ease(came)) * side * -1.3
      figure.root.position.set(left * side * reach, 4 * MathUtils.clamp(TALL - 0.17 - figure.height, 0.06, 0.24) * came * left, 0)
      HOPPING.t = came
      figure.update(dt, left ? HOPPING : choosing ? WAITING : pose)
      wait.update(dt, figure.here, figure.rim, stage.camera)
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
    dispose() { made.forEach((f) => f.dispose()); wait.glow.geometry.dispose(); wait.glow.material.dispose(); stage.scene.remove(root) },
  }
}
