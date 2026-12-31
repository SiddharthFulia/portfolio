// The people who run. What somebody does follows from their numbers: whether they are in
// the air, whether they slide, whether something hit them.
//
//   const who = makeRunner(look, { cheap, shadow, own })
//   who.show({ x, y, z, v, vy, slide, ... }, { dt, waits, home, first, floor, clear, away })
//                 away: metres before the camera
//   who.group, who.height, who.dispose()
//   const spots = makeSpots(n)    the soft shadows under all of them, and the ring under the own one
import { Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import makeAvatar from '../../characters/avatar.js'
import game, { GAP } from '../../shared/games/marigold-mile.js'

const { AIR, FALL, SLIDES } = game.look, UP = (FALL * AIR) / 2, STUMBLES = 0.62
const clamp = (v) => Math.min(1, Math.max(0, v))

/** One mesh for everybody, so that eight runners cost one draw. */
export function makeSpots(n) {
  const flat = new PlaneGeometry(1.14, 1.14).rotateX(-Math.PI / 2), g = new InstancedBufferGeometry(), spot = new InstancedBufferAttribute(new Float32Array(n * 4), 4), ring = new InstancedBufferAttribute(new Float32Array(n), 1)
  g.index = flat.index
  g.setAttribute('position', flat.attributes.position)
  g.setAttribute('aSpot', spot) // x, z, how large, how dark
  g.setAttribute('aRing', ring)
  g.instanceCount = n
  const mesh = new Mesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uGold: { value: new Color('#ffd873').multiplyScalar(1.3) } },
    vertexShader: `attribute vec4 aSpot; attribute float aRing; varying vec2 vP; varying vec3 vLook;
      void main() { vP = position.xz; vLook = vec3(aSpot.zw, aRing); gl_Position = projectionMatrix * viewMatrix * vec4(position.x + aSpot.x, 0.013, position.z + aSpot.y, 1.0); }`,
    fragmentShader: `varying vec2 vP; varying vec3 vLook; uniform vec3 uGold;
      vec3 seen(vec3 c) { gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        return gl_FragColor.rgb; }
      void main() {
        float r = length(vP), e = fwidth(r) * 0.7, dark = vLook.y * (1.0 - smoothstep(0.2, 1.0, r / max(0.01, vLook.x))), ring = vLook.z * smoothstep(0.47 - e, 0.47 + e, r) * (1.0 - smoothstep(0.55 - e, 0.55 + e, r)), a = ring + dark * (1.0 - ring);
        vec3 gold = seen(uGold);
        gl_FragColor = vec4(mix(vec3(0.16, 0.05, 0.09), gold, ring / max(a, 0.001)), a);
      }`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return {
    mesh,
    put(i, x, z, size, dark, light) { spot.setXYZW(i, x, z, size, dark); ring.setX(i, light) },
    done() { spot.needsUpdate = ring.needsUpdate = true },
  }
}

const FAR = 26, BEATS = 0.03 // metres and seconds: further away than that nobody sees whether a leg moves 30 or 60 times a second

export default function makeRunner(look, { cheap, shadow, own, spot }) {
  const group = new Group(), avatar = makeAvatar(look, { cheap, shadow })
  group.add(avatar.root)
  group.visible = false // until somebody says where
  avatar.rim = '#ffd2a0'
  avatar.lamp = own ? 0.5 : 0.36
  let hits = null, hurt = 9, by = 0, lean = 0, wasX = null, body = null, owed = 0

  return {
    group,
    avatar,
    get height() { return avatar.height },
    show(p, { dt, waits, home, first, floor, clear = 1, away = 0 }) {
      if (hits !== null && p.hits !== hits) { hurt = 0; by = p.by }
      hits = p.hits
      hurt += dt
      const { root } = avatar
      const near = clamp(1 - Math.max(0, p.y) / 1.8), under = floor && clear > 0.02
      // Among eight of them one has to find the own figure at once: it stands in a ring.
      spot(p.x, p.z, 0.44 * (0.7 + 0.4 * near), under ? (0.16 + 0.34 * near) * clear : 0, own && under && !home ? 0.35 + 0.5 * near : 0)
      owed += dt
      group.visible = clear > 0.02 && away > -2.5 // the sun is behind the camera: a shadow is no longer than that
      if (!group.visible) { wasX = p.x; owed = 0; return }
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
      if (away < FAR || owed > BEATS) { avatar.update(owed, pose); owed = 0 }
      if (own) return
      // Whoever is between the camera and the own figure is seen through.
      if (!body && avatar.here) root.traverse((o) => { if (o.isSkinnedMesh) { body = o; o.material.alphaHash = true; o.material.needsUpdate = true } })
      if (body) { body.material.opacity = clear; body.castShadow = shadow && clear > 0.6 }
    },
    dispose() { avatar.dispose() },
  }
}
