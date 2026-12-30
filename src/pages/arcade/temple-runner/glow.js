// Soft round spots that cost nothing: halos of lamps, pools of light on the
// ground, dark spots under stones, dust, petals, sparks. All in one draw.
//
//   const spots = makeSpots(look, 64)
//   spots.set(i, { x, y, z, size, color, add, flat })   add 1 light … 0 paint
//   spots.hide(i)
import { AdditiveBlending, Color, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial } from 'three'
import { AIR } from './look.js'

const tone = new Color()

export default function makeSpots(look, many, { light = false } = {}) {
  const quad = new PlaneGeometry(1, 1), g = new InstancedBufferGeometry()
  g.index = quad.index
  g.setAttribute('position', quad.attributes.position)
  const at = new InstancedBufferAttribute(new Float32Array(many * 4), 4), paint = new InstancedBufferAttribute(new Float32Array(many * 4), 4), kind = new InstancedBufferAttribute(new Float32Array(many * 2), 2)
  for (const a of [at, paint, kind]) a.setUsage(DynamicDrawUsage)
  g.setAttribute('at', at)
  g.setAttribute('paint', paint)
  g.setAttribute('kind', kind)
  g.instanceCount = many
  const material = new ShaderMaterial({
    uniforms: look.u, transparent: true, depthWrite: false,
    ...(light ? { blending: AdditiveBlending } : { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor }),
    vertexShader: /* glsl */`
      uniform float uBend, uTime, uLamp;
      attribute vec4 at, paint; attribute vec2 kind;
      varying vec2 vIn; varying vec4 vPaint; varying vec3 vLand; varying float vAdd, vFlat;
      void main() {
        vIn = position.xy * 2.0; vPaint = paint; vAdd = kind.x; vFlat = kind.y;
        float size = at.w;
        if (kind.x > 0.5 && kind.x < 1.5) { size *= 0.96 + 0.06 * sin(uTime * 9.0 + at.x * 3.0) + 0.04 * sin(uTime * 23.0 + at.z); vPaint.a *= min(1.6, uLamp); }
        vec3 land = at.xyz;
        if (kind.y > 0.5) land += vec3(position.x, 0.0, -position.y) * size;
        vLand = land;
        vec4 p = modelViewMatrix * vec4(land, 1.0);
        if (kind.y < 0.5) p.xy += position.xy * size;
        float away = max(0.0, -p.z - 10.0);
        p.xyz -= (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * away * away * uBend;
        if (kind.y > 0.5) p.z += 0.02 + away * 0.004;
        gl_Position = at.w > 0.0 ? projectionMatrix * p : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vIn; varying vec4 vPaint; varying vec3 vLand; varying float vAdd, vFlat;
      ${AIR}
      void main() {
        float r = dot(vIn, vIn);
        if (r > 1.0) discard;
        float a = vAdd > 1.5 ? smoothstep(1.0, 0.55, r) : pow(1.0 - r, vAdd > 0.5 ? 2.6 : 1.5);
        a *= vPaint.a;
        vec3 ray = vLand - uEye;
        float thick = 1.0 - exp(-pow(length(ray) / uFar, 2.4));
        vec3 c = vPaint.rgb;
        if (vAdd < 0.5) c = mix(c, air(normalize(ray)), thick); else a *= 1.0 - thick * 0.75;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, vAdd > 0.5 && vAdd < 1.5 ? 0.0 : a); // faded last, or faint light turns milky
      }`,
  })
  const mesh = new Mesh(g, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  return {
    mesh,
    set(i, { x, y, z, size, color = '#ffffff', a = 1, add = 0, flat = false }) {
      tone.set(color)
      at.setXYZW(i, x, y, z, size)
      paint.setXYZW(i, tone.r, tone.g, tone.b, a)
      kind.setXY(i, add, flat ? 1 : 0)
      at.needsUpdate = paint.needsUpdate = kind.needsUpdate = true
    },
    hide(i) { if (at.getW(i)) { at.setW(i, 0); at.needsUpdate = true } },
  }
}
