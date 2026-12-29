// Positions are CSS pixels, y down. Colours are written premultiplied.
const HEAD = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime, uRatio, uLight, uLimit;
uniform vec3 uRamp[4], uGlow, uEdge;
`;
const PLACE = 'vec4 place(vec2 p) { return vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0); }';

// Words stand on the liquid, so its brightness stops at uLimit: never above it
// in the dark theme, never below it in the light one.
const READABLE = `
vec3 readable(vec3 c) {
  c = pow(max(c, 0.0), vec3(2.2));
  float l = max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  c = uLight > 0.5 ? mix(c, vec3(1.0), clamp((uLimit - l) / (1.0 - l), 0.0, 1.0)) : c * uLimit * (1.0 - exp(-l / uLimit)) / l;
  return pow(c, vec3(1.0 / 2.2));
}
vec3 ramp(float t) {
  vec3 c = mix(uRamp[0], uRamp[1], smoothstep(0.0, 0.4, t));
  c = mix(c, uRamp[2], smoothstep(0.4, 0.8, t));
  return mix(c, uRamp[3], smoothstep(0.75, 1.25, t));
}`;

/* ── The body of the liquid, front layer and the two behind it ── */
export const WATER = [`${HEAD}
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec3 aTop; // how far below the surface, its slope, its froth
out vec2 vPos; out vec3 vTop;
${PLACE}
void main() { vPos = aPos; vTop = aTop; gl_Position = place(aPos); }`, `${HEAD}
in vec2 vPos; in vec3 vTop;
uniform float uBack, uDrift;
uniform sampler2D uTile;
out vec4 colour;
${READABLE}
void main() {
  float below = vTop.x, d = below / sqrt(1.0 + vTop.y * vTop.y);
  float cover = clamp(d * uRatio + 0.5, 0.0, 1.0);
  if (cover <= 0.0) discard;
  float sway = 0.05 * sin(vPos.x * 0.004 + uTime * 0.3 + below * 0.005);
  vec3 body = ramp(below / uSize.y * 0.95 + vPos.x / uSize.x * 0.36 - 0.1 + sway);

  if (uBack > 0.0) {
    body = readable(mix(body, uLight > 0.5 ? vec3(1.0) : uRamp[3], 0.22 + uBack * 0.2));
    body = mix(body, uEdge, smoothstep(2.0, 0.4, abs(d - 0.9)) * (0.42 - uBack * 0.1));
    float a = cover * (0.92 - uBack * 0.2);
    colour = vec4(body * a, a);
    return;
  }

  // Light from above: a web of it, long soft rays, and a glow under the surface.
  vec2 q = (vPos + vec2(0.0, uDrift)) / 620.0;
  q += 0.02 * sin(q.yx * 9.0 + uTime * vec2(0.5, 0.4));
  float web = texture(uTile, q + uTime * vec2(0.010, 0.007)).r * texture(uTile, q.yx * 1.23 + uTime * vec2(-0.008, 0.011)).r;
  float ray = texture(uTile, vec2((vPos.x + below * 0.4) / 1700.0 + uTime * 0.005, 0.2)).g;
  float light = web * (1.5 * exp(-below / 460.0) + 0.35) + ray * 0.42 * exp(-below / (uSize.y * 0.6));
  float glow = exp(-below / 46.0);
  body = uLight > 0.5 ? mix(body, uGlow, min(1.0, light * 0.62 + glow * 0.45))
                      : body * (1.0 + light * 1.25) + uGlow * (light * 0.05 + glow * 0.3);
  body = readable(body);

  // The lit rim, thicker with froth where the surface is busy.
  body = mix(body, uEdge, smoothstep(2.4, 0.5, abs(d - 1.0)));
  body = mix(body, uEdge, vTop.z * 0.6 * exp(-d / 4.5));
  float a = cover * mix(0.84, 1.0, smoothstep(0.0, 150.0, below));
  colour = vec4(body * a, a);
}`];

/* ── The stream that falls in ── */
export const STREAM = [`${HEAD}
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec3 aTop; // -1 to 1 across, half its width, how far it has fallen
out vec2 vPos; out vec3 vTop;
${PLACE}
void main() { vPos = aPos; vTop = aTop; gl_Position = place(aPos); }`, `${HEAD}
in vec2 vPos; in vec3 vTop;
uniform float uEnd;
uniform vec3 uStream;
uniform sampler2D uTile;
out vec4 colour;
${READABLE}
void main() {
  float half_ = vTop.y, side = vTop.x / max(half_, 0.01);
  float cover = clamp((half_ - abs(vTop.x)) * uRatio + 0.5, 0.0, 1.0) * smoothstep(0.3, 1.2, half_);
  cover *= 1.0 - smoothstep(uEnd, uEnd + 46.0, vPos.y);
  if (cover <= 0.0) discard;
  float fall = vTop.z;
  float folds = texture(uTile, vec2(side * 0.10 + 0.3, fall * 0.45)).g;
  vec3 body = mix(uLight > 0.5 ? uRamp[0] : uGlow, uStream, clamp(vPos.y / uSize.y * 1.3 + 0.1, 0.0, 1.0)) * (uLight > 0.5 ? 1.0 : 0.62 + 0.5 * folds);
  float bright = smoothstep(0.30, 0.0, abs(side + 0.42)) * 0.75 + smoothstep(0.72, 1.0, abs(side)) * 0.6;
  body = mix(body, uEdge, clamp(bright, 0.0, 1.0));
  colour = vec4(body * cover, cover);
}`];

/* ── Drops above the surface, bubbles below it ── */
export const DOTS = [`${HEAD}
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec3 aTop; // radius, strength, 1 for a bubble
out vec3 vTop;
${PLACE}
void main() { vTop = aTop; gl_Position = place(aPos); gl_PointSize = (aTop.x * 2.0 + 2.0) * uRatio; }`, `${HEAD}
in vec3 vTop;
uniform vec3 uStream;
out vec4 colour;
${READABLE}
void main() {
  vec2 p = (gl_PointCoord - 0.5) * (vTop.x * 2.0 + 2.0);
  float r = length(p) / vTop.x, cover = clamp((vTop.x - length(p)) * uRatio + 0.5, 0.0, 1.0);
  float spot = smoothstep(0.42, 0.1, length(p / vTop.x + vec2(0.34, 0.38)));
  vec3 body = mix(mix(uStream, uGlow, 0.45), uEdge, spot * 0.8 + smoothstep(0.5, 1.0, r) * 0.35);
  float a = cover;
  if (vTop.z > 0.5) {
    body = uLight > 0.5 ? uEdge : readable(uRamp[1] * 1.7 + 0.16);
    a *= smoothstep(0.55, 0.98, r) * 0.6 + spot * 0.75 + 0.07;
  }
  a *= vTop.y;
  colour = vec4(body * a, a);
}`];

/* ── One tile of light, drawn once: r the web that waves throw on the ground, g soft bands ── */
export const TILE = [`#version 300 es
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos; gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0); }`, `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 colour;
const float TAU = 6.2831853, CELLS = 7.0;
vec2 hash(vec2 p) { p = mod(p, CELLS); return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
void main() {
  vec2 p = vUv + 0.045 * sin(TAU * (vUv.yx * vec2(2.0, 3.0) + vec2(0.1, 0.6))) + 0.022 * sin(TAU * (vUv.yx * vec2(5.0, 4.0) + 0.3));
  p *= CELLS;
  vec2 cell = floor(p), f = p - cell;
  float one = 9.0, two = 9.0; // the nearest point and the one after it
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y); float d = length(o + hash(cell + o) - f);
    if (d < one) { two = one; one = d; } else two = min(two, d);
  }
  float web = 0.16 + 0.84 * exp(-(two - one) * 9.0) + 0.3 * one * one;
  float bands = 0.5 + 0.25 * sin(TAU * (vUv.x * 7.0 + 0.2 * sin(TAU * vUv.y * 2.0))) + 0.25 * sin(TAU * (vUv.x * 11.0 + vUv.y * 3.0 + 0.4));
  colour = vec4(web, bands * bands, 0.0, 1.0);
}`];
