// Light, air and surfaces of the ruined city: everything in it shares one set
// of uniforms, so day turns into dusk and night in every stone at once.
//
//   const look = makeLook()
//   look.stone  look.path  look.leaf  look.water  look.far      the materials
//   look.coin turns round and round, look.charm swings, so that its shape is always seen
//   look.time(level)        1 day, 2 dusk, 3 night, 4 day …     it blends over
//   look.update(dt, eye, here, turn)
import {
  Color, DataTexture, DoubleSide, LinearMipmapLinearFilter, LinearFilter, MeshLambertMaterial, RepeatWrapping,
  RGBAFormat, Vector2, Vector3, Vector4,
} from 'three'

export const HOLES = 6
const rgb = (hex) => new Color(hex)

// Sun: how high (degrees) and in which direction of the land it stands.
const TIMES = [
  { // day
    haze: rgb('#7fc3b4'), sky: rgb('#11708f'), deep: rgb('#2d7f78'), glow: rgb('#ffdf9a'), glowBy: 0.5,
    sun: rgb('#ffe9c0'), power: 3.3, high: 41, side: 28, above: rgb('#a8dce6'), below: rgb('#6a7440'), fill: 1.25,
    moss: rgb('#55803a'), lamp: 0.3, stars: 0, far: 76, disc: rgb('#fffbe6'),
  },
  { // dusk
    haze: rgb('#f0956a'), sky: rgb('#4b2a6b'), deep: rgb('#6d3b62'), glow: rgb('#ff9a4a'), glowBy: 0.95,
    sun: rgb('#ff9f60'), power: 3.4, high: 17, side: 17, above: rgb('#b79ad8'), below: rgb('#96604a'), fill: 1.9,
    moss: rgb('#5d6b34'), lamp: 0.8, stars: 0.08, far: 66, disc: rgb('#ffd9a0'),
  },
  { // night
    haze: rgb('#23486f'), sky: rgb('#080a24'), deep: rgb('#0f4557'), glow: rgb('#7fc4ff'), glowBy: 0.3,
    sun: rgb('#a8c8ff'), power: 1.55, high: 34, side: -24, above: rgb('#5a74b8'), below: rgb('#2a3a4a'), fill: 1.7,
    moss: rgb('#2f7a5c'), lamp: 1.2, stars: 1, far: 64, disc: rgb('#eaf3ff'),
  },
]

// Halfway from one to the next. Straight from teal to apricot would be grey.
const BETWEEN = [
  { haze: rgb('#f6cf8f'), sky: rgb('#4a86a8'), deep: rgb('#7a7358') },
  { haze: rgb('#a4557e'), sky: rgb('#2a1c56'), deep: rgb('#4a3a66') },
  { haze: rgb('#f0b39c'), sky: rgb('#3d5f9a'), deep: rgb('#4f6d7c') },
]

// Four kinds of noise in one small picture that repeats: grain, blotches, large
// fields, and the light that falls through leaves.
function grain() {
  const N = 256, data = new Uint8Array(N * N * 4)
  let a = 77
  const any = () => { a = (Math.imul(a, 1103515245) + 12345) >>> 0; return a / 4294967296 }
  const layer = (out, cells, by) => {
    const g = Array.from({ length: cells * cells }, any), step = cells / N
    for (let y = 0; y < N; y++) {
      const fy = y * step, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), r0 = y0 * cells, r1 = ((y0 + 1) % cells) * cells
      for (let x = 0; x < N; x++) {
        const fx = x * step, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % cells
        const top = g[r0 + x0] + (g[r0 + x1] - g[r0 + x0]) * sx, low = g[r1 + x0] + (g[r1 + x1] - g[r1 + x0]) * sx
        out[y * N + x] += (top + (low - top) * sy) * by
      }
    }
  }
  const kinds = [[[128, 0.5], [64, 0.3], [32, 0.2]], [[32, 0.45], [16, 0.35], [8, 0.2]], [[4, 0.5], [8, 0.3], [16, 0.2]], [[20, 0.6], [43, 0.4]]]
  kinds.forEach((octaves, k) => {
    const out = new Float32Array(N * N)
    for (const [cells, by] of octaves) layer(out, cells, by)
    const wide = k === 3 ? 3.4 : 1.8
    for (let i = 0; i < out.length; i++) data[i * 4 + k] = Math.max(0, Math.min(255, ((out[i] - 0.5) * wide + 0.5) * 255))
  })
  const t = new DataTexture(data, N, N, RGBAFormat)
  t.wrapS = t.wrapT = RepeatWrapping
  t.minFilter = LinearMipmapLinearFilter
  t.magFilter = LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

// The air: what one sees of something far away, and the sky itself. Both use
// the same lines, so a tower fades into exactly the sky behind it.
export const AIR = /* glsl */`
uniform vec3 uHaze, uSky, uDeep, uGlow, uSun, uEye;
uniform float uFar, uTime;
vec3 air(vec3 dir) {
  vec3 c = mix(uHaze, uSky, pow(clamp(dir.y * 1.75, 0.0, 1.0), 0.72));
  c = mix(c, uDeep, smoothstep(0.02, -0.42, dir.y));
  float s = max(dot(dir, uSun), 0.0);
  return c + uGlow * (pow(s, 5.0) * 0.42 + pow(s, 36.0) * 0.5) * smoothstep(-0.35, 0.12, dir.y);
}`

export default function makeLook() {
  const u = {
    uTime: { value: 0 }, uBend: { value: 0.0011 }, uWind: { value: 1 }, uGrain: { value: grain() },
    uHaze: { value: new Color() }, uSky: { value: new Color() }, uDeep: { value: new Color() }, uGlow: { value: new Color() },
    uDisc: { value: new Color() }, uMoss: { value: new Color() }, uShine: { value: new Color() }, uLamp: { value: 1 }, uStars: { value: 0 },
    uFar: { value: 56 }, uSun: { value: new Vector3(0, 1, 0) }, uEye: { value: new Vector3() }, uHere: { value: new Vector3() },
    uHoles: { value: Array.from({ length: HOLES }, () => new Vector4(0, 0, 0, 0)) }, uTurnWay: { value: new Vector4(0, 0, 0, 0) },
    uRing: { value: new Vector2(4.2, 0) },
  }

  // What every surface has in common. `kind` picks the lines of its own.
  const dress = (material, kind) => {
    const is = (...k) => k.includes(kind)
    material.fog = false
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, u)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
uniform float uBend, uTime, uWind; uniform vec3 uHere;
attribute vec2 fx; varying vec3 vLand; varying vec3 vUp; varying vec2 vFx;
${is('path') ? 'attribute vec3 way; varying vec3 vWay; varying vec2 vIn;' : ''}`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
${is('coin', 'charm') ? `float spin = ${is('coin') ? 'uTime * 2.6 + instanceMatrix[3].z * 0.35 + instanceMatrix[3].x * 0.35' : '0.62 * sin(uTime * 2.1 + instanceMatrix[3].x)'}; mat2 turning = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)); objectNormal.xz = turning * objectNormal.xz;` : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
${is('coin', 'charm') ? `transformed.xz = turning * transformed.xz; transformed.y += sin(${is('coin') ? 'spin * 0.8' : 'uTime * 2.6'}) * ${is('coin') ? '0.04' : '0.07'};` : ''}
          vFx = fx; vUp = objectNormal;
          ${is('path') ? 'vWay = way; vIn = position.xz;' : ''}
          vec4 land = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            land = instanceMatrix * land; vUp = mat3(instanceMatrix) * vUp;
          #endif
          ${is('far') ? 'land.xyz += uHere;' : ''}
          vLand = land.xyz;
          #ifdef USE_INSTANCING
            if (fx.y > 0.0) {
              vec3 blow = vec3(sin(uTime * 1.7 + land.x * 0.5 + land.z * 0.3), sin(uTime * 2.3 + land.z) * 0.3, cos(uTime * 1.3 + land.z * 0.45)) * fx.y * 0.16 * uWind;
              transformed += blow * mat3(instanceMatrix) / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
            }
          #endif`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          ${is('far') ? '' : `{ float away = max(0.0, -mvPosition.z - 10.0);
            mvPosition.xyz -= (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * away * away * uBend;
            gl_Position = projectionMatrix * mvPosition; }`}`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
uniform sampler2D uGrain; uniform vec3 uMoss, uShine, uHere; uniform float uLamp, uWind;
varying vec3 vLand; varying vec3 vUp; varying vec2 vFx;
${AIR}
${is('path') ? `uniform vec4 uHoles[${HOLES}]; uniform vec4 uTurnWay; uniform vec2 uRing; varying vec3 vWay; varying vec2 vIn; vec2 onWay;` : ''}`)
        .replace('#include <map_fragment>', is('path') ? `
          // where on the path this spot is: metres along, metres to the right
          if (vWay.z == 0.0) onWay = vec2(vWay.x - vIn.y * vWay.y, vIn.x);
          else { vec2 q = vec2(uRing.x - vIn.x * vWay.z, -vIn.y); onWay = vec2(vWay.x + atan(q.y, q.x) * uRing.x, vWay.z * (uRing.x - length(q))); }
          float rough = texture2D(uGrain, onWay * 0.21).g, rim = 9.0;
          for (int i = 0; i < ${HOLES}; i++) {
            vec4 h = uHoles[i];
            if (h.w > 0.0) rim = min(rim, max(abs(onWay.x - h.x) - h.z, abs(onWay.y - h.y) - 0.76) + (rough - 0.5) * 0.3);
          }
          if (rim < 0.0) discard;` : '')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 up = normalize(vUp);
          float far = distance(vLand, uEye);
          ${is('stone', 'path', 'slate') ? `
          vec2 uv = abs(up.y) > 0.55 ? vLand.xz : (abs(up.x) > abs(up.z) ? vLand.zy : vLand.xy);
          vec4 big = texture2D(uGrain, uv * 0.045), fine = texture2D(uGrain, uv * 0.31 + 0.37);
          diffuseColor.rgb *= 0.66 + 0.34 * big.g + 0.42 * fine.r * fine.g;
          float crack = smoothstep(0.03, 0.0, abs(big.g - 0.5)) * fine.g * 0.5;
          diffuseColor.rgb *= 1.0 - crack * 0.7;
          float moss = smoothstep(0.6, 0.78, big.b * 0.75 + fine.g * 0.28 + up.y * 0.12 ${is('path') ? '- 0.14 + smoothstep(1.5, 2.7, abs(onWay.y)) * 0.24' : is('slate') ? '- 0.16' : ''});
          diffuseColor.rgb = mix(diffuseColor.rgb, uMoss * (0.35 + 0.75 * fine.g) * (0.6 + 0.4 * vColor.g / max(vColor.r, 0.01)), moss * 0.72 * step(vFx.x, 0.01));` : ''}
          ${is('leaf') ? 'diffuseColor.rgb *= 0.8 + 0.4 * texture2D(uGrain, vLand.xz * 0.05).b;' : ''}
          ${is('path') ? `
          { vec2 through = vLand.xz - uSun.xz / max(uSun.y, 0.25) * vLand.y;
            float leaves = smoothstep(0.3, 0.7, texture2D(uGrain, through * 0.085 + vec2(uTime * 0.0011, 0.0) * uWind).a);
            float grove = smoothstep(0.42, 0.62, texture2D(uGrain, through * 0.006 + 0.21).b);
            diffuseColor.rgb *= 1.0 - (1.0 - leaves) * grove * 0.42; }` : ''}
          ${is('path') ? `
          diffuseColor.rgb *= 0.55 + 0.45 * smoothstep(0.0, 0.16, rim);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.72, 0.42), 0.35 * (1.0 - smoothstep(0.0, 0.1, rim - 0.12)) * step(0.1, rim));
          ` : ''}`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * vFx.x * ${is('charm') ? 'max(uLamp, 0.62)' : 'uLamp'} * 2.4;
          ${is('path') ? `
          // the stones before a corner: arrows let into the ground, alight once it can be answered
          if (uTurnWay.w != 0.0) {
            float ahead = uTurnWay.x - onWay.x, len = uTurnWay.y;
            if (ahead > 0.0 && ahead < len && abs(onWay.y) < 2.3) {
              float at = onWay.y * uTurnWay.w, row = mod(ahead, 2.4) - 1.2;
              float cell = fract((at + abs(row) * 0.85 + 4.6) / 1.62) * 1.62;
              float arrow = smoothstep(0.0, 0.05, cell) * smoothstep(0.62, 0.57, cell) * smoothstep(1.02, 0.97, abs(row)) * smoothstep(2.4, 2.3, abs(onWay.y)) * (0.75 + 0.25 * fine.g);
              float run = 0.55 + 0.45 * sin((at * 1.6) - uTime * 9.0);
              vec3 tone = uTurnWay.z > 1.5 ? vec3(0.25, 1.0, 0.75) : vec3(1.0, 0.62, 0.16);
              diffuseColor.rgb = mix(diffuseColor.rgb, tone * 0.35, arrow * 0.85);
              totalEmissiveRadiance += tone * tone * arrow * (uTurnWay.z < 0.5 ? 0.5 : 0.45 + 0.75 * run);
            }
          }` : ''}`)
        .replace('#include <opaque_fragment>', `
          ${is('leaf') ? '{ vec3 ray = normalize(vLand - uEye); outgoingLight += diffuseColor.rgb * uShine * pow(max(dot(ray, uSun), 0.0), 3.0) * 0.55; }' : ''}
          ${is('water') ? `
          { vec2 w = vec2(atan(vUp.x, vUp.z) * 0.5, vLand.y * 0.07 + uTime * 0.36);
            float foam = texture2D(uGrain, w * vec2(0.9, 0.5) + vLand.xz * 0.01).g * 0.55 + texture2D(uGrain, w * vec2(2.1, 0.9) + 0.4).r * 0.5;
            float bright = 0.22 + 0.11 * dot(uShine, vec3(0.333)) * 2.0;
            outgoingLight = mix(mix(uDeep, uHaze, 0.35) * 0.9, mix(uHaze, vec3(1.0), 0.6) * (0.55 + bright), smoothstep(0.3, 0.8, foam)); }` : ''}
          #include <opaque_fragment>
          {
            vec3 ray = vLand - uEye;
            float thick = ${is('far') ? 'mix(0.96, 0.62, clamp(vLand.y / 60.0, 0.0, 1.0))' : '1.0 - exp(-pow(far / uFar, 2.4))'};
            float mist = smoothstep(-1.6, -13.0, vLand.y + (texture2D(uGrain, vLand.xz * 0.013 + uTime * 0.004).g - 0.5) * 5.0);
            thick = max(thick, mist * 0.94);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, air(normalize(ray)), clamp(thick, 0.0, 1.0));
          }`)
    }
    material.customProgramCacheKey = () => `ruins-${kind}`
    return material
  }
  const lambert = (kind, more) => dress(new MeshLambertMaterial({ vertexColors: true, ...more }), kind)

  // Between two times of day, 0..1..2, and over the end back to the day.
  const sunAt = { high: 41, side: 28 }
  let at = 0, to = 0
  const mix = (k) => {
    const a = TIMES[Math.floor(k) % 3], b = TIMES[Math.ceil(k) % 3], t = k % 1
    for (const [name, key] of [['haze', 'uHaze'], ['sky', 'uSky'], ['deep', 'uDeep'], ['disc', 'uDisc'], ['moss', 'uMoss']]) u[key].value.lerpColors(a[name], b[name], t)
    const num = (key) => a[key] + (b[key] - a[key]) * t
    for (const [name, key] of [['haze', 'uHaze'], ['sky', 'uSky'], ['deep', 'uDeep']]) u[key].value.lerp(BETWEEN[Math.floor(k) % 3][name], 2.8 * t * (1 - t))
    u.uGlow.value.lerpColors(a.glow, b.glow, t).multiplyScalar(num('glowBy'))
    u.uShine.value.lerpColors(a.sun, b.sun, t).multiplyScalar(num('power'))
    u.uLamp.value = num('lamp')
    u.uStars.value = num('stars')
    u.uFar.value = num('far')
    // Before the moon comes up the sun is gone: it dips below the hills between the two.
    sunAt.high = num('high')
    sunAt.side = num('side')
    look.power = num('power')
    look.fill = num('fill')
    look.sunColor.lerpColors(a.sun, b.sun, t)
    look.above.lerpColors(a.above, b.above, t)
    look.below.lerpColors(a.below, b.below, t)
    const h = sunAt.high * Math.PI / 180, s = sunAt.side * Math.PI / 180
    u.uSun.value.set(Math.sin(s) * Math.cos(h), Math.sin(h), -Math.cos(s) * Math.cos(h))
  }

  const look = {
    u, dress,
    stone: lambert('stone'), slate: lambert('slate'), path: lambert('path'),
    leaf: lambert('leaf', { side: DoubleSide }), water: lambert('water', { side: DoubleSide }),
    coin: lambert('coin'), charm: lambert('charm'), far: lambert('far'), plain: lambert('plain'),
    power: 1, fill: 1, sunColor: new Color(), above: new Color(), below: new Color(),
    get sun() { return u.uSun.value },
    get hour() { return at },
    time(level, now = false) {
      const next = (level - 1) % 3
      to = next < at % 3 - 0.001 ? Math.floor(at / 3) * 3 + 3 + next : Math.floor(at / 3) * 3 + next
      if (now) { at = to = next }
      mix(at)
    },
    update(dt, still) {
      if (!still) u.uTime.value += dt
      if (at < to) { at = Math.min(to, at + dt / 4.5); mix(at); if (at === to) { at %= 3; to = at } return true }
      return false
    },
    dispose() { u.uGrain.value.dispose() },
  }
  mix(0)
  return look
}
