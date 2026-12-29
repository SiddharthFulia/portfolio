// The sky, the skyline and the river in one shader on one rectangle.
// draw() takes the moment of the evening; nothing is kept between two pictures.
import { breathe } from '../afterPaint'
import { coloursAt } from './palette'
import { paintSkyline, TALL } from './skyline'

const VERT = 'attribute vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }'

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uHorizon, uTime, uDpr, uStars, uLamps, uMoon;
uniform vec3 uSun; // x, height above the horizon, radius
uniform vec3 uMoonAt; // the same
uniform vec3 uC[10];
uniform sampler2D uLand, uLights, uNoise;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return texture2D(uNoise, (i + f + 0.5) / 256.0).r; }

// Everything above the skyline. p is measured in picture heights.
vec3 sky(vec2 p) {
  float a = clamp((p.y - uHorizon) / (1.0 - uHorizon), 0.0, 1.0);
  vec3 c = mix(uC[0], uC[1], smoothstep(0.0, 0.2, a));
  c = mix(c, uC[2], smoothstep(0.1, 0.5, a));
  c = mix(c, uC[3], smoothstep(0.36, 1.0, a));

  vec2 d = p - vec2(uSun.x, uHorizon + uSun.y);
  float r = length(d * vec2(0.74, 1.0));
  float near = exp(-r * 2.6);
  c += (1.0 - c) * uC[4] * (near * 0.42 + exp(-r * 8.0) * 0.6);
  c = mix(c, uC[4], 0.4 * exp(-a * 9.0) * exp(-abs(d.x) * 1.7));

  float n = noise(vec2(p.x * 1.5 + uTime * 0.012, a * 9.0)) * 0.5
          + noise(vec2(p.x * 4.2 - uTime * 0.017 + 7.0, a * 27.0 + 3.0)) * 0.3
          + noise(vec2(p.x * 13.0 + 19.0, a * 74.0)) * 0.2;
  float cloud = smoothstep(0.5, 0.78, n) * smoothstep(0.02, 0.16, a) * (1.0 - smoothstep(0.5, 0.96, a));
  c = mix(c, mix(uC[7], uC[6], clamp(near * 1.7 + 0.15, 0.0, 1.0)), cloud * 0.72);

  float disc = 1.0 - smoothstep(0.965, 1.035, length(d) / uSun.z);
  c = mix(c, uC[5], disc * (1.0 - cloud * 0.55));

  // The Moon was full on 24 April 1986, so it is only just waning.
  vec2 m = (p - vec2(uMoonAt.x, uHorizon + uMoonAt.y)) / uMoonAt.z;
  float moon = (1.0 - smoothstep(0.94, 1.06, length(m))) * smoothstep(0.16, -0.12, m.x * 0.94 + m.y * 0.34 - 0.84 * sqrt(max(0.0, 1.0 - m.y * m.y)));
  c += uMoon * (vec3(0.96, 0.91, 0.8) * moon * (0.72 + 0.28 * noise(m * 2.6 + 90.0)) + vec3(0.2, 0.22, 0.3) * exp(-length(m) * 0.26) * 0.6);
  return c;
}

float star(vec2 px, float a) {
  vec2 at = px / (17.0 * uDpr), cell = floor(at);
  float h = hash(cell + 3.7), size = hash(cell * 1.7 + 11.0);
  vec2 place = 0.2 + 0.6 * vec2(hash(cell + 21.0), hash(cell + 57.0));
  float bright = pow(h, 3.6) * (0.72 + 0.28 * sin(uTime * (0.4 + size * 1.3) + h * 90.0));
  return bright * smoothstep(0.035 + size * 0.055, 0.0, length(fract(at) - place)) * smoothstep(0.04, 0.4, a);
}

vec4 land(vec2 p) { return texture2D(uLand, vec2(p.x * uRes.y / uRes.x, p.y / ${TALL.toFixed(2)})); }
vec3 lamps(vec2 p) { return texture2D(uLights, vec2(p.x * uRes.y / uRes.x, p.y / ${TALL.toFixed(2)})).rgb; }

vec3 shore(vec3 c, vec2 p) {
  vec4 l = land(p);
  float mist = exp(-max(0.0, p.y - uHorizon) * 34.0);
  c = mix(c, mix(uC[8], uC[0], 0.42), l.r);
  c = mix(c, mix(uC[8], uC[0], 0.1 + 0.2 * mist), l.g);
  return mix(c, uC[0], 0.16 * mist);
}

void main() {
  vec2 p = gl_FragCoord.xy / uRes.y;
  float d = uHorizon - p.y;
  vec3 c;
  if (d < 0.0) {
    c = sky(p);
    float a = -d / (1.0 - uHorizon);
    if (uStars > 0.0) {
      float way = noise(vec2(p.x * 3.0 + p.y * 2.2, p.y * 3.0 - p.x)) * noise(vec2(p.x * 11.0, p.y * 11.0) + 40.0);
      float band = exp(-pow((p.y - 0.42 - (p.x - 0.5) * 0.36) * 4.6, 2.0));
      c += uStars * (star(gl_FragCoord.xy, a) * vec3(0.95, 0.96, 1.0) + band * way * vec3(0.1, 0.12, 0.19) * smoothstep(0.1, 0.5, a));
    }
    c = shore(c, p);
    c += lamps(p) * uLamps;
  } else {
    // The river: the same picture upside down, broken up by small waves.
    float k = d / uHorizon, far = 1.0 / (k + 0.05);
    float x = (p.x - uRes.x / uRes.y * 0.5) * far;
    float wave = noise(vec2(x * 3.4 + uTime * 0.1, far * 9.0 + uTime * 0.55)) + 0.6 * noise(vec2(x * 9.0 - uTime * 0.16, far * 23.0 + uTime * 0.8)) - 0.8;
    vec2 q = vec2(p.x + wave * 0.012 * k, uHorizon + d * 1.04 + wave * (0.006 + 0.07 * k));
    c = shore(sky(q), q) * mix(uC[9], vec3(1.0), 0.22 * (1.0 - k)) * (1.0 - 0.3 * k);
    c += lamps(vec2(q.x, uHorizon + d * 0.8 + wave * 0.05)) * uLamps * 0.55;
    float path = smoothstep(0.02, 0.42, wave) + 0.18;
    float up = smoothstep(-0.05, 0.03, uSun.y);
    c += uC[5] * path * up * 0.75 * exp(-pow((p.x - uSun.x) / (0.022 + 0.085 * k), 2.0)) * (1.0 - 0.45 * k);
    c += vec3(0.5, 0.52, 0.58) * path * uMoon * 0.4 * exp(-pow((p.x - uMoonAt.x) / (0.014 + 0.05 * k), 2.0)) * (1.0 - 0.6 * k);
    c = mix(c, uC[0], 0.3 * exp(-k * 26.0));
  }
  c = mix(c, uC[8] * 0.75, land(p).b);
  gl_FragColor = vec4(c + (hash(gl_FragCoord.xy + 0.5) - 0.5) / 170.0, 1.0);
}`

// Smooth noise needs only random texels; the shader blends them.
function noiseTexels() {
  const px = new Uint8Array(256 * 256)
  let s = 11
  for (let i = 0; i < px.length; i++) { s = (s * 16807) % 2147483647; px[i] = s & 255 }
  return px
}

const ramp = (from, to, v) => Math.min(1, Math.max(0, (v - from) / (to - from)))
const mix = (a, b, f) => a + (b - a) * f

// The sun above the horizon at each moment, in picture heights. It goes down
// behind the turbine hall, beside the stack.
const HEIGHT = {
  light: [[0, 0.44], [0.4, 0.2], [0.5, 0.082], [0.6, -0.07]],
  lightTall: [[0, 0.3], [0.4, 0.16], [0.5, 0.062], [0.6, -0.05]],
  dark: [[0, 0.125], [0.4, 0.09], [0.5, 0.06], [0.6, -0.07]],
}
const heightAt = (rows, at) => {
  let i = 1
  while (i < rows.length - 1 && rows[i][0] < at) i++
  return mix(rows[i - 1][1], rows[i][1], ramp(rows[i - 1][0], rows[i][0], at))
}

export async function createSky(canvas, gone) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' })
  if (!gl) return null
  const soon = gl.getExtension('KHR_parallel_shader_compile')
  const program = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  for (let i = 0; soon && i < 200 && !gone() && !gl.getProgramParameter(program, soon.COMPLETION_STATUS_KHR); i++) await new Promise((done) => { setTimeout(done, 16) })
  if (gone() || !gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return null }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'at'), 2, gl.FLOAT, false, 0, 0)

  const u = Object.fromEntries(['uRes', 'uHorizon', 'uTime', 'uDpr', 'uStars', 'uLamps', 'uMoon', 'uMoonAt', 'uSun', 'uC', 'uLand', 'uLights', 'uNoise'].map((n) => [n, gl.getUniformLocation(program, n)]))
  const texture = (unit, wrap) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  }
  texture(0, gl.CLAMP_TO_EDGE); texture(1, gl.CLAMP_TO_EDGE); texture(2, gl.REPEAT)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, noiseTexels())
  ;['uLand', 'uLights', 'uNoise'].forEach((n, i) => gl.uniform1i(u[n], i))
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  await breathe()

  const colours = new Float32Array(30)
  let wide = true

  return {
    resize(w, h, dpr) {
      wide = w > h
      const horizon = wide ? 0.25 : 0.21
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      const { land, lights } = paintSkyline(canvas.width, canvas.height, horizon)
      ;[land, lights].forEach((picture, i) => {
        gl.activeTexture(gl.TEXTURE0 + i)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture)
      })
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(u.uRes, canvas.width, canvas.height)
      gl.uniform1f(u.uHorizon, horizon)
      gl.uniform1f(u.uDpr, dpr)
    },
    draw(theme, at, seconds) {
      const dark = theme === 'dark'
      const height = heightAt(HEIGHT[dark ? 'dark' : wide ? 'light' : 'lightTall'], at)
      const across = mix(wide ? 0.62 : 0.7, wide ? 0.695 : 0.44, ramp(0, 0.6, at))
      gl.uniform3fv(u.uC, coloursAt(theme, at, colours))
      gl.uniform3f(u.uSun, across * canvas.width / canvas.height, height, mix(wide ? 0.042 : 0.032, wide ? 0.056 : 0.042, ramp(dark ? -1 : 0, 0.5, at)))
      gl.uniform1f(u.uStars, ramp(0.62, 0.9, at))
      gl.uniform1f(u.uLamps, ramp(dark ? 0.1 : 0.44, 0.66, at) * mix(1, 0.75, ramp(0.7, 1, at)))
      gl.uniform1f(u.uMoon, ramp(0.72, 0.9, at))
      gl.uniform3f(u.uMoonAt, (wide ? 0.55 : 0.3) * canvas.width / canvas.height, mix(wide ? 0.3 : 0.14, wide ? 0.45 : 0.26, ramp(0.72, 1, at)), wide ? 0.021 : 0.017)
      gl.uniform1f(u.uTime, seconds)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
