// The glass of the table: what every part of it has in common. One room with two
// long lamps is reflected everywhere, worked out in the shader, so nothing needs a
// picture of the surroundings. All light in the glass comes from the uniforms here.
//
// Table places are those of the rules (x across, y along); in the scene y is -z.
import { Color, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'

export const TEAMS = ['#ffab3d', '#46bdff']
const list = (n, make) => Array.from({ length: n }, make)

export function makeLight({ W, L, CORNER }, goal) {
  return {
    uTime: { value: 0 },
    uTable: { value: new Vector4(W, L, CORNER, goal) },
    uA: { value: new Color(TEAMS[0]) },
    uB: { value: new Color(TEAMS[1]) },
    uPuck: { value: new Vector3(0, 0, 0) },        // place, how bright
    uPuckTint: { value: new Color('#ffffff') },
    uMallet: { value: list(4, () => new Vector3(0, 0, 0)) },
    uMalletTint: { value: list(4, () => new Color(0, 0, 0)) },
    uHit: { value: list(4, () => new Vector4(0, 0, 9, 0)) }, // place, seconds since, how hard
    uGoal: { value: new Vector3(1, 99, 0) },       // which end, seconds since, whose colour
    uTurn: { value: new Vector2(1, 0) },           // how the numbers lie for the one who looks
    uDigits: { value: null },
    uScore: { value: new Vector2(0, 0) },          // how much each number shines after a goal
  }
}

export const COMMON = /* glsl */`
uniform float uTime; uniform vec4 uTable; uniform vec3 uA, uB, uPuck, uPuckTint, uGoal;
uniform vec3 uMallet[4]; uniform vec3 uMalletTint[4]; uniform vec4 uHit[4];
float roundBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float lamp(vec2 c, vec2 at, vec2 b, float turn) {
  float s = sin(turn), k = cos(turn); c -= at; c = vec2(k * c.x - s * c.y, s * c.x + k * c.y);
  return smoothstep(0.09, -0.05, roundBox(c, b, 0.05));
}
// What a ray that leaves the glass in this direction sees of the room. In a large flat
// piece the lamps are thin and faint, else they would lie over half the table.
vec3 room(vec3 d, float flat_) {
  vec2 c = d.xz / max(d.y, 0.05);
  float up = smoothstep(0.0, 0.25, d.y);
  vec3 col = mix(vec3(0.010, 0.012, 0.020), vec3(0.030, 0.036, 0.055), up);
  col += vec3(1.0, 0.93, 0.82) * mix(5.0, 1.0, flat_) * up * lamp(c, vec2(-0.72, -0.42), vec2(mix(0.10, 0.004, flat_), 0.85), 0.5);
  col += vec3(0.72, 0.86, 1.0) * mix(2.2, 0.8, flat_) * up * lamp(c, vec2(0.95, -0.75), vec2(mix(0.05, 0.004, flat_), 0.6), -0.35);
  col += vec3(0.5, 0.55, 0.7) * 0.5 * exp(-pow((d.y - 0.12) * 9.0, 2.0));
  return col;
}
float mirror(float cosine) { return 0.045 + 0.955 * pow(1.0 - clamp(cosine, 0.0, 1.0), 5.0); }
vec3 sideTint(float y) { return mix(uA, uB, smoothstep(-0.35, 0.35, y / uTable.y)); }
vec3 goalTint() { return uGoal.z < 0.5 ? uA : uB; }
float hits(vec2 p, float wide) {
  float sum = 0.0;
  for (int i = 0; i < 4; i++) { vec2 d = p - uHit[i].xy; sum += uHit[i].w * exp(-dot(d, d) * wide) * exp(-uHit[i].z * 6.0); }
  return sum;
}
`
export const OUT = /* glsl */`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`
export const VERTEX = /* glsl */`
varying vec2 vP; varying vec3 vWorld, vNormal; varying float vHeight;
void main() {
  vP = vec2(position.x, -position.z); vHeight = position.y;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz; vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`
export const VARY = 'varying vec2 vP; varying vec3 vWorld, vNormal; varying float vHeight;\n'

export const glass = (light, fragmentShader, more = {}) => new ShaderMaterial({
  vertexShader: VERTEX, ...more,
  uniforms: { ...light, ...more.uniforms },
  fragmentShader: VARY + COMMON + fragmentShader,
})
