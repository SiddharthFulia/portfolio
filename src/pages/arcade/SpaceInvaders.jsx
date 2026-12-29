// Space Invaders — 5×11 alien grid, side-to-side march that descends
// on wall hits, UFO bonus ship, destructible bunkers, escalating
// waves with 2-frame sprite animation.
//
// Controls:
//   • ← → / A D           — move ship
//   • Z / Enter / ↑       — fire laser (Space reserved for pause)
//   • Touch buttons       — mobile
//
// Sprite atlas: aliens, cannon and saucer are small letter grids with
// light, middle and dark tones; the aliens have a two-frame waddle.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Crosshair } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import TouchPad from '../../components/arcade/TouchPad'
import { backdrop, glow, pixelArt, putPixels, say, stars } from '../../components/arcade/canvasArt'
import { fitBoard } from '../../components/arcade/fitBoard'
import sharpCanvas from '../../components/arcade/sharpCanvas'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'

const RULES = [
  { heading: 'Goal', body: 'Wipe out every alien in the 5×11 grid before they either reach your line or blast you with bombs. Clearing all 55 aliens rolls the next wave.' },
  { heading: 'Controls', body: '← / → or A / D moves your cannon. Z, ↑ or Enter fires; hold it to keep firing. At most two of your shots are in the air at once, so a miss costs you time. Space pauses. Touch users get on-screen buttons.' },
  { heading: 'Scoring', body: 'Top row (small squid) = 30 pts. Middle rows (crab) = 20 pts. Bottom rows (octopus) = 10 pts. The pink UFO pays 50, 100, 150 or 300, you never know which.' },
  { heading: 'Bunkers', body: 'Four green bunkers sit above the player. They erode with every bullet (yours OR alien bombs) that hits them, so use them sparingly.' },
  { heading: 'Alien behaviour', body: 'The whole formation shifts side-to-side and steps down when it hits a wall. Aliens speed up as their numbers thin out. From level 3, some bombs are "smart bombs" that home in on you.' },
  { heading: 'UFO', body: 'The pink saucer crosses the top every 12 to 23 seconds on Medium, more often on Hard. It is worth big points and never bombs you.' },
  { heading: 'Lives', body: 'You start with 3 lives (4 on Easy). Getting bombed costs a life, then your cannon blinks and nothing can hurt it for a second and a half. Zero lives ends the game.' },
  { heading: 'Difficulty', body: 'Easy slows the march, lowers bomb frequency and gives 4 lives. Hard nearly doubles the bombs, speeds up the march, gives you weaker bunkers and brings the UFO more often. Custom exposes march speed, fire rate, UFO frequency and bunker HP.' },
]

const DIFFICULTIES = {
  Easy:   { stepBase: 60, shootChance: 0.18, ufoInterval: 800, bunkerHp: 4, lives: 4 },
  Medium: { stepBase: 45, shootChance: 0.30, ufoInterval: 500, bunkerHp: 3 },
  Hard:   { stepBase: 30, shootChance: 0.55, ufoInterval: 300, bunkerHp: 2 },
}

const CUSTOM_SCHEMA = {
  stepBase:    { label: 'March interval (lower = faster)', min: 10, max: 80,  step: 2,    default: 45 },
  shootChance: { label: 'Bomb frequency',                  min: 0.05, max: 0.9, step: 0.05, default: 0.3 },
  ufoInterval: { label: 'UFO interval',                    min: 150, max: 1500, step: 50, default: 500 },
  bunkerHp:    { label: 'Bunker HP',                       min: 1,   max: 6,   step: 1,    default: 3 },
}

const W = 800
const H = 600
const ROWS = 5
const COLS = 11
const CELL_W = 42
const CELL_H = 34
const PLAYER_Y = H - 60
const PLAYER_W = 46
const PLAYER_H = 20
const BULLET_SPEED = 8
const BOMB_SPEED   = 3

// Sprite atlas: left halves, mirrored by pixelArt(), drawn at PIXEL units.
const PIXEL = 3
const SQUID = ['.....L', '....LL', '..LLMM', '.LMMMM', 'LMWEMM', 'LMWEMM', 'MMMMMM', '.DMDDM']
const CRAB  = ['.LLLLL', 'LLMMMM', 'LMWEMM', 'MMWEMM', 'MMMMMM']
const OCTO  = ['...LLL', '.LLMMM', 'LMMMMM', 'LMWWEM', 'MMWWEM', 'MMMMMM', 'DDDMMD']
const FRAMES = {
  squid: [[...SQUID, 'D..D..', '.D..D.'], [...SQUID, '.D.D..', 'D...D.']],
  crab:  [['L.....', '.L....', ...CRAB, 'D.MMMM', 'D.D...', '...DD.'], ['.L....', '.L....', ...CRAB, 'DDMMMM', '..D...', '.DD...']],
  octo:  [[...OCTO, '..DD..', '.DD..D', 'DD....'], [...OCTO, '.DD.D.', '.D...D', '..DD..']],
}
const alien = (kind, L, M, D) => FRAMES[kind].map((rows) => pixelArt(rows, { L, M, D, W: '#ffffff', E: '#12081f' }))
const SPECIES = [
  { art: alien('squid', '#fbd5ff', '#e879f9', '#a21caf'), color: '#f0abfc', points: 30 },
  { art: alien('crab', '#fff0b3', '#fbbf24', '#c2620c'), color: '#fbbf24', points: 20 },
  { art: alien('crab', '#fff0b3', '#fbbf24', '#c2620c'), color: '#fbbf24', points: 20 },
  { art: alien('octo', '#b6fbdc', '#34d399', '#0d8a60'), color: '#34d399', points: 10 },
  { art: alien('octo', '#b6fbdc', '#34d399', '#0d8a60'), color: '#34d399', points: 10 },
]
const CANNON = pixelArt(
  ['.......W', '......LL', '......LL', '.LLLLLLL', 'LMMMMMMM', 'MMMMMMMM', 'MDDMDDMD', 'DDDDDDDD'],
  { L: '#c9fbff', M: '#2ec4d6', D: '#11687e', W: '#ffffff' },
)
const saucer = (W, B) => pixelArt(
  ['.....LLL', '...LLCCC', '..LMCCCC', '.MMMMMMM', 'MWMBMWMB', '.DDDDDDD', '..DD...D'],
  { L: '#fbd5ff', M: '#d946ef', D: '#86198f', C: '#ffe3fb', W, B },
)
const SAUCER = [saucer('#fff7c2', '#701a75'), saucer('#701a75', '#fff7c2')]

const BUNKER_SPRITE = [
  '000111111111000',
  '011111111111110',
  '111111111111111',
  '111111111111111',
  '111111000111111',
  '111110000011111',
  '111100000001111',
]
// Light, middle and dark stone, by the hits a piece still takes.
const STONE = { 1: ['#fde68a', '#d99a2b', '#8a5a12'], 2: ['#d9f99d', '#84b52b', '#4a6b12'], 3: ['#86efac', '#22a559', '#136b3a'] }

// Pictures of the bunkers, four pixels to a piece. Repainted from the cells.
const drawBunker = (ctx, b) => {
  b.art ??= document.createElement('canvas')
  const cols = b.cells[0].length, rows = b.cells.length
  b.art.width = cols * 2; b.art.height = rows * 2
  const g = b.art.getContext('2d')
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hp = b.cells[r][c]
      if (hp <= 0) continue
      const [light, mid, dark] = STONE[Math.min(3, Math.ceil(hp))]
      g.fillStyle = mid
      g.fillRect(c * 2, r * 2, 2, 2)
      g.fillStyle = dark
      g.fillRect(c * 2 + ((r + c) % 2), r * 2 + 1, 1, 1)
      if (!(b.cells[r - 1]?.[c] > 0)) { g.fillStyle = light; g.fillRect(c * 2, r * 2, 2, 1) }
    }
  }
  putPixels(ctx, b.art, b.x + cols * b.cellSize / 2, b.y + rows * b.cellSize / 2, b.cellSize / 2)
}

// Night over the outpost: stars, a ringed planet, hills and lit ground.
const night = backdrop((g) => {
  const sky = g.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#040a1c'); sky.addColorStop(0.55, '#0a2036'); sky.addColorStop(0.9, '#125059'); sky.addColorStop(1, '#125059')
  g.fillStyle = sky; g.fillRect(0, 0, W, H)
  glow(g, 160, 210, 360, '#4c1d95', 0.4)
  glow(g, W / 2, H - 20, 520, '#2dd4bf', 0.2)
  stars(g, W, 470, 190, 21)

  g.save()
  g.translate(664, 236)
  glow(g, 0, 0, 180, '#7dd3fc', 0.22)
  const ball = g.createRadialGradient(-26, -30, 8, 0, 0, 74)
  ball.addColorStop(0, '#3f6c8a'); ball.addColorStop(0.6, '#1f4260'); ball.addColorStop(1, '#0d2740')
  g.fillStyle = ball
  g.beginPath(); g.arc(0, 0, 72, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(165,215,240,0.2)'; g.lineWidth = 5
  g.beginPath(); g.ellipse(0, 0, 118, 24, -0.35, -0.42, Math.PI + 0.42); g.stroke()
  g.restore()

  const hills = (base, high, color, seed) => {
    g.fillStyle = color
    g.beginPath(); g.moveTo(0, H)
    for (let x = 0; x <= W; x += 8) g.lineTo(x, base - high * (0.5 + 0.3 * Math.sin(x * 0.012 + seed) + 0.2 * Math.sin(x * 0.031 + seed * 3)))
    g.lineTo(W, H); g.fill()
  }
  hills(548, 74, '#0e3a48', 1.4)
  hills(560, 46, '#0a2a37', 4.1)
  const ground = g.createLinearGradient(0, PLAYER_Y + 22, 0, H)
  ground.addColorStop(0, '#14505a'); ground.addColorStop(1, '#051a22')
  g.fillStyle = ground; g.fillRect(0, PLAYER_Y + 22, W, H)
  g.fillStyle = 'rgba(153,246,228,0.7)'; g.fillRect(0, PLAYER_Y + 22, W, 1.5)
  g.fillStyle = 'rgba(153,246,228,0.16)'
  for (let i = 1; i < 4; i++) g.fillRect(0, PLAYER_Y + 22 + i * i * 3.4, W, 1)
})

export default function SpaceInvaders() {
  const canvasRef = useRef(null)
  const sfx = useRef(getSfx()).current

  const [score, setScore] = useState(0)
  const [level, setLevel] = useState(1)
  const [status, setStatus] = useState('playing')
  const [soundOn, setSoundOn] = useState(true)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('space-invaders'))
  const [customValues, setCustomValues] = useState(() => savedCustom('space-invaders', CUSTOM_SCHEMA))
  const cfg = useMemo(
    () => difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty] || DIFFICULTIES.Medium,
    [difficulty, customValues],
  )
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])
  const [lives, setLives] = useState(() => cfg.lives || 3)

  const stateRef = useRef({
    player: { x: W / 2 - PLAYER_W / 2, hit: 0 },
    aliens: [],
    bullets: [],
    bombs: [],
    bunkers: [],
    ufo: null,
    ufoTimer: 500,
    dir: 1,
    stepTimer: 0,
    stepInterval: 45,
    animFrame: 0,
    particles: [],
    popups: [],
    shake: 0,
    keys: { left: false, right: false, fire: false },
    fireCd: 0,
    reduced: false,
  })

  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  const buildWave = useCallback((lvl) => {
    const aliens = []
    const startX = 80, startY = 80
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        aliens.push({
          r, c,
          x: startX + c * (CELL_W + 8),
          y: startY + r * (CELL_H + 6),
          alive: true,
          species: SPECIES[r],
        })
      }
    }
    const bunkers = []
    for (let i = 0; i < 4; i++) {
      const bx = 80 + i * (W - 160 - BUNKER_SPRITE[0].length * 6) / 3
      const by = H - 160
      const bunkerHp = cfgRef.current.bunkerHp || 3
      const cells = BUNKER_SPRITE.map((row) => row.split('').map((v) => v === '1' ? bunkerHp : 0))
      bunkers.push({ x: bx, y: by, cells, cellSize: 6 })
    }
    const s = stateRef.current
    s.aliens = aliens; s.bunkers = bunkers
    s.bullets = []; s.bombs = []
    const ufoBase = cfgRef.current.ufoInterval || 500
    s.ufo = null; s.ufoTimer = ufoBase * 0.8 + Math.random() * ufoBase * 0.8
    s.dir = 1; s.stepTimer = 0
    s.stepInterval = Math.max(6, (cfgRef.current.stepBase || 45) - lvl * 3)
    s.animFrame = 0
  }, [])

  const reset = useCallback(() => {
    setScore(0); setLevel(1); setLives(cfgRef.current.lives || 3); setStatus('playing')
    stateRef.current.player = { x: W / 2 - PLAYER_W / 2, hit: 0 }
    buildWave(1)
  }, [buildWave])

  useEffect(() => { buildWave(1) }, [buildWave])

  useEffect(() => sharpCanvas(canvasRef.current, W, H), [])

  // Input.
  useEffect(() => {
    const s = stateRef.current
    const kd = (e) => {
      if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') s.keys.left = true
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') s.keys.right = true
      if (e.code === 'KeyZ' || e.code === 'Enter' || e.code === 'ArrowUp') { s.keys.fire = true; e.preventDefault() }
    }
    const ku = (e) => {
      if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') s.keys.left = false
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') s.keys.right = false
      if (e.code === 'KeyZ' || e.code === 'Enter' || e.code === 'ArrowUp') s.keys.fire = false
    }
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [])

  // Main loop.
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let raf = 0
    let last = performance.now()
    stateRef.current.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const spawnParticles = (x, y, color, n = 20, spd = 3) => {
      const s = stateRef.current
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const v = 0.6 + Math.random() * spd
        s.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.025 + Math.random() * 0.03, size: 1 + Math.random() * 2.2, color })
      }
    }
    const shake = (v) => {
      if (stateRef.current.reduced) return
      stateRef.current.shake = Math.min(20, stateRef.current.shake + v)
    }
    const popup = (x, y, text, color) => stateRef.current.popups.push({ x, y, t: 1, text, color: color || '#fef3c7' })

    const erode = (x, y, radius) => {
      for (const b of stateRef.current.bunkers) {
        const cs = b.cellSize
        for (let r = 0; r < b.cells.length; r++) {
          for (let c = 0; c < b.cells[r].length; c++) {
            if (b.cells[r][c] <= 0) continue
            const cx = b.x + c * cs + cs / 2
            const cy = b.y + r * cs + cs / 2
            if (Math.hypot(cx - x, cy - y) < radius) b.cells[r][c] = Math.max(0, b.cells[r][c] - 2)
          }
        }
      }
    }
    const bunkerHit = (x, y) => {
      for (const b of stateRef.current.bunkers) {
        const cs = b.cellSize
        const cx = Math.floor((x - b.x) / cs)
        const cy = Math.floor((y - b.y) / cs)
        if (cy >= 0 && cy < b.cells.length && cx >= 0 && cx < b.cells[0].length && b.cells[cy][cx] > 0) {
          erode(x, y, cs * 1.6); return true
        }
      }
      return false
    }

    const tick = (now) => {
      let dt = (now - last) / 16.666; last = now
      if (dt > 3) dt = 3
      const s = stateRef.current

      if (status === 'playing') {
        const spd = 5 * dt
        if (s.keys.left)  s.player.x -= spd
        if (s.keys.right) s.player.x += spd
        s.player.x = Math.max(20, Math.min(W - PLAYER_W - 20, s.player.x))

        s.fireCd -= dt
        if (s.keys.fire && s.fireCd <= 0 && s.bullets.length < 2) {
          s.bullets.push({ x: s.player.x + PLAYER_W / 2, y: PLAYER_Y - 4 })
          s.fireCd = 22
          sfx.laser()
        }

        s.stepTimer += dt
        if (s.stepTimer >= s.stepInterval) {
          s.stepTimer = 0
          s.animFrame = (s.animFrame + 1) % 2
          const step = 10
          let hitEdge = false
          const alive = s.aliens.filter((a) => a.alive)
          for (const a of alive) {
            const nx = a.x + s.dir * step
            if (nx < 20 || nx + CELL_W > W - 20) hitEdge = true
          }
          if (hitEdge) {
            s.dir *= -1
            for (const a of s.aliens) a.y += 14
          } else {
            for (const a of s.aliens) a.x += s.dir * step
          }
          const bottoms = new Map()
          for (const a of alive) {
            const prev = bottoms.get(a.c)
            if (!prev || a.y > prev.y) bottoms.set(a.c, a)
          }
          const candidates = [...bottoms.values()]
          if (candidates.length && Math.random() < (cfgRef.current.shootChance || 0.3) + level * 0.05) {
            const bomber = candidates[Math.floor(Math.random() * candidates.length)]
            const type = Math.random() < 0.15 && level >= 3 ? 'smart' : 'plain'
            s.bombs.push({ x: bomber.x + CELL_W / 2, y: bomber.y + CELL_H, type, vx: 0, wobble: Math.random() * Math.PI * 2 })
          }
          sfx.beep({ freq: 90 + s.animFrame * 40, type: 'square', dur: 0.06, gain: 0.03 })
        }

        const aliveCount = s.aliens.filter((a) => a.alive).length
        s.stepInterval = Math.max(4, ((cfgRef.current.stepBase || 45) - level * 3) * (aliveCount / (ROWS * COLS)) + 6)

        for (const b of s.bullets) b.y -= BULLET_SPEED * dt
        s.bullets = s.bullets.filter((b) => {
          if (b.y < 0) return false
          if (bunkerHit(b.x, b.y)) { spawnParticles(b.x, b.y, '#84cc16', 6, 1.5); return false }
          for (const a of s.aliens) {
            if (!a.alive) continue
            if (b.x > a.x && b.x < a.x + CELL_W && b.y > a.y && b.y < a.y + CELL_H) {
              a.alive = false
              setScore((v) => v + a.species.points)
              popup(a.x + CELL_W / 2, a.y, `+${a.species.points}`, a.species.color)
              spawnParticles(a.x + CELL_W / 2, a.y + CELL_H / 2, a.species.color, 20, 3)
              shake(1.5); sfx.boom()
              return false
            }
          }
          if (s.ufo && b.x > s.ufo.x - 22 && b.x < s.ufo.x + 22 && b.y > s.ufo.y - 8 && b.y < s.ufo.y + 12) {
            const pts = [50, 100, 150, 300][Math.floor(Math.random() * 4)]
            setScore((v) => v + pts)
            popup(s.ufo.x, s.ufo.y, `+${pts}`, '#f0abfc')
            spawnParticles(s.ufo.x, s.ufo.y, '#f0abfc', 40, 4)
            shake(4); s.ufo = null; sfx.win()
            return false
          }
          return true
        })

        for (const bm of s.bombs) {
          if (bm.type === 'smart') {
            const targetX = s.player.x + PLAYER_W / 2
            bm.vx += Math.sign(targetX - bm.x) * 0.06 * dt
            bm.vx *= 0.98
            bm.x += bm.vx * dt
          } else {
            bm.wobble += 0.2 * dt
            bm.x += Math.sin(bm.wobble) * 0.3 * dt
          }
          bm.y += BOMB_SPEED * dt * (bm.type === 'smart' ? 1.3 : 1)
        }
        s.bombs = s.bombs.filter((bm) => {
          if (bm.y > H) return false
          if (bunkerHit(bm.x, bm.y)) { spawnParticles(bm.x, bm.y, '#fca5a5', 8, 2); return false }
          if (bm.y > PLAYER_Y && bm.x > s.player.x && bm.x < s.player.x + PLAYER_W && s.player.hit <= 0) {
            s.player.hit = 90
            spawnParticles(s.player.x + PLAYER_W / 2, PLAYER_Y + PLAYER_H / 2, '#f43f5e', 40, 4)
            shake(8); sfx.death()
            setLives((v) => {
              const nl = v - 1
              if (nl <= 0) setStatus('over')
              return nl
            })
            return false
          }
          return true
        })
        if (s.player.hit > 0) s.player.hit -= dt

        s.ufoTimer -= dt
        if (s.ufoTimer <= 0 && !s.ufo) {
          const fromLeft = Math.random() < 0.5
          s.ufo = { x: fromLeft ? -30 : W + 30, y: 50, vx: fromLeft ? 2 : -2 }
          s.ufoTimer = (cfgRef.current.ufoInterval || 500) * 1.4 + Math.random() * (cfgRef.current.ufoInterval || 500) * 1.4
          sfx.chirp()
        }
        if (s.ufo) {
          s.ufo.x += s.ufo.vx * dt
          if (s.ufo.x < -60 || s.ufo.x > W + 60) s.ufo = null
        }

        if (s.aliens.some((a) => a.alive && a.y + CELL_H > PLAYER_Y - 20)) {
          setStatus('over'); sfx.death()
        }
        if (aliveCount === 0) {
          setLevel((l) => l + 1)
          buildWave(level + 1)
          s.popups.push({ x: W / 2, y: H / 2, t: 1, text: `Wave ${level + 1}`, color: '#ffffff', big: true })
          sfx.win()
        }

        s.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.06 * dt; p.life -= p.decay * dt })
        s.particles = s.particles.filter((p) => p.life > 0)
        s.popups.forEach((p) => { p.y -= 0.6 * dt; p.t -= 0.014 * dt })
        s.popups = s.popups.filter((p) => p.t > 0)
        s.shake *= Math.pow(0.86, dt)
      }

      // Render.
      night(ctx, W, H)

      const shakeX = s.shake ? (Math.random() - 0.5) * s.shake : 0
      const shakeY = s.shake ? (Math.random() - 0.5) * s.shake : 0
      ctx.save()
      ctx.translate(shakeX, shakeY)

      for (const a of s.aliens) {
        if (a.alive) putPixels(ctx, a.species.art[s.animFrame], a.x + CELL_W / 2, a.y + CELL_H / 2, PIXEL)
      }

      for (const b of s.bunkers) drawBunker(ctx, b)

      for (const b of s.bullets) {
        glow(ctx, b.x, b.y - 2, 16, '#fbbf24', 0.7)
        ctx.fillStyle = '#fffbe6'
        ctx.fillRect(b.x - 1.5, b.y - 9, 3, 14)
      }

      for (const bm of s.bombs) {
        const smart = bm.type === 'smart'
        glow(ctx, bm.x, bm.y, smart ? 20 : 15, smart ? '#e879f9' : '#f43f5e', 0.75)
        ctx.fillStyle = smart ? '#fbd5ff' : '#fecdd3'
        if (smart) {
          ctx.beginPath()
          ctx.moveTo(bm.x, bm.y - 8); ctx.lineTo(bm.x + 5, bm.y); ctx.lineTo(bm.x, bm.y + 8); ctx.lineTo(bm.x - 5, bm.y)
          ctx.fill()
        } else {
          const side = Math.floor(bm.y / 12) % 2 ? 1.5 : -1.5
          for (let i = 0; i < 4; i++) ctx.fillRect(bm.x - 1.5 + (i % 2 ? side : -side), bm.y - 7 + i * 3.8, 3, 4)
        }
      }

      if (s.ufo) {
        glow(ctx, s.ufo.x, s.ufo.y + 2, 44, '#e879f9', 0.45)
        putPixels(ctx, SAUCER[Math.floor(now / 160) % 2], s.ufo.x, s.ufo.y + 2, PIXEL)
      }

      if (!(s.player.hit > 0 && Math.floor(s.player.hit / 5) % 2 === 0)) {
        glow(ctx, s.player.x + PLAYER_W / 2, PLAYER_Y + 12, 46, '#22d3ee', 0.3)
        putPixels(ctx, CANNON, s.player.x + PLAYER_W / 2, PLAYER_Y + PLAYER_H / 2, PIXEL)
      }

      for (const p of s.particles) {
        ctx.globalAlpha = Math.max(0, p.life)
        ctx.fillStyle = p.color
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
      }
      ctx.globalAlpha = 1
      for (const pu of s.popups) {
        ctx.globalAlpha = Math.max(0, pu.t)
        say(ctx, pu.text, pu.x, pu.y, pu.color, pu.big ? 34 : 16, pu.big ? 800 : 700)
      }
      ctx.globalAlpha = 1

      ctx.restore()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [status, level, lives, buildWave, sfx])

  // The buttons under the board set the same keys as the keyboard.
  const hold = (key, on) => { stateRef.current.keys[key] = on }
  const mobilePad = (
    <TouchPad dirs={['left', 'right']} onDir={hold} actions={[{ label: 'Fire', icon: Crosshair, tone: 'fire', onHold: (on) => hold('fire', on) }]} />
  )

  return (
    <GameShell
      slug="space-invaders"
      title="Space Invaders"
      category="Arcade"
      score={score} level={level} status={status}
      extraStats={<div className="flex flex-col items-start"><span className="text-[10px] uppercase tracking-widest text-ink-1/40 font-mono">Lives</span><span className="font-poppins font-black tabular-nums text-lg sm:text-xl text-emerald-300">{lives}</span></div>}
      soundOn={soundOn} onSoundToggle={() => setSoundOn((v) => !v)}
      onRestart={reset}
      onPause={() => setStatus((s) => s === 'paused' ? 'playing' : (s === 'playing' ? 'paused' : s))}
      controls={[
        { key: '← →', label: 'Move' },
        { key: 'Z', label: 'Fire' },
        { key: 'Space', label: 'Pause' },
      ]}
      mobile={mobilePad}
      subtitle="Waddling squids, marching crabs, one lonely cannon. Duck the smart bombs, cover under bunkers, chase the pink UFO."
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
    >
      <canvas ref={canvasRef} style={fitBoard(W, H)} />
    </GameShell>
  )
}
