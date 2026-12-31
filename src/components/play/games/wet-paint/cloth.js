// The cloth on the floor and the paint on it. The grid of the rules is one small
// texture; the shader makes round wet edges of its squares, lets new paint grow in and
// old paint dry, and mirrors the windows in what is still wet.
//
//   const cloth = makeCloth({ w, h, walls, inks, env })       cells across and along, walls in cells
//   cloth.tell(cells, when)      when(x, y, kind) → { at, splash } in seconds, for every cell that changed
//   cloth.wet(x, y, r, kind)     somebody rolls over their own colour again
//   cloth.update(renderer, now)  sends what changed; cloth.kind(x, y), cloth.group
import {
  CanvasTexture, Color, DataTexture, Group, Mesh, MeshStandardMaterial, NearestFilter, PlaneGeometry, RGBAFormat, UnsignedByteType, Vector2,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import makeGrain from '../grain.js'

const CELL = 0.5, WALL = 3, STEPS = 50 // STEPS: of a second in the texture
const MARGIN = 1.15                    // metres of cloth beyond the tape
const HIGH = 0.62                      // of the low walls

const SHARED = /* glsl */`
  uniform sampler2D uGrid, uGrain; uniform vec2 uSize; uniform float uNow; uniform vec3 uInk0, uInk1;
  // What a cell says: its colour, the one before, and how many seconds ago it changed.
  void cell(ivec2 q, out float kind, out float was, out float old, out float splash) {
    vec4 t = texelFetch(uGrid, q, 0) * 255.0;
    kind = mod(floor(t.r + 0.5), 4.0); was = floor((t.r + 0.5) / 4.0); splash = step(127.0, t.a);
    old = uNow - (t.g * 256.0 + t.b) / ${STEPS}.0;
  }`

const PAINT = /* glsl */`
  varying vec2 vCell;
  float pRough, pAll, pPaint, pRim, pWet; vec2 pTilt, pSkin;
  // The nine cells around a point, melted into each other: how much of both colours, their slopes, and the age.
  void soak(vec2 p, out vec2 much, out vec2 slope0, out vec2 slope1, out float age, out float splash) {
    vec2 c = floor(p), f = p - c - 0.5;
    vec3 wx = vec3(0.5 * (0.5 - f.x) * (0.5 - f.x), 0.75 - f.x * f.x, 0.5 * (0.5 + f.x) * (0.5 + f.x)), wy = vec3(0.5 * (0.5 - f.y) * (0.5 - f.y), 0.75 - f.y * f.y, 0.5 * (0.5 + f.y) * (0.5 + f.y));
    vec3 dx = vec3(f.x - 0.5, -2.0 * f.x, f.x + 0.5), dy = vec3(f.y - 0.5, -2.0 * f.y, f.y + 0.5);
    much = slope0 = slope1 = vec2(0.0); age = splash = 0.0; float all = 0.0;
    for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) {
      ivec2 q = ivec2(c) + ivec2(i - 1, j - 1);
      if (q.x < 0 || q.y < 0 || q.x >= int(uSize.x) || q.y >= int(uSize.y)) continue;
      float kind, was, old, wild; cell(q, kind, was, old, wild);
      if (kind > 2.5) continue;
      float k = wx[i] * wy[j], grow = smoothstep(0.0, 0.16, old);
      vec2 dk = vec2(dx[i] * wy[j], wx[i] * dy[j]), n = mix(vec2(was == 1.0, was == 2.0), vec2(kind == 1.0, kind == 2.0), grow);
      all += k; much += k * n; slope0 += dk * n.x; slope1 += dk * n.y;
      age += k * (n.x + n.y) * (old < 0.0 ? 99.0 : min(old, 99.0)); splash += k * wild;
    }
    age /= max(1e-3, much.x + much.y); pAll = all;
    float whole = 1.0 / max(0.05, all); much *= whole; slope0 *= whole; slope1 *= whole; splash *= whole;
  }
  vec3 cloth() {
    vec2 p = vCell, m = p * ${CELL.toFixed(1)};
    vec4 slow = texture2D(uGrain, p * 0.021), slow2 = texture2D(uGrain, p.yx * 0.027 + 0.41), mid = texture2D(uGrain, p * 0.09), fine = texture2D(uGrain, p * 0.31), linen = texture2D(uGrain, m * 1.35);
    vec2 much, s0, s1; float age, wild;
    vec2 warp = (vec2(slow.b, slow2.b) - 0.5) * 1.3 + (vec2(mid.b, texture2D(uGrain, p.yx * 0.083 + 0.2).b) - 0.5) * 1.1;
    soak(p + warp, much, s0, s1, age, wild);
    if (pAll < 0.6) { // at the foot of a box the paint goes on to the wood, without a wild edge
      float k = smoothstep(0.15, 0.6, pAll), age2, wild2; vec2 m2, a2, b2; soak(p + warp * 0.25, m2, a2, b2, age2, wild2);
      much = mix(m2, much, k); s0 = mix(a2, s0, k); s1 = mix(b2, s1, k); age = mix(age2, age, k); wild = mix(wild2, wild, k);
    }
    if (wild > 0.3) soak(p + warp * (1.0 + 1.1 * wild), much, s0, s1, age, wild); // a splash has a wild edge
    float d = much.x + much.y, there = smoothstep(0.42, 0.49, d + (fine.b - 0.5) * 0.10);
    float t = much.y / max(1e-3, d), soft = 0.03 + fwidth(t) * 0.5, who = smoothstep(0.5 - soft, 0.5 + soft, t + (fine.b - 0.5) * 0.12);
    float out_ = max(max(-p.x, p.x - uSize.x), max(-p.y, p.y - uSize.y));
    there *= 1.0 - smoothstep(0.22, 0.34, out_ + (mid.b - 0.5) * 0.5);
    float wet = exp(-age / 9.0) * smoothstep(0.02, 0.30, age);

    // Raw linen, with slow stains and the grey lines of a pencil every four metres.
    vec3 col = vec3(0.47, 0.395, 0.300) * (0.76 + 0.40 * linen.a) * (0.88 + 0.22 * slow.b);
    vec2 line = abs(fract(m / 4.0 + 0.5) - 0.5) * 4.0; float pencil = 1.0 - smoothstep(0.010, 0.028 + fwidth(m.x), min(line.x, line.y));
    col *= 1.0 - 0.10 * pencil * step(out_, 0.0);
    pRough = 0.96; pTilt = (linen.rg - 0.5) * 0.25 + (slow.rg - 0.5) * 0.5;
    // Tape holds it down.
    float tape = smoothstep(0.10, 0.14, out_) * (1.0 - smoothstep(0.92, 0.96, out_));
    col = mix(col, vec3(0.80, 0.56, 0.20) * (0.93 + 0.14 * mid.b), tape * 0.92); pRough = mix(pRough, 0.55, tape);

    // Two colours, told apart by their pattern too: one is hatched, the other has dots.
    float s = abs(fract((m.x + m.y) * 0.80) - 0.5) * 2.0, hatch = smoothstep(0.50, 0.50 + 0.10 + fwidth(s), s);
    vec2 g = vec2(m.x + m.y, m.x - m.y) * 1.36; float r = length(fract(g) - 0.5), dots = 1.0 - smoothstep(0.235, 0.25 + fwidth(g.x), r);
    vec3 ink = mix(mix(uInk0, uInk0 * vec3(0.80, 0.62, 0.62), hatch), mix(uInk1, uInk1 * 1.36 + 0.032, dots), who);
    ink *= 0.93 + 0.14 * mid.b;
    float rim = exp(-pow((d - 0.50) / 0.055, 2.0)), seam = exp(-pow((t - 0.5) / 0.10, 2.0)) * smoothstep(0.5, 0.9, d);
    ink *= 1.0 - 0.20 * rim - 0.10 * seam;
    ink *= mix(0.90, 0.66, wet);
    col = mix(col, ink, there);
    vec2 up = (s0 + s1) * rim * 0.95 + (s1 - s0) * (0.5 - t) * seam * 1.4;
    vec2 tilt = -up + (fine.rg - 0.5) * mix(0.30, 0.05, wet) + (mid.rg - 0.5) * mix(0.10, 0.12, wet);
    pTilt = mix(pTilt, tilt, there); pSkin = -up + (mid.rg - 0.5) * 0.11 + (fine.rg - 0.5) * 0.018; // the wet skin is smoother than what lies under it
    pRough = mix(pRough, mix(0.60, 0.10, wet), there);
    pPaint = there; pRim = max(rim, seam); pWet = wet;
    return col;
  }`

function clothMaterial(uniforms, env) {
  const m = new MeshStandardMaterial({ roughness: 1, metalness: 0, envMap: env, envMapIntensity: 1.0 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCell; uniform vec2 uSize;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCell = vec2(position.x, -position.z) / ${CELL.toFixed(1)} + uSize * 0.5;`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${SHARED}\n${PAINT}\nuniform vec4 uPanes;`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = cloth();')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(vec3(pTilt.x, 1.0, -pTilt.y)), 0.0)).xyz);')
      // The light comes through tall windows: broad bars of it lie over the floor.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec2 q = (vCell - uSize * 0.5) * ${CELL.toFixed(1)}; vec2 b = vec2(q.x + q.y * 0.55, q.y) / uPanes.xy; vec2 e = abs(fract(b) - 0.5);
          float pane = smoothstep(uPanes.z, uPanes.z - 0.05, e.x) * smoothstep(uPanes.w, uPanes.w - 0.03, e.y);
          reflectedLight.directDiffuse *= 0.52 + 0.62 * pane;
          // Paint shines, but its colour wins: only a wet edge may flash white.
          float most = mix(1.0, mix(0.015, 0.05, pWet) + 0.7 * pRim * pWet, pPaint);
          reflectedLight.directSpecular = min(reflectedLight.directSpecular * (0.3 + 0.7 * pane), vec3(most));
          reflectedLight.indirectSpecular = min(reflectedLight.indirectSpecular * mix(1.0, 0.35, pPaint), vec3(mix(1.0, 0.03, pPaint)));
          // Wet paint mirrors the windows in the roof: sharp panes when it is fresh, melting away while it dries.
          vec3 on = vec3(q.x, 0.0, -q.y), up = normalize(vec3(pSkin.x, 1.0, -pSkin.y)), to = reflect(normalize(on - cameraPosition), up);
          vec2 roof = (on.xz + to.xz / max(0.2, to.y) * 7.0) / vec2(2.6, 3.8), at = abs(fract(roof) - 0.5); float melt = mix(0.22, 0.02, pWet) + fwidth(roof.x);
          float glass = smoothstep(0.27 + melt, 0.27 - melt, at.x) * smoothstep(0.33 + melt, 0.33 - melt, at.y) * smoothstep(0.012, 0.012 + melt, at.x);
          reflectedLight.indirectSpecular += vec3(0.98, 1.0, 1.0) * 0.30 * glass * pow(pWet, 1.4) * pPaint; }`)
  }
  return m
}

// The boxes are primed white. Paint beside them creeps up a little; a splash hits them
// in a band and runs down from it, slower and slower.
function boxMaterial(uniforms, env) {
  const m = new MeshStandardMaterial({ color: '#f1ebdf', roughness: 0.75, envMap: env, envMapIntensity: 0.7 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vOut;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vOut = normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${SHARED}\nvarying vec3 vAt; varying vec3 vOut; float bRough, bBead;
      float dice(float n) { return fract(sin(n * 91.7) * 43758.5453); }
      // The paint at the foot of a side, melted between two neighbours: how much of both colours, its age, how much of it a splash.
      void foot(vec2 at, vec2 way, out vec2 much, out float age, out float wild) {
        float u = dot(at, way) - 0.5, f = smoothstep(0.0, 1.0, fract(u)); much = vec2(0.0); age = wild = 0.0;
        for (int i = 0; i < 2; i++) {
          ivec2 q = ivec2(floor(at - way * 0.5)) + ivec2(way) * i;
          if (q.x < 0 || q.y < 0 || q.x >= int(uSize.x) || q.y >= int(uSize.y)) continue;
          float kind, was, old, splash; cell(q, kind, was, old, splash);
          if (kind < 0.5 || kind > 2.5) continue;
          float k = (i == 0 ? 1.0 - f : f) * smoothstep(0.0, 0.5, old);
          much += k * vec2(kind < 1.5, kind > 1.5); age += k * clamp(old, 0.0, 99.0); wild += k * splash;
        }
        age /= max(1e-3, much.x + much.y);
      }`)
      .replace('#include <color_fragment>', `
        bRough = 0.75;
        { vec4 g = texture2D(uGrain, vec2(vAt.x + vAt.z, vAt.y + vAt.x * 0.5) * 0.45);
          diffuseColor.rgb *= 0.90 + 0.16 * g.b;
          bBead = 0.0;
          bool deep = abs(vOut.x) > 0.5; float along = deep ? vAt.z : vAt.x, soft = fwidth(vAt.y) + 0.003;
          float n1 = texture2D(uGrain, vec2(along * 0.21, 0.37)).b, n2 = texture2D(uGrain, vec2(along * 0.47, 0.81)).b;
          if (abs(vOut.y) < 0.6) {
            vec2 much; float age, wild; foot((vec2(vAt.x, -vAt.z) + vec2(vOut.x, -vOut.z) * 0.22) / ${CELL.toFixed(1)} + uSize * 0.5, deep ? vec2(0.0, 1.0) : vec2(1.0, 0.0), much, age, wild);
            float d = much.x + much.y, film = vAt.y - d * (0.03 + 0.13 * n1);
            float lane = along * 5.0 + n2 * 1.6, id = floor(lane), s = abs(fract(lane) - 0.5) * 2.0 / (0.40 + 0.35 * dice(id + 7.0));
            float run = pow(max(0.0, 1.0 - s * s), 0.4) * dice(id) * 0.40 * (1.0 - exp(-age * 0.4));
            float mid = 0.34 + 0.18 * n1, thick = 0.04 + 0.16 * n2, band = wild < 0.03 ? 1.0 : max(mid - wild * (thick + run) - vAt.y, vAt.y - mid - wild * thick);
            float far = min(film, band), on = (1.0 - smoothstep(-soft, soft, far)) * step(0.03, d);
            bBead = on * exp(-far * far / 0.0003);
            vec3 ink = 1.15 * mix(uInk0, uInk1, smoothstep(0.45, 0.55, much.y / max(1e-3, d)));
            diffuseColor.rgb = mix(diffuseColor.rgb, ink * (1.0 - 0.18 * bBead), on);
            bRough = mix(bRough, mix(0.55, 0.14, exp(-age / 7.0)), on);
          }
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = bRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(0.0, bBead * 0.8, 0.0, 0.0)).xyz);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.35));')
  }
  return m
}

/** The numbers on the boxes, sprayed through a stencil. */
function numbers(walls, place) {
  const n = walls.length, c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = n * 128; c.height = 128
  g.font = '800 104px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2c2733'
  for (let i = 0; i < n; i++) g.fillText(i + 1, i * 128 + 64, 70)
  g.globalCompositeOperation = 'destination-out' // the bridges of the stencil
  for (let i = 0; i < n; i++) for (const x of i > 8 ? [36, 92] : [64]) g.fillRect(i * 128 + x - 4, 0, 8, 128)
  const map = new CanvasTexture(c)
  map.anisotropy = 4
  const signs = walls.map(([x0, y0, x1, y1], i) => {
    const s = Math.min(1.25, Math.min(x1 - x0, y1 - y0) * CELL * 0.86), p = new PlaneGeometry(s, s).rotateX(-Math.PI / 2).translate(...place((x0 + x1) / 2, (y0 + y1) / 2, HIGH + 0.004)), uv = p.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / n)
    return p
  })
  const mesh = new Mesh(mergeGeometries(signs), new MeshStandardMaterial({ map, transparent: true, opacity: 0.82, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  signs.forEach((p) => p.dispose())
  mesh.receiveShadow = true
  return mesh
}

export default function makeCloth({ w, h, walls, inks, env, panes = [5.2, 3.6, 0.43, 0.45] }) {
  const group = new Group(), W = w * CELL, H = h * CELL, data = new Uint8Array(w * h * 4), seen = new Uint8Array(w * h / 4)
  const grid = new DataTexture(data, w, h, RGBAFormat, UnsignedByteType)
  grid.minFilter = grid.magFilter = NearestFilter
  grid.needsUpdate = true
  const uniforms = {
    uGrid: { value: grid }, uGrain: { value: makeGrain() }, uSize: { value: new Vector2(w, h) }, uNow: { value: 0 },
    uInk0: { value: new Color(inks[0]) }, uInk1: { value: new Color(inks[1]) }, uPanes: { value: panes },
  }
  const floor = new Mesh(new PlaneGeometry(W + 2 * MARGIN, H + 2 * MARGIN).rotateX(-Math.PI / 2), clothMaterial(uniforms, env))
  floor.receiveShadow = true
  floor.position.y = 0.004
  group.add(floor)
  if (walls.length) {
    const place = (x, y, up) => [x * CELL - W / 2, up, H / 2 - y * CELL]
    const boxes = walls.map(([x0, y0, x1, y1]) => new RoundedBoxGeometry((x1 - x0) * CELL, HIGH, (y1 - y0) * CELL, 2, 0.05).translate(...place((x0 + x1) / 2, (y0 + y1) / 2, HIGH / 2)))
    const mesh = new Mesh(mergeGeometries(boxes), boxMaterial(uniforms, env))
    boxes.forEach((b) => b.dispose())
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh, numbers(walls, place))
  }

  let now = 0, x0 = w, y0 = h, x1 = -1, y1 = -1
  const kindOf = (i) => data[i * 4] & 3
  function put(i, value, at, splash) {
    const t = Math.max(0, Math.round(at * STEPS)), k = i * 4, x = i % w, y = (i / w) | 0
    data[k] = value; data[k + 1] = t >> 8; data[k + 2] = t & 255; data[k + 3] = splash ? 255 : 0
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
  }

  return {
    group, HIGH,
    kind: (x, y) => { const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); return cx < 0 || cy < 0 || cx >= w || cy >= h ? WALL : kindOf(cy * w + cx) },
    kindOf,
    tell(cells, when) {
      let many = 0
      for (let k = 0; k < cells.length; k++) {
        if (cells[k] === seen[k]) continue
        for (let j = 0; j < 4; j++) {
          const kind = (cells[k] >> (j * 2)) & 3, was = (seen[k] >> (j * 2)) & 3, i = k * 4 + j
          if (kind === was) continue
          const { at, splash } = when(((i % w) + 0.5) * CELL, (((i / w) | 0) + 0.5) * CELL, kind)
          put(i, kind | (was === WALL ? 0 : was << 2), at, splash)
          many++
        }
        seen[k] = cells[k]
      }
      return many
    },
    wet(x, y, r, kind) {
      const a = Math.max(0, Math.floor((x - r) / CELL)), b = Math.min(w - 1, Math.floor((x + r) / CELL)), c = Math.max(0, Math.floor((y - r) / CELL)), d = Math.min(h - 1, Math.floor((y + r) / CELL))
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
        const k = j * w + i
        if (kindOf(k) !== kind || Math.hypot((i + 0.5) * CELL - x, (j + 0.5) * CELL - y) > r) continue
        if (now - ((data[k * 4 + 1] << 8) | data[k * 4 + 2]) / STEPS > 1.2) put(k, kind | (kind << 2), now, data[k * 4 + 3])
      }
    },
    /** Only the rectangle that changed goes to the graphics card. */
    update(renderer, time) {
      now = time
      uniforms.uNow.value = time
      const tex = renderer.properties.get(grid).__webglTexture
      if (x1 < 0 || !tex) return
      const gl = renderer.getContext()
      renderer.state.activeTexture(gl.TEXTURE0)
      renderer.state.bindTexture(gl.TEXTURE_2D, tex)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, w); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1, gl.RGBA, gl.UNSIGNED_BYTE, data)
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
      x0 = w; y0 = h; x1 = y1 = -1
    },
  }
}
