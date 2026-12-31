// The people who run. What somebody does follows from their numbers: whether they are in
// the air, whether they slide, whether something hit them.
//
//   const who = makeRunner(look, { cheap, shadow, own })
//   who.show({ x, y, z, v, vy, slide, ... }, { dt, waits, home, first, floor, clear })
//   who.group, who.height, who.dispose()
import { CircleGeometry, Color, Group, Mesh, MeshBasicMaterial, RingGeometry, ShaderMaterial } from 'three'
import makeAvatar from '../../characters/avatar.js'
import game, { GAP } from '../../shared/games/marigold-mile.js'

const { AIR, FALL, SLIDES } = game.look, UP = (FALL * AIR) / 2, STUMBLES = 0.62
const clamp = (v) => Math.min(1, Math.max(0, v))

const soft = () => new ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uClear: { value: 0.4 } },
  vertexShader: 'varying vec2 vP; void main() { vP = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec2 vP; uniform float uClear; void main() { float r = length(vP) * 2.0; gl_FragColor = vec4(0.16, 0.05, 0.09, uClear * (1.0 - smoothstep(0.2, 1.0, r))); }',
})

export default function makeRunner(look, { cheap, shadow, own }) {
  const group = new Group(), avatar = makeAvatar(look, { cheap, shadow }), blob = new Mesh(new CircleGeometry(0.44, 24).rotateX(-Math.PI / 2), soft())
  blob.renderOrder = 2
  group.add(avatar.root, blob)
  // Among eight of them one has to find the own figure at once.
  const ring = own ? new Mesh(new RingGeometry(0.47, 0.55, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: new Color('#ffd873').multiplyScalar(1.3), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })) : null
  if (ring) { ring.renderOrder = 3; group.add(ring) }
  group.visible = false // until somebody says where
  avatar.rim = '#ffd2a0'
  avatar.lamp = own ? 0.5 : 0.36
  let hits = null, hurt = 9, by = 0, lean = 0, wasX = null, dressed = false

  return {
    group,
    avatar,
    get height() { return avatar.height },
    show(p, { dt, waits, home, first, floor, clear = 1 }) {
      if (hits !== null && p.hits !== hits) { hurt = 0; by = p.by }
      hits = p.hits
      hurt += dt
      const { root } = avatar
      group.visible = clear > 0.02
      if (!group.visible) { wasX = p.x; return }
      root.position.set(p.x, p.y, p.z)
      const aside = wasX === null || dt <= 0 ? 0 : (p.x - wasX) / dt
      wasX = p.x
      lean += (Math.max(-1, Math.min(1, aside / 9)) - lean) * (1 - Math.exp(-dt * 14))
      root.rotation.y = -lean * 0.42
      const pose = { move: 'run', speed: Math.max(1.2, p.v * 0.72), lean: lean * 0.9 } // long, easy strides: at 11 m/s the legs would only blur
      if (waits) { pose.move = 'idle' } else if (home && p.v < 0.8) pose.move = first ? 'win' : 'cheer'
      else if (hurt < STUMBLES && by !== GAP) pose.move = 'stumble'
      else if (p.y > 0.02 || p.vy > 0) { pose.move = hurt < 0.3 ? 'fall' : 'jump'; pose.t = clamp((UP - p.vy) / (2 * UP)) } else if (p.slide > 0) { pose.move = 'slide'; pose.t = 1 - clamp(p.slide / SLIDES) }
      if (home && pose.move !== 'run') root.rotation.y = 0
      avatar.update(dt, pose)
      if (!own) {
        // Whoever is between the camera and the own figure is seen through.
        root.traverse((o) => { if (o.isSkinnedMesh) { if (!dressed) { o.material.alphaHash = true; o.material.needsUpdate = true; dressed = true } o.material.opacity = clear; o.castShadow = shadow && clear > 0.6 } })
      }
      const near = clamp(1 - Math.max(0, p.y) / 1.8)
      blob.visible = floor
      if (floor) { blob.position.set(p.x, 0.012, p.z); blob.scale.setScalar(0.7 + 0.4 * near); blob.material.uniforms.uClear.value = (0.16 + 0.34 * near) * clear }
      if (ring) { ring.visible = floor && !home; ring.position.set(p.x, 0.014, p.z); ring.material.opacity = 0.35 + 0.5 * near }
    },
    dispose() { avatar.dispose(); ring?.geometry.dispose(); ring?.material.dispose() },
  }
}
