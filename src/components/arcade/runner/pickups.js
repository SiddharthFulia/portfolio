// The things on the track that help: each with a shape of its own, one draw
// call each.
//   const it = makePickup('magnet' | 'shield' | 'boost' | 'multiplier' | 'sprint')
//   scene.add(it.root); it.update(dt, now) every frame; it.dispose()
import { BufferAttribute, Color, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, TorusGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const { sin, PI } = Math

const paint = (geometry, color) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, c = new Color(color), list = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < list.length; i += 3) c.toArray(list, i)
  g.setAttribute('color', new BufferAttribute(list, 3))
  g.deleteAttribute('uv')
  return g
}
const cut = (draw, depth, round = 0.03) => {
  const s = new Shape()
  draw(s)
  return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: round, bevelThickness: round, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -depth / 2)
}
const line = (...points) => (s) => points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
const crest = (k) => (s) => {
  s.moveTo(0, 0.36 * k)
  s.bezierCurveTo(0.1 * k, 0.29 * k, 0.2 * k, 0.26 * k, 0.29 * k, 0.26 * k)
  s.bezierCurveTo(0.32 * k, 0.0, 0.24 * k, -0.22 * k, 0, -0.38 * k)
  s.bezierCurveTo(-0.24 * k, -0.22 * k, -0.32 * k, 0.0, -0.29 * k, 0.26 * k)
  s.bezierCurveTo(-0.2 * k, 0.26 * k, -0.1 * k, 0.29 * k, 0, 0.36 * k)
}
const chevron = (y) => line([-0.27, y - 0.12], [0, y + 0.13], [0.27, y - 0.12], [0.27, y - 0.01], [0, y + 0.24], [-0.27, y - 0.01])

const KINDS = {
  magnet: () => [
    paint(new TorusGeometry(0.23, 0.092, 14, 26, PI), '#ff4a2e'),
    ...[-0.23, 0.23].flatMap((x) => [
      paint(new CylinderGeometry(0.092, 0.092, 0.17, 18).translate(x, -0.085, 0), '#ff4a2e'),
      paint(new CylinderGeometry(0.094, 0.094, 0.12, 18).translate(x, -0.225, 0), '#fff6e6'),
    ]),
  ],
  shield: () => [paint(cut(crest(1.05), 0.07, 0.035), '#e9fbff'), paint(cut(crest(0.8), 0.15, 0.03), '#21b4dc')],
  boost: () => [paint(cut(line([0.08, 0.42], [-0.24, -0.05], [-0.04, -0.05], [-0.1, -0.42], [0.25, 0.1], [0.05, 0.1]), 0.1, 0.035), '#ffbe1e')],
  sprint: () => [paint(cut(chevron(-0.24), 0.08), '#2fae5a'), paint(cut(chevron(0), 0.08), '#63d873'), paint(cut(chevron(0.24), 0.08), '#c8ffb8')],
}
KINDS.multiplier = KINDS.boost

export default function makePickup(kind) {
  const root = new Group()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.28, emissive: '#ffffff', emissiveIntensity: 0.34 })
  // the glow has the colour of the thing itself
  material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;') }
  material.customProgramCacheKey = () => 'pickup'
  const thing = new Mesh(mergeGeometries(KINDS[kind]()), material)
  thing.position.y = 0.95
  thing.castShadow = true
  root.add(thing)
  return {
    root,
    update(dt, now) {
      if (calm.matches) { thing.rotation.y = 0.35; return }
      // swings from side to side, so that its shape is always seen from the front
      thing.rotation.y = 0.75 * sin(now / 520)
      thing.position.y = 0.95 + sin(now / 420) * 0.07
    },
    dispose() { thing.geometry.dispose(); material.dispose() },
  }
}
