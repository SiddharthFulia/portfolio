// The sandbox: sand with the shade of a tree on it, walls of painted wooden blocks that
// sink when the fence comes near, the fence of planks, and the garden around it.
//
//   const yard = makeYard({ env })
//   yard.lay(state)                          a new yard, when a round begins
//   yard.update(time, dt, state, fence)      fence: how far it moved in, [across, along]
//   yard.on('sink', x, y)  yard.on('grind', speed)
import {
  BoxGeometry, BufferAttribute, CanvasTexture, Color, CylinderGeometry, EquirectangularReflectionMapping, Group, InstancedBufferAttribute,
  InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import game from '../../shared/games/tin-tanks.js'
import makeGrain from '../grain.js'

export const TALLNESS = 0.66 // of a block
const PAINTS = ['#c8564a', '#4f8aa6', '#d9a13c', '#6f9c62', '#a87fb0', '#d98a62']
const MOST = 150
const dice = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647

/** What shines in the tin: a sky with a sun, trees, and the warm sand below. */
export function sky() {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = 512; c.height = 256
  const up = g.createLinearGradient(0, 0, 0, 256)
  for (const [k, color] of [[0, '#7fb4ea'], [0.38, '#cfe6f7'], [0.47, '#f4f2dc'], [0.5, '#6f8f4e'], [0.62, '#b69a68'], [1, '#c9a873']]) up.addColorStop(k, color)
  g.fillStyle = up; g.fillRect(0, 0, 512, 256)
  g.filter = 'blur(3px)'
  const r = dice(31)
  g.fillStyle = '#4c7440'
  for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(r() * 512, 118 + r() * 10, 16 + r() * 18, 8 + r() * 18, 0, 0, 7); g.fill() }
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(210, 46, 17, 0, 7); g.fill()
  for (let i = 0; i < 7; i++) { g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * 512, 26 + r() * 50, 30 + r() * 36, 7 + r() * 7, 0, 0, 7); g.fill() }
  const t = new CanvasTexture(c)
  t.mapping = EquirectangularReflectionMapping
  t.colorSpace = SRGBColorSpace
  return t
}

// The shade of leaves, moving a little: light spots on the ground.
const SHADE = /* glsl */`
  uniform sampler2D uGrain; uniform float uTime;
  float leaves(vec2 m) {
    vec2 sway = vec2(sin(uTime * 0.7 + m.y * 0.3), cos(uTime * 0.5 + m.x * 0.25)) * 0.10;
    float a = texture2D(uGrain, (m + sway) * 0.050).b, b = texture2D(uGrain, (m.yx - sway * 1.7) * 0.083 + 0.3).b, far = texture2D(uGrain, m * 0.014 + 0.63).b;
    return mix(0.50, 1.0, smoothstep(0.40, 0.56, a * 0.6 + b * 0.4 + (far - 0.5) * 0.9 + 0.05));
  }`

function sandMaterial(uniforms, env) {
  const m = new MeshStandardMaterial({ roughness: 0.95, envMap: env, envMapIntensity: 0.35 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = position.xz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vM; uniform vec2 uFence;\n${SHADE}\nvec2 sTilt;`)
      .replace('#include <color_fragment>', `
        { vec4 fine = texture2D(uGrain, vM * 0.9), mid = texture2D(uGrain, vM * 0.21), slow = texture2D(uGrain, vM * 0.05);
          vec3 sand = mix(vec3(0.64, 0.46, 0.25), vec3(0.80, 0.62, 0.38), slow.b * 0.5 + mid.b * 0.5);
          sand *= 0.90 + 0.20 * fine.a; sand *= 1.0 - 0.30 * step(0.965, texture2D(uGrain, vM * 1.7).b * 0.6 + fine.a * 0.5);
          sTilt = (fine.rg - 0.5) * 0.55 + (mid.rg - 0.5) * 0.7;
          // Behind the fence the sand has been raked over.
          float beyond = smoothstep(0.0, 0.10, max(abs(vM.x) - uFence.x, abs(vM.y) - uFence.y)), rake = sin((vM.x + vM.y) * 13.0 + mid.b * 5.0);
          sTilt.x += beyond * rake * 0.35; sand *= 1.0 - beyond * (0.20 + 0.10 * rake);
          diffuseColor.rgb = sand; }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(vec3(sTilt.x, 1.0, sTilt.y)), 0.0)).xyz);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= leaves(vM);')
  }
  return m
}

// The signs on the blocks: sixteen simple ones, white on nothing.
function signs() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), N = 128
  c.width = c.height = N * 4
  g.fillStyle = '#000'; g.fillRect(0, 0, N * 4, N * 4)
  g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 13; g.lineJoin = 'round'
  const path = (points) => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }
  const star = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 17 : 42; return [Math.cos(a) * r, Math.sin(a) * r] })
  const draw = [
    () => { path(star); g.fill() }, () => { g.beginPath(); g.arc(0, 0, 30, 0, 7); g.stroke() }, () => { path([[0, -36], [38, 30], [-38, 30]]); g.stroke() }, () => { g.strokeRect(-28, -28, 56, 56) },
    () => { g.beginPath(); g.moveTo(0, 34); g.bezierCurveTo(-60, -6, -26, -52, 0, -18); g.bezierCurveTo(26, -52, 60, -6, 0, 34); g.fill() },
    () => { g.beginPath(); g.arc(0, 0, 38, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(17, -9, 31, 0, 7); g.fill() },
    ...'ABKMR2357S'.split('').map((letter) => () => { g.font = '900 92px Georgia, "Times New Roman", serif'; g.fillText(letter, 0, 6) }),
  ]
  draw.forEach((d, i) => { g.save(); g.translate((i % 4) * N + N / 2, ((i / 4) | 0) * N + N / 2); d(); g.restore() })
  const t = new CanvasTexture(c)
  t.anisotropy = 4
  return t
}

function blockMaterial(uniforms, env) {
  const m = new MeshStandardMaterial({ roughness: 0.62, envMap: env, envMapIntensity: 0.4 }), map = signs()
  m.map = null
  m.userData.signs = map
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { uSigns: { value: map } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSign; varying vec4 vSign; varying vec3 vAt, vOut; varying vec2 vM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSign = aSign; vAt = position; vOut = normal; vM = (instanceMatrix * vec4(position, 1.0)).xz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vSign; varying vec3 vAt, vOut; varying vec2 vM; uniform sampler2D uSigns;\n${SHADE}`)
      .replace('#include <color_fragment>', `
        { vec3 n = abs(vOut); vec2 q = n.y > 0.6 ? vec2(vAt.x, -vAt.z) : n.x > n.z ? vec2(vAt.z, vAt.y * 1.45) : vec2(vAt.x, vAt.y * 1.45);
          float grain = texture2D(uGrain, vec2(q.x * 0.12, q.y * 0.9) + vSign.xy).b, edge = max(abs(q.x), abs(q.y));
          vec3 wood = mix(vec3(0.66, 0.47, 0.27), vec3(0.84, 0.66, 0.42), grain), paint = vColor.rgb;
          float frame = smoothstep(0.435, 0.425, edge) * smoothstep(0.350, 0.360, edge), sign = 0.0;
          if (n.y > 0.6) { float c = cos(vSign.w), d = sin(vSign.w); vec2 u = mat2(c, -d, d, c) * q / 0.66 + 0.5; if (max(abs(u.x - 0.5), abs(u.y - 0.5)) < 0.5) sign = texture2D(uSigns, (vSign.xy + vec2(u.x, u.y)) * 0.25).r; }
          float worn = 0.80 + 0.25 * texture2D(uGrain, vM * 0.33 + vAt.y).b;
          diffuseColor.rgb = mix(wood, paint * worn, max(frame, sign) * 0.94);
          diffuseColor.rgb *= 0.72 + 0.28 * smoothstep(-0.33, -0.10, vAt.y); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= mix(1.0, leaves(vM), 0.8);')
  }
  return m
}

const tint = (g, color) => {
  const o = g.index ? g.toNonIndexed() : g, c = new Color(color), n = o.attributes.position.count, out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) out.set([c.r, c.g, c.b], i * 3)
  o.deleteAttribute('uv')
  o.setAttribute('color', new BufferAttribute(out, 3))
  return o
}

// Around the box: a lawn, daisies, and what somebody left lying there.
function garden(uniforms, env) {
  const group = new Group(), m = new MeshStandardMaterial({ roughness: 1 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = position.xz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vM;\n${SHADE}\nvec2 gTilt;`)
      .replace('#include <color_fragment>', `{ vec4 a = texture2D(uGrain, vM * vec2(1.3, 0.55)), b = texture2D(uGrain, vM * 0.11); gTilt = (a.rg - 0.5) * 1.6;
        diffuseColor.rgb = mix(vec3(0.090, 0.185, 0.040), vec3(0.235, 0.370, 0.085), a.b * 0.55 + b.b * 0.55) * (0.75 + 0.5 * a.a); }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(vec3(gTilt.x, 1.0, gTilt.y)), 0.0)).xyz);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= leaves(vM);')
  }
  const lawn = new Mesh(new PlaneGeometry(90, 90).rotateX(-Math.PI / 2), m)
  lawn.position.y = -0.16
  lawn.receiveShadow = true
  group.add(lawn)
  const flower = mergeGeometries([tint(new CylinderGeometry(0.11, 0.05, 0.03, 9), '#fbfaf2'), tint(new SphereGeometry(0.045, 8, 5).translate(0, 0.02, 0), '#f3bd2c')])
  const daisies = new InstancedMesh(flower, new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), 120)
  group.add(daisies)
  const toys = new Mesh(undefined, new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, envMap: env, envMapIntensity: 0.8 }))
  toys.castShadow = toys.receiveShadow = true
  group.add(toys)
  return {
    group,
    lay(W, H) {
      const r = dice(5151), at = new Matrix4(), X = W / 2 + 0.75, Z = H / 2 + 0.75
      for (let i = 0; i < 120; i++) {
        let x, z
        do { x = (r() - 0.5) * (W + 26); z = (r() - 0.5) * (H + 20) } while (Math.abs(x) < X + 0.3 && Math.abs(z) < Z + 0.3)
        const s = 0.8 + r() * 0.8
        daisies.setMatrixAt(i, at.makeScale(s, s, s).setPosition(x, -0.08, z))
      }
      daisies.instanceMatrix.needsUpdate = true
      const list = [], add = (g, color, x, z, turn = 0) => list.push(tint(g.rotateY(turn).translate(x, -0.16, z), color))
      // A bucket and spade, a ball, a watering can.
      add(new CylinderGeometry(0.62, 0.46, 0.95, 26, 1, true).translate(0, 0.475, 0), '#d8453a', -X - 1.7, -Z * 0.45); add(new CylinderGeometry(0.46, 0.46, 0.04, 26).translate(0, 0.05, 0), '#a83128', -X - 1.7, -Z * 0.45)
      add(new TorusGeometry(0.62, 0.035, 8, 30).rotateX(Math.PI / 2).translate(0, 0.95, 0), '#f3e9d2', -X - 1.7, -Z * 0.45); add(new CylinderGeometry(0.585, 0.585, 0.03, 26).translate(0, 0.82, 0), '#d6b27c', -X - 1.7, -Z * 0.45)
      add(new BoxGeometry(1.0, 0.08, 0.1).translate(0.4, 0.06, 0), '#3f7fae', -X - 1.4, Z * 0.35, 0.7); add(new RoundedBoxGeometry(0.55, 0.06, 0.42, 2, 0.03).translate(-0.35, 0.06, 0), '#3f7fae', -X - 1.4, Z * 0.35, 0.7)
      for (const [k, color] of [['#e8c13b', 0], ['#e9e4da', 1], ['#d8453a', 2], ['#e9e4da', 3], ['#3f7fae', 4], ['#e9e4da', 5]]) add(new SphereGeometry(0.72, 8, 20, (color * Math.PI) / 3, Math.PI / 3).rotateZ(0.5).rotateX(0.3).translate(0, 0.72, 0), k, X + 1.9, Z * 0.5)
      add(new CylinderGeometry(0.5, 0.56, 0.9, 22).translate(0, 0.45, 0), '#5d8f7b', X + 1.8, -Z * 0.55); add(new CylinderGeometry(0.06, 0.09, 1.2, 12).rotateZ(-0.9).translate(-0.85, 0.65, 0), '#5d8f7b', X + 1.8, -Z * 0.55, 0.5); add(new TorusGeometry(0.34, 0.04, 8, 22, Math.PI).translate(0, 0.9, 0), '#4c7867', X + 1.8, -Z * 0.55, 0.5)
      toys.geometry?.dispose()
      toys.geometry = mergeGeometries(list)
    },
  }
}

export default function makeYard({ env }) {
  const group = new Group(), uniforms = { uGrain: { value: makeGrain() }, uTime: { value: 0 }, uFence: { value: new Vector2(9, 9) } }
  const sand = new Mesh(undefined, sandMaterial(uniforms, env)), round = garden(uniforms, env)
  sand.receiveShadow = true
  const cube = new RoundedBoxGeometry(0.985, TALLNESS, 0.985, 3, 0.06), sign = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4)
  cube.setAttribute('aSign', sign)
  const blocks = new InstancedMesh(cube, blockMaterial(uniforms, env), MOST)
  for (let i = 0; i < MOST; i++) blocks.setColorAt(i, new Color(PAINTS[0])) // the shader asks for the colours before the first round is laid
  blocks.castShadow = blocks.receiveShadow = true
  blocks.frustumCulled = false
  const wood = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMap: env, envMapIntensity: 0.35 })
  const frame = new Mesh(undefined, wood), planks = [0, 1, 2, 3].map(() => new Mesh(undefined, wood))
  for (const m of [frame, ...planks]) { m.castShadow = m.receiveShadow = true; group.add(m) }
  group.add(sand, round.group, blocks)
  const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), one = new Vector3(1, 1, 1), color = new Color(), Y = new Vector3(0, 1, 0)
  let list = [], W = 0, H = 0, was = 0

  // A board of the moving fence: striped like a barrier, on short feet.
  const board = (long) => {
    const parts = [], n = Math.max(2, Math.round(long / 0.7))
    for (let i = 0; i < n; i++) parts.push(tint(new BoxGeometry(long / n, 0.30, 0.10).translate((i + 0.5) * (long / n) - long / 2, 0.27, 0), i % 2 ? '#f0e6d0' : '#d4563c'))
    parts.push(tint(new BoxGeometry(long, 0.05, 0.16).translate(0, 0.445, 0), '#b98a55'), tint(new CylinderGeometry(0.17, 0.30, 0.16, 5, 1).scale(long / 0.6, 1, 0.9).translate(0, 0.03, 0), '#c9a56c'))
    return mergeGeometries(parts)
  }

  const yard = {
    group,
    on: null,
    lay(s) {
      if (W !== s.W || H !== s.H) {
        W = s.W; H = s.H
        for (const o of [sand, frame, ...planks]) o.geometry?.dispose()
        sand.geometry = new PlaneGeometry(W + 1.2, H + 1.2).rotateX(-Math.PI / 2)
        const side = (long, x, z, turn) => tint(new RoundedBoxGeometry(long, 0.42, 0.34, 2, 0.05).rotateY(turn).translate(x, 0.02, z), '#a9794a'), cap = (long, x, z, turn) => tint(new RoundedBoxGeometry(long, 0.09, 0.52, 2, 0.03).rotateY(turn).translate(x, 0.27, z), '#c79560')
        const X = W / 2 + 0.62, Z = H / 2 + 0.62
        frame.geometry = mergeGeometries([side(W + 1.5, 0, -Z, 0), side(W + 1.5, 0, Z, 0), side(H + 1.5, -X, 0, Math.PI / 2), side(H + 1.5, X, 0, Math.PI / 2), cap(W + 1.8, 0, -Z, 0), cap(W + 1.8, 0, Z, 0), cap(H + 1.4, -X, 0, Math.PI / 2), cap(H + 1.4, X, 0, Math.PI / 2)])
        planks.forEach((o, i) => { o.geometry = board((i < 2 ? W : H) + 0.12); o.rotation.y = i < 2 ? 0 : Math.PI / 2 })
        round.lay(W, H)
      }
      list = []
      const r = dice(100 + s.round * 77 + s.rows.reduce((n, v) => n + (v % 9973), 0))
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((s.rows[y] >> x) & 1 && list.length < MOST) list.push({ x, y, down: 0, up: -0.15 * r(), turn: (Math.floor(r() * 4) * Math.PI) / 2, off: (r() - 0.5) * 0.05 })
      list.forEach((b, i) => {
        const n = Math.floor(r() * 16)
        sign.setXYZW(i, n % 4, 3 - ((n / 4) | 0), 0, (r() - 0.5) * 0.16)
        blocks.setColorAt(i, color.set(PAINTS[Math.floor(r() * PAINTS.length)]))
      })
      sign.needsUpdate = true
      if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true
      blocks.count = list.length
      was = 0
    },
    update(time, dt, s, f) {
      uniforms.uTime.value = time
      uniforms.uFence.value.set(W / 2 - f[0], H / 2 - f[1])
      let moved = false
      list.forEach((b, i) => {
        // They rise out of the sand when a round begins, and sink before the fence comes.
        const stands = b.down || !game.solid(s, b.x + 0.5, b.y + 0.5, f) ? 0 : 1
        if (!stands && !b.down) { b.down = 1; yard.on?.('sink', b.x + 0.5, b.y + 0.5) }
        const to = stands ? 1 : 0
        if (b.up !== to || b.fresh !== false) {
          b.up = to > b.up ? Math.min(to, b.up + dt * 2.6) : Math.max(to, b.up - dt * 2.2)
          b.fresh = b.up !== to
          const k = Math.max(0, b.up), h = k * k * (3 - 2 * k)
          m.compose(p.set(b.x + 0.5 - W / 2, TALLNESS / 2 - (1 - h) * (TALLNESS + 0.06), H / 2 - b.y - 0.5), q.setFromAxisAngle(Y, b.off * (2 - h)), one)
          blocks.setMatrixAt(i, m)
          moved = true
        }
      })
      if (moved) blocks.instanceMatrix.needsUpdate = true
      const [fx, fy] = f, thick = 0.06
      planks[0].position.set(0, 0, H / 2 - fy + thick); planks[1].position.set(0, 0, -H / 2 + fy - thick)
      planks[2].position.set(-W / 2 + fx - thick, 0, 0); planks[3].position.set(W / 2 - fx + thick, 0, 0)
      for (let i = 0; i < 4; i++) planks[i].scale.x = i < 2 ? (W - 2 * fx + 0.12) / (W + 0.12) : (H - 2 * fy + 0.12) / (H + 0.12)
      const speed = dt > 0 ? (fx - was) / dt : 0
      was = fx
      yard.on?.('grind', speed)
    },
    dispose() { blocks.material.userData.signs.dispose() },
  }
  return yard
}
