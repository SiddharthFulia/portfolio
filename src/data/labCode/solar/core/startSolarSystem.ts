// The solar system without a framework: it fills the element until stop() is called.
import * as THREE from 'three'

// pace is the real speed on the orbit in 10 km/s. Sizes and distances are made up: true to
// scale, the planets would be too small to see.
const PLANETS = [
  { radius: 0.3, distance: 3, pace: 4.7, color: '#b5b5b5' },    // Mercury
  { radius: 0.5, distance: 4.5, pace: 3.5, color: '#e8cda0' },  // Venus
  { radius: 0.55, distance: 6, pace: 2.9, color: '#4fa3e0' },   // Earth
  { radius: 0.4, distance: 7.8, pace: 2.4, color: '#c1440e' },  // Mars
  { radius: 1.2, distance: 11, pace: 1.3, color: '#c88b3a' },   // Jupiter
  { radius: 1, distance: 14, pace: 0.97, color: '#e4d191', ring: '#c8b060' }, // Saturn
  { radius: 0.7, distance: 17, pace: 0.68, color: '#7de8e8' },  // Uranus
  { radius: 0.65, distance: 20, pace: 0.54, color: '#3f54ba' }, // Neptune
]

export function startSolarSystem(box: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ended = new AbortController()
  let turn = 0   // where the camera stands around the sun
  let tilt = 0.3 // and how high above it
  let near = 1   // zoom now
  let goal = 1   // and where it is heading
  let hand: PointerEvent | null = null // the last place of the pointer while it drags

  // The renderer brings a canvas of its own. One that has given its graphics memory back
  // can't be used a second time, for example when React starts an effect twice.
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  box.append(renderer.domElement)
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1000)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#000010')

  function add(shape: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = scene) {
    const mesh = new THREE.Mesh(shape, material)
    parent.add(mesh)
    return mesh
  }
  const ring = (from: number, to: number, color: string, opacity: number): [THREE.BufferGeometry, THREE.Material] => [
    new THREE.RingGeometry(from, to, 128),
    new THREE.MeshBasicMaterial({ color, opacity, transparent: true, side: THREE.DoubleSide }),
  ]

  const places = Float32Array.from({ length: 4000 * 3 }, () => (Math.random() - 0.5) * 600)
  const stars = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(places, 3))
  scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ size: 0.3 })))

  add(new THREE.SphereGeometry(1.6, 32, 32), new THREE.MeshBasicMaterial({ color: '#ff6a00' }))
  // Seen from inside only, a bigger ball is a glow around the sun.
  add(new THREE.SphereGeometry(2, 32, 32), new THREE.MeshBasicMaterial({ color: '#ff8800', opacity: 0.12, transparent: true, side: THREE.BackSide }))
  // The last 0: real light would be gone before it reaches the first planet.
  scene.add(new THREE.PointLight('#fff0dd', 3, 0, 0))

  const planets = PLANETS.map(({ radius, distance, pace, color, ring: ringColor }) => {
    add(...ring(distance - 0.02, distance + 0.02, '#7788aa', 0.45)).rotation.x = Math.PI / 2
    // A little light of its own, so that the night side isn't black.
    const emissive = new THREE.Color(color).multiplyScalar(0.05)
    const ball = add(new THREE.SphereGeometry(radius, 32, 32), new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.8 }))
    if (ringColor) add(...ring(radius * 1.4, radius * 2.2, ringColor, 0.6), ball).rotation.x = Math.PI / 3
    return { ball, distance, pace, start: Math.random() * 2 * Math.PI }
  })

  function draw(now: number) {
    for (const { ball, distance, pace, start } of planets) {
      const angle = start + (calm ? 0 : now / 1000) * 0.24 * pace
      ball.position.set(Math.cos(angle) * distance, 0, Math.sin(angle) * distance)
    }
    near += (goal - near) * 0.12
    camera.position.set(Math.sin(turn) * Math.cos(tilt) * 30, Math.sin(tilt) * 30 + 10, Math.cos(turn) * Math.cos(tilt) * 30)
    camera.position.divideScalar(near)
    camera.lookAt(0, 0, 0)
    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(draw)

  function press(event: PointerEvent) {
    hand = event
    box.setPointerCapture(event.pointerId) // so a drag goes on outside of the box
  }
  function drag(event: PointerEvent) {
    if (!hand) return
    turn += (event.clientX - hand.clientX) * 0.005
    tilt = Math.min(Math.max(tilt + (event.clientY - hand.clientY) * 0.005, -0.8), 0.8)
    hand = event
  }
  const release = () => { hand = null }

  const { signal } = ended // one signal takes all listeners away again
  box.addEventListener('pointerdown', press, { signal })
  box.addEventListener('pointermove', drag, { signal })
  box.addEventListener('pointerup', release, { signal })
  box.addEventListener('pointercancel', release, { signal })

  // Runs once at the start as well, so the first picture has the right size.
  const watcher = new ResizeObserver(() => {
    renderer.setSize(box.clientWidth, box.clientHeight)
    camera.aspect = box.clientWidth / box.clientHeight
    camera.updateProjectionMatrix()
  })
  watcher.observe(box)

  return {
    zoom(times: number) { goal = Math.min(Math.max(goal * times, 0.4), 3) },
    stop() {
      watcher.disconnect()
      ended.abort()
      renderer.setAnimationLoop(null)
      // Nobody tidies up on the graphics card: shapes and materials have to be given back by hand.
      scene.traverse((thing) => {
        const { geometry, material } = thing as THREE.Mesh<THREE.BufferGeometry, THREE.Material>
        geometry?.dispose()
        material?.dispose()
      })
      renderer.dispose()
      renderer.forceContextLoss() // a page may have about 16 of them
      renderer.domElement.remove()
    },
  }
}
