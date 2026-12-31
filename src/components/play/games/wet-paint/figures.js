// The people on the cloth, each with a wide roller in front. The roller shows the team:
// its sleeve is hatched or dotted like the paint. Under the feet lies a ring in the same
// pattern; the own one is larger and shows how full the tin is.
//
//   const who = makeFigure(look, { inks, env, own, cheap, shadow })
//   who.show({ x, z, turn, speed, team, roll, tin, slip, least }, { dt, time, wins, over })     x, z in the scene
//   who.group, who.hide(), who.dispose()
import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping,
  ShaderMaterial, SRGBColorSpace,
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

function makeRoller(ink, team, env) {
  const group = new Group(), sleeves = new Mesh(new CylinderGeometry(THICK, THICK, 1, 26, 1).rotateZ(Math.PI / 2), new MeshStandardMaterial({ map: sleeve(ink, team), roughness: 0.22, envMap: env }))
  sleeves.position.set(0, THICK, -AHEAD)
  const steel = new MeshStandardMaterial({ color: '#d9dde4', roughness: 0.3, metalness: 0.85, envMap: env }), wood = new MeshStandardMaterial({ color: '#c58f52', roughness: 0.55, envMap: env, envMapIntensity: 0.5 })
  // Two caps with an arm each, a bar behind the sleeve; the bar grows with it.
  const caps = [-1, 1].map((s) => new Mesh(mergeGeometries([new CylinderGeometry(THICK * 0.82, THICK * 0.82, 0.035, 18).rotateZ(Math.PI / 2), new BoxGeometry(0.026, 0.03, 0.22).translate(s * 0.022, 0.05, 0.11).rotateX(-0.35)].map((g) => g.toNonIndexed())), steel))
  const bar = new Mesh(new CylinderGeometry(0.016, 0.016, 1, 8).rotateZ(Math.PI / 2), steel), y = 0.255, z = -AHEAD + 0.185
  bar.position.set(0, y, z)
  // The pole goes from the bar up into the hands.
  const top = [0.01, 1.16, -0.19], long = Math.hypot(top[1] - y, top[2] - z), pole = new Mesh(new CylinderGeometry(0.021, 0.019, long, 10).translate(0, long / 2, 0), wood)
  pole.position.set(0, y, z)
  pole.rotation.x = Math.atan2(top[2] - z, top[1] - y)
  group.add(sleeves, ...caps, bar, pole)
  group.traverse((o) => { o.castShadow = true })
  let wide = 0
  return {
    group,
    turn(by) { sleeves.rotation.x += by },
    width(w) {
      if (Math.abs(w - wide) < 1e-3) return
      wide = w
      sleeves.scale.x = w; sleeves.material.map.repeat.x = w / 0.75
      caps.forEach((c, i) => c.position.set((i ? 1 : -1) * (w / 2 + 0.018), THICK, -AHEAD))
      bar.scale.x = w + 0.08
    },
    dispose() { sleeves.material.map.dispose() },
  }
}

const ring = (ink, team, own) => new ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
  uniforms: { uInk: { value: new Color(ink) }, uTin: { value: 0 }, uLeast: { value: 0.33 }, uTime: { value: 0 }, uTeam: { value: team }, uOwn: { value: own ? 1 : 0 } },
  vertexShader: 'varying vec2 vP; void main() { vP = (uv - 0.5) * 2.2; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vP; uniform vec3 uInk; uniform float uTin, uLeast, uTime, uTeam, uOwn;
    float band(float r, float a, float b) { float e = fwidth(r); return smoothstep(a - e, a + e, r) * (1.0 - smoothstep(b - e, b + e, r)); }
    void main() {
      float r = length(vP), a = atan(vP.x, vP.y) / 6.28318 + 0.5, blob = 0.42 * (1.0 - smoothstep(0.10, 0.52, r));
      float n = uTeam < 0.5 ? 10.0 : 16.0, part = abs(fract(a * n) - 0.5) * 2.0;
      float mark = uTeam < 0.5 ? smoothstep(0.30, 0.36, part) : 1.0 - smoothstep(0.55, 0.62, length(vec2(part * 0.62, (r - 0.66) / 0.075)));
      float team = band(r, 0.59, 0.73) * (uTeam < 0.5 ? mark : 1.0) * (uTeam < 0.5 ? 1.0 : mark);
      vec4 c = vec4(vec3(0.05, 0.04, 0.06), blob);
      c = mix(c, vec4(uInk * 1.15 + 0.02, 1.0), team);
      if (uOwn > 0.5) {
        float all = band(r, 0.80, 0.95), full = step(a, uTin), least = 1.0 - smoothstep(0.004, 0.008, abs(a - uLeast)), can = step(uLeast, uTin);
        vec3 inside = mix(mix(vec3(0.75), uInk * 1.3, can), vec3(1.0, 0.98, 0.92), 0.25 + 0.25 * step(0.999, uTin) * (0.5 + 0.5 * sin(uTime * 7.0)));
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

export default function makeFigure(look, { inks, env, own, cheap, shadow }) {
  const group = new Group(), avatar = makeAvatar(look, { cheap, shadow }), body = new Group()
  body.add(avatar.root)
  group.add(body)
  let team = -1, roller = null, under = null, turn = 0, before = null, slid = 0
  function dress(to) {
    if (roller) { body.remove(roller.group); roller.dispose(); group.remove(under); under.material.dispose(); under.geometry.dispose() }
    team = to
    roller = makeRoller(inks[to], to, env)
    under = new Mesh(new PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2), ring(inks[to], to, own))
    under.position.y = 0.022
    under.renderOrder = own ? 3 : 2
    body.add(roller.group)
    group.add(under)
  }
  return {
    group, avatar,
    hide() { group.visible = false; before = null },
    show(p, { dt, time, wins, over }) {
      if (p.team !== team) dress(p.team)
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
      roller.group.visible = rolls || !!p.slip
      roller.width(p.roll * 2)
      roller.turn(-p.speed * dt / THICK)
      const u = under.material.uniforms
      u.uTin.value = p.tin; u.uLeast.value = p.least; u.uTime.value = time
      under.visible = !over || !wins
    },
    dispose() { roller?.dispose(); avatar.dispose() },
  }
}
