// The pictures on the wall of the library. For most models they come with the
// site (scripts/model-stills.mjs), so nobody reads megabytes to see a wall. Of
// the others one renderer, never on the page itself, takes a still when the tile
// comes near the screen; it is kept in memory and in the browser's cache, so a
// model's file is read once. The same renderer turns the one that is pointed at.
//
//   const studio = openStudio()
//   const drop = studio.want(row, (still) => …)   { url, hue }, or null when there can be none
//   const stop = studio.turn(row, canvas, { once, onStart, onEnd })
//   studio.close()                                gives the graphics card everything back
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { HorizontalBlurShader } from 'three/examples/jsm/shaders/HorizontalBlurShader.js'
import { VerticalBlurShader } from 'three/examples/jsm/shaders/VerticalBlurShader.js'
import { LAMPS, LENS, fit, giveSurface, softBox, stand, standUp } from './meshFrame'
import { resolveGlbUrl } from './meshUrl'
import HUES from '../../data/modelStills.json'

const SIDE = 720          // pixels of a still
const HEAVY = 4e6         // a larger file is not loaded for a still
const LIGHT = 8e5         // a larger one does not turn by itself on a phone
const READY = 6           // models kept ready to be turned
const KEEP = 300          // stills in the browser's cache
const SHELF = 'model-stills'
const LOOK = 1            // raise it when stills are to look different: the old ones are left behind
const QUIET = '#8d84b4'   // the wall behind a model without a colour of its own

// jobId -> { url, hue }: what comes with the site, then what this visit took.
const seen = new Map(Object.entries(HUES).map(([id, hue]) => [id, { url: `/samples/3d/library/${id}.webp`, hue }]))

const saving = () => {
  const line = navigator.connection
  return !!line && (line.saveData || /2g/.test(line.effectiveType || ''))
}
export const canDraw = (row) => seen.has(row.jobId) || (!!row.glbUrl && row.bytes > 0 && row.bytes <= HEAVY && !saving())
// Stands in for a model that is not there: a block nobody has cut yet, one that
// is being worked on, or one that broke. Asked for like a model.
const BLOCKS = { processing: 'working', failed: 'broken' }
export const blockFor = (row) => ({ jobId: `block-${BLOCKS[row.status] || 'raw'}`, block: BLOCKS[row.status] || 'raw' })
export const stillOf = (row) => seen.get(row.jobId) || null

/* ── The cache ── */
const nameOf = (id) => new URL(`/${SHELF}/${LOOK}/${encodeURIComponent(id)}`, window.location.origin).href
const shelf = () => (window.caches ? window.caches.open(SHELF).catch(() => null) : Promise.resolve(null))

async function fromShelf(id) {
  const box = await shelf()
  const had = await box?.match(nameOf(id)).catch(() => null)
  if (!had) return null
  const still = { url: URL.createObjectURL(await had.blob()), hue: had.headers.get('x-hue') || QUIET }
  seen.set(id, still)
  return still
}

async function toShelf(id, blob, hue) {
  try {
    const box = await shelf()
    if (!box) return
    await box.put(nameOf(id), new Response(blob, { headers: { 'content-type': blob.type, 'x-hue': hue } }))
    const all = await box.keys()
    await Promise.all(all.slice(0, Math.max(0, all.length - KEEP)).map((k) => box.delete(k)))
  } catch { /* no room, or a private window: it is taken again next time */ }
}

export function forgetStill(id) {
  const had = seen.get(id)
  if (had) URL.revokeObjectURL(had.url)
  seen.delete(id)
  shelf().then((box) => box?.delete(nameOf(id))).catch(() => {})
}

/* ── The colour of a model, for the wall behind it ── */
function hueOf(canvas) {
  const small = document.createElement('canvas')
  small.width = small.height = 24
  const g = small.getContext('2d', { willReadFrequently: true })
  g.drawImage(canvas, 0, 0, 24, 24)
  const { data } = g.getImageData(0, 0, 24, 24)
  let r = 0, gr = 0, b = 0, sum = 0
  for (let i = 0; i < data.length; i += 4) {
    const top = Math.max(data[i], data[i + 1], data[i + 2]), low = Math.min(data[i], data[i + 1], data[i + 2])
    const w = (data[i + 3] / 255) * ((top - low) / 255) // colourful parts count, greys and the shadow hardly
    r += data[i] * w; gr += data[i + 1] * w; b += data[i + 2] * w; sum += w
  }
  if (sum < 6) return QUIET
  const c = new THREE.Color().setRGB(r / sum / 255, gr / sum / 255, b / sum / 255, THREE.SRGBColorSpace)
  const hsl = c.getHSL({}, THREE.SRGBColorSpace)
  return `hsl(${Math.round(hsl.h * 360)} ${Math.round(Math.min(0.7, hsl.s) * 100)}% 56%)`
}

const idle = () => new Promise((done) => {
  if (window.requestIdleCallback) window.requestIdleCallback(done, { timeout: 300 })
  else setTimeout(done, 30)
})

/* ── The blocks ── */
function cutBlock(kind) {
  const all = new THREE.Group()
  const clay = new THREE.MeshStandardMaterial({ roughness: 0.75, flatShading: true, color: { raw: '#8f87ad', working: '#f0a53a', broken: '#d8486a' }[kind] })
  const piece = (size, at, turn, detail = 0) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, detail), clay)
    m.position.set(...at)
    m.rotation.set(...turn)
    all.add(m)
    return m
  }
  if (kind === 'broken') {
    piece(0.62, [-0.3, 0, 0], [0.3, 0.2, 0.1])
    piece(0.36, [0.62, -0.3, 0.25], [0.8, 0.4, 0.2])
    piece(0.2, [0.24, -0.46, 0.68], [0.1, 0.9, 0.4])
    piece(0.13, [0.95, -0.5, -0.3], [0.5, 0.1, 0.7])
  } else {
    const m = piece(0.8, [0, 0, 0], [0.36, 0.3, 0.1])
    if (kind === 'working') {
      const lines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.86, 1)), new THREE.LineBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: 0.65 }))
      m.add(lines)
    }
  }
  return all
}

/* ── The set: lamps, camera and the brush for shadows ── */
function buildSet() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(1)
  renderer.setSize(SIDE, SIDE, false)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  const scene = new THREE.Scene()
  const light = softBox(renderer)
  scene.environment = light.texture
  scene.add(new THREE.AmbientLight('#ffffff', 0.3))
  const rig = new THREE.Group()
  for (const l of LAMPS) {
    const lamp = new THREE.DirectionalLight(l.colour, l.power)
    lamp.position.set(...l.at)
    rig.add(lamp)
  }
  scene.add(rig)
  const camera = new THREE.PerspectiveCamera(LENS, 1, 0.05, 60)

  // Seen from below, what is near the floor is dark and what is high is not there.
  const near = new THREE.ShaderMaterial({
    vertexShader: 'varying float up; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); up = gl_Position.z * 0.5 + 0.5; }',
    fragmentShader: 'varying float up; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 - up); }',
    side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  })
  const across = new THREE.ShaderMaterial({ ...HorizontalBlurShader, uniforms: THREE.UniformsUtils.clone(HorizontalBlurShader.uniforms), depthTest: false })
  const along = new THREE.ShaderMaterial({ ...VerticalBlurShader, uniforms: THREE.UniformsUtils.clone(VerticalBlurShader.uniforms), depthTest: false })
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), across)
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  flat.position.z = 1
  const paper = new THREE.Scene()
  paper.add(sheet)
  const spare = new THREE.WebGLRenderTarget(256, 256)

  // Drawn once per model and laid under it.
  const shadowOf = (stood) => {
    const wide = stood.reach * 1.7 + 0.2
    const map = new THREE.WebGLRenderTarget(256, 256)
    const eye = new THREE.OrthographicCamera(-wide, wide, wide, -wide, 0, 0.9)
    eye.position.y = stood.floor
    eye.rotation.x = Math.PI / 2 // looking up
    const only = new THREE.Scene()
    only.add(stood.holder)
    only.overrideMaterial = near
    renderer.setClearColor(0x000000, 0)
    renderer.setRenderTarget(map)
    renderer.clear()
    renderer.render(only, eye)
    for (const soft of [1.9, 0.8]) {
      for (const [brush, axis, a, b] of [[across, 'h', map, spare], [along, 'v', spare, map]]) {
        brush.uniforms.tDiffuse.value = a.texture
        brush.uniforms[axis].value = soft / 256
        sheet.material = brush
        renderer.setRenderTarget(b)
        renderer.clear()
        renderer.render(paper, flat)
      }
    }
    renderer.setRenderTarget(null)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(wide * 2, wide * 2).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: map.texture, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }),
    )
    ground.scale.y = -1 // the picture was taken from the other side
    ground.position.y = stood.floor
    return { ground, map }
  }

  return {
    renderer, scene, camera, rig, shadowOf,
    end() {
      for (const m of [near, across, along]) m.dispose()
      sheet.geometry.dispose()
      spare.dispose()
      light.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}

export function openStudio() {
  const stop = new AbortController()
  const models = new Map()  // jobId -> { table, map, view }, the last used at the end
  const queue = []
  const loader = new GLTFLoader()
  let set = null
  let broken = false        // no WebGL here
  let busy = false
  let turning = null

  const throwAway = (m) => {
    m.table.traverse((o) => {
      if (!o.geometry) return
      o.geometry.dispose()
      for (const mat of [].concat(o.material)) {
        for (const v of Object.values(mat)) if (v?.isTexture && v !== m.map.texture) v.dispose()
        mat.dispose()
      }
    })
    m.map.dispose()
  }

  const load = async (row) => {
    const id = row.jobId
    const had = models.get(id)
    if (had) {
      models.delete(id)
      models.set(id, had)
      return had
    }
    if (!set && !broken) {
      try { set = buildSet() } catch { broken = true }
    }
    if (broken) throw new Error('No WebGL')
    let model = row.block && cutBlock(row.block)
    if (!model) {
      const answer = await fetch(resolveGlbUrl(row.glbUrl), { signal: stop.signal })
      if (!answer.ok) throw new Error(`HTTP ${answer.status}`)
      const file = await loader.parseAsync(await answer.arrayBuffer(), '')
      if (stop.signal.aborted) throw new Error('Closed')
      model = giveSurface(file.scene)
    }
    const stood = stand(model, standUp(row.model))
    const { ground, map } = set.shadowOf(stood)
    const table = new THREE.Group()
    table.add(stood.holder, ground)
    const { far, target } = fit(stood.points, stood.front, 1)
    const made = { table, map, eye: stood.front.clone().multiplyScalar(far).add(target), target }
    models.set(id, made)
    for (const [old, m] of models) {
      if (models.size <= READY) break
      if (old === id || old === turning?.row.jobId) continue
      models.delete(old)
      throwAway(m)
    }
    return made
  }

  // Draws into the lower left corner of the renderer and copies it from there.
  const shoot = (m, angle, canvas, side) => {
    const { renderer, scene, camera, rig } = set
    m.table.rotation.y = angle
    scene.add(m.table)
    camera.position.copy(m.eye)
    camera.lookAt(m.target)
    rig.rotation.y = Math.atan2(m.eye.x, m.eye.z)
    renderer.setViewport(0, 0, side, side)
    renderer.setClearColor(0x000000, 0)
    renderer.render(scene, camera)
    scene.remove(m.table)
    if (canvas.width !== side) canvas.width = canvas.height = side
    const g = canvas.getContext('2d')
    g.clearRect(0, 0, side, side)
    g.drawImage(renderer.domElement, 0, SIDE - side, side, side, 0, 0, side, side)
  }

  const take = async (row) => {
    const id = row.jobId
    const kept = stillOf(row) || await fromShelf(id)
    if (kept) return kept
    const m = await load(row)
    const canvas = document.createElement('canvas')
    shoot(m, 0, canvas, SIDE)
    const hue = hueOf(canvas)
    const blob = await new Promise((done) => { canvas.toBlob(done, 'image/webp', 0.88) })
    if (!blob) throw new Error('No picture')
    const still = { url: URL.createObjectURL(blob), hue }
    seen.set(id, still)
    toShelf(id, blob, hue)
    return still
  }

  const work = async () => {
    if (busy) return
    busy = true
    while (queue.length && !stop.signal.aborted) {
      const { row, tell } = queue.shift()
      let still = null
      try { still = await take(row) } catch { /* the tile falls back to something else */ }
      if (stop.signal.aborted) break
      tell(still)
      await idle()
    }
    busy = false
  }

  return {
    want(row, tell) {
      const job = { row, tell }
      queue.push(job)
      work()
      return () => {
        const at = queue.indexOf(job)
        if (at >= 0) queue.splice(at, 1)
      }
    },

    turn(row, canvas, { once = false, onStart, onEnd } = {}) {
      turning?.end()
      if (!row.block && !models.has(row.jobId) && (saving() || (once && row.bytes > LIGHT))) {
        queueMicrotask(() => onEnd?.())
        return () => {}
      }
      const me = { row, raf: 0, over: false, end() { me.over = true; cancelAnimationFrame(me.raf); if (turning === me) turning = null } }
      turning = me
      load(row).then((m) => {
        if (me.over || stop.signal.aborted) return
        const side = Math.min(SIDE, Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)))
        const round = Math.PI * 2, takes = 13 // seconds for one turn
        let angle = 0, before = performance.now(), ran = 0
        const step = (now) => {
          if (me.over) return
          const dt = Math.min(0.05, (now - before) / 1000)
          before = now
          ran += dt
          // Sets off slowly; a single turn also slows down before it is home.
          const left = round - angle
          const pace = Math.min(1, 0.12 + ran * 0.9, once ? 0.06 + left * 1.2 : 1)
          angle += (round / takes) * pace * dt
          if (once && angle >= round) { shoot(m, 0, canvas, side); me.end(); onEnd?.(); return }
          shoot(m, angle, canvas, side)
          me.raf = requestAnimationFrame(step)
        }
        shoot(m, 0, canvas, side)
        onStart?.()
        me.raf = requestAnimationFrame(step)
      }).catch(() => { if (!me.over) { me.end(); onEnd?.() } })
      return me.end
    },

    close() {
      stop.abort()
      queue.length = 0
      turning?.end()
      models.forEach(throwAway)
      models.clear()
      set?.end()
      set = null
    },
  }
}
