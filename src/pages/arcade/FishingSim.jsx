// FishingSim.jsx — Side-view fishing simulation
//
// Sim game #5 of 5. Four-phase gameplay:
//
//   1. AIM   → hold-click to charge a power meter (0..1); release to cast.
//              Power maps to depth; deeper = rarer species.
//   2. WAIT  → lure sits at chosen depth. Fish approach from random sides
//              at species-specific speeds. If any fish's nose touches the
//              lure and lingers > 400ms, it commits to biting.
//   3. HOOK  → 500ms window to react — click "SET" once the "!" indicator
//              appears. Missing scares the fish off; too early wastes cast.
//   4. REEL  → alternating left/right click drags reel the fish in while
//              managing line tension. Too much tension → line snaps;
//              too little → fish gets slack and escapes.
//
// Fish species (10): tiered by depth zone. XP unlocks deeper zones and
// higher-tier lures (baitLevel gates which species will bite).
//
// Encyclopedia:
//   Each caught species is recorded: count, heaviest weight and zone. The
//   catch book over the sea shows them, and dark shapes for the others.
//
// Rendering:
//   One canvas over the whole stage (stageCanvas), drawn in the units of the
//   900 x 560 world. fishing-sim/art.js paints the sea once per size and set
//   of open waters; boat, line, lure and fish are drawn on it every frame.

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, X } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import ToolList, { ToolArt } from '../../components/arcade/ToolList'
import stageCanvas, { fillStage } from '../../components/arcade/stageCanvas'
import useGameKeys from '../../components/arcade/useGameKeys'
import useWide from '../../components/arcade/useWide'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { Button } from '../../components/ui'
import { getSfx } from '../../components/arcade/sfx'
import useSound from '../../components/arcade/useSound'
import { drawBoat, drawFish, drawLure, drawSurface, fishView, paintSea } from './fishing-sim/art'
import './fishing-sim/fishing.css'

const RULES = [
  { heading: 'Goal', body: 'Catch fish, level up your lure tier, unlock deeper zones, catalog rare species. There\'s no fixed win state — best score is total XP accumulated.' },
  { heading: 'The four phases', body: '1) AIM — hold anywhere on the water: a marker runs down to show how deep the lure will go. Release to cast.\n2) WAIT — the lure sits at your chosen depth while fish approach. When a fish\'s nose touches the lure and lingers >400 ms, it commits to biting.\n3) HOOK — a "!" indicator appears; you have 500 ms to set the hook. Miss and the fish escapes.\n4) REEL — alternate left / right clicks to drag the fish in while managing line tension.' },
  { heading: 'Tension physics', body: 'The fish pulls, so tension keeps rising by itself. A click on the right side reels in and eases the line a little; the wrong side adds 15%. At 100% the line snaps. Under 5% it goes slack and the fish escapes, unless it is within 30 m. The number is green from 15% to 80%.' },
  { heading: 'Fish species', body: 'Ten species across four depth zones:\nShallow — Minnow, Perch.\nMid — Bass, Trout, Catfish.\nDeep — Tuna, Swordfish, Grouper, Shark.\nAbyss — Anglerfish (very rare).\nEach species has its own speed, weight range, XP value, and required bait level.' },
  { heading: 'Lures & unlocks', body: 'Basic (default), Spinner (100 XP), Jig (400 XP), Deep-Sea (1200 XP). Fish bite faster on higher lures (after about 1.3 s with Basic, half that with Deep-Sea), and higher lures unlock higher bait tiers — some species will only bite on tier-3+ lures.' },
  { heading: 'Encyclopedia', body: 'Every species you catch is recorded with its count and heaviest weight. The others stay dark shapes until you catch one. Open it with "Catch book".' },
  { heading: 'Difficulty', body: 'Easy = casts reach full depth, a forgiving line, and rare fish twice as often. Hard = casts reach 70% of the depth, a weaker line, rare fish half as often, and only the five species of the Shallow and Mid zones. Custom exposes cast power ceiling, line strength, fish variety, and rare-fish frequency.' },
]

const DIFFICULTIES = {
  Easy:   { castCeiling: 1.0, lineStrength: 1.4, fishVariety: 10, rareFishRate: 2.0 },
  Medium: { castCeiling: 0.96, lineStrength: 1.0, fishVariety: 10, rareFishRate: 1.0 },
  Hard:   { castCeiling: 0.7, lineStrength: 0.7, fishVariety: 5,  rareFishRate: 0.5 },
}

const CUSTOM_SCHEMA = {
  castCeiling:  { label: 'Cast power ceiling', min: 0.4, max: 1.0, step: 0.05, default: 0.9 },
  lineStrength: { label: 'Line strength',      min: 0.5, max: 2.0, step: 0.1, default: 1.0 },
  fishVariety:  { label: 'Fish variety',       min: 3,   max: 10,  step: 1,  default: 10 },
  rareFishRate: { label: 'Rare-fish frequency', min: 0.1, max: 3.0, step: 0.1, default: 1.0 },
}

const WATER_TOP = 0.22             // fraction of canvas occupied by sky
const CANVAS_W = 900
const CANVAS_H = 560

// ── Species ──
const SPECIES = [
  { id: 'minnow',    name: 'Minnow',      zone: 'shallow', speed: 60, weight: [0.05, 0.2], xp: 5,  bait: 1, colour: '#a5b4fc' },
  { id: 'perch',     name: 'Perch',       zone: 'shallow', speed: 45, weight: [0.4, 1.2],  xp: 12, bait: 1, colour: '#fbbf24' },
  { id: 'bass',      name: 'Bass',        zone: 'mid',     speed: 35, weight: [1.5, 4.2],  xp: 25, bait: 2, colour: '#34d399' },
  { id: 'trout',     name: 'Trout',       zone: 'mid',     speed: 55, weight: [1.0, 3.5],  xp: 22, bait: 2, colour: '#fb7185' },
  { id: 'catfish',   name: 'Catfish',     zone: 'mid',     speed: 25, weight: [4.0, 12],   xp: 40, bait: 2, colour: '#a78bfa' },
  { id: 'tuna',      name: 'Tuna',        zone: 'deep',    speed: 70, weight: [20, 80],    xp: 80, bait: 3, colour: '#22d3ee' },
  { id: 'swordfish', name: 'Swordfish',   zone: 'deep',    speed: 90, weight: [60, 180],   xp: 120,bait: 3, colour: '#e5e7eb' },
  { id: 'grouper',   name: 'Grouper',     zone: 'deep',    speed: 30, weight: [30, 100],   xp: 95, bait: 3, colour: '#d97706' },
  { id: 'shark',     name: 'Shark',       zone: 'deep',    speed: 60, weight: [80, 400],   xp: 200,bait: 4, colour: '#94a3b8' },
  { id: 'anglerfish',name: 'Anglerfish',  zone: 'abyss',   speed: 20, weight: [3, 8],      xp: 300,bait: 4, colour: '#e879f9' },
]
const SPECIES_BY_ID = SPECIES.reduce((m, s) => { m[s.id] = s; return m }, {})

// ── Zones ── (depth ranges 0..1 of the water portion of canvas)
const ZONES = [
  { id: 'shallow', name: 'Shallow',    min: 0.00, max: 0.30 },
  { id: 'mid',     name: 'Mid Water',  min: 0.30, max: 0.60 },
  { id: 'deep',    name: 'Deep Sea',   min: 0.60, max: 0.90 },
  { id: 'abyss',   name: 'Abyss',      min: 0.90, max: 1.00 },
]

// ── Lures ──
const LURES = [
  { id: 'basic',   name: 'Basic',   baitLevel: 1, xpUnlock: 0,   attraction: 1.0 },
  { id: 'spinner', name: 'Spinner', baitLevel: 2, xpUnlock: 100, attraction: 1.3 },
  { id: 'jig',     name: 'Jig',     baitLevel: 3, xpUnlock: 400, attraction: 1.6 },
  { id: 'deep',    name: 'Deep-Sea',baitLevel: 4, xpUnlock: 1200,attraction: 2.0 },
]

// XP → zone unlocks
const ZONE_UNLOCKS = { shallow: 0, mid: 80, deep: 300, abyss: 900 }

const PHASE = { AIM: 'aim', WAIT: 'wait', HOOK: 'hook', REEL: 'reel', DONE: 'done' }

const STORAGE_KEY = 'sid-fishing-sim-v1'

function randBetween(a, b) { return a + Math.random() * (b - a) }
function fmtWeight(kg) {
  if (kg < 1) return `${(kg * 1000).toFixed(0)}g`
  return `${kg.toFixed(1)}kg`
}

function initialSave() {
  return { xp: 0, casts: 0, encyclopedia: {}, lure: 'basic' }
}
function loadSave() {
  try { return { ...initialSave(), ...(JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')) } }
  catch { return initialSave() }
}

export default function FishingSim() {
  const canvasRef = useRef(null)
  const viewRef   = useRef(null)
  const sceneRef  = useRef(null)      // what the picture shows, for the draw loop
  const wide      = useWide()
  const [book, setBook] = useState(false)

  // Persistent progression.
  const boot = useMemo(() => loadSave(), [])
  const [xp, setXp]                   = useState(boot.xp || 0)
  const [casts, setCasts]             = useState(boot.casts || 0)
  const [encyclopedia, setEnc]        = useState(boot.encyclopedia || {})
  const [selectedLure, setLure]       = useState(boot.lure || 'basic')

  // Runtime.
  const [phase, setPhase]             = useState(PHASE.AIM)
  const [charging, setCharging]       = useState(false)
  const [power, setPower]             = useState(0)          // 0..1 while charging
  const [castPower, setCastPower]     = useState(0)          // fixed after cast
  const [lureDepth, setLureDepth]     = useState(0)
  const [lureX, setLureX]             = useState(300)
  const [fish, setFish]               = useState([])         // active fish array
  const [biterId, setBiterId]         = useState(null)       // id of committed biter
  const [biteAt, setBiteAt]           = useState(0)          // ts of bite window start
  const [reel, setReel]               = useState({ line: 100, tension: 0.4, distance: 100 }) // fish-side vs lure-side
  const [reelDir, setReelDir]         = useState('L')        // 'L' | 'R' alternation
  const [lastCatch, setLastCatch]     = useState(null)
  const [flash, setFlash]             = useState(null)
  const [soundOn, toggleSound] = useSound()
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('fishing-sim'))
  const [customValues, setCustomValues] = useState(() => savedCustom('fishing-sim', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const sfx = useMemo(() => getSfx(), [])

  // Persist.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ xp, casts, encyclopedia, lure: selectedLure }))
    } catch { /* quota */ }
  }, [xp, casts, encyclopedia, selectedLure])

  // Derived: which zones are unlocked?
  const unlockedZones = useMemo(() => ZONES.filter(z => xp >= (ZONE_UNLOCKS[z.id] ?? 0)), [xp])
  const lureObj = useMemo(() => LURES.find(l => l.id === selectedLure) || LURES[0], [selectedLure])

  // Which zone is the lure currently in? (based on lureDepth 0..1)
  const currentZone = useMemo(() => {
    for (const z of ZONES) if (lureDepth >= z.min && lureDepth < z.max) return z
    return ZONES[ZONES.length - 1]
  }, [lureDepth])

  const zoneUnlocked = useMemo(
    () => unlockedZones.some(z => z.id === currentZone.id),
    [unlockedZones, currentZone]
  )

  const showFlash = (text, kind = 'ok') => {
    setFlash({ text, kind, ts: Date.now() })
    setTimeout(() => setFlash(f => f && f.text === text ? null : f), 1500)
  }

  // ── Charge power meter while mouse held during AIM ──
  useEffect(() => {
    if (!charging || phase !== PHASE.AIM) return
    let raf = 0
    let last = performance.now()
    let dir = 1
    const loop = (t) => {
      const dt = (t - last) / 1000
      last = t
      const ceiling = Math.min(1, cfgRef.current?.castCeiling ?? 1)
      setPower(p => {
        let np = p + dir * dt * 0.9
        if (np > ceiling) { np = ceiling; dir = -1 }
        else if (np < 0) { np = 0; dir = 1 }
        return np
      })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [charging, phase])

  // ── After cast: sink lure to target depth, spawn fish ──
  useEffect(() => {
    if (phase !== PHASE.WAIT) return
    let raf = 0
    let last = performance.now()
    let sinkComplete = false
    const target = castPower
    const spawnFish = () => {
      const varietyCap = cfgRef.current.fishVariety
      const availableSpecies = SPECIES.slice(0, varietyCap)
      const zoneFish = availableSpecies.filter(s => {
        const zone = ZONES.find(z => z.id === s.zone)
        return zone && target >= zone.min && target <= zone.max && s.bait <= lureObj.baitLevel
      })
      if (!zoneFish.length) return
      // The most valuable fish of a zone is its rare one; the difficulty scales
      // how often it shows.
      const top = Math.max(...zoneFish.map((s) => s.xp))
      const weightOf = (s) => (zoneFish.length > 1 && s.xp === top ? 0.4 * cfgRef.current.rareFishRate : 1)
      let roll = Math.random() * zoneFish.reduce((n, s) => n + weightOf(s), 0)
      const sp = zoneFish.find((s) => (roll -= weightOf(s)) < 0) || zoneFish[0]
      const fromLeft = Math.random() < 0.5
      setFish(f => [
        ...f,
        {
          id: Math.random(),
          species: sp.id,
          x: fromLeft ? -40 : CANVAS_W + 40,
          y: WATER_TOP + (1 - WATER_TOP) * (target + randBetween(-0.03, 0.03)),
          vx: (fromLeft ? 1 : -1) * (sp.speed * (0.8 + Math.random() * 0.5)),
          interest: 0,
          weight: randBetween(sp.weight[0], sp.weight[1]),
          size: 22 + sp.weight[1] > 100 ? 42 : 22 + Math.min(28, sp.weight[1] * 1.5),
        },
      ])
    }
    let spawnTimer = 0
    const loop = (t) => {
      const dt = (t - last) / 1000
      last = t

      // Sink phase
      setLureDepth(d => {
        if (sinkComplete) return d
        const next = d + dt * 0.35
        if (next >= target) { sinkComplete = true; return target }
        return next
      })

      // Fish spawn (0.8..2.4s intervals)
      spawnTimer -= dt
      if (spawnTimer <= 0 && sinkComplete && zoneUnlocked && fish.length < 6) {
        spawnFish()
        spawnTimer = 0.8 + Math.random() * 1.6
      }

      // Move + interest logic
      setFish(prev => {
        const nextFish = []
        for (const f of prev) {
          let nx = f.x + f.vx * dt
          const dxToLure = lureX - nx
          const dyToLure = (WATER_TOP + (1 - WATER_TOP) * target) - f.y
          const dist = Math.hypot(dxToLure, dyToLure * CANVAS_H)
          // Attract towards lure when nearby
          let interest = f.interest
          const sp = SPECIES_BY_ID[f.species]
          if (dist < 120 && sp.bait <= lureObj.baitLevel) {
            interest += dt * lureObj.attraction * 0.7
            // Steer x towards lure
            const wanted = Math.sign(dxToLure) * sp.speed
            const blend = 0.05
            const nvx = f.vx * (1 - blend) + wanted * blend
            const closeEnough = dist < 22
            if (closeEnough && interest > 0.9 && !biterId) {
              setBiterId(f.id)
              setBiteAt(performance.now())
              setPhase(PHASE.HOOK)
              sfx.pop()
            }
            nextFish.push({ ...f, x: nx, vx: nvx, interest })
          } else {
            // Cruise past
            if (nx < -60 || nx > CANVAS_W + 60) continue
            nextFish.push({ ...f, x: nx, interest: Math.max(0, interest - dt * 0.2) })
          }
        }
        return nextFish
      })

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase, castPower, lureObj, biterId, zoneUnlocked, lureX, fish.length, sfx])

  // ── HOOK phase: 500ms react window ──
  useEffect(() => {
    if (phase !== PHASE.HOOK) return
    const timer = setTimeout(() => {
      // Missed the window — fish flees.
      showFlash('Missed — the fish got away.', 'err')
      setBiterId(null)
      setFish(f => f.filter(x => x.id !== biterId))
      setPhase(PHASE.AIM)
      setLureDepth(0)
      setPower(0)
      setCastPower(0)
      sfx.death()
    }, 500)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, biterId, sfx])

  // ── REEL phase: tension drifts up, alternating clicks reel it in ──
  useEffect(() => {
    if (phase !== PHASE.REEL) return
    let raf = 0
    let last = performance.now()
    const loop = (t) => {
      const dt = (t - last) / 1000
      last = t
      setReel(r => {
        // Tension drifts up over time (fish fights).
        const biter = fish.find(f => f.id === biterId)
        const fightMult = Math.min(2.2, 0.5 + (biter?.weight || 1) / 25)
        const tension = Math.max(0, r.tension + dt * 0.35 * fightMult / cfgRef.current.lineStrength)
        if (tension > 1) {
          // Line snapped.
          showFlash('Line snapped!', 'err')
          setBiterId(null)
          setFish([])
          setPhase(PHASE.AIM)
          setLureDepth(0)
          setPower(0)
          setCastPower(0)
          sfx.death()
          return { line: 100, tension: 0.4, distance: 100 }
        }
        if (tension < 0.05 && r.distance > 30) {
          // Slack — fish escapes.
          showFlash('Fish escaped — line went slack.', 'err')
          setBiterId(null)
          setFish([])
          setPhase(PHASE.AIM)
          setLureDepth(0)
          setPower(0)
          setCastPower(0)
          sfx.death()
          return { line: 100, tension: 0.4, distance: 100 }
        }
        return { ...r, tension }
      })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, biterId, fish, sfx])

  // The picture: one loop for all phases, from the newest state.
  sceneRef.current = { phase, charging, power, lureDepth, lureX, fish, biterId, unlockedZones, reel, lure: selectedLure }
  useEffect(() => {
    const canvas = canvasRef.current, ctx = canvas.getContext('2d')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const draw = () => renderScene(ctx, viewRef.current, sceneRef.current, calm ? 0 : performance.now() / 1000)
    // The lure drops near the middle, so an upright phone shows the middle.
    viewRef.current = stageCanvas(canvas, CANVAS_W, CANVAS_H, { box: [250, 0, 400, 612], up: 0, redraw: draw })
    const loop = () => { draw(); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); viewRef.current.stop() }
  }, [])

  // ── Actions ──
  const cast = useCallback(() => {
    if (phase !== PHASE.AIM) return
    setCastPower(power)
    setLureDepth(0)
    setLureX(CANVAS_W * 0.4 + Math.random() * CANVAS_W * 0.2)   // slight variance
    setFish([])
    setBiterId(null)
    setPhase(PHASE.WAIT)
    setCasts(c => c + 1)
    sfx.thrust()
    showFlash(`Cast to ${Math.round(power * 100)}% depth`, 'ok')
  }, [phase, power, sfx])

  const setHook = useCallback(() => {
    if (phase !== PHASE.HOOK) return
    const dt = performance.now() - biteAt
    if (dt < 500) {
      // Success — enter reel phase.
      setPhase(PHASE.REEL)
      setReel({ line: 100, tension: 0.45, distance: 100 })
      setReelDir('L')
      sfx.chirp()
      showFlash('Hooked! Reel it in.', 'ok')
    }
  }, [phase, biteAt, sfx])

  const doReel = useCallback((dir) => {
    if (phase !== PHASE.REEL) return
    if (dir !== reelDir) {
      // Wrong direction — tension spikes.
      setReel(r => ({ ...r, tension: Math.min(1, r.tension + 0.15) }))
      sfx.hit()
      return
    }
    // Correct alternation — reel distance closer.
    setReel(r => ({
      ...r,
      distance: Math.max(0, r.distance - 8),
      tension: Math.max(0, r.tension - 0.06),
    }))
    setReelDir(d => (d === 'L' ? 'R' : 'L'))
    sfx.pop()
    // Check win.
    const nextDistance = Math.max(0, reel.distance - 8)
    if (nextDistance <= 0) {
      // Catch!
      const biter = fish.find(f => f.id === biterId)
      if (biter) {
        const sp = SPECIES_BY_ID[biter.species]
        setXp(x => x + sp.xp)
        setEnc(e => {
          const rec = e[biter.species] || { count: 0, best: 0, zone: sp.zone }
          return {
            ...e,
            [biter.species]: {
              count: rec.count + 1,
              best: Math.max(rec.best, biter.weight),
              zone: sp.zone,
            },
          }
        })
        setLastCatch({ ...biter, sp })
        sfx.win()
        showFlash(`Caught ${sp.name}! +${sp.xp} XP`, 'ok')
      }
      setBiterId(null)
      setFish([])
      setPhase(PHASE.DONE)
      setTimeout(() => {
        setPhase(PHASE.AIM)
        setLureDepth(0)
        setPower(0)
        setCastPower(0)
        setLastCatch(null)
      }, 2000)
    }
  }, [phase, reelDir, reel.distance, fish, biterId, sfx])

  // A cast into a locked zone, or with too basic a lure, never gets a bite.
  const biting = zoneUnlocked && SPECIES.slice(0, cfg.fishVariety).some((s) => s.zone === currentZone.id && s.bait <= lureObj.baitLevel)
  const reelBack = () => {
    setPhase(PHASE.AIM)
    setFish([]); setBiterId(null)
    setLureDepth(0); setPower(0); setCastPower(0)
  }

  useGameKeys((k, e) => {
    if (book) { if (k === 'escape') setBook(false); return }
    if (k === ' ') {
      e.preventDefault()
      if (phase === PHASE.HOOK) setHook()
      else if (phase === PHASE.AIM && charging) onCanvasUp()
      else if (phase === PHASE.AIM) { setCharging(true); setPower(0) }
    } else if (phase === PHASE.REEL && (k === 'arrowleft' || k === 'a')) doReel('L')
    else if (phase === PHASE.REEL && (k === 'arrowright' || k === 'd')) doReel('R')
  })

  // ── Input on the game canvas ──
  const onCanvasDown = (e) => {
    e.preventDefault()
    if (phase === PHASE.AIM) {
      setCharging(true)
      setPower(0)
    } else if (phase === PHASE.HOOK) {
      setHook()
    } else if (phase === PHASE.REEL) {
      // Left half of canvas = L, right half = R.
      const rect = e.currentTarget.getBoundingClientRect()
      const cx = e.clientX - rect.left
      doReel(cx < rect.width / 2 ? 'L' : 'R')
    }
  }
  const onCanvasUp = () => {
    if (phase === PHASE.AIM && charging) {
      setCharging(false)
      cast()
    }
  }

  const resetProgress = () => {
    if (!confirm('Reset XP, casts, and encyclopedia?')) return
    localStorage.removeItem(STORAGE_KEY)
    setXp(0); setCasts(0); setEnc({}); setLure('basic')
    setPhase(PHASE.AIM); setPower(0); setCastPower(0); setLureDepth(0); setFish([])
  }

  const caught = Object.keys(encyclopedia).length
  const lures = (
    <ToolList
      label="Lures" cols={5}
      items={[
        ...LURES.map((l) => ({
          id: l.id, name: l.name, art: <LureArt id={l.id} />,
          note: xp >= l.xpUnlock ? `Tier ${l.baitLevel}, attraction ×${l.attraction.toFixed(1)}` : `Tier ${l.baitLevel}`,
          price: xp >= l.xpUnlock ? null : `${l.xpUnlock} XP`,
          disabled: xp < l.xpUnlock, on: selectedLure === l.id, onPick: () => setLure(l.id),
        })),
        ...(wide ? [] : [{ id: 'book', name: 'Catches', art: <BookOpen size={22} aria-hidden="true" />, badge: caught, onPick: () => setBook(true) }]),
      ]}
    />
  )
  const say = phase === PHASE.AIM ? (charging ? `${Math.round(power * 100)} m deep. Let go to cast` : 'Hold anywhere on the water, let go to cast')
    : phase !== PHASE.WAIT ? null
      : biting ? 'Fish come to the lure. Wait for the strike'
        : !zoneUnlocked ? `Nothing bites here yet: ${currentZone.name} opens at ${ZONE_UNLOCKS[currentZone.id]} XP`
          : 'Nothing here takes this lure. Try a better lure or another depth'

  return (
    <GameShell
      title="Fishing Sim"
      goal="Cast, hook and reel in. Fill the catch book."
      category="Sim"
      score={xp}
      best={caught}
      scoreLabel="XP"
      bestLabel="Species"
      trackBest={false}
      levelLabel="Waters open"
      level={`${unlockedZones.length} of ${ZONES.length}`}
      status="playing"
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={resetProgress}
      onModeRestart={reelBack}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: 'Hold',    label: 'Charge cast power (or Space)' },
        { key: 'Release', label: 'Cast the lure (or Space again)' },
        { key: 'Click',   label: 'Set the hook within 500 ms of a bite (or Space)' },
        { key: '← / →',   label: 'Alternate to reel in' },
      ]}
      footer={wide && (
        <div className="tool-group">
          {lures}
          <div className="fs-zones" role="group" aria-label="Waters">
            {ZONES.map((z, i) => {
              const from = ZONE_UNLOCKS[z.id], before = ZONE_UNLOCKS[ZONES[i - 1]?.id] ?? 0
              const done = xp >= from ? 1 : Math.max(0, (xp - before) / (from - before))
              return <span key={z.id} style={{ '--done': `${done * 100}%` }}>{done === 1 ? z.name : `${from} XP`}</span>
            })}
          </div>
          <div className="game-tools" style={{ '--cols': 1 }}>
            <Button icon={<BookOpen size={17} aria-hidden="true" />} onClick={() => setBook(true)}>Catch book, {caught} of {SPECIES.length}</Button>
          </div>
        </div>
      )}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board">
          <div className="fs-sea select-none">
            <canvas
              ref={canvasRef}
              aria-label="The sea"
              onPointerDown={onCanvasDown}
              onPointerUp={onCanvasUp}
              onPointerLeave={onCanvasUp}
              onPointerCancel={onCanvasUp}
              style={{ ...fillStage, cursor: 'pointer' }}
            />
            {flash && !lastCatch && <p className="board-note fs-flash" data-kind={flash.kind} role="status">{flash.text}</p>}
            <div className="fs-now">
              {say && <p className="fs-say">{say}</p>}
              {phase === PHASE.WAIT && <Button size="large" onClick={reelBack}>Reel in</Button>}
              {phase === PHASE.HOOK && <Button variant="bare" className="fs-strike" onClick={setHook}>Set the hook</Button>}
              {phase === PHASE.REEL && (
                <div className="fs-reel">
                  <Button variant="bare" className="fs-pull" data-now={reelDir === 'L' || undefined} aria-label="Reel left" onClick={() => doReel('L')}><ArrowLeft size={34} aria-hidden="true" /></Button>
                  <div className="fs-line">
                    <div><span>Line tension</span><b>{(reel.tension * 100).toFixed(0)}%</b></div>
                    <div className="fs-bar"><span style={{ width: `${reel.tension * 100}%`, background: reel.tension > 0.8 ? '#ff5d6c' : reel.tension < 0.15 ? '#ffc857' : '#4fe0a0' }} /></div>
                    <div><span>To the boat</span><b>{reel.distance.toFixed(0)} m</b></div>
                    <div className="fs-bar"><span style={{ width: `${100 - reel.distance}%`, background: '#58c8ff' }} /></div>
                  </div>
                  <Button variant="bare" className="fs-pull" data-now={reelDir === 'R' || undefined} aria-label="Reel right" onClick={() => doReel('R')}><ArrowRight size={34} aria-hidden="true" /></Button>
                </div>
              )}
            </div>
            {lastCatch && (
              <div className="fs-catch" role="status">
                <FishPicture id={lastCatch.sp.id} colour={lastCatch.sp.colour} width={260} />
                <h2>{lastCatch.sp.name}</h2>
                <p>{fmtWeight(lastCatch.weight)}, +{lastCatch.sp.xp} XP</p>
              </div>
            )}
            {book && (
              <section className="fs-book" aria-label="Catch book">
                <header>
                  <h2>Catch book</h2>
                  <span className="ml-auto text-sm text-white/75">{casts} {casts === 1 ? 'cast' : 'casts'}, {caught} of {SPECIES.length} kinds</span>
                  <Button autoFocus aria-label="Close the catch book" icon={<X size={18} aria-hidden="true" />} onClick={() => setBook(false)} />
                </header>
                <div className="fs-cards">
                  {SPECIES.map((s) => {
                    const rec = encyclopedia[s.id]
                    return (
                      <div key={s.id} className="fs-card" data-new={rec ? undefined : ''}>
                        <FishPicture id={s.id} colour={s.colour} width={118} />
                        <b>{rec ? s.name : 'Not caught yet'}</b>
                        <span>{rec ? `${rec.count} caught, best ${fmtWeight(rec.best)}` : ZONES.find((z) => z.id === s.zone).name}</span>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
        {!wide && <div className="tool-dock">{lures}</div>}
      </div>
    </GameShell>
  )
}

const LureArt = memo(function LureArt({ id }) {
  const draw = useCallback((ctx) => drawLure(ctx, id, 0, -3), [id])
  return <ToolArt draw={draw} view={34} />
})

// A fish for the catch and the book, all of it in `width` pixels.
const FishPicture = memo(function FishPicture({ id, colour, width }) {
  const draw = useCallback((ctx) => drawFish(ctx, id, colour), [id, colour])
  return <span className="fs-fish" style={{ height: width * 0.62 }}><ToolArt draw={draw} view={fishView(id) * 1.06} size={width} /></span>
})

// One picture of the sea, in the units of the world.
function renderScene(ctx, view, { phase, charging, power, lureDepth, lureX, fish, biterId, unlockedZones, reel, lure }, time) {
  const top = CANVAS_H * WATER_TOP, deep = CANVAS_H - top, dot = view.dot
  view.stamp(ctx, 'sea', unlockedZones.length, (g) => paintSea(g, view, top, CANVAS_H, ZONES.map((z, i) => ({
    name: z.name, xp: ZONE_UNLOCKS[z.id], y: top + deep * z.min, end: top + deep * z.max, last: i === ZONES.length - 1, open: unlockedZones.includes(z),
  }))))
  drawSurface(ctx, view, top, time)

  const reeling = phase === PHASE.REEL, out = phase === PHASE.WAIT || phase === PHASE.HOOK || reeling
  const boat = Math.max(view.left + 72, 90)
  const [tipX, tipY] = drawBoat(ctx, boat, top - 2, time, reeling ? reel.tension : charging ? power * 0.6 : 0)

  // While a fish is on, the lure comes up to the boat with it.
  const home = reeling ? 1 - reel.distance / 100 : 0, fight = reeling ? Math.sin(time * 9) * 7 * (1 - home) : 0
  const lx = lureX + (boat + 74 - lureX) * home + fight, ly = top + deep * lureDepth + (top + 34 - top - deep * lureDepth) * home
  ctx.strokeStyle = 'rgba(244,248,255,0.85)'
  ctx.lineWidth = Math.max(1.2, 1.2 * dot)
  ctx.beginPath()
  ctx.moveTo(tipX, tipY)
  if (out) ctx.quadraticCurveTo(reeling ? (tipX + lx) / 2 : lx - (lx - tipX) * 0.18, reeling ? (tipY + ly) / 2 + 30 * (1 - reel.tension) : tipY + 14, lx, ly - 8)
  else ctx.lineTo(tipX + 3, tipY + 24)
  ctx.stroke()
  drawLure(ctx, lure, out ? lx : tipX + 3, out ? ly : tipY + 32, out ? 1.25 : 0.9)

  const mark = (text, x, y, size, color) => {
    ctx.font = `800 ${size}px Poppins, sans-serif`
    ctx.textAlign = 'center'
    ctx.lineJoin = 'round'
    ctx.lineWidth = size * 0.22
    ctx.strokeStyle = 'rgba(4,12,40,0.75)'
    ctx.strokeText(text, x, y)
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
  }
  for (const f of fish) {
    const sp = SPECIES_BY_ID[f.species], on = f.id === biterId
    if (!sp || (reeling && !on)) continue
    const x = reeling ? lx + 4 : f.x, y = reeling ? ly + 6 : top + deep * (f.y - WATER_TOP) / (1 - WATER_TOP) + Math.sin(time * 1.6 + f.id * 9) * 2
    ctx.save()
    ctx.globalAlpha = reeling ? 1 : Math.max(0, Math.min(1, (f.x + 42) / 46, (CANVAS_W + 42 - f.x) / 46))
    ctx.translate(x, y)
    if (reeling) { ctx.rotate(-1.15 + fight * 0.03); ctx.translate(-fishView(sp.id) * 0.36, 0) } else if (f.vx < 0) ctx.scale(-1, 1)
    drawFish(ctx, sp.id, sp.colour, time * (reeling ? 2.4 : 1) + f.id * 50)
    ctx.restore()
    if (on && phase === PHASE.HOOK) {
      ctx.strokeStyle = '#ffd75e'
      ctx.lineWidth = 4
      ctx.beginPath(); ctx.arc(x, y, 34 + 5 * Math.sin(time * 16), 0, Math.PI * 2); ctx.stroke()
      mark('!', x, y - 44, 46, '#ffd75e')
    } else if (!on && f.interest > 0.5) mark('?', x, y - 26, 20, '#ffe9a8')
  }

  // How deep the lure will go, or is.
  if (charging && phase === PHASE.AIM) {
    const x = CANVAS_W / 2, y = top + deep * power
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.lineWidth = 3
    ctx.setLineDash([2, 9])
    ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(x, top + 4); ctx.lineTo(x, CANVAS_H - 4); ctx.stroke()
    ctx.setLineDash([])
    const beam = ctx.createLinearGradient(0, top, 0, y)
    beam.addColorStop(0, 'rgba(255,226,150,0.1)')
    beam.addColorStop(1, '#ffd75e')
    ctx.strokeStyle = beam
    ctx.lineWidth = 7
    ctx.beginPath(); ctx.moveTo(x, top + 4); ctx.lineTo(x, y); ctx.stroke()
    drawLure(ctx, lure, x, y, 1.5)
    mark(`${Math.round(power * 100)} m`, x + 62, y + 9, 25, '#ffe9a8')
  } else if (phase === PHASE.WAIT) mark(`${Math.round(lureDepth * 100)} m`, lx + 40, ly + 5, Math.max(14, 14 * dot), '#dff1ff')
}
