// The light on the graphics card.
//
//   const paint = openPainter(canvas)            null where WebGL 2 is missing: plain.js steps in
//   paint.size(width, height, sharp)             CSS pixels, and canvas pixels for each
//   paint.keep(video, t)                         the camera picture that was taken at t
//   paint.draw(scene, view)                      see engine.js
//   paint.close()
import { TIPS } from './rules'
import { VEIN } from './looks'
import { BAND, DOWN, ROOM, SPOT, THREAD, UP } from './shaders'

const PIECES = 72                 // pieces of one thread
const THREADS = 60, SPOTS = 520, LINE = 1200
const FILM = 4                    // camera pictures kept until their answer is there
const STEPS = 6                   // how often the light is halved

function program(gl, { names, vertex, fragment }) {
  const p = gl.createProgram()
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(kind)
    gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s)
  }
  names.forEach((n, i) => gl.bindAttribLocation(p, i, n))
  gl.linkProgram(p)
  return p
}
function finish(gl, p) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const say = gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(p)
    throw new Error(`light: ${say}`)
  }
  const at = {}
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); at[name.replace('[0]', '')] = gl.getUniformLocation(p, name) }
  return { p, at }
}

export function openPainter(canvas) {
  // A computer that would have to work this out without a graphics card is better off with plain.js.
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true })
  if (!gl) return null
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null
  gl.getExtension('OES_texture_float_linear')

  const threads = new Float32Array(THREADS * 26), spots = new Float32Array(SPOTS * 12), line = new Float32Array(LINE * 8)
  let tools, box = { w: 1, h: 1, sharp: 1 }, targets = null, film = [], lost = false

  function build() {
    const made = Object.entries({ THREAD, SPOT, BAND, DOWN, UP, ROOM }).map(([k, v]) => [k, program(gl, v)])
    const p = Object.fromEntries(made.map(([k, v]) => [k, finish(gl, v)]))
    const buffer = (data, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b }
    const fields = (b, sizes, first, each) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      const all = sizes.reduce((s, n) => s + n, 0) * 4
      let from = 0
      sizes.forEach((n, i) => { gl.enableVertexAttribArray(first + i); gl.vertexAttribPointer(first + i, n, gl.FLOAT, false, all, from); gl.vertexAttribDivisor(first + i, each); from += n * 4 })
    }
    const band = buffer(new Float32Array(Array.from({ length: PIECES + 1 }, (_, i) => [i / PIECES, -1, i / PIECES, 1]).flat()), gl.STATIC_DRAW)
    const plane = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const live = [threads, spots, line].map((a) => buffer(a, gl.DYNAMIC_DRAW))
    const set = (fill) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); fill(); return v }
    tools = {
      ...p, live,
      threads: set(() => { fields(band, [2], 0, 0); fields(live[0], [4, 4, 3, 3, 4, 4, 4], 1, 1) }),
      spots: set(() => { fields(plane, [2], 0, 0); fields(live[1], [4, 4, 4], 1, 1) }),
      line: set(() => fields(live[2], [2, 2, 4], 0, 0)),
      plane: set(() => fields(plane, [2], 0, 0)),
    }
    targets = null
    film = Array.from({ length: FILM }, () => ({ t: -1, tex: texture() }))
    resize()
  }
  function texture() {
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    return tex
  }
  function resize() {
    const w = Math.max(2, Math.round(box.w * box.sharp)), h = Math.max(2, Math.round(box.h * box.sharp))
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    if (targets && targets[0].w === w && targets[0].h === h) return
    targets?.forEach((t) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.frame) })
    targets = Array.from({ length: STEPS + 1 }, (_, i) => {
      const t = { w: Math.max(2, Math.ceil(w / 2 ** i)), h: Math.max(2, Math.ceil(h / 2 ** i)), tex: texture(), frame: gl.createFramebuffer() }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, t.w, t.h, 0, gl.RGBA, gl.HALF_FLOAT, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0)
      return t
    })
  }

  const down = (e) => { e.preventDefault(); lost = true }
  const back = () => { lost = false; build() }
  canvas.addEventListener('webglcontextlost', down)
  canvas.addEventListener('webglcontextrestored', back)
  try { build() } catch (e) { console.warn(e.message); return null }

  // ── what is in the picture, as numbers ──
  let nThreads = 0, nSpots = 0, nLine = 0
  const spot = (x, y, ax, ay, r, kind, a, c, gain) => {
    if (nSpots >= SPOTS) return
    spots.set([x, y, ax, ay, r, kind, a, 0, c[0], c[1], c[2], gain], nSpots++ * 12)
  }
  function collect(scene, look, dust, time, veins) {
    nThreads = nSpots = nLine = 0
    const thick = (b) => Math.min(1.7, Math.max(0.7, b.size / 140))
    const thread = (b, s, u = 1) => {
      if (nThreads >= THREADS || b.power < 0.01) return
      const d = look.colors[(b.finger + (s.shift ?? 0) + 5) % 5]
      threads.set([b.a.x, b.a.y, b.b.x, b.b.y, b.ca.x, b.ca.y, b.cb.x, b.cb.y, ...d, ...d, s.core * u, s.halo * u, s.amp, s.freq, s.speed, s.seed, s.kind, s.flow, s.gain, s.white, b.power, 0], nThreads++ * 26)
    }
    for (const b of scene.beams) look.strands(b, thick(b), (s) => thread(b, s))
    for (const v of veins) thread(v, VEIN, thick(v))
    for (const t of scene.tips) {
      const c = look.colors[t.finger], hot = scene.beams.reduce((m, b) => (b.finger === t.finger ? Math.max(m, b.near) : m), 0)
      const r = t.size * (0.3 + 0.22 * hot)
      spot(t.x, t.y, 0, 0, r, 0, 0, c, t.power * (0.62 + 1.3 * hot))
      // The fingertip glows from inside, as if one held a lamp in it.
      spot(t.x - t.dir.x * t.size * 0.1, t.y - t.dir.y * t.size * 0.1, t.dir.x * t.size * 0.42, t.dir.y * t.size * 0.42, t.size * 0.17, 3, 0, c, t.power * (0.35 + 0.6 * hot))
    }
    for (const c of scene.charges) spot(c.x, c.y, 0, 0, c.size * (0.6 + 0.45 * c.level), 4, c.level, look.colors[1], c.power * (1.1 + 1.7 * c.level))
    for (const r of scene.rings) { const k = (1 - r.age) ** 1.5; spot(r.x, r.y, 0, 0, r.r, 2, (5 + 13 * r.strength) * (0.5 + 0.9 * r.age), look.colors[(r.id + 1) % 5], k * (0.7 + 1.1 * r.strength)) }
    dust?.each((x, y, vx, vy, size, c, g) => spot(x, y, vx, vy, size, 1, 0, look.colors[c], g))
    for (const l of scene.trails) band(l.points, look, time)
  }
  // Points on a line → a band with a left and a right edge.
  function band(points, look) {
    if (points.length < 3) return
    const put = (x, y, v, w, c, g) => { if (nLine < LINE) line.set([x, y, v, w, c[0], c[1], c[2], g], nLine++ * 8) }
    let run = 0
    points.forEach((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]
      const n = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / n, ny = (b.x - a.x) / n
      run += Math.hypot(p.x - a.x, p.y - a.y)
      // At a sharp turn the band gets narrow instead of throwing a spike.
      const turn = i && i < points.length - 1 ? Math.max(0.15, ((p.x - a.x) * (b.x - p.x) + (p.y - a.y) * (b.y - p.y)) / (Math.hypot(p.x - a.x, p.y - a.y) * Math.hypot(b.x - p.x, b.y - p.y) || 1)) : 1
      const w = (1 + 2.4 * p.left ** 2) * turn * Math.min(1, (points.length - 1 - i) / 3 + 0.4), out = w * 7
      const k = (run / 210) % 5, f = Math.floor(k), s = k - f, c1 = look.colors[f], c2 = look.colors[(f + 1) % 5], c = c1.map((v, j) => v + (c2[j] - v) * s)
      const g = p.left ** 1.4 * 1.1 * (i === 0 ? 0 : 1)
      if (!i && nLine) put(p.x, p.y, 0, 1, c, 0)
      put(p.x + nx * out, p.y + ny * out, out, w, c, g); put(p.x - nx * out, p.y - ny * out, -out, w, c, g)
    })
  }

  const use = (tool) => { gl.useProgram(tool.p); return tool.at }
  const onto = (t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.frame : null); gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height) }
  const look2d = (slot, tex) => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, tex) }
  const send = (i, data, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, tools.live[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n) }
  const ringsOf = (scene) => { const r = new Float32Array(12); scene.rings.slice(-3).forEach((k, i) => r.set([k.x, k.y, k.r, (1 - k.age) * k.strength], i * 4)); return r }

  return {
    kind: 'webgl',
    size(w, h, sharp) { box = { w, h, sharp }; if (!lost) resize() },
    keep(source, t) {
      if (lost) return
      const slot = film.reduce((a, b) => (b.t < a.t ? b : a))
      look2d(0, slot.tex)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source) } catch { return }
      gl.generateMipmap(gl.TEXTURE_2D)
      slot.t = t
    },
    /** The times of the pictures that are kept, oldest first. */
    kept: () => film.map((f) => f.t).filter((t) => t >= 0).sort((a, b) => a - b),
    forget: () => film.forEach((f) => { f.t = -1 }),
    draw(scene, { look, dust, veins = [], rect, mirrored, dark, lit, lamp, lift = 1, time, T, lure, grain = 0.018 }) {
      if (lost) return
      collect(scene, look, dust, time, veins)
      const rings = ringsOf(scene)
      onto(targets[0])
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE)
      if (nThreads) {
        const at = use(tools.THREAD)
        gl.uniform2f(at.uBox, box.w, box.h); gl.uniform1f(at.uTime, time); gl.uniform4fv(at.uRings, rings); gl.uniform3f(at.uLure, lure?.x ?? 0, lure?.y ?? 0, lure?.pull ?? 0)
        send(0, threads, nThreads * 26); gl.bindVertexArray(tools.threads)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (PIECES + 1) * 2, nThreads)
      }
      if (nLine) {
        const at = use(tools.BAND)
        gl.uniform2f(at.uBox, box.w, box.h)
        send(2, line, nLine * 8); gl.bindVertexArray(tools.line)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, nLine)
      }
      if (nSpots) {
        const at = use(tools.SPOT)
        gl.uniform2f(at.uBox, box.w, box.h); gl.uniform1f(at.uTime, time)
        send(1, spots, nSpots * 12); gl.bindVertexArray(tools.spots)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nSpots)
      }
      gl.bindVertexArray(tools.plane)
      gl.disable(gl.BLEND)
      let at = use(tools.DOWN)
      gl.uniform1i(at.uFrom, 0)
      for (let i = 1; i <= STEPS; i++) { const from = targets[i - 1]; onto(targets[i]); look2d(0, from.tex); gl.uniform2f(at.uStep, 1 / from.w, 1 / from.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
      gl.enable(gl.BLEND)
      at = use(tools.UP)
      gl.uniform1i(at.uFrom, 0)
      for (let i = STEPS - 1; i >= 1; i--) { const from = targets[i + 1]; onto(targets[i]); look2d(0, from.tex); gl.uniform2f(at.uStep, 0.5 / from.w, 0.5 / from.h); gl.uniform1f(at.uShare, 0.92); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
      gl.disable(gl.BLEND)

      const picture = film.reduce((a, b) => (Math.abs(b.t - T) < Math.abs(a.t - T) ? b : a))
      onto(null)
      at = use(tools.ROOM)
      look2d(0, picture.tex); look2d(1, targets[0].tex); look2d(2, targets[1].tex); look2d(3, targets[3].tex)
      gl.uniform1i(at.uPicture, 0); gl.uniform1i(at.uLight, 1); gl.uniform1i(at.uNear, 2); gl.uniform1i(at.uFar, 3)
      gl.uniform2f(at.uBox, box.w, box.h); gl.uniform4f(at.uRect, rect.x, rect.y, rect.w, rect.h)
      gl.uniform1f(at.uMirror, mirrored ? 1 : 0); gl.uniform1f(at.uDark, dark); gl.uniform1f(at.uLit, lit); gl.uniform1f(at.uLamp, lamp); gl.uniform1f(at.uLift, lift); gl.uniform1f(at.uHas, picture.t >= 0 && rect.w ? 1 : 0)
      gl.uniform1f(at.uTime, time % 1000); gl.uniform1f(at.uGrain, grain); gl.uniform1f(at.uScale, Math.max(1, box.h / 700)); gl.uniform4fv(at.uRings, rings)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    close() {
      canvas.removeEventListener('webglcontextlost', down); canvas.removeEventListener('webglcontextrestored', back)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
export const FINGERS = TIPS.length
