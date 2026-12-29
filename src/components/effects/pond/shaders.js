// The water is a grid of heights in a texture: r the height in CSS pixels, g its
// speed, b and a the slope. Row 0 is the top of the window.
export const QUAD = `#version 300 es
layout(location = 0) in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

/* ── One step of the wave equation. Cells outside the window are its own edge, so rings come back from there. ── */
export const STEP = `#version 300 es
precision highp float;
uniform sampler2D uWater;
uniform ivec2 uCells;
uniform int uShift;       // rows the page has moved since the last step
uniform vec4 uDrops[8];   // cell x, y, radius, how deep
uniform int uCount;
uniform vec4 uStroke;     // where the hand went, from and to
uniform float uPush;
out vec4 water;
vec4 at(ivec2 c) {
  c.y += uShift;
  if (c.y < -1 || c.y > uCells.y) return vec4(0.0);
  return texelFetch(uWater, clamp(c, ivec2(0), uCells - 1), 0);
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 now = at(c);
  float l = at(c + ivec2(-1, 0)).r, r = at(c + ivec2(1, 0)).r, u = at(c + ivec2(0, -1)).r, d = at(c + ivec2(0, 1)).r;
  // The corners count too, or the rings would come out square.
  float corners = at(c + ivec2(-1, -1)).r + at(c + ivec2(1, -1)).r + at(c + ivec2(-1, 1)).r + at(c + ivec2(1, 1)).r;
  float bend = (4.0 * (l + r + u + d) + corners - 20.0 * now.r) / 6.0;
  float speed = (now.g + bend * 0.36) * 0.9968;
  float height = (now.r + speed + bend * 0.012) * 0.9994;
  vec2 p = gl_FragCoord.xy;
  for (int i = 0; i < uCount; i++) {
    vec2 away = (p - uDrops[i].xy) / uDrops[i].z;
    float q = dot(away, away);
    height -= uDrops[i].w * (1.0 - q) * exp(-q);
  }
  if (uPush > 0.0) {
    vec2 way = uStroke.zw - uStroke.xy, from = p - uStroke.xy;
    vec2 away = (from - way * clamp(dot(from, way) / max(dot(way, way), 1e-3), 0.0, 1.0)) / 2.6;
    float q = dot(away, away);
    height -= uPush * (1.0 - q * 0.8) * exp(-q);
  }
  water = vec4(clamp(height, -40.0, 40.0), speed, (r - l) * 0.5, (d - u) * 0.5);
}`;

/* ── The picture: what lies on the ground, bent and lit by the water, and the headline ── */
export const LOOK = `#version 300 es
precision highp float;
uniform sampler2D uWater, uTile, uWords, uHush; // uHush: where words stand on the page
uniform vec2 uSize, uGrid;   // of the canvas and of the grid, in CSS pixels
uniform vec4 uBox;           // of the headline, on the canvas
uniform float uCell, uSlip, uTop, uEnd, uRatio, uLight, uHead;
uniform vec2 uLimit;         // how far the brightness may go in the open, and behind words
uniform float uPageH;
uniform vec3 uPage, uAmber, uRose, uFuchsia;
out vec4 colour;

// Smooth between the cells, in height and slope.
vec4 water(vec2 p) {
  vec2 size = vec2(textureSize(uWater, 0)), x = p / uCell - 0.5, i = floor(x), f = x - i;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w3 = f * f * f / 6.0;
  vec2 w1 = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f), w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3, a = (i - 0.5 + w1 / g0) / size, b = (i + 1.5 + w3 / g1) / size;
  return (texture(uWater, a) * g0.x + texture(uWater, vec2(b.x, a.y)) * g1.x) * g0.y
       + (texture(uWater, vec2(a.x, b.y)) * g0.x + texture(uWater, b) * g1.x) * g1.y;
}
float glow(vec2 p, vec2 at, float reach) { vec2 d = (p - at) / reach; return exp(-dot(d, d)); }
float lum(vec3 c) { return dot(pow(max(c, 0.0), vec3(2.2)), vec3(0.2126, 0.7152, 0.0722)); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uRatio - gl_FragCoord.y) / uRatio;
  vec4 w = water(p + vec2(0.0, uSlip));
  vec2 slope = w.ba / uCell;
  vec2 bent = p - slope * 30.0, ground = bent + vec2(0.0, uTop);

  // The ground: pools of the site's colours and the web of light that lies in every pond.
  float span = max(uSize.x, 900.0);
  vec3 pools = uRose * glow(ground, vec2(uSize.x * 0.94, 260.0), span * 0.40) + uFuchsia * glow(ground, vec2(uSize.x * 0.30, 860.0), span * 0.44)
             + uAmber * 0.5 * glow(ground, vec2(uSize.x * 0.55, -60.0), span * 0.30);
  float web = texture(uTile, ground / 540.0).r * texture(uTile, ground.yx / 430.0 + 0.3).r;
  float crest = w.r * 0.09;
  vec3 c;
  // The light comes from the upper left: slopes that face it shine,
  // the far side runs from amber through rose to fuchsia round every ring.
  float facing = dot(slope, vec2(0.62, 0.78)), turn = dot(slope, vec2(0.78, -0.62)) / (length(slope) + 0.02);
  float lit = max(facing, 0.0), away = max(-facing, 0.0) + abs(turn) * length(slope) * 0.5;
  float glint = smoothstep(0.14, 0.40, facing);
  vec3 tint = turn > 0.0 ? mix(uRose, uFuchsia, turn) : mix(uRose, uAmber, -turn);
  float limit = mix(uLimit.x, uLimit.y, smoothstep(0.05, 0.6, texture(uHush, vec2(p.x / uSize.x, (p.y + uTop) / uPageH)).r));
  if (uLight > 0.5) {
    c = mix(uPage, vec3(1.0), web * 0.4) * (1.0 - 0.035 * (1.0 - pools));
    c = c * (1.0 + crest * 0.35);
    c = mix(c, vec3(1.0), clamp(lit * 1.6 + glint * 0.6, 0.0, 1.0));
    c = mix(c, tint * 0.6 + 0.4, clamp(away * 1.7, 0.0, 0.85));
    float l = lum(c);
    c = mix(c, vec3(1.0), clamp((limit - l) / (1.0 - l), 0.0, 1.0));
  } else {
    c = uPage + pools * 0.06 + (pools * 0.7 + 0.08) * web * 0.10;
    c *= max(0.0, 1.0 + crest);
    c += mix(uAmber, vec3(1.0), glint * 0.35) * (lit * 1.1 + glint * 0.6) + tint * away * 1.2;
    float l = max(lum(c), 1e-5);
    c *= pow(limit * (1.0 - exp(-l / limit)) / l, 1.0 / 2.2);
  }
  // Nothing of it is left where the next section begins.
  c = mix(uPage, c, smoothstep(0.0, 260.0, uEnd - p.y));

  if (uHead > 0.0) {
    // Bent, but never so far that a letter falls apart.
    vec2 at = (p - uBox.xy) / uBox.zw, bend = slope * 24.0;
    bend /= (1.0 + length(bend) / 7.0) * uBox.zw;
    vec4 mid = texture(uWords, at - bend);
    // A little of the colours of light where the water is steep.
    vec4 text = vec4(texture(uWords, at - bend * 0.82).r, mid.g, texture(uWords, at - bend * 1.18).b, mid.a);
    c = c * (1.0 - text.a) + text.rgb;
  }
  colour = vec4(c, 1.0);
}`;
