// The tiles: whole, cracking, falling, and on their way back. All of one shape are one
// mesh; the cracks are drawn by the shader and grow until the tile lets go.
//
//   const tiles = makeTiles(name, floor)      floor: floorOf() of the rules
//   tiles.update(mine, others, dt)            each { s, step, x, z }: a state of the rules, its step with parts of
//                                             one, and for mine where the own figure is; mine may be null
//
// The own figure is shown ahead of the server and the others behind it, a quarter of a
// second apart on a slow line. So every tile has the time of whoever is near it: the floor
// falls under my feet when I fall, and under theirs when they do.
//   tiles.group, tiles.fade(level, 0..1)      a level above the player gets out of sight
//   tiles.on = (kind, i, x, z) => {}          'crack', 'fall', 'back'
import {
  BoxGeometry, BufferAttribute, Color, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4,
  MeshStandardMaterial, Quaternion, Shape, Vector2, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import game, { WHOLE, CRACKING, GONE, RETURNS, turned } from '../../shared/games/thin-floor.js'

const { SLOT, CRACK, HUB, WIDE, GAP } = game.look
const TAU = Math.PI * 2, GRAVITY = 15, NEAR = 2.6
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }

function paint(geometry, color) {
  const c = new Color(), n = geometry.attributes.position.count, out = new Float32Array(n * 3), p = geometry.attributes.position, q = geometry.attributes.normal
  for (let i = 0; i < n; i++) { c.set(color(p.getX(i), p.getY(i), p.getZ(i), q.getY(i))); out.set([c.r, c.g, c.b], i * 3) }
  geometry.setAttribute('color', new BufferAttribute(out, 3))
  geometry.deleteAttribute('uv')
  return geometry
}

// A box with its upper edges taken off, so that they catch the light.
function plank(w, h, d, edge = 0.03) {
  const shape = new Shape()
  shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(w / 2, h - edge); shape.lineTo(w / 2 - edge, h); shape.lineTo(-w / 2 + edge, h); shape.lineTo(-w / 2, h - edge)
  return new ExtrudeGeometry(shape, { depth: d - 2 * edge, bevelEnabled: true, bevelSize: edge * 0.5, bevelThickness: edge, bevelSegments: 1 }).translate(0, -h, -d / 2 + edge)
}

const SHAPES = {
  // Four planks on two beams, held by nails.
  harbour() {
    const parts = [], tones = ['#c98f56', '#b97f49', '#d39c62', '#c0864e']
    for (let i = 0; i < 4; i++) parts.push(paint(plank(1.45, 0.11, 0.345), (x, y) => (y < -0.1 ? '#6b4427' : tones[i])).translate(0, 0, (i - 1.5) * 0.364))
    for (const x of [-0.5, 0.5]) {
      parts.push(paint(plank(0.17, 0.14, 1.4), () => '#7b5231').translate(x, -0.112, 0))
      for (let i = 0; i < 4; i++) for (const z of [-0.08, 0.08]) parts.push(paint(new BoxGeometry(0.028, 0.012, 0.028).toNonIndexed(), () => '#3d3028').translate(x, 0.004, (i - 1.5) * 0.364 + z))
    }
    return parts
  },
  // A round stone, mossy on top, one metre in radius; every one is scaled to its size.
  orchard() {
    const rim = [[0, -0.62], [0.42, -0.58], [0.72, -0.44], [0.9, -0.26], [0.985, -0.12], [1, -0.06], [0.975, -0.018], [0.93, 0], [0.6, 0.004], [0.3, 0.004], [0, 0.004]]
    const g = new LatheGeometry(rim.map(([r, y]) => new Vector2(r, y)), 36)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), k = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 7 + 2) + (y < -0.1 ? 0.05 * Math.sin(a * 5 + y * 9) : 0)
      if (r > 0.65) p.setXYZ(i, x * k, y, z * k)
    }
    g.computeVertexNormals()
    const moss = new Color('#8fbf5a'), dark = new Color('#5f9442'), stone = new Color('#8b8f8e'), wet = new Color('#4d5a58'), c = new Color()
    return [paint(g, (x, y, z, up) => {
      const r = Math.hypot(x, z)
      if (up > 0.55 && y > -0.05) return c.copy(moss).lerp(dark, 0.2 + 0.25 * r) // the shader grows the moss itself
      return c.copy(stone).lerp(wet, Math.min(1, -y * 1.7))
    })]
  },
}

// One part of a ring: a curved brass plate with a raised edge and a rivet.
function plate(middle, n) {
  const r0 = middle - (WIDE - GAP) / 2, r1 = middle + (WIDE - GAP) / 2, half = TAU / n / 2, cut = 0.035
  const arc = (r, inset, out = []) => { const a = half - (GAP * 0.5 + inset) / r, k = 10; for (let i = 0; i <= k; i++) out.push([r, -a + (2 * a * i) / k]); return out }
  const outline = (inset) => {
    const shape = new Shape(), a = arc(r0 + inset, inset), b = arc(r1 - inset, inset).reverse()
    a.concat(b).forEach(([r, t], i) => { const x = Math.cos(t) * r - middle, y = Math.sin(t) * r; if (i) shape.lineTo(x, y); else shape.moveTo(x, y) })
    return shape
  }
  const turn = (g) => g.rotateX(Math.PI / 2) // shape's y becomes z
  const body = turn(new ExtrudeGeometry(outline(cut), { depth: 0.13, bevelEnabled: true, bevelSize: cut, bevelThickness: cut, bevelSegments: 2 })).translate(0, -cut, 0)
  const parts = [paint(body, (x, y) => (y > -0.03 ? '#d9a85a' : '#8a5f2c'))]
  const inlay = turn(new ExtrudeGeometry(outline(0.2), { depth: 0.004, bevelEnabled: false })).translate(0, 0.012, 0)
  parts.push(paint(inlay, () => '#a8763a'))
  for (const z of [-0.32, 0, 0.32]) parts.push(paint(new LatheGeometry([[0.055, 0], [0.05, 0.022], [0.028, 0.036], [0, 0.04]].map(([r, y]) => new Vector2(r, y)), 10).toNonIndexed(), () => '#f0cd86').translate(0, 0.012, z * (n > 12 ? 1 : 0.8)))
  return parts
}
function hub() {
  const g = new LatheGeometry([[0, -0.2], [HUB - GAP - 0.05, -0.2], [HUB - GAP, -0.16], [HUB - GAP, -0.03], [HUB - GAP - 0.03, 0], [1.28, 0], [1.25, 0.012], [1.05, 0.012], [1.02, 0], [0.4, 0], [0.36, 0.03], [0, 0.036]].map(([r, y]) => new Vector2(r, y)), 48)
  return [paint(g, (x, y, z) => { const r = Math.hypot(x, z); return r < 0.38 ? '#c23b3b' : r > 1.035 && r < 1.265 ? '#f0cd86' : y < -0.03 ? '#8a5f2c' : '#c9964a' })]
}

const LOOKS = {
  harbour: { crack: '#1d120a', glow: '#000000', rough: 0.78, metal: 0 },
  orchard: { crack: '#1e2418', glow: '#000000', rough: 0.92, metal: 0 },
  clockwork: { crack: '#1a0d04', glow: '#ff7a1f', rough: 0.38, metal: 0.72 },
}

// Moss for the top of a stone: thick and thin places, worn away at the edge, here and there a small flower.
const MOSS = /* glsl */`
        float soft(vec2 p) { vec2 c = floor(p), f = p - c; f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(c).x, dice(c + vec2(1.0, 0.0)).x, f.x), mix(dice(c + vec2(0.0, 1.0)).x, dice(c + 1.0).x, f.x), f.y); }
        vec3 moss(vec3 at, float own, vec3 color) {
          if (at.y < -0.05) return color;
          vec2 q = at.xz + own * 23.0; float r = length(at.xz), n = 0.5 * soft(q * 2.6) + 0.3 * soft(q * 7.0) + 0.2 * soft(q * 21.0);
          vec3 c = color * mix(0.62, 1.28, smoothstep(0.28, 0.72, n));
          c = mix(c, vec3(0.27, 0.29, 0.27), smoothstep(0.80, 0.97, r + 0.22 * (n - 0.5)) * 0.8);
          vec2 g = q * 2.3, cell = floor(g), who = dice(cell + 7.0); float d = length(g - cell - 0.25 - 0.5 * who);
          if (who.x > 0.74 && r < 0.78) c = mix(mix(c, who.y > 0.5 ? vec3(0.95, 0.90, 0.86) : vec3(0.93, 0.62, 0.72), smoothstep(0.105, 0.075, d)), vec3(0.95, 0.66, 0.12), smoothstep(0.045, 0.030, d));
          return c;
        }`

// aState: how far cracked, a number of its own, how young, how near the end
function material(name) {
  const look = LOOKS[name], m = new MeshStandardMaterial({ vertexColors: true, roughness: look.rough, metalness: look.metal, transparent: false })
  const crack = { value: new Color(look.crack) }, glow = { value: new Color(look.glow) }
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uCrack: crack, uGlow: glow })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aState; varying vec4 vState; varying vec3 vSpot;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvState = aState; vSpot = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vState; varying vec3 vSpot; uniform vec3 uCrack, uGlow;
        vec2 dice(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
        // How far it is to the border between two cells: the borders are the cracks.
        float border(vec2 p) {
          vec2 c = floor(p), f = p - c, near, to; float least = 9.0, edge = 9.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), r = g + dice(c + g) * 0.86 - f; float d = dot(r, r); if (d < least) { least = d; near = g; to = r; } }
          for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = near + vec2(float(x), float(y)), r = g + dice(c + g) * 0.86 - f; if (dot(to - r, to - r) > 1e-5) edge = min(edge, dot(0.5 * (to + r), normalize(r - to))); }
          return edge;
        }
        float broken;
        ${name === 'orchard' ? MOSS : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        broken = 0.0;
        ${name === 'orchard' ? 'diffuseColor.rgb = moss(vSpot, vState.y, diffuseColor.rgb);' : ''}
        if (vState.x > 0.001) {
          vec2 q = vSpot.xz * 1.9 + vState.y * 37.0;
          q += 0.10 * vec2(sin(q.y * 5.0), cos(q.x * 6.0));
          float e = border(q), wide = 0.012 + 0.055 * vState.x * vState.x, from = length(vSpot.xz) / 1.15;
          float open = smoothstep(from - 0.12, from + 0.12, vState.x * 1.55);
          broken = open * (1.0 - smoothstep(wide * 0.45, wide, e));
          diffuseColor.rgb *= 1.0 - 0.34 * vState.x;
          diffuseColor.rgb = mix(diffuseColor.rgb, uCrack, broken);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 1.10, 1.02) + 0.05, vState.z);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += uGlow * broken * (0.5 + 2.2 * vState.x);`)
  }
  m.customProgramCacheKey = () => `tile ${name}`
  return m
}

export default function makeTiles(name, floor) {
  const group = new Group(), meshes = [], place = [], levels = floor.levels.map(() => [])
  const add = (parts, list, level, into = group) => {
    const geometry = parts.length > 1 ? mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g))) : parts[0], mesh = new InstancedMesh(geometry, material(name), list.length)
    geometry.setAttribute('aState', new InstancedBufferAttribute(new Float32Array(list.length * 4), 4))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    list.forEach((i, n) => { place[i] = { mesh, n }; geometry.attributes.aState.setXYZW(n, 0, hash(i + 1), 0, 0); mesh.setColorAt(n, new Color().setScalar(0.9 + 0.2 * hash(i + 50)).multiply(new Color(level ? '#9fc4cf' : '#ffffff'))) })
    into.add(mesh)
    meshes.push(mesh)
    levels[level].push(mesh)
    return mesh
  }
  const every = floor.tiles.map((_, i) => i), rings = []
  if (floor.turns) {
    add(hub(), [0], 0)
    floor.turns.first.forEach((first, ring) => {
      const turning = new Group(), n = floor.turns.many[ring]
      group.add(turning)
      rings.push(turning)
      add(plate(floor.tiles[first].middle, n), Array.from({ length: n }, (_, k) => first + k), 0, turning)
    })
  } else floor.levels.forEach((_, level) => add(SHAPES[name](), every.filter((i) => floor.tiles[i].level === level), level))

  const spin = new Quaternion(), tilt = new Quaternion(), axis = new Vector3(), at = new Vector3(), big = new Vector3(), m = new Matrix4(), UP = new Vector3(0, 1, 0)
  const all = floor.tiles.map((t, i) => ({
    kind: -1, age: 0, still: false,
    x: t.ring >= 0 ? Math.cos(t.angle) * t.middle : t.x, z: t.ring >= 0 ? Math.sin(t.angle) * t.middle : t.z, y: floor.levels[t.level],
    turn: t.ring >= 0 ? -t.angle : t.half ? ((Math.round(t.x / 1.5) + Math.round(t.z / 1.5)) & 1 ? Math.PI / 2 : 0) : hash(i) * TAU,
    size: t.half || t.ring !== undefined ? 1 : t.r, away: Math.hypot(t.x, t.z) || t.middle || 0, lean: [hash(i + 7) - 0.5, hash(i + 9) - 0.5], heavy: 0, press: 0, speed: 0,
  }))
  let round = -1, born = 0

  // How far a tile is on its way: whole, cracking, gone, and once more if it grew back.
  const far = (s, i) => (s.tile[i] === WHOLE ? 0 : s.tile[i] === CRACKING ? 1 : 2) + (s.grown?.[i] ? 3 : 0)
  function timeOf(t, i, mine, others) {
    if (!mine || mine.s.round !== others.s.round) return mine || others
    const tile = floor.tiles[i], a = tile.ring >= 0 ? tile.angle + turned(floor, tile.ring, mine.step) : 0
    const x = tile.ring >= 0 ? Math.cos(a) * tile.middle : t.x, z = tile.ring >= 0 ? Math.sin(a) * tile.middle : t.z, d = Math.hypot(x - mine.x, z - mine.z)
    const ahead = far(mine.s, i), behind = far(others.s, i)
    if (ahead <= behind) return d < NEAR ? mine : others
    // Only foreseen so far. If I did it, it holds; if it would be somebody else, one waits for them.
    if (d < NEAR && (ahead - behind > 1 || mine.s.tile[i] !== CRACKING || (CRACK * SLOT - (mine.s.when[i] * SLOT - mine.step)) * 0.042 + 1.35 > d)) return mine
    return t.kind >= 0 && t.ahead === ahead && t.waits > 0 ? mine : others
  }

  const tiles = {
    group,
    on: null,
    /** Somebody lands on a tile or walks over it: it gives way a little. */
    press(i, how) { if (all[i]) { all[i].speed -= how; all[i].still = false } },
    fade(level, k) {
      for (const mesh of levels[level]) {
        mesh.visible = k > 0.02
        const clear = k < 0.98
        if (mesh.material.transparent !== clear) { mesh.material.transparent = clear; mesh.material.depthWrite = !clear; mesh.material.needsUpdate = true }
        mesh.material.opacity = k
        mesh.castShadow = k > 0.5
      }
    },
    update(mine, others, dt) {
      const first = mine || others
      if (first.s.round !== round) { round = first.s.round; born = 0; all.forEach((t) => { t.kind = -1; t.still = false; t.age = 0; t.ahead = 0; t.waits = 0 }) }
      born += dt
      rings.forEach((g, ring) => { g.rotation.y = -turned(floor, ring, first.step) })
      const touched = new Set()
      all.forEach((t, i) => {
        const { s, step } = timeOf(t, i, mine, others), kind = s.tile[i]
        if (kind !== t.kind) {
          const fresh = t.kind < 0
          if (!fresh) {
            if (kind === CRACKING) tiles.on?.('crack', i, t.x, t.z)
            else if (kind >= GONE && t.kind < GONE) tiles.on?.('fall', i, t.x, t.z)
            else if (kind === WHOLE && t.kind === RETURNS) tiles.on?.('back', i, t.x, t.z)
          }
          t.rises = !fresh && kind === WHOLE && t.kind === GONE // the one the winner gets back
          if (kind >= GONE && fresh) t.age = 9
          else if (!(kind === GONE && t.kind === RETURNS)) t.age = 0
          t.kind = kind
          t.still = false
        }
        const way = far(s, i)
        if (way > (t.ahead ?? 0) || t.waits <= 0) { t.waits = way > (t.ahead ?? 0) ? 0.5 : 0; t.ahead = way }
        t.waits -= dt
        if (t.still) return
        t.age += dt
        const left = s.when[i] * SLOT - step
        let y = t.y, size = t.size, crack = 0, shakeX = 0, shakeZ = 0, lean = 0, young = s.grown?.[i] ? 1 : 0
        // At the start of a round they come up from below, the middle first.
        const up = smooth((born - 0.1 - t.away * 0.055) / 0.5)
        if (up < 1) { y -= (1 - up) * 3; size *= 0.4 + 0.6 * up }
        t.speed += (-t.press * 190 - t.speed * 13) * dt
        t.press += t.speed * dt
        y += t.press
        if (t.rises) { const k = smooth(t.age / 0.35); y -= (1 - k) * 1.4; size *= k; if (k === 1) t.rises = false } else if (kind === CRACKING) {
          crack = Math.min(1, Math.max(0.04, 1 - left / (CRACK * SLOT)))
          const much = 0.004 + 0.026 * crack ** 3, w = step * 0.55 + i * 3
          shakeX = Math.sin(w * 1.7) * much; shakeZ = Math.cos(w * 1.3) * much
          y -= 0.05 * crack ** 2
          lean = 0.025 * crack ** 2
        } else if (kind >= GONE) {
          crack = 1
          y -= 0.05 + 0.5 * GRAVITY * t.age * t.age
          lean = 0.025 + t.age * 1.1
          if (kind === RETURNS && left < 56) { const k = smooth(1 - left / 56); y = t.y - (1 - k) * 1.1; size = t.size * k; crack = 0; lean = 0; young = 1 }
          else if (t.age > 1.5) size = 0
        }
        spin.setFromAxisAngle(UP, t.turn)
        if (lean) { axis.set(t.lean[0], 0, t.lean[1]).normalize(); spin.premultiply(tilt.setFromAxisAngle(axis, lean)) }
        m.compose(at.set(t.x + shakeX, y, t.z + shakeZ), spin, big.setScalar(Math.max(1e-4, size)))
        const { mesh, n } = place[i]
        mesh.setMatrixAt(n, m)
        const a = mesh.geometry.attributes.aState
        a.setX(n, crack); a.setZ(n, young)
        touched.add(mesh)
        t.still = up >= 1 && ((kind === WHOLE && !t.rises && Math.abs(t.press) + Math.abs(t.speed) < 1e-3) || (kind === GONE && t.age > 1.5))
      })
      for (const mesh of touched) { mesh.instanceMatrix.needsUpdate = true; mesh.geometry.attributes.aState.needsUpdate = true }
    },
  }
  return tiles
}
