// The paint of the places: a colour in every corner of the mesh, a grain on top
// (grain.js), windows that shine by themselves, wet stone that mirrors the sky,
// and a row of lamps that never ends. The lamps cost one light, not forty:
// they stand at even distances, so every spot only asks for its nearest one.
import { Color, MeshLambertMaterial, SRGBColorSpace, Vector3, Vector4 } from 'three'

// As it is on the screen, for what is mixed in after the tone mapping.
const seen = (hex) => { const c = {}; new Color(hex).getRGB(c, SRGBColorSpace); return new Vector3(c.r, c.g, c.b) }

export const clock = { value: 0 }

export default function paint(stage, grain, { air, near = 30, far = 130, sheen = '#8fb4c8', lamp = '#ffb566', power = 0, lamps = [4.3, 4.2, 12, 0], reach = 0.16, drops = 0, water, ...rest } = {}) {
  const material = new MeshLambertMaterial({ vertexColors: true, fog: true, ...rest })
  const own = {
    uGrain: { value: grain }, uTime: clock,
    uAir: { value: seen(air) }, uNear: { value: near }, uFar: { value: far },
    uSheen: { value: new Color(sheen) },
    uLamp: { value: new Color(lamp).multiplyScalar(power) },
    uLamps: { value: new Vector4(...lamps) }, // x and height, distance between two, where the first stands
    uReach: { value: reach }, uDrops: { value: drops },
  }
  if (water) { // under the sea the haze is brighter towards the surface, like the sky dome there
    material.defines = { ...material.defines, WATER: '' }
    own.uMid = { value: seen(water[0]) }
    own.uTop = { value: seen(water[1]) }
  }
  stage.bend(material)
  const bent = material.onBeforeCompile
  material.onBeforeCompile = (shader) => {
    bent(shader)
    Object.assign(shader.uniforms, own)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 look; uniform float uTime;
        varying vec2 vGrain; varying vec3 vLook, vPlace, vOut; flat varying float vOn;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vGrain = uv; vOn = look.x; vLook = look.yzw; vPlace = position; vOut = normal;
        transformed.x += look.w * sin(uTime * 1.6 + position.y * 0.7 + position.z * 0.9);
        transformed.z += look.w * 0.6 * cos(uTime * 1.3 + position.y * 0.6 + position.x);
        #ifdef SWIM
          float beat = 0.0;
          #ifdef USE_INSTANCING
            beat = instanceMatrix[3].x * 3.0 + float(gl_InstanceID) * 1.7;
          #endif
          #if SWIM == 1
            transformed.x += sin(uTime * 9.0 + beat - position.z * 5.0) * 0.07 * smoothstep(-0.3, 0.6, position.z);
          #elif SWIM == 2
            transformed.y += sin(uTime * 1.5 - position.z * 0.32) * 0.95 * smoothstep(-5.0, 8.0, position.z);
            transformed.y += sin(uTime * 0.9) * 0.5 * smoothstep(1.4, 4.0, abs(position.x)) * step(position.z, 0.0);
          #else
            transformed.y += sin(uTime * 9.0 + beat) * abs(position.x) * 0.55 * step(0.1, abs(position.x));
          #endif
        #endif`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform highp sampler2DArray uGrain; uniform vec3 uAir, uSheen, uLamp; uniform vec4 uLamps;
        uniform float uNear, uFar, uReach, uTime, uDrops;
        varying vec2 vGrain; varying vec3 vLook, vPlace, vOut; flat varying float vOn;
        #ifdef WATER
          uniform vec3 uMid, uTop;
        #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 bits = texture(uGrain, vec3(vGrain, vOn)).rgb;
        diffuseColor.rgb *= bits * 2.0;`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * vLook.x;
        vec3 toLamp = vec3(sign(vPlace.x) * uLamps.x - vPlace.x, uLamps.y - vPlace.y, -(mod(vPlace.z - uLamps.w + uLamps.z * 0.5, uLamps.z) - uLamps.z * 0.5));
        float gone = dot(toLamp, toLamp);
        float met = max(0.0, dot(normalize(vOut), toLamp * inversesqrt(gone + 0.01)) * 0.8 + 0.2);
        totalEmissiveRadiance += diffuseColor.rgb * uLamp * met / (1.0 + gone * uReach);
        #ifdef CAUSTIC
          vec2 w = vPlace.xz * 0.9; float t = uTime * 0.7;
          for (int i = 0; i < 3; i++) { w += vec2(sin(w.y * 1.3 + t), cos(w.x * 1.2 - t * 0.8)); }
          float net = pow(0.5 + 0.5 * sin(w.x + w.y), 7.0);
          totalEmissiveRadiance += diffuseColor.rgb * uSheen * net * uDrops * max(0.0, vOut.y);
        #endif`)
      .replace('#include <envmap_fragment>', `float graze = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
        outgoingLight = mix(outgoingLight, uSheen, vLook.y * smoothstep(0.25, 0.5, bits.g) * (0.05 + 0.75 * graze * graze * graze));`)
      .replace('#include <fog_fragment>', `float mist = smoothstep(uNear, uFar, vFogDepth) * (1.0 - 0.45 * min(1.0, vLook.x));
        vec3 haze = uAir;
        #ifdef WATER
          float up = dot(viewMatrix[1].xyz, -normalize(vViewPosition));
          haze = mix(mix(haze, uMid, smoothstep(0.0, 0.3, up)), uTop, smoothstep(0.22, 0.85, up));
        #endif
        gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, mist);`)
  }
  material.customProgramCacheKey = () => 'paint'
  material.own = own
  return material
}
