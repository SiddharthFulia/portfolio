// All motion happens here; the CPU only sends a handful of uniforms.
export const GUSTS = 8

export const vertexShader = /* glsl */ `
attribute vec3 aTo;
attribute vec4 aNormalFrom, aNormalTo;   // xyz
attribute vec4 aMetaFrom, aMetaTo;       // albedo, warmth, thin, sunlight
attribute vec4 aSeed;                    // leaves first, leaves second, dice, dice

uniform float uSecond;                   // 0 = first change, 1 = second
uniform float uLead, uTrail;             // progress of the quick and the slow grains
uniform float uIntro, uTime, uSpeed;
uniform float uSize;
uniform vec3 uWind, uLight;
uniform vec2 uGlobe;                     // radius of a solid globe in from / to
uniform vec4 uClear;                     // clip-space fade: x0, x1, y0, y1
uniform vec4 uGust[${GUSTS}];            // pointer strokes: xy place, zw push
uniform float uGustR;
uniform vec3 uLit, uDark, uWarm, uHot, uEmber;

varying vec3 vColor;

// Cheap divergence-free swirl: no component depends on its own axis, so
// dust curls into threads and never piles up.
vec3 swirl(vec3 p) {
  vec3 a = vec3(sin(p.y * 2.1 + uTime * .21) + cos(p.z * 1.7), sin(p.z * 2.3 - uTime * .17) + cos(p.x * 1.9), sin(p.x * 2.0 + uTime * .19) + cos(p.y * 1.6));
  vec3 q = p + a * .22;
  vec3 b = vec3(sin(q.y * 5.3 + 1.) + cos(q.z * 4.7 - uTime * .3), sin(q.z * 5.1) + cos(q.x * 4.9 + 2.), sin(q.x * 5.5 + uTime * .26) + cos(q.y * 4.3));
  q += b * .08;
  vec3 c = vec3(sin(q.y * 11.) + cos(q.z * 13.), sin(q.z * 12.) + cos(q.x * 11.), sin(q.x * 13.) + cos(q.y * 12.));
  return a * .5 + b * .3 + c * .13;
}

// 1 when the sight line to p passes through a globe of radius r first
float behind(vec3 p, vec3 centre, float r) {
  vec3 dir = normalize(p);
  float t = dot(centre, dir);
  return step(dot(centre, centre) - t * t, r * r) * step(t, length(p)) * step(.001, r);
}

void main() {
  float dice = aSeed.z, dice2 = aSeed.w;
  float order = mix(aSeed.x, aSeed.y, uSecond) * .93 + dice2 * .07;

  // Heavier grains trail behind, so the last ones settle after scrolling stops.
  float p = mix(uLead, uTrail, dice * .9);
  const float FLIGHT = .44;
  float t = clamp((p * (1. + FLIGHT) - order) / FLIGHT, 0., 1.);
  float go = t * t * (3. - 2. * t);
  float air = pow(4. * t * (1. - t), .8);

  // Arrival on page load: the first body condenses out of dust.
  float born = clamp((uIntro * 1.6 - dice * .3 - order * .3), 0., 1.);
  float loose = 1. - born * born * (3. - 2. * born);

  // About one grain in seventy never quite lands.
  float stray = step(.986, dice2);
  float free = clamp(air + loose + stray * (.08 + .5 * dice * dice), 0., 1.4);

  vec3 at = mix(position, aTo, go);
  vec3 flow = swirl(at * .95 + uWind * go);
  at += flow * free * (.1 + .46 * dice2 * dice2 + .1 * dice);
  at += uWind * air * (.12 + .5 * dice * dice2);
  at += normalize(at + .001) * loose * .45 * dice;

  vec4 mv = modelViewMatrix * vec4(at, 1.);

  // Pointer strokes drag light grains further than heavy ones.
  vec2 push = vec2(0.);
  for (int i = 0; i < ${GUSTS}; i++) {
    vec2 d = mv.xy - uGust[i].xy;
    push += uGust[i].zw * exp(-dot(d, d) * uGustR);
  }
  float drag = .12 + 1.5 * dice * dice * dice2 + .35 * dice2;
  mv.xy += push * drag + vec2(-push.y, push.x) * (dice - .5) * .5;
  float pushed = length(push);

  vec4 meta = mix(aMetaFrom, aMetaTo, go);
  vec3 n = normalize(normalMatrix * mix(aNormalFrom.xyz, aNormalTo.xyz, go) + 1e-5);
  vec3 eye = normalize(-mv.xyz);
  float settled = 1. - smoothstep(0., .22, free + pushed * 1.5);

  // Resting grains facing away are skipped, which makes the body read as solid.
  float facing = dot(n, eye);
  float seen = max(smoothstep(-.02, .1, facing), meta.z);
  vec3 centre = modelViewMatrix[3].xyz;
  float scale = length(modelViewMatrix[0].xyz);
  seen *= 1. - meta.z * mix(behind(mv.xyz, centre, uGlobe.x * scale) * step(go, .5), behind(mv.xyz, centre, uGlobe.y * scale), step(.5, go));
  float show = mix(1., seen, settled);

  float sun = dot(n, uLight);
  sun = mix(max(sun, 0.), .35 + .65 * abs(sun), meta.z) * meta.w;
  sun = mix(sun, .16 + .8 * dice * dice, clamp(free, 0., 1.) * .8);
  vec3 body = mix(uLit, uWarm, meta.y * .62);
  vec3 color = mix(uDark, body, clamp(pow(sun, .8) * meta.x * 1.12, 0., 1.));

  // Grains glow as they tear loose, then cool. Faster scrolling, brighter edge.
  float heat = smoothstep(0., .03, t) * (1. - smoothstep(.05, .2 + .45 * dice2, t)) * (.6 + .4 * uSpeed);
  heat += smoothstep(.82, .95, t) * (1. - smoothstep(.95, 1., t)) * .3;
  heat += loose * born * .9 + min(pushed * 2.6, .85) * (.35 + dice);
  heat = clamp(heat * (.25 + 1.15 * dice), 0., 1.);
  color = mix(color, uEmber, smoothstep(.05, .55, heat) * .85);
  vColor = mix(color, uHot, smoothstep(.4, .95, heat));

  gl_Position = projectionMatrix * mv;
  vec2 clip = gl_Position.xy / gl_Position.w;
  float clear = smoothstep(uClear.x, uClear.y, clip.x) * smoothstep(uClear.z, uClear.w, 1. - abs(clip.y));
  float dust = mix(1., .34 + .5 * dice * dice2, clamp(free * 1.3, 0., 1.));
  gl_PointSize = uSize * mix(.72 + .56 * dice2, 1.08 + .22 * dice2, settled) * dust * show * clear * smoothstep(0., .25, born + .02) / -mv.z;
  // Vanishing grains are moved out of view instead of drawn at zero size.
  if (gl_PointSize < .35) gl_Position = vec4(2., 2., 2., 1.);
}
`

export const fragmentShader = /* glsl */ `
precision mediump float;
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - .5;
  if (dot(c, c) > .25) discard;
  // Each grain is a tiny ball, lit from the upper left like the body.
  gl_FragColor = vec4(vColor * (1. - .42 * dot(c, vec2(.9, .8))), 1.);
}
`
