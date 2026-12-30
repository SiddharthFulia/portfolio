// The people on the floor. What somebody does follows from their numbers: how fast they
// run, whether they are in the air, whether they wind up for a push.
//
//   const who = makeFigure(look, { cheap, shadow, own })
//   who.show({ x, y, z, vx, vy, vz, a, ground, cool, stun, in }, { dt, wins, waits, floor, clear })
//   who.group, who.dispose()
import { AdditiveBlending, CircleGeometry, Color, Group, Mesh, MeshBasicMaterial, RingGeometry, ShaderMaterial } from 'three'
import makeAvatar from '../../characters/avatar.js'
import game from '../../shared/games/thin-floor.js'

const { JUMP, WIND, COOL } = game.look
const clamp = (v) => Math.min(1, Math.max(0, v))
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t) }

const soft = () => new ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  uniforms: { uClear: { value: 0.4 } },
  vertexShader: 'varying vec2 vP; void main() { vP = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec2 vP; uniform float uClear; void main() { float r = length(vP) * 2.0; gl_FragColor = vec4(0.04, 0.03, 0.05, uClear * (1.0 - smoothstep(0.25, 1.0, r))); }',
})

export default function makeFigure(look, { cheap, shadow, own }) {
  const group = new Group(), avatar = makeAvatar(look, { cheap, shadow }), flat = (g) => g.rotateX(-Math.PI / 2)
  const blob = new Mesh(flat(new CircleGeometry(0.42, 24)), soft())
  // The own figure stands in a ring of light, so that one finds it at once.
  const ring = own ? new Mesh(flat(new RingGeometry(0.5, 0.6, 40)), new MeshBasicMaterial({ color: new Color('#fff2cf').multiplyScalar(1.4), transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })) : null
  // The push: a fan of air in front, thin while the arms go back, wide when they strike.
  const fan = new Mesh(flat(new RingGeometry(0.62, 0.86, 28, 1, Math.PI / 2 - 0.85, 1.7)), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, side: 2 }))
  fan.position.y = 0.72
  avatar.root.add(fan)
  group.add(avatar.root, blob)
  if (ring) group.add(ring)
  let turn = null, air = 0, seen = false

  return {
    group,
    avatar,
    show(p, { dt, wins, waits, floor, foreseen = false }) {
      group.visible = !!p.in
      if (!p.in) { seen = false; return }
      const { root } = avatar, face = p.a + Math.PI, speed = Math.hypot(p.vx, p.vz)
      const before = turn
      turn = turn === null || !seen ? face : turn + Math.atan2(Math.sin(face - turn), Math.cos(face - turn)) * (1 - Math.exp(-dt * 22))
      const lean = before === null || !seen ? 0 : Math.max(-1, Math.min(1, (turn - before) / Math.max(dt, 1e-3) * -0.12)) * clamp(speed / 4)
      seen = true
      root.position.set(p.x, p.y, p.z)
      root.rotation.y = turn
      air = p.ground ? 0 : air + dt
      const winds = p.cool > COOL - WIND ? (COOL - p.cool) / WIND : -1, struck = winds < 0 && p.cool ? (COOL - WIND - p.cool) / 128 : 9
      const pose = { move: 'stand', speed }
      if (wins && p.ground) pose.move = 'win'
      else if (wins) { pose.move = 'jump'; pose.t = clamp(0.5 - p.vy / 16) } else if (p.stun || foreseen) pose.move = 'stumble'
      else if (air > 0.07 && p.vy < -JUMP - 1.6) pose.move = 'fall'
      else if (air > 0.07) { pose.move = 'jump'; pose.t = clamp((JUMP - p.vy) / (2 * JUMP)) } else if (speed > 0.7) { pose.move = 'run'; pose.lean = lean } else if (waits) pose.move = 'idle'
      if (winds >= 0 || struck < 0.2) {
        const back = winds >= 0 ? ease(winds * 1.4) : 0, out = struck < 0.2 ? 1 - ease((struck - 0.1) / 0.1) : 0
        const z = -0.2 + 0.1 * back - 0.34 * out, y = 0.98 - 0.02 * back
        pose.hands = [[-0.17, y, z], [0.17, y, z]]
      }
      avatar.update(dt, pose)
      fan.visible = winds >= 0 || struck < 0.22
      if (fan.visible) { const k = winds >= 0 ? 0.55 + 0.25 * winds : 1 + struck * 5.5; fan.scale.set(k, 1, k); fan.material.opacity = winds >= 0 ? 0.1 + 0.25 * winds : 0.75 * (1 - struck / 0.22) }
      // The shadow shows where one comes down.
      const high = floor === null ? 9 : p.y - floor, near = clamp(1 - high / 3.2)
      blob.visible = floor !== null
      if (blob.visible) { blob.position.set(p.x, floor + 0.024, p.z); blob.scale.setScalar(0.75 + 0.35 * near); blob.material.uniforms.uClear.value = 0.2 + 0.26 * near }
      if (ring) { ring.visible = floor !== null; if (ring.visible) ring.position.set(p.x, floor + 0.03, p.z) }
    },
    dispose() { avatar.dispose() },
  }
}
