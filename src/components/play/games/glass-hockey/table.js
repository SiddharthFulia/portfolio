// The table: a slab of dark glass with light in its edges, a polished rim, lines
// that are cut into the surface and catch the light of the puck, and two goals.
import { BufferGeometry, CanvasTexture, ExtrudeGeometry, Float32BufferAttribute, Group, LinearFilter, Mesh, PlaneGeometry, Shape } from 'three'
import { glass, OUT } from './glass.js'

export const RIM = 0.034, BORDER = 0.05, BEHIND = 0.15, THICK = 0.1
const FONT = '600 188px Geist, ui-sans-serif, system-ui, sans-serif'

// Both scores in one texture: filled in red, the outline in green.
function digits(light) {
  const canvas = document.createElement('canvas')
  canvas.width = 512; canvas.height = 256
  const g = canvas.getContext('2d'), texture = new CanvasTexture(canvas)
  texture.minFilter = LinearFilter
  texture.generateMipmaps = false
  light.uDigits.value = texture
  return (score) => {
    g.globalCompositeOperation = 'source-over'
    g.fillStyle = '#000'
    g.fillRect(0, 0, 512, 256)
    g.globalCompositeOperation = 'lighter'
    g.font = FONT
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    score.forEach((n, i) => {
      g.fillStyle = '#f00'
      g.fillText(n, 128 + i * 256, 138)
      g.strokeStyle = '#0f0'
      g.lineWidth = 5
      g.strokeText(n, 128 + i * 256, 138)
    })
    texture.needsUpdate = true
  }
}

const SURFACE = /* glsl */`
uniform sampler2D uDigits; uniform vec2 uTurn, uScore;
float cut(float d, float w) { float a = fwidth(d); return 1.0 - smoothstep(w - a, w + a, d); }
vec2 number(vec2 p, vec2 at, float cell) {
  vec2 q = p - at; q = vec2(uTurn.x * q.x + uTurn.y * q.y, -uTurn.y * q.x + uTurn.x * q.y) / 0.34;
  if (abs(q.x) > 0.49 || abs(q.y) > 0.49) return vec2(0.0);
  return texture2D(uDigits, vec2((q.x + 0.5 + cell) * 0.5, q.y + 0.5)).rg;
}
void main() {
  vec2 p = vP; float W = uTable.x, L = uTable.y, G = uTable.w;
  float inside = roundBox(p, vec2(W, L), uTable.z);
  float slot = roundBox(vec2(p.x, abs(p.y) - L - 0.03), vec2(G, 0.09), 0.03);
  float shape = min(inside, slot), soft = fwidth(shape);
  if (shape > 0.012) discard;
  bool goal = abs(p.y) > L;
  vec3 V = normalize(cameraPosition - vWorld), tint = sideTint(p.y);
  vec3 body, line;

  // the wave of a goal and the small ones of hits
  float r = length(p - vec2(0.0, uGoal.x * L)), wave = exp(-pow((r - uGoal.y * 1.7) / 0.07, 2.0)) * exp(-uGoal.y * 1.1);
  float ripple = 0.0;
  for (int i = 0; i < 4; i++) {
    float q = length(p - uHit[i].xy);
    ripple += uHit[i].w * exp(-pow((q - 0.05 - uHit[i].z * 0.9) / 0.018, 2.0)) * exp(-uHit[i].z * 7.0);
  }
  vec2 toPuck = p - uPuck.xy; float near = dot(toPuck, toPuck);
  float pool = uPuck.z / (1.0 + near * 170.0), core = uPuck.z * exp(-near * 420.0);

  if (goal) {
    float deep = smoothstep(L, L + 0.11, abs(p.y));
    float now = uGoal.x * p.y > 0.0 ? exp(-uGoal.y * 1.6) : 0.0;
    body = tint * mix(0.32, 0.02, deep) * (0.7 + 0.3 * sin(p.x * 60.0) * 0.2) + goalTint() * now * (2.4 - 1.6 * deep) + uPuckTint * pool * 0.5;
    body *= smoothstep(0.0, -0.02, slot);
    gl_FragColor = vec4(body, 1.0 - smoothstep(-soft, soft, shape));
    ${OUT}
    return;
  }

  // Light enters through the edges and gets weaker on its way through the glass.
  body = vec3(0.0045, 0.0065, 0.0105) + tint * (0.012 + 0.10 * exp(inside * 14.0) + 0.05 * exp(inside * 4.0));
  body += uPuckTint * (pool * 0.045 + core * 0.55) + goalTint() * wave * 0.22 + uPuckTint * ripple * 0.10;

  // the pattern: rays in the middle, arcs in front of the goals, and fine lines
  float c = length(p), q = abs(p.y), angle = atan(p.y, p.x);
  float d = abs(abs(p.y) - 0.0055) + step(c, 0.15) * 9.0;
  d = min(d, abs(c - 0.15)); d = min(d, abs(c - 0.022));
  float crease = length(vec2(p.x, q - L)), arc = G + 0.105;
  d = min(d, abs(crease - arc));
  d = min(d, abs(length(vec2(p.x, q - 0.42)) - 0.03));
  d = min(d, abs(inside + 0.028));
  float deepCut = cut(d, 0.0016);
  float fine = 0.0;
  float ray = abs(fract(angle * 72.0 / 6.28318 ) - 0.5) / 72.0 * 6.28318 * c;
  float open = smoothstep(0.012, 0.004, fwidth(p.x) * 3.0);
  if (c < 0.146 && c > 0.03) fine = cut(ray, 0.0005) * (0.35 + 0.65 * smoothstep(0.03, 0.146, c));
  if (crease < arc - 0.006 && crease > 0.03) fine = max(fine, cut(abs(fract(crease * 62.0) - 0.5) / 62.0, 0.0005) * smoothstep(G * 0.6, arc, crease));
  fine *= open;
  vec2 hole = (fract(p / 0.05 + 0.5) - 0.5) * 0.05;
  float holes = cut(length(hole), 0.0017) * step(inside, -0.045) * (1.0 - deepCut) * open;

  // A cut has two walls: the one towards the lamp is bright, the other dark.
  vec2 g = vec2(dFdx(d), dFdy(d)); float wall = 0.5 + 0.5 * dot(g / max(length(g), 1e-5), vec2(-0.7, 0.7));
  float lit = 0.16 + 0.30 * wall + pool * 2.4 + wave * 2.6 + ripple * 1.4;
  vec3 glow = mix(tint, uPuckTint, clamp(pool * 1.6, 0.0, 1.0));
  glow = mix(glow, goalTint(), clamp(wave * 1.5, 0.0, 1.0));
  for (int i = 0; i < 4; i++) {
    vec2 m = p - uMallet[i].xy; float n = dot(m, m), here = uMallet[i].z;
    lit += here * 0.5 * exp(-n * 90.0);
    body += uMalletTint[i] * here * 0.10 * exp(-n * 110.0);
    // the shadow lies a little aside, and the light that went through the glass gathers at its far edge
    vec2 s = m - vec2(0.013, -0.016); float e = length(s);
    float shade = here * smoothstep(0.086, 0.052, e);
    body *= 1.0 - 0.72 * shade; lit *= 1.0 - 0.45 * shade;
    body += uMalletTint[i] * here * 0.34 * exp(-pow((e - 0.079) / 0.007, 2.0)) * smoothstep(0.1, 0.95, dot(s / max(e, 1e-4), vec2(0.63, -0.77)));
  }
  float ps = length(toPuck - vec2(0.010, -0.013)); body *= 1.0 - 0.55 * step(0.01, uPuck.z) * smoothstep(0.056, 0.034, ps);
  line = glow * lit;
  vec3 col = body + line * (deepCut * 0.95 + fine * 0.40) + (glow * (lit - 0.1) * 0.5 - 0.004) * holes;

  // the score, cut into both halves
  vec2 a = number(p, vec2(0.0, -0.255), 0.0), b = number(p, vec2(0.0, 0.255), 1.0);
  vec3 na = uA * (0.20 + pool * 1.5 + uScore.x * 2.2), nb = uB * (0.20 + pool * 1.5 + uScore.y * 2.2);
  col += na * (a.g * 0.9 + a.r * (0.16 + uScore.x * 0.5)) + nb * (b.g * 0.9 + b.r * (0.16 + uScore.y * 0.5));

  float f = mirror(V.y);
  col = col * (1.0 - f) + room(reflect(-V, vec3(0.0, 1.0, 0.0)), 1.0) * f;
  col *= smoothstep(0.004, -0.010, inside) * 0.55 + 0.45;
  gl_FragColor = vec4(col, 1.0 - smoothstep(-soft, soft, shape));
  ${OUT}
}`

const RIM_VERTEX = /* glsl */`
attribute vec2 aWay; varying vec2 vWay; varying vec2 vP; varying vec3 vWorld, vNormal; varying float vHeight;
void main() {
  vWay = aWay; vP = vec2(position.x, -position.z); vHeight = position.y;
  vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`
const RIM_FRAGMENT = /* glsl */`
varying vec2 vWay;
void main() {
  vec3 N = normalize(vNormal), V = normalize(cameraPosition - vWorld), tint = sideTint(vP.y);
  float f = mirror(dot(N, V));
  float way = uGoal.x < 0.0 ? vWay.x : 1.0 - vWay.x, t = uGoal.y;
  // The light of a goal: two sparks leave the goal, meet at the other end and come back weaker.
  float run = 0.0;
  for (int i = 0; i < 2; i++) {
    float at = t * 1.15 - float(i) * 1.0, w = i == 0 ? way : 1.0 - way, x = at - w;
    run += (x > 0.0 ? exp(-x * 5.0) : exp(x * 70.0)) * step(0.0, at) * (i == 0 ? 1.0 : 0.55) * exp(-max(0.0, t - 1.0) * 1.2);
  }
  run *= exp(-t * 0.35);
  float lines = exp(-pow((abs(vWay.y) - 0.80) / 0.13, 2.0));
  vec2 d = vP - uPuck.xy; float near = uPuck.z * exp(-dot(d, d) * 130.0), hit = hits(vP, 160.0);
  vec3 col = tint * (0.05 + 0.62 * lines) + room(reflect(-V, N), 0.0) * f * 1.5;
  col += tint * 0.12 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.0);
  col += uPuckTint * (near * (0.35 + 1.5 * lines) + hit * (0.5 + 2.2 * lines));
  col += goalTint() * run * (0.9 + 3.6 * lines) + vec3(1.0) * pow(run, 3.0) * lines * 1.4;
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}`

// The middle of the rim from one goal to the other, on the side of +x; round at both ends.
function rimWay({ W, L, CORNER }, goal) {
  const half = RIM / 2, x = W + half, y = L + half, r = CORNER + half, out = []
  const corner = (cx, cy, from) => { for (let i = 0; i <= 14; i++) { const a = from + (i / 14) * (Math.PI / 2); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]) } }
  out.push([goal + half, -y, 0, -1])
  corner(x - r, -y + r, -Math.PI / 2)
  for (let i = 1; i < 24; i++) out.push([x, (-y + r) + (i / 24) * 2 * (y - r), 1, 0])
  corner(x - r, y - r, 0)
  out.push([goal + half, y, 0, 1])
  return out
}
// Across the rim: from the inner foot over the top to the outer foot. Aside, height.
const PROFILE = [[-1, 0], [-1, 0.026], [-0.93, 0.032], [-0.74, 0.036], [-0.4, 0.0375], [0, 0.038], [0.4, 0.0375], [0.74, 0.036], [0.93, 0.032], [1, 0.026], [1, 0]]

function rimGeometry(look, goal) {
  const position = [], normal = [], way = [], index = [], half = RIM / 2
  const points = rimWay(look, goal)
  const rows = []
  let gone = 0
  points.forEach((p, i) => { if (i) gone += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]); rows.push({ p, gone }) })
  const all = gone
  // A round end: the profile turned by half around the last point.
  const cap = (p, s, from) => Array.from({ length: 9 }, (_, i) => { const a = from + (i / 8) * Math.PI; return { p: [p[0], p[1], Math.cos(a), Math.sin(a)], gone: s, half: true } })
  const start = points[0], stop = points.at(-1)
  const strips = [rows, cap(start, 0, Math.PI / 2), cap(stop, all, Math.PI / 2)]
  for (const side of [1, -1]) for (const strip of strips) {
    const base = position.length / 3, profile = strip === rows ? PROFILE : PROFILE.slice(5)
    strip.forEach(({ p, gone: s }) => {
      profile.forEach(([u, h], k) => {
        const [u0, h0] = profile[Math.max(0, k - 1)], [u1, h1] = profile[Math.min(profile.length - 1, k + 1)]
        const du = (u1 - u0) * half, dh = h1 - h0, len = Math.hypot(du, dh) || 1, nu = -dh / len, nh = du / len
        position.push((p[0] + p[2] * u * half) * side, h, -(p[1] + p[3] * u * half))
        normal.push(p[2] * nu * side, nh, -p[3] * nu)
        way.push(s / all, u)
      })
    })
    const n = profile.length
    for (let i = 0; i < strip.length - 1; i++) for (let k = 0; k < n - 1; k++) {
      const a = base + i * n + k, b = a + n
      if (side > 0) index.push(a, a + 1, b, b, a + 1, b + 1); else index.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  g.setAttribute('aWay', new Float32BufferAttribute(way, 2))
  g.setIndex(index)
  return g
}

const SLAB = /* glsl */`
uniform vec3 uSize;
void main() {
  vec3 N = normalize(vNormal), V = normalize(cameraPosition - vWorld), tint = sideTint(vP.y);
  float d = roundBox(vP, uSize.xy, uSize.z), top = smoothstep(0.5, 0.9, N.y), f = mirror(dot(N, V));
  float edge = exp(-pow((d + 0.006) / 0.0045, 2.0)), run = exp(-uGoal.y * 1.1) * (0.5 + 0.5 * sin(uGoal.y * 9.0));
  vec3 lit = mix(tint, goalTint(), clamp(run * 1.4, 0.0, 1.0));
  vec3 upper = vec3(0.005, 0.0065, 0.010) + tint * 0.10 * exp(d * 34.0) + lit * edge * (0.85 + 1.6 * run);
  float low = clamp(-vHeight / ${THICK.toFixed(3)}, 0.0, 1.0);
  vec3 side = tint * (0.10 + 0.55 * exp(-low * 7.0) + 0.42 * exp(-pow((low - 0.93) / 0.05, 2.0))) * (1.0 + run);
  vec3 col = mix(side, upper, top) + room(reflect(-V, N), top) * f * mix(0.9, 0.8, top);
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}`

const FLOOR = /* glsl */`
uniform vec3 uSize;
void main() {
  float d = max(0.0, roundBox(vP, uSize.xy, uSize.z));
  vec3 col = vec3(0.0030, 0.0030, 0.0048) + sideTint(vP.y * 0.8) * (0.085 * exp(-d * 5.5) + 0.02 * exp(-d * 1.6)) * (1.0 + exp(-uGoal.y * 1.2) * 1.5);
  col *= smoothstep(-0.02, 0.05, d) * 0.8 + 0.2;
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}`

export default function makeTable(light, look, goal) {
  const group = new Group(), { W, L, CORNER } = look
  const x = W + RIM + BORDER, y = L + BEHIND, r = CORNER + RIM + BORDER
  const size = { uSize: { value: { x, y, z: r } } }
  const surface = new Mesh(new PlaneGeometry(2 * W + 0.05, 2 * L + 0.3).rotateX(-Math.PI / 2), glass(light, SURFACE, { transparent: true }))
  surface.position.y = 0.001

  const shape = new Shape(), steps = 0.006
  const a = x - steps, b = y - steps, q = r - steps
  // Begun on a straight side: in a corner the seam would show.
  shape.moveTo(0, -b); shape.lineTo(a - q, -b); shape.absarc(a - q, -b + q, q, -Math.PI / 2, 0)
  shape.lineTo(a, b - q); shape.absarc(a - q, b - q, q, 0, Math.PI / 2)
  shape.lineTo(-a + q, b); shape.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI)
  shape.lineTo(-a, -b + q); shape.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5)
  const solid = new ExtrudeGeometry(shape, { depth: THICK - 2 * steps, bevelEnabled: true, bevelSize: steps, bevelThickness: steps, bevelSegments: 3, curveSegments: 14 })
  solid.rotateX(-Math.PI / 2).translate(0, -THICK + steps, 0)
  const slab = new Mesh(solid, glass(light, SLAB, { uniforms: size }))
  const rim = new Mesh(rimGeometry(look, goal), glass(light, RIM_FRAGMENT, { vertexShader: RIM_VERTEX }))
  const floor = new Mesh(new PlaneGeometry(14, 14).rotateX(-Math.PI / 2), glass(light, FLOOR, { uniforms: size }))
  floor.position.y = -0.32
  group.add(floor, slab, surface, rim)
  surface.renderOrder = 1
  return { group, score: digits(light), corners: [-1, 1].flatMap((i) => [-1, 1].map((k) => [i * x, k * y])) }
}
