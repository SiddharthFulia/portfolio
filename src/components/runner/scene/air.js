// Light, haze and sky of the place, in one set of numbers for everything in the
// scene: the haze a thing fades into is the sky behind it, and the water mirrors
// the same sky. Between two places all of it changes together.
//
//   const air = makeAir(stage)
//   air.mix(a, b, k)         a, b: places; k: 0 is all of a, 1 all of b
//   air.horizon(eye, sink)   where the sea ends for an eye that high above the path; what is behind it is not seen
//   air.solid({ … })         the stuff of the world: a colour, a glow and a gloss
//                            in every corner of the mesh (kit.js), bent and hazy
//   air.shader({ … })        a material of its own that knows the sky: sky(dir), hazy(color, view)
import { AdditiveBlending, BackSide, Color, DirectionalLight, Mesh, MeshLambertMaterial, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3 } from 'three'
import { STRAIGHT } from '../../arcade/runner/stage'
import { PLACES } from './places'

// as it is on the screen, for what is mixed after the tone mapping
const seen = (hex) => { const c = {}; new Color(hex).getRGB(c, SRGBColorSpace); return new Vector3(c.r, c.g, c.b) }
const TINTS = ['top', 'mid', 'low', 'glow', 'veilTint', 'deep', 'light', 'edgeA', 'edgeB']
const LIGHTS = ['sun', 'above', 'below', 'rim', 'panel', 'stone', 'dust']
const NUMBERS = ['shine', 'disc', 'seas', 'stars', 'veil', 'north', 'clouds', 'power', 'fill', 'rimPower', 'near', 'far']

const SKY = `
  uniform vec3 uTop, uMid, uLow, uGlow, uAt; uniform float uShine, uNear, uFar, uTime;
  vec3 sky(vec3 d) {
    float h = max(d.y, 0.0);
    vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.26, h));
    c = mix(c, uTop, smoothstep(0.16, 0.8, h));
    float s = max(0.0, dot(d, uAt));
    return c + uGlow * (pow(s, 7.0) * 0.26 + pow(s, 60.0) * 0.30) * uShine;
  }
  // 'view': from the eye to the spot, in the directions of the camera
  vec3 ahead(vec3 view) { vec3 d = normalize(view) * mat3(viewMatrix); d.y = max(d.y, 0.0) * 0.6 + 0.012; return normalize(d); }
  vec3 hazy(vec3 c, vec3 view, float glow) { return mix(c, sky(ahead(view)), smoothstep(uNear, uFar, length(view)) * (1.0 - 0.35 * min(1.0, glow))); }
  float grit(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`

// Stone that has been broken and mended with gold.
const VEINS = `
  { vec3 q = vSpot * 2.3 + 0.35 * sin(vSpot.yzx * 5.0); q += 0.10 * sin(q.zxy * 11.0);
    float n = sin(q.x * 2.1 + 1.3 * sin(q.y * 1.7)) + sin(q.y * 1.9 + 1.1 * sin(q.z * 2.3 + 1.0)) + sin(q.z * 2.4 + q.x);
    float line = 1.0 - smoothstep(0.012, 0.045, abs(n - 0.35)), wide = max(0.001, fwidth(n));
    line *= smoothstep(0.35, 0.10, wide) * step(vLook.x, 0.1) * smoothstep(-0.9, 0.6, sin(q.x * 1.3 + q.y * 0.9 + 2.0));
    totalEmissiveRadiance += vec3(1.0, 0.56, 0.20) * line * 0.85;
    diffuseColor.rgb *= 0.90 + 0.10 * sin(n * 6.0); }`

export default function makeAir(stage) {
  const { scene, bend } = stage
  const own = PLACES.map((p) => {
    const q = { ...p, edgeA: p.edge[0], edgeB: p.edge[1] }
    return Object.fromEntries([
      ...TINTS.map((k) => [k, seen(q[k])]), ...LIGHTS.map((k) => [k, new Color(q[k])]), ...NUMBERS.map((k) => [k, q[k]]), ['at', new Vector3(...p.at).normalize()],
    ])
  })
  const now = Object.fromEntries([...TINTS.map((k) => [k, new Vector3()]), ...LIGHTS.map((k) => [k, new Color()]), ...NUMBERS.map((k) => [k, 0]), ['at', new Vector3()]])
  const u = {
    uTop: { value: now.top }, uMid: { value: now.mid }, uLow: { value: now.low }, uGlow: { value: now.glow }, uAt: { value: now.at },
    uShine: { value: 0 }, uNear: { value: 1 }, uFar: { value: 2 }, uTime: { value: 0 },
    uEdgeA: { value: now.edgeA }, uEdgeB: { value: now.edgeB }, uDeep: { value: now.deep }, uLight: { value: now.light },
    uDisc: { value: 0 }, uSeas: { value: 0 }, uMist: { value: 0 }, uStars: { value: 0 }, uVeil: { value: 0 }, uVeilTint: { value: now.veilTint }, uNorth: { value: 0 }, uHorizon: { value: new Vector2(60, -0.1) },
  }

  const { sun, sky: fill } = stage.light({ from: [-4.5, 11, 6.5], reach: 8 })
  const rim = new DirectionalLight('#ffffff', 1)
  scene.add(rim)

  // ── the dome ── the last of what is solid, so that only the sky that is seen is painted
  const dome = new Mesh(new SphereGeometry(10, 36, 22), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.999999; }',
    fragmentShader: `${SKY}
      uniform float uDisc, uSeas, uStars, uVeil, uNorth; uniform vec3 uVeilTint; varying vec3 vDir;
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(grit(i), grit(i + vec2(1, 0)), f.x), mix(grit(i + vec2(0, 1)), grit(i + vec2(1, 1)), f.x), f.y); }
      float cloudy(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.28 + noise(p * 4.3 + 3.0) * 0.17; }
      float bay(vec2 p, vec2 at, vec2 wide) { return 1.0 - smoothstep(0.45, 1.22, length((p - at) / wide)); }
      void main() {
        vec3 d = normalize(vDir), c = sky(d); float h = d.y, s = dot(d, uAt);
        if (uStars > 0.01 && h > 0.0) {
          vec2 g = vec2(atan(d.x, -d.z) * 46.0, h * 58.0), i = floor(g); float k = grit(i);
          vec2 q = fract(g) - 0.5 - (vec2(grit(i + 3.1), grit(i + 7.7)) - 0.5) * 0.6;
          c += step(0.93, k) * smoothstep(0.11, 0.0, length(q)) * uStars * smoothstep(0.03, 0.4, h) * (0.45 + 0.55 * fract(k * 77.0)) * (0.7 + 0.3 * sin(uTime * 1.7 + k * 90.0)) * (1.0 - smoothstep(0.9, 0.97, s));
        }
        if (uNorth > 0.01 && h > 0.0) {
          // curtains of light: a wavy foot, long soft rays upwards
          float a = atan(d.x, -d.z), sum = 0.0; vec3 glow = vec3(0.0);
          for (int n = 0; n < 3; n++) {
            float o = float(n), w = a * (2.1 + o * 0.7) + uTime * (0.045 + 0.02 * o) + o * 2.4;
            float foot = 0.13 + 0.10 * o + 0.055 * sin(w * 1.7) + 0.03 * sin(w * 4.3 + o);
            float up = (h - foot) / (0.30 + 0.07 * sin(w));
            float ray = 0.55 + 0.45 * noise(vec2(w * 9.0 + 0.6 * sin(w * 3.0), uTime * 0.25 + o));
            float k = smoothstep(-0.05, 0.03, up) * exp(-max(0.0, up) * 2.6) * ray * (0.55 + 0.45 * sin(w * 1.1 + o * 2.0));
            glow += mix(vec3(0.24, 1.0, 0.62), vec3(0.62, 0.36, 1.0), smoothstep(0.05, 0.75, up)) * max(0.0, k) * (0.85 - 0.18 * o);
          }
          c += glow * uNorth * 0.8;
        }
        // Measured on the screen, so that it is round also at the side of a wide picture.
        vec3 eye = mat3(viewMatrix) * d, mid = mat3(viewMatrix) * uAt;
        if (s > 0.8 && eye.z < 0.0 && mid.z < 0.0) {
          vec2 q = (eye.xy / eye.z - mid.xy / mid.z) * mid.z / sqrt(uDisc * 2.0); float r = length(q), moon = min(1.0, uSeas * 2.0);
          float full = 1.0 - smoothstep(mix(0.74, 0.975, moon), mix(1.22, 1.0, moon), r);
          if (moon > 0.0) c += uGlow * moon * (0.30 * exp(-3.4 * max(0.0, r - 1.0)) + 0.10 * exp(-0.9 * max(0.0, r - 1.0)));
          if (full > 0.0) {
            vec2 w = q + (vec2(cloudy(q * 3.1 + 4.1), cloudy(q * 3.1 + 11.7)) - 0.5) * 0.34;
            float seas = bay(w, vec2(-0.26, 0.48), vec2(0.36, 0.30)) + bay(w, vec2(0.27, 0.44), vec2(0.22, 0.20)) + bay(w, vec2(0.46, 0.14), vec2(0.27, 0.22)) + bay(w, vec2(0.79, 0.32), vec2(0.10, 0.13))
              + bay(w, vec2(0.70, -0.10), vec2(0.14, 0.21)) + bay(w, vec2(-0.66, 0.16), vec2(0.23, 0.46)) + bay(w, vec2(-0.58, -0.38), vec2(0.15, 0.15)) + bay(w, vec2(-0.22, -0.30), vec2(0.26, 0.20));
            vec2 ray = q - vec2(-0.08, -0.66); float far = length(ray), a = atan(ray.y, ray.x);
            float bright = exp(-far * 2.6) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(a * 7.0 + 2.0 * sin(a * 3.0)), 3.0)) + smoothstep(0.075, 0.04, far) * 0.5;
            float ground = 1.05 - 0.27 * min(1.0, seas) * (0.80 + 0.35 * cloudy(q * 6.0 + 2.0)) + 0.16 * bright + 0.12 * (noise(q * 15.0 + 5.0) - 0.5) + 0.07 * (noise(q * 31.0) - 0.5);
            float ball = sqrt(max(0.0, 1.0 - r * r)); vec3 dust = mix(uGlow, uGlow * vec3(0.90, 0.95, 1.06), min(1.0, seas));
            c = mix(c, mix(vec3(1.0, 0.99, 0.94) * 1.12 * (0.84 + 0.18 * ball), dust * ground * (0.80 + 0.22 * ball + 0.05 * dot(q, vec2(0.6, 0.8))), moon), full);
          }
        }
        if (uVeil > 0.01 && h > -0.01) {
          vec2 p = vec2(d.x * 2.6, h * 15.0) / (0.55 + h) + vec2(uTime * 0.006, 0.0);
          float v = smoothstep(0.50, 0.80, cloudy(p)) * uVeil * smoothstep(0.0, 0.07, h) * (1.0 - smoothstep(0.30, 0.75, h));
          c = mix(c, uVeilTint + uGlow * pow(max(0.0, s), 14.0) * 0.45 * uShine, v * 0.72);
        }
        gl_FragColor = vec4(c + (grit(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
      }`,
  }))
  dome.frustumCulled = false
  dome.renderOrder = 10
  scene.add(dome)

  // ── the stuff of the world ──
  // look: glow, gloss, sway. `mirror`: seen upside down in the water.
  const solid = ({ mirror = 0, lamp = null, stone = false, mist = 1, ...rest } = {}) => {
    const m = new MeshLambertMaterial({ vertexColors: true, fog: false, ...rest })
    bend(m)
    const bent = m.onBeforeCompile
    const mine = { uMirror: { value: mirror }, uFoot: { value: mist }, uLampAt: { value: lamp ? new Vector3(...lamp.at) : new Vector3() }, uLamp: { value: lamp ? new Color(lamp.color).multiplyScalar(lamp.power) : new Color(0) } }
    m.onBeforeCompile = (shader) => {
      bent(shader)
      Object.assign(shader.uniforms, u, mine)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          attribute vec3 look; varying vec3 vLook, vOut, vSpot; varying float vHigh; uniform float uTime, uMirror;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vLook = look; vSpot = position; vOut = normal;
          transformed.x += look.z * sin(uTime * 1.7 + position.y * 0.8 + position.z * 0.7);
          transformed.z += look.z * 0.6 * cos(uTime * 1.2 + position.y * 0.6 + position.x);`)
        .replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            mvPosition = instanceMatrix * mvPosition;
          #endif
          mvPosition = modelMatrix * mvPosition;
          vHigh = mvPosition.y - (${WATER.toFixed(2)});
          if (uMirror > 0.5) { mvPosition.y = ${(2 * WATER).toFixed(2)} - mvPosition.y; mvPosition.x += 0.05 * sin(vHigh * 5.0 + uTime * 2.2) * min(1.0, vHigh * 0.4); }
          mvPosition = viewMatrix * mvPosition;`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          ${SKY}
          varying vec3 vLook, vOut, vSpot; varying float vHigh; uniform float uMirror; uniform vec3 uLampAt, uLamp, uDeep, uLight; uniform float uMist, uFoot; uniform vec2 uHorizon;`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if (uMirror > 0.5 && (vHigh < 0.0 || vLook.x > 1.55)) discard; // lights lie on the water as light only (glow.js)
          // the water lets things through: what has sunk behind the horizon must not show in it
          { vec3 from = -vViewPosition * mat3(viewMatrix); float far = -from.z;
            if (uMirror > 0.5 ? grit(gl_FragCoord.xy) < smoothstep(uHorizon.x * 0.75, uHorizon.x * 1.2, far) : far > uHorizon.x && from.y < uHorizon.y * far) discard; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec3 q = vSpot; float patch_ = sin(q.x * 19.0 + 1.4 * sin(q.z * 11.0)) * sin(q.y * 21.0 + 1.4 * sin(q.x * 13.0)) * sin(q.z * 18.0 + 1.4 * sin(q.y * 12.0));
            // leaves and flowers: small light and dark spots
            diffuseColor.rgb *= 1.0 + smoothstep(0.02, 0.03, vLook.z) * smoothstep(0.06, 0.05, vLook.z) * smoothstep(40.0, 9.0, length(vViewPosition)) * (0.34 * smoothstep(0.05, 0.40, patch_) - 0.22 * smoothstep(-0.05, -0.40, patch_)); }`)
        .replace('#include <emissivemap_fragment>', `
          // what shines strongly is a ball of light: white in the middle, its colour at the rim
          totalEmissiveRadiance += diffuseColor.rgb * vLook.x * mix(vec3(1.0), mix(vec3(0.62, 0.42, 0.30), vec3(1.0), pow(saturate(dot(normal, normalize(vViewPosition))), 0.7)), step(1.6, vLook.x));
          ${stone ? VEINS : ''}
          { vec3 to = uLampAt - vSpot; float gone = dot(to, to); totalEmissiveRadiance += diffuseColor.rgb * uLamp * max(0.0, dot(normalize(vOut), to * inversesqrt(gone + 1e-4)) * 0.75 + 0.25) / (1.0 + gone * 7.0); }`)
        .replace('#include <envmap_fragment>', `{ vec3 see = -normalize(vViewPosition); float graze = 1.0 - saturate(dot(normal, -see));
            vec3 back = pow(sky(normalize(max(reflect(see, normal) * mat3(viewMatrix), vec3(-1.0, 0.02, -1.0)))), vec3(2.2));
            outgoingLight += back * vLook.y * (0.10 + 0.9 * graze * graze * graze); }`)
        .replace('#include <fog_fragment>', `// what stands in the clouds has no hard foot
          gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uDeep, uLight, 0.62), smoothstep(1.3, 0.15, vHigh) * uMist * uFoot);
          gl_FragColor.rgb = hazy(gl_FragColor.rgb, -vViewPosition, vLook.x);`)
    }
    m.customProgramCacheKey = () => (stone ? 'stone' : 'solid')
    m.mine = mine
    return m
  }

  // A mesh of its own kind: 'vertex' sets `transformed`, 'paint' sets `c`, both in the colours of the screen.
  const shader = ({ head = '', vertex = '', paint, uniforms = {}, light = false, ...rest }) => {
    const m = new ShaderMaterial({
      uniforms: { ...u, ...uniforms },
      ...(light ? { transparent: true, depthWrite: false, blending: AdditiveBlending } : null),
      ...rest,
      vertexShader: `#include <common>
        uniform float uTime; varying vec3 vView; varying vec2 vAt; ${head}
        void main() { vec3 transformed = position; vAt = uv; ${vertex}
          #include <project_vertex>
          vView = mvPosition.xyz; }`,
      fragmentShader: `${SKY}
        varying vec3 vView; varying vec2 vAt; ${head.replace(/attribute[^;]*;/g, '')}
        void main() { vec4 c = vec4(1.0); ${paint}
          gl_FragColor = c; }`,
    })
    return bend(m)
  }

  return {
    u, now, solid, shader, SKY, dome,
    mix(a, b, k) {
      const A = own[a], B = own[b]
      for (const n of TINTS) now[n].lerpVectors(A[n], B[n], k)
      for (const n of LIGHTS) now[n].lerpColors(A[n], B[n], k)
      for (const n of NUMBERS) now[n] = A[n] + (B[n] - A[n]) * k
      now.at.lerpVectors(A.at, B.at, k).normalize()
      u.uShine.value = now.shine; u.uNear.value = now.near; u.uFar.value = now.far
      u.uDisc.value = now.disc; u.uSeas.value = now.seas; u.uMist.value = now.clouds; u.uStars.value = now.stars; u.uVeil.value = now.veil; u.uNorth.value = now.north
      sun.color.copy(now.sun); sun.intensity = now.power
      fill.color.copy(now.above); fill.groundColor.copy(now.below); fill.intensity = now.fill
      rim.color.copy(now.rim); rim.intensity = now.rimPower
      rim.position.set(now.at.x * 12, 4.2, -10)
    },
    tick(t) { u.uTime.value = t % 1000 },
    horizon(eye, sink) { const far = Math.sqrt(STRAIGHT * STRAIGHT + (eye - WATER) / sink); u.uHorizon.value.set(far, -2 * sink * (far - STRAIGHT)) },
  }
}

/** The height of the water, or of the clouds: the path lies above it. */
export const WATER = -0.62
export { seen }
