// LineRider.jsx — draw lines with mouse, sledder rides them.
//
// Physics approach:
//   - Sledder is a 2-particle body (front + back "feet") connected by a
//     rigid distance constraint (like a plank on skis). A third particle
//     for the head hangs above the midpoint by another constraint —
//     acts as an "arm" that swings around, contributing rotation feel.
//   - Verlet integration for feet + head.
//   - Line collisions: for each track line segment, project each particle
//     onto the segment; if within thickness, push out along normal and
//     reflect velocity component along normal (0.4 restitution).
//   - Sliding friction: tangential velocity multiplied by 0.995 per contact.
//   - Camera follows sledder centroid, smooth-tweened.
//   - Save/load track to localStorage under 'linerider-track'.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Eraser, Move, Pencil, Play } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import { Button } from '../../components/ui'
import { fixedSteps } from '../../components/arcade/fixedSteps'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import stageCanvas, { fillStage } from '../../components/arcade/stageCanvas'
import ToolList from '../../components/arcade/ToolList'
import useWide from '../../components/arcade/useWide'
import { drawFlag, drawRider, drawTracks, drawValley, paintSky } from './line-rider/art'

const RULES = [
  { heading: 'Goal', body: 'Draw a track with your finger or the mouse, then press "Send the rider". The sledder starts at the red flag and rides your lines. Your score is how far it gets before it falls out of the world.' },
  { heading: 'Controls', body: 'There are three tools. Draw: hold and drag to lay down a track line. Erase: touch any line to remove it. Move: drag the picture to see another part of the valley. "Send the rider" starts the sledder ("Ride" on a phone); Stop or Restart returns to the editor. Space toggles play/pause once the sledder is rolling.' },
  { heading: 'Sledder physics', body: 'Two-particle body (front foot + back foot) linked by a rigid rod, plus a head particle attached above the midpoint. Verlet integration keeps stacks stable. Collisions with your lines push the sledder out along the surface normal with a little bounce (0.15), and each contact keeps 99.9% of its speed on Easy, 99.5% on Medium and 98.5% on Hard.' },
  { heading: 'Track tips', body: 'Downhill slopes build speed. Long flat drops let the sledder settle before impacting. Loop-the-loops work if you build enough entry speed. Very sharp angles can bounce the sledder chaotically — smoother curves preserve momentum.' },
  { heading: 'Saving', body: 'Your track is saved in this browser and is still there after a reload. Press Clear to start fresh.' },
  { heading: 'Difficulty', body: 'Easy uses low gravity and a light sledder for smooth long rides. Hard uses high gravity, heavier sledder and low camera lerp for jerky, tricky flights. Custom exposes sledder mass, gravity, line friction and camera lerp speed.' },
]

const DIFFICULTIES = {
  Easy:   { sledderMass: 0.7, gravity: 0.22, lineFriction: 0.999, cameraLerp: 0.18 },
  Medium: { sledderMass: 1.0, gravity: 0.28, lineFriction: 0.995, cameraLerp: 0.12 },
  Hard:   { sledderMass: 1.5, gravity: 0.38, lineFriction: 0.985, cameraLerp: 0.06 },
}

const CUSTOM_SCHEMA = {
  sledderMass:  { label: 'Sledder mass ×',  min: 0.5,  max: 2,     step: 0.1,  default: 1.0 },
  gravity:      { label: 'Gravity',         min: 0.10, max: 0.60,  step: 0.02, default: 0.28 },
  lineFriction: { label: 'Line friction',   min: 0.95, max: 1.00,  step: 0.005, default: 0.995 },
  cameraLerp:   { label: 'Camera lerp',     min: 0.02, max: 0.30,  step: 0.02, default: 0.12 },
}

const W = 900
const H = 500
const GRAVITY = 0.28
const DAMPING = 0.998
const FOOT_DIST = 24
const HEAD_DIST = 22
const PARTICLE_R = 6
const LINE_THICKNESS = 3
const TRACK_KEY = 'linerider-track'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// Segment-point closest with param
const segClosest = (x1, y1, x2, y2, px, py) => {
  const dx = x2 - x1, dy = y2 - y1
  const len2 = dx * dx + dy * dy
  const t = len2 > 0 ? clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1) : 0
  const cx = x1 + t * dx, cy = y1 + t * dy
  return { x: cx, y: cy, t, distance: Math.hypot(cx - px, cy - py), nx: (px - cx), ny: (py - cy) }
}

export default function LineRider() {
  const [shellDifficulty, setShellDifficulty] = useState(() => savedDifficulty('line-rider'))
  const [customValues, setCustomValues] = useState(() => savedCustom('line-rider', CUSTOM_SCHEMA))
  const cfg = useMemo(
    () => shellDifficulty === 'Custom' ? customValues : DIFFICULTIES[shellDifficulty] || DIFFICULTIES.Medium,
    [shellDifficulty, customValues],
  )
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const canvasRef = useRef(null)
  const viewRef = useRef(null)
  const drawRef = useRef(null)
  const wide = useWide()
  const stateRef = useRef({
    tool: 'draw', // 'draw' | 'erase' | 'pan'
    panFrom: null,
    tracks: [], // { pts: [{x,y},...], color: '#...' }
    currentStroke: null,
    isDrawing: false,
    mode: 'edit', // 'edit' | 'play'
    sledder: null,
    camera: { x: 0, y: 0, tx: 0, ty: 0 },
    startPt: [120, 100],
    distance: 0,
    maxDistance: 0,
    fx: [],
    reduced: false,
    shake: 0,
  })

  const [status, setStatus] = useState('ready')
  const [paused, setPaused] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [tool, setTool] = useState('draw')
  const [mode, setMode] = useState('edit')
  const [distance, setDistance] = useState(0)
  const [best, setBest] = useState(0)
  const [numLines, setNumLines] = useState(0)
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    if (!saved) return
    const id = setTimeout(() => setSaved(false), 1500)
    return () => clearTimeout(id)
  }, [saved])

  const audioRef = useRef(null)
  const beep = useCallback((f, d, t = 'sine', v = 0.04) => {
    if (!soundOn) return
    try {
      if (!audioRef.current) audioRef.current = new (window.AudioContext || window.webkitAudioContext)()
      const ctx = audioRef.current
      const osc = ctx.createOscillator(); const g = ctx.createGain()
      osc.type = t; osc.frequency.value = f
      g.gain.setValueAtTime(v, ctx.currentTime)
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d)
      osc.connect(g).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + d)
    } catch {}
  }, [soundOn])

  // Load persisted track
  useEffect(() => {
    try {
      const raw = localStorage.getItem(TRACK_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          stateRef.current.tracks = parsed
          setNumLines(parsed.reduce((acc, tr) => acc + Math.max(0, tr.pts.length - 1), 0))
        }
      }
      const b = +(localStorage.getItem('linerider-best') || 0)
      if (b) setBest(b)
    } catch {}
  }, [])

  const saveTrack = useCallback(() => {
    try { localStorage.setItem(TRACK_KEY, JSON.stringify(stateRef.current.tracks)) } catch {}
  }, [])

  const clearTrack = useCallback(() => {
    stateRef.current.tracks = []
    setNumLines(0)
    saveTrack()
  }, [saveTrack])

  const seedTrack = useCallback(() => {
    // Hills all the way down and one gap to jump: it falls a little everywhere,
    // so the rider never gets stuck and the ride has an end.
    const s = stateRef.current
    const slope = (from, to) => ({
      pts: Array.from({ length: Math.round((to - from) / 40) + 1 }, (_, i) => {
        const x = from + i * 40
        return { x, y: Math.round(150 + (x - 100) * 0.3 + 34 * Math.sin((x - 100) / 150)) }
      }),
    })
    s.tracks = [slope(100, 2380), slope(2540, 5220)]
    setNumLines(s.tracks.reduce((acc, tr) => acc + Math.max(0, tr.pts.length - 1), 0))
    saveTrack()
  }, [saveTrack])

  const startPlay = useCallback(() => {
    const s = stateRef.current
    // Build sledder at start point
    const [sx, sy] = s.startPt
    s.sledder = {
      // Feet: two particles connected by rigid distance
      backX: sx, backY: sy, backPx: sx - 2, backPy: sy,
      frontX: sx + FOOT_DIST, frontY: sy, frontPx: sx + FOOT_DIST - 2, frontPy: sy,
      // Head: hangs above midpoint
      headX: sx + FOOT_DIST / 2, headY: sy - HEAD_DIST, headPx: sx + FOOT_DIST / 2 - 1, headPy: sy - HEAD_DIST,
      alive: true,
      armSwing: 0,
    }
    s.mode = 'play'
    s.distance = 0
    s.camera = { x: 0, y: 0, tx: 0, ty: 0 }
    setMode('play')
    setDistance(0)
    setStatus('playing')
  }, [])

  const saveBest = useCallback((d) => setBest((prev) => {
    if (d <= prev) return prev
    try { localStorage.setItem('linerider-best', String(d)) } catch {}
    return d
  }), [])

  const stopPlay = useCallback(() => {
    const s = stateRef.current
    if (s.mode === 'play') saveBest(Math.floor(s.distance))
    s.sledder = null
    s.mode = 'edit'
    s.camera = { x: 0, y: 0, tx: 0, ty: 0 }
    setMode('edit')
    setPaused(false)
    setStatus('ready')
  }, [saveBest])

  const reset = useCallback(() => {
    stopPlay()
  }, [stopPlay])

  // The canvas covers the stage: a bigger window shows more of the valley.
  useEffect(() => {
    const view = viewRef.current = stageCanvas(canvasRef.current, W, H, { box: [40, 0, W - 80, H], redraw: () => drawRef.current?.() })
    return view.stop
  }, [])

  // Input for drawing / erasing
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const s = stateRef.current
    const getPt = (e) => {
      const [x, y] = viewRef.current.at(e)
      return [x + s.camera.x, y + s.camera.y]
    }
    const down = (e) => {
      if (s.mode !== 'edit') return
      e.preventDefault()
      const [x, y] = getPt(e)
      if (s.tool === 'draw') {
        s.currentStroke = { pts: [{ x, y }] }
        s.isDrawing = true
      } else if (s.tool === 'pan') {
        s.panFrom = [x, y]
      } else if (s.tool === 'erase') {
        // Delete the lines that pass near this point
        s.tracks = s.tracks.filter(tr => !tr.pts.some((p, i) => {
          const q = tr.pts[i + 1]
          return q && segClosest(p.x, p.y, q.x, q.y, x, y).distance < 14
        }))
        setNumLines(s.tracks.reduce((acc, tr) => acc + Math.max(0, tr.pts.length - 1), 0))
        saveTrack()
      }
    }
    const move = (e) => {
      if (s.panFrom) {
        e.preventDefault()
        const [x, y] = getPt(e) // the grabbed point stays under the pointer
        s.camera.x += s.panFrom[0] - x; s.camera.y += s.panFrom[1] - y
        return
      }
      if (!s.isDrawing) return
      e.preventDefault()
      const [x, y] = getPt(e)
      const last = s.currentStroke.pts[s.currentStroke.pts.length - 1]
      if (Math.hypot(x - last.x, y - last.y) > 8) {
        s.currentStroke.pts.push({ x, y })
      }
    }
    const up = () => {
      s.panFrom = null
      if (!s.isDrawing) return
      s.isDrawing = false
      if (s.currentStroke && s.currentStroke.pts.length > 1) {
        s.tracks.push(s.currentStroke)
        setNumLines(s.tracks.reduce((acc, tr) => acc + Math.max(0, tr.pts.length - 1), 0))
        saveTrack()
      }
      s.currentStroke = null
    }
    canvas.addEventListener('mousedown', down)
    canvas.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
    canvas.addEventListener('touchstart', down, { passive: false })
    canvas.addEventListener('touchmove', move, { passive: false })
    canvas.addEventListener('touchend', up)
    return () => {
      canvas.removeEventListener('mousedown', down)
      canvas.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
      canvas.removeEventListener('touchstart', down)
      canvas.removeEventListener('touchmove', move)
      canvas.removeEventListener('touchend', up)
    }
  }, [saveTrack])

  useEffect(() => {
    let raf
    const canvas = canvasRef.current
    if (!canvas) return
    const view = viewRef.current
    const ctx = canvas.getContext('2d')
    const s = stateRef.current
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    s.reduced = mq.matches

    const addFx = (x, y, n, color) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = 1 + Math.random() * 3
        s.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 20, color })
      }
    }

    // Constraint solve for sledder
    const solveConstraint = (name, ax, ay, apx, apy, bx, by, bpx, bpy, rest) => {
      // returns [ax,ay,bx,by] enforced
      const dx = bx - ax, dy = by - ay
      const d = Math.hypot(dx, dy) || 0.001
      const diff = (d - rest) / d
      const kx = dx * 0.5 * diff, ky = dy * 0.5 * diff
      return [ax + kx, ay + ky, bx - kx, by - ky]
    }

    // Collide particle with all track segments
    const collideParticle = (px, py, ppx, ppy) => {
      for (const tr of s.tracks) {
        for (let i = 0; i < tr.pts.length - 1; i++) {
          const p1 = tr.pts[i], p2 = tr.pts[i + 1]
          const info = segClosest(p1.x, p1.y, p2.x, p2.y, px, py)
          const R = PARTICLE_R + LINE_THICKNESS
          if (info.distance < R) {
            const nx = info.distance > 0.01 ? info.nx / info.distance : 0
            const ny = info.distance > 0.01 ? info.ny / info.distance : -1
            const pen = R - info.distance
            px += nx * pen
            py += ny * pen
            // Reflect velocity along normal (Verlet: adjust prev)
            const vx = px - ppx, vy = py - ppy
            const vdotn = vx * nx + vy * ny
            if (vdotn < 0) {
              const rest = 0.15
              const tx = vx - vdotn * nx
              const ty = vy - vdotn * ny
              const fric = cfgRef.current.lineFriction ?? 0.995
              const newvx = tx * fric - vdotn * nx * rest
              const newvy = ty * fric - vdotn * ny * rest
              ppx = px - newvx
              ppy = py - newvy
              if (Math.abs(vdotn) > 4 && !s.reduced) {
                s.shake = Math.min(s.shake + 3, 8)
                addFx(px, py, 3, '#fef3c7')
                beep(160 + Math.min(200, -vdotn * 15), 0.06, 'triangle')
              }
            }
          }
        }
      }
      return [px, py, ppx, ppy]
    }

    const step = () => {
      if (s.mode !== 'play' || !s.sledder || !s.sledder.alive) return
      const sd = s.sledder
      // Integrate each particle
      const gravVal = cfgRef.current.gravity ?? GRAVITY
      const massMul = cfgRef.current.sledderMass ?? 1
      const integ = (x, y, px, py, gravity = true) => {
        const vx = (x - px) * DAMPING
        const vy = (y - py) * DAMPING
        const npx = x, npy = y
        let nx = x + vx, ny = y + vy + (gravity ? gravVal * massMul : 0)
        return [nx, ny, npx, npy]
      }
      let [fbx, fby, fbpx, fbpy] = integ(sd.backX, sd.backY, sd.backPx, sd.backPy)
      let [ffx, ffy, ffpx, ffpy] = integ(sd.frontX, sd.frontY, sd.frontPx, sd.frontPy)
      let [fhx, fhy, fhpx, fhpy] = integ(sd.headX, sd.headY, sd.headPx, sd.headPy)

      // Collide
      ;[fbx, fby, fbpx, fbpy] = collideParticle(fbx, fby, fbpx, fbpy)
      ;[ffx, ffy, ffpx, ffpy] = collideParticle(ffx, ffy, ffpx, ffpy)
      ;[fhx, fhy, fhpx, fhpy] = collideParticle(fhx, fhy, fhpx, fhpy)

      // Constraint iterations
      for (let iter = 0; iter < 5; iter++) {
        // Feet rigid distance
        ;[fbx, fby, ffx, ffy] = solveConstraint('feet', fbx, fby, fbpx, fbpy, ffx, ffy, ffpx, ffpy, FOOT_DIST)
        // Head to midpoint
        const mx = (fbx + ffx) / 2, my = (fby + ffy) / 2
        const dx = fhx - mx, dy = fhy - my
        const d = Math.hypot(dx, dy) || 0.001
        const diff = (d - HEAD_DIST) / d * 0.5
        fhx -= dx * diff
        fhy -= dy * diff
      }

      sd.backX = fbx; sd.backY = fby; sd.backPx = fbpx; sd.backPy = fbpy
      sd.frontX = ffx; sd.frontY = ffy; sd.frontPx = ffpx; sd.frontPy = ffpy
      sd.headX = fhx; sd.headY = fhy; sd.headPx = fhpx; sd.headPy = fhpy
      sd.armSwing += 0.15

      // Distance tracker
      const cx = (fbx + ffx) / 2
      s.distance = Math.max(s.distance, cx - s.startPt[0])
      setDistance(Math.floor(s.distance))

      // Camera follow (smooth)
      s.camera.tx = cx - W / 2
      s.camera.ty = ((fby + ffy) / 2) - H / 2
      s.camera.x += (s.camera.tx - s.camera.x) * (cfgRef.current.cameraLerp ?? 0.08)
      s.camera.y += (s.camera.ty - s.camera.y) * (cfgRef.current.cameraLerp ?? 0.08)
      // Clamp camera y (don't go too far up above 0)
      if (s.camera.y < -300) s.camera.y = -300

      // Death: falls too far down or head slams too hard
      if (fby > 2000) {
        sd.alive = false
        beep(110, 0.4, 'sawtooth', 0.05)
        setStatus('over')
        saveBest(Math.floor(s.distance))
      }

      // Fx
      s.fx = s.fx.filter(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.2; p.life--
        return p.life > 0
      })
      if (s.shake > 0) s.shake *= 0.86
    }

    const draw = () => {
      const time = s.reduced ? 0 : performance.now() / 1000
      view.stamp(ctx, 'sky', '', (g) => paintSky(g, view))
      drawValley(ctx, view, s.camera, time)

      ctx.save()
      ctx.translate(-s.camera.x, -s.camera.y)
      if (s.shake > 0.5 && !s.reduced) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake)
      drawFlag(ctx, ...s.startPt, time)
      drawTracks(ctx, s.tracks, s.currentStroke)
      if (s.sledder) drawRider(ctx, s.sledder, FOOT_DIST)
      ctx.fillStyle = '#ffffff'
      s.fx.forEach(p => {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 20))
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill()
      })
      ctx.globalAlpha = 1
      ctx.restore()
    }

    drawRef.current = draw
    const steps = fixedSteps()
    const loop = (now) => {
      for (let n = steps(now); n > 0; n--) if (!paused && status === 'playing') step()
      draw()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [paused, status, best, saveBest, beep])

  const pickTool = (next) => { stateRef.current.tool = next; setTool(next) }
  const editing = mode === 'edit'
  const tools = (
    <>
      <ToolList
        label="Drawing tools" cols={3}
        items={[['draw', 'Draw', Pencil], ['erase', 'Erase', Eraser], ['pan', 'Move', Move]].map(([id, name, Icon]) => (
          { id, name, art: <Icon size={18} aria-hidden="true" />, on: tool === id, disabled: !editing, onPick: () => pickTool(id) }
        ))}
      />
      <div className="game-tools" style={{ '--cols': 1 }}>
        {editing ? <Button variant="primary" icon={<Play size={16} aria-hidden="true" />} onClick={startPlay}>{wide ? 'Send the rider' : 'Ride'}</Button> : <Button variant="danger" onClick={stopPlay}>Stop</Button>}
      </div>
      <div className="game-tools" data-pairs style={{ '--cols': 3 }}>
        <Button onClick={clearTrack} disabled={!editing}>Clear</Button>
        <Button onClick={seedTrack} disabled={!editing}>Demo</Button>
        <Button onClick={() => { saveTrack(); setSaved(true) }} disabled={!editing}>{saved ? 'Saved' : 'Save'}</Button>
      </div>
    </>
  )

  return (
    <GameShell
      title="Line Rider"
      category="Physics"
      score={distance}
      best={best}
      status={paused ? 'paused' : status}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn(v => !v)}
      onPause={() => { if (status === 'playing') setPaused(p => !p) }}
      onRestart={reset}
      extraStats={
        <>
        <div className="flex flex-col items-start">
          <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Mode</span>
          <span className="text-sm font-bold text-emerald-300">{mode === 'edit' ? 'Drawing' : 'Riding'}</span>
        </div>
        <div className="flex flex-col items-start">
          <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Lines</span>
          <span className="text-xl sm:text-2xl font-bold tabular-nums text-sky-300">{numLines}</span>
        </div>
        </>
      }
      controls={[
        { key: 'Draw', label: 'Drag to sketch a line' },
        { key: 'Erase', label: 'Touch a line to remove it' },
        { key: 'Space', label: 'Send or stop the rider' },
      ]}
      rules={RULES}
      difficulty={shellDifficulty}
      onDifficultyChange={setShellDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      footer={wide && <div className="tool-group">{tools}</div>}
      overlay={status === 'over' ? (
        <GameOverlay title="The sledder fell" stats={[['Distance', distance.toLocaleString()], ['Best', best.toLocaleString()]]} action="Back to drawing" onAction={reset} />
      ) : null}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board">
          <canvas
            ref={canvasRef}
            style={{ ...fillStage, cursor: editing ? { draw: 'crosshair', erase: 'not-allowed', pan: 'grab' }[tool] : 'default' }}
          />
          {!numLines && editing && <p className="board-note">Draw a slope that starts below the flag, then send the rider</p>}
        </div>
        {!wide && <div className="tool-dock">{tools}</div>}
      </div>
    </GameShell>
  )
}
