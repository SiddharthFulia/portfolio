// The sky over the city and what stands at its edge. Both go with the runner,
// but keep their directions: every corner shows another side of the land.
import { BackSide, Group, Mesh, ShaderMaterial, SphereGeometry } from 'three'
import { horizon } from './city.js'
import { AIR } from './look.js'

export default function makeSky(look) {
  const group = new Group()
  const dome = new Mesh(new SphereGeometry(240, 32, 20), new ShaderMaterial({
    uniforms: look.u, side: BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      varying vec3 vDir; uniform sampler2D uGrain; uniform vec3 uDisc; uniform float uStars;
      ${AIR}
      void main() {
        vec3 dir = normalize(vDir), c = air(dir);
        float up = max(dir.y, 0.0), s = dot(dir, uSun);
        // stars: one in some of the cells of a net over the sky
        vec2 net = vec2(atan(dir.x, dir.z) * 26.0, dir.y * 42.0), cell = floor(net), in1 = fract(net) - 0.5;
        float pick = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5);
        c += vec3(0.8, 0.9, 1.0) * uStars * step(0.8, pick) * smoothstep(0.13 * pick, 0.0, length(in1 - (vec2(fract(pick * 71.0), fract(pick * 133.0)) - 0.5) * 0.6)) * smoothstep(0.05, 0.3, up);
        // two sheets of thin cloud, lit from the side of the sun
        vec2 flatly = dir.xz / (up + 0.16);
        float cloud = texture2D(uGrain, flatly * 0.045 + uTime * 0.0009).b * 0.62 + texture2D(uGrain, flatly * 0.16 - uTime * 0.0013).g * 0.38;
        cloud = smoothstep(0.6, 0.9, cloud) * smoothstep(0.02, 0.22, up) * 0.8;
        c = mix(c, uHaze * 0.9 + uGlow * (0.55 + 0.9 * pow(max(s, 0.0), 4.0)) + 0.3 * (1.0 - uStars) * smoothstep(0.0, 0.4, uSun.y), cloud);
        float disc = smoothstep(0.9982, 0.9988, s);
        c = mix(c, uDisc * (1.9 - 0.5 * uStars * texture2D(uGrain, dir.xy * 3.0).b), disc * (1.0 - cloud * 0.7));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  dome.frustumCulled = false
  dome.renderOrder = -10
  const edge = new Mesh(horizon(), look.far)
  edge.frustumCulled = false
  edge.renderOrder = -9
  group.add(dome, edge)
  return group
}
