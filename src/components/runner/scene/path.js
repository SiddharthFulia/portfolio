// The path of light: panels of dark glass in three lanes that rise out of the
// water before the runner. They shine under the feet and in the lane the runner
// is asked into, and carry signs where to jump, to slide or to go round.
//
//   const path = makePath(stage, air)
//   path.show(way, rise)                 metres run, and how far ahead the panels rise
//   path.up(at, lane)                    0 below the water … 1 in its place: for what stands on them
//   path.step(x, power, z)               a foot comes down: a ring of light runs out from it
//   path.lead(x, strength)               the light that wanders with the hand or the wish
//   path.sign(kind, x, z, size, color)   'low' 'high' 'left' 'right' 'both'; path.clear() before
import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshLambertMaterial, PlaneGeometry, Vector3, Vector4 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { LANE } from '../rules'

export const LONG = 2.5, WIDE = 1.8, DEEP = 2.3
const ROWS = 48, BACK = 3, STEPS = 6, SIGNS = 30
const HASH = 'float odd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }'


export default function makePath(stage, air) {
  const g = new RoundedBoxGeometry(WIDE, 0.2, DEEP, 1, 0.05).translate(0, -0.1, 0)
  const cells = new Float32Array(ROWS * 3 * 2)
  for (let i = 0; i < ROWS * 3; i++) cells.set([(i % 3) - 1, Math.floor(i / 3)], i * 2)
  g.setAttribute('cell', new InstancedBufferAttribute(cells, 2))
  const u = {
    uRow: { value: 0 }, uInto: { value: 0 }, uRise: { value: 46 }, uPanel: { value: air.now.panel },
    uSteps: { value: Array.from({ length: STEPS }, () => new Vector4(0, 0, 9, 0)) },
    uLead: { value: new Vector3(0, 0, 0) }, // x, strength, how bright the panel under the runner is
  }
  const material = stage.bend(new MeshLambertMaterial({ color: '#ffffff' }))
  const bent = material.onBeforeCompile
  material.onBeforeCompile = (shader) => {
    bent(shader)
    Object.assign(shader.uniforms, air.u, u)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 cell; uniform float uRow, uInto, uRise; varying vec3 vCell; varying vec2 vOn, vFloor; varying float vTop, vNew; ${HASH}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float row = uRow + cell.y, z0 = uInto - (cell.y - ${BACK.toFixed(1)}) * ${LONG.toFixed(1)}, chance = odd(vec2(mod(row, 997.0), cell.x));
        float k = clamp((uRise + chance * 9.0 + z0) / 11.0, 0.0, 1.0), rest = 1.0 - k;
        float up = 1.0 - rest * rest * rest + 0.16 * sin(k * 3.1416) * rest;
        vOn = position.xz; vTop = normal.y; vNew = sin(k * 3.1416) * step(0.001, k);
        vCell = vec3(cell.x, row, chance);
        transformed += vec3(cell.x * ${LANE.toFixed(1)}, (up - 1.0) * 1.7 - 0.02 * chance, z0);
        vFloor = transformed.xz;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        ${air.SKY}
        varying vec3 vCell; varying vec2 vOn, vFloor; varying float vTop, vNew;
        uniform vec3 uEdgeA, uEdgeB, uPanel, uLead; uniform vec4 uSteps[${STEPS}];
        vec3 raw(vec3 c) { return pow(c, vec3(2.2)); }`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = uPanel * (0.86 + 0.28 * vCell.z);')
      .replace('#include <emissivemap_fragment>', `
        vec2 q = abs(vOn) - vec2(${(WIDE / 2 - 0.16).toFixed(3)}, ${(DEEP / 2 - 0.16).toFixed(3)});
        float edge = 0.16 - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0); // from the rim inwards, metres
        float far = -vFloor.y, soft = 0.006 + 0.0011 * max(0.0, far);
        vec3 tint = raw(mix(uEdgeA, uEdgeB, 0.5 + 0.5 * sin(vCell.y * 0.21 + vCell.x * 0.7)));
        float line = smoothstep(0.036 + soft, 0.036 - soft, abs(edge - 0.075)), halo = exp(-max(0.0, edge) * 7.0);
        // in the lane the runner is led into, brighter towards the runner
        float lane = smoothstep(1.15, 0.55, abs(vFloor.x - uLead.x)) * uLead.y * smoothstep(34.0, -1.0, far) * smoothstep(-5.0, -1.0, far);
        vec2 to = vFloor - vec2(uLead.z, 0.0); float feet = exp(-dot(to, to) * 0.8);
        float rings = 0.0;
        for (int i = 0; i < ${STEPS}; i++) { vec4 s = uSteps[i]; float d = length(vFloor - s.xy), w = s.z * 5.5; rings += smoothstep(0.34, 0.0, abs(d - w)) * smoothstep(0.02, 0.12, s.z) * exp(-s.z * 5.0) * s.w; }
        float top = smoothstep(0.6, 0.9, vTop);
        vec3 light = tint * (line * (0.85 + 1.5 * lane + vNew * 1.6 + feet) + halo * (0.10 + 0.30 * lane + 0.5 * vNew)) * top;
        light += tint * (lane * 0.13 + feet * 0.24 + rings * 0.55) * top;
        light += tint * (1.0 - top) * 0.30;
        totalEmissiveRadiance += light;`)
      .replace('#include <envmap_fragment>', `{ vec3 see = -normalize(vViewPosition); float graze = 1.0 - saturate(dot(normal, -see));
          vec3 bump = normalize(normal + (viewMatrix * vec4(0.03 * (vCell.z - 0.5), 0.0, 0.05 * (fract(vCell.z * 7.0) - 0.5), 0.0)).xyz);
          vec3 back = reflect(see, bump) * mat3(viewMatrix); back.y = max(back.y, 0.01);
          outgoingLight += raw(sky(normalize(back))) * top * (0.05 + 0.62 * graze * graze * graze); }`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb = hazy(gl_FragColor.rgb, -vViewPosition, 0.6);')
  }
  material.customProgramCacheKey = () => 'panel'
  const mesh = new InstancedMesh(g, material, ROWS * 3)
  const m = new Matrix4()
  for (let i = 0; i < ROWS * 3; i++) mesh.setMatrixAt(i, m)
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  stage.scene.add(mesh)

  // ── the signs ──
  const plate = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const what = new InstancedBufferAttribute(new Float32Array(SIGNS * 4), 4).setUsage(DynamicDrawUsage), where = new InstancedBufferAttribute(new Float32Array(SIGNS * 4), 4).setUsage(DynamicDrawUsage)
  plate.setAttribute('what', what)
  plate.setAttribute('where', where)
  const signs = new InstancedMesh(plate, air.shader({
    light: true,
    head: 'attribute vec4 what, where; varying vec4 vWhat; varying float vTall;',
    vertex: 'vWhat = what; vTall = where.w / 1.5; transformed = vec3(where.x + position.x * 1.5, 0.018, where.y + position.z * where.w);',
    // a pointed line that repeats: forwards for a jump, towards the runner for a slide, sideways for a wall
    paint: `vec2 p = (vAt - 0.5) * vec2(1.5, 1.5 * vTall); float kind = vWhat.w, k = 0.0;
      float beat = uTime * 1.6;
      if (kind > 1.5) { float dir = kind > 2.5 ? 1.0 : -1.0; p = vec2(p.y, p.x * dir); if (kind > 3.5) p.y = abs(vAt.x - 0.5) * 1.5; }
      else if (kind > 0.5) p.y = -p.y;
      float w = kind > 1.5 ? 0.62 : 0.46, along = p.y - abs(p.x) * -0.62;
      float row = along / 0.42 - beat, band = abs(fract(row) - 0.5);
      k = smoothstep(0.30, 0.22, band) * smoothstep(w, w - 0.05, abs(p.x));
      vec2 e = abs(vAt - 0.5) * 2.0; k *= smoothstep(1.0, 0.72, e.y) * smoothstep(1.0, 0.82, e.x);
      float haze = 1.0 - smoothstep(uNear, uFar, length(vView));
      c = vec4(vWhat.rgb * (k * 0.95 + 0.10 * (1.0 - e.y) * (1.0 - e.x)) * haze, 1.0);`,
  }), SIGNS)
  for (let i = 0; i < SIGNS; i++) signs.setMatrixAt(i, m)
  signs.frustumCulled = false
  signs.renderOrder = 2
  stage.scene.add(signs)
  const NAMES = { low: 0, high: 1, left: 2, right: 3, both: 4 }

  let gone = 0, next = 0
  return {
    mesh,
    show(way, rise) {
      const moved = way - gone
      gone = way
      const row = Math.floor(way / LONG)
      u.uRow.value = row % 9970
      u.uInto.value = way - row * LONG
      u.uRise.value = rise
      for (const s of u.uSteps.value) s.y += moved
    },
    up(z) { const k = Math.min(1, Math.max(0, (u.uRise.value + 4 + z) / 11)), rest = 1 - k; return 1 - rest * rest * rest },
    age(dt) { for (const s of u.uSteps.value) s.z += dt },
    step(x, power = 1, z = 0) { u.uSteps.value[next].set(x, z, 0, power); next = (next + 1) % STEPS },
    lead(x, strength, feet) { u.uLead.value.set(x, strength, feet) },
    clear() { signs.count = 0 },
    sign(kind, x, z, long, color, strength) {
      const i = signs.count
      if (i >= SIGNS) return
      signs.count += 1
      what.setXYZW(i, color.r * strength, color.g * strength, color.b * strength, NAMES[kind])
      where.setXYZW(i, x, z, 0, long)
      what.needsUpdate = where.needsUpdate = true
    },
  }
}

