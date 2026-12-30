// A place is a stack of sheets, drawn from far to near. Each sheet is a flat
// picture on a fine grid; a second small picture (the "map") says how far away
// every point is (its left half), and the grid is bent to that and looked at by
// a real camera. The right half of the map cuts the sheet out: the windows of a
// room, or the outline of the house.
//
// m: a point of the square master picture, 0..1, y down. The files are cuts of
// that square (uCut: x, y, width, height), so both shapes share all positions.
export const GROUND = 0, BEYOND = 1, ROOM = 2, FRONT = 3, PANES = 4;

export const SHEET_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aAt;
uniform sampler2D uMap;
uniform vec4 uCut, uFit;     // uFit: scale x, y and shift x, y from picture to screen
uniform vec3 uEye;           // where the camera stands
uniform vec4 uTurn;          // cos, sin of yaw; cos, sin of pitch
uniform vec3 uDeep;          // tan of half the view, 1 / far, 1 / near
uniform float uFlat;         // 1 / distance of a sheet that is not bent
out vec2 vM;
void main() {
  vec2 m = uCut.xy + aAt * uCut.zw;
  vM = m;
  float d = uFlat > 0.0 ? uFlat : mix(uDeep.y, uDeep.z, textureLod(uMap, clamp(m, 0.002, 0.998) * vec2(0.5, 1.0), 0.0).r);
  vec3 p = vec3((m.x * 2.0 - 1.0) * uDeep.x, (1.0 - m.y * 2.0) * uDeep.x, -1.0) / d - uEye;
  p = vec3(p.x * uTurn.x + p.z * uTurn.y, p.y, p.z * uTurn.x - p.x * uTurn.y);
  p = vec3(p.x, p.y * uTurn.z - p.z * uTurn.w, p.z * uTurn.z + p.y * uTurn.w);
  float w = -p.z;
  gl_Position = vec4(p.xy / uDeep.x * uFit.xy + uFit.zw * w, w * 1.0004 - 0.04, w);
}`;

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

export const SHEET_FRAG = `#version 300 es
precision highp float;
in vec2 vM;
uniform sampler2D uPic, uMap, uPlate;
uniform vec4 uCut, uMaskCut;
uniform int uKind;
uniform float uGlass;        // 0..1 how clear the panes of the house are
uniform vec4 uFire;          // centre and half size of the flames
uniform float uTime;
out vec4 outColor;
${NOISE}
vec2 fold(vec2 t) { return 1.0 - abs(1.0 - mod(t, 2.0)); } // past its edge a picture is mirrored
float cutout(vec2 off) {
  vec2 q = clamp((vM + off - uMaskCut.xy) / uMaskCut.zw, 0.001, 0.999);
  float a = texture(uMap, vec2(q.x * 0.5 + 0.5, q.y)).r;
  return clamp((a - 0.5) / max(fwidth(a), 0.3) + 0.5, 0.0, 1.0);
}
// The eight panes of the glass front, measured in its 1440 px picture.
float band(float v, float a, float b, float e) { return smoothstep(a - e, a + e, v) * smoothstep(b + e, b - e, v); }
float pane() {
  vec2 p = (vM - uCut.xy) / uCut.zw * 1440.0;
  float e = max(fwidth(p.y), 1.0), x = abs(p.x - 717.5);
  float across = band(x, 10.0, 179.0, e) + band(x, 195.0, 338.0, e);
  return across * (band(p.y, 379.0 + x * 1.014, 766.0, e) + band(p.y, 779.0, 1127.0, e));
}
void main() {
  if (uKind == ${PANES}) { outColor = vec4(0.0, 0.0, 0.0, 1.0 - 0.9 * pane() * uGlass); return; }
  vec2 m = vM;
  float glow = 0.0, beat = 0.0;
  if (uFire.z > 0.0) {
    vec2 q = (m - uFire.xy) / uFire.zw;
    float inside = smoothstep(1.0, 0.45, length(q));
    beat = noise(vec2(uTime * 7.0, 3.0)) * 0.65 + noise(vec2(uTime * 17.0, 8.0)) * 0.35 - 0.5;
    // The flame is painted; warm air running up through it makes it lick.
    vec2 a = vec2(q.x * 2.2, q.y * 1.7 + uTime * 2.3);
    m += (vec2(noise(a), noise(a + 7.7)) - 0.5) * uFire.zw * vec2(0.55, 0.8) * inside * clamp(0.55 - q.y * 0.6, 0.0, 1.0);
    glow = inside * 0.55 + exp(-dot(q, q) * 0.045) * 0.2;
  }
  vec4 c = vec4(texture(uPic, fold((m - uCut.xy) / uCut.zw)).rgb, 1.0);
  if (uKind == ${BEYOND}) {
    // Close to the frames the painted land takes over, or their edge would show twice.
    vec2 e = vec2(0.005, 0.0);
    float clear = min(min(cutout(e.xy), cutout(-e.xy)), min(cutout(e.yx), cutout(-e.yx)));
    c.rgb = mix(texture(uPlate, fold(vM)).rgb, c.rgb, clear);
  }
  else {
    float shine = smoothstep(0.45, 0.9, c.r) * smoothstep(0.05, 0.35, c.r - c.b);
    c.rgb *= 1.0 + (glow * (1.0 + shine)) * beat;
    if (uKind == ${ROOM}) c.a = 1.0 - cutout(vec2(0.0));
    if (uKind == ${FRONT}) {
      c.a = cutout(vec2(0.0));
      // What stays on the glass once you see through it: the evening sky.
      float open = pane() * uGlass;
      c.rgb = mix(c.rgb, vec3(0.13, 0.18, 0.3), open) * (1.0 - open * 0.9);
    }
    if (c.a < 0.01) discard;
  }
  outColor = vec4(c.rgb * c.a, c.a);
}`;

export const AIR_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aSeed;
uniform float uTime, uTan, uSize, uSpark, uFrom;
uniform vec2 uWind;
uniform vec3 uEye, uBox;
uniform vec4 uFit, uFlame;   // uFlame: x, y (picture), distance, size of the fire
out float vA;
void main() {
  vec3 p; float size;
  if (uSpark > 0.5) {
    float life = fract(aSeed.w + uTime * (0.10 + aSeed.x * 0.16));
    float z = uFlame.z;
    vec2 base = vec2((uFlame.x * 2.0 - 1.0) * uTan, (1.0 - uFlame.y * 2.0) * uTan) * z;
    float up = life * (0.8 + aSeed.y) * uFlame.w * 5.0;
    p = vec3(base.x + (aSeed.z - 0.5) * uFlame.w * 0.9 + sin(uTime * (0.8 + aSeed.x) + aSeed.y * 40.0) * 0.12 * up, base.y + up, -z) - uEye;
    size = uSize * (0.35 + aSeed.x * 0.5) * (1.0 - life * 0.6);
    vA = smoothstep(0.0, 0.08, life) * pow(1.0 - life, 1.6) * (0.6 + 0.4 * sin(uTime * 20.0 * aSeed.y + aSeed.z * 9.0));
  } else {
    vec3 q = aSeed.xyz * uBox;
    q.y -= uTime * (0.22 + aSeed.w * 0.26);
    q.x += uTime * uWind.x + sin(uTime * (0.3 + aSeed.w * 0.5) + aSeed.x * 30.0) * 0.16;
    q.z += uTime * uWind.y;
    p = mod(q - uEye + vec3(0.5, 0.5, 1.0) * uBox, uBox) - vec3(0.5, 0.5, 1.0) * uBox;
    size = uSize * (0.5 + aSeed.w * 0.9);
    vA = smoothstep(uFrom, uFrom + 0.6, -p.z) * smoothstep(uBox.z, uBox.z * 0.55, -p.z) * (0.45 + aSeed.w * 0.5);
  }
  float w = max(-p.z, 0.001);
  gl_Position = vec4(p.xy / uTan * uFit.xy + uFit.zw * w, 0.0, w);
  gl_PointSize = clamp(size / w, 1.2, uSize * 1.6);
}`;

export const AIR_FRAG = `#version 300 es
precision highp float;
in float vA;
uniform float uSpark, uShow;
out vec4 outColor;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.1, r) * vA * uShow;
  vec3 c = uSpark > 0.5 ? vec3(1.0, 0.56, 0.2) : vec3(0.86, 0.91, 1.0);
  outColor = vec4(c * a, uSpark > 0.5 ? 0.0 : a);
}`;

export const FULL_VERT = `#version 300 es
layout(location=0) in vec2 aAt;
out vec2 vU;
void main() { vU = aAt; gl_Position = vec4(aAt * 2.0 - 1.0, 0.0, 1.0); }`;

export const COPY_FRAG = `#version 300 es
precision highp float;
in vec2 vU;
uniform sampler2D uA;
out vec4 outColor;
void main() { outColor = texture(uA, vU); }`;

// Puts one or two views on the screen: blurs them along the way the camera
// moves, and opens the second one from the door you walk to.
export const FILM_FRAG = `#version 300 es
precision highp float;
in vec2 vU;
uniform sampler2D uA, uB;
uniform vec4 uMoveA, uMoveB; // where the eye is heading (x, y), how fast, and the turn
uniform vec3 uDoor;          // x, y of the door, and how far it is open (0..1)
uniform float uAspect, uTime;
out vec4 outColor;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 along(sampler2D t, vec4 move, float j) {
  vec2 v = (vU - move.xy) * move.z + vec2(move.w, 0.0);
  if (dot(v, v) < 1e-7) return texture(t, vU).rgb;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 14; i++) sum += texture(t, clamp(vU + v * ((float(i) + j) / 14.0 - 0.5), 0.001, 0.999)).rgb;
  return sum / 14.0;
}
void main() {
  float grain = hash(vU * 913.0 + fract(uTime));
  vec3 c;
  if (uDoor.z <= 0.0) c = along(uA, uMoveA, grain);
  else if (uDoor.z >= 1.0) c = along(uB, uMoveB, grain);
  else {
    vec2 d = (vU - uDoor.xy) * vec2(uAspect, 1.0);
    float reach = length(vec2(max(uAspect, 1.0), 1.0)) * 1.25;
    float open = smoothstep(0.0, 0.42, uDoor.z * (reach + 0.42) - length(d * vec2(1.0, 0.72)));
    c = mix(along(uA, uMoveA, grain), along(uB, uMoveB, grain), open);
  }
  vec2 v = vU - 0.5;
  c *= 1.0 - dot(v, v) * 0.42;
  outColor = vec4(c + (grain - 0.5) * 0.022, 1.0);
}`;
