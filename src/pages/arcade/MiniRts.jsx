// MiniRts.jsx — small real-time strategy sandbox.
// Gather → build → army → attack, with an opponent AI that follows the
// same macro heuristics. Tiled grass / forest / rock overlay, top-down
// units with idle-walk animation cycles, click-drag box selection,
// right-click issue move / attack, fog of war on the enemy half.

import { useCallback, useEffect, useRef, useState } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import ToolList, { ToolArt } from '../../components/arcade/ToolList'
import { fitBoard } from '../../components/arcade/fitBoard'
import useWide from '../../components/arcade/puzzle/useWide'
import sharpCanvas from '../../components/arcade/sharpCanvas'
import { put, putTurned, sprite } from '../../components/arcade/sprite'
import { boardPoint, useUpright } from '../../components/arcade/turnBoard'
import useGameKeys from '../../components/arcade/useGameKeys'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'
import { drawGold, drawGround, drawRuin, drawWood, HOUSES, PEOPLE } from './mini-rts/art'
import { RULES, DIFFICULTIES, CUSTOM_SCHEMA } from './mini-rts/rules'

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

const COLS = 40
const ROWS = 22
const TILE = 22
const CANVAS_W = COLS * TILE
const CANVAS_H = ROWS * TILE

const T = { GRASS: 0, FOREST: 1, ROCK: 2 }

function seedMap() {
  const m = new Array(COLS * ROWS)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const noise = (Math.sin(c*12.9898 + r*78.233) * 43758.5453) % 1
      const n = (noise + 1) / 2
      let t = T.GRASS
      if (r < 4 || r > ROWS - 5) { if (n > 0.55) t = T.FOREST }
      else if (c > 10 && c < 30 && r > 7 && r < 15) { if (n > 0.78) t = T.ROCK }
      else if (n > 0.85) t = T.FOREST
      if ((c < 6 && r < 6) || (c > COLS - 7 && r > ROWS - 7)) t = T.GRASS
      m[r * COLS + c] = t
    }
  }
  return m
}

// Counter matrix — attacker → target multiplier.
const COUNTER = {
  sword:   { cavalry: 1.6, archer: 0.7 },
  archer:  { sword: 1.6, cavalry: 0.7 },
  cavalry: { archer: 1.6, sword: 0.7 },
}

const UNITS = {
  peasant: { hp: 40,  dmg: 4,  range: 0.9, speed: 34, cost: { g: 15, w: 0 }, size: 6,  color: '#fbbf24', buildTime: 2.5 },
  sword:   { hp: 90,  dmg: 12, range: 0.9, speed: 32, cost: { g: 30, w: 5 }, size: 7,  color: '#e5e7eb', buildTime: 3.5 },
  archer:  { hp: 60,  dmg: 10, range: 4.5, speed: 30, cost: { g: 25, w: 15 }, size: 6, color: '#a3e635', buildTime: 3.2 },
  cavalry: { hp: 130, dmg: 16, range: 1.0, speed: 48, cost: { g: 60, w: 15 }, size: 8, color: '#f472b6', buildTime: 5.0 },
}

const BUILDINGS = {
  townhall: { hp: 600, tiles: 3, cost: { g: 0, w: 0 },   color: '#c084fc', trains: ['peasant'] },
  farm:     { hp: 250, tiles: 2, cost: { g: 40, w: 20 }, color: '#84cc16', trains: [], popCap: 6 },
  barracks: { hp: 400, tiles: 2, cost: { g: 80, w: 40 }, color: '#f97316', trains: ['sword', 'archer', 'cavalry'] },
  tower:    { hp: 350, tiles: 2, cost: { g: 60, w: 30 }, color: '#38bdf8', trains: [], attack: { range: 5, dmg: 18, cd: 1.0 } },
}

function seedResources() {
  const out = []
  const goldSpots = [ [8,5],[8,7],[9,6],[24,4],[26,5],[25,6],[7,17],[8,18],[30,14],[31,15],[15,10],[16,11] ]
  for (const [c, r] of goldSpots) out.push({ c, r, type: 'gold', amount: 250 })
  const woodSpots = [ [4,10],[5,11],[6,12],[12,3],[13,4],[19,17],[20,18],[28,10],[29,11],[35,12],[36,13],[2,15],[3,16] ]
  for (const [c, r] of woodSpots) out.push({ c, r, type: 'wood', amount: 200 })
  return out
}

const NAMES = { farm: 'Farm', barracks: 'Barracks', tower: 'Tower', peasant: 'Peasant', sword: 'Sword', archer: 'Archer', cavalry: 'Cavalry' }
const HINTS = {
  farm: 'Room for 6 more people', barracks: 'Trains soldiers', tower: 'Shoots at enemies nearby',
  peasant: 'Gathers gold and wood', sword: 'Beats cavalry', archer: 'Beats swords, shoots from afar', cavalry: 'Beats archers, fast',
}
const PICTURES = {
  ...Object.fromEntries(['farm', 'barracks', 'tower'].map((k) => [k, (ctx) => HOUSES[k](ctx, 'player')])),
  ...Object.fromEntries(Object.keys(PEOPLE).map((k) => [k, (ctx) => { ctx.translate(k === 'cavalry' ? -2 : -0.5, 2); PEOPLE[k](ctx, 'player') }])),
}
const VIEW = { farm: 46, barracks: 46, tower: 48, peasant: 22, sword: 24, archer: 24, cavalry: 30 }

// Every drawing at the scale of the canvas, turned on an upright phone.
function makeArt(k, upright) {
  const [cols, rows] = upright ? [ROWS, COLS] : [COLS, ROWS], w = cols * TILE, h = rows * TILE, map = seedMap()
  const sides = (make) => ({ player: make('player'), enemy: make('enemy') })
  const each = (list, make) => Object.fromEntries(Object.keys(list).map((id) => [id, make(id)]))
  const fog = document.createElement('canvas')
  fog.width = cols; fog.height = rows
  return {
    k, upright, w, h, cols, rows, fog,
    at: upright ? (x, y) => [y, x] : (x, y) => [x, y],
    cell: upright ? (c, r) => c * COLS + r : (c, r) => r * COLS + c,
    ground: sprite(k, w, h, (ctx) => { ctx.translate(-w / 2, -h / 2); drawGround(ctx, cols, rows, TILE, (c, r) => map[upright ? c * COLS + r : r * COLS + c]) }),
    gold: sprite(k, 26, 24, drawGold), wood: sprite(k, 26, 24, drawWood),
    house: each(HOUSES, (id) => sides((team) => sprite(k, 76, 88, (ctx) => HOUSES[id](ctx, team)))),
    ruin: [2, 3].map((n) => sprite(k, n * TILE, n * TILE, (ctx) => drawRuin(ctx, (n * TILE) / 2))),
    unit: each(PEOPLE, (id) => sides((team) => sprite(k, 40, 36, (ctx) => { ctx.scale(1.12, 1.12); PEOPLE[id](ctx, team) }))),
  }
}

export default function MiniRts() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('mini-rts'))
  const [customValues, setCustomValues] = useState(() => savedCustom('mini-rts', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const canvasRef = useRef(null)
  const sfxRef = useRef(getSfx())

  const [soundOn, setSoundOn] = useState(true)
  const [status, setStatus] = useState('ready')
  const [best, setBest] = useState(0)
  const [gold, setGold] = useState(() => cfg.startGold)
  const [wood, setWood] = useState(() => Math.round(cfg.startGold * 0.5))
  const [pop, setPop] = useState({ used: 2, cap: 6 })
  const [selBuilding, setSelBuilding] = useState(null)
  const [showFog, setShowFog] = useState(true)
  const [record, setRecord] = useState(null) // for the end screen, when the best score was beaten
  const wide = useWide()
  const upright = useUpright()
  const artRef = useRef(null)
  const hoverRef = useRef(null)

  useEffect(() => { sfxRef.current.setEnabled(soundOn) }, [soundOn])
  useEffect(() => { try { setBest(Number(localStorage.getItem('sid-rts-best') || 0)) } catch {} }, [])

  const stateRef = useRef(null)

  const addBuilding = (s, c, r, type, side) => {
    const info = BUILDINGS[type]
    s.buildings.push({
      id: Math.random(),
      c, r, type, side,
      hp: info.hp, maxHp: info.hp,
      trainQueue: [], trainT: 0, cd: 0,
    })
  }

  const addUnit = (s, c, r, type, side) => {
    const info = UNITS[type]
    s.units.push({
      id: Math.random(),
      x: c * TILE + TILE / 2, y: r * TILE + TILE / 2,
      tx: c * TILE + TILE / 2, ty: r * TILE + TILE / 2,
      type, side,
      hp: info.hp, maxHp: info.hp,
      task: 'idle', target: null,
      carry: 0, carryType: null,
      speed: info.speed, cd: 0,
      frame: Math.random() * 4,
    })
  }

  const reset = useCallback(() => {
    const map = seedMap()
    stateRef.current = {
      map, resNodes: seedResources(),
      units: [], buildings: [], projectiles: [], particles: [], damageNums: [],
      selection: new Set(), dragStart: null, dragEnd: null,
      goldFloat: cfgRef.current.startGold, woodFloat: Math.round(cfgRef.current.startGold * 0.5),
      enemyGold: 100, enemyWood: 60,
      running: true, paused: false,
      tick: 0, elapsed: 0,
      aiTimer: 0,
      fog: new Uint8Array(COLS * ROWS),
      score: 0,
    }
    addBuilding(stateRef.current, 2, 2, 'townhall', 'player')
    addBuilding(stateRef.current, COLS - 5, ROWS - 5, 'townhall', 'enemy')
    for (let i = 0; i < 2; i++) addUnit(stateRef.current, 3 + i, 4, 'peasant', 'player')
    for (let i = 0; i < 3; i++) addUnit(stateRef.current, COLS - 6 + i, ROWS - 6, 'peasant', 'enemy')
    setStatus('playing'); setGold(cfgRef.current.startGold); setWood(Math.round(cfgRef.current.startGold * 0.5)); setSelBuilding(null)
    setPop({ used: 2, cap: 6 }); setRecord(null)
  }, [])

  useEffect(() => { reset() }, [reset])

  const mouseToWorld = (e) => {
    const { x, y } = boardPoint(e, CANVAS_W, CANVAS_H, upright)
    return { x, y, c: Math.floor(x / TILE), r: Math.floor(y / TILE) }
  }

  const occupied = (s, c, r, tiles) => {
    for (let dr = 0; dr < tiles; dr++) {
      for (let dc = 0; dc < tiles; dc++) {
        const cc = c + dc, rr = r + dr
        if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) return true
        for (const b of s.buildings) {
          if (b.hp <= 0) continue
          const info = BUILDINGS[b.type]
          if (cc >= b.c && cc < b.c + info.tiles && rr >= b.r && rr < b.r + info.tiles) return true
        }
      }
    }
    return false
  }

  const isBadTerrain = (s, c, r, tiles) => {
    for (let dr = 0; dr < tiles; dr++) {
      for (let dc = 0; dc < tiles; dc++) {
        if (s.map[(r + dr) * COLS + (c + dc)] !== T.GRASS) return true
      }
    }
    return false
  }

  const canBuild = (s, c, r, type) => s.buildings.some((b) => b.side === 'player' && b.hp > 0 && Math.hypot(b.c - c, b.r - r) < 10)
    && !occupied(s, c, r, BUILDINGS[type].tiles) && !isBadTerrain(s, c, r, BUILDINGS[type].tiles)

  const onMouseDown = (e) => {
    if (e.button === 2) return
    const w = mouseToWorld(e)
    const s = stateRef.current; if (!s) return
    if (selBuilding) {
      const info = BUILDINGS[selBuilding]
      if (s.goldFloat >= info.cost.g && s.woodFloat >= info.cost.w) {
        if (canBuild(s, w.c, w.r, selBuilding)) {
          s.goldFloat -= info.cost.g; s.woodFloat -= info.cost.w
          addBuilding(s, w.c, w.r, selBuilding, 'player')
          sfxRef.current.pop()
        } else sfxRef.current.hit()
      }
      setSelBuilding(null)
      return
    }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    s.dragStart = { x: w.x, y: w.y }
    s.dragEnd = { x: w.x, y: w.y }
  }

  const onMouseMove = (e) => {
    const s = stateRef.current; if (!s) return
    const w = mouseToWorld(e)
    hoverRef.current = e.pointerType === 'mouse' ? w : null
    if (s.dragStart) s.dragEnd = { x: w.x, y: w.y }
  }

  const onMouseUp = (e) => {
    const s = stateRef.current
    if (!s || !s.dragStart) return
    const w = mouseToWorld(e)
    s.dragEnd = { x: w.x, y: w.y }
    const x0 = Math.min(s.dragStart.x, s.dragEnd.x)
    const x1 = Math.max(s.dragStart.x, s.dragEnd.x)
    const y0 = Math.min(s.dragStart.y, s.dragEnd.y)
    const y1 = Math.max(s.dragStart.y, s.dragEnd.y)
    const dragArea = (x1 - x0) * (y1 - y0)
    const near = s.units.find((u) => u.side === 'player' && Math.hypot(u.x - w.x, u.y - w.y) < 12)
    // No right button on a touch screen: a tap away from your own units
    // orders the selected ones there instead of dropping the selection.
    if (e.pointerType !== 'mouse' && dragArea < 100 && !near && s.selection.size) {
      s.dragStart = null; s.dragEnd = null
      orderTo(w)
      return
    }
    s.selection.clear()
    if (dragArea < 30) {
      if (near) s.selection.add(near.id)
    } else {
      for (const u of s.units) {
        if (u.side !== 'player') continue
        if (u.x >= x0 && u.x <= x1 && u.y >= y0 && u.y <= y1) s.selection.add(u.id)
      }
    }
    s.dragStart = null; s.dragEnd = null
    if (s.selection.size) sfxRef.current.chirp()
  }

  const onContextMenu = (e) => {
    e.preventDefault()
    if (stateRef.current) orderTo(mouseToWorld(e))
  }

  const orderTo = (w) => {
    const s = stateRef.current
    let attackTarget = null
    for (const u of s.units) {
      if (u.side === 'enemy' && Math.hypot(u.x - w.x, u.y - w.y) < 12) { attackTarget = u; break }
    }
    if (!attackTarget) {
      for (const b of s.buildings) {
        if (b.side === 'enemy' && b.hp > 0) {
          const size = BUILDINGS[b.type].tiles * TILE
          if (w.x >= b.c*TILE && w.x <= b.c*TILE + size && w.y >= b.r*TILE && w.y <= b.r*TILE + size) {
            attackTarget = b; break
          }
        }
      }
    }
    let gatherTarget = null
    for (const n of s.resNodes) {
      if (n.amount > 0 && Math.abs(n.c - w.c) < 1 && Math.abs(n.r - w.r) < 1) { gatherTarget = n; break }
    }
    for (const u of s.units) {
      if (!s.selection.has(u.id) || u.side !== 'player') continue
      if (attackTarget) {
        u.task = 'attack'; u.target = attackTarget
        u.tx = attackTarget.x != null ? attackTarget.x : attackTarget.c*TILE + TILE
        u.ty = attackTarget.y != null ? attackTarget.y : attackTarget.r*TILE + TILE
      } else if (gatherTarget && u.type === 'peasant') {
        u.task = 'gather'; u.target = gatherTarget
        u.tx = gatherTarget.c * TILE + TILE/2; u.ty = gatherTarget.r * TILE + TILE/2
      } else {
        u.task = 'move'; u.target = null; u.tx = w.x; u.ty = w.y
      }
    }
    if (s.selection.size) s.ping = { x: w.x, y: w.y, life: 0.6, color: attackTarget ? '#f87171' : gatherTarget ? '#fbbf24' : '#86efac' }
    sfxRef.current.pop()
  }

  const trainUnit = (buildingId, unitType) => {
    const s = stateRef.current
    const b = s.buildings.find((b) => b.id === buildingId); if (!b) return
    const info = UNITS[unitType]
    if (s.goldFloat < info.cost.g || s.woodFloat < info.cost.w) { sfxRef.current.hit(); return }
    // Units still in training count too, or a full queue goes past the cap.
    const queued = s.buildings.reduce((n, x) => n + (x.side === 'player' ? x.trainQueue.length : 0), 0)
    if (pop.used + queued + 1 > pop.cap) { sfxRef.current.hit(); return }
    s.goldFloat -= info.cost.g; s.woodFloat -= info.cost.w
    b.trainQueue.push({ type: unitType, remaining: info.buildTime })
    sfxRef.current.chirp()
    setGold(Math.floor(s.goldFloat)); setWood(Math.floor(s.woodFloat))
  }

  useEffect(() => sharpCanvas(canvasRef.current, ...(upright ? [CANVAS_H, CANVAS_W] : [CANVAS_W, CANVAS_H])), [upright])

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')

    let raf = 0
    let last = performance.now()
    let hudTimer = 0

    const revealArea = (s, cc, rr, radius) => {
      const r0 = Math.max(0, Math.floor(rr - radius))
      const r1 = Math.min(ROWS - 1, Math.ceil(rr + radius))
      const c0 = Math.max(0, Math.floor(cc - radius))
      const c1 = Math.min(COLS - 1, Math.ceil(cc + radius))
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (Math.hypot(c - cc, r - rr) <= radius) s.fog[r * COLS + c] = 2
        }
      }
    }

    const nearestTownhall = (s, u) => s.buildings
      .filter((b) => b.side === u.side && b.type === 'townhall' && b.hp > 0)
      .sort((a, b) => Math.hypot(a.c*TILE - u.x, a.r*TILE - u.y) - Math.hypot(b.c*TILE - u.x, b.r*TILE - u.y))[0]

    const moveToward = (u, dt) => {
      const dx = u.tx - u.x, dy = u.ty - u.y
      const d = Math.hypot(dx, dy)
      if (d < 1) return
      u.x += (dx / d) * u.speed * dt
      u.y += (dy / d) * u.speed * dt
    }

    const placeAIBuilding = (s, type) => {
      const info = BUILDINGS[type]
      const th = s.buildings.find((b) => b.side === 'enemy' && b.type === 'townhall' && b.hp > 0)
      if (!th) return false
      for (let tries = 0; tries < 30; tries++) {
        const c = th.c + Math.floor(Math.random() * 10) - 5
        const r = th.r + Math.floor(Math.random() * 10) - 5
        if (c < 0 || r < 0 || c + info.tiles >= COLS || r + info.tiles >= ROWS) continue
        if (occupied(s, c, r, info.tiles)) continue
        if (isBadTerrain(s, c, r, info.tiles)) continue
        addBuilding(s, c, r, type, 'enemy')
        return true
      }
      return false
    }

    const runAI = (s, dt) => {
      s.aiTimer += dt
      // Higher aggression = faster AI think cycle
      if (s.aiTimer < 0.6 / Math.max(0.2, cfgRef.current.aiAggro)) return
      s.aiTimer = 0
      const enemyPeasants = s.units.filter((u) => u.side === 'enemy' && u.type === 'peasant')
      const enemyTH = s.buildings.find((b) => b.side === 'enemy' && b.type === 'townhall' && b.hp > 0)
      if (!enemyTH) return
      if (enemyPeasants.length < 5 && enemyTH.trainQueue.length < 2 && s.enemyGold > 15) {
        s.enemyGold -= 15
        enemyTH.trainQueue.push({ type: 'peasant', remaining: 2.5 })
      }
      for (const p of enemyPeasants) {
        if (p.task === 'idle') {
          const n = s.resNodes
            .filter((rn) => rn.amount > 0)
            .sort((a, b) => Math.hypot(a.c*TILE - p.x, a.r*TILE - p.y) - Math.hypot(b.c*TILE - p.x, b.r*TILE - p.y))[0]
          if (n) { p.task = 'gather'; p.target = n; p.tx = n.c*TILE+TILE/2; p.ty = n.r*TILE+TILE/2 }
        }
      }
      const enemyFarms = s.buildings.filter((b) => b.side === 'enemy' && b.type === 'farm' && b.hp > 0).length
      const enemyBarracks = s.buildings.filter((b) => b.side === 'enemy' && b.type === 'barracks' && b.hp > 0).length
      if (enemyFarms < 2 && s.enemyGold >= 40 && s.enemyWood >= 20) {
        if (placeAIBuilding(s, 'farm')) { s.enemyGold -= 40; s.enemyWood -= 20 }
      } else if (enemyBarracks < 1 && s.enemyGold >= 80 && s.enemyWood >= 40) {
        if (placeAIBuilding(s, 'barracks')) { s.enemyGold -= 80; s.enemyWood -= 40 }
      } else if (enemyBarracks >= 1) {
        const playerArmy = s.units.filter((u) => u.side === 'player' && u.type !== 'peasant')
        const counts = { sword: 0, archer: 0, cavalry: 0 }
        for (const u of playerArmy) counts[u.type]++
        let train = 'sword'
        if (counts.cavalry >= counts.sword && counts.cavalry >= counts.archer) train = 'sword'
        else if (counts.sword >= counts.archer) train = 'archer'
        else train = 'cavalry'
        const info = UNITS[train]
        if (s.enemyGold >= info.cost.g && s.enemyWood >= info.cost.w) {
          const bar = s.buildings.find((b) => b.side === 'enemy' && b.type === 'barracks' && b.hp > 0)
          if (bar && bar.trainQueue.length < 3) {
            s.enemyGold -= info.cost.g; s.enemyWood -= info.cost.w
            bar.trainQueue.push({ type: train, remaining: info.buildTime })
          }
        }
        const enemyArmy = s.units.filter((u) => u.side === 'enemy' && u.type !== 'peasant')
        // A timid AI waits for a bigger army before it marches.
        if (enemyArmy.length >= Math.max(3, Math.round(8 - cfgRef.current.aiAggro * 3))) {
          const playerTH = s.buildings.find((b) => b.side === 'player' && b.type === 'townhall' && b.hp > 0)
          if (playerTH) {
            for (const u of enemyArmy) {
              if (u.task === 'idle') {
                u.task = 'attack'; u.target = playerTH // 'move' only parked them beside it
                u.tx = (playerTH.c + 1) * TILE
                u.ty = (playerTH.r + 1) * TILE
              }
            }
          }
        }
      }
    }

    const simulate = (dt) => {
      const s = stateRef.current
      s.elapsed += dt

      // Fog of war
      for (let i = 0; i < s.fog.length; i++) if (s.fog[i] === 2) s.fog[i] = 1
      for (const u of s.units) {
        if (u.side !== 'player') continue
        revealArea(s, u.x / TILE, u.y / TILE, cfgRef.current.fogRadius)
      }
      for (const b of s.buildings) {
        if (b.side !== 'player' || b.hp <= 0) continue
        revealArea(s, b.c + 1, b.r + 1, cfgRef.current.fogRadius + 1)
      }

      // Buildings tick
      for (const b of s.buildings) {
        if (b.hp <= 0) continue
        if (b.trainQueue.length) {
          const item = b.trainQueue[0]
          item.remaining -= dt
          if (item.remaining <= 0) {
            b.trainQueue.shift()
            const spawnC = b.c + Math.floor(BUILDINGS[b.type].tiles / 2)
            const spawnR = b.r + BUILDINGS[b.type].tiles
            addUnit(s, spawnC, spawnR, item.type, b.side)
          }
        }
        if (b.type === 'tower') {
          b.cd = Math.max(0, b.cd - dt)
          if (b.cd === 0) {
            const target = s.units.find((u) => u.side !== b.side && u.hp > 0
              && Math.hypot((b.c + 1) * TILE - u.x, (b.r + 1) * TILE - u.y) / TILE < BUILDINGS.tower.attack.range)
            if (target) {
              b.cd = BUILDINGS.tower.attack.cd
              s.projectiles.push({
                x: (b.c + 1) * TILE, y: (b.r + 1) * TILE,
                tx: target.x, ty: target.y,
                target, dmg: BUILDINGS.tower.attack.dmg, side: b.side, color: '#38bdf8',
                speed: 200, ttl: 2,
              })
            }
          }
        }
      }

      // Units tick
      for (const u of s.units) {
        if (u.hp <= 0) continue
        u.frame += dt * u.speed / TILE
        u.cd = Math.max(0, u.cd - dt)
        const info = UNITS[u.type]

        if (u.type === 'peasant') {
          if (u.task === 'gather' && u.target) {
            const n = u.target
            if (n.amount <= 0) { u.task = 'idle'; u.target = null; continue }
            const d = Math.hypot(n.c * TILE + TILE/2 - u.x, n.r * TILE + TILE/2 - u.y)
            if (d < 12) {
              const take = Math.min(n.amount, 3 * dt)
              n.amount -= take
              u.carry += take; u.carryType = n.type
              if (u.carry >= 8) {
                u.task = 'return'
                const th = nearestTownhall(s, u)
                if (th) { u.tx = (th.c + 1) * TILE; u.ty = (th.r + 1) * TILE }
              }
            } else {
              u.tx = n.c * TILE + TILE/2; u.ty = n.r * TILE + TILE/2
              moveToward(u, dt)
            }
            continue
          }
          if (u.task === 'return') {
            const d = Math.hypot(u.tx - u.x, u.ty - u.y)
            if (d < 20) {
              if (u.side === 'player') {
                if (u.carryType === 'gold') s.goldFloat += u.carry * 1.4
                else s.woodFloat += u.carry * 1.4
              } else {
                if (u.carryType === 'gold') s.enemyGold += u.carry * 1.4
                else s.enemyWood += u.carry * 1.4
              }
              u.carry = 0
              if (u.target && u.target.amount > 0) u.task = 'gather'
              else { u.task = 'idle'; u.target = null }
            } else moveToward(u, dt)
            continue
          }
        }

        if (u.task === 'attack' && u.target && (u.target.hp > 0)) {
          const t = u.target
          const tx = t.x != null ? t.x : t.c*TILE + TILE
          const ty = t.y != null ? t.y : t.r*TILE + TILE
          const d = Math.hypot(tx - u.x, ty - u.y) / TILE
          if (d <= info.range + (t.tiles ? t.tiles : 0)) {
            if (u.cd === 0) {
              u.cd = 0.9
              let dmg = info.dmg
              const mult = COUNTER[u.type]?.[t.type]
              if (mult) dmg *= mult
              t.hp -= dmg
              s.damageNums.push({ x: tx, y: ty - 8, val: Math.round(dmg), life: 0.6, color: u.side === 'player' ? '#fef08a' : '#fecaca' })
              if (info.range > 1.5) {
                s.projectiles.push({
                  x: u.x, y: u.y, tx, ty, target: t, dmg: 0, side: u.side, color: '#a3e635',
                  speed: 240, ttl: 1,
                })
              }
              if (t.hp <= 0) {
                for (let i = 0; i < 6; i++) {
                  const a = Math.random() * Math.PI * 2
                  s.particles.push({ x: tx, y: ty, vx: Math.cos(a)*50, vy: Math.sin(a)*50, life: 0.5, color: '#ef4444' })
                }
              }
            }
          } else {
            u.tx = tx; u.ty = ty
            moveToward(u, dt)
          }
          continue
        }

        if (u.task === 'move' || u.task === 'attack') {
          moveToward(u, dt)
          if (Math.hypot(u.tx - u.x, u.ty - u.y) < 4) u.task = 'idle'
          continue
        }

        if (u.task === 'idle' && u.type !== 'peasant') {
          const enemy = s.units.find((v) => v.side !== u.side && v.hp > 0 && Math.hypot(v.x - u.x, v.y - u.y) / TILE < 4.5)
          if (enemy) { u.task = 'attack'; u.target = enemy }
        }
      }

      const liveProj = []
      for (const p of s.projectiles) {
        p.ttl -= dt
        if (p.ttl <= 0) continue
        const a = Math.atan2(p.ty - p.y, p.tx - p.x)
        p.x += Math.cos(a) * p.speed * dt
        p.y += Math.sin(a) * p.speed * dt
        if (Math.hypot(p.tx - p.x, p.ty - p.y) < 8) {
          if (p.target && p.target.hp > 0 && p.dmg > 0) {
            p.target.hp -= p.dmg
            s.damageNums.push({ x: (p.target.x || p.tx), y: (p.target.y || p.ty) - 8, val: Math.round(p.dmg), life: 0.5, color: '#38bdf8' })
          }
          continue
        }
        liveProj.push(p)
      }
      s.projectiles = liveProj

      s.units = s.units.filter((u) => u.hp > 0)
      // Keep dead buildings for one frame to allow rubble, then filter
      s.buildings = s.buildings.filter((b) => b.hp > -100)

      for (const p of s.particles) {
        p.x += p.vx * dt; p.y += p.vy * dt
        p.vx *= 0.9; p.vy *= 0.9
        p.life -= dt
      }
      s.particles = s.particles.filter((p) => p.life > 0)
      if (s.ping) { s.ping.life -= dt; if (s.ping.life <= 0) s.ping = null }
      for (const d of s.damageNums) { d.life -= dt; d.y -= 12 * dt }
      s.damageNums = s.damageNums.filter((d) => d.life > 0)

      runAI(s, dt)

      const standing = (side) => s.buildings.some((b) => b.side === side && b.hp > 0 && (!cfgRef.current.victoryHQOnly || b.type === 'townhall'))
      const playerAlive = standing('player')
      const enemyAlive = standing('enemy')
      if (!playerAlive && s.running) {
        s.running = false; setStatus('over'); sfxRef.current.death()
      } else if (!enemyAlive && s.running) {
        s.running = false; setStatus('won'); sfxRef.current.win()
        const score = Math.floor(300 - s.elapsed) + s.units.filter((u) => u.side === 'player').length * 10
        s.score = Math.max(0, score)
        if (s.score > best) {
          setBest(s.score); setRecord({ label: 'New best score', was: best ? best.toLocaleString() : null })
          try { localStorage.setItem('sid-rts-best', String(s.score)) } catch { /* private mode */ }
        }
      }
    }

    const bar = (x, y, w, part, colour) => {
      ctx.fillStyle = 'rgba(8,10,16,0.75)'; ctx.beginPath(); ctx.roundRect(x - w / 2 - 0.8, y - 0.8, w + 1.6, 4.2, 2); ctx.fill()
      ctx.fillStyle = colour; ctx.beginPath(); ctx.roundRect(x - w / 2, y, Math.max(2.6, w * part), 2.6, 1.3); ctx.fill()
    }

    const draw = () => {
      const s = stateRef.current, k = Number(canvas.dataset.k)
      if (!s || !k) return
      if (artRef.current?.k !== k || artRef.current.upright !== upright) artRef.current = makeArt(k, upright)
      const art = artRef.current, { at } = art
      put(ctx, art.ground, art.w / 2, art.h / 2)

      for (const n of s.resNodes) {
        if (n.amount <= 0) continue
        const [x, y] = at((n.c + 0.5) * TILE, (n.r + 0.5) * TILE), full = 0.72 + Math.min(0.28, n.amount / 800)
        ctx.drawImage(art[n.type].img, x - 13 * full, y - 12 * full, 26 * full, 24 * full)
      }

      const middle = (b, n = BUILDINGS[b.type].tiles) => at((b.c + n / 2) * TILE, (b.r + n / 2) * TILE)
      for (const b of s.buildings) {
        const n = BUILDINGS[b.type].tiles, half = (n * TILE) / 2, [x, y] = middle(b)
        if (b.hp <= 0) { put(ctx, art.ruin[n - 2], x, y); continue }
        put(ctx, art.house[b.type][b.side], x, y)
        if (b.hp < b.maxHp) bar(x, y - half - 6, half * 1.6, b.hp / b.maxHp, b.hp / b.maxHp > 0.5 ? '#4ade80' : '#f87171')
        if (b.trainQueue.length) bar(x, y + half - 5, half * 1.6, 1 - b.trainQueue[0].remaining / UNITS[b.trainQueue[0].type].buildTime, '#7dd3fc')
      }

      if (selBuilding && hoverRef.current) {
        const { c, r } = hoverRef.current, n = BUILDINGS[selBuilding].tiles, [x, y] = middle({ c, r, type: selBuilding })
        const ok = canBuild(s, c, r, selBuilding)
        ctx.globalAlpha = 0.7; put(ctx, art.house[selBuilding].player, x, y); ctx.globalAlpha = 1
        ctx.beginPath(); ctx.roundRect(x - (n * TILE) / 2, y - (n * TILE) / 2, n * TILE, n * TILE, 6)
        ctx.fillStyle = ok ? 'rgba(134,239,172,0.24)' : 'rgba(239,68,68,0.34)'; ctx.fill()
        ctx.strokeStyle = ok ? '#86efac' : '#fca5a5'; ctx.lineWidth = 1.4; ctx.stroke()
      }

      if (s.ping) {
        const [x, y] = at(s.ping.x, s.ping.y)
        ctx.strokeStyle = s.ping.color; ctx.lineWidth = 2; ctx.globalAlpha = Math.max(0, s.ping.life / 0.6)
        ctx.beginPath(); ctx.ellipse(x, y, 4 + (0.6 - s.ping.life) * 22, (4 + (0.6 - s.ping.life) * 22) * 0.6, 0, 0, Math.PI * 2); ctx.stroke()
        ctx.globalAlpha = 1
      }

      for (const u of s.units) {
        const size = UNITS[u.type].size, [x, y] = at(u.x, u.y), [tx] = at(u.tx, u.ty)
        if (Math.abs(tx - x) > 2) u.left = tx < x
        const moving = u.task === 'move' || u.task === 'gather' || u.task === 'return' || u.task === 'attack'
        ctx.fillStyle = 'rgba(6,14,8,0.4)'
        ctx.beginPath(); ctx.ellipse(x, y + 7.5, size * 1.15, size * 0.45, 0, 0, Math.PI * 2); ctx.fill()
        if (s.selection.has(u.id)) {
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8
          ctx.beginPath(); ctx.ellipse(x, y + 7.5, size * 1.45, size * 0.72, 0, 0, Math.PI * 2); ctx.stroke()
        }
        const up = moving ? Math.abs(Math.sin(u.frame * 2)) * 1.6 : 0
        putTurned(ctx, art.unit[u.type][u.side], x, y - 0.5 - up, 0, u.left ? -1 : 1)
        if (u.type === 'peasant' && u.carry > 0) {
          ctx.fillStyle = u.carryType === 'gold' ? '#fbbf24' : '#a86a35'
          ctx.beginPath(); ctx.arc(x + (u.left ? 5 : -5), y + 1 - up, 2.8, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = 'rgba(30,18,6,0.7)'; ctx.lineWidth = 0.8; ctx.stroke()
        }
        if (u.hp < u.maxHp) bar(x, y - size - 9, size * 2.2, u.hp / u.maxHp, u.hp / u.maxHp > 0.5 ? '#4ade80' : '#f87171')
      }

      ctx.lineCap = 'round'
      for (const p of s.projectiles) {
        const [x, y] = at(p.x, p.y), [tx, ty] = at(p.tx, p.ty), n = Math.hypot(tx - x, ty - y) || 1
        ctx.strokeStyle = p.color; ctx.lineWidth = 2.2
        ctx.beginPath(); ctx.moveTo(x - ((tx - x) / n) * 8, y - ((ty - y) / n) * 8); ctx.lineTo(x, y); ctx.stroke()
      }

      for (const p of s.particles) {
        const [x, y] = at(p.x, p.y)
        ctx.globalAlpha = Math.max(0, p.life / 0.5)
        ctx.fillStyle = p.color
        ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill()
      }
      ctx.globalAlpha = 1

      // 12 px on the smallest screen, and in step with the map on a large one.
      ctx.font = `700 ${Math.max(9, (12 * art.w) / canvas.clientWidth)}px Poppins, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'
      for (const d of s.damageNums) {
        const [x, y] = at(d.x, d.y)
        ctx.globalAlpha = Math.max(0, Math.min(1, d.life / 0.35))
        ctx.strokeStyle = 'rgba(12,8,4,0.7)'; ctx.lineWidth = 2.6; ctx.strokeText(String(d.val), x, y)
        ctx.fillStyle = d.color; ctx.fillText(String(d.val), x, y)
      }
      ctx.globalAlpha = 1

      // One point per tile, blown up smoothly: the fog has soft edges.
      if (showFog) {
        const f = art.fog.getContext('2d'), img = f.createImageData(art.cols, art.rows)
        for (let r = 0; r < art.rows; r++) for (let c = 0; c < art.cols; c++) {
          const v = s.fog[art.cell(c, r)], i = (r * art.cols + c) * 4
          img.data[i] = 9; img.data[i + 1] = 14; img.data[i + 2] = 26
          img.data[i + 3] = v === 2 ? 0 : v === 1 ? 107 : 217
        }
        f.putImageData(img, 0, 0)
        ctx.drawImage(art.fog, 0, 0, art.w, art.h)
      }

      if (s.dragStart && s.dragEnd) {
        const [ax, ay] = at(s.dragStart.x, s.dragStart.y), [bx, by] = at(s.dragEnd.x, s.dragEnd.y)
        ctx.beginPath(); ctx.roundRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay), 3)
        ctx.fillStyle = 'rgba(253,224,71,0.14)'; ctx.fill()
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.3; ctx.stroke()
      }
    }

    const syncHud = () => {
      const s = stateRef.current; if (!s) return
      setGold(Math.floor(s.goldFloat))
      setWood(Math.floor(s.woodFloat))
      const used = s.units.filter((u) => u.side === 'player').length
      const cap = 6 + s.buildings.filter((b) => b.side === 'player' && b.type === 'farm' && b.hp > 0).length * BUILDINGS.farm.popCap
      setPop({ used, cap })
    }

    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = stateRef.current
      if (s && !s.paused && s.running) simulate(dt)
      draw()
      hudTimer += dt
      if (hudTimer > 0.15) { hudTimer = 0; syncHud() }
      raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [showFog, best, selBuilding, upright]) // eslint-disable-line react-hooks/exhaustive-deps

  const s = stateRef.current
  const playerTH = s?.buildings.find((b) => b.side === 'player' && b.type === 'townhall' && b.hp > 0)
  const playerBar = s?.buildings.find((b) => b.side === 'player' && b.type === 'barracks' && b.hp > 0)

  const onPause = () => {
    if (!stateRef.current) return
    stateRef.current.paused = !stateRef.current.paused
    setStatus(stateRef.current.paused ? 'paused' : 'playing')
  }
  const onRestart = () => reset()

  useGameKeys((key) => {
    const pick = { b: 'farm', v: 'barracks', t: 'tower' }[key]
    if (pick) setSelBuilding(pick)
    if (key === 'f') setShowFog((v) => !v)
    if (key === 'escape') setSelBuilding(null)
  })

  const price = ({ g, w }) => <><span className="text-amber-300"><i />{g}</span>{w > 0 && <span className="text-lime-300"><i />{w}</span>}</>
  const item = (id, cost, more) => ({ id, name: NAMES[id], hint: HINTS[id], art: <ToolArt draw={PICTURES[id]} view={VIEW[id]} />, price: price(cost), poor: gold < cost.g || wood < cost.w, ...more })
  const train = (id, house) => item(id, UNITS[id].cost, { disabled: !house, badge: house?.trainQueue.filter((q) => q.type === id).length, onPick: () => house && trainUnit(house.id, id) })
  const tools = (
    <>
      <ToolList label="Build" cols={3} pairs items={['farm', 'barracks', 'tower'].map((id) => item(id, BUILDINGS[id].cost, { on: selBuilding === id, onPick: () => setSelBuilding(id === selBuilding ? null : id) }))} />
      <ToolList label="Train" pairs items={[train('peasant', playerTH), ...['sword', 'archer', 'cavalry'].map((id) => train(id, playerBar))]} />
    </>
  )

  // The first steps, until the first peasant is at work.
  const mine = s?.units.filter((u) => u.side === 'player') || []
  const advice = selBuilding ? `Now a place for the ${NAMES[selBuilding].toLowerCase()} on the grass near your base`
    : status !== 'playing' || s.elapsed > 90 || mine.some((u) => u.task === 'gather' || u.task === 'return') ? null
      : s.selection.size ? (wide ? 'Right-click gold or wood: they gather it' : 'Tap gold or wood: they gather it') : 'Draw a box around your peasants'

  return (
    <GameShell
      title="Mini RTS"
      category="Strategy"
      score={clock(stateRef.current?.elapsed || 0)}
      best={best}
      scoreLabel="Time"
      bestLabel="Best score"
      newBest={record}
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
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Gold</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-amber-300">{gold}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Wood</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-lime-300">{wood}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Pop</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-cyan-300">{pop.used}/{pop.cap}</span>
          </div>
        </>
      }
      controls={[
        { key: 'Drag', label: 'Box select' },
        { key: 'Right-click / tap', label: 'Move / attack' },
        { key: 'B', label: 'Build farm' },
        { key: 'V', label: 'Build barracks' },
        { key: 'T', label: 'Build tower' },
        { key: 'F', label: 'Toggle fog' },
      ]}
      footer={wide && <div className="tool-group">{tools}</div>}
      overlay={status === 'over' || status === 'won' ? (
        <GameOverlay won={status === 'won'} title={status === 'won' ? 'Victory' : 'Defeated'} stats={[['Score', stateRef.current.score.toLocaleString()], ['Best', best.toLocaleString()]]} action="New game" onAction={onRestart} />
      ) : null}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board">
          <canvas
            ref={canvasRef}
            aria-label="The battlefield"
            onPointerDown={onMouseDown}
            onPointerMove={onMouseMove}
            onPointerUp={onMouseUp}
            onPointerLeave={() => { hoverRef.current = null }}
            onContextMenu={onContextMenu}
            style={{ ...(upright ? fitBoard(CANVAS_H, CANVAS_W) : fitBoard(CANVAS_W, CANVAS_H)), touchAction: 'none', cursor: selBuilding ? 'cell' : 'default' }}
          />
          {advice && <p className="board-note">{advice}</p>}
        </div>
        {!wide && <div className="tool-dock">{tools}</div>}
      </div>
    </GameShell>
  )
}
