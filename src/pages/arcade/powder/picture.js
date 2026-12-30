// The glass tank on a window sill, worked out point by point, sill and garden as far
// as the stage goes. `field` is where the tank stands in it. Grains, water that
// bends the garden behind it, flames, steam, leaves, bricks and planks. The light
// comes from above and from every fire.
import makeShader from '../../../components/arcade/shader'
import { FIRE, MATERIALS, OIL, PLANT, STEAM, WATER, WOOD, newBox } from './rules'

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fine(vec2 p) { float s = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { s += noise(p) * w; p = p * 2.03 + 17.0; w *= 0.5; } return s; }
`
// A garden in the late sun, far out of focus: once for every size.
const GARDEN = `${NOISE}
uniform vec2 size;
void main() {
  float wide = size.x / size.y; vec2 p = vec2(at.x * wide, at.y);
  vec3 col = mix(vec3(0.42, 0.5, 0.34), vec3(0.07, 0.14, 0.09), smoothstep(0.0, 0.95, at.y + (fine(p * 1.4) - 0.5) * 0.7));
  col = mix(col, vec3(0.1, 0.22, 0.13), smoothstep(0.42, 0.66, fine(p * 2.2 + 3.0)) * 0.75);
  vec2 sun = vec2(wide * 0.24, 0.1); col += vec3(0.9, 0.66, 0.3) * exp(-length(p - sun) * 2.6) * 0.62;
  for (float i = 0.0; i < 34.0; i++) {
    vec2 c = vec2(hash(vec2(i, 1.0)) * wide, pow(hash(vec2(i, 2.0)), 1.35) * 0.86); float r = 0.02 + 0.055 * hash(vec2(i, 3.0)), d = length(p - c) / r;
    vec3 tone = mix(vec3(0.5, 0.62, 0.26), vec3(1.0, 0.78, 0.4), hash(vec2(i, 4.0)));
    col += tone * (1.0 - smoothstep(0.72, 1.0, d)) * (0.13 + 0.05 * smoothstep(0.3, 0.8, d)) * (0.25 + 0.75 * hash(vec2(i, 5.0))) * (1.0 - c.y * 0.7);
  }
  gl_FragColor = vec4(col * 0.8, 1.0);
}`

// r material, g age, b light from above, a light of the fires.
const TANK = `${NOISE}
uniform sampler2D box, garden; uniform vec2 cells; uniform vec4 field; uniform float time, cell, plain;
vec4 here(vec2 c) { return floor(texture2D(box, (clamp(c, vec2(0.0), cells - 1.0) + 0.5) / cells) * 255.0 + 0.5); }
// Outside the tank: its glass edge, the oak of the sill with sun on it, the garden.
vec3 around(vec2 p, vec3 far) {
  vec2 o = max(-p, p - cells); float side = max(o.x, -0.35 - p.y), foot = p.y - cells.y, thick = 1.1;
  vec3 col = far;
  if (foot > 0.0) {
    float deep = (1.0 - field.y - field.w) / field.w * cells.y, down = foot / max(deep, 1.0);
    vec2 g = vec2(p.x * 0.06 + noise(p * vec2(0.05, 0.5)) * 0.5, p.y * 1.1);
    col = mix(vec3(0.33, 0.2, 0.11), vec3(0.62, 0.42, 0.24), fine(g * vec2(1.0, 2.2)) * 0.9 + noise(vec2(p.x * 0.3, p.y * 6.0)) * 0.22) * (0.95 - 0.5 * down);
    col += vec3(0.42, 0.28, 0.12) * smoothstep(0.45, 0.62, noise(vec2(p.x * 0.045 - p.y * 0.05 + 3.0, 2.0))) * 0.5;
    col *= 0.45 + 0.55 * smoothstep(0.4, 3.4, foot + max(o.x, 0.0) * 1.4);
    col += vec3(0.5, 0.36, 0.2) * (1.0 - smoothstep(0.0, 0.5, abs(foot - 1.2))) * 0.4;
  }
  float at_glass = o.x > 0.0 && foot < thick && p.y > -0.4 ? 1.0 - smoothstep(thick - 0.15, thick + 0.05, o.x) : foot > 0.0 && o.x <= 0.0 ? 1.0 - smoothstep(thick - 0.15, thick + 0.05, foot) : 0.0;
  if (at_glass > 0.0) {
    float t = clamp(o.x > 0.0 ? o.x / thick : foot / thick, 0.0, 1.0);
    float sky = foot > 0.0 ? 0.5 : mix(1.0, 0.4, smoothstep(0.0, 1.0, p.y / cells.y)) * (0.7 + 0.3 * noise(vec2(p.y * 0.05, p.x > 0.0 ? 4.0 : 9.0)));
    vec3 glass = far * vec3(0.72, 0.84, 0.8) + vec3(0.05, 0.08, 0.075) + vec3(0.8, 0.9, 0.85) * sky * (exp(-t * t * 26.0) * 0.3 + exp(-(t - 0.8) * (t - 0.8) * 60.0) * 0.55);
    col = mix(col, glass, at_glass);
  }
  return col;
}
void main() {
  vec2 p = (at - field.xy) / field.zw * cells;
  if (p.x < 0.0 || p.y < 0.0 || p.x > cells.x || p.y > cells.y) { gl_FragColor = vec4(around(p, texture2D(garden, at).rgb), 1.0); return; }
  vec2 q = p + (vec2(noise(p * 2.1), noise(p * 2.1 + 40.0)) - 0.5) * 0.5, home = floor(q);
  // How much of each material is around this point.
  vec4 a = vec4(0.0), b = vec4(0.0); vec3 c = vec3(0.0); vec2 rise = vec2(0.0); float all = 0.0, sun = 0.0, glow = 0.0, heat = 0.0, ember = 0.0;
  for (float y = -1.0; y < 1.5; y++) for (float x = -1.0; x < 1.5; x++) {
    vec4 v = here(home + vec2(x, y)); vec2 d = q - home - vec2(x, y) - 0.5; float w = exp(-dot(d, d) * 1.9), id = v.r;
    all += w; sun += v.b * w; glow += v.a * w;
    a += w * vec4(equal(vec4(id), vec4(1, 2, 3, 4))); b += w * vec4(equal(vec4(id), vec4(5, 6, 7, 8))); c += w * vec3(equal(vec3(id), vec3(9, 10, 0)));
    if (id == 3.0) heat += w * (1.0 - v.g / 46.0);
    if (id == 10.0 && v.g > 0.5) ember += w;
    if (id != 0.0 && id != 3.0 && id != 4.0) rise += d * w;
  }
  a /= all; b /= all; c /= all; sun /= all * 255.0; glow /= all * 255.0; heat /= all; ember /= all; rise /= all;
  float mass = 1.0 - a.z - a.w - c.z, soft = clamp(0.9 / cell, 0.05, 0.3), shape = smoothstep(0.5 - soft, 0.5 + soft, mass);
  float wet = a.y + c.x, t = time;
  // Behind it all the garden, bent where there is liquid in front of it.
  vec2 bend = vec2(sin(p.y * 0.5 + t * 1.3 + sin(p.x * 0.3)), cos(p.x * 0.42 - t * 1.1)) * 0.006 + rise * 0.05;
  vec3 far = texture2D(garden, at).rgb, col = far;
  col = mix(col, vec3(0.86, 0.9, 0.92) * (0.42 + sun * 0.6), smoothstep(0.04, 0.8, a.w) * (0.55 + 0.45 * noise(p * 0.55 + vec2(0.0, t * 1.6))));
  if (shape > 0.0) {
    float g1 = hash(floor(p * 3.0) + 0.5), g2 = noise(p * 5.0), bump = noise(p * 3.2 + 0.4) - noise(p * 3.2);
    vec4 wa = pow(vec4(a.x, a.y, 0.0, 0.0), vec4(6.0)), wb = pow(b, vec4(6.0)); vec2 wc = pow(c.xy, vec2(6.0));
    float sum = dot(wa, vec4(1.0)) + dot(wb, vec4(1.0)) + wc.x + wc.y + 1e-9, day = 0.34 + sun * 0.86; vec3 m = vec3(0.0);
    // Light falls on what points up and to the left.
    float edge = clamp(dot(rise, vec2(-0.35, -1.0)) * 2.6, -0.5, 0.75) * (1.0 - smoothstep(0.62, 1.0, mass)); day += edge * 0.7;
    if (wa.x > 0.0) { vec3 s = mix(vec3(0.8, 0.58, 0.3), vec3(0.98, 0.84, 0.54), noise(p * 0.35 + 7.0) * 0.45 + g1 * 0.6); s *= 0.82 + g2 * 0.22 + bump * 0.55; s = mix(s, vec3(0.42, 0.26, 0.15), step(0.955, g1) * 0.65); m += wa.x * s * day; }
    if (wa.y > 0.0) {
      vec3 s = texture2D(garden, clamp(at + bend, 0.0, 1.0)).rgb * vec3(0.5, 0.86, 1.0) + vec3(0.02, 0.17, 0.25) * (0.5 + sun * 0.8);
      float ray = pow(1.0 - abs(noise(vec2(p.x * 0.42 + p.y * 0.16 + t * 0.35, p.y * 0.12 - t * 0.2)) - 0.5) * 2.0, 5.0); s += vec3(0.3, 0.5, 0.5) * ray * sun * 0.42;
      s += vec3(0.8, 0.95, 1.0) * smoothstep(0.1, 0.34, -rise.y) * (1.0 - smoothstep(0.55, 0.96, mass)) * 0.75; m += wa.y * s;
    }
    if (wb.x > 0.0) {
      vec3 s = vec3(0.07, 0.2, 0.07); float turn, leaf; vec2 k, f;
      for (float i = 0.0; i < 3.0; i++) { // three layers of leaves, each at its own angle
        vec2 l = p * (0.75 + i * 0.12) + i * 5.3 + (noise(p * 0.8 + i * 9.0) - 0.5) * 1.2; k = floor(l); turn = hash(k + i) * 6.3; f = fract(l) - 0.5 - (vec2(hash(k + 1.0), hash(k + 2.0)) - 0.5) * 0.3;
        f = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * f; leaf = 1.0 - smoothstep(0.36, 0.46, length(vec2(f.x, f.y * (2.0 + f.x * 1.6))));
        s = mix(s, mix(vec3(0.17, 0.44, 0.13), vec3(0.56, 0.76, 0.24), hash(k + 3.0 + i)) * (0.7 + i * 0.15) * (1.0 - 0.25 * (1.0 - smoothstep(0.015, 0.05, abs(f.y)))), leaf);
      }
      m += wb.x * s * (0.25 + day);
    }
    if (wb.y > 0.0) { vec2 k = floor(p * 2.4); float h = hash(k + 2.0); vec3 s = vec3(0.86, 0.88, 0.93) * (0.72 + h * 0.36 + bump * 0.5); s += step(0.94, h) * (0.3 + 0.4 * (1.0 - plain) * sin(t * 2.0 + h * 900.0)); m += wb.y * s * day; }
    if (wb.z > 0.0) {
      float r = floor(p.y / 3.0); vec2 k = vec2(floor((p.x + mod(r, 2.0) * 3.5) / 7.0), r), f = vec2(mod(p.x + mod(r, 2.0) * 3.5, 7.0), mod(p.y, 3.0)); float gap = min(min(f.x, 7.0 - f.x), min(f.y, 3.0 - f.y));
      vec3 s = mix(vec3(0.44, 0.41, 0.38), vec3(0.62, 0.56, 0.5), hash(k)) * (0.8 + fine(p * 1.3) * 0.42 + bump * 0.4); s *= 0.55 + 0.45 * smoothstep(0.12, 0.5, gap); s += (1.0 - smoothstep(0.0, 0.5, abs(f.y - 0.5))) * 0.06; m += wb.z * s * (0.18 + day);
    }
    if (wb.w > 0.0) { vec3 s = vec3(0.13, 0.12, 0.145) * (0.6 + g1 * 0.9 + bump); s += vec3(0.5, 0.52, 0.6) * step(0.93, g1) * 0.6; m += wb.w * s * (0.5 + day); }
    if (wc.x > 0.0) {
      vec3 s = texture2D(garden, clamp(at + bend * 0.7, 0.0, 1.0)).rgb * vec3(0.8, 0.5, 0.14) + vec3(0.17, 0.085, 0.01); s *= 0.65 + sun * 0.5;
      float film = noise(p * 0.5 + vec2(t * 0.25, 0.0)); s += (0.5 + 0.5 * cos(6.3 * (film * 1.6 + vec3(0.0, 0.33, 0.67)))) * 0.045 * sun; s += vec3(1.0, 0.86, 0.5) * smoothstep(0.1, 0.34, -rise.y) * (1.0 - smoothstep(0.55, 0.96, mass)) * 0.85; m += wc.x * s;
    }
    if (wc.y > 0.0) {
      float ring = noise(vec2(p.x * 0.16, p.y * 1.5) + noise(p * 0.22) * 2.2), line = noise(vec2(p.x * 0.5, p.y * 7.0)); vec3 s = mix(vec3(0.36, 0.21, 0.11), vec3(0.7, 0.47, 0.27), ring * 0.75 + line * 0.3) * (0.8 + g2 * 0.25);
      float hot = clamp(ember * 1.6, 0.0, 1.0); s = mix(s, vec3(0.08, 0.05, 0.045), hot * 0.85);
      float vein = pow(1.0 - abs(fine(p * vec2(0.5, 0.8) + 3.0) - 0.48) * 2.0, 9.0), breath = 0.65 + 0.35 * noise(p * 0.3 + vec2(0.0, t * 1.5)); m += wc.y * (s * day + (vec3(1.0, 0.34, 0.05) * vein * 1.5 + vec3(0.5, 0.1, 0.01) * 0.5) * hot * breath);
    }
    m /= sum;
    if (wet < 0.5) m *= 1.0 - (1.0 - smoothstep(0.5, 0.72, mass)) * 0.28;
    col = mix(col * (1.0 - 0.3 * smoothstep(0.1, 0.5, mass)), m, shape);
  }
  col += (col * 1.7 + 0.05) * vec3(1.0, 0.5, 0.16) * glow * 1.5;
  float body = min(heat * 2.3, 1.15) + ember * 0.5; float tongue = body + (noise(vec2(p.x * 0.8, p.y * 0.55 + t * 8.0)) * 0.7 + noise(vec2(p.x * 1.9, p.y * 1.2 + t * 13.0)) * 0.4 - 0.55) * smoothstep(0.02, 0.3, body);
  if (tongue > 0.05) { vec3 f = mix(vec3(0.85, 0.13, 0.02), vec3(1.0, 0.56, 0.08), smoothstep(0.15, 0.55, tongue)); f = mix(f, vec3(1.0, 0.93, 0.62), smoothstep(0.6, 1.25, tongue)); float o = smoothstep(0.06, 0.42, tongue); col = mix(col, f, o * 0.94) + f * o * 0.16; }
  // The pane in front.
  vec2 z = p / cells; float pane = smoothstep(0.02, 0.0, abs(z.x + z.y * 0.36 - 0.93)) * 0.05 + smoothstep(0.045, 0.02, abs(z.x + z.y * 0.36 - 1.02)) * 0.035, rim = 1.0 - smoothstep(0.0, 0.5, p.y); vec2 v = z * (1.0 - z) * 4.0;
  gl_FragColor = vec4(col * (0.82 + 0.18 * pow(v.x * v.y, 0.3)) + pane + vec3(0.62, 0.7, 0.66) * rim * 0.34, 1.0);
}`

const SOLID = [0, 60, 14, 0, 7, 34, 60, 90, 60, 22, 80] // how much light each material keeps back
export default function makePicture() {
  const s = makeShader(TANK)
  if (!s) return null
  let laid = '', shown = null, bytes = null, warm = null, spare = null
  // Light from above runs down every column and fades in what it meets; the light
  // of fires spreads over a coarse grid.
  const lights = ({ cols, rows, grid, age }) => {
    if (bytes?.length !== cols * rows * 4) bytes = new Uint8Array(cols * rows * 4)
    const W = Math.ceil(cols / 5), H = Math.ceil(rows / 5)
    if (warm?.length !== W * H) { warm = new Float32Array(W * H); spare = new Float32Array(W * H) }
    warm.fill(0)
    for (let i = 0; i < grid.length; i++) {
      const m = grid[i], up = i - cols, x = i % cols, from = i < cols ? 255 : Math.min(255, bytes[up * 4 + 2] * 0.6 + bytes[(x ? up - 1 : up) * 4 + 2] * 0.28 + bytes[(x < cols - 1 ? up + 1 : up) * 4 + 2] * 0.12 + (m ? 0 : 5)), j = i * 4
      bytes[j] = m; bytes[j + 1] = age[i]; bytes[j + 2] = Math.max(56, from - SOLID[m] * 0.42)
      if (m === FIRE || (m === WOOD && age[i])) warm[Math.floor(i / cols / 5) * W + Math.floor(x / 5)] += m === FIRE ? 0.085 : 0.035
    }
    for (let k = 0; k < 5; k++) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; spare[i] = (warm[i] * 2 + warm[x ? i - 1 : i] + warm[x < W - 1 ? i + 1 : i] + warm[y ? i - W : i] + warm[y < H - 1 ? i + W : i]) / 5.4 }
      [warm, spare] = [spare, warm]
    }
    for (let y = 0; y < rows; y++) {
      const v = Math.max(0, (y + 0.5) / 5 - 0.5), y0 = Math.floor(v), y1 = Math.min(H - 1, y0 + 1), fy = v - y0
      for (let x = 0; x < cols; x++) {
        const u = Math.max(0, (x + 0.5) / 5 - 0.5), x0 = Math.floor(u), x1 = Math.min(W - 1, x0 + 1), fx = u - x0
        bytes[(y * cols + x) * 4 + 3] = Math.min(255, 255 * ((warm[y0 * W + x0] * (1 - fx) + warm[y0 * W + x1] * fx) * (1 - fy) + (warm[y1 * W + x0] * (1 - fx) + warm[y1 * W + x1] * fx) * fy))
      }
    }
    return bytes
  }
  // field: x, y, width and height of the tank as shares of the whole picture.
  // same: nothing in the box has changed since the last picture.
  const paint = (ctx, w, h, box, time, plain, field, same) => {
    if (laid !== `${w}x${h}`) { laid = `${w}x${h}`; s.once('garden', GARDEN, w, h, { size: [w, h] }) }
    if (!same || shown !== box) s.cells('box', box.cols, box.rows, lights(box))
    shown = box
    const [a, b] = s.room(w, h)
    if (!s.draw(a, b, { cells: [box.cols, box.rows], time, cell: (a * field[2]) / box.cols, plain, field })) return false
    ctx.drawImage(s.canvas, 0, 0, w, h)
    return true
  }
  return {
    paint,
    close: s.close,
    pace: s.pace,
    // One small picture of every material, for the buttons.
    samples(size) {
      const out = {}, c = document.createElement('canvas')
      c.width = c.height = size
      for (const { id } of MATERIALS) {
        const b = newBox(12, 12), air = [WATER, OIL].includes(id) ? 3 : 0
        b.grid.fill(id, air * 12)
        if (id === PLANT || id === STEAM || id === FIRE) b.grid.fill(0, 0, 12)
        if (id === FIRE) b.age.forEach((_, i) => { b.age[i] = 42 - Math.floor(i / 12) * 1.8 })
        if (!paint(c.getContext('2d'), size, size, b, 3, 1, [0, 0, 1, 1])) return null
        out[id] = c.toDataURL('image/png')
      }
      return out
    },
  }
}

// Grains as small squares, for a browser without WebGL.
export function makePlain() {
  const c = document.createElement('canvas')
  return (ctx, w, h, { cols, rows, grid, tick }, [fx, fy, fw, fh]) => {
    c.width = cols
    c.height = rows
    const g = c.getContext('2d'), img = g.createImageData(cols, rows)
    for (let i = 0; i < grid.length; i++) {
      const m = grid[i], j = i * 4
      if (!m) continue
      const { base } = MATERIALS[m - 1], n = ((i * 2654435761 + (m === FIRE || m === STEAM ? tick * 374761393 : 0)) >>> 0) % 40, k = (0.86 + n / 140) * (i >= cols && !grid[i - cols] ? 1.16 : 1)
      for (let q = 0; q < 3; q++) img.data[j + q] = base[q] * k
      img.data[j + 3] = m === STEAM ? 130 : m === WATER || m === OIL ? 215 : 255
    }
    g.putImageData(img, 0, 0)
    const back = ctx.createLinearGradient(0, 0, 0, h)
    back.addColorStop(0, '#5d6b45'); back.addColorStop(1, '#16261a')
    ctx.fillStyle = back
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#6b4728'
    ctx.fillRect(0, h * (fy + fh), w, h)
    ctx.strokeStyle = 'rgba(190,225,215,0.55)'
    ctx.lineWidth = Math.max(2, w * 0.003)
    ctx.strokeRect(w * fx, h * fy, w * fw, h * fh)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(c, w * fx, h * fy, w * fw, h * fh)
  }
}
