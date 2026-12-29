// GLSL for the liquid. Positions are CSS pixels with y pointing up.

export const VERT = `#version 300 es
in vec2 aPos;
out vec2 uv;
void main() { uv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 o;
`;

// Distance from p to the stretch the pointer covered this frame.
const SEG = `
float seg(vec2 p, vec4 s) {
  vec2 d = s.zw - s.xy, q = p - s.xy;
  return length(q - d * clamp(dot(q, d) / max(dot(d, d), 1e-4), 0.0, 1.0));
}`;

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

// The flow carries itself along, fades, and is dragged by the pointer.
export const FLOW = `${HEAD}${SEG}
uniform sampler2D uVel;
uniform vec2 uSize, uPush;
uniform vec4 uSeg;
uniform float uDt, uRad, uFade;
void main() {
  vec2 v = texture(uVel, uv - uDt * texture(uVel, uv).xy / uSize).xy * exp(-uDt * uFade);
  float d = seg(uv * uSize, uSeg) / uRad;
  o = vec4(mix(v, uPush, exp(-d * d) * step(1.0, dot(uPush, uPush))), 0.0, 1.0);
}`;

export const DIVERGENCE = `${HEAD}
uniform sampler2D uVel;
uniform vec2 uTexel;
void main() {
  float l = texture(uVel, uv - vec2(uTexel.x, 0)).x, r = texture(uVel, uv + vec2(uTexel.x, 0)).x;
  float b = texture(uVel, uv - vec2(0, uTexel.y)).y, t = texture(uVel, uv + vec2(0, uTexel.y)).y;
  o = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
}`;

export const PRESSURE = `${HEAD}
uniform sampler2D uPre, uDiv;
uniform vec2 uTexel;
void main() {
  float l = texture(uPre, uv - vec2(uTexel.x, 0)).x, r = texture(uPre, uv + vec2(uTexel.x, 0)).x;
  float b = texture(uPre, uv - vec2(0, uTexel.y)).x, t = texture(uPre, uv + vec2(0, uTexel.y)).x;
  o = vec4((l + r + b + t - texture(uDiv, uv).x) * 0.25, 0.0, 0.0, 1.0);
}`;

export const PROJECT = `${HEAD}
uniform sampler2D uVel, uPre;
uniform vec2 uTexel;
void main() {
  float l = texture(uPre, uv - vec2(uTexel.x, 0)).x, r = texture(uPre, uv + vec2(uTexel.x, 0)).x;
  float b = texture(uPre, uv - vec2(0, uTexel.y)).x, t = texture(uPre, uv + vec2(0, uTexel.y)).x;
  o = vec4(texture(uVel, uv).xy - 0.5 * vec2(r - l, t - b), 0.0, 1.0);
}`;

// The ink: carried by the flow, rounded off a little, and drying at an
// uneven rate so a long tail necks and breaks into beads.
export const INK = `${HEAD}${SEG}${NOISE}
uniform sampler2D uInk, uVel;
uniform vec2 uSize, uTexel;
uniform vec4 uSeg;
uniform float uDt, uTime, uRad, uAmp, uDry, uRound;
void main() {
  vec2 c = uv - uDt * texture(uVel, uv).xy / uSize;
  float m = texture(uInk, c).x;
  float n = texture(uInk, c + vec2(uTexel.x, 0)).x + texture(uInk, c - vec2(uTexel.x, 0)).x
          + texture(uInk, c + vec2(0, uTexel.y)).x + texture(uInk, c - vec2(0, uTexel.y)).x;
  m = mix(m, n * 0.25, uRound);
  vec2 p = uv * uSize;
  mat2 turn = mat2(0.8, 0.6, -0.6, 0.8); // two turned layers, so no grid shows in the shapes
  float k = 0.6 * noise(turn * p / 64.0 + vec2(uTime * 0.25, -uTime * 0.18)) + 0.4 * noise(turn * turn * p / 37.0 - uTime * 0.2);
  m *= exp(-uDt * uDry * (0.55 + 1.7 * k * k));
  float d = seg(p, uSeg) / uRad;
  o = vec4(max(m, uAmp * exp(-d * d)), 0.0, 0.0, 1.0);
}`;

// Ink plus the loose drops. Adding the fields gives drops their necks.
export const DROPS = 12;
export const FIELD = `${HEAD}
uniform sampler2D uInk;
uniform vec2 uSize;
uniform vec4 uDrop[${DROPS}];
void main() {
  float f = texture(uInk, uv).x;
  vec2 p = uv * uSize;
  for (int i = 0; i < ${DROPS}; i++) {
    float r = uDrop[i].z;
    if (r > 0.5) { vec2 d = (p - uDrop[i].xy) / r; f += 1.25 * exp(-dot(d, d)); }
  }
  // Close softly at the lower edge instead of being cut off by it.
  o = vec4(f * smoothstep(0.0, 56.0, p.y), 0.0, 0.0, 1.0);
}`;

// Cuts the surface open along the ink's outline and paints the drawing
// beneath, bent a little at the rim like something seen through water.
export const REVEAL = `${HEAD}
uniform sampler2D uField, uDrawing;
uniform vec2 uSize, uTexel;
uniform float uPx, uFlood, uTime;
uniform vec2 uFloodAt;
const float CUT = 0.5;
float soft(vec2 st) {                     // B-spline sampling: smooth outlines from a small field
  vec2 g = st / uTexel - 0.5, f = fract(g); g -= f;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3, s0 = w0 + w1, s1 = w2 + w3;
  vec2 a = (g - 0.5 + w1 / s0) * uTexel, b = (g + 1.5 + w3 / s1) * uTexel;
  return s0.y * (s0.x * texture(uField, a).x + s1.x * texture(uField, vec2(b.x, a.y)).x)
       + s1.y * (s0.x * texture(uField, vec2(a.x, b.y)).x + s1.x * texture(uField, b).x);
}
void main() {
  vec2 p = uv * uSize, e = uTexel * 0.75, ePx = e * uSize;
  float f = soft(uv);
  vec2 g = vec2(soft(uv + vec2(e.x, 0)) - soft(uv - vec2(e.x, 0)), soft(uv + vec2(0, e.y)) - soft(uv - vec2(0, e.y))) / (2.0 * ePx);
  float gl = max(length(g), 1e-4);
  float d = clamp((f - CUT) / gl, -400.0, 400.0);     // roughly pixels inside the outline
  vec2 n = g / gl;
  float edge = smoothstep(0.003, 0.014, gl);          // no smudges where the ink is merely thin

  // "Show the blueprint" floods outward from the button; the pointer then
  // opens the finished page back up.
  if (uFlood > 0.0) {
    vec2 q = p - uFloodAt; float a = atan(q.y, q.x), len = length(q);
    float wob = 0.10 * sin(a * 3.0 + uTime * 1.7) + 0.05 * sin(a * 5.0 - uTime * 2.3) + 0.03 * sin(a * 11.0 + len * 0.02);
    float fl = uFlood + wob * min(uFlood, 420.0) - len;
    float inside = min(-d, fl), other = min(d, -fl);
    if (inside > other) { if (-d < fl) n = -n; else { n = -q / max(len, 1.0); edge = 1.0; } }
    d = max(inside, other);
  }

  float cover = smoothstep(-0.5, 0.5, d * uPx);
  if (cover <= 0.0) { o = vec4(0.0); return; }
  float rim = edge * exp(-max(d, 0.0) / 8.0);
  vec3 col = texture(uDrawing, uv + n * rim * 6.0 / uSize).rgb;
  float lit = dot(n, normalize(vec2(-0.55, 0.83)));
  // n points inward: where it faces away from the light the surface throws a shadow.
  col *= 1.0 - 0.42 * rim * smoothstep(0.25, -1.0, lit);
  col = mix(col, vec3(1.0, 0.95, 0.82), 0.7 * exp(-max(d, 0.0) / 1.6) * smoothstep(-0.1, 1.0, lit));
  o = vec4(col * cover, cover);
}`;
