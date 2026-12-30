// From layers to one mesh per figure, without three.js, so that it can be done
// beside the page (bodies.worker.js): everything a figure wears lies in one
// geometry with colours at its corners, so it costs one draw call. Here are
// also the parts all people have: head, face, hands, shoes, plain clothes.
import { APART, B, bindings, BONES, joints, S } from './joints'
import { ball, block, chain, egg, fewer, limb, melt, onto, ring, side, skinOf, tin } from './solid'

const { abs, cos, exp, max, min, PI, sin, sqrt } = Math
const hypot = (x, y, z = 0) => sqrt(x * x + y * y + z * z)
const tones = new Map()
// '#rrggbb' as the light it stands for
const light = (v) => (v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
export const rgb = (hex) => {
  if (!tones.has(hex)) tones.set(hex, [1, 3, 5].map((i) => light(parseInt(hex.slice(i, i + 2), 16) / 255)))
  return tones.get(hex)
}
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
export const shade = (hex, by) => rgb(hex).map((v) => v * by)
const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// Turns the faces of a net to the side its normals point to.
const outwards = ({ pos, nor, idx }) => {
  let sum = 0
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3]
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]
    sum += (uy * vz - uz * vy) * nor[a] + (uz * vx - ux * vz) * nor[a + 1] + (ux * vy - uy * vx) * nor[a + 2]
  }
  if (sum < 0) for (let t = 0; t < idx.length; t += 3) [idx[t], idx[t + 1]] = [idx[t + 1], idx[t]]
}

export default function makeBuilder(body) {
  const J = joints(body)
  J.round = 0.15
  const bind = bindings(J)
  const pos = [], nor = [], col = [], surf = [], rest = [], bone = [], weight = [], idx = []
  const fields = [], strings = [], loose = []
  let count = BONES.length

  const push = (part, color, rough, glow, skin, weave = 0) => {
    const from = pos.length / 3, tone = typeof color === 'string' ? rgb(color) : Array.isArray(color) ? color : null
    for (let i = 0; i < part.pos.length; i += 3) {
      const [x, y, z] = [part.pos[i], part.pos[i + 1], part.pos[i + 2]]
      pos.push(x, y, z)
      nor.push(part.nor[i], part.nor[i + 1], part.nor[i + 2])
      col.push(...(tone ?? color(x, y, z, part.nor[i], part.nor[i + 1], part.nor[i + 2], i / 3)))
      surf.push(rough, glow, skin)
      rest.push(x, y, z, weave)
    }
    bone.push(...part.bone)
    weight.push(...part.weight)
    for (const i of part.idx) idx.push(i + from)
  }

  const h = {
    J, bind, strings, S, B,
    // One stuff: { shapes, cuts, cell, soft, color, rough = 0.85, glow = 0, skin = 0, weave = 0, ao = true }
    // `weave` is a pattern of look.js, drawn by the graphics card and so always sharp.
    add({ color, rough = 0.85, glow = 0, skin = 0, weave = 0, ao = true, grow, ...layer }) {
      const shapes = layer.shapes.flat(3).map((s) => ({ ...s, bone: typeof s.bone === 'string' ? B[s.bone] : s.bone }))
      const cuts = layer.cuts?.flat(2)
      let part = skinOf({ ...layer, shapes, cuts })
      const paint = typeof color === 'function' ? part.pos.flatMap((x, i) => (i % 3 ? [] : color(x, part.pos[i + 1], part.pos[i + 2], part.nor[i], part.nor[i + 1], part.nor[i + 2]))) : null
      part = fewer(part, max(0.05, (layer.cell ?? 0.022) * 3), skin || weave === 7 ? 0.925 : 0.86, paint) // faces and hairlines stay fine
      if (grow) {
        const C = J.skull, { f, guess } = part
        for (let i = 0; i < part.pos.length; i++) part.pos[i] = C[i % 3] + (part.pos[i] - C[i % 3]) * grow
        const small = (g) => (x, y, z) => g(C[0] + (x - C[0]) / grow, C[1] + (y - C[1]) / grow, C[2] + (z - C[2]) / grow) * grow
        part.f = small(f)
        part.guess = small(guess)
      }
      if (ao) {
        const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
        shapes.forEach(({ box }) => { for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], box[i]); hi[i] = max(hi[i], box[i + 3]) } })
        if (grow) for (let i = 0; i < 3; i++) { lo[i] = J.skull[i] + (lo[i] - J.skull[i]) * grow; hi[i] = J.skull[i] + (hi[i] - J.skull[i]) * grow }
        fields.push({ guess: part.guess, lo, hi, from: pos.length / 3, to: (pos.length + part.pos.length) / 3, off: loose.some((l) => l.bone === shapes[0].bone) })
      }
      push(part, color, rough, glow, skin, weave)
      return part.f
    },
    // A net of points: rows x cols, at(u, v, row, col) → [x, y, z, nx, ny, nz],
    // by(x, y, z, row, col) → [[bone, share], …] or one bone.
    net(rows, cols, at, by, { color, rough = 0.85, glow = 0, skin = 0, weave = 0 } = {}) {
      const part = { pos: [], nor: [], idx: [], bone: [], weight: [] }, paint = []
      for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
        const p = at(c / cols, r / rows, r, c)
        part.pos.push(p[0], p[1], p[2])
        part.nor.push(p[3], p[4], p[5])
        let who = by
        if (typeof by === 'function') who = by(p[0], p[1], p[2], r, c)
        if (!Array.isArray(who)) who = [[who, 1]]
        const sum = who.reduce((a, w) => a + w[1], 0) || 1
        for (let i = 0; i < 4; i++) { const w = who[i]; part.bone.push(w ? (typeof w[0] === 'string' ? B[w[0]] : w[0]) : 0); part.weight.push(w ? w[1] / sum : 0) }
        if (typeof color === 'function') paint.push(color(c / cols, r / rows, r, c))
        if (r < rows && c < cols) {
          const i = r * (cols + 1) + c, j = i + cols + 1
          part.idx.push(i, i + 1, j, i + 1, j + 1, j)
        }
      }
      outwards(part)
      push(part, typeof color === 'function' ? (x, y, z, a, b, c, i) => paint[i] : color, rough, glow, skin, weave)
    },
    // A tube through points [x, y, z, r], with round ends; a flat one with `flat`.
    tube(points, by, { sides = 7, flat = 1, ...look } = {}) {
      const n = points.length
      const dirs = points.map((p, i) => { const a = points[max(0, i - 1)], b = points[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l] })
      // the frame is handed on from point to point, so the tube never twists
      let last = abs(dirs[0][1]) > 0.9 ? [1, 0, 0] : [dirs[0][2], 0, -dirs[0][0]]
      const frames = dirs.map((d) => {
        const k = last[0] * d[0] + last[1] * d[1] + last[2] * d[2], w = last.map((x, i) => x - d[i] * k), l = hypot(...w) || 1
        return (last = w.map((x) => x / l))
      })
      h.net(n + 1, sides, (u, v, r) => {
        const i = max(0, min(n - 1, r - 1)), p = points[i], d = dirs[i], ax = frames[i], end = r === 0 ? -1 : r === n + 1 ? 1 : 0
        const ay = [ax[1] * d[2] - ax[2] * d[1], ax[2] * d[0] - ax[0] * d[2], ax[0] * d[1] - ax[1] * d[0]]
        const c = cos(u * PI * 2), s = sin(u * PI * 2), k = end ? 0.02 : 1
        const nx = ax[0] * c + ay[0] * s, ny = ax[1] * c + ay[1] * s, nz = ax[2] * c + ay[2] * s
        const w = [ax[0] * c + ay[0] * s * flat, ax[1] * c + ay[1] * s * flat, ax[2] * c + ay[2] * s * flat]
        return [p[0] + w[0] * p[3] * k + d[0] * end * p[3] * 0.6, p[1] + w[1] * p[3] * k + d[1] * end * p[3] * 0.6, p[2] + w[2] * p[3] * k + d[2] * end * p[3] * 0.6, end ? d[0] * end : nx, end ? d[1] * end : ny, end ? d[2] * end : nz]
      }, (x, y, z, r, c) => (typeof by === 'function' ? by(max(0, min(n - 1, r - 1)), x, y, z) : by), look)
    },
    // Turned on a lathe round `c`: profile of [radius, height, color?], from the
    // outside of the rim over the top or back in again. Good for brims.
    lathe(by, c, profile, { grow = 1, squash = 1, tilt = 0, cols = 36, bend, color, ...look }) {
      const n = profile.length
      const spot = (r, y, a) => {
        const x = sin(a) * r, z = cos(a) * r * squash, yy = y + (bend ? bend(r, a) : 0)
        return [c[0] + x * grow, c[1] + (yy * cos(tilt) + z * sin(tilt)) * grow, c[2] + (z * cos(tilt) - yy * sin(tilt)) * grow]
      }
      h.net(n - 1, cols, (u, v, r) => {
        const a = u * PI * 2, [ra, y] = profile[r], p = spot(ra, y, a)
        const [r0, y0] = profile[max(0, r - 1)], [r1, y1] = profile[min(n - 1, r + 1)]
        const A = spot(max(ra, 0.004), y, a + 0.02), D = spot(max(ra, 0.004), y, a - 0.02), E = spot(r1, y1, a), F = spot(r0, y0, a)
        const e = [A[0] - D[0], A[1] - D[1], A[2] - D[2]], g = [E[0] - F[0], E[1] - F[1], E[2] - F[2]]
        const N = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = hypot(...N) || 1
        return [...p, N[0] / l, N[1] / l, N[2] / l]
      }, by, { color: (u, v, r) => rgb(profile[r][2] ?? color), ...look })
    },
    // A flat spot of colour on a surface, seen from `from` towards `to`.
    spot(f, from, to, r, by, look) {
      const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], c = onto(f, ...from, ...d), n = [c[3], c[4], c[5]]
      const w = abs(n[1]) > 0.9 ? [1, 0, 0] : [n[2], 0, -n[0]], l = hypot(...w), a = w.map((x) => x / l), b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]
      h.net(2, 14, (u, v) => {
        const g = u * PI * 2, k = v * r, q = [0, 1, 2].map((i) => c[i] + (a[i] * cos(g) + b[i] * sin(g)) * k + n[i] * 0.02), p = onto(f, ...q, -n[0], -n[1], -n[2])
        return [p[0] + p[3] * 0.0016, p[1] + p[4] * 0.0016, p[2] + p[5] * 0.0016, p[3], p[4], p[5]]
      }, by, look)
    },
    // Something that hangs: gives the numbers of its bones.
    string(anchor, points, { stiff = 0.02, wind = 0.85, weight: heavy = 1, thick = 0.02, lively = 1, legs = 0 } = {}) {
      const first = count
      count += points.length - 1
      strings.push({ anchor: B[anchor] ?? anchor, first, points, stiff, wind, weight: heavy, thick, lively, legs })
      for (let i = 0; i < points.length - 1; i++) bind[first + i] = [...points[i], 0, null]
      return points.slice(1).map((_, i) => first + i)
    },
    // Something that comes off in a crash: gives the number of its bone. `at` is
    // its middle, `how` it flies or slips: loose.js.
    loose(anchor, at, how = {}) {
      const bone = count++
      bind[bone] = [...at, 0, null]
      loose.push({ bone, anchor: B[anchor], at, ...how })
      return bone
    },
    // A spot at an arm: out from the body, down along the arm, to the front.
    hand(i, out, along, front, from = J.wr[i]) {
      const o = i ? 1 : -1, s = sin(APART), c = cos(APART)
      return [from[0] + o * (c * out + s * along), from[1] + s * out - c * along, from[2] - front]
    },
    foot: (i, x, y, z) => [J.ank[i][0] + (i ? x : -x), J.ank[i][1] + y, J.ank[i][2] + z],
    // A spot on the head: skullAt() as it is, skull() for cap(), which models
    // hair and hats on a head of normal size and then lets them grow with it.
    skullAt: (x, y, z) => [J.skull[0] + x * J.big, J.skull[1] + y * J.big, J.skull[2] + z * J.big],
    skull: (x, y, z) => [J.skull[0] + x, J.skull[1] + y, J.skull[2] + z],
    cap: (layer) => h.add({ ...layer, grow: J.big }),
    both: (make) => [0, 1].map(make),

    finish() {
      // The distance to the nearest part, for corner i to the parts it does not belong to.
      const near = (x, y, z, i = -1) => {
        let d = 1
        for (const { guess, lo, hi, from, to, off } of fields) {
          if (i >= from && i < to || off && i >= 0) continue // under a hat that can fly off there is a head
          const out = max(lo[0] - x, x - hi[0], lo[1] - y, y - hi[1], lo[2] - z, z - hi[2])
          if (out < d) d = min(d, out > 0.03 ? out : guess(x, y, z) + max(0, out))
        }
        return d
      }
      // What lies deep in another part is never seen: a scalp under the hair, a shirt under the vest.
      const many = pos.length / 3, seen = new Int32Array(many).fill(-1), deep = new Uint8Array(many)
      for (let i = 0; i < many; i++) deep[i] = bone[i * 4] < BONES.length && near(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], i) < -0.013 ? 1 : 0
      const faces = [], keep = []
      for (let t = 0; t < idx.length; t += 3) {
        if (deep[idx[t]] && deep[idx[t + 1]] && deep[idx[t + 2]]) continue
        for (let k = 0; k < 3; k++) {
          const i = idx[t + k]
          if (seen[i] < 0) { seen[i] = keep.length; keep.push(i) }
          faces.push(seen[i])
        }
      }
      const only = (list, size, Kind = Float32Array) => {
        const out = new Kind(keep.length * size)
        keep.forEach((i, n) => { for (let k = 0; k < size; k++) out[n * size + k] = list[i * size + k] })
        return out
      }
      const position = only(pos, 3), normal = only(nor, 3), color = only(col, 3), stuff = only(surf, 3)
      // Soft dark where parts lie close to each other, baked into the colours.
      for (let i = 0; i < position.length; i += 3) {
        const [x, y, z] = [position[i], position[i + 1], position[i + 2]], skin = stuff[i + 2] > 0
        let dark = 0
        for (const [r, k] of [[0.018, 7], [0.045, 3.4], [0.1, 1.5]]) dark += max(0, r - near(x + normal[i] * r, y + normal[i + 1] * r, z + normal[i + 2] * r)) * k
        if (skin) for (const e of J.eye) dark *= 0.4 + 0.6 * smooth(0.045, 0.085, hypot(x - e[0], y - e[1], z - e[2])) // rested eyes
        const lit = 1 - min(0.58, dark)
        // skin stays warm in its own shadow
        color[i] *= lit + (1 - lit) * (skin ? 0.2 : 0.06)
        color[i + 1] *= lit + (1 - lit) * (skin ? 0.03 : 0)
        color[i + 2] *= lit + (1 - lit) * (skin ? 0.02 : 0.06)
      }
      // The corners that stick out farthest of every bone: what a figure lies on (contact.js).
      const tips = [], best = new Map(), ways = Array.from({ length: 90 }, (_, i) => { const y = 1 - ((i + 0.5) / 90) * 2, s = sqrt(1 - y * y), a = i * 2.39996; return [cos(a) * s, y, sin(a) * s] })
      const big = new Set([B.hips, B.belly, B.chest, B.head])
      for (const i of keep) {
        let k = 0
        for (let j = 1; j < 4; j++) if (weight[i * 4 + j] > weight[i * 4 + k]) k = j
        const who = bone[i * 4 + k], step = big.has(who) ? 1 : who < BONES.length || loose.some((l) => l.bone === who) ? 3 : 8
        if (!best.has(who)) best.set(who, ways.map(() => [-1e9, 0]))
        const row = best.get(who)
        for (let w = 0; w < 90; w += step) { const [a, b, c] = ways[w], d = pos[i * 3] * a + pos[i * 3 + 1] * b + pos[i * 3 + 2] * c; if (d > row[w][0]) { row[w][0] = d; row[w][1] = i } }
      }
      const place = new Map([...keep].map((i, n) => [i, n]))
      for (const row of best.values()) for (const i of new Set(row.filter(([d]) => d > -1e8).map(([, i]) => i))) tips.push(place.get(i))
      return {
        tips, position, normal, color, surf: stuff, rest: only(rest, 4), skinIndex: only(bone, 4, Uint8Array), skinWeight: only(weight, 4),
        index: new (keep.length > 65535 ? Uint32Array : Uint16Array)(faces), bind, strings, loose, round: J.round,
      }
    },
  }

  // ── what everybody has ────────────────────────────────────────────
  /** Head and neck. { skin, blush, wide, jaw, chin, nose: [long, thick], ears, cheeks, open: how far the collar shows skin } */
  h.head = ({ skin, blush = 0.5, warm = '#d9553f', wide = 1, jaw = 1, long = 1, chin = 1, nose = [1, 1], ears = 1, cheeks = 1, open = 0, beard, extra = [], cell = 0.0135 }) => {
    const K = h.skullAt
    const [nl, nt] = nose
    const base = rgb(skin), red = mix(base, rgb(warm), 0.42), deep = shade(skin, 0.72), stubble = beard && rgb(beard)
    const face = h.add({
      cell, soft: 0.028, rough: 0.62, skin: 1,
      shapes: [
        egg('head', K(0, 0.012, 0), [0.17 * wide, 0.182, 0.176].map((v) => v * J.big), 0.03),
        egg('head', K(0, -0.07 * long, -0.026), [0.14 * wide * jaw, 0.115 * long, 0.132].map((v) => v * J.big), 0.07),
        ball('head', K(0, -0.142 * long, -0.098), 0.036 * J.big * chin, 0.06),
        h.both((i) => ball('head', K((i ? 1 : -1) * 0.082 * wide, -0.062, -0.094), 0.05 * J.big * cheeks, 0.05)),
        limb('head', K(0, 0.012, -0.156), K(0, -0.042, -0.18 - 0.012 * nl), 0.013 * nt * J.big, 0.0215 * nt * J.big, 0.028),
        h.both((i) => ball('head', K((i ? 1 : -1) * 0.017 * nt, -0.05, -0.17 - 0.006 * nl), 0.0145 * nt * J.big, 0.016)),
        h.both((i) => egg('head', K((i ? 1 : -1) * 0.172 * wide, -0.02, 0.016), [0.016, 0.044 * ears, 0.03 * ears].map((v) => v * J.big), 0.014, [0, (i ? 1 : -1) * 0.45, (i ? -1 : 1) * 0.12])),
        limb('neck', [0, J.neck[1] - 0.03, J.neck[2]], [0, J.head[1] + 0.05, J.head[2] + 0.012], 0.062, 0.056, 0.03),
        open ? egg('chest', [0, J.neck[1] - 0.06, -0.012], [0.1, 0.06, 0.07], 0.04) : [],
        extra,
      ],
      cuts: [
        h.both((i) => egg(0, [J.eye[i][0], J.eye[i][1] + 0.009, J.eye[i][2] - 0.012], [J.eyeSize[0] * 1.08, J.eyeSize[1] * 1.0, J.eyeSize[2] * 1.1], 0.02)),
        h.both((i) => ball(0, K((i ? 1 : -1) * 0.196 * wide, -0.02, 0.002), 0.017 * J.big * ears, 0.012)),
      ],
      color(x, y, z) {
        const u = x / J.big, v = (y - J.skull[1]) / J.big, w = (z - J.skull[2]) / J.big
        let c = base
        const glow = exp(-(((abs(u) - 0.088) / 0.034) ** 2) - ((v + 0.056) / 0.03) ** 2) * (w < -0.05 ? 1 : 0)
        const tip = exp(-((u / 0.026) ** 2) - ((v + 0.046) / 0.024) ** 2) * (w < -0.15 ? 0.55 : 0)
        const ear = smooth(0.15, 0.178, abs(u)) * 0.5
        c = mix(c, red, max(glow, tip, ear) * blush)
        c = mix(c, deep, exp(-(((abs(u) - 0.066) / 0.036) ** 2) - ((v - 0.012) / 0.03) ** 2) * 0.2)
        if (stubble) c = mix(c, stubble, smooth(-0.062, -0.1, v) * smooth(-0.02, -0.06, w) * 0.55 * (1 - 0.7 * exp(-((u / 0.05) ** 2) - ((v + 0.1) / 0.014) ** 2)))
        return c
      },
    })
    h.face_ = face
    return face
  }

  /** Eyes that turn and blink, brows, a mouth. */
  h.face = ({ skin, iris = '#5b3a22', brow = '#2a1d16', thick = 1, lash = '#1c1210', lips = '#a34a3f', lashes = 0, arch = 0.4, wide = 1 }) => {
    const [rx, ry, rz] = J.eyeSize
    const lid = mix(rgb(skin), shade(skin, 0.7), 0.3)
    const colours = { white: rgb('#f4f0ea'), ring_: shade(iris, 0.42), iris: rgb(iris), glint: mix(rgb(iris), rgb('#ffffff'), 0.22), black: rgb('#0c0a0c') }
    for (let i = 0; i < 2; i++) {
      const s = S[i], e = J.eye[i], o = i ? 1 : -1
      const dome = (a, b, r) => (e_) => [e[0] + sin(a) * cos(b) * rx * r * e_, e[1] + sin(a) * sin(b) * ry * r * e_, e[2] - cos(a) * rz * r * e_]
      // from the pupil outwards; doubled rings keep the colours apart
      const rings = [[0, 'black'], [0.2, 'black'], [0.27, 'black'], [0.27, 'glint'], [0.42, 'iris'], [0.53, 'iris'], [0.53, 'ring_'], [0.6, 'ring_'], [0.6, 'white'], [0.9, 'white'], [1.25, 'white'], [1.7, 'white']]
      h.net(rings.length - 1, 20, (u, v, r) => {
        const a = rings[r][0], b = u * PI * 2, lift = a < 0.61 ? 1.035 - a * 0.045 : 1
        return [...dome(a, b, lift)(1), sin(a) * cos(b), sin(a) * sin(b), -cos(a)]
      }, `eye${s}`, { color: (u, v, r) => (rings[r][1] === 'white' ? mix(colours.white, rgb('#b9aeb0'), smooth(0.9, 1.5, rings[r][0])) : colours[rings[r][1]]), rough: 0.16 })
      // the light in the eye
      for (const [px, py, r] of [[-0.24, 0.26, 0.2], [0.2, -0.22, 0.09]]) {
        h.net(2, 10, (u, v) => {
          const a = v * r, b = u * PI * 2, x = px + a * cos(b), y = py + a * sin(b), z = Math.sqrt(max(0, 1 - x * x - y * y))
          return [e[0] + x * rx * 1.05, e[1] + y * ry * 1.05, e[2] - z * rz * 1.05, x, y, -z]
        }, `eye${s}`, { color: '#ffffff', rough: 0.3, glow: 0.9 })
      }
      // lids: half shells that turn about the eye, with a dark edge
      for (const [name, up, out] of [['lid', 1, 1.12], ['low', -1, 1.06]]) {
        h.net(6, 14, (u, v) => {
          const b = u * PI, a = v * PI * 0.5 * up // b: from ear to nose, a: from the edge up
          const x = -cos(b), y = sin(a) * sin(b), z = -cos(a) * sin(b)
          return [e[0] + x * rx * out, e[1] + y * ry * out, e[2] + z * rz * out, x, y, z]
        }, name + s, { color: up > 0 ? lid : skin, rough: 0.62, skin: 1 })
        if (up > 0) {
          const pts = []
          for (let k = 0; k <= 10; k++) { const b = (0.08 + 0.84 * (k / 10)) * PI, t = sin((k / 10) * PI); pts.push([e[0] - cos(b) * rx * 1.13, e[1] + 0.001, e[2] - sin(b) * rz * 1.15, 0.0018 + 0.0032 * t * (1 + lashes * 0.35)]) }
          h.tube(pts, name + s, { color: lash, rough: 0.7, sides: 5 })
          if (lashes) for (const k of [0.1, 0.19, 0.29]) {
            const b = (o > 0 ? 1 - k : k) * PI, x = -cos(b), z = -sin(b)
            h.tube([[e[0] + x * rx * 1.1, e[1] + 0.002, e[2] + z * rz * 1.12, 0.0026], [e[0] + x * rx * 1.42, e[1] + 0.012 * lashes, e[2] + z * rz * 1.4, 0.0008]], name + s, { color: lash, sides: 4 })
          }
        }
      }
      // brow
      const pts = []
      for (let k = 0; k <= 7; k++) {
        const t = k / 7, x = J.brow[i][0] + o * (t - 0.42) * 0.078 * J.big * wide, y = J.brow[i][1] + (sin(PI * (0.24 + 0.6 * t)) - 0.8) * 0.034 * (0.5 + arch) * J.big
        const p = onto(h.face_, x, y, J.skull[2] - 0.3, 0, 0, 1)
        pts.push([p[0], p[1], p[2] - 0.002, (0.0075 * (1 - t * 0.55) + 0.001) * thick * J.big])
      }
      h.tube(pts, `brow${s}`, { color: brow, rough: 0.9, sides: 6 })
    }
    // Eyes squeezed shut, and gritted teeth: two strokes on each lid and a small
    // plate, as small as nothing until they are needed (squeeze, teeth in rig.js).
    for (let i = 0; i < 2; i++) {
      const o = i ? 1 : -1, e = J.eye[i], [rx, ry, rz] = J.eyeSize
      const at = (x, y, r) => [e[0] + o * x * rx, e[1] + y * ry - 0.004, e[2] - rz * 1.2 * sqrt(max(0.05, 1 - (x * x + y * y) * 0.45)) - 0.004, r * J.big]
      for (const up of [1, -1]) h.tube([at(1.08, up * 0.72, 0.004), at(0.5, up * 0.4, 0.0072), at(-0.55, 0, 0.0062)], `pinch${S[i]}`, { color: lash, rough: 0.8, sides: 6 })
    }
    const [gx, gy, gz] = J.grit, bite = rgb('#fbf6ec'), gum = rgb('#3a1417')
    h.net(6, 20, (u, v) => {
      const e = (u - 0.5) * 2, f = (v - 0.5) * 2, k = 1 - 0.34 * abs(e) ** 4
      const x = gx + e * 0.056 * J.big * wide, y = gy + (f * -0.0225 * k - 0.013 * e * e) * J.big
      const p = onto(h.face_, x, y, J.skull[2] - 0.35, 0, 0, 1)
      return [p[0], p[1], min(p[2], gz + 0.02) - 0.011 + 0.006 * (abs(e) ** 6 + f ** 6) / 2, p[3], p[4], p[5]]
    }, 'grit', { color: (u, v, r, c) => (r === 0 || r === 6 || c === 0 || c === 20 || r === 3 ? gum : c % 4 === 2 ? mix(bite, gum, 0.35) : bite), rough: 0.4 })
    // The round mouth of a fright, as small as nothing as well.
    const [rim, deep_, tongue] = [rgb(lips), rgb('#3a1013'), rgb('#a8484a')], hy = gy - 0.008 * J.big
    h.net(5, 18, (u, v, r) => {
      const a = u * PI * 2, k = [1.16, 1.08, 0.96, 0.62, 0.3, 0.001][r], x = gx + sin(a) * k * 0.03 * J.big, y = hy + cos(a) * k * 0.037 * J.big
      const p = onto(h.face_, x, y, J.skull[2] - 0.35, 0, 0, 1)
      return [p[0], p[1], min(p[2], gz + 0.02) - [0.001, 0.0085, 0.0075, 0.0068, 0.0066, 0.0066][r], ...(r ? [0, 0, -1] : [p[3], p[4], p[5]])]
    }, 'howl', { color: (u, v, r) => (r < 2 ? rim : cos(u * PI * 2) < -0.45 && r < 5 && r > 2 ? tongue : deep_), rough: 0.6 })
    // mouth: an opening that is a line while it is closed
    const w = 0.052 * J.big * wide, my = J.lip[0][1]
    const inside = [rgb(lips), rgb('#f3ede4'), rgb('#f3ede4'), rgb('#5c1f22'), rgb('#8e3a3c'), rgb(lips)]
    h.net(5, 14, (u, v, r) => {
      const x = (u - 0.5) * 2, edge = 1 - x * x
      const y = my - 0.006 * edge * J.big - [0, 0.0003, 0.0004, 0.0005, 0.0034, 0.0056][r] * (0.35 + 0.65 * edge)
      const p = onto(h.face_, x * w, y, J.skull[2] - 0.3, 0, 0, 1)
      return [p[0], p[1], p[2] - (r === 0 || r === 5 ? 0.0035 : 0.002), p[3], p[4], p[5]]
    }, (x, y, z, r, c) => {
      const t = (c / 14 - 0.5) * 2, edge = 1 - t * t, drop = [0, 0, 0.34, 0.34, 0.8, 1][r] * edge ** 0.7
      return [['jaw', drop], [t < 0 ? 'lipL' : 'lipR', (1 - drop) * abs(t) ** 1.4], ['head', (1 - drop) * (1 - abs(t) ** 1.4)]]
    }, { color: (u, v, r) => inside[r], rough: 0.5, skin: 0.6 })
  }

  /** Bare hands, or gloves in another colour; the arms up to `sleeve` (0 wrist … 1 elbow). */
  h.hands = ({ skin, size = J.hand, bare = 0, rough = 0.62, isSkin = 1 }) => {
    for (let i = 0; i < 2; i++) {
      const s = S[i], P = (out, along, front) => h.hand(i, out * size, along * size, front * size)
      const fingers = [[-0.0285, 0.05, 0.036, 0.0115], [-0.0095, 0.054, 0.045, 0.0125], [0.0105, 0.054, 0.045, 0.0125], [0.03, 0.05, 0.04, 0.0122]]
      h.add({
        cell: 0.0088, soft: 0.01, rough, skin: isSkin, color: skin,
        shapes: [
          limb(`fore${s}`, h.hand(i, 0, -0.05 - bare * J.fore, 0), h.hand(i, 0, 0, 0), 0.031 + bare * 0.008, 0.027, 0.02),
          limb(`hand${s}`, P(0, 0.004, 0), P(0, 0.02, 0), 0.024 * size, 0.025 * size, 0.02),
          fingers.map(([z, a]) => limb(`hand${s}`, P(0, 0.022, z * 0.72), P(-0.001, a, z), 0.0165 * size, 0.0148 * size, 0.014)),
          fingers.map(([z, a, l, r]) => [limb(`fing${s}`, P(-0.001, a, z), P(-0.006, a + l * 0.55, z * 1.04), r * size * 1.05, r * size, 0.006), limb(`fing${s}`, P(-0.006, a + l * 0.55, z * 1.04), P(-0.015, a + l, z * 1.02), r * size, r * size * 0.84, 0.004)]),
          limb(`hand${s}`, P(-0.006, 0.016, 0.022), P(-0.014, 0.042, 0.044), 0.0165 * size, 0.0138 * size, 0.016),
          limb(`hand${s}`, P(-0.014, 0.042, 0.044), P(-0.019, 0.066, 0.05), 0.0138 * size, 0.0112 * size, 0.004),
        ],
      })
    }
  }

  /** Shoes: { color, sole, lace, high: how far up the shaft goes, trim } */
  h.shoes = ({ color, sole = '#f1ece2', lace, high = 0.02, trim, fat = 1, rough = 0.7 }) => {
    const G = -J.ankle
    for (let i = 0; i < 2; i++) {
      const s = S[i], F = (x, y, z) => h.foot(i, x, y, z)
      h.add({
        cell: 0.0125, soft: 0.02, color, rough,
        shapes: [
          egg(`foot${s}`, F(0, G + 0.04, 0.012), [0.041 * fat, 0.044, 0.052], 0.03),
          limb(`foot${s}`, F(0, G + 0.052, -0.01), F(0.002, G + 0.036, -0.088), 0.04 * fat, 0.036 * fat, 0.03),
          egg(`toe${s}`, F(0.003, G + 0.033, -0.122), [0.046 * fat, 0.033, 0.056], 0.035),
          limb(`foot${s}`, F(0, G + 0.05, 0.004), F(0, high, 0.004), 0.042 * fat, 0.041 + high * 0.08, 0.02),
        ],
        cuts: [side([0, -1, 0], F(0, G + 0.018, 0)), side([0, 1, 0.12], F(0, high, 0))],
      })
      const under = side([0, -1, 0], F(0, G, 0)), over = side([0, 1, 0], F(0, G + 0.024, 0))
      h.add({
        cell: 0.0125, soft: 0.02, color: sole, rough: 0.8,
        shapes: [
          limb(`foot${s}`, F(0, G + 0.012, 0.016), F(0.002, G + 0.012, -0.085), 0.046 * fat, 0.047 * fat, 0.02),
          egg(`toe${s}`, F(0.003, G + 0.012, -0.12), [0.052 * fat, 0.06, 0.064], 0.03),
        ],
        cuts: [{ ...under, k: 0.008 }, { ...over, k: 0.006 }],
      })
      if (lace) for (const [y, z] of [[0.082, -0.036], [0.075, -0.058], [0.068, -0.08]]) {
        h.tube([-1, -0.4, 0.4, 1].map((x) => [...F(x * 0.026, G + y + 0.013 - abs(x) * 0.012, z - 0.004), 0.0042]), `foot${s}`, { color: lace, sides: 5 })
      }
      if (trim) h.add({ cell: 0.011, color: trim, shapes: [ring(`foot${s}`, F(0, high - 0.004, 0.004), 0.04 + high * 0.08, 0.009, 0.01)] })
    }
  }

  /** Trousers down to `to` (0 at the ankle). { color, hip, thigh, knee, hem, belt } */
  h.trousers = ({ color, hip = 1, thigh = 0.076, knee = 0.056, hem = 0.044, to = 0.015, cuff, top = 0.09, flare = 0, extra = [], rough = 0.9 }) => {
    const y0 = J.hips[1]
    h.add({
      cell: 0.02, soft: 0.026, color, rough,
      shapes: [
        egg('hips', [0, y0 - 0.005, 0.006], [0.128 * hip, 0.095, 0.108 * hip], 0.03),
        h.both((i) => egg('hips', [(i ? 1 : -1) * 0.055, y0 - 0.045, 0.045], [0.068 * hip, 0.068, 0.07 * hip], 0.04)),
        h.both((i) => {
          const s = S[i], H = J.hip[i], N = J.knee[i], A = J.ank[i]
          return [
            limb(`leg${s}`, [H[0] * 0.92, H[1] - 0.01, H[2] + 0.004], [N[0], N[1] + 0.01, N[2]], thigh, knee, 0.045),
            ball(`knee${s}`, [N[0], N[1], N[2] - 0.004], knee, 0.008),
            limb(`shin${s}`, [N[0], N[1] - 0.012, N[2]], [N[0], N[1] - 0.09, N[2] + 0.01], knee * 0.99, knee * 0.96 + flare * 0.3, 0.008),
            limb(`shin${s}`, [N[0], N[1] - 0.09, N[2] + 0.008], [A[0], A[1] + to - 0.02, A[2] + 0.004], knee * 0.96 + flare * 0.3, hem + flare, 0.008),
          ]
        }),
        extra,
      ],
      cuts: [h.both((i) => ({ ...side([0, -1, 0], [0, J.ank[i][1] + to, 0]), k: 0.012 })), side([0, 1, 0], [0, y0 + top, 0])].flat(),
    })
    if (cuff) for (let i = 0; i < 2; i++) h.add({ cell: 0.014, color: cuff, shapes: [tin(`shin${S[i]}`, [J.ank[i][0], J.ank[i][1] + to + 0.016, J.ank[i][2] + 0.004], hem + flare + 0.007, 0.022, 0.01)] })
  }

  /** A top with sleeves. `sleeve` 1 to the wrist, 0.4 to the middle of the upper arm. */
  h.top = ({ color, chest = [0.148, 0.13, 0.102], belly = [0.126, 0.13, 0.102], front = 0, hem = 0.02, hemWide = 0, sleeve = 1, arm = [0.054, 0.046, 0.04], collar = 0.07, shoulder = 0.056, rough = 0.88, extra = [], cuts = [], cell = 0.02, weave = 0 }) => {
    const y0 = J.hips[1], ys = J.sh[0][1]
    J.round = max(J.round, max(chest[0], belly[0]) - 0.012)
    const trunk = [
      egg('chest', [0, ys - 0.075, 0.01], chest, 0.05),
      egg('belly', [0, y0 + 0.085, -front * 0.5], [belly[0], belly[1], belly[2] + front * 0.5], 0.07),
      egg('hips', [0, y0 + hem + 0.02, 0.004 - front * 0.2], [belly[0] + 0.006 + hemWide, 0.075, belly[2] + 0.006 + hemWide], 0.06),
      [-1, 1].map((o) => limb('chest', [0, ys + 0.012, 0.01], [o * J.shW * 0.8, ys - 0.01, 0.01], shoulder, shoulder * 0.98, 0.04)),
      limb('neck', [0, ys - 0.01, 0.012], [0, J.neck[1] + 0.02, 0.01], 0.08, 0.072, 0.04),
    ].flat()
    // at the height of the hem the sleeves hang further out
    const inside = (x, y) => abs(x) < J.shW - 0.07 + max(0, ys - y) * 0.6
    const under = side([0, -1, 0], [0, y0 + hem - 0.02, 0])
    h.add({
      cell, soft: 0.026, color, rough, weave,
      shapes: [
        trunk,
        h.both((i) => {
          const s = S[i], A = J.sh[i], E = J.el[i], W = J.wr[i]
          const part = (P, Q, t) => P.map((v, k) => v + (Q[k] - v) * t)
          if (sleeve <= 0) return []
          if (sleeve < 0.55) return [limb(`arm${s}`, A, part(A, E, sleeve * 2), arm[0], arm[1] + 0.006, 0.04)]
          return [
            limb(`arm${s}`, A, E, arm[0], arm[1], 0.04),
            ball(`elbow${s}`, E, arm[1], 0.006),
            limb(`fore${s}`, E, part(E, W, min(1.05, (sleeve - 0.5) * 2)), arm[1], arm[2], 0.006),
          ]
        }),
        extra,
      ],
      cuts: [
        { k: 0.014, d: (x, y, z) => (inside(x, y) ? under.d(x, y, z) : 1) },
        egg(0, [0, J.neck[1] + 0.05, -0.002], [collar, 0.046, collar], 0.02),
        sleeve > 0 ? h.both((i) => {
          const o = i ? 1 : -1, end = sleeve < 0.55 ? J.sh[i].map((v, k) => v + (J.el[i][k] - v) * sleeve * 2) : J.el[i].map((v, k) => v + (J.wr[i][k] - v) * min(1.05, (sleeve - 0.5) * 2))
          const cut = side([o * sin(APART), -cos(APART), 0], end)
          return { k: 0.012, d: (x, y, z) => (x * o > 0.09 && !inside(x, y) ? cut.d(x, y, z) : 1) }
        }) : [],
        cuts,
      ],
    })
    return melt(trunk) // straps and pockets lie on the trunk, not on the sleeves
  }

  // The bones of a string for a spot `t` (0 … its number of links) along it.
  const links = (ids, t) => {
    const k = min(ids.length - 1, Math.floor(t)), f = t - k
    const by = f > 0.5 ? min(ids.length - 1, k + 1) : max(0, k - 1), w = abs(f - 0.5) * (by === k ? 0 : 1)
    return [[ids[k], 1 - w], [ids[by], w]]
  }

  /** A flat band that hangs: { anchor, points, wide: [at the start, at the end], color, back, cut } */
  h.ribbon = ({ anchor, points, wide = [0.04, 0.04], color, back = color, face = [0, 0, 1], swallow = 0, thick = 0.004, rough = 0.85, ...cloth }) => {
    const ids = h.string(anchor, points, cloth), n = ids.length, rows = n * 3
    for (const [o, tone] of [[1, color], [-1, back]]) {
      h.net(rows, 4, (u, v) => {
        const t = v * n, k = min(n - 1, Math.floor(t)), f = t - k, a = points[k], b = points[k + 1], e = (u - 0.5) * 2
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1
        let w = [d[1] * face[2] - d[2] * face[1], d[2] * face[0] - d[0] * face[2], d[0] * face[1] - d[1] * face[0]]
        const m = hypot(...w) || 1; w = w.map((x) => x / m)
        const N = [w[1] * d[2] - w[2] * d[1], w[2] * d[0] - w[0] * d[2], w[0] * d[1] - w[1] * d[0]].map((x) => (x / l) * o)
        const half = (wide[0] + (wide[1] - wide[0]) * v) / 2, tail = v > 0.99 ? swallow * (abs(e) - 0.5) : 0
        return [0, 1, 2].map((i) => a[i] + d[i] * f + w[i] * e * half + N[i] * thick * (1 - e * e * 0.7) + (d[i] / l) * tail).concat(N.map((x, i) => x + w[i] * e * 0.5))
      }, (x, y, z, r) => links(ids, (r / rows) * n), { color: tone, rough })
    }
    return ids
  }

  /** Cloth round the hips that swings: angles from the back, 0 = straight behind, + to the right.
      { from, to, strings, top: [rx, rz, y], low: [rx, rz, y], color, lining, narrow } */
  h.skirt = ({ anchor = 'hips', from, to, strings: n = 4, parts = 3, top, low, color, lining, narrow = 0, center = 0, rough = 0.88, hem, ...cloth }) => {
    const spot = (u, v, lift = 0) => {
      const mid = (from + to) / 2, a = mid + (from + (to - from) * u - mid) * (1 - narrow * v)
      const bow = v ** 0.8, rx = top[0] + (low[0] - top[0]) * bow + lift, rz = top[1] + (low[1] - top[1]) * bow + lift
      return [sin(a) * rx, top[2] + (low[2] - top[2]) * v, center + cos(a) * rz]
    }
    const rows = Array.from({ length: n }, (_, i) => h.string(anchor, Array.from({ length: parts + 1 }, (__, k) => spot(n > 1 ? i / (n - 1) : 0.5, k / parts)), { thick: 0.018, legs: 1, stiff: 0.03, ...cloth }))
    const R = parts * 3, C = (n - 1) * 4
    const by = (u, v) => {
      const s = u * (n - 1), i = min(n - 2, Math.floor(s)), f = s - i
      return [...links(rows[i], v * parts).map(([b, w]) => [b, w * (1 - f)]), ...links(rows[i + 1], v * parts).map(([b, w]) => [b, w * f])]
    }
    for (const [o, tone] of [[1, color], [-1, lining ?? color]]) {
      h.net(R, C, (u, v) => {
        const p = spot(u, v, o * 0.005), a = spot(min(1, u + 0.02), v), b = spot(max(0, u - 0.02), v), c = spot(u, min(1, v + 0.02)), d = spot(u, max(0, v - 0.02))
        const e = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], g = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]
        const N = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = hypot(...N) || 1, k = p[0] * N[0] + (p[2] - center) * N[2] > 0 ? o : -o
        return [...p, (N[0] / l) * k, (N[1] / l) * k, (N[2] / l) * k]
      }, (x, y, z, r, c) => by(c / C, r / R), { color: hem && o > 0 ? (u, v) => rgb(v > 0.9 ? hem : tone) : tone, rough })
    }
    return rows
  }

  /** A plait: beads left and right in turn along a string. */
  h.plait = ({ anchor, points, r = 0.034, thin = 0.5, color, tie, rough = 0.6, ...cloth }) => {
    const ids = h.string(anchor, points, { thick: r, ...cloth }), n = ids.length, many = Math.round(n * 2.6)
    const at = (t) => { const k = min(n - 1, Math.floor(t)), f = t - k; return points[k].map((v, i) => v + (points[k + 1][i] - v) * f) }
    h.add({
      cell: 0.0115, soft: 0.02, color, rough,
      shapes: Array.from({ length: many + 1 }, (_, i) => {
        const t = (i / many) * n, p = at(t * 0.97), s = r * (1 - thin * (i / many)), o = i % 2 ? 1 : -1
        return egg(ids[min(n - 1, Math.floor(t))], [p[0] + o * s * 0.42, p[1], p[2]], [s * 0.82, s * 1.12, s * 0.78], 0.006, [0, 0, o * 0.55])
      }),
    })
    const end = at(n), up = at(n * 0.93)
    if (tie) h.add({ cell: 0.01, color: tie, shapes: [ball(ids[n - 1], up, r * (1 - thin) * 0.95)] })
    h.add({ cell: 0.011, color, rough, shapes: [limb(ids[n - 1], up, [end[0], end[1] - r * 0.9, end[2]], r * (1 - thin) * 0.5, r * (1 - thin) * 0.7)] })
    return ids
  }

  /** A band round the wrists, belts and straps over what is worn. */
  h.cuffs = (color, r = 0.043, along = -0.012, half = 0.014) => h.both((i) => h.add({ cell: 0.011, color, shapes: [tin(`fore${S[i]}`, h.hand(i, 0, along, 0), r, half, 0.008, 0.01, [0, 0, (i ? 1 : -1) * APART])] }))

  /** A band through points that lie on a surface, each [x, y, z, normal]. */
  h.band = (mid, width, look, by = h.belt, lift = 0.004) => {
    const n = mid.length, round = hypot(...[0, 1, 2].map((i) => mid[0][i] - mid[n - 1][i])) < 0.004
    h.net(n - 1, 4, (u, v, r, c) => {
      const p = mid[r], a = mid[r ? r - 1 : round ? n - 2 : 0], b = mid[r < n - 1 ? r + 1 : round ? 1 : n - 1], N = [p[3], p[4], p[5]]
      let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const l = hypot(...t) || 1; t = t.map((x) => x / l)
      const w = [t[1] * N[2] - t[2] * N[1], t[2] * N[0] - t[0] * N[2], t[0] * N[1] - t[1] * N[0]]
      const e = (u - 0.5) * 2, up = c === 0 || c === 4 ? -0.004 : lift, lean = c === 0 ? -0.7 : c === 4 ? 0.7 : e * 0.3
      return [0, 1, 2].map((i) => p[i] + w[i] * e * width + N[i] * up).concat(N.map((x, i) => x + w[i] * lean))
    }, by, look)
  }
  /** The same through [x, y, z] as seen from the middle of the body. */
  h.strap = (f, points, width, look, by, lift) => h.band(points.map((p) => {
    const l = hypot(p[0], p[2]) || 1, x = p[0] / l, z = p[2] / l
    return onto(f, x * 0.36, p[1], z * 0.36, -x, 0, -z)
  }), width, look, by, lift)
  /** A strap over one shoulder (from = 1: the right one) and round the other hip. */
  h.sling = (f, { from = 1, color, width = 0.014, slack = 0, low = 0.07, out = 0.088, rough = 0.6 }) => {
    const T = [from * out, J.sh[0][1] + 0.07], L = [-from * 0.13, J.hips[1] + low], C = [(T[0] + L[0]) / 2, (T[1] + L[1]) / 2]
    h.band(Array.from({ length: 57 }, (_, i) => {
      const a = (i / 56) * PI * 2, d = [(T[0] - C[0]) * cos(a), (T[1] - C[1]) * cos(a), 0.2 * sin(a)]
      return onto(f, C[0] + d[0] * 2, C[1] + d[1] * 2, 0.005 + d[2] * 2, -d[0], -d[1], -d[2])
    }), width, { color, rough }, h.belt, 0.005 + slack)
  }
  /** An open jacket over the top: `open` half the gap in front. */
  h.coat = ({ open = 0.05, lapel, cuts = [], ...top }) => {
    const y0 = J.belly[1] + 0.03
    const f = h.top({ ...top, cuts: [cuts, { k: 0.032, d: (x, y, z) => (z < -0.01 ? abs(x) - open + 0.012 - max(0, y - y0) * 0.12 - max(0, y0 - y) * 0.25 : 1) }] })
    h.coat_ = f
    if (lapel) for (const o of [-1, 1]) {
      h.band(Array.from({ length: 9 }, (_, i) => { const v = i / 8, y = y0 - 0.02 + v * (J.neck[1] + 0.005 - y0), x = o * (open + 0.022 + max(0, y - y0) * 0.12 + 0.016 * sin(v * PI)); return onto(f, x, y, -0.4, 0, 0, 1) }), 0.021, { color: lapel, rough: 0.8 }, h.belt, 0.007)
    }
    return f
  }
  /** A waistcoat over the top. `hole`: [x, size] of the armholes, open: [half the gap, growing by] */
  h.vest = ({ hole: [hx, hr], open: [gap, grows], trim, ...top }) => {
    const y1 = J.chest[1], at = [-1, 1].map((o) => [o * hx, J.sh[0][1] - 0.02, 0.01]), half = (y) => gap + max(0, y - y1) * grows
    const f = h.top({ ...top, sleeve: 0, cuts: [at.map((p) => ball(0, p, hr, 0.008)), { k: 0.008, d: (x, y, z) => (z < 0 ? abs(x) - half(y) : 1) }] })
    const look = { color: trim, rough: 0.85, sides: 6 }
    for (const o of [-1, 1]) {
      h.tube(Array.from({ length: 15 }, (_, i) => { const y = J.hips[1] + (top.hem ?? 0) + 0.002 + (i / 14) * (J.neck[1] - 0.012 - J.hips[1] - (top.hem ?? 0)), p = onto(f, o * (half(y) + 0.009), y, -0.4, 0, 0, 1); return [p[0], p[1], p[2], 0.0085] }), (i, x, y) => h.belt(x, y), look)
    }
    return f
  }
  /** The two straps of a bag. */
  h.shoulders = (f, color, width = 0.015) => {
    for (const o of [-1, 1]) h.band(Array.from({ length: 25 }, (_, k) => {
      const a = (k / 24) * PI * 1.1 - 0.05 * PI, y = sin(a), z = cos(a)
      return onto(f, o * (0.118 - 0.016 * y), J.chest[1] - 0.05 + y * 0.4, z * 0.4, 0, -y, -z)
    }), width, { color, rough: 0.6 }, h.belt, 0.006)
  }

  // ── things they carry ─────────────────────────────────────────────
  /** A leaf from `at` along `d`, its face towards `n`. */
  h.blade = (at, d, n, long, wide, by, color, back = color) => {
    const w = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]]
    for (const o of [1, -1]) {
      h.net(4, 2, (u, v) => {
        const e = (u - 0.5) * 2, half = wide * sin(PI * min(1, v * 0.86 + 0.12)) ** 0.8, sag = -0.22 * long * v * v
        return [0, 1, 2].map((i) => at[i] + d[i] * long * v + w[i] * e * half + n[i] * (sag - abs(e) * half * 0.3 + o * 0.0012)).concat(n.map((x, i) => o * (x + w[i] * e * 0.45)))
      }, by, { color: (u) => (o > 0 ? mix(rgb(color), rgb('#ffffff'), u === 0.5 ? 0.18 : 0) : rgb(back)), rough: 0.6 })
    }
  }
  /** A frond that stands in a bag and nods. */
  h.fern = (at, lean, long) => {
    const parts = 4, way = (t) => [at[0] + sin(lean) * long * t * 0.85, at[1] + long * (t - 0.32 * t * t), at[2] + long * 0.5 * t * t]
    const pts = Array.from({ length: parts + 1 }, (_, k) => way(k / parts))
    const ids = h.string('chest', pts, { stiff: 0.1, wind: 0.32, weight: 0.15, thick: 0, lively: 1.3 })
    h.tube(Array.from({ length: 9 }, (_, i) => [...way(i / 8), 0.0062 - i * 0.0005]), (r) => links(ids, (r / 8) * parts), { color: '#3f7a35', sides: 5 })
    for (let i = 1; i <= 11; i++) {
      const t = 0.14 + (i / 11) * 0.84, p = way(t), size = long * 0.34 * sin(PI * (0.16 + 0.8 * (i / 11))) ** 0.9
      const tone = i % 2 ? '#3a7a22' : '#4f9428'
      for (const o of [-1, 1]) {
        const d = [o * 0.86, 0.36, 0.36 * o * -sin(lean) + 0.1], l = hypot(...d)
        h.blade(p, d.map((x) => x / l), [0, 0.42, 0.9], size, size * 0.17, links(ids, t * parts), tone, '#2c5f1c')
      }
    }
  }
  h.leaf = (c, long) => {
    h.tube([[c[0], c[1], c[2] + 0.05, 0.004], [c[0], c[1], c[2] - 0.05, 0.004]], 'propL', { color: '#3f7a35', sides: 5 })
    for (const [x, z, k] of [[0, -0.05, 1], [-0.75, -0.035, 0.75], [0.75, -0.035, 0.75]]) { const l = hypot(x, 1); h.blade([c[0], c[1], c[2] + z], [x / l, 0, -1 / l], [0, 1, 0], long * k, long * k * 0.24, 'propL', '#78c24c', '#4d9438') }
  }
  /** A sheet between both hands (needs body.flat). */
  h.map = (c) => {
    const paper = rgb('#f4e6c6'), ink = rgb('#a5673f'), sea = rgb('#9cc6c4')
    for (const o of [1, -1]) {
      h.net(12, 18, (u, v) => {
        const e = (u - 0.5) * 2
        return [c[0], c[1] + (v - 0.5) * -0.23, c[2] + 0.02 * (1 - e * e) - o * 0.0015 + 0.008 * sin(v * PI), e * 0.3 * -o, 0.1, o === 1 ? 1 : -1]
      }, (x, y, z, r, k) => [['propL', 1 - k / 18], ['propR', k / 18]], {
        color: (u, v) => {
          if (o < 0) return mix(paper, ink, 0.12)
          const coast = 0.62 + 0.13 * sin(v * 7) + 0.05 * sin(v * 19), way = abs(u - 0.2 - 0.35 * v - 0.06 * sin(v * 9))
          return u < 0.04 || u > 0.96 || v < 0.06 || v > 0.94 ? mix(paper, ink, 0.35) : u > coast ? sea : way < 0.03 ? ink : paper
        },
        rough: 0.9,
      })
    }
  }
  h.ladle = (c) => {
    h.add({ cell: 0.009, ao: false, color: '#cfa36a', rough: 0.6, shapes: [limb('propR', [c[0], c[1], c[2] + 0.06], [c[0], c[1] - 0.006, c[2] - 0.13], 0.0095, 0.008), egg('propR', [c[0], c[1] - 0.006, c[2] - 0.165], [0.034, 0.018, 0.043], 0.012)], cuts: [egg(0, [c[0], c[1] + 0.012, c[2] - 0.165], [0.026, 0.017, 0.034], 0.006)] })
  }
  /** A kite worn on the back, with two long tails. */
  h.kite = ({ bone, z, coral, sun, white }) => {
    const top = [0, J.neck[1] + 0.01], low = [0, J.hips[1] - 0.2], half = 0.235, mid = top[1] - (top[1] - low[1]) * 0.36
    const spot = (u, v) => { // u, v in -1 … 1: a diamond with a soft bow
      const s = v > 0 ? 1 - v : 1 + v, x = u * half * s, yy = v > 0 ? mid + (top[1] - mid) * v : mid + (mid - low[1]) * v
      return [x, yy, z + 0.03 - 0.32 * x * x * 2.2 - 0.12 * abs(v) * abs(v) * 0.3]
    }
    for (const o of [1, -1]) for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      h.net(8, 6, (u, v) => {
        const p = spot(u * sx, v * sy)
        return [p[0], p[1], p[2] + o * 0.003, p[0] * 1.2 * o, 0.05, o]
      }, bone, { color: o < 0 ? white : sx === sy ? sun : coral, rough: 0.65 })
    }
    const edge = [...[0, 1, 2, 3, 4].map((k) => spot(1 - 0.0001, 1 - k / 4)), ...[1, 2, 3, 4, 5, 6].map((k) => spot(1, -k / 6))]
    for (const s of [-1, 1]) h.tube(edge.map((p) => [p[0] * s, p[1], p[2], 0.0052]), bone, { color: white, sides: 5 })
    h.tube([0, 1, 2, 3, 4].map((k) => { const p = spot(0, 1 - k / 2); return [p[0], p[1], p[2] + 0.006, 0.0065] }), bone, { color: '#7a5636', sides: 5 })
    h.tube([-1, -0.5, 0, 0.5, 1].map((u) => { const p = spot(u, 0); return [p[0], p[1], p[2] + 0.006, 0.0065] }), bone, { color: '#7a5636', sides: 5 })
    const from = spot(0, -1)
    for (const [x, n, tone, dark] of [[-0.035, 7, coral, '#d95a3f'], [0.03, 6, sun, '#e0a92c']]) {
      const pts = Array.from({ length: n + 1 }, (_, k) => [from[0] + x * (k / n) * 2.4, from[1] - k * 0.088 * (k > 3 ? 0.5 : 0.62), from[2] + k * 0.062])
      h.ribbon({ anchor: bone, points: pts, wide: [0.026, 0.048], color: tone, back: dark, wind: 1, weight: 0.55, stiff: 0.004, lively: 1.5, thick: 0.003 })
    }
  }

  h.belt = (x, y) => {
    const up = smooth(J.belly[1] - 0.02, J.chest[1] + 0.03, y), low = 1 - smooth(J.hips[1] - 0.02, J.belly[1] + 0.02, y)
    return [['chest', up], ['hips', low * (1 - up)], ['belly', max(0, 1 - up - low)]]
  }
  return h
}

export { ball, block, chain, egg, limb, onto, ring, side, tin, smooth }
