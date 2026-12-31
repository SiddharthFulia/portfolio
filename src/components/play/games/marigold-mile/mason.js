// What the town is built with. Boxes are thrown on a pile, and the pile becomes one mesh, of
// which only what is near is drawn.
// What there are many of, pots and leaves and poles, goes to the stock, which draws only
// what is near enough. Lime, brick, wood, tiles and chalk are drawn by one material from
// the place of a spot.
//
//   const stock = makeStock(shapes), p = makePile(stock)
//   p.box(x, y, z, w, h, d, '#e0a060', LIME, { soft: 0.03, turn: 0.2 })     x, z: its middle, y: its foot
//   p.add('pot', [x, y, z, turn, sx, sy, sz, tilt, roll], '#fff', PAINT)
//   p.mesh(material)       makePart() of all of it
import { BufferAttribute, BufferGeometry, Color, DataTexture, Euler, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshDepthMaterial, MeshStandardMaterial, Quaternion, RepeatWrapping, RGBADepthPacking, Vector3 } from 'three'

export const PAINT = 0, LIME = 1, BRICK = 2, WOOD = 3, METAL = 4, LEAF = 5, LATTICE = 6, POLE = 7, GLOW = 8
export const OXIDE = 10, TILES = 11, PAVED = 12, SCREED = 13
export const LANE = 1.9 // metres from the middle of a lane to the next

export const dice = (seed) => { seed = (seed % 2147483646) + 1; return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 } }

// Shadows of single and of repeated things need different programs. With a material for each
// three.js doesn't have to look the program up again whenever the kind changes.
const DARK = [0, 1].map(() => new MeshDepthMaterial({ depthPacking: RGBADepthPacking }))
export const casts = (mesh) => { mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = DARK[mesh.isInstancedMesh ? 1 : 0]; return mesh }
/** They outlive a scene: without this they would hold on to its renderer. */
export const letGo = () => DARK.forEach((m) => m.dispose())

/**
 * A mesh over the whole way of which a part is drawn: a long one in the picture, a short one
 * in the shadow. keys: where along z each piece begins, ascending; starts: its first index, and the end.
 */
export function makePart(mesh, keys, starts) {
  const g = mesh.geometry, seen = [0, 0], dark = [0, 0]
  const find = (v) => { let l = 0, h = keys.length; while (l < h) { const i = (l + h) >> 1; if (keys[i] < v) l = i + 1; else h = i } return starts[l] }
  const put = (range, from, to) => { range[0] = find(from); range[1] = find(to) - range[0] }
  casts(mesh).frustumCulled = false
  // The shadows are drawn first, then the picture.
  mesh.onBeforeRender = () => g.setDrawRange(...seen)
  mesh.onAfterRender = () => g.setDrawRange(...dark)
  return { mesh, show([a, b], [c, d]) { put(seen, a, b); put(dark, c, d); g.setDrawRange(...dark) } }
}

/** Boxes, all in one mesh. What is round goes to the stock, which has many of the same. */
export function makePile(stock, fine = true) {
  const at = [], face = [], ink = [], kind = [], list = [], boxes = [], c = new Color()
  let long = 0 // metres, the longest of them
  const flat = (points, n, k) => { const i = kind.length; for (const p of points) { at.push(p[0], p[1], p[2]); face.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); ink.push(c.r, c.g, c.b); kind.push(k) } list.push(i, i + 1, i + 2); if (points.length > 3) list.push(i, i + 2, i + 3) }
  return {
    add: stock.add,
    /** A box, its edges broken by `soft`: without that nothing catches the light. */
    box(x, y, z, w, h, d, color, k = PAINT, { soft = 0, turn = 0 } = {}) {
      c.set(color)
      if (!fine) soft = 0
      const half = [w / 2, h / 2, d / 2], cos = Math.cos(turn), sin = Math.sin(turn), mid = y + h / 2, deep = turn ? Math.hypot(w, d) : d
      long = Math.max(long, deep)
      boxes.push([z - deep / 2, list.length])
      const put = (points, n) => flat(points.map((v) => [x + v[0] * cos + v[2] * sin, mid + v[1], z - v[0] * sin + v[2] * cos]), [n[0] * cos + n[2] * sin, n[1], -n[0] * sin + n[2] * cos], k)
      for (let i = 0; i < 3; i++) for (const o of [-1, 1]) {
        const j = (i + 1) % 3, l = (i + 2) % 3, n = [0, 0, 0], v = (a, b) => { const r = [0, 0, 0]; r[i] = o * half[i]; r[j] = a * (half[j] - soft); r[l] = b * (half[l] - soft); return r }
        n[i] = o
        put(o > 0 ? [v(-1, -1), v(1, -1), v(1, 1), v(-1, 1)] : [v(-1, -1), v(-1, 1), v(1, 1), v(1, -1)], n)
        if (!soft) continue
        // The broken edge between this side and the next one.
        for (const u of [-1, 1]) {
          const t = [0, 0, 0], e = (first, b) => { const r = [0, 0, 0]; r[i] = o * (half[i] - (first ? 0 : soft)); r[j] = u * (half[j] - (first ? soft : 0)); r[l] = b * (half[l] - soft); return r }
          t[i] = o * Math.SQRT1_2; t[j] = u * Math.SQRT1_2
          put(o * u > 0 ? [e(1, -1), e(0, -1), e(0, 1), e(1, 1)] : [e(1, -1), e(1, 1), e(0, 1), e(0, -1)], t)
        }
      }
      if (soft) for (const X of [-1, 1]) for (const Y of [-1, 1]) for (const Z of [-1, 1]) {
        const o = [X, Y, Z], tip = (n) => half.map((v, i) => o[i] * (v - (i === n ? 0 : soft)))
        put((X * Y * Z > 0 ? [0, 1, 2] : [0, 2, 1]).map(tip), o.map((v) => v / Math.sqrt(3)))
      }
    },
    mesh(material) {
      const g = new BufferGeometry(), index = new Uint32Array(list.length), starts = [], order = boxes.map(([z, from], i) => [z, from, boxes[i + 1]?.[1] ?? list.length]).sort((a, b) => a[0] - b[0])
      let n = 0
      for (const [, from, to] of order) { starts.push(n); for (let i = from; i < to; i++) index[n++] = list[i] }
      starts.push(n)
      g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
      g.setAttribute('normal', new BufferAttribute(new Int8Array(face), 4, true))
      g.setAttribute('color', new BufferAttribute(new Float32Array(ink), 3))
      g.setAttribute('aKind', new BufferAttribute(new Float32Array(kind), 1))
      g.setIndex(new BufferAttribute(index, 1))
      const part = makePart(new Mesh(g, material), order.map(([z]) => z), starts)
      at.length = face.length = ink.length = kind.length = list.length = boxes.length = 0
      return { ...part, show: ([a, b], [c, d]) => part.show([a - long, b], [c - long, d]) }
    },
  }
}

const NEAR = 36, PAST = 10, STEP = 4 // metres
/**
 * Everything of which there are many: pots, leaves, poles, tanks. Only what the camera can
 * see is given to the graphics card, simpler shapes for what is far, shadows for what is near.
 *   shapes: { pot: [near, far, reach, until, dark] }     two geometries, or null for the second, up
 *   to how many metres one sees it, up to how many it is the first of the two, and whether it throws a shadow
 */
export function makeStock(shapes) {
  const all = {}, c = new Color(), m = new Matrix4(), q = new Quaternion(), e = new Euler(), p = new Vector3(), s = new Vector3(), meshes = []
  let was = null
  return {
    add(name, [x, y, z, turn = 0, sx = 1, sy = sx, sz = sx, tilt = 0, roll = 0], color, k = PAINT) {
      m.compose(p.set(x, y, z), q.setFromEuler(e.set(tilt, turn, roll, 'YXZ')), s.set(sx, sy, sz))
      c.set(color)
      ;(all[name] ??= []).push({ d: -z, m: m.toArray(), c: [c.r, c.g, c.b], k })
    },
    build(material, group) {
      for (const [name, list] of Object.entries(all)) {
        const [near, far, reach, until = NEAR, dark = true] = shapes[name], n = list.length
        list.sort((a, b) => a.d - b.d)
        const d = Float32Array.from(list, (o) => o.d), M = new Float32Array(n * 16), C = new Float32Array(n * 3), K = new Float32Array(n)
        list.forEach((o, i) => { M.set(o.m, i * 16); C.set(o.c, i * 3); K[i] = o.k })
        for (const [g, from, to, throws] of far ? [[near, -PAST, until, dark], [far, until, reach, false]] : [[near, -PAST, reach, dark]]) {
          let most = 1
          for (let i = 0, k = 0; i < n; i++) { while (k < n && d[k] - d[i] < to - from + 1) k++; most = Math.max(most, k - i) }
          const geometry = g.clone(), mesh = new InstancedMesh(geometry, material, most), kind = new InstancedBufferAttribute(new Float32Array(most), 1)
          mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(most * 3), 3)
          geometry.setAttribute('aKind', kind)
          casts(mesh).castShadow = throws
          mesh.frustumCulled = false
          group.add(mesh)
          meshes.push({ mesh, kind, from, to, d, M, C, K, most })
        }
        all[name] = null
      }
    },
    /** z: where the camera is; back: whether it looks back along the way. */
    update(z, back) {
      if (was && Math.abs(was.z - z) < STEP && was.back === back) return
      was = { z, back }
      for (const { mesh, kind, from, to, d, M, C, K, most } of meshes) {
        const low = -z + (back ? -to : from), high = -z + (back ? -from : to)
        let a = 0, b = d.length
        for (let l = 0, h = d.length; l < h;) { const i = (l + h) >> 1; if (d[i] < low) l = a = i + 1; else h = i }
        for (let l = a, h = d.length; l < h;) { const i = (l + h) >> 1; if (d[i] < high) l = i + 1; else h = b = i }
        b = Math.min(b, a + most)
        mesh.count = b - a
        mesh.visible = b > a
        if (b <= a) continue
        mesh.instanceMatrix.array.set(M.subarray(a * 16, b * 16)); mesh.instanceColor.array.set(C.subarray(a * 3, b * 3)); kind.array.set(K.subarray(a, b))
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = kind.needsUpdate = true
      }
    },
  }
}

/** One small picture that repeats. Red: clouds. Green: a fine grain. Blue: cracks. Alpha: what runs down a wall. */
export function makeGrain() {
  const N = 256, data = new Uint8Array(N * N * 4), hash = (x, y, s) => { const v = Math.sin((x * 127.1 + y * 311.7 + s * 74.7) % 6283.185) * 43758.5453; return v - Math.floor(v) }
  const layer = (nx, ny, s) => { // a net of dice, soft in between
    const net = Float32Array.from({ length: nx * ny }, (_, i) => hash(i % nx, Math.floor(i / nx), s)), out = new Float32Array(N * N)
    for (let y = 0; y < N; y++) {
      const v = (y / N) * ny, j = Math.floor(v), g = v - j, b = g * g * (3 - 2 * g), r0 = j * nx, r1 = ((j + 1) % ny) * nx
      for (let x = 0; x < N; x++) { const u = (x / N) * nx, i = Math.floor(u), f = u - i, a = f * f * (3 - 2 * f), i1 = (i + 1) % nx; out[y * N + x] = (net[r0 + i] * (1 - a) + net[r0 + i1] * a) * (1 - b) + (net[r1 + i] * (1 - a) + net[r1 + i1] * a) * b }
    }
    return out
  }
  const [a, b, c, d, e, f, g, h] = [layer(5, 5, 1), layer(11, 11, 2), layer(27, 27, 3), layer(128, 128, 4), layer(7, 7, 5), layer(17, 17, 6), layer(48, 3, 7), layer(110, 7, 8)]
  for (let k = 0; k < N * N; k++) {
    data[k * 4] = 255 * (a[k] * 0.5 + b[k] * 0.32 + c[k] * 0.18)
    data[k * 4 + 1] = 255 * d[k]
    data[k * 4 + 2] = 255 * (1 - Math.min(1, Math.abs(e[k] * 0.62 + f[k] * 0.3 + c[k] * 0.08 - 0.5) * 26))
    data[k * 4 + 3] = 255 * (g[k] * 0.6 + h[k] * 0.4)
  }
  const t = new DataTexture(data, N, N)
  t.wrapS = t.wrapT = RepeatWrapping
  t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

const LINES = `
  uniform sampler2D uGrain;
  // A line at every whole number, w to either side, soft over a pixel and gone when it gets too fine.
  float line(float x, float w) { float e = fwidth(x), d = abs(fract(x + 0.5) - 0.5); return (1.0 - smoothstep(w, w + e * 1.4, d)) * (1.0 - smoothstep(0.3, 0.8, e)); }
  float edge(float x) { float e = fwidth(x) + 1e-5; return smoothstep(-e, e, x); }`

/** Everything solid: lime, brick, wood, and the floors with their chalk lines. */
export function makeSolid(grain, many) {
  const material = new MeshStandardMaterial({ vertexColors: !many, roughness: 1 })
  material.grain = grain // goes with the material when the stage lets go of it
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: grain }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aKind; varying float vKind; varying vec3 vAt, vFace;')
      .replace('#include <begin_vertex>', many ? '#include <begin_vertex>\nvKind = aKind; vAt = (instanceMatrix * vec4(position, 1.0)).xyz; vFace = normalize(mat3(instanceMatrix) * normal);' : '#include <begin_vertex>\nvKind = aKind; vAt = position; vFace = normal;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vKind; varying vec3 vAt, vFace; float rough = 0.92; vec3 glow = vec3(0.0);${LINES}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 p = vAt, f = abs(vFace), c = diffuseColor.rgb; float k = floor(vKind + 0.5);
          vec2 q = f.y > 0.6 ? p.xz : f.x > f.z ? p.zy : p.xy;
          vec4 g = texture2D(uGrain, q * 0.17), h = texture2D(uGrain, q * 0.83 + 0.31);
          if (k < 0.5) { c *= 0.93 + 0.14 * g.r; rough = 0.55; }
          else if (k < 1.5) { // lime wash: clouds, what the rain drew, and spots where an older coat looks through
            c *= 0.80 + 0.30 * g.r + 0.10 * (h.g - 0.5);
            if (f.y < 0.6) c *= 1.0 - 0.08 * smoothstep(0.50, 0.80, texture2D(uGrain, q * vec2(0.23, 0.05)).a);
            c = mix(c, mix(c, vec3(0.78, 0.62, 0.47), 0.55) * (0.84 + 0.3 * h.g), smoothstep(0.60, 0.645, h.r * 0.45 + g.r * 0.55) * 0.75);
            c *= 1.0 - 0.28 * h.b * smoothstep(0.52, 0.62, g.r);
          } else if (k < 2.5) {
            vec2 b = q / vec2(0.25, 0.085); float row = floor(b.y); b.x += 0.5 * mod(row, 2.0);
            float joint = max(line(b.x, 0.035), line(b.y, 0.09)), one = fract(sin(dot(vec2(floor(b.x), row), vec2(12.9, 78.2))) * 43758.5);
            c = mix(c * (0.72 + 0.4 * one + 0.16 * (h.g - 0.5)), vec3(0.62, 0.52, 0.43) * (0.8 + 0.4 * h.g), joint * 0.85);
          } else if (k < 3.5) { c *= 0.72 + 0.5 * texture2D(uGrain, vec2(q.x * 0.16, q.y * 1.7)).a; rough = 0.72; }
          else if (k < 4.5) { c *= 0.90 + 0.18 * g.r; rough = 0.34; }
          else if (k < 5.5) { c *= 0.78 + 0.5 * h.g; rough = 0.8; }
          else if (k < 6.5) { // a wall of stars cut out of stone
            vec2 b = fract(q / 0.31) - 0.5; float r = length(b), a = atan(b.y, b.x);
            float open = edge(0.30 + 0.085 * cos(a * 6.0) - r) * edge(p.y - 0.13) * edge(0.52 - p.y) * step(f.y, 0.6);
            c = mix(c * (0.84 + 0.26 * g.r), c * vec3(0.20, 0.15, 0.17), open);
          } else if (k < 7.5) { c *= 0.80 + 0.36 * texture2D(uGrain, vec2(q.x * 1.9, q.y * 0.13)).a; c *= 1.0 - 0.45 * line(p.y * 2.7, 0.035); rough = 0.6; }
          else if (k < 8.5) glow = c * 1.5;
          else {
            float wear = smoothstep(0.38, 0.72, g.r), side = abs(p.x);
            if (k < 10.5) { // red floor, rubbed in with oil, a cream band along the sides
              c *= 0.74 + 0.42 * g.r + 0.07 * (h.g - 0.5); rough = 0.42 + 0.3 * h.r;
              c = mix(c, vec3(0.80, 0.66, 0.48) * (0.8 + 0.3 * g.r), 0.85 * edge(0.075 - abs(side - 3.12)));
            } else if (k < 11.5) { // cement tiles: a flower where four meet
              vec2 b = q / 0.475, i = floor(b), t = fract(b) - 0.5; float r = length(abs(t) - 0.5), a = atan(abs(t.y) - 0.5, abs(t.x) - 0.5);
              float leaf = edge(0.36 + 0.09 * cos(a * 8.0) - r) * (1.0 - edge(0.17 - r)), ring = edge(0.09 - r), gone = (1.0 - smoothstep(0.05, 0.35, fwidth(b.y)));
              c = mix(c, c * vec3(0.52, 0.72, 0.78), leaf * 0.72 * gone); c = mix(c, c * vec3(0.86, 0.46, 0.30), ring * 0.8 * gone);
              c *= (0.82 + 0.3 * g.r) * (1.0 - 0.26 * max(line(b.x, 0.012), line(b.y, 0.012))) * (0.95 + 0.1 * fract(sin(dot(i, vec2(41.3, 17.7))) * 9341.7)); rough = 0.6;
            } else if (k < 12.5) { // bricks laid flat, two this way and two that way
              vec2 b = q / 0.5, i = floor(b), t = fract(b); if (mod(i.x + i.y, 2.0) > 0.5) t = t.yx;
              float one = fract(sin(dot(vec3(i, floor(t.y * 2.0)), vec3(12.9, 78.2, 37.7))) * 43758.5), gone = (1.0 - smoothstep(0.08, 0.35, fwidth(b.y)));
              c *= (0.80 + 0.28 * one * gone + 0.22 * (g.r - 0.3)) * (1.0 - 0.34 * max(max(line(b.x, 0.018), line(b.y, 0.018)), line(t.y * 2.0, 0.03) * gone));
            } else { c *= 0.80 + 0.32 * g.r + 0.08 * (h.g - 0.5); c = mix(c, c * 1.14 + 0.03, wear * 0.5); c *= 1.0 - 0.36 * g.b * smoothstep(0.44, 0.60, h.r); }
            // Chalk between the lanes, drawn by hand: a little crooked, worn where feet go.
            float at = abs(side - ${(LANE / 2).toFixed(3)} + 0.03 * (texture2D(uGrain, vec2(p.z * 0.021, 0.3)).r - 0.5)), dash = smoothstep(0.0, 0.05, abs(fract(p.z / 1.7) - 0.5) - 0.17);
            float chalk = (1.0 - smoothstep(0.022, 0.036 + fwidth(side), at)) * dash * smoothstep(0.22, 0.5, h.g * 0.6 + g.r * 0.5);
            c = mix(c, vec3(0.93, 0.90, 0.84), chalk * 0.72); rough = mix(rough, 0.95, chalk);
            c *= mix(0.66, 1.0, smoothstep(0.0, 0.6, 3.52 - side)); // under the walls at the side
          }
          // Where something stands it is darker, and far down in the alleys there is little light.
          if (f.y < 0.6 && k < 9.5) c *= p.y > -0.06 ? mix(0.62, 1.0, smoothstep(0.0, 0.42, p.y)) : mix(0.34, 1.0, smoothstep(-7.5, -0.4, p.y));
          diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;')
  }
  material.customProgramCacheKey = () => `marigold solid ${!!many}`
  return material
}

/** Houses all around, one box each: windows with arches, shutters, ledges, some with a lamp lit already. */
export function makeWalls(grain) {
  const material = new MeshStandardMaterial({ roughness: 0.95 })
  material.grain = grain
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: grain }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSeed; varying float vSeed, vTop, vWide, vHalf; varying vec3 vAt, vFace;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 w = instanceMatrix * vec4(position, 1.0); vAt = w.xyz; vFace = normal; vSeed = aSeed; vTop = instanceMatrix[3].y;
          vHalf = 0.5 * length(abs(normal.x) > 0.5 ? instanceMatrix[2].xyz : instanceMatrix[0].xyz); vWide = (abs(normal.x) > 0.5 ? position.z : position.x) * vHalf * 2.0; }`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vSeed, vTop, vWide, vHalf; varying vec3 vAt, vFace; vec3 lit = vec3(0.0);${LINES}
        float roll(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float seed = floor(vSeed * 4096.0 + 0.5) / 4096.0; vec3 c = diffuseColor.rgb, p = vAt; vec2 q = abs(vFace.y) > 0.6 ? p.xz : abs(vFace.x) > 0.5 ? p.zy : p.xy;
          vec4 g = texture2D(uGrain, q * 0.13 + seed), h = texture2D(uGrain, q * 0.7);
          c *= 0.80 + 0.32 * g.r + 0.08 * (h.g - 0.5);
          if (vFace.y > 0.6) c = mix(vec3(dot(c, vec3(0.33))), c, 0.45) * (0.82 + 0.25 * g.r);
          else {
            c *= 1.0 - 0.17 * smoothstep(0.45, 0.95, texture2D(uGrain, q * vec2(0.10, 0.02) + seed).a) * (1.0 - smoothstep(0.2, 3.2, vTop - p.y));
            c = mix(c, vec3(0.62, 0.46, 0.36) * (0.8 + 0.3 * h.g), smoothstep(0.60, 0.64, g.r) * 0.6);
            float down = vTop - p.y, high = 2.9, cell = 1.9 + 0.7 * fract(seed * 7.3), u = vWide / cell + 0.5, row = floor((down - 0.55) / high), v = high - mod(down - 0.55, high);
            vec2 id = vec2(floor(u), row) + seed * 91.0; float x = (fract(u) - 0.5) * cell, fine = (1.0 - smoothstep(0.02, 0.09, fwidth(q.y)));
            float arch = fract(seed * 3.7) > 0.45 ? 1.0 : 0.0, y = v - 0.75, half_ = 0.44, tall = 1.25;
            float inside = edge(half_ - abs(x)) * edge(y) * (arch > 0.5 ? edge(y < tall ? 1.0 : half_ * half_ - x * x - (y - tall) * (y - tall)) : edge(tall + 0.25 - y));
            float around = edge(half_ + 0.13 - abs(x)) * edge(y + 0.10) * (arch > 0.5 ? edge(y < tall ? 1.0 : pow(half_ + 0.13, 2.0) - x * x - (y - tall) * (y - tall)) : edge(tall + 0.38 - y));
            float there = step(0.14, roll(id)) * step(0.0, row) * step(abs(floor(u)) * cell + 0.7, vHalf), warm = step(0.80, roll(id + 7.7));
            vec3 frame = mix(vec3(0.92, 0.82, 0.68), c * 1.35, step(0.5, fract(seed * 5.1))), wood = mix(vec3(0.07, 0.20, 0.24), vec3(0.24, 0.10, 0.07), step(0.5, fract(seed * 11.3)));
            vec3 pane = mix(vec3(0.05, 0.055, 0.085), wood * (0.8 + 0.5 * step(0.5, fract(y * 7.0)) * fine), step(0.55, roll(id + 3.1)));
            c = mix(c, frame, around * there * 0.8); c = mix(c, pane, inside * there); lit = vec3(1.0, 0.60, 0.24) * inside * there * warm * (0.55 + 0.35 * (1.0 - smoothstep(0.0, 1.4, y)));
            c *= 1.0 - 0.35 * inside * there * edge(0.09 - (half_ - x));
            float ledge = edge(0.07 - abs(v - 0.06)) * step(0.0, row); c = mix(c, c * 1.28, ledge); c *= 1.0 - 0.35 * edge(0.09 - abs(v + 0.11 - high)) * step(0.0, row);
            c *= mix(0.26, 1.0, smoothstep(-8.5, -0.5, p.y));
          }
          diffuseColor.rgb = c; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lit;')
  }
  material.customProgramCacheKey = () => 'marigold walls'
  return material
}
