// GLSL for the landing liquid. Positions are CSS pixels with y pointing up.
// Grown from the liquid on /about; what is new here is the ring that bursts
// out of the chip and the way the film underneath is lit.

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

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

// Two brushes push liquid about: the stretch the pointer covered this frame,
// and a ring (centre, radius, width) whose outline is uneven, so it runs out
// in tongues instead of as a drawn circle.
const BRUSH = `${NOISE}
uniform vec4 uSeg, uRing;
uniform float uSeed;
float seg(vec2 p) {
  vec2 d = uSeg.zw - uSeg.xy, q = p - uSeg.xy;
  return length(q - d * clamp(dot(q, d) / max(dot(d, d), 1e-4), 0.0, 1.0));
}
float ring(vec2 p) {
  vec2 q = p - uRing.xy; float len = length(q);
  vec2 dir = q / max(len, 1.0);
  float reach = 0.72 + 0.62 * noise(dir * 1.7 + uSeed) + 0.16 * noise(dir * 5.0 - uSeed);
  return (len - uRing.z * reach) / uRing.w;
}`;

// The flow carries itself along, fades, and is dragged by the brushes.
export const FLOW = `${HEAD}${BRUSH}
uniform sampler2D uVel;
uniform vec2 uSize, uPush;
uniform float uDt, uRad, uFade, uBlow;
void main() {
  vec2 p = uv * uSize;
  vec2 v = texture(uVel, uv - uDt * texture(uVel, uv).xy / uSize).xy * exp(-uDt * uFade);
  float d = seg(p) / uRad;
  v = mix(v, uPush, exp(-d * d) * step(1.0, dot(uPush, uPush)));
  if (uBlow > 0.0) {
    vec2 q = p - uRing.xy, dir = q / max(length(q), 1.0);
    float r = ring(p), curl = noise(p / 90.0 + uSeed) - 0.5;
    v = mix(v, (dir + vec2(-dir.y, dir.x) * curl * 1.6) * uBlow, exp(-r * r) * 0.8);
  }
  o = vec4(v, 0.0, 1.0);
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
export const INK = `${HEAD}${BRUSH}
uniform sampler2D uInk, uVel;
uniform vec2 uSize, uTexel;
uniform float uDt, uTime, uRad, uAmp, uRingAmp, uDry, uRound;
void main() {
  vec2 c = uv - uDt * texture(uVel, uv).xy / uSize;
  float m = texture(uInk, c).x;
  float n = texture(uInk, c + vec2(uTexel.x, 0)).x + texture(uInk, c - vec2(uTexel.x, 0)).x
          + texture(uInk, c + vec2(0, uTexel.y)).x + texture(uInk, c - vec2(0, uTexel.y)).x;
  m = mix(m, n * 0.25, uRound);
  vec2 p = uv * uSize;
  mat2 turn = mat2(0.8, 0.6, -0.6, 0.8); // two turned layers, so no grid shows in the shapes
  float k = 0.6 * noise(turn * p / 74.0 + vec2(uTime * 0.25, -uTime * 0.18)) + 0.4 * noise(turn * turn * p / 41.0 - uTime * 0.2);
  m *= exp(-uDt * uDry * (0.55 + 1.7 * k * k));
  float d = seg(p) / uRad;
  m = max(m, uAmp * exp(-d * d));
  if (uRingAmp > 0.0) { float r = ring(p); m = max(m, uRingAmp * exp(-r * r)); }
  o = vec4(m, 0.0, 0.0, 1.0);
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
  o = vec4(f, 0.0, 0.0, 1.0);
}`;

// Cuts the picture open along the ink's outline and shows the later frame:
// the same room with everything assembled and switched on. The frame is
// graded cold so the window reads at once against the red room, the chip and
// its traces stay hot, and light keeps running outward from the chip.
export const REVEAL = `${HEAD}
uniform sampler2D uField, uFilm;
uniform vec2 uSize, uTexel, uChip, uHead, uLean;
uniform vec4 uFit, uCalm;
uniform float uPx, uTime;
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
  o = vec4(0.0);
  float rough = texture(uField, uv).x, steep = length(vec2(dFdx(rough), dFdy(rough))) * uPx;
  if (rough < 0.12) return;               // nowhere near the liquid
  vec2 p = uv * uSize, e = uTexel * 0.75, ePx = e * uSize;
  float d = 400.0, edge = 0.0; vec2 n = vec2(0.0);
  if (rough < 0.7 || rough - CUT < 60.0 * steep) {    // near an outline; well inside, skip the costly part
    float f = soft(uv);
    vec2 g = vec2(soft(uv + vec2(e.x, 0)) - soft(uv - vec2(e.x, 0)), soft(uv + vec2(0, e.y)) - soft(uv - vec2(0, e.y))) / (2.0 * ePx);
    float gl = max(length(g), 1e-4);
    d = clamp((f - CUT) / gl, -400.0, 400.0);         // roughly pixels inside the outline
    n = g / gl;
    edge = smoothstep(0.002, 0.012, gl);              // no smudges where the ink is merely thin
  }
  float cover = smoothstep(-0.5, 0.5, d * uPx);
  if (cover <= 0.0) return;

  float rim = edge * exp(-max(d, 0.0) / 9.0);
  vec2 q = p + n * rim * 14.0 + uLean;                // bent at the rim, like something under water
  vec2 st = (vec2(q.x, uSize.y - q.y) - uFit.xy) / uFit.zw, t = 1.4 / vec2(textureSize(uFilm, 0));
  vec3 c = texture(uFilm, st).rgb;
  vec3 near = texture(uFilm, st + vec2(t.x, 0)).rgb + texture(uFilm, st - vec2(t.x, 0)).rgb
            + texture(uFilm, st + vec2(0, t.y)).rgb + texture(uFilm, st - vec2(0, t.y)).rgb;
  c = max(c + (c - near * 0.25) * 0.65, 0.0);          // the film is small; this brings its lines back

  float l = pow(clamp(dot(c, vec3(0.3, 0.59, 0.11)) * 2.0, 0.0, 1.0), 1.6);
  const vec3 DEEP = vec3(0.006, 0.020, 0.040), MID = vec3(0.045, 0.42, 0.52), ICE = vec3(0.90, 0.99, 1.0);
  vec3 cold = l < 0.5 ? mix(DEEP, MID, l * 2.0) : mix(MID, ICE, l * 2.0 - 1.0);
  float hot = smoothstep(0.40, 0.70, c.r - 0.6 * max(c.g, c.b)) * smoothstep(0.48, 0.8, c.r);
  float beat = pow(0.5 + 0.5 * sin(length(p - uChip) / 58.0 - uTime * 7.0), 5.0);
  vec3 col = mix(cold, vec3(1.0, 0.36, 0.24) * (0.75 + 0.5 * c.r + 0.9 * beat), hot);
  col += vec3(0.25, 0.75, 0.8) * l * l * beat * 0.3;
  vec2 h = (p - uHead) / 210.0;
  col *= 0.92 + 0.5 * exp(-dot(h, h));                // brighter where the pointer is

  float lit = dot(n, normalize(vec2(-0.55, 0.83)));
  col *= 1.0 - 0.6 * rim * smoothstep(0.35, -1.0, lit);  // the surface throws a shadow inward
  vec3 glint = mix(vec3(1.0, 0.42, 0.48), vec3(0.86, 1.0, 1.0), smoothstep(-0.5, 0.6, lit));
  float shine = smoothstep(-0.15, 0.9, lit);
  col += glint * edge * (0.30 * exp(-max(d, 0.0) / 7.0) * shine);     // light caught by the thickness
  col = mix(col, glint, edge * exp(-max(d - 0.6, 0.0) / 1.1) * (0.45 + 0.55 * shine));

  vec2 a = abs(p - uCalm.xy) / uCalm.zw; a *= a; a *= a;
  col *= mix(0.4, 1.0, smoothstep(0.7, 1.3, sqrt(sqrt(a.x + a.y))));  // quiet behind the name and buttons
  col *= mix(0.35, 1.0, smoothstep(70.0, 190.0, p.y));                // and behind the scroll cue
  o = vec4(col * cover, cover);
}`;
