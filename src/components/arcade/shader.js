// A picture that the graphics card works out point by point, for boards of many
// small cells whose material should be more than a coloured square.
//
//   const s = makeShader(source)          null where no graphics card does WebGL
//   s.cells('grid', w, h, bytes)          w x h x 4 bytes as `uniform sampler2D grid`
//   s.once('stone', source, w, h, values) what another shader paints one time
//   const [a, b] = s.room(w, h)           the size to work out, less on a slow card
//   s.draw(a, b, { time: 1, size: [a, b] })   true once `s.canvas` holds the picture
//   s.pace(ms)                            time until the next frame after each picture
//
// Draw `s.canvas` onto the visible canvas in the same task: it is empty after.
// `at` in the source runs from 0,0 at the top left to 1,1.
// The first row of a picture that is kept has to be the first row when it is read.
const points = (kept) => `attribute vec2 p; varying vec2 at; void main() { at = vec2(p.x, ${kept ? 'p.y' : '1.0 - p.y'}); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`
const HEAD = 'precision highp float; varying vec2 at;\n'

export default function makeShader(source) {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true })
  if (!gl) return null
  const make = (frag, kept) => {
    const prog = gl.createProgram()
    for (const [kind, text] of [[gl.VERTEX_SHADER, points(kept)], [gl.FRAGMENT_SHADER, HEAD + frag]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s) }
    gl.bindAttribLocation(prog, 0, 'p')
    gl.linkProgram(prog)
    return gl.getProgramParameter(prog, gl.LINK_STATUS) ? { prog, places: {} } : null
  }
  const main = make(source)
  if (!main) return null
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const maps = {} // name → { unit, tex }
  const map = (name, filter) => {
    if (!maps[name]) {
      maps[name] = { unit: Object.keys(maps).length, tex: gl.createTexture() }
      gl.activeTexture(gl.TEXTURE0 + maps[name].unit)
      gl.bindTexture(gl.TEXTURE_2D, maps[name].tex)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    }
    gl.activeTexture(gl.TEXTURE0 + maps[name].unit)
    return maps[name]
  }
  const paint = (p, w, h, values) => {
    gl.useProgram(p.prog)
    gl.viewport(0, 0, w, h)
    const place = (n) => (p.places[n] ??= gl.getUniformLocation(p.prog, n))
    for (const n in maps) gl.uniform1i(place(n), maps[n].unit)
    for (const n in values) { const v = values[n]; if (Array.isArray(v)) gl[`uniform${v.length}f`](place(n), ...v); else gl.uniform1f(place(n), v) }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  let share = 1, late = 0, seen = 0
  return {
    canvas,
    room: (w, h) => [Math.round(w * share), Math.round(h * share)],
    // A card that cannot follow works out fewer points from then on.
    pace(ms) {
      if (ms > 120 || seen++ < 40) return
      late = Math.max(0, late + (ms > 24 ? 1 : -0.6))
      if (late > 14 && share > 0.6) { share *= 0.75; late = seen = 0 }
    },
    cells(name, w, h, bytes) { map(name, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes) },
    once(name, frag, w, h, values) {
      const { tex } = map(name, gl.LINEAR), p = make(frag, true), into = gl.createFramebuffer()
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, into)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
      gl.bindTexture(gl.TEXTURE_2D, null) // it cannot be read while it is painted
      if (p) paint(p, w, h, values)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.deleteFramebuffer(into)
      if (p) gl.deleteProgram(p.prog)
    },
    draw(w, h, values) {
      if (gl.isContextLost()) return false
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      paint(main, w, h, values)
      return true
    },
    close() { gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
