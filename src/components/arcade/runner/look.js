// The stuff all figures are made of: one material for cloth, skin, metal and
// eyes. Each corner says how smooth it is, whether it shines by itself and
// whether it is skin; a fine edge of light lifts the figure off the scene.
// Patterns are drawn here from the place a spot has on the standing body:
//   1 checked cloth  2 straw  3 knitted ribs  4 wicker  5 twisted rope  6 crust  7 hair
import { Color, MeshStandardMaterial } from 'three'

export default function makeLook() {
  const edge = { value: new Color('#bcd2ff') }, much = { value: 0.38 }, key = { value: 0 }
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uEdge: edge, uMuch: much, uKey: key })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 surf;\nattribute vec4 rest;\nvarying vec3 vSurf;\nvarying vec4 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf;\nvRest = rest;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSurf;
        varying vec4 vRest;
        uniform vec3 uEdge;
        uniform float uMuch, uKey;
        // a stripe of width w in every unit, soft over one pixel, gone when it gets too fine
        float stripe(float x, float w) {
          float e = fwidth(x), d = abs(fract(x) - 0.5) * 2.0;
          return mix(smoothstep(1.0 - w - e * 2.0, 1.0 - w + e * 2.0, d), w, smoothstep(0.25, 0.7, e));
        }
        float wave(float x) { float e = fwidth(x); return sin(x) * (1.0 - smoothstep(0.8, 2.4, e)); }
        float strands(vec3 q) { float a = atan(q.x, q.z) + 0.05 * sin(q.y * 31.0); return 0.6 * wave(a * 41.0) + 0.4 * wave(a * 93.0 + 2.0); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 q = vRest.xyz; float kind = vRest.w; vec3 c = diffuseColor.rgb;
          if (kind > 6.5) c *= 1.0 + 0.24 * strands(q);
          else if (kind > 5.5) c = mix(c, vec3(0.93, 0.74, 0.44), smoothstep(0.2, 0.75, wave(q.y * 105.0 + q.x * 42.0)));
          else if (kind > 4.5) c = mix(c, c * 0.52, smoothstep(0.1, 0.9, wave((q.x + q.z * 0.6) * 190.0 + q.y * 190.0)));
          else if (kind > 3.5) c *= 1.0 + 0.3 * wave(q.y * 170.0) * sign(sin(atan(q.x, q.z - 0.24) * 11.0));
          else if (kind > 2.5) c *= 1.0 + 0.16 * wave(atan(q.x, q.z) * 34.0);
          else if (kind > 1.5) c *= 1.0 + 0.13 * wave(length(q.xz + vec2(0.0, 0.012)) * 520.0) + 0.06 * wave(atan(q.x, q.z) * 60.0);
          else if (kind > 0.5) {
            float a = q.x * 15.0 + 0.5, b = q.y * 15.0;
            c = mix(c, vec3(0.86, 0.80, 0.68), 0.5 * (stripe(a, 0.42) + stripe(b, 0.42)));
            c = mix(c, vec3(0.62, 0.05, 0.03), 0.8 * max(stripe(a + 0.5, 0.07), stripe(b + 0.5, 0.07)));
          }
          diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x; if (vRest.w > 6.5) roughnessFactor = min(1.0, roughnessFactor * (1.0 + 0.3 * strands(vRest.xyz)));')
      .replace('#include <opaque_fragment>', `
        { float turned = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
          vec3 above = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          float fromTop = 0.45 + 0.55 * saturate(dot(normal, above) * 0.6 + 0.5);
          outgoingLight += uEdge * uMuch * pow(turned, 3.2) * fromTop * (0.25 + diffuseColor.rgb);
          // a lamp beside the camera, for this figure alone
          float lamp = saturate(dot(normal, normalize(vec3(-0.5, 0.55, 0.8))) * 0.75 + 0.25);
          outgoingLight += diffuseColor.rgb * vec3(1.0, 0.95, 0.88) * uKey * lamp * lamp;
          // skin is a little warmer where it turns away, as much as there is light, and never quite dark
          outgoingLight *= 1.0 + vec3(0.16, 0.02, -0.03) * vSurf.z * (0.3 + 0.7 * turned);
          outgoingLight += diffuseColor.rgb * vec3(0.135, 0.095, 0.08) * vSurf.z;
          outgoingLight += diffuseColor.rgb * vSurf.y; }
        #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => 'figure'
  return { material, edge: edge.value, set much(v) { much.value = v }, set key(v) { key.value = v } }
}
