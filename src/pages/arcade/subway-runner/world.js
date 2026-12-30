// The way through the three places. Each is built once and stands where it
// belongs on the line, so the next one is already in sight before one is there.
//
//   const world = makeWorld(stage)
//   world.build(0)          the city; build(1), build(2) when there is time
//   world.show(gone, eye, now, speed)   gone: metres run, eye: how far the camera is behind
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector3,
} from 'three'
import brush, { within } from './brush'
import drawGrain from './grain'
import { gulls, pigeons, sealife } from './life'
import paint, { clock } from './paint'
import bridge, { SEA } from './places/bridge'
import city, { LAMPS } from './places/city'
import tunnel, { deep, RINGS } from './places/tunnel'
import { LONG } from './places/parts'
import makeSky, { SKIES } from './sky'

export { LONG }
const seen = (hex) => { const c = {}; new Color(hex).getRGB(c, SRGBColorSpace); return new Vector3(c.r, c.g, c.b) }

// Light and air of each place. `from` is where the sun stands, `rim` the light that comes from ahead.
export const PLACES = [
  { draw: city, sky: SKIES.city, sun: '#a9c8ff', power: 1.5, from: [5, 12, 4], above: '#86aecd', below: '#5b5049', fill: 1.55, rim: '#ffb27a', rimPower: 1.5, bulb: '#ffb566', bulbs: 1,
    paint: { air: '#4f7689', near: 34, far: 150, sheen: '#7fb0c9', lamp: '#ff9f4a', power: 1.35, lamps: LAMPS, reach: 0.13 }, glass: 0.13 },
  { draw: bridge, sky: SKIES.bridge, sun: '#ffdfb0', power: 2.5, from: [6.6, 12, 3.2], above: '#a9d4ea', below: '#c79a72', fill: 1.5, rim: '#ffe2b0', rimPower: 1.1, bulb: '#ffcf8a', bulbs: 0,
    paint: { air: '#f9d3a8', near: 50, far: 230, sheen: '#ffe9cc', lamp: '#ffc27a', power: 0, lamps: LAMPS }, glass: 0 },
  { draw: tunnel, sky: SKIES.tunnel, sun: '#d6ecff', power: 1.5, from: [1.5, 14, 1], above: '#5ea9dc', below: '#1f3d5c', fill: 1.7, rim: '#ffb866', rimPower: 1.2, bulb: '#ffb866', bulbs: 1,
    paint: { air: '#0c4a78', near: 20, far: 92, sheen: '#6fc4e6', lamp: '#ff9c48', power: 1.6, lamps: RINGS, reach: 0.09, drops: 0.6, water: ['#1c78b4', '#6fd0f0'] }, glass: 0.1 },
]

const glowMesh = (stage, list) => {
  const n = list.length, at = new Float32Array(n * 12), corner = new Float32Array(n * 8), tint = new Float32Array(n * 12), idx = new Uint16Array(n * 6), c = new Color()
  list.forEach(([x, y, z, size, color, power], i) => {
    c.set(color)
    for (let k = 0; k < 4; k++) {
      at.set([x, y, z], (i * 4 + k) * 3)
      corner.set([(k === 1 || k === 2 ? 1 : -1) * size, (k > 1 ? 1 : -1) * size], (i * 4 + k) * 2)
      tint.set([c.r * power, c.g * power, c.b * power], (i * 4 + k) * 3)
    }
    idx.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(at, 3))
  g.setAttribute('corner', new BufferAttribute(corner, 2))
  g.setAttribute('tint', new BufferAttribute(tint, 3))
  g.setIndex(new BufferAttribute(idx, 1))
  const m = new Mesh(g, stage.bend(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `#include <common>
      attribute vec2 corner; attribute vec3 tint; varying vec2 vAt; varying vec3 vTint;
      void main() { vec3 transformed = position;
        #include <project_vertex>
        mvPosition.xy += corner; vAt = sign(corner); vTint = tint * (1.0 - smoothstep(60.0, 140.0, -mvPosition.z)); gl_Position = projectionMatrix * mvPosition; }`,
    fragmentShader: 'varying vec2 vAt; varying vec3 vTint; void main() { float d = max(0.0, 1.0 - length(vAt)); gl_FragColor = vec4(vTint * (d * d * 0.5 + pow(d, 7.0) * 0.8), 1.0); }',
  })))
  m.frustumCulled = false
  m.renderOrder = 5
  return m
}

const shadeMesh = (stage, list) => {
  const pos = [], col = [], idx = []
  list.forEach(([a, b, c, d, dark], i) => {
    for (const p of [a, b, c, d]) { pos.push(p[0], 0.012, p[1]); col.push(0.07, 0.04, 0.05, dark * 1.25) }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 4))
  g.setIndex(idx)
  const m = new Mesh(g, stage.bend(new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: 2 })))
  m.renderOrder = 1
  return m
}

const shaftMesh = (stage, list) => {
  const pos = [], at = [], idx = []
  list.forEach(([x, y, z, x1, y1, z1, w], i) => {
    pos.push(x - w * 0.6, y, z, x + w * 0.6, y, z, x1 + w, y1, z1, x1 - w, y1, z1)
    at.push(-1, 1, i, 1, 1, i, 1, 0, i, -1, 0, i)
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('at', new BufferAttribute(new Float32Array(at), 3))
  g.setIndex(idx)
  const m = new Mesh(g, stage.bend(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2, uniforms: { uTime: clock },
    vertexShader: `#include <common>
      attribute vec3 at; varying vec3 vAt; varying float vFar;
      void main() { vAt = at; vec3 transformed = position;
        #include <project_vertex>
        vFar = -mvPosition.z; }`,
    fragmentShader: `uniform float uTime; varying vec3 vAt; varying float vFar;
      void main() { float e = 1.0 - vAt.x * vAt.x; float k = e * e * vAt.y * smoothstep(1.0, 0.55, vAt.y) * 1.7 * (0.6 + 0.4 * sin(uTime * 0.7 + vAt.z * 2.1)) * (1.0 - smoothstep(45.0, 90.0, vFar)) * smoothstep(4.0, 12.0, vFar);
        gl_FragColor = vec4(vec3(0.42, 0.78, 0.95) * k * 0.55, 1.0); }`,
  })))
  m.frustumCulled = false
  m.renderOrder = 2
  return m
}

const seaMesh = (stage) => {
  const g = new PlaneGeometry(560, 300, 28, 30)
  g.rotateX(-Math.PI / 2)
  g.translate(0, SEA, -112)
  const m = new Mesh(g, stage.bend(new ShaderMaterial({
    uniforms: { uTime: clock, uDeep: { value: seen('#2b7f99') }, uSky: { value: seen('#bfe3e2') }, uAir: { value: seen('#f9d3a8') }, uSun: { value: SKIES.bridge.sun } },
    vertexShader: `#include <common>
      varying vec3 vAt; varying float vFar;
      void main() { vAt = position; vec3 transformed = position;
        #include <project_vertex>
        vFar = -mvPosition.z; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uDeep, uSky, uAir, uSun; varying vec3 vAt; varying float vFar;
      void main() {
        vec2 p = vAt.xz; float t = uTime;
        vec2 w = vec2(sin(p.x * 0.42 + p.y * 0.23 + t * 0.9) + 0.6 * sin(p.x * 1.1 - p.y * 0.7 - t * 1.4), cos(p.y * 0.5 - p.x * 0.19 + t * 0.8) + 0.6 * sin(p.y * 1.3 + p.x * 0.5 + t * 1.7));
        w += 0.5 * vec2(sin(p.x * 2.7 + p.y * 1.9 + t * 2.3), cos(p.y * 3.1 - p.x * 1.4 - t * 2.1)) * (1.0 - smoothstep(30.0, 90.0, vFar));
        float k = 0.5 + 0.5 * w.x * 0.5 + w.y * 0.14;
        vec3 c = mix(uDeep, uSky, clamp(0.16 + k * 0.42 + smoothstep(20.0, 150.0, vFar) * 0.3, 0.0, 1.0));
        float path = exp(-pow((p.x - (-p.y) * uSun.x / -uSun.z) * 0.035, 2.0));
        c += vec3(1.0, 0.82, 0.55) * smoothstep(0.62, 1.05, k) * (0.22 + path * 0.8);
        c = mix(c, vec3(1.0), smoothstep(1.02, 1.12, k) * 0.35);
        gl_FragColor = vec4(mix(c, uAir, smoothstep(50.0, 210.0, vFar)), 1.0);
      }`,
  })))
  m.frustumCulled = false
  return m
}

export default function makeWorld(stage) {
  const { scene } = stage
  const grain = drawGrain(Math.min(8, stage.renderer.capabilities.getMaxAnisotropy()))
  const sky = makeSky()
  scene.add(sky.dome)
  const { sun, sky: air } = stage.light({ reach: 8 })
  const rim = new DirectionalLight('#ffb27a', 1.5)
  rim.position.set(-2.5, 3.6, -9)
  scene.add(rim)
  scene.fog = new Fog('#4f7689', 34, 150)
  scene.background = null
  const built = []
  const tints = PLACES.map((p) => Object.fromEntries(['sun', 'above', 'below', 'rim', 'bulb'].map((k) => [k, new Color(p[k])]).concat([['air', new Color(p.paint.air)], ['airSeen', seen(p.paint.air)], ['sheen', new Color(p.paint.sheen)]])))

  const build = (i) => {
    if (built[i]) return built[i]
    const p = PLACES[i], group = new Group(), glows = [], b = brush(), panes = brush(), extra = brush(), shades = [], shafts = [], live = []
    const solid = paint(stage, grain, p.paint)
    if (i === 2) solid.defines = { ...solid.defines, CAUSTIC: '' }
    if (i === 1) p.draw(b, glows, shades); else p.draw(b, glows, panes, extra, shafts)
    const add = (geometry, material, set = {}) => { const m = Object.assign(new Mesh(geometry, material), { frustumCulled: false, matrixAutoUpdate: false }, set); group.add(m); return m }
    const street = b.geometry(true), long = [add(street, solid, { receiveShadow: true })], fine = street.fine && add(street.fine, solid)
    let outside = null
    if (extra.count) long.push(outside = add(extra.geometry(true), solid))
    if (panes.count) {
      const glass = paint(stage, grain, { ...p.paint, transparent: true, opacity: p.glass, depthWrite: false, side: 2 })
      add(panes.geometry(), glass, { renderOrder: 3 })
    }
    let veil = null
    if (i === 2) {
      const dark = brush()
      deep(dark)
      veil = add(dark.geometry(), paint(stage, grain, { ...p.paint, water: null, air: '#072a42', power: 0, transparent: true, side: 2 }), { renderOrder: 1 })
    }
    if (glows.length) group.add(glowMesh(stage, glows))
    if (shades.length) group.add(shadeMesh(stage, shades))
    if (shafts.length) group.add(shaftMesh(stage, shafts))
    if (i === 0) live.push(pigeons(stage, grain, p.paint))
    if (i === 1) { group.add(seaMesh(stage)); live.push(gulls(stage, grain, p.paint)) }
    if (i === 2) live.push(sealife(stage, grain, p.paint))
    for (const l of live) group.add(...l.parts)
    scene.add(group)
    built[i] = { group, long, fine, outside, veil, live }
    return built[i]
  }

  // Which light it is: between two places it changes over some metres.
  const LIGHT = [[122, 158], [140, 152], [150, 160]], SKY = [[122, 158], [142.5, 146], [150, 160]]
  const between = (at, when) => {
    const n = Math.floor(at / LONG), i = ((n % 3) + 3) % 3, into = at - n * LONG
    const [from, to] = when[i]
    const k = Math.max(0, Math.min(1, (into - from) / (to - from)))
    return [i, (i + 1) % 3, k * k * (3 - 2 * k)]
  }

  const now3 = { airSeen: new Vector3(), sheen: new Color() }
  return {
    grain, build, now: now3,
    /** The place at a distance: 0, 1 or 2. */
    placeAt: (at) => ((Math.floor(at / LONG) % 3) + 3) % 3,
    /** `behind`: metres of the way behind the camera that it may see when it looks back. */
    show(gone, eye, now, speed, behind = 0) {
      clock.value = (now / 1000) % 1000
      const n = Math.floor(gone / LONG), back = Math.floor((gone - eye - 2 - behind) / LONG)
      for (const p of built) if (p) p.group.visible = false
      for (let k = back; k <= n + 1; k++) {
        const i = ((k % 3) + 3) % 3, p = built[i] ?? (k === n ? build(i) : null)
        if (!p || k < 0 || k * LONG - gone > 150) continue
        p.group.visible = true
        p.group.position.z = gone - k * LONG
        // every second time round, left and right change places
        p.group.scale.x = Math.floor(k / 3) % 2 ? -1 : 1
        const here = gone - eye - k * LONG
        for (const m of p.long) within(m.geometry, here - 1 - behind, here + PLACES[i].paint.far + 6)
        if (p.fine) within(p.fine.geometry, here - 1 - behind, here + 58)
        if (p.outside) p.outside.visible = here > -17
        if (p.veil) { p.veil.material.opacity = Math.max(0, Math.min(1, (-12.5 - here) / 4)); p.veil.visible = p.veil.material.opacity > 0 }
        for (const l of p.live) l.update(now, gone - k * LONG, speed)
      }
      const [a, b, k] = between(gone, LIGHT), A = PLACES[a], B = PLACES[b], ta = tints[a], tb = tints[b]
      sun.color.lerpColors(ta.sun, tb.sun, k)
      sun.intensity = A.power + (B.power - A.power) * k
      sun.position.set(...A.from.map((v, i) => v + (B.from[i] - v) * k)).add(sun.target.position)
      air.color.lerpColors(ta.above, tb.above, k)
      air.groundColor.lerpColors(ta.below, tb.below, k)
      air.intensity = A.fill + (B.fill - A.fill) * k
      rim.color.lerpColors(ta.rim, tb.rim, k)
      rim.intensity = A.rimPower + (B.rimPower - A.rimPower) * k
      scene.fog.color.lerpColors(ta.air, tb.air, k)
      scene.fog.near = A.paint.near + (B.paint.near - A.paint.near) * k
      scene.fog.far = A.paint.far + (B.paint.far - A.paint.far) * k
      now3.airSeen.lerpVectors(ta.airSeen, tb.airSeen, k)
      now3.sheen.lerpColors(ta.sheen, tb.sheen, k)
      // the sky waits until the camera is under a roof
      const [c, d, s] = between(gone - eye, SKY)
      sky.mix(PLACES[c].sky, PLACES[d].sky, s)
    },
    dispose() { grain.dispose() },
  }
}
