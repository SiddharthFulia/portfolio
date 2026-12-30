// PromptToThree — type a description, the server has a model write a scene of
// simple shapes for it (services/scene3d.js there), we render it live with
// react-three-fiber. After that any shape can be clicked and edited (colour,
// size, form, movement), added or deleted. No `eval`, no code from the model:
// it only ever fills in our schema, and every field is checked here before it
// reaches Three.js.

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Stars, Float, Environment, Lightformer } from '@react-three/drei'
import { AimOutlined, CheckOutlined, CloseOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import { makeScene } from '../../api/ai'
import notify from '../../utils/notify'
import useSeen from '../../hooks/useSeen'
import { Button, Slider } from '../ui'
import { Bench, Stage, Panel, Toggle } from '../vision/Stage'
import Born from './Born'
import Composer from './Composer'
import { EXAMPLES } from './scenes'
import { FORMS, LENS, frame } from './sceneFrame'
import { Arrive, send, still } from '../redesign/motion'
import GestureHint from '../ui/GestureHint'
import { orbitNudge } from '../ui/hintMoves'
import '../../styles/scene3d.css'

// ── Whitelisted geometry constructors ──────────────────────────────
const GEOMETRIES = Object.fromEntries(Object.entries(FORMS).map(([name, [, standard]]) => {
  const Form = `${name}Geometry`
  return [name, (args = standard) => <Form args={args} />]
}))
const GEOMETRY_NAMES = {
  box: 'Box', sphere: 'Ball', icosahedron: 'Gem, 20 sides', dodecahedron: 'Gem, 12 sides', octahedron: 'Gem, 8 sides',
  tetrahedron: 'Pyramid', torus: 'Ring', torusKnot: 'Knot', cone: 'Cone', cylinder: 'Cylinder', capsule: 'Capsule', plane: 'Sheet',
}

const ANIMATION_NAMES = {
  none: 'Stands still', 'spin-y': 'Turns', 'spin-x': 'Rolls', 'spin-xy': 'Tumbles', float: 'Floats', pulse: 'Pulses', 'orbit-center': 'Circles the middle',
}
const ANIMATIONS = Object.keys(ANIMATION_NAMES)

// Sanitise raw LLM JSON → safe scene spec. Trust boundary. Anything
// out-of-schema gets dropped, anything missing gets sensible defaults.
function sanitiseScene(raw) {
  if (!raw || typeof raw !== 'object') return null
  const num   = (v, d = 0)        => { const n = typeof v === 'string' && v.trim() ? Number(v) : v; return typeof n === 'number' && isFinite(n) ? n : d }
  const near  = (v)               => v.map(x => Math.min(40, Math.max(-40, x))) // in sight of the camera
  // always #rrggbb — the only form both three.js and <input type="color"> take
  const hex   = (v, d)            => {
    const h = typeof v === 'string' && /^#?([0-9a-f]{3,8})$/i.exec(v)?.[1]
    if (!h) return d
    return '#' + (h.length < 6 ? [...h.slice(0, 3)].map(c => c + c).join('') : h.slice(0, 6))
  }
  const v3    = (v, d = [0, 0, 0]) => (Array.isArray(v) && v.length === 3 ? v.map(x => num(x, 0)) : d)
  const arr   = (v, max)          => (Array.isArray(v) ? v.slice(0, max) : [])
  const lights = arr(raw.lights, 4)
  return {
    background: hex(raw.background, '#06060a'),
    lights: (lights.length ? lights : [{ type: 'ambient', intensity: 0.6 }, { type: 'point', intensity: 2, position: [4, 5, 5] }]).map(l => ({
      type:      ['ambient', 'point', 'directional'].includes(l?.type) ? l.type : 'ambient',
      color:     hex(l?.color, '#ffffff'),
      intensity: Math.max(0, num(l?.intensity, 1)),
      position:  v3(l?.position, [4, 4, 4]),
    })),
    meshes: arr(raw.meshes, 16).map(m => ({
      geometry: GEOMETRIES[m?.geometry] ? m.geometry : 'icosahedron',
      args:     Array.isArray(m?.args) ? m.args.map(x => Math.min(256, num(x, 1))).slice(0, 6) : undefined,
      position: near(v3(m?.position, [0, 0, 0])),
      rotation: v3(m?.rotation, [0, 0, 0]),
      scale:    v3(typeof m?.scale === 'number' ? [m.scale, m.scale, m.scale] : m?.scale, [1, 1, 1]).map(x => Math.min(20, Math.abs(x)) || 1),
      material: {
        color:             hex(m?.material?.color, '#8b5cf6'),
        emissive:          hex(m?.material?.emissive, '#000000'),
        emissiveIntensity: Math.max(0, num(m?.material?.emissiveIntensity, 0.4)),
        wireframe:         !!m?.material?.wireframe,
        roughness:         Math.min(1, Math.max(0, num(m?.material?.roughness, 0.4))),
        metalness:         Math.min(1, Math.max(0, num(m?.material?.metalness, 0.3))),
      },
      animation: ANIMATIONS.includes(m?.animation) ? m.animation : 'spin-y',
    })),
  }
}

// Animation runner per mesh.
function Animated({ animation, basePosition, baseRotation, baseScale, onClick, children }) {
  const ref = useRef()
  const t0  = useRef(Math.random() * 1000)
  useFrame((state, delta) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime + t0.current
    const m = ref.current
    if (animation === 'spin-y')     m.rotation.y += delta * 0.6
    else if (animation === 'spin-x') m.rotation.x += delta * 0.6
    else if (animation === 'spin-xy') {
      m.rotation.x += delta * 0.4; m.rotation.y += delta * 0.6
    }
    else if (animation === 'pulse') {
      const s = 1 + Math.sin(t * 2) * 0.12
      m.scale.set(s * baseScale[0], s * baseScale[1], s * baseScale[2])
    }
    else if (animation === 'orbit-center') {
      const r = Math.hypot(basePosition[0], basePosition[2]) || 1
      const ang = t * 0.5
      m.position.x = Math.cos(ang) * r
      m.position.z = Math.sin(ang) * r
      m.rotation.y += delta * 0.4
    }
  })
  return (
    <group ref={ref} position={basePosition} rotation={baseRotation} onClick={onClick}>
      {children}
    </group>
  )
}

// A soft halo behind small things that shine, so a lamp looks like one.
let haloMap
const halo = () => {
  if (haloMap) return haloMap
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  fill.addColorStop(0, 'rgba(255,255,255,0.85)')
  fill.addColorStop(0.3, 'rgba(255,255,255,0.28)')
  fill.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = fill
  g.fillRect(0, 0, 64, 64)
  haloMap = new THREE.CanvasTexture(c)
  return haloMap
}
const ROUND = ['sphere', 'icosahedron', 'dodecahedron', 'octahedron', 'tetrahedron']
function Halo({ spec }) {
  const { emissive, emissiveIntensity } = spec.material
  if (emissiveIntensity < 1 || emissive === '#000000' || !ROUND.includes(spec.geometry)) return null
  const size = (spec.args?.[0] ?? 1) * Math.max(...spec.scale) * 5
  return (
    <sprite scale={[size, size, 1]} raycast={() => null}>
      <spriteMaterial map={halo()} color={emissive} transparent opacity={Math.min(0.85, emissiveIntensity * 0.32)} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  )
}

function MeshFromSpec({ spec, order, selected, onSelect }) {
  const geom = GEOMETRIES[spec.geometry](spec.args)
  const mat  = (
    <meshStandardMaterial
      color={spec.material.color}
      emissive={spec.material.emissive}
      emissiveIntensity={spec.material.emissiveIntensity}
      wireframe={spec.material.wireframe}
      roughness={spec.material.roughness}
      metalness={spec.material.metalness}
    />
  )
  // delta = pixels moved since pointer-down: an orbit drag is not a click
  const handleClick = (e) => { e.stopPropagation(); if (e.delta <= 4) onSelect?.() }
  // Selection: render a wireframe duplicate slightly larger so the user
  // sees which mesh they picked without the colour shift confusing them.
  const meshNode = (
    <Born delay={Math.min(order, 8) * 0.06}>
      <mesh scale={spec.scale} castShadow receiveShadow onClick={handleClick}>
        {geom}
        {mat}
      </mesh>
      <Halo spec={spec} />
      {selected && (
        <mesh scale={spec.scale.map(s => s * 1.04)}>
          {GEOMETRIES[spec.geometry](spec.args)}
          <meshBasicMaterial color="#fbbf24" wireframe transparent opacity={0.7} />
        </mesh>
      )}
    </Born>
  )
  if (spec.animation === 'float') {
    return (
      <Float position={spec.position} rotation={spec.rotation}
        speed={2} rotationIntensity={0.5} floatIntensity={0.8}>
        {meshNode}
      </Float>
    )
  }
  return (
    <Animated animation={spec.animation}
      basePosition={spec.position}
      baseRotation={spec.rotation}
      baseScale={spec.scale}
      onClick={handleClick}>
      {meshNode}
    </Animated>
  )
}

function SceneRoot({ scene, view, selectedIndex, onSelect }) {
  return (
    <>
      <color attach="background" args={[scene.background]} />
      {/* Always around the camera, however large the scene or far off the middle. */}
      <group position={view.target}>
        <Stars radius={30 * view.large} depth={50 * view.large} count={1500} factor={3 * view.large} fade speed={0.4} />
      </group>
      {/* Something for shiny surfaces to mirror; drawn once, nothing to download. */}
      <Environment frames={1} resolution={64}>
        <Lightformer form="rect" intensity={1.6} color="#ffffff" position={[0, 5, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[7, 4, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#ffe2c4" position={[-5, 1, 3]} rotation={[0, Math.PI / 2, 0]} scale={[5, 3, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#a9c4ff" position={[5, 0, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[5, 4, 1]} />
      </Environment>
      {/* The model writes point lights as if they reached everything: a slow falloff keeps that. */}
      {scene.lights.map((l, i) => {
        if (l.type === 'ambient')     return <ambientLight key={i} intensity={l.intensity} color={l.color} />
        if (l.type === 'directional') return <directionalLight key={i} position={l.position} intensity={l.intensity} color={l.color} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0008} />
        return <pointLight key={i} position={l.position} intensity={l.intensity * 4} decay={1} color={l.color} />
      })}
      {scene.meshes.map((m, i) => (
        <MeshFromSpec key={`${scene.born}-${i}`} spec={m} order={i < scene.count ? i : 0}
          selected={selectedIndex === i}
          onSelect={() => onSelect(i)} />
      ))}
    </>
  )
}

const SCENES = EXAMPLES.map((e) => ({ ...e, scene: sanitiseScene(e.scene) }))

// ── The camera ─────────────────────────────────────────────────────
// Our own scenes are built for one place of the camera, the model's are not:
// there it goes where all the shapes are in the picture.
const HOME = { target: [0, 0, 0], at: [0.4, 1.5, 7.2], large: 1 }
const HOME_NARROW = { ...HOME, at: [0.5, 2.1, 10.7] } // an upright picture needs more distance
const ours = (meshes) => SCENES.some((e) => e.scene.meshes === meshes)
function viewOf(meshes, narrow) {
  const view = !ours(meshes) && frame(meshes)
  return view ? { ...view, large: Math.max(1, view.far(1.6) / 12) } : { ...(narrow ? HOME_NARROW : HOME) }
}

// Goes to a new view at once. When only the stage changes its shape, it keeps
// looking from where the visitor turned to, at the same zoom.
function Framing({ view, controlsRef }) {
  const camera = useThree((s) => s.camera)
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height))
  const last = useRef({}) // { view, far } it was set for
  useLayoutEffect(() => {
    const c = controlsRef.current
    if (!c) return
    const { view: was, far: before } = last.current
    const far = view.far?.(aspect)
    last.current = { view, far }
    if (was === view && far === before) return
    c.minDistance = far ? far * 0.1 : 0
    c.maxDistance = far ? far * 4 : Infinity
    camera.near = far ? Math.min(0.1, far / 100) : 0.1
    camera.far = far ? Math.max(1000, far * 20) : 1000
    camera.updateProjectionMatrix()
    c.target0.fromArray(view.target)
    c.position0.fromArray(far ? view.way : view.at)
    if (far) c.position0.multiplyScalar(far).add(c.target0)
    if (was !== view) { c.reset(); return }
    camera.position.sub(c.target).multiplyScalar(far / before).add(c.target)
    c.update()
  }, [view, aspect, camera, controlsRef])
  return null
}

// Until a hand takes over, the camera sways around the front. The controls
// count in frames, so the speed is worked out from the time that passed.
function Sway({ controls, on }) {
  const t = useRef(0)
  useFrame((_, dt) => {
    const c = controls.current
    if (!c) return
    c.autoRotate = on
    if (!on) return
    const step = Math.min(dt, 0.05)
    t.current += step
    c.autoRotateSpeed = Math.cos(t.current * 0.4) * 2.2 * step * 60
  })
  return null
}

// Another scene builds itself up shape by shape; edits to it don't.
const fresh = (scene) => ({ ...scene, born: Date.now(), count: scene.meshes.length })

export default function PromptToThree() {
  const [prompt, setPrompt]   = useState('')
  const [scene, setScene]     = useState(() => fresh(SCENES[0].scene))
  const [example, setExample] = useState(SCENES[0].id) // which of ours is on, '' for the model's
  const [loading, setLoading] = useState(false)
  const [trouble, setTrouble] = useState(null)   // { text, say } when a scene did not come
  const [history, setHistory] = useState([])     // [{prompt, scene}]
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [arrived, setArrived] = useState(0) // when the model's scene was last put on the stage
  const stageRef = useRef(null)
  const controlsRef = useRef(null)
  const [nudge] = useState(() => orbitNudge(() => controlsRef.current)) // the hint swinging the camera
  const [turning, setTurning] = useState(() => !still()) // until a hand takes over
  const seen = useSeen(stageRef)
  const [narrow] = useState(() => window.innerWidth < 640)
  const [view, setView] = useState(() => viewOf(scene.meshes, narrow)) // edits leave it alone

  const sel = selectedIndex >= 0 && scene.meshes[selectedIndex]

  // Patch a single mesh by index — used by every editor control.
  const updateMesh = (i, patch) => {
    setScene(s => ({
      ...s,
      meshes: s.meshes.map((m, idx) => idx === i ? { ...m, ...patch, material: patch.material ? { ...m.material, ...patch.material } : m.material } : m),
    }))
  }

  // Somewhere around the middle of the picture, in the size of the scene.
  const addMesh = () => {
    const size = view.far ? view.far(1.6) / 7.4 : 1
    const [x, y, z] = view.target
    const newMesh = {
      geometry: 'icosahedron',
      args: [0.8 * size, 0],
      position: [x + (Math.random() - 0.5) * 3 * size, y + (Math.random() - 0.5) * 2 * size, z + (Math.random() - 0.5) * 3 * size],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      material: { color: '#a78bfa', emissive: '#7c3aed', emissiveIntensity: 0.6, wireframe: false, roughness: 0.4, metalness: 0.5 },
      animation: 'spin-y',
    }
    setScene(s => ({ ...s, meshes: [...s.meshes, newMesh] }))
    setSelectedIndex(scene.meshes.length)
  }

  const deleteMesh = () => {
    if (selectedIndex < 0) return
    setScene(s => ({ ...s, meshes: s.meshes.filter((_, i) => i !== selectedIndex) }))
    setSelectedIndex(-1)
  }

  // Whatever goes wrong, the scene on the stage and the words in the line stay.
  const generate = async (text = prompt.trim()) => {
    if (!text || loading) return
    setLoading(true); setTrouble(null)
    const { data, error } = await makeScene(text)
    const safe = sanitiseScene(data?.scene)
    setLoading(false)
    if (!safe?.meshes.length) { setTrouble({ text, say: error || 'The scene came back empty. Try other words.' }); return }
    show(safe); setArrived(Date.now())
    setHistory(h => [{ prompt: text, scene: safe, at: Date.now() }, ...h].slice(0, 8))
    notify.success(`Built from ${safe.meshes.length} shape${safe.meshes.length === 1 ? '' : 's'}`,
      { title: 'Your scene is here', placement: window.innerWidth < 1024 ? 'bottomRight' : undefined }) // in one column the stage is at the top
  }

  // Another scene starts from the front, swaying until a hand takes it.
  const show = (next, id = '') => {
    setScene(fresh(next)); setExample(id); setSelectedIndex(-1); setTurning(!still()); setTrouble(null)
    setView(viewOf(next.meshes, narrow))
  }

  // The answer takes a while and the line to write in is under the stage: bring
  // the stage back if part of it is outside the window or under the header.
  useEffect(() => {
    if (!arrived) return
    const stage = stageRef.current.parentElement
    const { top, bottom, height } = stage.getBoundingClientRect()
    const head = parseFloat(getComputedStyle(stage).scrollMarginTop)
    if (top >= head && bottom <= window.innerHeight) return
    stage.scrollIntoView({ block: top < head || height > window.innerHeight - head ? 'start' : 'end', behavior: still() ? 'auto' : 'smooth' })
  }, [arrived])

  const openExample = (e, button) => {
    setPrompt(e.say)
    send(button, document.getElementById('scene-prompt'), { nudge: false })
    show(e.scene, e.id)
  }

  return (
    <Bench wide steady={history.length > 0}
      stage={
        <Stage ratio="16 / 10" className="scene-stage"
          dock={
            <Composer id="scene-prompt" label="Describe a scene" value={prompt} onChange={setPrompt} onSend={() => generate()} busy={loading}
              placeholder="Describe a scene, for example a coiled dragon" action={loading ? 'Building' : 'Build it'} />
          }>
          <div ref={stageRef} className="absolute inset-0">
            <Canvas camera={{ position: (narrow ? HOME_NARROW : HOME).at, fov: LENS }} shadows dpr={[1, 1.75]} frameloop={seen ? 'always' : 'never'}
              onPointerMissed={() => setSelectedIndex(-1)}>
              <Suspense fallback={null}>
                <SceneRoot scene={scene} view={view} selectedIndex={selectedIndex} onSelect={(i) => { setSelectedIndex(i); setTurning(false) }} />
                <OrbitControls ref={controlsRef} enablePan={false} enableZoom onStart={() => setTurning(false)} />
                <Framing view={view} controlsRef={controlsRef} />
                <Sway key={scene.born} controls={controlsRef} on={turning && !loading} />
              </Suspense>
            </Canvas>
          </div>
          <GestureHint
            id="scene-editor" of={stageRef} steps={['tap', 'drag']} over className="scene-hint"
            say="Click a shape to edit it. Drag empty space to turn the scene."
            sayTouch="Tap a shape to edit it. Drag empty space to turn the scene."
            ready={!loading && !sel && !trouble}
            act={nudge}
          />
          <div className="absolute right-3 top-3 z-[2] flex gap-1.5">
            <Button variant="ghost" className="on-stage" icon={<AimOutlined />} aria-label="Back to the middle" title="Back to the middle" onClick={() => setView(viewOf(scene.meshes, narrow))} />
            <Button variant="ghost" className="on-stage" icon={<PlusOutlined />} disabled={loading} onClick={addMesh}>Add a shape</Button>
          </div>
          {loading && <p role="status" className="sight-note flex items-center gap-2.5"><span aria-hidden className="scene-build"><i /><i /><i /></span>Placing the shapes</p>}
          {trouble && (
            <div role="alert" className="scene-trouble mo-rise">
              <p>{trouble.say}</p>
              <Button variant="ghost" className="on-stage" onClick={() => generate(trouble.text)}>Try again</Button>
              <Button variant="ghost" className="on-stage" icon={<CloseOutlined />} aria-label="Close" onClick={() => setTrouble(null)} />
            </div>
          )}
        </Stage>
      }
      panel={
        <Panel>
          {sel ? (
            <MeshEditor
              spec={sel}
              index={selectedIndex}
              total={scene.meshes.length}
              onPatch={p => updateMesh(selectedIndex, p)}
              onDelete={deleteMesh}
              onDeselect={() => setSelectedIndex(-1)}
            />
          ) : (
            <>
              <h2 className="text-[20px] font-bold tracking-tight">Start from one of these</h2>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
                {SCENES.map((e) => (
                  <Button key={e.id} variant="ghost" className="scene-pick" aria-pressed={example === e.id} disabled={loading}
                    onClick={(ev) => openExample(e, ev.currentTarget)}>
                    <span className="scene-shot"><img src={`/samples/3d/${e.id}.webp`} alt="" width="320" height="240" loading="lazy" /></span>
                    <span className="scene-name">{e.name}</span>
                  </Button>
                ))}
              </div>
            </>
          )}
          {history.length > 0 && !sel && (
            <div className="mo-rise mt-6 border-t border-line pt-5">
              <h3 className="mb-2 text-[16px] font-semibold">You made</h3>
              <Arrive how="row" watch={history}>
                <ul className="-mx-3">
                  {history.map((h) => (
                    <li key={h.at}>
                      <Button variant="ghost" size="large" block className="scene-made" title={h.prompt}
                        onClick={() => { show(h.scene); setArrived(Date.now()) }}>{h.prompt}</Button>
                    </li>
                  ))}
                </ul>
              </Arrive>
            </div>
          )}
        </Panel>
      }
    />
  )
}

// ── One shape, up close ───────────────────────────────────────────
// Takes the panel's place while a shape is selected. Every control patches the
// scene straight away.
function MeshEditor({ spec, index, total, onPatch, onDelete, onDeselect }) {
  const setVec3 = (key, axis, val) => {
    const n = parseFloat(val)
    if (!Number.isFinite(n)) return   // half-typed ("", "-")
    const v = [...spec[key]]
    v[axis] = n
    onPatch({ [key]: v })
  }
  return (
    <div className="mo-unfold flex h-full flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[20px] font-bold tracking-tight">Shape {index + 1} <span className="font-medium text-ink-3">of {total}</span></h2>
        <Button variant="ghost" icon={<CheckOutlined />} className="!min-h-[44px]" onClick={onDeselect}>Done</Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="shape-field">Form
          <select value={spec.geometry} onChange={e => onPatch({ geometry: e.target.value, args: undefined })}>
            {Object.entries(GEOMETRY_NAMES).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
          </select>
        </label>
        <label className="shape-field">Movement
          <select value={spec.animation} onChange={e => onPatch({ animation: e.target.value })}>
            {Object.entries(ANIMATION_NAMES).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
          </select>
        </label>
        <label className="shape-colour">
          <input type="color" value={spec.material.color} onChange={e => onPatch({ material: { color: e.target.value } })} />Colour
        </label>
        <label className="shape-colour">
          <input type="color" value={spec.material.emissive} onChange={e => onPatch({ material: { emissive: e.target.value } })} />Glow
        </label>
      </div>

      <div className="grid gap-3">
        <Dial label="Glow strength" value={spec.material.emissiveIntensity} min={0} max={3} onChange={v => onPatch({ material: { emissiveIntensity: v } })} />
        <Dial label="Size" value={spec.scale[0]} min={0.1} max={3} onChange={s => onPatch({ scale: [s, s, s] })} />
      </div>

      <fieldset>
        <legend className="text-[14px] font-medium text-ink-2">Position</legend>
        <div className="grid grid-cols-3 gap-2">
          {['x', 'y', 'z'].map((axis, i) => (
            <label key={axis} className="shape-field relative">
              <span className="absolute left-3 top-[17px] text-ink-3">{axis.toUpperCase()}</span>
              <input key={index} type="number" step="0.1" aria-label={`Position ${axis}`} defaultValue={+spec.position[i].toFixed(2)}
                className="!pl-8" onChange={e => setVec3('position', i, e.target.value)} />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <Toggle on={spec.material.wireframe} onChange={v => onPatch({ material: { wireframe: v } })}>Only its lines</Toggle>
        <Button variant="danger" className="!min-h-[44px]" icon={<DeleteOutlined />} onClick={onDelete}>Delete</Button>
      </div>
    </div>
  )
}

function Dial({ label, value, min, max, step = 0.05, onChange }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-[14px] font-medium text-ink-2">
        <span>{label}</span><span className="tabular-nums text-ink-1">{value.toFixed(2)}</span>
      </div>
      <Slider ariaLabelForHandle={label} min={min} max={max} step={step} value={value} onChange={onChange} />
    </div>
  )
}
