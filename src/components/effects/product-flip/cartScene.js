// The cartridge as a small three.js product shot. Loaded on demand.
import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, InstancedMesh,
  BackSide, FrontSide, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoToneMapping, PerspectiveCamera, PlaneGeometry, PointLight,
  PMREMGenerator, Scene, Shape, ShapeGeometry, SRGBColorSpace, WebGLRenderer,
} from 'three'
import { CART, STICKER, VIEW } from './cart'
import { rollAt } from './flipEngine'
import { breathe } from '../afterPaint'
import { precompile } from '../precompile'

const BEVEL = 0.05

// Outline: broad shoulders, narrower at the plug end so it seats in the slot.
function shellShape() {
  const x = CART.w / 2 - BEVEL, y = CART.h / 2 - BEVEL, r = CART.r, n = 0.12, k = 0.3
  const s = new Shape()
  s.moveTo(-x + n, -y); s.lineTo(x - n, -y); s.lineTo(x - n, -y + k); s.lineTo(x, -y + k + 0.07)
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y)
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r)
  s.lineTo(-x, -y + k + 0.07); s.lineTo(-x + n, -y + k); s.closePath()
  return s
}
function stickerGeometry(w, h, r) {
  const s = new Shape(), x = w / 2, y = h / 2
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y)
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y)
  const g = new ShapeGeometry(s, 8), uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5)
  return g
}

// A soft-box studio, baked once: gives the plastic its moving highlights.
function studio(renderer) {
  const room = new Scene(), made = []
  const panel = (power, w, h, d, x, y, z, side = FrontSide) => {
    const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(power, power, power), side }))
    m.position.set(x, y, z); room.add(m); made.push(m)
  }
  panel(0.62, 20, 20, 20, 0, 0, 0, BackSide)
  panel(5, 8, 0.2, 5, 0, 9, 3)
  panel(7, 0.2, 9, 1.6, -9, 1, 4)
  panel(4.5, 0.2, 7, 0.8, 9, 2, 5)
  panel(1.7, 7, 3, 0.2, 0, 5, 9.5)
  const pm = new PMREMGenerator(renderer), rt = pm.fromScene(room, 0.03)
  pm.dispose(); made.forEach((m) => { m.geometry.dispose(); m.material.dispose() })
  return rt
}

export async function createCartScene(canvas, { dpr, onLost }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.toneMapping = NoToneMapping
  renderer.debug.checkShaderErrors = false // asking for the log would hold the page up
  renderer.setPixelRatio(dpr); renderer.setClearColor(0, 0)
  const lost = (e) => { e.preventDefault(); onLost?.() }
  canvas.addEventListener('webglcontextlost', lost)

  const scene = new Scene(), camera = new PerspectiveCamera()
  camera.position.set(0, VIEW.y, VIEW.d)
  await breathe()
  const env = studio(renderer); scene.environment = env.texture
  await breathe()
  const key = new DirectionalLight(0xffffff, 0.85); key.position.set(-3, 5, 7); scene.add(key)
  const lamp = new PointLight(0xffffff, 17, 0, 1.6); lamp.position.set(-1.9, 4.2, 3.4); scene.add(lamp) // falls off across the face

  const plastic = (color, roughness, metalness = 0, envMapIntensity = 0.72) => new MeshStandardMaterial({ color, roughness, metalness, envMapIntensity })
  const shell = plastic('#fff', 0.3), dark = plastic('#17171c', 0.5), gold = plastic('#d9a441', 0.3, 1, 1.2), steel = plastic('#8d8f9c', 0.35, 1, 1)
  const paper = () => plastic('#fff', 0.27, 0, 0.74)
  const front = paper(), back = paper(), spine = paper()

  const pitch = new Group(), body = new Group()
  pitch.add(body); scene.add(pitch)
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); body.add(m); return m }
  const face = CART.d / 2

  const hull = new ExtrudeGeometry(shellShape(), { depth: CART.d - BEVEL * 2, bevelEnabled: true, bevelSize: BEVEL, bevelThickness: BEVEL, bevelSegments: 5, curveSegments: 12 })
  hull.translate(0, 0, -face + BEVEL)
  add(hull, shell)
  add(stickerGeometry(STICKER.w, STICKER.h, 0.07), front, 0, STICKER.y, face + 0.004)
  const facts = add(stickerGeometry(1.62, 1.62 * (520 / 768), 0.06), back, 0, 0.1, -face - 0.004); facts.rotation.y = Math.PI
  const top = add(new PlaneGeometry(1.86, 1.86 * (84 / 768)), spine, 0, CART.h / 2 + 0.003, 0); top.rotation.x = -Math.PI / 2

  // finger ridges on both faces, screws at the back, contacts at the plug
  const place = new Matrix4()
  const many = (geo, mat, spots) => { const m = new InstancedMesh(geo, mat, spots.length); spots.forEach((p, i) => m.setMatrixAt(i, place.makeTranslation(...p))); body.add(m); return m }
  const ridges = [0, 1, 2, 3].map((i) => 0.86 + i * 0.105)
  many(new BoxGeometry(1.24, 0.05, 0.09), shell, [...ridges.map((y) => [0, y, face]), ...ridges.map((y) => [0, y, -face])])
  const screw = new CylinderGeometry(0.075, 0.075, 0.03, 20); screw.rotateX(Math.PI / 2)
  many(screw, steel, [[-0.86, 1.02, -face], [0.86, 1.02, -face], [-0.86, -0.72, -face], [0.86, -0.72, -face]])
  add(new BoxGeometry(1.74, 0.14, 0.2), dark, 0, -CART.h / 2 - 0.05, 0)
  const pins = Array.from({ length: 14 }, (_, i) => -0.78 + i * 0.12)
  many(new BoxGeometry(0.07, 0.11, 0.012), gold, [...pins.map((x) => [x, -CART.h / 2 - 0.055, 0.103]), ...pins.map((x) => [x, -CART.h / 2 - 0.055, -0.103])])

  const texture = (cv) => { const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t }
  const skins = { front, back, spine }

  return {
    // Upload ahead of time so a swap mid-spin costs nothing.
    load(cv) { const t = texture(cv); renderer.initTexture(t); return t },
    compile: () => precompile(renderer, scene, camera),
    skin(name, tex) { const m = skins[name]; if (m.map === tex) return; const first = !m.map; m.map = tex; if (first) m.needsUpdate = true },
    resize(w, h, unit, below) {
      renderer.setSize(w, h, false)
      const n = 3, f = 30, k = n / VIEW.d
      camera.near = n; camera.far = f
      camera.projectionMatrix.makePerspective((-w / 2 / unit) * k, (w / 2 / unit) * k, ((h - below) / unit - VIEW.y) * k, (-below / unit - VIEW.y) * k, n, f)
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    },
    render(s, color) {
      const roll = rollAt(s.tumble), high = Math.max(s.lift, 0)
      shell.color.set(color)
      pitch.position.set(0, CART.h / 2 - CART.seat + s.lift + roll.lift, high * 0.45 + roll.lift * 0.3)
      pitch.rotation.set(roll.angle + s.pitch + high * 0.1, 0, s.tilt * 0.055 + Math.sin(roll.angle) * 0.12)
      body.rotation.y = -(s.turn + s.hello) * Math.PI * 2 + s.yaw + 0.13 + Math.sin(roll.angle / 2) * 0.5
      renderer.render(scene, camera)
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost)
      scene.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose() })
      for (const m of [shell, dark, gold, steel, front, back, spine]) m.dispose()
      env.dispose(); renderer.dispose()
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss()
    },
  }
}
