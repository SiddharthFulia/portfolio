// The mesh is finer than the points of the cloth: a smooth curve (cubic
// B-spline) runs through them, and its slopes light the silk.
const CURVE = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uCloth;   // points, with a ring of one around them
uniform vec2 uGrid;         // columns, rows
uniform vec2 uSize;         // of the canvas, CSS px
uniform vec4 uSpan;         // left, width and height of the sheet; distance of the eye
layout(location = 0) in vec2 aAt;
vec4 bend(float f) { float g = 1.0 - f, f2 = f * f, f3 = f2 * f; return vec4(g * g * g, 3.0 * f3 - 6.0 * f2 + 4.0, 3.0 * (f + f2 - f3) + 1.0, f3) / 6.0; }
vec4 slope(float f) { float g = 1.0 - f; return vec4(-g * g, 3.0 * f * f - 4.0 * f, 1.0 + 2.0 * f - 3.0 * f * f, f * f) * 0.5; }
void cloth(vec2 at, out vec3 p, out vec3 along, out vec3 down) {
  vec2 g = at * (uGrid - 1.0), c = min(floor(g), uGrid - 2.0), f = g - c;
  vec4 wx = bend(f.x), wy = bend(f.y), sx = slope(f.x), sy = slope(f.y);
  p = along = down = vec3(0.0);
  for (int j = 0; j < 4; j++) {
    vec3 row = vec3(0.0), tilt = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      vec3 q = texelFetch(uCloth, ivec2(c) + ivec2(i, j), 0).xyz;
      row += q * wx[i]; tilt += q * sx[i];
    }
    p += row * wy[j]; along += tilt * wy[j]; down += row * sy[j];
  }
}
vec2 seen(vec3 p) { // the eye is level with the bar, so the sewn edge stays straight
  vec2 eye = vec2(uSize.x * 0.5, 0.0);
  return eye + (p.xy - eye) * uSpan.w / (uSpan.w - p.z);
}
vec4 place(vec2 at, float z) { return vec4(at.x / uSize.x * 2.0 - 1.0, 1.0 - at.y / uSize.y * 2.0, -z / 600.0, 1.0); }
`;

export const SILK_VERT = `${CURVE}
out vec3 vPoint, vAlong, vDown;
out vec2 vHome, vSeen;
void main() {
  cloth(aAt, vPoint, vAlong, vDown);
  vHome = vec2(uSpan.x + aAt.x * uSpan.y, aAt.y * uSpan.z);
  vSeen = seen(vPoint);
  gl_Position = place(vSeen, vPoint.z);
}`;

export const SILK_FRAG = `#version 300 es
precision highp float;
uniform vec4 uSpan;
uniform vec2 uSize;
uniform vec3 uBody, uDeep, uShine, uAmber, uRose, uFuchsia;
uniform vec3 uGlow;        // strength of the shine, the tint and the light on the words
uniform sampler2D uPrint;  // the heading
uniform vec4 uPrintBox;    // where it sits, CSS px
uniform float uWorn;       // 0: the words stand where the page has them, 1: the silk wears them
uniform float uFold;       // depth of the folds, CSS px
in vec3 vPoint, vAlong, vDown;
in vec2 vHome, vSeen;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// Uneven threads: long and thin, running down the sheet.
float threads(vec2 p) {
  p *= vec2(0.42, 0.016);
  vec2 c = floor(p), f = fract(p);
  f *= f * (3.0 - 2.0 * f);
  return mix(mix(hash(c), hash(c + vec2(1.0, 0.0)), f.x), mix(hash(c + vec2(0.0, 1.0)), hash(c + 1.0), f.x), f.y);
}
// A thread is brightest where it lies across the light, like hair.
float gleam(vec3 thread, vec3 light, vec3 eye, float tight) {
  float a = dot(thread, light), b = dot(thread, eye);
  return pow(max(0.0, sqrt(max(0.0, 1.0 - a * a)) * sqrt(max(0.0, 1.0 - b * b)) - a * b), tight);
}
void main() {
  vec3 along = normalize(vAlong + vec3(1e-5, 0.0, 0.0)), down = normalize(vDown + vec3(0.0, 1e-5, 0.0));
  vec3 n = normalize(cross(along, down));
  if (n.z < 0.0) n = -n;
  vec3 eye = normalize(vec3((uSize * 0.5 - vSeen) / uSpan.w, 1.0));
  vec3 light = normalize(vec3(-0.74, -0.4, 0.6));

  float day = smoothstep(-0.3, 0.98, dot(n, light));
  float hollow = smoothstep(-1.4, 1.0, vPoint.z / uFold);       // little light gets into a fold
  float satin = gleam(along, light, eye, 42.0) * hollow, soft = gleam(along, light, eye, 8.0);
  float back = gleam(along, vec3(0.86, 0.0, 0.5), eye, 22.0);   // a weak second light keeps the far sides alive

  // Where the words sit. Dark silk shines less behind them, so they stay readable.
  vec2 at = (mix(vSeen, vHome, uWorn) - uPrintBox.xy) / uPrintBox.zw, inside = min(at, 1.0 - at) * uPrintBox.zw;
  float quiet = 1.0 - 0.55 * (1.0 - uBody.g) * uWorn * smoothstep(-40.0, 8.0, min(inside.x, inside.y));

  vec3 silk = mix(uDeep, uBody, day * (0.3 + 0.7 * hollow));
  // Shot silk: a second thread that shows amber, rose or fuchsia with the angle.
  float turn = clamp(0.62 - n.x * 0.55 + 0.42 * sin(vHome.x / uFold * 0.115 + vHome.y * 0.006 + 0.4), 0.0, 1.0);
  vec3 tint = turn < 0.5 ? mix(uFuchsia, uRose, turn * 2.0) : mix(uRose, uAmber, turn * 2.0 - 1.0);
  silk += (tint - silk) * uGlow.y * (0.6 * soft * (1.0 - satin) + 0.7 * back) * (0.3 + 0.7 * hollow);
  silk += mix(uShine, tint, 0.2) * uGlow.x * quiet * (satin + 0.25 * soft * hollow) * (0.8 + 0.4 * threads(vHome));
  float hem = uSpan.z - vHome.y;                                // a sewn edge: one stitched line, then the fold
  silk *= 1.0 - 0.24 * smoothstep(1.6, 0.2, abs(hem - 10.0)) + 0.35 * smoothstep(2.5, 0.0, hem);

  vec4 ink = texture(uPrint, at, -0.6);
  if (at.x < 0.0 || at.y < 0.0 || at.x > 1.0 || at.y > 1.0) ink = vec4(0.0);
  float shade = mix(1.0, 0.72 + 0.4 * day * hollow + 0.3 * satin, uGlow.z * uWorn);
  silk = silk * (1.0 - ink.a) + ink.rgb * shade;

  silk += (hash(gl_FragCoord.xy) - 0.5) / 160.0;                // no bands in the dark
  color = vec4(silk, 1.0);
}`;

// The soft shadow the hem throws on the page.
export const SHADE_VERT = `${CURVE}
uniform float uDrop;
out float vFade;
void main() {
  vec3 p, a, d;
  cloth(vec2(aAt.x, 1.0), p, a, d);
  vFade = 1.0 - aAt.y;
  gl_Position = place(seen(p) + vec2(uDrop * 0.35, uDrop * aAt.y - 6.0), 0.0);
}`;
export const SHADE_FRAG = `#version 300 es
precision mediump float;
uniform float uDark;
in float vFade;
out vec4 color;
void main() { color = vec4(0.0, 0.0, 0.0, uDark * vFade * vFade); }`;
