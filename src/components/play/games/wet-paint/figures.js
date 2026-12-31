// The people on the cloth, each with a wide roller in front. The roller shows the team:
// its sleeve is hatched or dotted like the paint. Under the feet lies a ring in the same
// pattern; the own one is larger and shows how full the tin is.
//
//   const gear = makeGear({ inks, env, many })     the rollers and rings of everybody, a handful of draw calls for all
//   const who = makeFigure(look, { gear, own, cheap, shadow })
//   gear.begin(time, least), who.show(…) for each, the own one last, gear.end()     every frame
//   who.show({ x, z, turn, speed, team, roll, tin, slip }, { dt, wins, over })     x, z in the scene
//   who.group, who.hide(), who.dispose(), gear.group
import {
  BoxGeometry, BufferAttribute, CanvasTexture, Color, CylinderGeometry, DataTexture, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial,
  PlaneGeometry, RepeatWrapping, ShaderMaterial, SRGBColorSpace,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import makeAvatar from '../../characters/avatar.js'

const AHEAD = 0.56, THICK = 0.115
const HANDS = [[-0.035, 0.80, -0.29], [0.035, 1.01, -0.235]]

// The sleeve: a hatched one and a dotted one.
function sleeve(ink, team) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), base = new Color(ink)
  c.width = 256; c.height = 128
  g.fillStyle = ink; g.fillRect(0, 0, 256, 128)
  g.fillStyle = g.strokeStyle = `#${(team ? base.clone().lerp(new Color('#ffffff'), 0.42) : base.clone().multiplyScalar(0.55)).getHexString()}`
  if (team) for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 16, 7, 0, 7); g.fill() }
  else { g.lineWidth = 13; for (let x = -128; x < 256; x += 42.67) { g.beginPath(); g.moveTo(x, 136); g.lineTo(x + 144, -8); g.stroke() } }
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.colorSpace = SRGBColorSpace
  return t
}

// Everything but the sleeve in one piece: two caps with an arm each, a bar behind the
// sleeve, and the pole from the bar up into the hands. The corners of steel look into the
// left half of the material's little pictures, those of wood into the right one.
function frameOf(wide) {
  const y = 0.255, z = -AHEAD + 0.185, top = [0.01, 1.16, -0.19], long = Math.hypot(top[1] - y, top[2] - z)
  const of = (g, wood = 0) => { const n = g.attributes.position.count, uv = new Float32Array(n * 2).fill(0.5); for (let i = 0; i < n; i++) uv[i * 2] = wood ? 0.75 : 0.25; g.setAttribute('uv', new BufferAttribute(uv, 2)); return g }
  const caps = [-1, 1].flatMap((s) => [
    new CylinderGeometry(THICK * 0.82, THICK * 0.82, 0.035, 18).rotateZ(Math.PI / 2), new BoxGeometry(0.026, 0.03, 0.22).translate(s * 0.022, 0.05, 0.11).rotateX(-0.35),
  ].map((g) => of(g.translate(s * (wide / 2 + 0.018), THICK, -AHEAD))))
  const bar = new CylinderGeometry(0.016, 0.016, wide + 0.08, 8).rotateZ(Math.PI / 2).translate(0, y, z)
  const pole = new CylinderGeometry(0.021, 0.019, long, 10).translate(0, long / 2, 0).rotateX(Math.atan2(top[2] - z, top[1] - y)).translate(0, y, z)
  return mergeGeometries([...caps, of(bar), of(pole, 1)])
}
function pair(steel, wood, colors) {
  const t = new DataTexture(new Uint8Array([...steel, 255, ...wood, 255]), 2, 1)
  if (colors) t.colorSpace = SRGBColorSpace
  t.needsUpdate = true
  return t
}

export function makeGear({ inks, env, many }) {
  const group = new Group(), at = new Matrix4(), still = pair([255, 77, 217], [255, 140, 0]) // roughness in green, metal in blue
  const frames = new MeshStandardMaterial({ map: pair([217, 221, 228], [197, 143, 82], true), roughnessMap: still, metalnessMap: still, roughness: 1, metalness: 1, envMap: env })
  const all = (geometry, material, shadow) => { const m = new InstancedMesh(geometry, material, many); m.castShadow = shadow; m.frustumCulled = false; m.count = 0; group.add(m); return m }
  const teams = inks.map((ink, team) => ({
    wide: 0, frame: null,
    sleeve: all(new CylinderGeometry(THICK, THICK, 1, 26, 1).rotateZ(Math.PI / 2), new MeshStandardMaterial({ map: sleeve(ink, team), roughness: 0.22, envMap: env }), true),
  }))
  const marks = new InstancedBufferAttribute(new Float32Array(many * 3), 3), flat = new PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2).translate(0, 0.022, 0)
  flat.setAttribute('aMark', marks)
  const rings = all(flat, ring(inks), false)
  rings.renderOrder = 2
  return {
    group,
    begin(time, least) {
      for (const t of teams) { t.sleeve.count = 0; if (t.frame) t.frame.count = 0 }
      rings.count = 0
      rings.material.uniforms.uTime.value = time
      rings.material.uniforms.uLeast.value = least
    },
    /** A roller in the hands of who stands like this, turned by so much. */
    roller(team, matrix, wide, turned) {
      const t = teams[team]
      if (Math.abs(wide - t.wide) > 1e-3) { // everybody in a team has the same one
        t.wide = wide
        t.sleeve.material.map.repeat.x = wide / 0.75
        t.frame?.geometry.dispose()
        if (t.frame) t.frame.geometry = frameOf(wide); else t.frame = all(frameOf(wide), frames, true)
      }
      t.frame.setMatrixAt(t.frame.count++, matrix)
      const c = Math.cos(turned), s = Math.sin(turned)
      at.set(wide, 0, 0, 0, 0, c, -s, THICK, 0, s, c, -AHEAD, 0, 0, 0, 1).premultiply(matrix)
      t.sleeve.setMatrixAt(t.sleeve.count++, at)
    },
    ring(team, matrix, tin, own) {
      marks.setXYZ(rings.count, team, tin, own ? 1 : 0)
      rings.setMatrixAt(rings.count++, matrix)
    },
    end() {
      for (const t of teams) for (const m of [t.sleeve, t.frame]) if (m) m.instanceMatrix.needsUpdate = true
      rings.instanceMatrix.needsUpdate = marks.needsUpdate = true
    },
  }
}

const ring = (inks) => new ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
  uniforms: { uInks: { value: inks.map((c) => new Color(c)) }, uLeast: { value: 0.33 }, uTime: { value: 0 } },
  vertexShader: 'attribute vec3 aMark; varying vec2 vP; varying vec3 vMark; void main() { vP = (uv - 0.5) * 2.2; vMark = aMark; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vP; varying vec3 vMark; uniform vec3 uInks[2]; uniform float uLeast, uTime;
    float band(float r, float a, float b) { float e = fwidth(r); return smoothstep(a - e, a + e, r) * (1.0 - smoothstep(b - e, b + e, r)); }
    void main() {
      float side = vMark.x, tin = vMark.y; vec3 ink = side < 0.5 ? uInks[0] : uInks[1];
      float r = length(vP), a = atan(vP.x, vP.y) / 6.28318 + 0.5, blob = 0.42 * (1.0 - smoothstep(0.10, 0.52, r));
      float n = side < 0.5 ? 10.0 : 16.0, part = abs(fract(a * n) - 0.5) * 2.0;
      float mark = side < 0.5 ? smoothstep(0.30, 0.36, part) : 1.0 - smoothstep(0.55, 0.62, length(vec2(part * 0.62, (r - 0.66) / 0.075)));
      float team = band(r, 0.59, 0.73) * (side < 0.5 ? mark : 1.0) * (side < 0.5 ? 1.0 : mark);
      vec4 c = vec4(vec3(0.05, 0.04, 0.06), blob);
      c = mix(c, vec4(ink * 1.15 + 0.02, 1.0), team);
      if (vMark.z > 0.5) {
        float all = band(r, 0.80, 0.95), full = step(a, tin), least = 1.0 - smoothstep(0.004, 0.008, abs(a - uLeast)), can = step(uLeast, tin);
        vec3 inside = mix(mix(vec3(0.75), ink * 1.3, can), vec3(1.0, 0.98, 0.92), 0.25 + 0.25 * step(0.999, tin) * (0.5 + 0.5 * sin(uTime * 7.0)));
        c = mix(c, vec4(vec3(0.07, 0.05, 0.08), 0.62), all);
        c = mix(c, vec4(inside, 1.0), band(r, 0.825, 0.925) * full);
        c = mix(c, vec4(1.0), all * least);
        c = mix(c, vec4(1.0, 0.98, 0.92, 0.95), band(r, 0.965, 1.0));
      }
      gl_FragColor = c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

export default function makeFigure(look, { gear, own, cheap, shadow }) {
  const group = new Group(), avatar = makeAvatar(look, { cheap, shadow }), body = new Group()
  body.add(avatar.root)
  group.add(body)
  let turn = 0, before = null, slid = 0, turned = 0
  return {
    group, avatar,
    hide() { group.visible = false; before = null },
    show(p, { dt, wins, over }) {
      group.visible = true
      const last = before ?? p.turn
      turn = before === null ? p.turn : turn + Math.atan2(Math.sin(p.turn - turn), Math.cos(p.turn - turn)) * (1 - Math.exp(-dt * 20))
      const lean = Math.max(-1, Math.min(1, Math.atan2(Math.sin(turn - last), Math.cos(turn - last)) / Math.max(dt, 1e-3) * -0.1)) * Math.min(1, p.speed / 4)
      before = turn
      group.position.set(p.x, 0, p.z)
      // Whoever was hit slides and spins once.
      slid = p.slip ? slid + dt : 0
      body.rotation.y = turn + (p.slip ? Math.sin(Math.min(1, slid / 0.4) * Math.PI) * 0.9 : 0)
      const pose = { move: 'stand', speed: p.speed }, rolls = !(over && wins) && !p.slip
      if (over && wins) pose.move = 'win'
      else if (p.slip) pose.move = 'stumble'
      else if (p.speed > 0.6) { pose.move = 'run'; pose.lean = lean }
      if (rolls) pose.hands = HANDS
      avatar.update(dt, pose)
      turned = (turned - p.speed * dt / THICK) % (Math.PI * 2)
      body.updateWorldMatrix(true, false)
      if (rolls || p.slip) gear.roller(p.team, body.matrixWorld, p.roll * 2, turned)
      if (!over || !wins) gear.ring(p.team, group.matrixWorld, p.tin, own)
    },
    dispose() { avatar.dispose() },
  }
}
