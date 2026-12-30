// The sky over a place, and the change from one sky into the next.
import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3 } from 'three'
import { clock } from './paint'

const seen = (hex) => { const c = {}; new Color(hex).getRGB(c, SRGBColorSpace); return new Vector3(c.r, c.g, c.b) }

// top, middle and horizon; the light behind the horizon; clouds and stars
export const SKIES = {
  city: { top: '#0d2742', mid: '#2c5f7d', low: '#5b8496', glow: '#ffb27a', shine: 0.75, sun: [0.12, 0.02, -1], disc: 0, cloud: '#c98a78', clouds: 0.5, stars: 0.9 },
  bridge: { top: '#2f83b4', mid: '#8cc6d3', low: '#fbcf9f', glow: '#ffdc94', shine: 0.42, sun: [0.42, 0.2, -1], disc: 1, cloud: '#fff6e8', clouds: 0.85, stars: 0 },
  tunnel: { top: '#6fd0f0', mid: '#1c78b4', low: '#0c4a78', glow: '#a8e6ff', shine: 0.35, sun: [0.1, 1, -0.5], disc: 0, cloud: '#0a4658', clouds: 0, stars: 0 },
}
const KEYS = ['top', 'mid', 'low', 'glow', 'cloud']
for (const s of Object.values(SKIES)) { for (const k of KEYS) s[k] = seen(s[k]); s.sun = new Vector3(...s.sun).normalize() }

export default function makeSky() {
  const u = { uTime: clock, uTop: {}, uMid: {}, uLow: {}, uGlow: {}, uCloud: {}, uSun: { value: new Vector3() }, uSet: { value: new Vector3() }, uClouds: { value: 0 } }
  for (const k of KEYS) u[`u${k[0].toUpperCase()}${k.slice(1)}`].value = new Vector3()
  const material = new ShaderMaterial({
    side: BackSide, depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
    fragmentShader: `
      uniform vec3 uTop, uMid, uLow, uGlow, uCloud, uSun, uSet; uniform float uClouds, uTime; varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec3 d = normalize(vDir); float h = d.y;
        vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.3, h)); c = mix(c, uTop, smoothstep(0.22, 0.85, h));
        float s = max(0.0, dot(d, uSun));
        float veil = 0.0;
        if (uClouds > 0.01 && h > 0.01) {
          vec2 p = vec2(d.x * 3.2, h * 11.0) / (0.5 + h) + uTime * 0.004;
          float n = noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.28 + noise(p * 4.3 + 3.0) * 0.17;
          veil = smoothstep(0.52, 0.78, n) * uClouds * smoothstep(0.01, 0.12, h) * (1.0 - smoothstep(0.45, 0.9, h));
        }
        c += uGlow * (pow(s, 6.0) * 0.34 + pow(s, 40.0) * 0.5) * uSet.x * (1.0 - veil * 0.4);
        c = mix(c, uCloud + uGlow * pow(s, 8.0) * 0.4 * uSet.x, veil * 0.8);
        c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.99885, 0.9992, s) * uSet.y);
        if (uSet.z > 0.01 && h > 0.05) { vec2 g = vec2(atan(d.x, -d.z) * 34.0, h * 44.0), i = floor(g); float k = hash(i); c += step(0.965, k) * smoothstep(0.16, 0.0, length(fract(g) - 0.5)) * uSet.z * smoothstep(0.12, 0.5, h) * (0.6 + 0.4 * sin(uTime * 2.0 + k * 90.0)); }
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
  const dome = new Mesh(new SphereGeometry(10, 32, 20), material)
  dome.frustumCulled = false
  dome.renderOrder = -10
  return {
    dome,
    /** Between two places: 0 is all of the first, 1 all of the second. */
    mix(a, b, k) {
      for (const n of KEYS) u[`u${n[0].toUpperCase()}${n.slice(1)}`].value.lerpVectors(a[n], b[n], k)
      u.uSun.value.lerpVectors(a.sun, b.sun, k).normalize()
      u.uSet.value.set(a.shine + (b.shine - a.shine) * k, a.disc + (b.disc - a.disc) * k, a.stars + (b.stars - a.stars) * k)
      u.uClouds.value = a.clouds + (b.clouds - a.clouds) * k
    },
  }
}
