// The 3D stage of the two runners: one canvas, one context, one loop.
//
//   const stage = makeStage(canvas, { fov, onFrame(dt, now), onSize(size), onLost })
//   null without WebGL. Then: stage.start(), stage.stop(), stage.dispose()
//
//   stage.size      { w, h, ratio, tall }        CSS pixels; `tall` on an upright phone
//   stage.quality   3 best … 0 least. Falls by itself while frames come late.
//   stage.light({ from, sun, power, sky, ground, fill })   the light of a world:
//                   one sun with a shadow around (0, 0, -6), and the sky
//   stage.air(color, near, far)                  background and fog in one colour
//   stage.bend(material)                         the track sinks at the horizon:
//                   bend.by = 0.0011, and bend.side = 0.0006 leans it to the right;
//                   bend.at(z) → { x, y } for things whose material is not bent
import {
  ACESFilmicToneMapping, Color, DirectionalLight, Fog, HemisphereLight, PCFSoftShadowMap, PerspectiveCamera,
  Scene, SRGBColorSpace, Vector2, WebGLRenderer,
} from 'three'
import { getTier } from '../../../lib/perfTier'

const MOST = 2.4e6 // pixels in the picture: a 4K window must not cost more than it shows
const SHARP = [0.75, 1, 1.5, 2]
const SHADOW = [0, 512, 1024, 2048]
export const STRAIGHT = 10 // metres before the camera in which the track is not bent

export default function makeStage(canvas, { fov = 55, near = 0.1, far = 260, onFrame, onSize, onLost } = {}) {
  let renderer
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  } catch { return null }
  renderer.debug.checkShaderErrors = false // asking for the log would make the page wait for the driver
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap

  const scene = new Scene()
  const camera = new PerspectiveCamera(fov, 1, near, far)
  camera.position.set(0, 3, 6)
  camera.lookAt(0, 1, -4)

  const size = { w: 1, h: 1, ratio: 1, tall: false }
  let quality = { low: 1, mid: 2, high: 3 }[getTier()] ?? 3
  let raf = 0, last = 0, wanted = false, dead = false, lost = false, shown = false
  let sun = null

  // How far the world sinks and leans aside, by its distance along z from the camera.
  const bent = { value: new Vector2(0, 0.0011) }
  const bend = (material) => {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uBend = bent
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform vec2 uBend;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          { float away = max(0.0, -dot(viewMatrix[2].xyz, mvPosition.xyz) - ${STRAIGHT.toFixed(1)});
            mvPosition.xyz += (viewMatrix[0].xyz * uBend.x - viewMatrix[1].xyz * uBend.y) * away * away;
            gl_Position = projectionMatrix * mvPosition; }`)
    }
    material.customProgramCacheKey = () => 'bent'
    return material
  }
  Object.defineProperties(bend, {
    by: { get: () => bent.value.y, set: (v) => { bent.value.y = v } },
    side: { get: () => bent.value.x, set: (v) => { bent.value.x = v } },
  })
  const bow = { x: 0, y: 0 }
  bend.at = (z) => {
    const away = Math.max(0, camera.position.z - z - STRAIGHT)
    bow.x = bent.value.x * away * away
    bow.y = -bent.value.y * away * away
    return bow
  }

  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h || dead) return
    const ratio = Math.min(window.devicePixelRatio || 1, SHARP[quality], Math.sqrt(MOST / (w * h)))
    if (size.w === w && size.h === h && size.ratio === ratio) return
    Object.assign(size, { w, h, ratio, tall: h > w })
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    onSize?.(size)
    if (shown) renderer.render(scene, camera) // a new size clears the picture
  }

  const shadows = () => {
    if (!sun) return
    sun.castShadow = SHADOW[quality] > 0
    if (sun.castShadow && sun.shadow.mapSize.x !== SHADOW[quality]) {
      sun.shadow.mapSize.setScalar(SHADOW[quality])
      sun.shadow.map?.dispose()
      sun.shadow.map = null
    }
  }

  // Three seconds of late frames cost one step of quality. A step that does not
  // help is taken back: such a screen simply shows fewer pictures a second.
  let late = 0, seen = 0, sum = 0, before = 0, settled = false
  const watch = (ms) => {
    if (settled || ms > 250) return
    seen += 1
    sum += ms
    if (ms > 21) late += 1
    if (seen < 150) return
    const mean = sum / seen, bad = late / seen > 0.35
    seen = late = sum = 0
    if (before && mean > before * 0.88) { quality += 1; before = 0; settled = true } else if (bad && quality > 0) { before = mean; quality -= 1 } else { before = 0; return }
    shadows()
    fit()
  }

  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const ms = now - last
    if (ms < 5) return // screens above 200 Hz
    last = now
    watch(ms)
    onFrame?.(Math.min(0.05, Math.max(0, ms / 1000)), now)
    renderer.render(scene, camera)
    if (!shown) { shown = true; canvas.style.opacity = 1 }
  }
  const go = () => {
    if (raf || dead || lost || !wanted || document.hidden) return
    last = performance.now()
    seen = late = sum = 0
    raf = requestAnimationFrame(frame)
  }
  const halt = () => { cancelAnimationFrame(raf); raf = 0 }

  const onHidden = () => (document.hidden ? halt() : go())
  const onGone = (e) => { e.preventDefault(); lost = true; halt(); onLost?.() }
  document.addEventListener('visibilitychange', onHidden)
  canvas.addEventListener('webglcontextlost', onGone)
  const box = new ResizeObserver(fit)
  box.observe(canvas)
  canvas.style.opacity = 0
  canvas.style.transition = 'opacity 0.5s ease-out'
  fit()

  return {
    renderer, scene, camera, size, bend,
    get quality() { return quality },
    light({ from = [6, 11, 5], sun: color = '#fff1dc', power = 2.6, sky = '#a9c4ff', ground = '#4a3d38', fill = 1.5, reach = 9 } = {}) {
      sun = new DirectionalLight(color, power)
      sun.position.set(from[0], from[1], from[2] - 6)
      sun.target.position.set(0, 0, -6)
      const c = sun.shadow.camera
      Object.assign(c, { left: -reach, right: reach, top: reach * 1.6, bottom: -reach * 1.6, near: 1, far: 50 })
      c.updateProjectionMatrix()
      sun.shadow.mapSize.setScalar(SHADOW[quality] || 512)
      sun.shadow.bias = -0.0004
      sun.shadow.normalBias = 0.03
      sun.shadow.radius = 4
      sun.castShadow = SHADOW[quality] > 0
      const air = new HemisphereLight(sky, ground, fill)
      scene.add(sun, sun.target, air)
      return { sun, sky: air }
    },
    air(color, from = 30, to = 140) {
      scene.background = new Color(color)
      scene.fog = new Fog(color, from, to)
      return scene.fog
    },
    start() { wanted = true; go() },
    stop() { wanted = false; halt() },
    dispose() {
      dead = true
      halt()
      box.disconnect()
      document.removeEventListener('visibilitychange', onHidden)
      canvas.removeEventListener('webglcontextlost', onGone)
      scene.traverse((o) => {
        if (o.isInstancedMesh || o.isLight) o.dispose?.()
        o.geometry?.dispose()
        for (const m of [o.material].flat()) {
          if (!m) continue
          for (const v of Object.values(m)) if (v?.isTexture) v.dispose()
          m.dispose()
        }
      })
      renderer.dispose()
      // React runs effects twice while developing, on the same canvas: the
      // context goes back only when the canvas has really left the page.
      setTimeout(() => { if (!lost && !canvas.isConnected) renderer.forceContextLoss() }, 0)
    },
  }
}
