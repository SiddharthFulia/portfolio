// A slab of slate in the sun, as far as the stage goes, and lichen on it: one cushion
// for every living cell. `field` is where the grid is cut into the slab.
// Young ones are sulphur yellow, then orange, and the oldest pale green. A cell
// that died leaves a stain that fades.
import makeShader from '../../../components/arcade/shader'

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fine(vec2 p) { float s = 0.0, w = 0.5; for (int i = 0; i < 6; i++) { s += noise(p) * w; p = p * 2.03 + 17.0; w *= 0.5; } return s; }
`
// The slab once for each size: layers that split off, grain, cracks, quartz, and a
// fine cut line round every cell where the cells are large enough.
const SLAB = `${NOISE}
uniform vec2 size, grid; uniform vec4 field; uniform float cell;
float rock(vec2 p) {
  vec2 d = vec2(p.x * 0.82 + p.y * 0.57, p.y * 0.82 - p.x * 0.57), w = d + (fine(d * 1.1 + 4.0) - 0.5) * 0.5;
  float layers = fine(w * vec2(0.22, 0.75) + 2.0) * 4.2, plate = floor(layers) + smoothstep(0.0, 0.1, fract(layers));
  float line = abs(w.y + 0.35 * sin(w.x * 1.7) - 1.15) + 0.02 * noise(d * 14.0), split = abs(w.x - 0.2 * w.y - 2.9) + 0.03 * noise(d * 11.0);
  return plate * 0.09 + fine(w * vec2(3.0, 16.0)) * 0.05 + fine(p * 13.0) * 0.07 - 0.09 * (1.0 - smoothstep(0.012, 0.03, line)) - 0.07 * (1.0 - smoothstep(0.014, 0.03, split));
}
void main() {
  vec2 p = at * size / min(size.x, size.y) * 3.4; float e = 0.008;
  float h = rock(p), x = rock(p + vec2(e, 0)) - h, y = rock(p + vec2(0, e)) - h;
  float light = clamp(0.86 + (x + y) * 9.0, 0.3, 1.5);
  vec3 col = mix(vec3(0.3, 0.325, 0.355), vec3(0.46, 0.475, 0.485), fine(p * 0.8 + 9.0) * 1.25 - 0.1);
  col = mix(col, vec3(0.5, 0.42, 0.34), smoothstep(0.5, 0.78, fine(p * 1.3 + 50.0)) * 0.55);
  col *= light * (0.88 + fine(p * 26.0) * 0.26);
  float spark = hash(floor(at * size * 0.5)); col += step(0.9985, spark) * 0.22;
  vec2 q = (at - field.xy) / field.zw * grid, o = max(-q, q - grid); float beyond = max(o.x, o.y);
  float groove = 1.0 - smoothstep(1.0, 2.6, abs(beyond * cell - 1.5)); col = mix(col, col * 0.42, groove * 0.85) + (1.0 - smoothstep(0.4, 1.6, abs(beyond * cell - 4.2))) * 0.05;
  if (cell > 6.0 && beyond < 0.0) { vec2 d = abs(fract(q - 0.5) - 0.5) * cell; float cut = 1.0 - smoothstep(0.4, 1.3, min(d.x, d.y)); vec2 l = abs(fract(q - 0.5 - 1.2 / cell) - 0.5) * cell; col = mix(col, col * 0.62, cut * 0.75) + (1.0 - smoothstep(0.3, 1.0, min(l.x, l.y))) * 0.022; }
  gl_FragColor = vec4(col, 1.0);
}`

// r alive, g age, b trace, a: 1 was alive before, 2 shown as a place for a pattern.
const LICHEN = `${NOISE}
uniform sampler2D life, stone; uniform vec2 grid, cells; uniform vec4 field; uniform float upright, grow, time, cell, wide;
vec4 here(vec2 c) { if (c.x < 0.0 || c.y < 0.0 || c.x >= grid.x || c.y >= grid.y) return vec4(0.0); vec2 g = upright > 0.5 ? c.yx : c; return floor(texture2D(life, (g + 0.5) / cells) * 255.0 + 0.5); }
float large(vec4 s) { float was = mod(s.a, 2.0); return s.r > 0.5 ? (was > 0.5 ? 1.0 : grow) : s.g > 0.5 ? 0.74 : was > 0.5 ? 1.0 - grow : 0.0; }
float shade(vec2 d, vec4 s) { float size = large(s); return size < 0.02 ? -1.0 : 1.0 - length(d) / (0.525 * size); }
// How far a point is inside the cushion of a cell: 1 in the middle, 0 at its rim.
float inside(vec2 p, vec2 c, vec4 s, out vec2 d) {
  float size = large(s), r1 = hash(c + 3.7), r2 = hash(c * 1.7 + 11.0);
  d = p - c - 0.5 - (vec2(r1, r2) - 0.5) * 0.06;
  if (size < 0.02) return -1.0;
  float a = atan(d.y, d.x), rim = 0.525 + 0.03 * sin(a * 4.0 + r1 * 6.3) + 0.02 * sin(a * 9.0 + r2 * 6.3) + 0.014 * sin(a * 17.0 + r1 * 40.0);
  return 1.0 - length(d) / (rim * size);
}
void main() {
  vec2 p = (at - field.xy) / field.zw * grid, home = floor(p), d, dd = vec2(0.0), who = home; float best = -1.0, dark = 0.0; vec4 s = vec4(0.0);
  vec2 q = p - vec2(0.2, 0.25);
  for (float y = -1.0; y < 1.5; y++) for (float x = -1.0; x < 1.5; x++) {
    vec2 c = home + vec2(x, y); vec4 v = here(c); float f = inside(p, c, v, d);
    if (f > best) { best = f; dd = d; s = v; who = c; }
    dark = max(dark, smoothstep(-0.12, 0.42, shade(q - c - 0.5, v)));
  }
  vec3 col = texture2D(stone, at).rgb;
  // A stain where one died, and the ring of light that shows where a pattern will stand.
  vec4 own = here(home); vec2 m = p - home - 0.5; float r = length(m), left = own.b / 8.0;
  col = mix(col, vec3(0.56, 0.55, 0.47), left * 0.42 * (1.0 - smoothstep(0.3, 0.44, r + (hash(floor(p * 7.0)) - 0.5) * 0.1)));
  col *= 1.0 - dark * 0.55;
  float grain = noise(p * 11.0), age = s.g;
  if (best > 0.0) {
    float seed = hash(who + 0.5), top = sqrt(clamp(1.0 - (1.0 - best) * (1.0 - best), 0.0, 1.0));
    vec2 slope = dd / max(length(dd), 0.001) * pow(1.0 - best, 5.0) * 1.3;
    if (cell > 8.0) { vec2 t = p * 9.0 + who; float e = 0.4, b = noise(t); slope -= vec2(noise(t + vec2(e, 0)) - b, noise(t + vec2(0, e)) - b) * 0.75; }
    vec3 n = normalize(vec3(slope, 0.62)), sun = normalize(vec3(-0.55, -0.62, 0.62));
    vec3 young = vec3(0.93, 0.87, 0.2), grown = vec3(0.97, 0.52, 0.12), old = vec3(0.68, 0.88, 0.74);
    vec3 c = mix(mix(young, grown, smoothstep(5.0, 12.0, age)), old, smoothstep(24.0, 34.0, age));
    if (s.r < 0.5) c = s.g > 0.5 ? vec3(0.42, 0.56, 0.7) : mix(c, vec3(0.5, 0.42, 0.33), grow);
    c *= 0.86 + seed * 0.22;
    c = mix(mix(c, vec3(0.93, 0.95, 0.72), 0.36), c, smoothstep(0.04, 0.34, best)); // a pale growing edge
    // In the middle stand small cups, in a darker tone of the same colour.
    if (cell > 9.0) for (float i = 0.0; i < 4.0; i++) {
      vec2 to = dd - (vec2(hash(who + i * 3.1), hash(who * 1.3 + i * 5.7 + 2.0)) - 0.5) * 0.52; float cup = length(to), wide = 0.07 + 0.045 * hash(who + i);
      c = mix(c, c * vec3(0.94, 0.62, 0.42), 1.0 - smoothstep(wide * 0.72, wide, cup)); c *= 1.0 + 0.4 * dot(to, vec2(-0.6, -0.7)) / wide * (1.0 - smoothstep(wide, wide * 1.35, cup)) * smoothstep(wide * 0.5, wide, cup);
    }
    c *= 0.88 + grain * 0.24;
    c *= 0.4 + 0.78 * clamp(dot(n, sun), 0.0, 1.0) + 0.1 * top;
    c += pow(clamp(dot(n, normalize(sun + vec3(0, 0, 1))), 0.0, 1.0), 18.0) * 0.1;
    col = mix(col, c, smoothstep(0.0, clamp(3.0 / cell, 0.06, 0.4), best));
  }
  if (own.a > 1.5) { float ring = 1.0 - smoothstep(0.0, 2.2 / cell, abs(r - 0.34)); col = mix(col, vec3(1.0), max(ring * 0.95, (1.0 - smoothstep(0.3, 0.36, r)) * 0.42)); }
  // Sun through leaves that move a little.
  vec2 w = vec2(at.x * wide, at.y), sway = vec2(sin(time * 0.5) + time * 0.12, sin(time * 0.37)) * 0.09;
  float leaves = noise(w * 3.4 + sway) * 0.42 + noise(w * 8.0 - sway * 1.7) * 0.34 + noise(w * 17.0 + sway * 2.4) * 0.24;
  float sunny = smoothstep(0.38, 0.58, leaves + 0.17 - length((at - vec2(0.42, 0.45)) * vec2(1.0, 0.8)) * 0.3);
  col *= mix(vec3(0.83, 0.81, 0.8), vec3(1.27, 1.18, 1.02), sunny);
  gl_FragColor = vec4(col, 1.0);
}`

export default function makeSlab() {
  const s = makeShader(LICHEN)
  if (!s) return null
  let bytes = null, laid = '', shown = null
  return {
    close: s.close,
    pace: s.pace,
    // Draws one picture; values are { life, ghost: a Set of cells, upright, grow, time,
    // field: x, y, width and height of the grid as shares of the picture,
    // same: no cell has changed since the last picture }.
    paint(ctx, w, h, { life, ghost, upright, grow, time, field, same }) {
      const { cols, rows, alive, age, trace, before } = life, grid = upright ? [rows, cols] : [cols, rows], [a, b] = s.room(w, h)
      const place = `${w}x${h}/${grid}/${field}`
      if (laid !== place) { laid = place; s.once('stone', SLAB, w, h, { size: [w, h], grid, field, cell: (w * field[2]) / grid[0] }) }
      if (!same || shown !== life) {
        shown = life
        if (bytes?.length !== alive.length * 4) bytes = new Uint8Array(alive.length * 4)
        for (let i = 0, j = 0; i < alive.length; i++, j += 4) { bytes[j] = alive[i]; bytes[j + 1] = Math.min(255, age[i]); bytes[j + 2] = trace[i]; bytes[j + 3] = before[i] + (ghost.has(i) ? 2 : 0) }
        s.cells('life', cols, rows, bytes)
      }
      if (!s.draw(a, b, { grid, cells: [cols, rows], upright: upright ? 1 : 0, grow, time, field, cell: (a * field[2]) / grid[0], wide: w / h })) return false
      ctx.drawImage(s.canvas, 0, 0, w, h)
      return true
    },
  }
}

// The same cells as plain round tufts, for a browser without WebGL.
export function paintPlain(ctx, w, h, { life, ghost, upright, field }) {
  const { cols, rows, alive, age, trace } = life, u = (w * field[2]) / (upright ? rows : cols), x0 = w * field[0], y0 = h * field[1]
  const sun = ctx.createLinearGradient(0, 0, w, h)
  sun.addColorStop(0, '#59606b'); sun.addColorStop(1, '#30353f')
  ctx.fillStyle = sun
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = 'rgba(16,18,24,0.6)'
  ctx.lineWidth = Math.max(2, u * 0.12)
  ctx.strokeRect(x0 - ctx.lineWidth, y0 - ctx.lineWidth, w * field[2] + ctx.lineWidth * 2, h * field[3] + ctx.lineWidth * 2)
  const tufts = (color, size, has) => {
    ctx.fillStyle = color
    ctx.beginPath()
    for (let i = 0; i < alive.length; i++) {
      if (!has(i)) continue
      const x = i % cols, y = (i - x) / cols, a = x0 + ((upright ? y : x) + 0.5) * u, b = y0 + ((upright ? x : y) + 0.5) * u
      ctx.moveTo(a + u * size, b); ctx.arc(a, b, u * size, 0, 7)
    }
    ctx.fill()
  }
  tufts('rgba(150,146,124,0.35)', 0.36, (i) => !alive[i] && trace[i])
  tufts('#6d8fb0', 0.36, (i) => !alive[i] && age[i])
  tufts('#ecdc38', 0.46, (i) => alive[i] && age[i] <= 8)
  tufts('#f58a22', 0.46, (i) => alive[i] && age[i] > 8 && age[i] <= 30)
  tufts('#b2dfc0', 0.46, (i) => alive[i] && age[i] > 30)
  tufts('rgba(255,255,255,0.7)', 0.32, (i) => ghost.has(i))
}
