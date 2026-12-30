// One satin ribbon: a strip that follows a line of points on the floor, waves like
// cloth in the air, and has a pattern of its own beside its colour, so that nobody
// has to tell two colours apart.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Mesh, MeshStandardMaterial } from 'three'

const ROWS = 190, ACROSS = [-1, -0.5, 0, 0.5, 1]
const COLS = ACROSS.length
export const COLORS = ['#ffb02e', '#ff4f86', '#2fd3e6', '#9a78ff', '#4fdc8b', '#ff7440', '#4d8bff', '#f6e3ff']

const PATTERN = `
  float line(float at, float wide, float x) { float e = fwidth(x) + 1e-4; return 1.0 - smoothstep(wide - e, wide + e, abs(x - at)); }
  float pattern(int kind, float s, float a) {
    float x = abs(s);
    if (kind == 1) return line(0.0, 0.16, s);
    if (kind == 2) return line(0.42, 0.1, x);
    if (kind == 3) return line(0.0, 0.2, s) * line(0.5, 0.3, fract(a * 0.7));
    if (kind == 4) { vec2 q = vec2(s * 0.85, (fract(a * 0.8) - 0.5) * 1.25); return 1.0 - smoothstep(0.26, 0.32, length(q)); }
    if (kind == 5) return line(0.5, 0.17, fract(a * 0.75 + x * 0.55));
    if (kind == 6) return step(0.5, fract(a * 0.7)) * step(0.0, s) + step(fract(a * 0.7), 0.5) * step(s, 0.0);
    if (kind == 7) return line(0.5, 0.2, fract(a * 0.6 + s * 0.4));
    return 0.0;
  }`

export default function makeRibbon(seat) {
  const color = new Color(COLORS[seat]), second = color.clone().lerp(new Color(seat === 7 ? '#b79bd8' : '#fff4dd'), 0.72)
  const geometry = new BufferGeometry()
  const position = new Float32Array(ROWS * COLS * 3), normal = new Float32Array(ROWS * COLS * 3), at = new Float32Array(ROWS * COLS * 3)
  const index = []
  for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS - 1; c++) { const a = r * COLS + c; index.push(a, a + COLS, a + 1, a + 1, a + COLS, a + COLS + 1) }
  for (const [name, array] of [['position', position], ['normal', normal], ['at', at]]) geometry.setAttribute(name, new BufferAttribute(array, 3).setUsage(DynamicDrawUsage))
  geometry.setIndex(index)

  const uniforms = { uSecond: { value: second }, uLive: { value: 1 }, uGlow: { value: 0 }, uFresh: { value: 2 }, uTime: { value: 0 } }
  const material = new MeshStandardMaterial({ color, roughness: 0.36, metalness: 0.06, side: DoubleSide })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 at;\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = at;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vAt;\nuniform vec3 uSecond;\nuniform float uLive, uGlow, uFresh, uTime;\n${PATTERN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float hem = smoothstep(0.8, 0.86, abs(vAt.x)) * (1.0 - smoothstep(0.93, 0.97, abs(vAt.x)));
        diffuseColor.rgb = mix(diffuseColor.rgb, uSecond, max(hem * 0.85, pattern(${seat}, vAt.x, vAt.y) * 0.8));
        diffuseColor.rgb *= 0.9 + 0.1 * sin(vAt.x * 90.0) * (1.0 - smoothstep(0.3, 1.2, fwidth(vAt.x * 90.0)));`)
      .replace('#include <opaque_fragment>', `
        float veil = uLive < 1.0 ? 0.55 + 0.45 * sin(uTime * 16.0 + vAt.y) : 1.0;
        outgoingLight = outgoingLight * mix(0.55, 1.0, veil) + diffuseColor.rgb * (0.1 + uGlow * (0.55 + 0.45 * sin(vAt.y * 2.2 - uTime * 22.0)));
        // Fresh silk can't tear anybody: it still shines.
        float young = 1.0 - smoothstep(uFresh * 0.55, uFresh * 1.05, vAt.y);
        outgoingLight = mix(outgoingLight, mix(diffuse, uSecond, 0.35) * 1.25, young * 0.55);
        #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => `ribbon-${seat}`
  const mesh = new Mesh(geometry, material)
  mesh.castShadow = true
  mesh.frustumCulled = false

  // A curve along the points without a corner anywhere, evenly walked.
  const px = new Float32Array(ROWS), py = new Float32Array(ROWS), tx = new Float32Array(ROWS), ty = new Float32Array(ROWS)

  return {
    mesh, color,
    /** `line`: x, y, x, y … from the head backwards. `long` is how much of it is ribbon. */
    lay(line, count, long, wide, now, { calm = false, rush = 0, fresh = 2 } = {}) {
      uniforms.uFresh.value += (fresh - uniforms.uFresh.value) * 0.2
      uniforms.uTime.value = now
      uniforms.uLive.value = calm ? 0 : 1
      uniforms.uGlow.value += (rush - uniforms.uGlow.value) * 0.15
      let total = 0
      for (let i = 1; i < count; i++) total += Math.hypot(line[i * 2] - line[i * 2 - 2], line[i * 2 + 1] - line[i * 2 - 1])
      const all = Math.min(long, total), step = Math.max(all, 0.01) / (ROWS - 1)
      let seg = 0, gone = 0, len = 0
      const lengthOf = (i) => (i + 1 < count ? Math.hypot(line[i * 2 + 2] - line[i * 2], line[i * 2 + 3] - line[i * 2 + 1]) : 0)
      len = lengthOf(0)
      const p = (i, k) => (i < 0 ? 2 * line[k] - line[2 + k] : line[Math.min(count - 1, i) * 2 + k])
      for (let r = 0; r < ROWS; r++) {
        const d = r * step
        while (d > gone + len && seg < count - 2) { gone += len; seg++; len = lengthOf(seg) }
        const t = len ? Math.min(1, (d - gone) / len) : 0, t2 = t * t, t3 = t2 * t
        const w0 = (1 - 3 * t + 3 * t2 - t3) / 6, w1 = (4 - 6 * t2 + 3 * t3) / 6, w2 = (1 + 3 * t + 3 * t2 - 3 * t3) / 6, w3 = t3 / 6
        px[r] = w0 * p(seg - 1, 0) + w1 * p(seg, 0) + w2 * p(seg + 1, 0) + w3 * p(seg + 2, 0)
        py[r] = w0 * p(seg - 1, 1) + w1 * p(seg, 1) + w2 * p(seg + 1, 1) + w3 * p(seg + 2, 1)
      }
      for (let r = 0; r < ROWS; r++) {
        const a = Math.max(0, r - 1), b = Math.min(ROWS - 1, r + 1)
        const dx = px[a] - px[b], dy = py[a] - py[b], l = Math.hypot(dx, dy)
        tx[r] = l > 1e-5 ? dx / l : r ? tx[r - 1] : 1
        ty[r] = l > 1e-5 ? dy / l : r ? ty[r - 1] : 0
      }
      for (let r = 0; r < ROWS; r++) {
        const d = r * step, phase = d * 0.95 - now * (rush ? 9 : 5.2), free = Math.min(1, d / 3)
        const lift = 0.55 + (Math.sin(phase) * 0.3 + Math.sin(phase * 0.53 + 1.3) * 0.16) * free - 0.18 * (d / Math.max(all, 1))
        const slope = (Math.cos(phase) * 0.3 * 0.95 + Math.cos(phase * 0.53 + 1.3) * 0.16 * 0.5) * free
        const roll = Math.sin(phase * 0.61 + 0.7) * 0.5 * free
        const w = wide * Math.min(1, 0.55 + d * 0.9) * Math.min(1, ((all - d) / 2.2 + 0.08) ** 0.7)
        for (let c = 0; c < COLS; c++) {
          const s = ACROSS[c], i = (r * COLS + c) * 3, sx = -ty[r], sy = tx[r]
          position[i] = px[r] + sx * s * w
          position[i + 1] = Math.max(0.06, lift + (roll * s - s * s * 0.22) * w)
          position[i + 2] = py[r] + sy * s * w
          // tangent and side give the normal: up, leaned back by the wave and aside by the roll
          const lean = roll - s * 0.44
          const nx = -slope * -tx[r] - lean * sx, nz = -slope * -ty[r] - lean * sy, nl = Math.hypot(nx, 1, nz)
          normal[i] = nx / nl; normal[i + 1] = 1 / nl; normal[i + 2] = nz / nl
          at[i] = s; at[i + 1] = d; at[i + 2] = all
        }
      }
      for (const name of ['position', 'normal', 'at']) geometry.attributes[name].needsUpdate = true
    },
    dispose() { geometry.dispose(); material.dispose() },
  }
}
