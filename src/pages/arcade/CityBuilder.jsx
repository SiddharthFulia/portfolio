// CityBuilder.jsx — SimCity-lite.
// Zone residential / commercial / industrial, drop roads and power lines,
// watch citizens grow and commute between homes / shops / factories.
// Budget with a tax rate slider, random disaster events (fire + quake),
// agent-based sim with 100-1000 agents visualising commute paths.

import { useCallback, useEffect, useRef, useState } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import ToolList, { ToolArt } from '../../components/arcade/ToolList'
import { fitBoard } from '../../components/arcade/fitBoard'
import useWide from '../../components/arcade/puzzle/useWide'
import sharpCanvas from '../../components/arcade/sharpCanvas'
import { put, speck, sprite } from '../../components/arcade/sprite'
import { strokeCells } from '../../components/arcade/strokeCells'
import { boardPoint, useUpright } from '../../components/arcade/turnBoard'
import useGameKeys from '../../components/arcade/useGameKeys'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'
import { Slider } from '../../components/ui'
import { CHIMNEYS, drawBolt, drawFlame, drawGround, drawLot, drawPylon, drawRoad, drawRubble, drawTrees, drawYard, HOUSES, PICTURES, WIRE_Y } from './city-builder/art'
import './city-builder/city-builder.css'

const RULES = [
  { heading: 'Goal', body: 'This is an open-ended sim — there\'s no fixed win state. Grow the population as high as you can without going bankrupt. The score is your population right now; the highest one is saved as your best.' },
  { heading: 'Controls', body: 'Left-click and drag on the map to apply the selected tool.\nPick the tool beside the map, or with keys 1-6: Bulldoze, Road, Power, Homes, Shops, Industry.\nTax slider adjusts income vs desirability. Space pauses the clock; R starts a fresh city.' },
  { heading: 'Zoning', body: 'Homes (green), shops (blue) and factories (yellow) all need a road next to them and power. Power spreads from a power line through roads and zones, up to 14 tiles.\nHomes grow when there are shops and factories to work in, shops and factories grow when there are homes.' },
  { heading: 'Economy', body: 'Every 6 seconds you earn population × tax % × 0.05 and pay upkeep for roads and power lines.\nTax above 7% slows growth, tax below 7% speeds it up but brings in less.' },
  { heading: 'Disasters', body: 'Once more than 40 people live in the city, disaster can strike every 25-50 seconds:\n• Fire — burns down one building.\n• Earthquake — turns 6 to 10 tiles into rubble; bulldoze to clear.' },
  { heading: 'Difficulty', body: 'Easy = $50k start, low tax elasticity (people don\'t care as much), rare disasters, fast pop growth. Hard = $8k start, high elasticity, frequent disasters, slow growth. Custom exposes starting funds, tax elasticity, disaster frequency, and population growth speed.' },
  { heading: 'Tip', body: 'Sim games are hard to "win" — treat the difficulty presets as sandbox modes. Easy = doodle around. Hard = actually engaging challenge. Custom = infinite money mode by turning everything to easy values.' },
]

const DIFFICULTIES = {
  Easy:   { startFunds: 50000, taxElasticity: 0.4, disasterFreq: 0.4, popGrowth: 1.5 },
  Medium: { startFunds: 20000, taxElasticity: 1.0, disasterFreq: 1.0, popGrowth: 1.0 },
  Hard:   { startFunds: 8000,  taxElasticity: 1.8, disasterFreq: 2.0, popGrowth: 0.6 },
}

const CUSTOM_SCHEMA = {
  startFunds:    { label: 'Starting funds',   min: 4000, max: 100000, step: 500, default: 20000 },
  taxElasticity: { label: 'Tax elasticity',   min: 0.2, max: 2.5, step: 0.1, default: 1.0 },
  disasterFreq:  { label: 'Disaster rate',    min: 0.1, max: 3.0, step: 0.1, default: 1.0 },
  popGrowth:     { label: 'Pop growth speed', min: 0.4, max: 2.5, step: 0.1, default: 1.0 },
}

const COLS = 40
const ROWS = 24
const TILE = 20
const CANVAS_W = COLS * TILE
const CANVAS_H = ROWS * TILE

// Tile kinds
const K = {
  GRASS: 0,
  ROAD:  1,
  POWER: 2,
  R:     3, // Residential zone (bare)
  C:     4, // Commercial zone
  I:     5, // Industrial zone
  WATER: 6,
  RUBBLE: 7,
}

const ZONES = { [K.R]: 'r', [K.C]: 'c', [K.I]: 'i' }

const TOOL = {
  BULLDOZE: 'bulldoze',
  ROAD: 'road',
  POWER: 'power',
  R: 'zone-r',
  C: 'zone-c',
  I: 'zone-i',
}

const TOOL_COSTS = {
  [TOOL.BULLDOZE]: 2,
  [TOOL.ROAD]: 10,
  [TOOL.POWER]: 8,
  [TOOL.R]: 12,
  [TOOL.C]: 15,
  [TOOL.I]: 20,
}

// Seed river running vertically
function seedMap() {
  const m = new Uint8Array(COLS * ROWS)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const rx = 28 + Math.sin(r * 0.4) * 2
      if (c > rx && c < rx + 2) m[r*COLS + c] = K.WATER
      else m[r*COLS + c] = K.GRASS
    }
  }
  return m
}

const TOOLS = [
  { id: TOOL.BULLDOZE, name: 'Bulldoze' },
  { id: TOOL.ROAD, name: 'Road' },
  { id: TOOL.POWER, name: 'Power' },
  { id: TOOL.R, name: 'Homes' },
  { id: TOOL.C, name: 'Shops' },
  { id: TOOL.I, name: 'Industry' },
]

// Every drawing at the scale of the canvas. `cell` finds the tile that lies at
// a place of the picture, which is turned on an upright phone.
function makeArt(k, upright) {
  const [cols, rows] = upright ? [ROWS, COLS] : [COLS, ROWS]
  const cell = upright ? (c, r) => c * COLS + r : (c, r) => r * COLS + c
  const water = seedMap()
  const w = cols * TILE, h = rows * TILE
  const tile = (draw, ...how) => sprite(k, 24, 24, (ctx) => draw(ctx, ...how))
  return {
    k, upright, cols, rows, cell, w, h,
    at: upright ? (x, y) => [y, x] : (x, y) => [x, y],
    ground: sprite(k, w, h, (ctx) => { ctx.translate(-w / 2, -h / 2); drawGround(ctx, cols, rows, TILE, (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && water[cell(c, r)] === K.WATER) }),
    roads: Array.from({ length: 16 }, (_, m) => tile(drawRoad, [m & 1, m & 2, m & 4, m & 8])),
    trees: Array.from({ length: 6 }, (_, i) => tile(drawTrees, i * 7 + 1)),
    pylon: tile(drawPylon), rubble: tile(drawRubble), flame: tile(drawFlame), bolt: tile(drawBolt),
    lot: { r: tile(drawLot, 'r'), c: tile(drawLot, 'c'), i: tile(drawLot, 'i') },
    yard: { r: tile(drawYard, 'r'), c: tile(drawYard, 'c'), i: tile(drawYard, 'i') },
    houses: Object.fromEntries(Object.entries(HOUSES).map(([zone, sizes]) => [zone, sizes.map((draw) => [0, 1].map((v) => sprite(k, 28, 60, (ctx) => { ctx.translate(0, 10); draw(ctx, v) })))])),
  }
}

export default function CityBuilder() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('city-builder'))
  const [customValues, setCustomValues] = useState(() => savedCustom('city-builder', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const canvasRef = useRef(null)
  const sfxRef = useRef(getSfx())

  const [status, setStatus] = useState('playing')
  const [soundOn, setSoundOn] = useState(true)
  const [money, setMoney] = useState(() => cfg.startFunds)
  const [population, setPopulation] = useState(0)
  const [year, setYear] = useState(1)
  const [best, setBest] = useState(0)
  const [tool, setTool] = useState(TOOL.R)
  const [tax, setTax] = useState(7)
  const [, setTick] = useState(0)

  useEffect(() => { sfxRef.current.setEnabled(soundOn) }, [soundOn])
  useEffect(() => { try { setBest(Number(localStorage.getItem('sid-city-best') || 0)) } catch {} }, [])

  const stateRef = useRef(null)

  const reset = useCallback(() => {
    stateRef.current = {
      map: seedMap(),
      density: new Float32Array(COLS * ROWS),  // 0..3 building height
      powered: new Uint8Array(COLS * ROWS),
      agents: [],
      floats: [],       // floating +/- money text
      moneyFloat: cfgRef.current.startFunds,
      elapsed: 0,
      dayTimer: 0,
      taxTimer: 0,
      agentSpawnT: 0,
      disaster: null,
      disasterTimer: 25,   // seconds until next roll
      paused: false,
      score: 0,
    }
    setMoney(cfgRef.current.startFunds); setPopulation(0); setYear(1); setStatus('playing')
  }, [])

  useEffect(() => { reset() }, [reset])

  const wide = useWide()
  const upright = useUpright()
  const hoverRef = useRef(null)
  const artRef = useRef(null)
  const mouseToCell = (e) => {
    const { x, y } = boardPoint(e, CANVAS_W, CANVAS_H, upright)
    return { c: Math.floor(x / TILE), r: Math.floor(y / TILE) }
  }

  const applyTool = (c, r) => {
    const s = stateRef.current
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return
    const idx = r * COLS + c
    const kind = s.map[idx]
    if (kind === K.WATER) { sfxRef.current.hit(); return }
    const cost = TOOL_COSTS[tool] || 0
    if (s.moneyFloat < cost && tool !== TOOL.BULLDOZE) { sfxRef.current.hit(); return }
    if (tool === TOOL.BULLDOZE) {
      if (kind === K.GRASS) return
      s.map[idx] = K.GRASS
      s.density[idx] = 0
      s.floats.push({ x: c*TILE + TILE/2, y: r*TILE + TILE/2, text: `-$${cost}`, color: '#ef4444', life: 0.9 })
      s.moneyFloat -= cost
    } else if (tool === TOOL.ROAD) {
      if (kind === K.GRASS || kind === K.RUBBLE) {
        s.map[idx] = K.ROAD; s.density[idx] = 0
        s.moneyFloat -= cost
        s.floats.push({ x: c*TILE + TILE/2, y: r*TILE + TILE/2, text: `-$${cost}`, color: '#f87171', life: 0.9 })
      }
    } else if (tool === TOOL.POWER) {
      if (kind === K.GRASS || kind === K.RUBBLE) {
        s.map[idx] = K.POWER; s.density[idx] = 0
        s.moneyFloat -= cost
        s.floats.push({ x: c*TILE + TILE/2, y: r*TILE + TILE/2, text: `-$${cost}`, color: '#f87171', life: 0.9 })
      }
    } else {
      const zoneKind = tool === TOOL.R ? K.R : tool === TOOL.C ? K.C : K.I
      if (kind === K.GRASS || kind === K.RUBBLE) {
        s.map[idx] = zoneKind
        s.moneyFloat -= cost
        s.floats.push({ x: c*TILE + TILE/2, y: r*TILE + TILE/2, text: `-$${cost}`, color: '#f87171', life: 0.9 })
      }
    }
    sfxRef.current.pop()
  }

  const onCanvasDown = (e) => {
    const s = stateRef.current; if (!s) return
    s.dragging = true
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const { c, r } = mouseToCell(e)
    s.lastCell = { x: c, y: r }
    applyTool(c, r)
  }
  const onCanvasMove = (e) => {
    const s = stateRef.current; if (!s) return
    const { c, r } = mouseToCell(e)
    hoverRef.current = e.pointerType === 'mouse' ? { c, r } : null
    if (!s.dragging) return
    // One action per tile, not per pointer event, and none left out.
    for (const t of strokeCells(s.lastCell, { x: c, y: r })) applyTool(t.x, t.y)
    s.lastCell = { x: c, y: r }
  }
  const onCanvasUp = () => {
    const s = stateRef.current; if (!s) return
    s.dragging = false
  }

  useEffect(() => sharpCanvas(canvasRef.current, ...(upright ? [CANVAS_H, CANVAS_W] : [CANVAS_W, CANVAS_H])), [upright])

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')

    let raf = 0
    let last = performance.now()
    let hudTimer = 0

    // Power propagation — flood fill from any power tile that has a
    // neighbouring zone/road, out to a distance of 12 tiles.
    const propagatePower = (s) => {
      s.powered.fill(0)
      const queue = []
      for (let i = 0; i < s.map.length; i++) {
        if (s.map[i] === K.POWER) { s.powered[i] = 1; queue.push(i) }
      }
      let head = 0
      const maxHops = 14
      // Track distance
      const dist = new Uint8Array(s.map.length)
      while (head < queue.length) {
        const idx = queue[head++]
        const c = idx % COLS; const r = Math.floor(idx / COLS)
        if (dist[idx] >= maxHops) continue
        const neigh = [[c-1,r],[c+1,r],[c,r-1],[c,r+1]]
        for (const [nc, nr] of neigh) {
          if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue
          const ni = nr*COLS + nc
          if (s.powered[ni]) continue
          const k = s.map[ni]
          if (k === K.WATER) continue
          if (k === K.POWER || k === K.ROAD || k === K.R || k === K.C || k === K.I) {
            s.powered[ni] = 1
            dist[ni] = dist[idx] + 1
            queue.push(ni)
          }
        }
      }
    }

    const nearRoad = (s, c, r) => {
      for (const [dc, dr] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const nc = c + dc, nr = r + dr
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue
        if (s.map[nr*COLS + nc] === K.ROAD) return true
      }
      return false
    }

    // Density growth — every zone tile that is powered + adjacent to road
    // grows density up to 3 based on nearby R/C/I balance.
    const growCity = (s, dt) => {
      let rCount = 0, cCount = 0, iCount = 0, pop = 0
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const idx = r*COLS + c
          const k = s.map[idx]
          if (k === K.R) rCount += Math.max(1, s.density[idx])
          else if (k === K.C) cCount += Math.max(1, s.density[idx])
          else if (k === K.I) iCount += Math.max(1, s.density[idx])
        }
      }
      // Growth per-zone driven by balance: R grows if C+I >= R*0.4
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const idx = r*COLS + c
          const k = s.map[idx]
          if (k !== K.R && k !== K.C && k !== K.I) continue
          if (!s.powered[idx]) continue
          if (!nearRoad(s, c, r)) continue
          const cur = s.density[idx]
          let want = 0
          if (k === K.R) want = Math.min(3, (cCount + iCount) / Math.max(1, rCount) * 2)
          else if (k === K.C) want = Math.min(3, (rCount * 0.6) / Math.max(1, cCount))
          else if (k === K.I) want = Math.min(3, (rCount * 0.4) / Math.max(1, iCount))
          // Tax elasticity: higher tax slows density growth; higher elasticity amplifies effect.
          const taxPenalty = 1 - Math.min(0.9, Math.max(-0.5, (tax - 7) * 0.03 * cfgRef.current.taxElasticity))
          if (want > cur) s.density[idx] = Math.min(want, cur + dt * 0.35 * cfgRef.current.popGrowth * taxPenalty)
          if (k === K.R) pop += Math.floor(s.density[idx] * 20)
        }
      }
      return pop
    }

    // Random walk agents — spawn from R tiles, wander to nearest C/I tile,
    // then back home. Visual only; commute path illustrates the sim.
    const stepAgents = (s, dt) => {
      // Spawn agents proportional to population, capped.
      s.agentSpawnT += dt
      const target = Math.min(120, Math.floor(population / 12))
      if (s.agentSpawnT > 0.6 && s.agents.length < target) {
        s.agentSpawnT = 0
        // Pick a random R with density > 0
        let src = null
        for (let tries = 0; tries < 30; tries++) {
          const c = Math.floor(Math.random() * COLS)
          const r = Math.floor(Math.random() * ROWS)
          if (s.map[r*COLS + c] === K.R && s.density[r*COLS + c] > 0.5) { src = { c, r }; break }
        }
        if (src) {
          let dst = null; let bestD = Infinity
          for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              const k = s.map[r*COLS + c]
              if (k === K.C || k === K.I) {
                const d = Math.abs(c - src.c) + Math.abs(r - src.r)
                if (d < bestD) { bestD = d; dst = { c, r } }
              }
            }
          }
          if (dst) {
            s.agents.push({
              x: src.c * TILE + TILE/2, y: src.r * TILE + TILE/2,
              home: src, work: dst, phase: 'toWork', t: 0,
              color: `hsl(${(Math.random()*80+180)|0}, 70%, 65%)`,
            })
          }
        }
      }
      for (const a of s.agents) {
        const goal = a.phase === 'toWork' ? a.work : a.home
        const gx = goal.c * TILE + TILE/2
        const gy = goal.r * TILE + TILE/2
        const dx = gx - a.x, dy = gy - a.y
        const d = Math.hypot(dx, dy)
        if (d < 4) {
          a.phase = a.phase === 'toWork' ? 'toHome' : 'toWork'
          a.t += 1
          continue
        }
        const speed = 22
        a.x += (dx/d) * speed * dt
        a.y += (dy/d) * speed * dt
      }
      // Cull very old agents
      if (s.agents.length > 200) s.agents.splice(0, s.agents.length - 200)
    }

    const doDisaster = (s) => {
      const roll = Math.random()
      if (roll < 0.55) {
        // Fire — pick random built-up zone and burn it down
        const buildings = []
        for (let i = 0; i < s.map.length; i++) {
          if ((s.map[i] === K.R || s.map[i] === K.C || s.map[i] === K.I) && s.density[i] > 1) buildings.push(i)
        }
        if (!buildings.length) return
        const idx = buildings[Math.floor(Math.random() * buildings.length)]
        s.disaster = { type: 'fire', idx, ttl: 4 }
        s.map[idx] = K.RUBBLE
        s.density[idx] = 0
        sfxRef.current.boom()
      } else {
        // Earthquake — damage 6-10 random tiles
        const count = 6 + Math.floor(Math.random() * 5)
        for (let i = 0; i < count; i++) {
          const c = Math.floor(Math.random() * COLS)
          const r = Math.floor(Math.random() * ROWS)
          const idx = r*COLS + c
          const k = s.map[idx]
          if (k === K.R || k === K.C || k === K.I || k === K.ROAD || k === K.POWER) {
            s.map[idx] = K.RUBBLE; s.density[idx] = 0
          }
        }
        s.disaster = { type: 'quake', ttl: 3 }
        sfxRef.current.death()
      }
    }

    const draw = () => {
      const s = stateRef.current, k = Number(canvas.dataset.k)
      if (!s || !k) return
      if (artRef.current?.k !== k || artRef.current.upright !== upright) artRef.current = makeArt(k, upright)
      const art = artRef.current, { at, cell, cols, rows } = art
      const mid = (i) => (i + 0.5) * TILE
      const quake = s.disaster?.type === 'quake' ? Math.sin(s.elapsed * 40) * 2.4 * k : 0
      ctx.setTransform(k, 0, 0, k, quake, quake)
      put(ctx, art.ground, art.w / 2, art.h / 2)

      const kindAt = (c, r) => (c < 0 || r < 0 || c >= cols || r >= rows ? -1 : s.map[cell(c, r)])
      const road = (c, r) => art.roads[(kindAt(c, r - 1) === K.ROAD) | (kindAt(c + 1, r) === K.ROAD) << 1 | (kindAt(c, r + 1) === K.ROAD) << 2 | (kindAt(c - 1, r) === K.ROAD) << 3]

      // What lies flat comes first, then what stands on it, row by row from the back.
      ctx.strokeStyle = 'rgba(226,246,255,0.5)'; ctx.lineWidth = 0.9; ctx.lineCap = 'round'
      ctx.beginPath()
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const idx = cell(c, r), kind = s.map[idx], zone = ZONES[kind]
        if (kind === K.ROAD) put(ctx, road(c, r), mid(c), mid(r))
        else if (zone) put(ctx, (s.density[idx] > 0.4 ? art.yard : art.lot)[zone], mid(c), mid(r))
        else if (kind === K.WATER && speck(c, r) > 0.45) {
          const drift = ((s.elapsed * 3 + speck(r, c) * 14) % 14) - 7
          ctx.moveTo(mid(c) - 3, mid(r) + drift); ctx.quadraticCurveTo(mid(c), mid(r) + drift - 1.8, mid(c) + 3, mid(r) + drift)
        }
      }
      ctx.stroke()
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const idx = cell(c, r), kind = s.map[idx], x = mid(c), y = mid(r), zone = ZONES[kind]
        if (kind === K.GRASS) { if (speck(idx, 5) > 0.87) put(ctx, art.trees[Math.floor(speck(idx, 6) * 6)], x, y) }
        else if (kind === K.RUBBLE) put(ctx, art.rubble, x, y)
        else if (kind === K.POWER) {
          ctx.strokeStyle = '#20242e'; ctx.lineWidth = 0.8
          ctx.beginPath()
          for (const [dc, dr] of [[1, 0], [0, 1]]) if (kindAt(c + dc, r + dr) === K.POWER) for (const side of [-5.6, 5.6]) {
            ctx.moveTo(x + side, y + WIRE_Y); ctx.quadraticCurveTo(x + side + dc * 10, y + WIRE_Y + dr * 10 + 2.6, x + side + dc * TILE, y + WIRE_Y + dr * TILE)
          }
          ctx.stroke()
          put(ctx, art.pylon, x, y)
        } else if (zone) {
          const d = s.density[idx], size = d > 2.2 ? 2 : d > 1.2 ? 1 : 0
          if (d > 0.4) {
            const house = art.houses[zone][size][speck(idx, 8) > 0.5 ? 1 : 0]
            if (!s.powered[idx]) ctx.globalAlpha = 0.62
            put(ctx, house, x, y - 10)
            ctx.globalAlpha = 1
            if (zone === 'i' && s.powered[idx]) for (const [sx, sy] of CHIMNEYS[size]) for (let i = 0; i < 2; i++) {
              const up = (s.elapsed * 0.45 + speck(idx, i) + i / 2) % 1
              ctx.fillStyle = `rgba(222,226,234,${0.5 * (1 - up)})`
              ctx.beginPath(); ctx.arc(x + sx + up * 5, y + sy - up * 11, 1.4 + up * 2.6, 0, Math.PI * 2); ctx.fill()
            }
          }
          if (!s.powered[idx]) put(ctx, art.bolt, x, y) // no power here
        }
      }

      for (const a of s.agents) {
        const [x, y] = at(a.x, a.y)
        ctx.fillStyle = 'rgba(8,14,20,0.6)'; ctx.beginPath(); ctx.arc(x + 0.5, y + 0.7, 2.1, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = a.color; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill()
      }

      if (s.disaster?.type === 'fire') {
        const [x, y] = at(mid(s.disaster.idx % COLS), mid(Math.floor(s.disaster.idx / COLS)))
        const g = ctx.createRadialGradient(x, y, 2, x, y, 34)
        g.addColorStop(0, 'rgba(251,146,60,0.55)'); g.addColorStop(1, 'rgba(239,68,68,0)')
        ctx.fillStyle = g; ctx.fillRect(x - 34, y - 34, 68, 68)
        for (const [dx, n] of [[-5, 0], [5, 2], [0, 1]]) { ctx.save(); ctx.translate(x + dx, y + 4); ctx.scale(1, 1 + Math.sin(s.elapsed * 14 + n * 2) * 0.16); put(ctx, art.flame, 0, -4); ctx.restore() }
      }

      const hover = hoverRef.current
      if (hover && !s.dragging && s.map[hover.r * COLS + hover.c] !== undefined) {
        const [x, y] = at(mid(hover.c), mid(hover.r)), kind = s.map[hover.r * COLS + hover.c]
        const fits = tool === TOOL.BULLDOZE ? kind !== K.GRASS && kind !== K.WATER : kind === K.GRASS || kind === K.RUBBLE
        ctx.beginPath(); ctx.roundRect(x - 9.5, y - 9.5, 19, 19, 3.5)
        ctx.fillStyle = fits ? 'rgba(255,255,255,0.22)' : 'rgba(239,68,68,0.26)'; ctx.fill()
        ctx.strokeStyle = fits ? '#fff' : '#fca5a5'; ctx.lineWidth = 1.1; ctx.stroke()
      }

      // 12 px on the smallest screen, and in step with the map on a large one.
      ctx.font = `700 ${Math.max(9, (12 * art.w) / canvas.clientWidth)}px Poppins, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'
      for (const f of s.floats) {
        const [x, y] = f.fixed ? [art.w - 34, f.y] : at(f.x, f.y)
        ctx.globalAlpha = Math.min(1, f.life / 0.5)
        ctx.strokeStyle = 'rgba(10,14,12,0.75)'; ctx.lineWidth = 2.6; ctx.strokeText(f.text, x, y)
        ctx.fillStyle = f.color; ctx.fillText(f.text, x, y)
      }
      ctx.globalAlpha = 1
    }

    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = stateRef.current
      if (!s || s.paused) { draw(); raf = requestAnimationFrame(step); return }
      s.elapsed += dt
      s.dayTimer += dt
      s.taxTimer += dt
      s.disasterTimer -= dt

      // Propagate power once per second
      if (s.dayTimer > 1) {
        s.dayTimer = 0
        propagatePower(s)
      }

      // Grow city
      const pop = growCity(s, dt)
      // Set population every 0.5s to avoid render churn
      if (Math.random() < dt * 2) setPopulation(pop)

      // Tax collection every 6 seconds — represents "month end"
      if (s.taxTimer > 6) {
        s.taxTimer = 0
        const income = Math.floor(pop * tax * 0.05)
        const upkeep = Math.floor(s.map.reduce((acc, k) => acc + (k === K.ROAD ? 0.2 : k === K.POWER ? 0.3 : 0), 0))
        s.moneyFloat += income - upkeep
        // In the corner of the map, whichever way it lies.
        if (income) s.floats.push({ fixed: true, y: 26, text: `+$${income}`, color: '#4ade80', life: 1.6 })
        if (upkeep) s.floats.push({ fixed: true, y: 42, text: `-$${upkeep}`, color: '#fca5a5', life: 1.6 })
      }

      // Year every 30 seconds
      if (Math.floor(s.elapsed / 30) + 1 > year) setYear(Math.floor(s.elapsed / 30) + 1)

      // Agents
      stepAgents(s, dt)

      // Disaster rolls
      if (s.disasterTimer <= 0) {
        s.disasterTimer = (25 + Math.random() * 25) / Math.max(0.1, cfgRef.current.disasterFreq)
        if (pop > 40 && Math.random() < 0.7) doDisaster(s)
      }
      if (s.disaster) {
        s.disaster.ttl -= dt
        if (s.disaster.ttl <= 0) s.disaster = null
      }

      // Floats
      for (const f of s.floats) { f.life -= dt; f.y -= 10 * dt }
      s.floats = s.floats.filter((f) => f.life > 0)

      draw()

      hudTimer += dt
      if (hudTimer > 0.2) {
        hudTimer = 0
        setMoney(Math.floor(s.moneyFloat))
        setTick((t) => t + 1)
        // Update best on population high water mark
        try {
          if (pop > best) { localStorage.setItem('sid-city-best', String(pop)); setBest(pop) }
        } catch {}
      }

      // Game over — bankruptcy
      if (s.moneyFloat < -3000 && status !== 'over') {
        setStatus('over'); s.paused = true; sfxRef.current.death()
      }

      raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [tool, tax, best, population, year, status, upright])

  const onPause = () => {
    if (!stateRef.current) return
    stateRef.current.paused = !stateRef.current.paused
    setStatus(stateRef.current.paused ? 'paused' : 'playing')
  }
  const onRestart = () => reset()

  // Number keys: R already restarts the city from the shell.
  const toolKeys = [TOOL.BULLDOZE, TOOL.ROAD, TOOL.POWER, TOOL.R, TOOL.C, TOOL.I]
  useGameKeys((key) => { if (toolKeys[key - 1] !== undefined) setTool(toolKeys[key - 1]) })

  const tools = (
    <>
      <ToolList
        label="Tools"
        cols={6}
        pairs
        items={TOOLS.map(({ id, name }) => ({ id, name, art: <ToolArt draw={PICTURES[id]} view={23} />, price: `$${TOOL_COSTS[id]}`, poor: money < TOOL_COSTS[id], on: tool === id, onPick: () => setTool(id) }))}
      />
      <div className="city-tax">
        <div className="tool-head"><span>Tax<span className="city-says">: {tax < 4 ? 'low, many move in' : tax > 12 ? 'high, few move in' : 'balanced'}</span></span><b className="text-amber-300 tabular-nums">{tax}%</b></div>
        <Slider min={0} max={20} value={tax} onChange={setTax} aria-label="Tax rate" />
      </div>
    </>
  )

  // What the city is still waiting for, until the first people live there.
  const s = stateRef.current
  const has = (kind) => s?.map.includes(kind)
  const advice = !s || population || status === 'over' ? null
    : !has(K.ROAD) ? 'Draw a road first, then homes and shops beside it'
      : !has(K.R) ? 'Now homes beside the road'
        : !has(K.POWER) ? 'They need power: a power line that touches the road'
          : !has(K.C) && !has(K.I) ? 'People move in when there are shops or factories' : null

  return (
    <GameShell
      title="City Builder"
      category="Strategy"
      score={population}
      best={best}
      scoreLabel="People"
      status={status}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((v) => !v)}
      onRestart={onRestart}
      onPause={onPause}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      extraStats={
        <>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Year</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-ink-1">{year}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Cash</span>
            <span className={`text-xl sm:text-2xl font-bold tabular-nums ${money < 0 ? 'text-rose-300' : 'text-emerald-300'}`}>${money.toLocaleString()}</span>
          </div>
        </>
      }
      controls={[
        { key: 'Click', label: 'Apply tool' },
        { key: 'Drag', label: 'Paint tiles' },
        { key: '1-6', label: 'Pick tool' },
        { key: 'Space', label: 'Pause' },
      ]}
      footer={wide && <div className="tool-group">{tools}</div>}
      overlay={status === 'over' ? (
        <GameOverlay title="Bankrupt" text="The city has run out of money." stats={[['Most people ever', best.toLocaleString()]]} action="Build a new city" onAction={onRestart} />
      ) : null}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board">
          <canvas
            ref={canvasRef}
            aria-label="The map of the city"
            onPointerDown={onCanvasDown}
            onPointerMove={onCanvasMove}
            onPointerUp={onCanvasUp}
            onPointerCancel={onCanvasUp}
            onPointerLeave={() => { hoverRef.current = null }}
            style={{ ...(upright ? fitBoard(CANVAS_H, CANVAS_W) : fitBoard(CANVAS_W, CANVAS_H)), touchAction: 'none', cursor: 'crosshair' }}
          />
          {advice && <p className="board-note">{advice}</p>}
        </div>
        {!wide && <div className="tool-dock">{tools}</div>}
      </div>
    </GameShell>
  )
}
