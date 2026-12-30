// What drifts in the air of a place: sparks over the sea, petals, snow. One mesh;
// the shader keeps every piece in a box around the runner.
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector4 } from 'three'
import { dice } from './kit'

const N = 170
const KINDS = [ // size, fall, sway, how much it is a petal
  [0.035, -0.10, 0.5, 0], [0.085, 0.55, 0.9, 1], [0.045, 0.85, 0.35, 0],
]

export default function makeMotes(stage, air) {
  const g = new InstancedBufferGeometry(), r = dice(77), seed = new Float32Array(N * 4).map(() => r())
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('seed', new InstancedBufferAttribute(seed, 4))
  const u = { uWay: { value: 0 }, uHow: { value: new Vector4() }, uDust: { value: air.now.dust } }
  const mesh = new Mesh(g, air.shader({
    transparent: true, depthWrite: false, uniforms: u,
    head: 'attribute vec4 seed; uniform float uWay; uniform vec4 uHow; uniform vec3 uDust; varying vec4 vSeed;',
    vertex: '',
    paint: `vec2 q = vAt * 2.0 - 1.0; float petal = uHow.w;
      float round_ = pow(max(0.0, 1.0 - length(q)), 1.4), leaf = 1.0 - smoothstep(0.75, 0.95, length(q * vec2(1.0, 1.0 + 0.5 * q.x)));
      vec3 tone = mix(pow(uDust, vec3(0.4545)), mix(vec3(1.0, 0.62, 0.74), vec3(1.0, 0.86, 0.90), vSeed.z), petal);
      float near = smoothstep(0.8, 3.0, length(vView)), beat = mix(0.55 + 0.45 * sin(uTime * 2.0 + vSeed.w * 40.0), 1.0, petal);
      c = vec4(tone, mix(round_ * 1.6, leaf * 0.95, petal) * near * beat * smoothstep(44.0, 26.0, length(vView)));`,
  }))
  const bent = mesh.material.onBeforeCompile
  mesh.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vSeed = seed; float t = uTime * (0.7 + 0.6 * seed.w);
      vec3 p = vec3((seed.x - 0.5) * 26.0 + uHow.z * sin(t * 0.9 + seed.y * 30.0), mod(seed.y * 9.0 - uTime * uHow.y * (0.6 + 0.8 * seed.z), 9.0) - 0.4, mod(seed.z * 46.0 + uWay, 46.0) - 42.0);
      float turn = t * 2.2 * uHow.w + seed.x * 6.0, cs = cos(turn), sn = sin(turn);
      vec2 k = position.xy * uHow.x * (0.6 + 0.8 * seed.w); k.y *= mix(1.0, 0.35 + 0.5 * abs(sin(t * 1.7 + seed.z * 9.0)), uHow.w);
      vec4 mvPosition = viewMatrix * vec4(p, 1.0); mvPosition.xy += vec2(k.x * cs - k.y * sn, k.x * sn + k.y * cs);
      gl_Position = projectionMatrix * mvPosition;`)
    bent(shader)
  }
  mesh.material.customProgramCacheKey = () => 'motes'
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  stage.scene.add(mesh)
  return {
    mesh,
    show(way, place) {
      u.uWay.value = way % 4600
      u.uHow.value.set(...KINDS[place])
      g.instanceCount = stage.quality > 2 ? N : N / 2
    },
  }
}
