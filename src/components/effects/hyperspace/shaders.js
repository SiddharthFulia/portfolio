// Every streak is a small tile of light lying on the inside wall of a tube.
// Slow, it is a short tile; fast, it stretches along the tube into a line.
// One instanced triangle strip, so a streak can follow the tube as it bends.
export const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQuad;   // x across -1..1, y along 0 near .. 1 far
layout(location=1) in vec4 aLane;   // angle, start depth, half width, radius
layout(location=2) in vec4 aLook;   // palette index, alpha, resting length, random
uniform float uTravel, uStretch, uSpan, uScale, uTip, uRoll, uTwist, uMinHalf;
uniform vec2 uHalf, uSteer, uCentre;
uniform vec3 uPal[4];
out vec2 vUv;
out vec3 vRgb;
out float vAlpha, vHalfPx;

void main() {
  float len = aLook.z + uStretch * (0.55 + 0.9 * aLook.w);
  float mid = mod(aLane.y - uTravel, uSpan) - 1.2;
  float z = max(mid + (aQuad.y - 0.5) * len, 0.14);

  float a = aLane.x + uRoll + uTwist * z;
  // the mouth opens like a trumpet while you are still levelling out
  float r = aLane.w * (1.0 + uTip * 1.4 * exp(-z * 0.8));
  // steering bends the far end; the walls beside you hardly move
  vec2 axis = uSteer * z * z * 0.036 - vec2(0.0, uTip * (0.42 * z + 0.05 * z * z));

  float halfPx = aLane.z / z * uScale;
  float drawPx = max(halfPx, uMinHalf); // never thinner than a pixel, only fainter
  vec2 p = r * vec2(cos(a), sin(a)) + axis;
  vec2 px = p / z * uScale + vec2(-sin(a), cos(a)) * drawPx * aQuad.x;
  gl_Position = vec4((px + uCentre) / uHalf, 0.0, 1.0);

  float far = 1.0 - smoothstep(uSpan * 0.42, uSpan - 1.6, z);
  float near = smoothstep(0.3, 1.25, z);
  vUv = aQuad;
  vRgb = uPal[int(aLook.x)];
  vAlpha = aLook.y * far * near * halfPx / drawPx;
  vHalfPx = drawPx;
}`;

export const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vRgb;
in float vAlpha, vHalfPx;
uniform vec4 uCalm;       // centre and radii of the quiet zone, in pixels
uniform vec3 uQuiet;      // light left inside it, and where it starts and ends
uniform vec2 uEdge;       // soft edge at the top and bottom, in pixels
uniform float uHeight, uTail, uCover, uGain;
out vec4 frag;

void main() {
  float side = clamp((1.0 - abs(vUv.x)) * vHalfPx, 0.0, 1.0);
  float ends = smoothstep(0.0, 0.06 + 0.12 * uTail, vUv.y) * smoothstep(0.0, 0.06 + 0.84 * uTail, 1.0 - vUv.y);
  vec2 q = abs((gl_FragCoord.xy - uCalm.xy) / uCalm.zw);
  float d = pow(pow(q.x, 2.6) + pow(q.y, 2.6), 1.0 / 2.6);
  float quiet = mix(uQuiet.x, 1.0, smoothstep(uQuiet.y, uQuiet.z, d));
  float top = smoothstep(0.0, max(uEdge.x, 1.0), uHeight - gl_FragCoord.y);
  float bottom = smoothstep(0.0, max(uEdge.y, 1.0), gl_FragCoord.y);
  float a = vAlpha * side * ends * quiet * top * bottom * uGain;
  frag = vec4(vRgb * a, a * uCover);
}`;
