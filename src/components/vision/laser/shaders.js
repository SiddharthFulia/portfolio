// Everything the graphics card does for the light between the hands. Positions
// come in CSS pixels of the stage, colours are linear, brightness may go far
// above 1 and is only brought back in the last step: that makes a white core.
const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`
const HEAD = `#version 300 es
precision highp float;
`

// One thread: a band along the curve between two fingertips, moved in here.
export const THREAD = {
  names: ['aAlong', 'aEnds', 'aPull', 'aFrom', 'aTo', 'aSize', 'aMove', 'aLight'],
  vertex: `${HEAD}
in vec2 aAlong; in vec4 aEnds, aPull; in vec3 aFrom, aTo; in vec4 aSize, aMove, aLight;
uniform vec2 uBox; uniform float uTime; uniform vec4 uRings[3]; uniform vec3 uLure;
out float vAcross, vT; out vec3 vColor; flat out vec4 vSize; flat out vec4 vLight;
${NOISE}
float jag(float x, float seed){ float i = floor(x), f = x - i; return mix(hash(vec2(i, seed)), hash(vec2(i + 1., seed)), f) * 2. - 1.; }
// Short bolts leave out the small corners, which would only be a tangle there.
float bolt(float t, float seed, float k){ float far = distance(aEnds.xy, aEnds.zw) / k;
  return jag(t * k, seed) + .5 * smoothstep(3., 9., far / 2.3) * jag(t * k * 2.3, seed + 3.) + .28 * smoothstep(3., 9., far / 5.1) * jag(t * k * 5.1, seed + 9.); }
float wave(float t){
  float amp = aSize.z, k = aSize.w, go = uTime * aMove.x, seed = aMove.y; int kind = int(aMove.z + .5);
  if (kind == 1) return amp * ((noise(vec2(t * k * 1.7 - go, seed)) - .5) * 2.4 + (noise(vec2(t * k * 4.3 - go * 2.3, seed + 9.)) - .5) * .8);
  if (kind == 2) return amp * sin(t * k * 3.14159 + seed * .9 + go) * (.75 + .25 * sin(uTime * .5 + seed));
  if (kind == 3) { float n = floor(go), f = smoothstep(.55, 1., go - n); return amp * mix(bolt(t, seed + n * 17., k), bolt(t, seed + (n + 1.) * 17., k), f); }
  return amp * (.7 * sin(t * k * 6.283 + go + seed) + .3 * sin(t * k * 13.7 - go * 1.7 + seed * 2.));
}
vec2 bow(float t){ float s = 1. - t; return s*s*s*aEnds.xy + 3.*s*s*t*aPull.xy + 3.*s*t*t*aPull.zw + t*t*t*aEnds.zw; }
vec2 slope(float t){ float s = 1. - t; return 3.*s*s*(aPull.xy - aEnds.xy) + 6.*s*t*(aPull.zw - aPull.xy) + 3.*t*t*(aEnds.zw - aPull.zw); }
vec2 way(float t){
  float free = 4. * t * (1. - t);
  vec2 p = bow(t), d = slope(t);
  p += normalize(vec2(-d.y, d.x) + 1e-5) * wave(t) * min(1., free * 1.25);
  for (int i = 0; i < 3; i++) if (uRings[i].w > 0.) { vec2 o = p - uRings[i].xy; float r = length(o) + 1e-3, w = uRings[i].z * .16 + 14.; float e = (r - uRings[i].z) / w; p += o / r * exp(-e * e) * uRings[i].w * 26. * free; }
  if (uLure.z > 0.) { vec2 o = uLure.xy - p; float r = length(o); p += o * uLure.z * free * exp(-r * r / 26000.) * .72; }
  return p;
}
void main(){
  float t = aAlong.x, e = aMove.z > 2.5 ? .016 : .004;
  vec2 p = way(t), d = way(min(1., t + e)) - way(max(0., t - e));
  float wide = min(aSize.x * 3.2 + aSize.y * 4., 7. + distance(aEnds.xy, aEnds.zw) * .4);   // a short thread is not wider than long
  p += normalize(vec2(-d.y, d.x) + 1e-6) * aAlong.y * wide;
  vAcross = aAlong.y * wide; vT = t; vColor = mix(aFrom, aTo, t); vSize = vec4(aSize.xy, wide, aMove.w); vLight = vec4(aLight.xyz, aMove.y);
  gl_Position = vec4(p.x / uBox.x * 2. - 1., 1. - p.y / uBox.y * 2., 0, 1);
}`,
  fragment: `${HEAD}
in float vAcross, vT; in vec3 vColor; flat in vec4 vSize, vLight; uniform float uTime; out vec4 o;
void main(){
  float d = abs(vAcross), edge = 1. - d / vSize.z; edge *= edge;
  float core = exp(-d * d / (vSize.x * vSize.x)), halo = exp(-d / vSize.y) * edge;
  float flow = 1. + .55 * pow(.5 + .5 * sin(vT * 11. - uTime * vSize.w * 2.6 + vLight.w), 8.) * step(.01, vSize.w);
  float ends = 1. + .5 * exp(-min(vT, 1. - vT) * 9.);
  o = vec4((vColor * (halo * .55 + core * 1.5) * vLight.x + mix(vColor, vec3(1), .66) * core * vLight.y) * flow * ends * vLight.z, 0);
}`,
}

// Points, streaks, rings and the glow inside a fingertip.
export const SPOT = {
  names: ['aCorner', 'aAt', 'aLook', 'aColor'],
  vertex: `${HEAD}
in vec2 aCorner; in vec4 aAt, aLook, aColor; uniform vec2 uBox;
out vec2 vP; flat out vec4 vLook, vColor; flat out float vLong;
void main(){
  int kind = int(aLook.y + .5); float r = aLook.x, reach = length(aAt.zw);
  vec2 along = reach > 0. ? aAt.zw / reach : vec2(1, 0), over = vec2(-along.y, along.x);
  vec2 half_ = kind == 1 ? vec2(reach + r * 4., r * 4.) : kind == 2 ? vec2(r + aLook.z * 5.) : kind == 3 ? vec2(reach + r) : vec2(r);
  vP = aCorner * half_; vLook = aLook; vColor = aColor; vLong = reach;
  vec2 p = aAt.xy + along * vP.x + over * vP.y;
  gl_Position = vec4(p.x / uBox.x * 2. - 1., 1. - p.y / uBox.y * 2., 0, 1);
}`,
  fragment: `${HEAD}
in vec2 vP; flat in vec4 vLook, vColor; flat in float vLong; uniform float uTime; out vec4 o;
void main(){
  int kind = int(vLook.y + .5); float r = vLook.x; vec3 c = vColor.rgb; float g = vColor.a;
  if (kind == 1) { float x = max(0., abs(vP.x) - vLong), d = length(vec2(x, vP.y)), tail = clamp((vP.x + vLong) / (2. * vLong + .01), 0., 1.);
    o = vec4((c * exp(-d / r * 1.2) + mix(c, vec3(1), .7) * exp(-d * d / (r * r) * 4.)) * g * mix(.15, 1., tail) * (1. - d / (r * 4.) > 0. ? 1. - d / (r * 4.) : 0.), 0); return; }
  if (kind == 2) { float d = abs(length(vP) - r), w = vLook.z, n = .8 + .2 * sin(atan(vP.y, vP.x) * 7. + uTime * 2.);
    o = vec4((c * exp(-d / w * 1.1) * .8 * n + mix(c, vec3(1), .75) * exp(-d * d / (w * w) * 9.)) * g * max(0., 1. - d / (w * 5.)), 0); return; }
  if (kind == 3) { vec2 q = vec2(vP.x / (vP.x > 0. ? r : vLong + r * .4), vP.y / r); float d = dot(q, q); o = vec4(0, 0, 0, exp(-d * 2.6) * g * max(0., 1. - d * .4)); return; }
  float d = length(vP) / r; if (d > 1.) discard;
  float e = 1. - d; vec3 light = c * (.10 * e * e * e + .5 * exp(-d * d * 42.)) + mix(c, vec3(1), .85) * exp(-d * d * 240.) * 3.;
  if (kind == 4) { float a = atan(vP.y, vP.x), turn = uTime * 2.4, k = vLook.z, q = abs(d - .52), arc = smoothstep(0., .02, k - fract((a + 1.5708) / 6.2832 + 1.));
    light = light * (.5 + 1.8 * k) + mix(c, vec3(1), .5) * exp(-q * q * 9000.) * (arc * 1.7 + .12) + c * exp(-abs(d - .34 - .05 * sin(a * 3. - turn)) * 46.) * .5 * k; }
  o = vec4(light * g, 0);
}`,
}

// The line a pointing finger paints: a band that comes ready from the page.
export const BAND = {
  names: ['aPlace', 'aHow', 'aColor'],
  vertex: `${HEAD}
in vec2 aPlace; in vec2 aHow; in vec4 aColor; uniform vec2 uBox; out vec2 vHow; out vec4 vColor;
void main(){ vHow = aHow; vColor = aColor; gl_Position = vec4(aPlace.x / uBox.x * 2. - 1., 1. - aPlace.y / uBox.y * 2., 0, 1); }`,
  fragment: `${HEAD}
in vec2 vHow; in vec4 vColor; out vec4 o;
void main(){ float d = abs(vHow.x), w = max(vHow.y, .4), edge = max(0., 1. - d / (w * 7.));
  o = vec4((vColor.rgb * exp(-d / w * .7) * .8 * edge + mix(vColor.rgb, vec3(1), .5) * exp(-d * d / (w * w)) * 1.3) * vColor.a, 0); }`,
}

const PLANE = `${HEAD}
in vec2 aCorner; out vec2 vUv; void main(){ vUv = aCorner * .5 + .5; gl_Position = vec4(aCorner, 0, 1); }`

// Smaller and smaller copies, then back up: light that spreads far for little work.
export const DOWN = { names: ['aCorner'], vertex: PLANE, fragment: `${HEAD}
in vec2 vUv; uniform sampler2D uFrom; uniform vec2 uStep; out vec4 o;
void main(){ vec2 h = uStep; vec4 s = texture(uFrom, vUv) * 4.;
  s += texture(uFrom, vUv - h) + texture(uFrom, vUv + h) + texture(uFrom, vUv + vec2(h.x, -h.y)) + texture(uFrom, vUv - vec2(h.x, -h.y)); o = min(s / 8., vec4(60.)); }` }
export const UP = { names: ['aCorner'], vertex: PLANE, fragment: `${HEAD}
in vec2 vUv; uniform sampler2D uFrom; uniform vec2 uStep; uniform float uShare; out vec4 o;
void main(){ vec2 h = uStep; vec4 s = texture(uFrom, vUv + vec2(-h.x * 2., 0)) + texture(uFrom, vUv + vec2(h.x * 2., 0)) + texture(uFrom, vUv + vec2(0, h.y * 2.)) + texture(uFrom, vUv - vec2(0, h.y * 2.));
  s += 2. * (texture(uFrom, vUv + h) + texture(uFrom, vUv - h) + texture(uFrom, vUv + vec2(-h.x, h.y)) + texture(uFrom, vUv + vec2(h.x, -h.y))); o = s / 12. * uShare; }` }

// The camera picture in a dark room, lit by the light, and the light over it.
export const ROOM = { names: ['aCorner'], vertex: PLANE, fragment: `${HEAD}
in vec2 vUv; out vec4 o;
uniform sampler2D uPicture, uLight, uNear, uFar; uniform vec2 uBox; uniform vec4 uRect; uniform float uMirror, uDark, uHas, uTime, uGrain, uScale, uLit, uLamp, uLift; uniform vec4 uRings[3];
${NOISE}
vec3 seen(vec2 p){ vec2 uv = (p - uRect.xy) / uRect.zw; if (uMirror > .5) uv.x = 1. - uv.x; return pow(min(texture(uPicture, uv).rgb * uLift, 1.), vec3(2.2)) * (1. - smoothstep(1., 1.16, uv.y)) * mix(1., smoothstep(0., .24, uv.x), clamp(uRect.x / uBox.x * 10., 0., 1.)); }
float grey(vec2 p){ vec2 uv = (p - uRect.xy) / uRect.zw; if (uMirror > .5) uv.x = 1. - uv.x; return dot(textureLod(uPicture, uv, 2.).rgb, vec3(.3, .6, .1)); }
void main(){
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uBox;
  for (int i = 0; i < 3; i++) if (uRings[i].w > 0.) { vec2 d = p - uRings[i].xy; float r = length(d) + 1e-3, w = 12. + uRings[i].z * .07, e = (r - uRings[i].z) / w; p -= d / r * e * exp(-e * e) * uRings[i].w * 15.; }
  vec4 far = texture(uFar, vUv), near = texture(uNear, vUv), light = texture(uLight, vUv);
  vec3 col = vec3(0);
  if (uHas > .5) {
    vec3 skin = seen(p); float g = dot(skin, vec3(.3, .6, .1));
    vec2 q = 5. * uScale / uBox;
    vec2 to = vec2(dot(texture(uFar, vUv + vec2(q.x * 6., 0)).rgb - texture(uFar, vUv - vec2(q.x * 6., 0)).rgb, vec3(1)), -dot(texture(uFar, vUv + vec2(0, q.y * 6.)).rgb - texture(uFar, vUv - vec2(0, q.y * 6.)).rgb, vec3(1)));
    float s = 2.5 * uScale; vec2 lift = vec2(grey(p + vec2(s, 0)) - grey(p - vec2(s, 0)), grey(p + vec2(0, s)) - grey(p - vec2(0, s)));
    float turned = clamp(1. - dot(lift, to / (length(to) + .02)) * 5.5, .35, 2.4);
    vec2 c = vUv - .5; float corner = 1. - dot(c, c) * 1.15;
    vec3 night = mix(vec3(g), skin, .62) * vec3(.86, .93, 1.12) * uDark * corner;
    vec3 body = mix(skin, vec3(g), .25) + .012;
    col = night + body * far.rgb * turned * uLit + (body + .03) * vec3(1., .2, .07) * near.a * uLamp;
  }
  float haze = .72 + .56 * noise(vUv * vec2(uBox.x / uBox.y, 1.) * 3.2 + vec2(uTime * .035, -uTime * .02)) * (.6 + .8 * noise(vUv * 7. - uTime * .03));
  col += near.rgb * .06 * haze + light.rgb;
  col += max(0., dot(col, vec3(.333)) - .9) * .22;
  col = 1. - exp(-col * 1.25);
  o = vec4(pow(col, vec3(1. / 2.2)) + (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * uGrain, 1);
}` }
