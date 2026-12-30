// MeshViewerCanvas — the rich Three.js stage for /ai/3d.
//
// Responsibilities:
//   - Load the GLB at `url` via drei's useGLTF.
//   - Stand it upright (`maker` says which generator wrote it), and set the
//     camera so it fills the stage whatever its shape (meshFrame.js).
//   - A lit studio around it by default, light or dark with the site.
//   - Apply a chosen *material mode* (original | matte | metal | glass |
//     toon | wireframe | normals | x-ray) by walking the scene graph and
//     swapping each mesh's material non-destructively.
//   - Live polygon decimation via SimplifyModifier when the user pulls
//     the decimation slider below 1.0.
//   - Configurable environment HDRI, background color, auto-rotate speed,
//     light intensity.
//   - Imperative handle (via ref) exposing:
//       takeScreenshot()      → png data url
//       exportMesh(format)    → triggers download (glb / obj / stl / ply)
//       resetCamera()         → re-aim to default
//       setCameraView(view)   → 'front' | 'back' | 'top' | 'iso'
//       getStats()            → { vertices, triangles, meshes }
//
// Why imperative: the controls panel lives outside the Canvas tree, so a
// pure-props approach would force the Canvas to re-render on every button
// press. The ref pattern lets parents fire one-shot actions cheaply.

import {
  Component, Suspense, forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState,
} from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { useGLTF, OrbitControls, Environment, Grid, ContactShadows } from '@react-three/drei'
import useSeen from '../../hooks/useSeen'
import { useSiteTheme } from '../redesign/theme'
import GestureHint from '../ui/GestureHint'
import { orbitNudge } from '../ui/hintMoves'
import * as THREE from 'three'
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js'
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js'
import { PLYExporter } from 'three/examples/jsm/exporters/PLYExporter.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { clone as cloneWithBones } from 'three/examples/jsm/utils/SkeletonUtils.js'
import Born from './Born'
import StageBoundary from './StageBoundary'
import { LAMPS, LENS, fit, from, giveSurface, softBox, stand, standUp } from './meshFrame'
import { STUDIO, paintStudio } from './studioBackdrop'
import { resolveGlbUrl } from './meshUrl'
import { SimplifyModifier } from 'three/examples/jsm/modifiers/SimplifyModifier.js'

// ── public option lists (also imported by the parent panel) ──────────
export const MATERIAL_MODES = [
  { id: 'original',  label: 'Original',   tint: '#fbbf24' },
  { id: 'matte',     label: 'Matte',      tint: '#e5e7eb' },
  { id: 'metal',     label: 'Metal',      tint: '#94a3b8' },
  { id: 'glass',     label: 'Glass',      tint: '#67e8f9' },
  { id: 'toon',      label: 'Toon',       tint: '#fb7185' },
  { id: 'wireframe', label: 'Wireframe',  tint: '#a78bfa' },
  { id: 'normals',   label: 'Normals',    tint: '#22d3ee' },
  { id: 'xray',      label: 'X-Ray',      tint: '#34d399' },
  { id: 'clay',      label: 'Clay',       tint: '#f97316' },
]

export const ENV_PRESETS = [
  { id: 'softbox',   label: 'Soft box'  }, // the only one that is not fetched from the net
  { id: 'none',      label: 'None'      },
  { id: 'city',      label: 'City'      },
  { id: 'studio',    label: 'Studio'    },
  { id: 'sunset',    label: 'Sunset'    },
  { id: 'dawn',      label: 'Dawn'      },
  { id: 'night',     label: 'Night'     },
  { id: 'warehouse', label: 'Warehouse' },
  { id: 'forest',    label: 'Forest'    },
  { id: 'park',      label: 'Park'      },
  { id: 'lobby',     label: 'Lobby'     },
  { id: 'apartment', label: 'Apartment' },
]

export const BACKGROUND_PRESETS = [
  { id: 'studio',   label: 'Studio',   value: STUDIO },
  { id: 'void',     label: 'Void',     value: '#06060a' },
  { id: 'ink',      label: 'Ink',      value: '#0a0a0e' },
  { id: 'graphite', label: 'Graphite', value: '#1f2937' },
  { id: 'white',    label: 'White',    value: '#f8fafc' },
  { id: 'amber',    label: 'Amber',    value: '#1c1209' },
  { id: 'violet',   label: 'Violet',   value: '#1a0f2e' },
  { id: 'ocean',    label: 'Ocean',    value: '#0c1b2e' },
]

// Where each one looks from; how far away follows from the model (fit).
export const CAMERA_VIEWS = [
  { id: 'iso',   label: 'Iso',   way: from(45, 30) },
  { id: 'front', label: 'Front', way: from(0, 0) },
  { id: 'back',  label: 'Back',  way: from(180, 0) },
  { id: 'top',   label: 'Top',   way: from(0, 89.9) },
  { id: 'side',  label: 'Side',  way: from(90, 0) },
]

// ── material factories ───────────────────────────────────────────────
// Three tones and nothing between them.
const tones = new THREE.DataTexture(new Uint8Array([70, 150, 215, 255]), 4, 1, THREE.RedFormat)
tones.needsUpdate = true

// Clear where it is looked at straight on, dense towards the edges, so the
// form shows through on a dark and on a light wall.
function seeThrough(material) {
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 rayN; varying vec3 rayV;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nrayN = normalMatrix * normal; rayV = -mvPosition.xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 rayN; varying vec3 rayV;')
      .replace('#include <opaque_fragment>', 'diffuseColor.a *= 0.07 + 0.93 * pow(1.0 - abs(dot(normalize(rayN), normalize(rayV))), 1.7);\n#include <opaque_fragment>')
  }
  return material
}

function makeMaterial(mode) {
  switch (mode) {
    case 'matte':
      return new THREE.MeshStandardMaterial({ color: '#cfccd2', roughness: 1, metalness: 0 })
    case 'metal':
      return new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.18, metalness: 0.95 })
    case 'glass':
      return new THREE.MeshPhysicalMaterial({
        color: '#d3f6ff', roughness: 0.04, metalness: 0,
        transmission: 1, thickness: 0.35, ior: 1.4,
        envMapIntensity: 1.8, clearcoat: 1, clearcoatRoughness: 0.05,
      })
    case 'toon':
      return new THREE.MeshToonMaterial({ color: '#ee4f6c', gradientMap: tones })
    case 'wireframe':
      return new THREE.MeshBasicMaterial({ color: '#a78bfa', wireframe: true })
    case 'normals':
      return new THREE.MeshNormalMaterial()
    case 'xray':
      return seeThrough(new THREE.MeshBasicMaterial({
        color: '#1fb987', transparent: true, depthWrite: false, side: THREE.DoubleSide,
      }))
    case 'clay':
      return new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.85, metalness: 0.05, flatShading: true })
    default:
      return null   // 'original' — keep gltf-baked material
  }
}

// ── GltfModel ────────────────────────────────────────────────────────
// Loads the GLB, clones it (drei caches globally), auto-frames it, then
// applies the chosen material + optional decimation + wireframe overlay.
// drei keeps every file it ever read. One that no viewer shows any more is let
// go, a moment later: React may take a viewer away and put it straight back.
const viewers = new Map() // url -> how many viewers show it
function useReleased(url) {
  useEffect(() => {
    if (!url) return undefined
    viewers.set(url, (viewers.get(url) || 0) + 1)
    return () => {
      viewers.set(url, viewers.get(url) - 1)
      setTimeout(() => {
        if (viewers.get(url)) return
        viewers.delete(url)
        useGLTF.clear(url)
      }, 1000)
    }
  }, [url])
}

// SceneBoundary — a model or HDRI that can't load must not take the page
// down. Drops the failed part and tells the parent, the rest keeps rendering.
class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error) { this.props.onError?.(error) }
  render() { return this.state.failed ? null : this.props.children }
}

// A rigged model follows its bones, not the size it gets here, and the triangle
// slider would tear it apart. Nothing moves on this stage, so it is turned into
// a plain model in the pose it came in.
function settle(root) {
  root.updateMatrixWorld(true)
  const rigged = []
  root.traverse((o) => { if (o.isSkinnedMesh) rigged.push(o) })
  const p = new THREE.Vector3(), n = new THREE.Vector3()
  for (const old of rigged) {
    const g = old.geometry.clone()
    const { position, normal } = g.attributes
    const at = new Float32Array(position.count * 3), out = new Float32Array(position.count * 3)
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i)
      if (normal) n.fromBufferAttribute(normal, i).multiplyScalar(0.001).add(p)
      old.applyBoneTransform(i, p)
      p.toArray(at, i * 3)
      if (normal) old.applyBoneTransform(i, n).sub(p).normalize().toArray(out, i * 3)
    }
    g.setAttribute('position', new THREE.BufferAttribute(at, 3))
    if (normal) g.setAttribute('normal', new THREE.BufferAttribute(out, 3))
    g.deleteAttribute('skinIndex')
    g.deleteAttribute('skinWeight')
    g.morphAttributes = {}
    const plain = new THREE.Mesh(g, old.material)
    plain.name = old.name
    plain.position.copy(old.position); plain.quaternion.copy(old.quaternion); plain.scale.copy(old.scale)
    old.parent.add(plain)
    old.removeFromParent()
  }
  return root
}

function GltfModel({ url, maker, materialMode, decimation, wireframeOverlay, smoothShading, onLoaded }) {
  const { scene } = useGLTF(resolveGlbUrl(url))

  // Clone-once. Re-clone whenever url changes (parent re-keys Suspense).
  const stood = useMemo(() => stand(giveSurface(settle(cloneWithBones(scene))), standUp(maker)), [scene, maker])
  const cloned = stood.root

  // Walk meshes, stash original material, apply chosen mode + optional ops.
  // The wireframe-overlay creates a second wireframe LineSegments child so
  // both the surface AND the edges are visible.
  useEffect(() => {
    let v = 0, t = 0, m = 0

    cloned.traverse(obj => {
      if (!obj.isMesh) return
      m += 1
      // Stash original on first encounter so we can restore.
      if (!obj.userData.__origMat) obj.userData.__origMat = obj.material

      // Decimation — only when factor < 0.99 and geometry is non-trivial.
      let geom = obj.geometry
      const origGeom = obj.userData.__origGeom || obj.geometry
      obj.userData.__origGeom = origGeom

      if (decimation < 0.99 && origGeom.attributes?.position?.count > 60) {
        try {
          // SimplifyModifier needs a flat-indexed BufferGeometry.
          const work = origGeom.clone()
          if (!work.index) {
            // Non-indexed → can't simplify. Skip.
          } else {
            const targetTris = Math.max(20, Math.floor(work.index.count / 3 * decimation))
            const removeCount = Math.max(0, (work.index.count / 3) - targetTris) * 3
            const modifier = new SimplifyModifier()
            geom = modifier.modify(work, Math.floor(removeCount / 3))
          }
        } catch {
          geom = origGeom
        }
      } else {
        geom = origGeom
      }
      // Generators and SimplifyModifier often leave normals out — lit
      // materials would then draw the mesh solid black.
      if (!geom.attributes?.normal) geom.computeVertexNormals()
      obj.geometry = geom

      // Apply material override OR restore original.
      obj.material = makeMaterial(materialMode) || obj.userData.__origMat
      if (obj.material && smoothShading !== undefined) {
        obj.material.flatShading = !smoothShading
        obj.material.needsUpdate = true
      }

      // Strip any prior wireframe overlay child.
      const prior = obj.children.find(c => c.userData?.__wireOverlay)
      if (prior) obj.remove(prior)

      if (wireframeOverlay && materialMode !== 'wireframe') {
        const wire = new THREE.LineSegments(
          new THREE.WireframeGeometry(geom),
          new THREE.LineBasicMaterial({ color: '#a78bfa', transparent: true, opacity: 0.4 })
        )
        wire.userData.__wireOverlay = true
        obj.add(wire)
      }

      const posAttr = geom.attributes?.position
      if (posAttr) v += posAttr.count
      if (geom.index) t += geom.index.count / 3
      else if (posAttr) t += posAttr.count / 3
    })

    onLoaded?.({ vertices: v, triangles: Math.round(t), meshes: m, stood })
  }, [stood, cloned, materialMode, decimation, wireframeOverlay, smoothShading, onLoaded])

  return <Born how="ground" floor={stood.floor}><primitive object={stood.holder} /></Born>
}

// ── The camera ───────────────────────────────────────────────────────
// Sets it when a model arrives, and again when the stage changes its shape:
// then it keeps looking from where the visitor turned to, at the same zoom.
function Framing({ stood, controlsRef, aimRef }) {
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height))
  const last = useRef(null) // { stood, far } it was set for
  useLayoutEffect(() => {
    if (!stood) return
    const aim = (way, zoom = 1) => {
      const { far, target } = fit(stood.points, way, aspect)
      last.current = { stood, far }
      camera.position.copy(way).multiplyScalar(far * zoom).add(target)
      camera.lookAt(target)
      const c = controlsRef.current
      if (c) { c.minDistance = far * 0.35; c.maxDistance = far * 2.4; c.target.copy(target); c.update() }
      invalidate()
    }
    aimRef.current = (way) => aim(way || stood.front)
    const was = last.current
    const c = controlsRef.current
    if (was?.stood !== stood || !c) { aim(stood.front); return }
    const way = camera.position.clone().sub(c.target)
    const zoom = way.length() / was.far
    aim(way.normalize(), zoom)
  }, [stood, aspect, camera, controlsRef, aimRef, invalidate])
  return null
}

// ── The studio ───────────────────────────────────────────────────────
// Three lamps that go with the camera, so every side is lit when it is looked at.
function Lamps({ power }) {
  const rig = useRef(null)
  useFrame(({ camera }) => { if (rig.current) rig.current.rotation.y = Math.atan2(camera.position.x, camera.position.z) })
  return (
    <group ref={rig}>
      {LAMPS.map((l) => <directionalLight key={l.colour} position={l.at} color={l.colour} intensity={l.power * power} />)}
    </group>
  )
}

function SoftBox() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const light = softBox(gl)
    const before = scene.environment
    scene.environment = light.texture
    return () => { scene.environment = before; light.dispose() }
  }, [gl, scene])
  return null
}

function Backdrop({ colour, theme }) {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const picture = colour === STUDIO ? paintStudio(theme) : null
    scene.background = picture || new THREE.Color(colour)
    return () => { scene.background = null; picture?.dispose() }
  }, [scene, colour, theme])
  return null
}

// The lamp on the floor. Seen from above only, like the shadow on it.
const POOL = {
  vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 at; uniform vec3 tint; uniform float power;
    void main() {
      float d = length(at);
      gl_FragColor = vec4(tint, power * pow(max(0.0, 1.0 - d), 1.8));
      #include <colorspace_fragment>
    }`,
}
function Floor({ y, reach, theme }) {
  const uniforms = useMemo(() => ({
    tint: { value: new THREE.Color(theme === 'light' ? '#fffaf4' : '#ffc79a') },
    power: { value: theme === 'light' ? 0.85 : 0.34 },
  }), [theme])
  return (
    <mesh key={theme} rotation-x={-Math.PI / 2} position={[0, y - 0.004, 0]} renderOrder={-1}>
      <circleGeometry args={[reach * 3.4 + 0.5, 72]} />
      <shaderMaterial args={[{ ...POOL, uniforms, transparent: true, depthWrite: false }]} />
    </mesh>
  )
}

// ── ImperativeBridge ─────────────────────────────────────────────────
// Sits inside the Canvas so it can capture the renderer + camera +
// controls refs, then exposes them on a ref to the parent.
function ImperativeBridge({ controlsRef, bridgeRef }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    if (!bridgeRef) return
    bridgeRef.current = {
      gl, scene, camera,
      controls: () => controlsRef.current,
    }
  }, [gl, scene, camera, bridgeRef, controlsRef])
  // Track frames so screenshot reads the latest render.
  useFrame(() => {})
  return null
}

// ── AutoRotateBinder ─────────────────────────────────────────────────
// Drives OrbitControls' autoRotate from outside props. Lives inside the
// Canvas so it can poke controlsRef each frame without re-rendering.
function AutoRotateBinder({ controlsRef, enabled, speed }) {
  useFrame((_, dt) => {
    const c = controlsRef.current
    if (!c) return
    c.autoRotate = !!enabled
    // The controls count frames, not time, and their own loop updates them. One
    // turn takes a minute, so what it starts with stays in view for a while.
    c.autoRotateSpeed = speed * Math.min(dt, 0.05) * 60
  })
  return null
}

// ── Main export ──────────────────────────────────────────────────────
const MeshViewerCanvas = forwardRef(function MeshViewerCanvas({
  glbUrl,
  maker             = '',
  materialMode      = 'original',
  envPreset         = 'softbox',
  background        = STUDIO,
  showGrid          = false,
  showShadows       = true,
  autoRotate        = false,
  autoRotateSpeed   = 1.0,
  lightIntensity    = 1.0,
  decimation        = 1.0,
  wireframeOverlay  = false,
  smoothShading     = true,
  onStats,
  onFail,
  className         = '',
}, ref) {
  const controlsRef = useRef(null)
  const bridgeRef   = useRef(null)
  const box         = useRef(null)
  const seen        = useSeen(box)
  const theme       = useSiteTheme()
  const aimRef      = useRef(null)
  // For the hint: the canvas a hand drags on, and the camera it swings.
  const [stage] = useState(() => ({ get current() { return bridgeRef.current?.gl.domElement || null } }))
  const [nudge] = useState(() => orbitNudge(() => controlsRef.current))
  const [stood, setStood] = useState(null) // the model as it stands, see meshFrame.js
  const modelRoot = stood?.root
  // Which url finished ('ready') or could not be loaded ('failed').
  const [load, setLoad] = useState({ url: '', state: '' })

  const handleLoaded = useMemo(() => (info) => {
    setStood(info.stood)
    setLoad({ url: glbUrl, state: 'ready' })
    onStats?.({ vertices: info.vertices, triangles: info.triangles, meshes: info.meshes })
  }, [onStats, glbUrl])

  const handleFailed = () => {
    useGLTF.clear(resolveGlbUrl(glbUrl))   // drei caches the failure; allow a retry
    setStood(null)
    setLoad({ url: glbUrl, state: 'failed' })
    onFail?.(glbUrl)
  }
  const loadState = load.url === glbUrl ? load.state : 'loading'
  useReleased(resolveGlbUrl(glbUrl))

  // Imperative API exposed to the parent.
  useImperativeHandle(ref, () => ({
    takeScreenshot: () => {
      const b = bridgeRef.current
      if (!b) return null
      // Render once explicitly to be sure we capture the current frame.
      b.gl.render(b.scene, b.camera)
      try { return b.gl.domElement.toDataURL('image/png') } catch { return null }
    },
    resetCamera: () => aimRef.current?.(),
    setCameraView: (view) => aimRef.current?.((CAMERA_VIEWS.find(c => c.id === view) || CAMERA_VIEWS[0]).way),
    // exportMesh — saves the mesh in the requested format. `opts`:
    //   - untextured: true  → strip all baked materials and bake a flat
    //                          white-clay material instead. Useful for
    //                          3D printing or as a "raw geometry" download
    //                          when the user wants to repaint elsewhere.
    //   - filename: 'mesh'  → name without extension; defaults to 'mesh'.
    // The override is temporary — materials are restored after the
    // exporter callback fires so the on-screen view doesn't change.
    exportMesh: async (format, opts = {}) => {
      if (!modelRoot) return false
      const { untextured = false, filename = 'mesh' } = opts
      // Stash the live materials (per mesh) and swap to a flat clay
      // before exporting. Restore on the way out — finally-block-safe.
      const stashed = []
      if (untextured) {
        const clay = new THREE.MeshStandardMaterial({
          color: '#e5e7eb', roughness: 1.0, metalness: 0.0,
        })
        modelRoot.traverse(obj => {
          if (!obj.isMesh) return
          stashed.push({ obj, original: obj.material })
          obj.material = clay
        })
      }
      const restore = () => {
        for (const entry of stashed) entry.obj.material = entry.original
      }
      try {
        if (format === 'obj') {
          const exporter = new OBJExporter()
          const text = exporter.parse(modelRoot)
          downloadBlob(new Blob([text], { type: 'text/plain' }), `${filename}.obj`)
        } else if (format === 'stl') {
          const exporter = new STLExporter()
          const text = exporter.parse(modelRoot)
          downloadBlob(new Blob([text], { type: 'text/plain' }), `${filename}.stl`)
        } else if (format === 'ply') {
          const exporter = new PLYExporter()
          await new Promise((resolve, reject) => {
            try {
              exporter.parse(modelRoot, (text) => {
                downloadBlob(new Blob([text], { type: 'text/plain' }), `${filename}.ply`)
                resolve()
              }, { binary: false })
            } catch (e) { reject(e) }
          })
        } else if (format === 'glb') {
          const exporter = new GLTFExporter()
          await new Promise((resolve, reject) => {
            exporter.parse(modelRoot,
              (result) => {
                const blob = result instanceof ArrayBuffer
                  ? new Blob([result], { type: 'model/gltf-binary' })
                  : new Blob([JSON.stringify(result)], { type: 'model/gltf+json' })
                downloadBlob(blob, `${filename}.glb`)
                resolve()
              },
              (e) => reject(e),
              { binary: true }
            )
          })
        }
        return true
      } catch {
        return false
      } finally {
        restore()
      }
    },
  }), [modelRoot])

  return (
    <div ref={box} className="absolute inset-0">
    <StageBoundary><Canvas
      frameloop={seen ? 'always' : 'never'}
      camera={{ position: [1.6, 0.6, 3.1], fov: LENS }}
      dpr={[1, 2]}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      resize={{ offsetSize: true }} // its real size, also while a dialog around it still grows
      className={className}
    >
      <Suspense fallback={null}>
        <Backdrop colour={background} theme={theme} />
        <ambientLight intensity={0.3 * lightIntensity} />
        <Lamps power={lightIntensity} />

        {glbUrl && (
          <SceneBoundary key={glbUrl} onError={handleFailed}>
            <Suspense fallback={null}>
              <GltfModel
                url={glbUrl}
                maker={maker}
                materialMode={materialMode}
                decimation={decimation}
                wireframeOverlay={wireframeOverlay}
                smoothShading={smoothShading}
                onLoaded={handleLoaded}
              />
            </Suspense>
          </SceneBoundary>
        )}

        {background === STUDIO && stood && <Floor y={stood.floor} reach={stood.reach} theme={theme} />}
        {showShadows && glbUrl && stood && (
          <ContactShadows
            key={`shadow of ${glbUrl}`} position={[0, stood.floor, 0]} scale={stood.reach * 3.2 + 0.4} blur={1.9} far={0.9}
            opacity={theme === 'light' ? 0.55 : 0.8} color={theme === 'light' ? '#3a1d14' : '#000000'}
          />
        )}
        {showGrid && (
          <Grid
            args={[10, 10]} position={[0, stood?.floor ?? -0.7, 0]}
            cellColor="#334155" sectionColor="#475569"
            cellThickness={0.6} sectionThickness={1}
            fadeDistance={8} fadeStrength={1}
          />
        )}

        <OrbitControls
          ref={controlsRef}
          enablePan
          enableZoom
          enableDamping
          dampingFactor={0.08}
        />
        <Framing stood={stood} controlsRef={controlsRef} aimRef={aimRef} />

        {/* own Suspense: a slow HDRI must not blank the model */}
        {envPreset === 'softbox' && <SoftBox />}
        {envPreset !== 'none' && envPreset !== 'softbox' && (
          <SceneBoundary key={envPreset}>
            <Suspense fallback={null}><Environment preset={envPreset} /></Suspense>
          </SceneBoundary>
        )}

        <AutoRotateBinder controlsRef={controlsRef} enabled={autoRotate} speed={autoRotateSpeed} />
        <ImperativeBridge controlsRef={controlsRef} bridgeRef={bridgeRef} />
      </Suspense>
    </Canvas></StageBoundary>
    {glbUrl && loadState === 'ready' && (
      <GestureHint
        id="mesh-viewer" of={stage} steps={['drag', 'zoom']} over className="model-hint"
        say="Drag to turn the model, scroll to zoom." sayTouch="Drag to turn the model, pinch to zoom."
        act={nudge}
      />
    )}
    {glbUrl && loadState !== 'ready' && (
      <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
        <p className="max-w-sm text-center text-[16px] leading-relaxed text-[#f4f4f6]">
          {loadState === 'failed'
            ? "Couldn't load this model. The file may be damaged, or its host may block other sites from reading it."
            : 'Loading the model'}
        </p>
      </div>
    )}
    </div>
  )
})

export default MeshViewerCanvas

// ── tiny utility ─────────────────────────────────────────────────────
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click()
  setTimeout(() => { URL.revokeObjectURL(url); a.remove() }, 1000)
}
