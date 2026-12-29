import { ASPECT, GLSL } from './shape.js';

// One instance is one picture, bent onto the wall. The picture being pointed
// at is drawn by itself afterwards, on its way (uLift) from the wall to a flat
// card in front of the viewer.
export const VERT = /* glsl */`#version 300 es
precision highp float;
layout(location = 0) in vec2 aAt;     // -0.5 .. 0.5 across the picture
layout(location = 1) in vec3 aTile;   // angle, u, picture
uniform mat4 uView;
uniform vec3 uEye;
uniform vec2 uSize;                   // of a tile, along its row and across
uniform vec2 uTilt;                   // cos, sin of the climb
uniform float uSpin, uLift;
uniform vec3 uCard, uCardX, uCardY;   // middle and half sides of the flat card
uniform ivec3 uSkip;                  // pictures that are off the wall right now
out vec2 vAt;
out vec3 vWall;                       // distance to the eye, u, facing the eye
flat out float vPicture;
${GLSL}
void main() {
  vec2 p = aAt * uSize * 1.004;         // a hair of overlap, so no seam opens between two
  float u = aTile.y + p.x * uTilt.y + p.y * uTilt.x;
  float angle = aTile.x + p.x * uTilt.x - p.y * uTilt.y + uSpin;
  vec3 n, at = wall(angle, u, n);
  if (uLift > 0.) at = mix(at, uCard + aAt.x * 2. * uCardX + aAt.y * 2. * uCardY, uLift);
  vec3 to = uEye - at;
  float far = length(to);
  vAt = aAt;
  vWall = vec3(far, u, dot(to / far, n));
  vPicture = aTile.z;
  gl_Position = any(equal(ivec3(gl_InstanceID), uSkip)) ? vec4(2., 2., 2., 1.) : uView * vec4(at, 1.);
}`;

export const FRAG = /* glsl */`#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec2 vAt;
in vec3 vWall;
flat in float vPicture;
uniform sampler2DArray uNow, uNext;
uniform float uSwap;                  // 0 → 1 while the theme changes
uniform vec2 uFog;                    // distance where pictures start to go, and are gone
uniform vec2 uEnds;                   // u where the tube ends, and where the floor does
uniform vec4 uTone;                   // exposure, shade in the deep, line, lift of dark pictures
uniform vec3 uGrout;                  // between the pictures: the page's own background
uniform vec4 uGlow;                   // light from the far end, and how strong it is
uniform float uLift, uDim, uShow;
uniform vec2 uEdge;                   // px: soft top edge, canvas height
out vec4 colour;
const float GAP = .016, ROUND = .05;
void main() {
  // The wall has a front only. Fading its last sliver keeps the lip smooth.
  float front = mix(smoothstep(0., max(.015, 1.5 * fwidth(vWall.z)), vWall.z), 1., step(1e-6, uLift));
  if (front <= 0.) discard;
  // Rounded picture with a hairline of light just inside its edge.
  vec2 p = vAt * vec2(${ASPECT.toFixed(1)}, 1.), half_ = vec2(${(ASPECT / 2).toFixed(1)}, .5) - GAP;
  vec2 d = abs(p) - half_ + ROUND;
  float box = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - ROUND;
  float px = max(fwidth(box), 1e-4);
  float a = clamp(.5 - box / px, 0., 1.);
  vec3 uv = vec3(vec2(p.x, -p.y) / (2. * half_) + .5, vPicture);
  vec3 c = texture(uNow, uv).rgb;
  if (uSwap > 0.) c = mix(c, texture(uNext, uv).rgb, uSwap);

  float deep = smoothstep(uFog.x, uFog.y, vWall.x);
  c = 1. - pow(1. - c, vec3(uTone.w));
  float light = uTone.x * mix(1., uTone.y, smoothstep(uFog.x * .45, uFog.y * .85, vWall.x)) * mix(.8, 1., smoothstep(0., .55, vWall.z));
  light = mix(light, 1., uLift) * mix(uDim, 1., uLift);
  c *= light;
  float line = smoothstep(-.011 - px, -.011 + px * .5, box) * (1. - smoothstep(.0, .06, px));
  c += line * uTone.z * mix(light, 1.6, uLift);
  float lit = smoothstep(uEnds.x + 6., uEnds.x, vWall.y); lit *= lit * uGlow.a * (1. - uLift);
  c = c * (1. + uGlow.rgb * 1.6 * lit) + uGlow.rgb * lit * .16;
  c = mix(c, uGlow.rgb, smoothstep(uEnds.x + 2.2, uEnds.x, vWall.y) * .6 * uGlow.a * (1. - uLift));

  if (uLift == 0.) { c = mix(uGrout * mix(1., uDim, .5), c, a); a = front; }
  a *= mix((1. - deep) * smoothstep(uEnds.x, uEnds.x + .35, vWall.y) * smoothstep(uEnds.y, uEnds.y - .9, vWall.y), 1., uLift);
  a *= smoothstep(uShow - 1.5, uShow, -vWall.y + 3.);
  if (uEdge.x > 0.) a *= smoothstep(0., uEdge.x, uEdge.y - gl_FragCoord.y);
  colour = vec4(c, 1.) * a;
}`;
