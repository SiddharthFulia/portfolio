// The map of a surface as a relief, drawn by the graphics card with a few lines of WebGL: no library is loaded for it.
// It draws only when it is told to. The ways on it are drawn by surface.js on the canvas above, at the places spot() gives.
const TALL = 0.72 // how high the highest place stands, the map is 2 wide
const VERT = `#version 300 es
in vec3 at; in vec2 slope; uniform mat4 cam; uniform float rise; out float h; out vec3 n;
void main() { h = at.z; n = normalize(vec3(-slope * rise * ${TALL}, 1.0)); gl_Position = cam * vec4(at.xy, at.z * rise * ${TALL}, 1.0); }`
const FRAG = `#version 300 es
precision highp float; in float h; in vec3 n; uniform vec3 ground, tone, ink; uniform float dark; out vec4 color;
void main() {
  float deep = pow(1.0 - h, 1.5), lit = dot(normalize(n), normalize(vec3(-0.45, 0.35, 0.82)));
  vec3 c = mix(mix(ground, ink, dark > 0.5 ? 0.13 : 0.06), tone, 0.1 + 0.82 * deep);
  c *= mix(0.55, 1.12, clamp(lit, 0.0, 1.0));
  float l = h * 13.0, near = abs(fract(l - 0.5) - 0.5) / fwidth(l);
  c = mix(c, ink, (1.0 - clamp(near - 0.15, 0.0, 1.0)) * 0.42);
  color = vec4(c, 1.0);
}`
const look = (yaw, pitch, aspect) => { // turn about the upright axis, tilt, step back, perspective
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), s = Math.sin(pitch), far = 3.1, f = 2.45 * Math.min(1, aspect / 1.36)
  // x right, y up on the screen, z towards us
  const R = [[a, -b, 0], [b * s, a * s, c], [-b * c, -a * c, s]], fx = f / aspect, m = new Float32Array(16)
  for (let q = 0; q < 3; q++) { m[q * 4] = R[0][q] * fx; m[q * 4 + 1] = R[1][q] * f; m[q * 4 + 2] = -R[2][q] * 1.002; m[q * 4 + 3] = -R[2][q] }
  const up = 0.24 // the middle of the relief stands a little above its floor
  m[12] = -R[0][2] * up * fx; m[13] = -R[1][2] * up * f; m[14] = (far + R[2][2] * up) * 1.002 - 0.2; m[15] = far + R[2][2] * up
  return m
}

export class Relief {
  static make(box, over) { const r = new Relief(); return r.#begin(box, over) ? r : null }
  yaw = 0.55; pitch = 0.72
  #begin(box, over) {
    const c = this.canvas = Object.assign(document.createElement('canvas'), { className: 'mls-canvas' })
    c.setAttribute('aria-hidden', 'true')
    const gl = this.gl = c.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' })
    if (!gl) return false
    const part = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s }, p = this.p = gl.createProgram()
    gl.attachShader(p, part(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, part(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false
    gl.useProgram(p); gl.enable(gl.DEPTH_TEST)
    this.u = Object.fromEntries(['cam', 'rise', 'ground', 'tone', 'ink', 'dark'].map((n) => [n, gl.getUniformLocation(p, n)]))
    this.points = gl.createBuffer(); this.faces = gl.createBuffer(); this.out = [0, 0]
    box.insertBefore(c, over)
    return true
  }
  set({ w, h }, { h: z }) {
    const { gl, p } = this, v = new Float32Array(w * h * 5), at = (q, r) => z[Math.min(h - 1, Math.max(0, r)) * w + Math.min(w - 1, Math.max(0, q))]
    for (let r = 0, i = 0; r < h; r++) for (let q = 0; q < w; q++, i += 5) { v[i] = (q / (w - 1)) * 2 - 1; v[i + 1] = (r / (h - 1)) * 2 - 1; v[i + 2] = z[r * w + q]; v[i + 3] = ((at(q + 1, r) - at(q - 1, r)) * (w - 1)) / 4; v[i + 4] = ((at(q, r + 1) - at(q, r - 1)) * (h - 1)) / 4 }
    const f = new Uint32Array((w - 1) * (h - 1) * 6)
    for (let r = 0, i = 0; r + 1 < h; r++) for (let q = 0; q + 1 < w; q++) { const a = r * w + q; f[i++] = a; f[i++] = a + 1; f[i++] = a + w; f[i++] = a + 1; f[i++] = a + w + 1; f[i++] = a + w }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.points); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.faces); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, f, gl.STATIC_DRAW)
    for (const [name, size, from] of [['at', 3, 0], ['slope', 2, 12]]) { const l = gl.getAttribLocation(p, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 20, from) }
    this.n = f.length
  }
  look(theme) { const { gl, u } = this, c = (id, v) => gl.uniform3f(id, v[0] / 255, v[1] / 255, v[2] / 255); c(u.ground, theme.ground); c(u.tone, theme.cool); c(u.ink, theme.ink1); gl.uniform1f(u.dark, theme.dark ? 1 : 0) }
  size(w, h, dpr) { const d = Math.min(2, dpr); this.w = w; this.h = h; this.canvas.width = Math.max(1, Math.round(w * d)); this.canvas.height = Math.max(1, Math.round(h * d)); this.gl.viewport(0, 0, this.canvas.width, this.canvas.height) }
  draw(rise) {
    const { gl, u } = this, flat = 1 - rise
    this.rise = rise
    // it begins as the map, seen from above, and tilts while it rises
    this.cam = look(this.yaw * rise, this.pitch + (Math.PI / 2 - this.pitch) * flat, this.w / this.h)
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniformMatrix4fv(u.cam, false, this.cam); gl.uniform1f(u.rise, rise)
    gl.drawElements(gl.TRIANGLES, this.n ?? 0, gl.UNSIGNED_INT, 0)
  }
  /** Where a place of the surface (0 to 1 both ways, height 0 to 1) stands on the screen. */
  spot(x, y, z) { const m = this.cam, a = x * 2 - 1, b = y * 2 - 1, c = z * this.rise * TALL + 0.012, W = m[3] * a + m[7] * b + m[11] * c + m[15]; this.out[0] = ((m[0] * a + m[4] * b + m[8] * c + m[12]) / W / 2 + 0.5) * this.w; this.out[1] = (0.5 - (m[1] * a + m[5] * b + m[9] * c + m[13]) / W / 2) * this.h; return this.out }
  end() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); this.canvas.remove() }
}
