// TowerDefense.jsx — grid-based tower defense.
// Fixed enemy path drawn as a tiled cobblestone road on grass tiles.
// Four tower types with distinct attack patterns, three-tier upgrades,
// gold economy, wave preview, boss every 10 waves.
//
// Rendered on a single <canvas>. All simulation happens in refs so we
// don't rerender React on every frame — HUD state comes from a small
// snapshot pushed ten times a second. The drawings are in tower-defense/art.js.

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
import { Button } from '../../components/ui'
import { drawBase, drawCave, drawGround, drawKeep, ENEMIES, HEADS, TOPS, towerPicture } from './tower-defense/art'
import { RULES, DIFFICULTIES, CUSTOM_SCHEMA } from './tower-defense/rules'
import './tower-defense/tower-defense.css'

// ── Grid & path ────────────────────────────────────────────────
const COLS = 20
const ROWS = 12
const TILE = 36            // one tile in the units of the game
const CANVAS_W = COLS * TILE
const CANVAS_H = ROWS * TILE

// Enemy path — cells the road passes through, in order. Enemies walk from
// the first cell (left edge) to the last (right edge). Everything not on
// the path is buildable grass.
const PATH = [
  [0, 6], [1, 6], [2, 6], [3, 6],
  [3, 5], [3, 4], [3, 3], [3, 2],
  [4, 2], [5, 2], [6, 2], [7, 2],
  [7, 3], [7, 4], [7, 5], [7, 6], [7, 7], [7, 8], [7, 9],
  [8, 9], [9, 9], [10, 9], [11, 9], [12, 9],
  [12, 8], [12, 7], [12, 6], [12, 5], [12, 4], [12, 3],
  [13, 3], [14, 3], [15, 3], [16, 3],
  [16, 4], [16, 5], [16, 6], [16, 7], [16, 8], [16, 9],
  [17, 9], [18, 9], [19, 9],
]
const PATH_SET = new Set(PATH.map(([c, r]) => `${c},${r}`))
const PATH_POINTS = PATH.map(([c, r]) => ({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 }))
const isOnPath = (c, r) => PATH_SET.has(`${c},${r}`)

// ── Tower catalogue ────────────────────────────────────────────
const TOWERS = {
  arrow: {
    name: 'Arrow',
    accent: '#fbbf24',
    desc: 'Fast single-shot. Cheap and reliable.',
    tiers: [
      { cost: 40,  range: 3.4, dmg: 12,  fire: 0.55, projSpeed: 12, splash: 0 },
      { cost: 60,  range: 3.8, dmg: 22,  fire: 0.45, projSpeed: 14, splash: 0 },
      { cost: 110, range: 4.2, dmg: 40,  fire: 0.35, projSpeed: 16, splash: 0 },
    ],
  },
  cannon: {
    name: 'Cannon',
    accent: '#f97316',
    desc: 'Slow shell + splash damage.',
    tiers: [
      { cost: 70,  range: 2.8, dmg: 32,  fire: 1.2,  projSpeed: 7,  splash: 1.1 },
      { cost: 90,  range: 3.2, dmg: 55,  fire: 1.0,  projSpeed: 8,  splash: 1.3 },
      { cost: 150, range: 3.6, dmg: 95,  fire: 0.9,  projSpeed: 9,  splash: 1.5 },
    ],
  },
  frost: {
    name: 'Frost',
    accent: '#67e8f9',
    desc: 'Chills a wide radius. Low damage.',
    tiers: [
      { cost: 55,  range: 2.6, dmg: 6,   fire: 0.9,  projSpeed: 10, splash: 1.6, slow: 0.55, slowDur: 1.3 },
      { cost: 80,  range: 3.0, dmg: 11,  fire: 0.8,  projSpeed: 11, splash: 1.9, slow: 0.42, slowDur: 1.6 },
      { cost: 140, range: 3.4, dmg: 18,  fire: 0.7,  projSpeed: 12, splash: 2.2, slow: 0.28, slowDur: 2.0 },
    ],
  },
  lightning: {
    name: 'Lightning',
    accent: '#a78bfa',
    desc: 'Chains between up to 4 enemies.',
    tiers: [
      { cost: 90,  range: 3.2, dmg: 20,  fire: 0.9,  projSpeed: 0,  chain: 2 },
      { cost: 120, range: 3.6, dmg: 34,  fire: 0.8,  projSpeed: 0,  chain: 3 },
      { cost: 190, range: 4.0, dmg: 60,  fire: 0.7,  projSpeed: 0,  chain: 4 },
    ],
  },
}
const TOWER_KEYS = Object.keys(TOWERS)
const TOWER_PICTURES = Object.fromEntries(TOWER_KEYS.map((k) => [k, towerPicture(k, TOWERS[k].accent)]))

function buildWave(n) {
  const isBoss = n % 10 === 0
  const count = isBoss ? 1 + Math.floor(n / 10) : 6 + Math.min(30, Math.floor(n * 1.4))
  const enemies = []
  for (let i = 0; i < count; i++) {
    const roll = Math.random()
    // Every kind keeps its share. Runners used to grow until no tank was left.
    const runner = n >= 3 ? Math.min(0.35, 0.15 + n * 0.01) : 0
    const tank = runner + (n >= 5 ? 0.12 : 0)
    const shielded = tank + (n >= 8 ? 0.1 : 0)
    let type = 'grunt'
    if (isBoss && i === 0) type = 'boss'
    else if (roll < runner) type = 'runner'
    else if (roll < tank) type = 'tank'
    else if (roll < shielded) type = 'shielded'
    enemies.push({ type, at: i * 0.55 })
  }
  return { n, enemies, isBoss }
}

const ENEMY_KINDS = {
  grunt:    { hp: 40,  speed: 1.6, gold: 5,  color: '#f87171', size: 10 },
  runner:   { hp: 26,  speed: 3.0, gold: 6,  color: '#fbbf24', size: 8 },
  tank:     { hp: 120, speed: 1.0, gold: 12, color: '#94a3b8', size: 13 },
  shielded: { hp: 60,  speed: 1.4, gold: 10, color: '#c4b5fd', size: 11, armor: 0.4 },
  boss:     { hp: 900, speed: 0.8, gold: 80, color: '#ef4444', size: 18 },
}
const ENEMY_PICTURES = Object.fromEntries(Object.entries(ENEMY_KINDS).map(([k, { size }]) => [k, (ctx) => ENEMIES[k](ctx, size)]))

function scaleEnemy(kind, wave, hpScale = 1) {
  const s = (1 + Math.pow(wave, 1.35) * 0.055) * hpScale
  return {
    hp: Math.round(kind.hp * s),
    maxHp: Math.round(kind.hp * s),
    speed: kind.speed * (1 + Math.min(0.6, wave * 0.02)),
    gold: kind.gold + Math.floor(wave * 0.6),
    color: kind.color,
    size: kind.size,
    armor: kind.armor || 0,
  }
}

// Every drawing at the scale of the canvas. The road leads from edge to edge.
function makeArt(k, upright) {
  const at = upright ? (x, y) => [y, x] : (x, y) => [x, y]
  const [w, h] = upright ? [CANVAS_H, CANVAS_W] : [CANVAS_W, CANVAS_H]
  const road = [[-TILE / 2, PATH_POINTS[0].y], ...PATH_POINTS.map((p) => [p.x, p.y]), [CANVAS_W + TILE / 2, PATH_POINTS.at(-1).y]].map(([x, y]) => at(x, y))
  const each = (list, make) => Object.fromEntries(Object.entries(list).map(([id, v]) => [id, make(id, v)]))
  return {
    k, upright, at, w, h,
    ground: sprite(k, w, h, (ctx) => { ctx.translate(-w / 2, -h / 2); drawGround(ctx, w, h, TILE, road) }),
    cave: sprite(k, 46, 46, drawCave),
    keep: sprite(k, 52, 62, drawKeep),
    base: each(TOWERS, (id, t) => t.tiers.map((_, tier) => sprite(k, 40, 44, (ctx) => drawBase(ctx, tier, t.accent)))),
    head: each(HEADS, (id, draw) => [0, 1, 2].map((tier) => sprite(k, 52, 52, (ctx) => draw(ctx, tier)))),
    top: each(TOPS, (id, draw) => [0, 1, 2].map((tier) => sprite(k, 52, 72, (ctx) => draw(ctx, tier)))),
    enemy: each(ENEMY_KINDS, (id, { size }) => sprite(k, size * 4, size * 4, (ctx) => ENEMIES[id](ctx, size))),
    chilled: each(ENEMY_KINDS, (id, { size }) => sprite(k, size * 4, size * 4, (ctx) => {
      ENEMIES[id](ctx, size)
      ctx.globalCompositeOperation = 'source-atop'
      ctx.fillStyle = 'rgba(103,232,249,0.55)'
      ctx.fillRect(-size * 2, -size * 2, size * 4, size * 4)
    })),
  }
}

export default function TowerDefense() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('tower-defense'))
  const [customValues, setCustomValues] = useState(() => savedCustom('tower-defense', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const canvasRef = useRef(null)
  const sfxRef = useRef(getSfx())

  const [gold, setGold] = useState(() => cfg.startGold)
  const [lives, setLives] = useState(20)
  const [wave, setWave] = useState(0)
  const [best, setBest] = useState(0)
  const [status, setStatus] = useState('ready')
  const [selectedType, setSelectedType] = useState('arrow')
  const [selectedTower, setSelectedTower] = useState(null)
  const hoverRef = useRef(null) // read by the draw loop; a state would restart it on every move
  const artRef = useRef(null)
  const [soundOn, setSoundOn] = useState(true)
  const [inWave, setInWave] = useState(false)
  const [nextWavePreview, setNextWavePreview] = useState(buildWave(1))

  const stateRef = useRef({
    towers: [], enemies: [], projectiles: [], zaps: [],
    particles: [], damageNums: [], spawnQueue: [],
    waveT: 0, running: true, paused: false, tick: 0,
    goldFloat: cfg.startGold, livesFloat: 20,
  })

  useEffect(() => { sfxRef.current.setEnabled(soundOn) }, [soundOn])
  useEffect(() => { try { setBest(Number(localStorage.getItem('sid-td-best') || 0)) } catch {} }, [])

  const syncHud = useCallback(() => {
    const s = stateRef.current
    setGold(Math.floor(s.goldFloat))
    setLives(Math.floor(s.livesFloat))
  }, [])

  const reset = useCallback(() => {
    stateRef.current.towers = []
    stateRef.current.enemies = []
    stateRef.current.projectiles = []
    stateRef.current.zaps = []
    stateRef.current.particles = []
    stateRef.current.damageNums = []
    stateRef.current.spawnQueue = []
    stateRef.current.waveT = 0
    stateRef.current.goldFloat = cfgRef.current.startGold
    stateRef.current.livesFloat = 20
    stateRef.current.running = true
    stateRef.current.paused = false
    setGold(cfgRef.current.startGold); setLives(20); setWave(0); setInWave(false)
    setSelectedTower(null); setStatus('ready')
    setNextWavePreview(buildWave(1))
  }, [])

  const startWave = useCallback(() => {
    if (inWave || status === 'over') return
    const n = wave + 1
    const w = nextWavePreview.n === n ? nextWavePreview : buildWave(n) // the one that was announced
    stateRef.current.spawnQueue = w.enemies.map((e) => ({ ...e }))
    stateRef.current.waveT = 0
    setInWave(true); setWave(n); setStatus('playing')
    setNextWavePreview(buildWave(n + 1))
    sfxRef.current.chirp()
  }, [inWave, status, wave, nextWavePreview])

  const placeTower = useCallback((c, r) => {
    const s = stateRef.current
    if (isOnPath(c, r)) return
    if (s.towers.some((t) => t.c === c && t.r === r)) return
    const info = TOWERS[selectedType].tiers[0]
    const cost = Math.round(info.cost * cfgRef.current.upgradeMult)
    if (s.goldFloat < cost) { sfxRef.current.hit(); return }
    s.goldFloat -= cost
    s.towers.push({ c, r, type: selectedType, tier: 0, cd: 0 })
    sfxRef.current.coin()
    setGold(Math.floor(s.goldFloat))
  }, [selectedType])

  const upgradeTower = useCallback((idx) => {
    const s = stateRef.current
    const t = s.towers[idx]
    if (!t || t.tier >= 2) return
    const nextInfo = TOWERS[t.type].tiers[t.tier + 1]
    const cost = Math.round(nextInfo.cost * cfgRef.current.upgradeMult)
    if (s.goldFloat < cost) { sfxRef.current.hit(); return }
    s.goldFloat -= cost
    t.tier += 1
    sfxRef.current.coin()
    setGold(Math.floor(s.goldFloat))
  }, [])

  const sellTower = useCallback((idx) => {
    const s = stateRef.current
    const t = s.towers[idx]; if (!t) return
    let refund = 0
    for (let i = 0; i <= t.tier; i++) refund += TOWERS[t.type].tiers[i].cost
    refund = Math.floor(refund * 0.65 * Math.min(1, cfgRef.current.upgradeMult))
    s.goldFloat += refund
    s.towers.splice(idx, 1)
    setGold(Math.floor(s.goldFloat))
    setSelectedTower(null)
    sfxRef.current.pop()
  }, [])

  const wide = useWide()
  const upright = useUpright()

  const tileAt = (e) => {
    const { x, y } = boardPoint(e, CANVAS_W, CANVAS_H, upright)
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE)
    return c < 0 || c >= COLS || r < 0 || r >= ROWS ? null : { c, r }
  }
  const onCanvasClick = (e) => {
    const t = tileAt(e); if (!t) return
    const existingIdx = stateRef.current.towers.findIndex((q) => q.c === t.c && q.r === t.r)
    if (existingIdx !== -1) { setSelectedTower(existingIdx === selectedTower ? null : existingIdx); return }
    if (selectedTower != null) { setSelectedTower(null); return } // beside the open card: only closes it
    if (isOnPath(t.c, t.r)) { sfxRef.current.hit(); return }
    placeTower(t.c, t.r)
  }

  useEffect(() => sharpCanvas(canvasRef.current, ...(upright ? [CANVAS_H, CANVAS_W] : [CANVAS_W, CANVAS_H])), [upright])

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')

    let raf = 0
    let last = performance.now()
    let hudTimer = 0

    const applyDamage = (enemy, dmg, s) => {
      const eff = dmg * (1 - (enemy.armor || 0))
      enemy.hp -= eff
      s.damageNums.push({ x: enemy.x + (Math.random()*10-5), y: enemy.y - 10, val: Math.round(eff), life: 0.7 })
    }

    const explode = (x, y, color, s) => {
      for (let i = 0; i < 22; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = 60 + Math.random() * 120
        s.particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life: 0.5 + Math.random()*0.3, color, size: 3 })
      }
    }

    const tick = (dt) => {
      const s = stateRef.current
      s.tick += dt
      s.waveT += dt
      while (s.spawnQueue.length && s.spawnQueue[0].at <= s.waveT) {
        const spec = s.spawnQueue.shift()
        const kind = ENEMY_KINDS[spec.type]
        const scaled = scaleEnemy(kind, wave, cfgRef.current.hpScale)
        s.enemies.push({
          pathIdx: 0, t: 0,
          x: PATH_POINTS[0].x, y: PATH_POINTS[0].y,
          type: spec.type, ...scaled,
          slow: 1, slowUntil: 0,
        })
      }

      const survivors = []
      for (const e of s.enemies) {
        if (e.hp <= 0) {
          s.goldFloat += e.gold
          for (let i = 0; i < 8; i++) {
            const a = Math.random() * Math.PI * 2
            s.particles.push({ x: e.x, y: e.y, vx: Math.cos(a)*60, vy: Math.sin(a)*60, life: 0.5, color: e.color, size: 3 })
          }
          continue
        }
        const slowFactor = s.tick < e.slowUntil ? e.slow : 1
        const from = PATH_POINTS[e.pathIdx]
        const to = PATH_POINTS[e.pathIdx + 1]
        if (!to) {
          s.livesFloat -= e.type === 'boss' ? 5 : 1
          sfxRef.current.hit(); continue
        }
        const segLen = Math.hypot(to.x - from.x, to.y - from.y)
        const step = (e.speed * slowFactor * TILE * 0.9) * dt
        e.t += step / segLen
        if (e.t >= 1) {
          e.t = 0; e.pathIdx += 1
          if (!PATH_POINTS[e.pathIdx + 1]) {
            s.livesFloat -= e.type === 'boss' ? 5 : 1
            sfxRef.current.hit(); continue
          }
        }
        const nfrom = PATH_POINTS[e.pathIdx]
        const nto = PATH_POINTS[e.pathIdx + 1]
        e.x = nfrom.x + (nto.x - nfrom.x) * e.t
        e.y = nfrom.y + (nto.y - nfrom.y) * e.t
        survivors.push(e)
      }
      s.enemies = survivors

      for (const t of s.towers) {
        const info = TOWERS[t.type].tiers[t.tier]
        t.cd -= dt
        if (t.cd > 0) continue
        const tx = t.c * TILE + TILE / 2
        const ty = t.r * TILE + TILE / 2
        let bestE = null; let bestScore = -Infinity
        for (const e of s.enemies) {
          const dx = e.x - tx, dy = e.y - ty
          const d = Math.hypot(dx, dy) / TILE
          if (d > info.range) continue
          const score = e.pathIdx * 100 + e.t * 100
          if (score > bestScore) { bestScore = score; bestE = e }
        }
        if (!bestE) continue
        t.cd = info.fire
        const angle = Math.atan2(bestE.y - ty, bestE.x - tx)
        t.angle = angle
        if (t.type === 'lightning') {
          const chainPts = [{ x: tx, y: ty }]
          const hit = new Set()
          let cur = bestE
          for (let i = 0; i < info.chain; i++) {
            if (!cur) break
            hit.add(cur)
            applyDamage(cur, info.dmg, s)
            chainPts.push({ x: cur.x, y: cur.y })
            let next = null; let nd = Infinity
            for (const e of s.enemies) {
              if (hit.has(e) || e.hp <= 0) continue
              const d = Math.hypot(e.x - cur.x, e.y - cur.y) / TILE
              if (d < 2.2 && d < nd) { nd = d; next = e }
            }
            cur = next
          }
          s.zaps.push({ chain: chainPts, ttl: 0.15 })
          sfxRef.current.chirp()
        } else {
          s.projectiles.push({
            x: tx, y: ty,
            vx: Math.cos(angle) * info.projSpeed * TILE,
            vy: Math.sin(angle) * info.projSpeed * TILE,
            dmg: info.dmg, splash: info.splash,
            slow: info.slow || 0, slowDur: info.slowDur || 0,
            color: TOWERS[t.type].accent, target: bestE, trail: [],
            type: t.type, ttl: 1.5,
          })
          if (t.type === 'arrow') sfxRef.current.pop()
          else if (t.type === 'cannon') sfxRef.current.hit()
          else if (t.type === 'frost') sfxRef.current.chirp()
        }
      }

      const liveProj = []
      for (const p of s.projectiles) {
        p.ttl -= dt
        if (p.ttl <= 0) continue
        p.trail.push({ x: p.x, y: p.y })
        if (p.trail.length > 6) p.trail.shift()
        if (p.target && p.target.hp > 0) {
          const a = Math.atan2(p.target.y - p.y, p.target.x - p.x)
          const sp = Math.hypot(p.vx, p.vy)
          const dvx = Math.cos(a) * sp, dvy = Math.sin(a) * sp
          p.vx = p.vx * 0.85 + dvx * 0.15
          p.vy = p.vy * 0.85 + dvy * 0.15
        }
        p.x += p.vx * dt; p.y += p.vy * dt
        let impacted = null
        for (const e of s.enemies) {
          if (e.hp <= 0) continue
          if (Math.hypot(e.x - p.x, e.y - p.y) < e.size + 4) { impacted = e; break }
        }
        if (impacted) {
          if (p.splash) {
            for (const e of s.enemies) {
              const d = Math.hypot(e.x - p.x, e.y - p.y) / TILE
              if (d <= p.splash) {
                const scale = 1 - Math.min(1, d / p.splash) * 0.4
                applyDamage(e, p.dmg * scale, s)
                if (p.slow) { e.slow = Math.min(e.slow, p.slow); e.slowUntil = s.tick + p.slowDur }
              }
            }
            explode(p.x, p.y, p.color, s)
            sfxRef.current.boom()
          } else {
            applyDamage(impacted, p.dmg, s)
            for (let i = 0; i < 4; i++) {
              const a = Math.random() * Math.PI * 2
              s.particles.push({ x: p.x, y: p.y, vx: Math.cos(a)*40, vy: Math.sin(a)*40, life: 0.3, color: p.color, size: 2 })
            }
          }
          continue
        }
        if (p.x < -20 || p.x > CANVAS_W + 20 || p.y < -20 || p.y > CANVAS_H + 20) continue
        liveProj.push(p)
      }
      s.projectiles = liveProj

      for (const z of s.zaps) z.ttl -= dt
      s.zaps = s.zaps.filter((z) => z.ttl > 0)
      for (const p of s.particles) {
        p.x += p.vx * dt; p.y += p.vy * dt
        p.vx *= 0.92; p.vy *= 0.92
        p.life -= dt
      }
      s.particles = s.particles.filter((p) => p.life > 0)
      for (const d of s.damageNums) { d.life -= dt; d.y -= 20 * dt }
      s.damageNums = s.damageNums.filter((d) => d.life > 0)

      if (s.spawnQueue.length === 0 && s.enemies.length === 0 && inWave) {
        s.goldFloat += 30 + wave * 3
        setInWave(false); setStatus('ready')
        sfxRef.current.win()
      }
      if (s.livesFloat <= 0 && s.running) {
        s.livesFloat = 0; s.running = false
        setStatus('over')
        sfxRef.current.death()
        try {
          if (wave > best) { localStorage.setItem('sid-td-best', String(wave)); setBest(wave) }
        } catch {}
      }
    }

    const draw = () => {
      const s = stateRef.current
      const k = Number(canvas.dataset.k)
      if (!k) return
      if (artRef.current?.k !== k || artRef.current.upright !== upright) artRef.current = makeArt(k, upright)
      const art = artRef.current, { at } = art
      put(ctx, art.ground, art.w / 2, art.h / 2)
      const [caveX, caveY] = at(PATH_POINTS[0].x - 4, PATH_POINTS[0].y)
      put(ctx, art.cave, caveX, upright ? 18 : caveY - 5)

      const ring = (x, y, range, colour, dash) => {
        ctx.beginPath(); ctx.arc(x, y, range * TILE, 0, Math.PI * 2)
        ctx.fillStyle = colour + '1f'; ctx.fill()
        ctx.strokeStyle = colour + 'cc'; ctx.lineWidth = 1.4
        if (dash) ctx.setLineDash([5, 4])
        ctx.stroke(); ctx.setLineDash([])
      }
      const tower = (type, tier, x, y, angle, kick = 0) => {
        put(ctx, art.base[type][tier], x, y)
        if (art.head[type]) putTurned(ctx, art.head[type][tier], x - Math.cos(angle) * kick * 4, y - 1 - Math.sin(angle) * kick * 4, angle)
        else put(ctx, art.top[type][tier], x, y - 1)
      }

      const hover = hoverRef.current
      const taken = hover && s.towers.some((t) => t.c === hover.c && t.r === hover.r)
      if (hover) {
        const [x, y] = at(hover.c * TILE + TILE / 2, hover.r * TILE + TILE / 2)
        const free = !isOnPath(hover.c, hover.r)
        ctx.beginPath(); ctx.roundRect(x - TILE / 2 + 1, y - TILE / 2 + 1, TILE - 2, TILE - 2, 7)
        ctx.fillStyle = free ? 'rgba(255,255,255,0.14)' : 'rgba(239,68,68,0.28)'; ctx.fill()
        ctx.strokeStyle = free ? 'rgba(255,255,255,0.55)' : 'rgba(252,165,165,0.8)'; ctx.lineWidth = 1.2; ctx.stroke()
        if (free && !taken) {
          ring(x, y, TOWERS[selectedType].tiers[0].range, TOWERS[selectedType].accent)
          ctx.globalAlpha = 0.65
          tower(selectedType, 0, x, y, -0.5)
          ctx.globalAlpha = 1
        }
      }

      s.towers.forEach((t, idx) => {
        const info = TOWERS[t.type].tiers[t.tier]
        const [x, y] = at(t.c * TILE + TILE / 2, t.r * TILE + TILE / 2)
        if (selectedTower === idx) ring(x, y, info.range, TOWERS[t.type].accent, true)
        const [ax, ay] = at(Math.cos(t.angle ?? -0.5), Math.sin(t.angle ?? -0.5)), want = Math.atan2(ay, ax)
        const off = Math.atan2(Math.sin(want - (t.shown ?? want)), Math.cos(want - (t.shown ?? want)))
        t.shown = (t.shown ?? want) + off * 0.3 // turns there, not in one jump
        tower(t.type, t.tier, x, y, t.shown, Math.max(0, t.cd / info.fire - 0.75) * 4)
      })

      const bars = []
      for (const e of s.enemies) {
        const [x, y0] = at(e.x, e.y), y = y0 - Math.abs(Math.sin(s.tick * e.speed * 4 + e.pathIdx)) * 2
        const next = PATH_POINTS[e.pathIdx + 1] || PATH_POINTS[e.pathIdx], [nx] = at(next.x, next.y)
        if (nx < x - 0.5) e.left = true; else if (nx > x + 0.5) e.left = false
        ctx.fillStyle = 'rgba(20,12,4,0.35)'
        ctx.beginPath(); ctx.ellipse(x, y0 + e.size * 0.95, e.size * 0.95, e.size * 0.36, 0, 0, Math.PI * 2); ctx.fill()
        putTurned(ctx, (s.tick < e.slowUntil ? art.chilled : art.enemy)[e.type], x, y, 0, e.left ? -1 : 1)
        if (e.hp < e.maxHp || e.type === 'boss') bars.push([x, y - e.size * (e.type === 'boss' ? 1.75 : 1.45) - 3, e.size, e.hp / e.maxHp])
      }
      const [keepX, keepY] = at(PATH_POINTS.at(-1).x, PATH_POINTS.at(-1).y)
      put(ctx, art.keep, keepX + (upright ? 0 : -3), keepY - 8)
      for (const [x, y, size, part] of bars) {
        const w = size * 2.3
        ctx.fillStyle = 'rgba(8,10,16,0.78)'
        ctx.beginPath(); ctx.roundRect(x - w / 2 - 1, y - 1, w + 2, 5.4, 2.7); ctx.fill()
        ctx.fillStyle = part > 0.5 ? '#4ade80' : part > 0.25 ? '#fbbf24' : '#f87171'
        ctx.beginPath(); ctx.roundRect(x - w / 2, y, Math.max(3.4, w * part), 3.4, 1.7); ctx.fill()
      }

      ctx.lineCap = 'round'
      for (const p of s.projectiles) {
        const [x, y] = at(p.x, p.y), from = p.trail[0]
        if (from) {
          const [fx, fy] = at(from.x, from.y)
          ctx.strokeStyle = p.color; ctx.globalAlpha = 0.35; ctx.lineWidth = p.type === 'arrow' ? 2 : 5
          ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(x, y); ctx.stroke()
          ctx.globalAlpha = 1
        }
        if (p.type === 'arrow') {
          const [vx, vy] = at(p.vx, p.vy), n = Math.hypot(vx, vy) || 1
          ctx.strokeStyle = '#fff7df'; ctx.lineWidth = 2.4
          ctx.beginPath(); ctx.moveTo(x - (vx / n) * 9, y - (vy / n) * 9); ctx.lineTo(x, y); ctx.stroke()
        } else {
          ctx.fillStyle = p.type === 'cannon' ? '#1b2230' : '#d8fbff'
          ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = p.color; ctx.lineWidth = 1.4; ctx.stroke()
        }
      }

      for (const z of s.zaps) {
        for (const [w, col] of [[6, 'rgba(139,92,246,0.45)'], [2, '#f5efff']]) {
          ctx.strokeStyle = col; ctx.lineWidth = w; ctx.globalAlpha = Math.max(0, z.ttl / 0.15)
          ctx.beginPath()
          z.chain.forEach((p, i) => {
            const [x, y] = at(p.x, p.y)
            if (!i) { ctx.moveTo(x, y - 17); return }
            const [bx, by] = at(z.chain[i - 1].x, z.chain[i - 1].y)
            ctx.lineTo((x + bx) / 2 + Math.random() * 12 - 6, (y + by) / 2 + Math.random() * 12 - 6)
            ctx.lineTo(x, y)
          })
          ctx.stroke()
        }
      }

      for (const p of s.particles) {
        const [x, y] = at(p.x, p.y)
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.5))
        ctx.fillStyle = p.color
        ctx.beginPath(); ctx.arc(x, y, p.size * 0.8, 0, Math.PI * 2); ctx.fill()
      }
      ctx.globalAlpha = 1

      // 12 px on the smallest screen, and in step with the map on a large one.
      ctx.font = `700 ${Math.max(11, (12 * art.w) / canvas.clientWidth)}px Poppins, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'
      for (const d of s.damageNums) {
        const [x, y] = at(d.x, d.y)
        ctx.globalAlpha = Math.max(0, Math.min(1, d.life / 0.4))
        ctx.strokeStyle = 'rgba(12,8,4,0.7)'; ctx.lineWidth = 3
        ctx.strokeText(String(d.val), x, y)
        ctx.fillStyle = '#fef3c7'
        ctx.fillText(String(d.val), x, y)
      }
      ctx.globalAlpha = 1
    }

    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = stateRef.current
      if (!s.paused && s.running) tick(dt)
      draw()
      hudTimer += dt
      if (hudTimer > 0.1) { hudTimer = 0; syncHud() }
      raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [selectedType, selectedTower, inWave, wave, best, syncHud, upright])

  // Between waves a countdown runs; starting early pays 2 gold per second left.
  const [countdown, setCountdown] = useState(null)
  useEffect(() => {
    if (inWave || wave === 0 || status !== 'ready') return
    const left = countdown ?? cfg.waveInterval
    if (countdown === null) { setCountdown(left); return }
    if (left <= 0) { startWave(); return }
    const id = setTimeout(() => setCountdown(left - 1), 1000)
    return () => clearTimeout(id)
  }, [inWave, wave, status, countdown, cfg.waveInterval, startWave])
  useEffect(() => { if (inWave || wave === 0) setCountdown(null) }, [inWave, wave])

  const startNow = () => {
    if (inWave || status === 'over' || stateRef.current.paused) return
    if (countdown > 0) { stateRef.current.goldFloat += countdown * 2; syncHud() }
    startWave()
  }

  useGameKeys((key, e) => {
    const picks = { 1: 'arrow', 2: 'cannon', 3: 'frost', 4: 'lightning' }
    if (picks[key]) setSelectedType(picks[key])
    if (key === 'u' && selectedTower != null) upgradeTower(selectedTower)
    if (key === 's' && selectedTower != null) sellTower(selectedTower)
    if (key === 'escape') setSelectedTower(null)
    if (key === ' ') { e.preventDefault(); startNow() }
  })

  const costOf = (tier) => Math.round(tier.cost * cfg.upgradeMult)

  const onPause = () => {
    const s = stateRef.current
    s.paused = !s.paused
    setStatus(s.paused ? 'paused' : (inWave ? 'playing' : 'ready'))
  }

  const onRestart = () => {
    stateRef.current.running = true
    stateRef.current.paused = false
    reset()
  }

  const towerAtSelected = selectedTower != null ? stateRef.current.towers[selectedTower] : null

  const extraStats = (
    <>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Gold</span>
        <span className="text-xl sm:text-2xl font-bold tabular-nums text-amber-300">{gold}</span>
      </div>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Lives</span>
        <span className="text-xl sm:text-2xl font-bold tabular-nums text-rose-300">{lives}</span>
      </div>
    </>
  )

  const over = status === 'over'
  const kinds = Object.entries(nextWavePreview.enemies.reduce((n, e) => ({ ...n, [e.type]: (n[e.type] || 0) + 1 }), {}))
  const tools = (
    <>
      <ToolList
        label="Towers"
        items={TOWER_KEYS.map((id) => ({
          id,
          name: TOWERS[id].name,
          hint: TOWERS[id].desc,
          art: <ToolArt draw={TOWER_PICTURES[id]} view={44} />,
          price: <span className="text-amber-300"><i />{costOf(TOWERS[id].tiers[0])}</span>,
          poor: gold < costOf(TOWERS[id].tiers[0]),
          on: id === selectedType,
          onPick: () => setSelectedType(id),
        }))}
      />
      <div className="td-wave">
        <div className="td-next" title={`Wave ${nextWavePreview.n}`}>
          <span>{inWave ? 'Then' : 'Next'}</span>
          {kinds.map(([kind, n]) => <span key={kind} aria-label={`${n} ${kind}`}><ToolArt draw={ENEMY_PICTURES[kind]} view={ENEMY_KINDS[kind].size * 3.2} size={22} />{n}</span>)}
        </div>
        <Button variant="primary" onClick={startNow} disabled={inWave || over}>
          {inWave ? `Wave ${wave} is on` : countdown > 0 ? (wide ? `Start now, +${countdown * 2} gold (${countdown} s)` : `+${countdown * 2} gold (${countdown} s)`) : `Start wave ${nextWavePreview.n}`}
        </Button>
      </div>
    </>
  )

  // The card of a picked tower stands beside it, on the side with more room.
  const card = towerAtSelected && (() => {
    const { type, tier, c, r } = towerAtSelected
    const [cols, rows, x, y] = upright ? [ROWS, COLS, r, c] : [COLS, ROWS, c, r]
    const up = y > rows / 2
    const next = TOWERS[type].tiers[tier + 1]
    return (
      <div className="td-card" data-up={up || undefined} style={{ '--x': `${((x + 0.5) / cols) * 100}%`, [up ? 'bottom' : 'top']: `${(((up ? rows - y : y + 1) + 0.2) / rows) * 100}%` }}>
        <div className="td-card-name"><b style={{ color: TOWERS[type].accent }}>{TOWERS[type].name}</b> stage {tier + 1} of 3</div>
        <Button variant="success" disabled={!next || gold < costOf(next)} onClick={() => upgradeTower(selectedTower)}>{next ? `Upgrade ${costOf(next)}` : 'Top stage'}</Button>
        <Button variant="danger" onClick={() => sellTower(selectedTower)}>Sell</Button>
      </div>
    )
  })()

  return (
    <GameShell
      title="Tower Defense"
      category="Strategy"
      score={wave}
      best={best}
      scoreLabel="Wave"
      bestLabel="Best wave"
      status={status}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((v) => !v)}
      onRestart={onRestart}
      pauseKey="P"
      onPause={onPause}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      extraStats={extraStats}
      controls={[
        { key: '1-4', label: 'Pick tower type' },
        { key: 'Click', label: 'Place / select' },
        { key: 'U', label: 'Upgrade' },
        { key: 'S', label: 'Sell' },
        { key: 'Space', label: 'Start next wave' },
      ]}
      footer={wide && <div className="tool-group">{tools}</div>}
      overlay={status === 'over' ? (
        <GameOverlay title="They got through" stats={[['Wave', wave], ['Best wave', best]]} action="Try again" onAction={onRestart} />
      ) : null}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board">
          <div className="relative" style={upright ? fitBoard(CANVAS_H, CANVAS_W) : fitBoard(CANVAS_W, CANVAS_H)}>
            <canvas
              ref={canvasRef}
              className="block h-full w-full cursor-crosshair"
              aria-label="The map with the road"
              onClick={onCanvasClick}
              onPointerMove={(e) => { hoverRef.current = e.pointerType === 'mouse' ? tileAt(e) : null }}
              onPointerLeave={() => { hoverRef.current = null }}
            />
            {card}
          </div>
          {wave === 0 && !stateRef.current.towers.length && !over && <p className="board-note">Pick a tower, then a place beside the road</p>}
        </div>
        {!wide && <div className="tool-dock">{tools}</div>}
      </div>
    </GameShell>
  )
}
