// A hat or a bag alone, for the small tiles of the wardrobe.
import { Box3, BufferAttribute, BufferGeometry, DirectionalLight, HemisphereLight, Mesh, PerspectiveCamera, Scene, Vector3 } from 'three'
import { rgb } from '../../arcade/runner/build'
import makeLook from '../../arcade/runner/look'
import { piece } from './outfit'

export default function makeThing(kind, id, color, day) {
  const scene = new Scene(), camera = new PerspectiveCamera(18, 1, 0.1, 20), skin = makeLook(), mid = new Vector3(), size = new Vector3()
  const sun = new DirectionalLight('#ffe6c2', 2.6), rim = new DirectionalLight('#ff8ab4', 1.6)
  sun.position.set(-1.6, 2.6, 2.6)
  rim.position.set(2.4, 1.6, -2.4)
  scene.add(new HemisphereLight(day ? '#ffffff' : '#dbe0ff', '#7a5550', day ? 2.1 : 1.7), sun, rim)
  let geometry = null
  const ready = piece({ who: 'ines', kind, id, fit: { ring: 0.18, tall: 0.2 } }).then((p) => {
    geometry = new BufferGeometry()
    const tint = rgb(color), c = p.color.slice()
    // White is what takes the colour of the shoes.
    for (let i = 0; i < c.length; i += 3) if (Math.abs(c[i] - c[i + 2]) < 1e-3 && Math.abs(c[i] - (c[i + 1] + (1 - c[i + 1]) * 0.06)) < 1e-3) for (let k = 0; k < 3; k++) c[i + k] *= tint[k]
    for (const [name, n] of [['position', 3], ['normal', 3], ['surf', 3], ['rest', 4]]) geometry.setAttribute(name, new BufferAttribute(p[name], n))
    geometry.setAttribute('color', new BufferAttribute(c, 3))
    geometry.setIndex(new BufferAttribute(p.index, 1))
    const thing = new Mesh(geometry, skin.material), box = new Box3().setFromBufferAttribute(geometry.attributes.position)
    box.getCenter(mid)
    box.getSize(size)
    thing.position.copy(mid).negate()
    scene.add(thing)
  })
  return {
    scene, camera, ready,
    fit() {
      const d = (Math.max(size.x, size.y, size.z) * 0.6) / Math.tan((camera.fov * Math.PI) / 360), front = kind === 'hat' ? -1 : 1
      camera.position.set(front * d * -0.32, d * 0.26, front * d * 0.92)
      camera.lookAt(0, 0, 0)
      camera.updateProjectionMatrix()
    },
    dispose() { geometry?.dispose(); skin.material.dispose() },
  }
}
