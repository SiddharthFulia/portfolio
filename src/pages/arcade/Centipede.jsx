// Centipede — Atari 1980. 30-column × 32-row playfield (top ~24 rows are
// the mushroom field, bottom 6 are the player zone). A centipede snakes
// down through the mushrooms; shooting a middle segment splits it into
// two independent centipedes with new heads. Mushrooms block movement
// and force the centipede to descend one row.
//
// Extras:
//   • Spider ricochets through the player zone, munches mushrooms, and
//     scores 300/600/900 depending on distance.
//   • Flea drops straight down leaving a trail of fresh mushrooms.
//   • Scorpion crosses horizontally poisoning any mushroom it touches.
//     A poisoned mushroom makes the centipede plummet straight down
//     when it hits, ignoring the "descend one row" rule.
//
// Rendering: cells of 16 units with 8x8 pixel sprites on a garden bed at
// night. Mushrooms lose a bite with every shot, the centipede walks on two
// frames of legs.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Crosshair } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { backdrop, burst, glow, pixelArt, putPixels, say, seeded } from '../../components/arcade/canvasArt'
import { fitBoard } from '../../components/arcade/fitBoard'
import sharpCanvas from '../../components/arcade/sharpCanvas'
import { fixedSteps } from '../../components/arcade/fixedSteps'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'

const COLS = 30
const ROWS = 32
const CELL = 16
const PLAYER_ZONE_TOP = 26
const W = COLS * CELL
const H = ROWS * CELL

const RULES = [
  { heading: 'Goal', body: 'Destroy every segment of the descending centipede before it runs into you. Each new level respawns a fresh centipede plus more field junk to weave around.' },
  { heading: 'Controls', body: 'Arrow keys / WASD move the shooter inside the bottom zone (rows 26-31). Space fires; hold it for rapid fire.' },
  { heading: 'Scoring', body: 'Head segment = 100.\nBody segment = 10.\nMushroom (destroy) = 1.\nSpider = 300 / 600 / 900 depending on how close you were.\nFlea = 200. Scorpion = 1000. Extra life at 12,000.' },
  { heading: 'Splitting', body: 'Shooting a mid-body segment turns it into a mushroom and splits the chain in two: the front part keeps its head and the back part grows a new one. This is the core scoring loop — clearing splits fast means shooting heads.' },
  { heading: 'Enemies', body: 'Spider — ricochets through the shooter zone, munches mushrooms.\nFlea — drops straight down leaving mushroom trails; only appears when fewer than 25 healthy mushrooms are left above your zone.\nScorpion — crosses horizontally; every mushroom it touches turns poisoned and forces the centipede to plummet on contact.' },
  { heading: 'Field', body: 'Mushrooms take 4 shots to destroy and fade from red to grey. Every mushroom blocks the centipede, however worn; it descends whenever it hits one, a screen edge, or a poisoned mushroom.' },
  { heading: 'Difficulty', body: 'Easy = 8-segment centipede, slow steps, rare spider. Hard = 14 segments, fast steps, aggressive spider. Custom exposes length, step speed, spider frequency, and how many mushrooms grow back between waves.' },
]

const DIFFICULTIES = {
  Easy:   { centLength: 8,  moveEvery: 12, spiderDelay: 700, mushroomRespawn: 0.3 },
  Medium: { centLength: 10, moveEvery: 8,  spiderDelay: 400, mushroomRespawn: 0.5 },
  Hard:   { centLength: 14, moveEvery: 5,  spiderDelay: 200, mushroomRespawn: 0.8 },
}

const CUSTOM_SCHEMA = {
  centLength:      { label: 'Centipede length', min: 6,   max: 18,  step: 1,  default: 10 },
  moveEvery:       { label: 'Step interval',    min: 3,   max: 16,  step: 1,  default: 8 },
  spiderDelay:     { label: 'Spider delay',     min: 100, max: 900, step: 50, default: 400 },
  mushroomRespawn: { label: 'Shroom respawn',   min: 0.0, max: 1.0, step: 0.05, default: 0.5 },
}

// Sprites, PIXEL units per pixel. Whole rows here; the ones that are the same
// on both sides are given as their left half.
const PIXEL = CELL / 8
const whole = (rows, colours) => pixelArt(rows, colours, true)
const turned = (rows) => rows.map((r) => [...r].reverse().join(''))
const STEM = ['...Ss...', '...Ss...', '...ss...']
const CAPS = {
  4: ['..cCCc..', '.cCWCCc.', 'cCCCCWCc', 'cWCCCCCc', 'dddddddd'],
  3: ['..cCC...', '.cCWCc..', 'cCCCCCc.', 'cWCCCCCc', 'dddddddd'],
  2: ['..cC....', '.cCWc...', 'cCCCc.c.', 'cWCCCcCc', 'ddd.dddd'],
  1: ['........', '..c.....', '.cCc....', 'cWCCc.c.', 'ddd..dd.'],
}
const shroom = (stage, c, C, d) => whole([...CAPS[stage], ...STEM], { c, C, d, W: '#fff3e8', S: '#f7e4b4', s: '#b99a63' })
const SHROOMS = {
  4: shroom(4, '#ff6b7d', '#e8304c', '#8f1230'),
  3: shroom(3, '#ff9a72', '#ea5b34', '#93300f'),
  2: shroom(2, '#ffc07a', '#e08a35', '#8a4c10'),
  1: shroom(1, '#dfe3ea', '#a3aab8', '#5d6472'),
}
const POISONED = Object.fromEntries([4, 3, 2, 1].map((n) => [n, shroom(n, '#e59bff', '#b13ae8', '#5b1487')]))

const LEGS = [['.l..l...', '..l..l..'], ['...l..l.', '.l..l...']]
const SEGMENT = ['..GGGG..', '.GLLGGg.', 'GLLGGGGg', 'GGGGGGgg', '.GGGGgg.', '..gggg..']
const HEAD = ['..HHHH.a', '.HLLHWWa', 'HLLHHWEh', 'HHHHHHHh', '.HHHHhm.', '..hhhh..']
const SKIN = { L: '#c9ffb0', G: '#4cc76a', g: '#1c7a41', H: '#c6f24e', h: '#6f9a16', W: '#ffffff', E: '#101820', a: '#ff9f43', m: '#e8304c', l: '#f2a33c' }
const walk = (body, flip) => LEGS.map(([top, foot]) => whole(flip ? turned([top, ...body, foot]) : [top, ...body, foot], SKIN))
const BODY = walk(SEGMENT)
const HEADS = { 1: walk(HEAD), [-1]: walk(HEAD, true) }

const SHOOTER = pixelArt(['...W', '...R', '..WR', '..WW', '.WCC', 'WWCC', 'WWWW', 'W.dd'], { W: '#fff3c4', C: '#ffb627', R: '#ff5d5d', d: '#b36a00' })
const SPIDER = [
  ['.l...l..', 'l.l.l.SS', 'l..l.SSS', '....SSWE', 'lllSSSWW', 'l...SSSS', '..ll.sSs', '.l..l.ss', 'l..l....'],
  ['..l..l..', '.l.l.lSS', '.l..lSSS', '....SSWE', '.llSSSWW', 'l...SSSS', '.lll.sSs', 'l...l.ss', '...l....'],
].map((rows) => pixelArt(rows, { S: '#3fd4f5', s: '#14769a', l: '#7fe6fb', W: '#ffffff', E: '#0b1a2a' }))
const FLEA = pixelArt(['..FF', '.FFF', 'FFWE', 'FFFF', '.fFF', 'l.ff', '.l.f', 'l...'], { F: '#ffd35a', f: '#b9811a', l: '#ffe9a8', W: '#ffffff', E: '#2a1a00' })
const SCORPION = whole([
  '..tt............', '.t..............', '.tt.........pp..', '..tttPPPPPPpp..p',
  '...pPPPPPPPPWp..', '..ppppppppppppp.', '...l.l.l.l.l..pp', '..l.l.l.l.l.....',
], { P: '#e07bff', p: '#a02fd6', t: '#ff6ad5', l: '#c78af0', W: '#ffffff' })

// The bed: dark soil, moss and stones, and a mown strip that is yours.
const garden = backdrop((g) => {
  const next = seeded(23), zone = PLAYER_ZONE_TOP * CELL
  const soil = g.createLinearGradient(0, 0, 0, H)
  soil.addColorStop(0, '#0a1a20'); soil.addColorStop(0.6, '#0d1f1a'); soil.addColorStop(1, '#0c1a14')
  g.fillStyle = soil; g.fillRect(0, 0, W, H)
  glow(g, 90, 90, 230, '#14532d', 0.55)
  glow(g, 400, 230, 240, '#134e4a', 0.6)
  for (let i = 0; i < 620; i++) {
    g.fillStyle = ['rgba(120,190,130,0.10)', 'rgba(0,0,0,0.26)', 'rgba(210,190,140,0.07)'][Math.floor(next() * 3)]
    g.fillRect(Math.floor(next() * W / 2) * 2, Math.floor(next() * zone / 2) * 2, 2 + Math.floor(next() * 2) * 2, 2)
  }
  const lawn = g.createLinearGradient(0, zone, 0, H)
  lawn.addColorStop(0, '#1c4a2b'); lawn.addColorStop(1, '#0f2f1e')
  g.fillStyle = lawn; g.fillRect(0, zone, W, H - zone)
  g.fillStyle = 'rgba(255,255,255,0.03)'
  for (let x = 0; x < W; x += CELL * 4) g.fillRect(x, zone, CELL * 2, H - zone)
  for (let x = 0; x < W; x += 2) {
    const tall = 2 + Math.floor(next() * 4) * 2
    g.fillStyle = next() > 0.4 ? '#2f7a43' : '#215a33'
    g.fillRect(x, zone - tall, 2, tall + 2)
  }
})

const emptyField = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0))

const seedMushrooms = () => {
  const f = emptyField()
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(Math.random() * COLS)
    const y = Math.floor(Math.random() * (PLAYER_ZONE_TOP - 2)) + 1
    f[y][x] = 4
  }
  return f
}

const newCentipede = (level, baseLength = 10) => {
  const length = baseLength + Math.min(4, level - 1)
  const segs = []
  for (let i = 0; i < length; i++) {
    segs.push({ x: length - i - 1, y: 0, dir: 1, head: i === 0, plunge: false })
  }
  return segs
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export default function Centipede() {
  const canvasRef = useRef(null)
  const rafRef = useRef(0)

  useEffect(() => sharpCanvas(canvasRef.current, W, H), [])

  const [status, setStatus] = useState('ready')
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem('arcade.centipede.best') || 0))
  const [level, setLevel] = useState(1)
  const [lives, setLives] = useState(3)
  const [soundOn, setSoundOn] = useState(true)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('centipede'))
  const [customValues, setCustomValues] = useState(() => savedCustom('centipede', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const state = useRef(null)
  const keys = useRef({})
  const sfx = useMemo(() => getSfx(), [])

  const reset = useCallback(() => {
    state.current = {
      field: seedMushrooms(),
      centipedes: [newCentipede(1, cfgRef.current.centLength)],
      player: { x: COLS / 2, y: ROWS - 2 },
      bullets: [],
      spider: null,
      spiderTimer: 300,
      flea: null,
      fleaTimer: 900,
      scorpion: null,
      scorpionTimer: 1500,
      score: 0,
      lives: 3,
      level: 1,
      moveTick: 0,
      shake: 0,
      chromatic: 0,
      popups: [],
      booms: [],           // {x, y, t, size, color} in cells
      cooldown: 0,
      startCountdown: 60,
      extraLife: false,
    }
    setScore(0); setLives(3); setLevel(1); setStatus('ready')
  }, [])

  useEffect(() => { reset() }, [reset])

  useEffect(() => {
    const down = (e) => {
      keys.current[e.key] = true
      if (e.key === ' ') {
        const s = state.current; if (!s) return
        if (s.cooldown <= 0 && (status === 'playing' || status === 'ready')) {
          s.bullets.push({ x: s.player.x, y: s.player.y - 0.4, vy: -0.9 })
          s.cooldown = 6
          if (soundOn) sfx.laser()
        }
      }
      if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)) e.preventDefault()
      if (status === 'ready') setStatus('playing')
    }
    const up = (e) => { keys.current[e.key] = false }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [status, soundOn, sfx])

  const touchHold = (dir, v) => {
    keys.current[{ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }[dir]] = v
    if (v && status === 'ready') setStatus('playing')
  }
  const touchFire = () => {
    if (status !== 'playing' && status !== 'ready') return
    const s = state.current; if (!s) return
    if (s.cooldown <= 0) {
      s.bullets.push({ x: s.player.x, y: s.player.y - 0.4, vy: -0.9 })
      s.cooldown = 6
      if (soundOn) sfx.laser()
    }
    if (status === 'ready') setStatus('playing')
  }

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')

    let f = 0

    const steps = fixedSteps()
    const loop = (now) => {
      for (let n = steps(now); n > 0; n--) { f++; if (status === 'playing') step() }
      draw(f)
      rafRef.current = requestAnimationFrame(loop)
    }

    const boom = (at, color, size = 26) => state.current.booms.push({ x: at.x, y: at.y, t: 0, size, color })

    const damageMushroom = (mx, my) => {
      const s = state.current
      if (mx < 0 || mx >= COLS || my < 0 || my >= ROWS) return false
      const v = s.field[my][mx]
      if (v === 0) return false
      const sign = v < 0 ? -1 : 1
      const abs = Math.abs(v) - 1
      s.field[my][mx] = abs <= 0 ? 0 : sign * abs
      if (abs <= 0) s.score += 1
      return true
    }

    const killPlayer = () => {
      const s = state.current
      s.lives -= 1
      boom(s.player, '#ffb627', 56)
      s.shake = 22
      s.chromatic = 30
      if (soundOn) sfx.death()
      if (s.lives <= 0) {
        setLives(0)
        setStatus('over')
        const prev = Number(localStorage.getItem('arcade.centipede.best') || 0)
        if (s.score > prev) {
          localStorage.setItem('arcade.centipede.best', String(s.score))
          setBest(s.score)
        }
      } else {
        setLives(s.lives)
        s.player.x = COLS / 2
        s.player.y = ROWS - 2
        s.startCountdown = 40
      }
    }

    const step = () => {
      const s = state.current; if (!s) return
      for (const m of s.booms) m.t += 0.04
      s.booms = s.booms.filter(m => m.t < 1)
      if (s.startCountdown > 0) { s.startCountdown--; return }

      s.cooldown = Math.max(0, s.cooldown - 1)

      const speed = 0.22
      if (keys.current.ArrowLeft || keys.current.a || keys.current.A) s.player.x -= speed
      if (keys.current.ArrowRight || keys.current.d || keys.current.D) s.player.x += speed
      if (keys.current.ArrowUp || keys.current.w || keys.current.W) s.player.y -= speed
      if (keys.current.ArrowDown || keys.current.s || keys.current.S) s.player.y += speed
      s.player.x = clamp(s.player.x, 0, COLS - 1)
      s.player.y = clamp(s.player.y, PLAYER_ZONE_TOP + 0.5, ROWS - 1.5)

      for (const b of s.bullets) b.y += b.vy
      s.bullets = s.bullets.filter(b => b.y > -1)

      for (const b of s.bullets) {
        const bx = Math.round(b.x), by = Math.round(b.y)
        if (by >= 0 && by < ROWS && bx >= 0 && bx < COLS && s.field[by][bx] !== 0) {
          damageMushroom(bx, by)
          b.dead = true
        }
      }
      s.bullets = s.bullets.filter(b => !b.dead)

      // Bullet vs centipede
      for (const b of s.bullets) {
        for (let ci = 0; ci < s.centipedes.length; ci++) {
          const c = s.centipedes[ci]
          for (let i = 0; i < c.length; i++) {
            const seg = c[i]
            if (Math.abs(seg.x - b.x) < 0.5 && Math.abs(seg.y - b.y) < 0.5) {
              const pts = seg.head ? 100 : 10
              s.score += pts
              s.popups.push({ x: seg.x, y: seg.y, text: `+${pts}`, ttl: 30, color: '#ffb8de' })
              boom(seg, seg.head ? '#c6f24e' : '#4cc76a')
              s.field[Math.floor(seg.y)][Math.floor(seg.x)] = 4
              if (soundOn) sfx.hit()
              const before = c.slice(0, i)
              const after  = c.slice(i + 1)
              const newCents = []
              if (before.length) newCents.push(before)
              if (after.length) {
                after[0].head = true
                newCents.push(after)
              }
              s.centipedes.splice(ci, 1, ...newCents)
              b.dead = true
              break
            }
          }
          if (b.dead) break
        }
      }
      s.bullets = s.bullets.filter(b => !b.dead)

      // Bullet vs spider
      if (s.spider) {
        for (const b of s.bullets) {
          if (Math.abs(s.spider.x - b.x) < 0.7 && Math.abs(s.spider.y - b.y) < 0.7) {
            const d = Math.hypot(s.spider.x - s.player.x, s.spider.y - s.player.y)
            const pts = d < 2 ? 900 : d < 4 ? 600 : 300
            s.score += pts
            s.popups.push({ x: s.spider.x, y: s.spider.y, text: `+${pts}`, ttl: 45, color: '#37e0ff' })
            boom(s.spider, '#3fd4f5', 36)
            s.spider = null
            b.dead = true
            if (soundOn) sfx.boom()
            break
          }
        }
      }
      // Bullet vs flea
      if (s.flea) {
        for (const b of s.bullets) {
          if (Math.abs(s.flea.x - b.x) < 0.5 && Math.abs(s.flea.y - b.y) < 0.6) {
            s.flea.hits = (s.flea.hits || 0) + 1
            b.dead = true
            if (s.flea.hits >= 2) {
              s.score += 200
              s.popups.push({ x: s.flea.x, y: s.flea.y, text: '+200', ttl: 35, color: '#ffcf5a' })
              boom(s.flea, '#ffd35a')
              s.flea = null
              if (soundOn) sfx.hit()
            } else {
              s.flea.speed *= 2
            }
            break
          }
        }
      }
      // Bullet vs scorpion
      if (s.scorpion) {
        for (const b of s.bullets) {
          if (Math.abs(s.scorpion.x - b.x) < 0.7 && Math.abs(s.scorpion.y - b.y) < 0.7) {
            s.score += 1000
            s.popups.push({ x: s.scorpion.x, y: s.scorpion.y, text: '+1000', ttl: 45, color: '#a3ff9c' })
            boom(s.scorpion, '#e07bff', 40)
            s.scorpion = null
            b.dead = true
            if (soundOn) sfx.boom()
            break
          }
        }
      }
      s.bullets = s.bullets.filter(b => !b.dead)

      // Centipede stepping — grid-aligned, 1 tile per moveEvery frames
      s.moveTick = (s.moveTick || 0) + 1
      const moveEvery = Math.max(3, cfgRef.current.moveEvery - Math.floor(s.level / 2))
      if (s.moveTick >= moveEvery) {
        s.moveTick = 0
        for (const c of s.centipedes) {
          // Snapshot before mutation for tail-follow
          const snap = c.map(seg => ({ x: seg.x, y: seg.y, dir: seg.dir }))
          // Head
          const head = c[0]
          if (head.plunge) {
            head.y += 1
            if (head.y >= ROWS - 2) head.plunge = false
          } else {
            const nx = head.x + head.dir
            const isBoundary = nx < 0 || nx >= COLS
            const nextCell = !isBoundary && head.y >= 0 && head.y < ROWS ? s.field[head.y][nx] : 1
            if (isBoundary || nextCell !== 0) {
              if (!isBoundary && nextCell < 0) {
                head.plunge = true
                head.y += 1
              } else {
                // At the bottom it turns and climbs back to the top of your zone.
                if (head.y >= ROWS - 2) head.up = true
                else if (head.y <= PLAYER_ZONE_TOP) head.up = false
                head.y += head.up ? -1 : 1
                head.dir *= -1
              }
              if (head.y >= ROWS - 2) head.y = ROWS - 2
            } else {
              head.x = nx
            }
          }
          // Body follows previous position
          for (let i = 1; i < c.length; i++) {
            c[i].x = snap[i - 1].x
            c[i].y = snap[i - 1].y
            c[i].dir = snap[i - 1].dir
          }
        }
      }

      // Centipede vs player collision
      for (const c of s.centipedes) {
        for (const seg of c) {
          if (Math.abs(seg.x - s.player.x) < 0.7 && Math.abs(seg.y - s.player.y) < 0.7) {
            killPlayer()
            break
          }
        }
      }

      if (s.centipedes.reduce((a, c) => a + c.length, 0) === 0) {
        if (soundOn) sfx.win()
        s.level += 1
        setLevel(s.level)
        s.centipedes = [newCentipede(s.level, cfgRef.current.centLength)]
        // Mushrooms grow back between waves.
        for (let i = Math.round(cfgRef.current.mushroomRespawn * 20); i > 0; i--) {
          const mx = Math.floor(Math.random() * COLS), my = 1 + Math.floor(Math.random() * (PLAYER_ZONE_TOP - 1))
          if (s.field[my][mx] === 0) s.field[my][mx] = 4
        }
        s.startCountdown = 60
        setStatus('playing')
      }

      // Spider
      s.spiderTimer--
      if (!s.spider && s.spiderTimer <= 0) {
        const left = Math.random() < 0.5
        s.spider = {
          x: left ? 0 : COLS - 1,
          y: PLAYER_ZONE_TOP + Math.random() * (ROWS - PLAYER_ZONE_TOP - 2),
          vx: left ? 0.09 : -0.09,
          vy: (Math.random() - 0.5) * 0.09,
          munch: 0,
        }
        s.spiderTimer = cfgRef.current.spiderDelay + Math.random() * cfgRef.current.spiderDelay
      }
      if (s.spider) {
        s.spider.x += s.spider.vx
        s.spider.y += s.spider.vy
        if (s.spider.y < PLAYER_ZONE_TOP) s.spider.vy = Math.abs(s.spider.vy)
        if (s.spider.y > ROWS - 1.5) s.spider.vy = -Math.abs(s.spider.vy)
        if (s.spider.x < -1 || s.spider.x > COLS + 1) s.spider = null
        if (s.spider) {
          const mx = Math.round(s.spider.x), my = Math.round(s.spider.y)
          if (mx >= 0 && mx < COLS && my >= 0 && my < ROWS && s.field[my][mx] !== 0) {
            s.spider.munch = (s.spider.munch || 0) + 1
            if (s.spider.munch > 8) {
              s.field[my][mx] = 0
              s.spider.munch = 0
            }
          }
          if (Math.abs(s.spider.x - s.player.x) < 0.7 && Math.abs(s.spider.y - s.player.y) < 0.7) {
            killPlayer()
          }
        }
      }

      // Flea
      s.fleaTimer--
      const mushroomCount = s.field.slice(0, PLAYER_ZONE_TOP).reduce(
        (a, row) => a + row.filter(v => v > 0).length, 0)
      if (!s.flea && s.fleaTimer <= 0 && mushroomCount < 25) {
        s.flea = { x: Math.random() * COLS, y: -1, speed: 0.12, hits: 0 }
        s.fleaTimer = 700
      }
      if (s.flea) {
        s.flea.y += s.flea.speed
        const fx = Math.round(s.flea.x), fy = Math.round(s.flea.y)
        if (fy >= 0 && fy < PLAYER_ZONE_TOP && fx >= 0 && fx < COLS && Math.random() < 0.25 && s.field[fy][fx] === 0)
          s.field[fy][fx] = 4
        if (s.flea.y > ROWS) s.flea = null
        if (s.flea && Math.abs(s.flea.x - s.player.x) < 0.7 && Math.abs(s.flea.y - s.player.y) < 0.7)
          killPlayer()
      }

      // Scorpion poisons mushrooms
      s.scorpionTimer--
      if (!s.scorpion && s.scorpionTimer <= 0) {
        const y = 4 + Math.floor(Math.random() * (PLAYER_ZONE_TOP - 6))
        s.scorpion = { x: -1, y, vx: 0.12 }
        s.scorpionTimer = 1200
      }
      if (s.scorpion) {
        s.scorpion.x += s.scorpion.vx
        const sx = Math.round(s.scorpion.x), sy = Math.round(s.scorpion.y)
        if (sx >= 0 && sx < COLS && sy >= 0 && sy < ROWS && s.field[sy][sx] > 0)
          s.field[sy][sx] = -s.field[sy][sx]
        if (s.scorpion.x > COLS + 1) s.scorpion = null
      }

      for (const p of s.popups) p.ttl--
      s.popups = s.popups.filter(p => p.ttl > 0)
      if (s.shake > 0) s.shake *= 0.9
      if (s.chromatic > 0) s.chromatic *= 0.9

      if (!s.extraLife && s.score >= 12000) {
        s.extraLife = true
        s.lives += 1
        setLives(s.lives)
        s.popups.push({ x: s.player.x, y: s.player.y - 1, text: 'Extra life', ttl: 60, color: '#ffe066' })
        if (soundOn) sfx.win()
      }

      setScore(s.score)
    }

    const draw = (f) => {
      const s = state.current; if (!s) return
      ctx.save()
      const reducedEl = document.querySelector('[data-reduced-motion="true"]')
      if (!reducedEl && s.shake > 0.1) {
        ctx.translate((Math.random() - 0.5) * s.shake * 0.4, (Math.random() - 0.5) * s.shake * 0.4)
      }
      garden(ctx, W, H)

      const middle = (v) => v * CELL + CELL / 2
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const v = s.field[y][x]
          if (v !== 0) putPixels(ctx, (v < 0 ? POISONED : SHROOMS)[Math.min(4, Math.abs(v))], middle(x), middle(y), PIXEL)
        }
      }

      for (const b of s.bullets) {
        glow(ctx, middle(b.x), b.y * CELL + 3, 12, '#ffb627', 0.8)
        ctx.fillStyle = '#fff6d6'
        ctx.fillRect(middle(b.x) - 1.3, b.y * CELL - 2, 2.6, 10)
      }

      // Tail first, so the head lies on top.
      const foot = Math.floor(f / 7) % 2
      for (const c of s.centipedes) {
        for (let i = c.length - 1; i >= 0; i--) {
          const seg = c[i], art = seg.head ? HEADS[seg.dir] : BODY
          if (seg.head) glow(ctx, middle(seg.x), middle(seg.y), 17, '#c6f24e', 0.4)
          putPixels(ctx, art[(foot + i) % 2], middle(seg.x), middle(seg.y), PIXEL)
        }
      }

      if (s.spider) {
        glow(ctx, middle(s.spider.x), middle(s.spider.y), 26, '#3fd4f5', 0.4)
        putPixels(ctx, SPIDER[Math.floor(f / 6) % 2], middle(s.spider.x), middle(s.spider.y), PIXEL)
      }
      if (s.flea) {
        glow(ctx, middle(s.flea.x), middle(s.flea.y), 18, '#ffd35a', 0.45)
        putPixels(ctx, FLEA, middle(s.flea.x), middle(s.flea.y), PIXEL)
      }
      if (s.scorpion) {
        glow(ctx, middle(s.scorpion.x), middle(s.scorpion.y), 26, '#e07bff', 0.45)
        putPixels(ctx, SCORPION, middle(s.scorpion.x), middle(s.scorpion.y), PIXEL)
      }

      glow(ctx, middle(s.player.x), middle(s.player.y), 22, '#ffb627', 0.4)
      putPixels(ctx, SHOOTER, middle(s.player.x), middle(s.player.y), PIXEL)

      for (const m of s.booms) burst(ctx, middle(m.x), middle(m.y), m.t, m.size, m.color)

      for (const p of s.popups) {
        ctx.globalAlpha = Math.min(1, p.ttl / 20)
        say(ctx, p.text, middle(p.x), p.y * CELL - (30 - p.ttl) * 0.5, p.color, 14)
      }
      ctx.globalAlpha = 1

      if (s.startCountdown > 0) say(ctx, 'Ready!', W / 2, H / 2, '#d9f99d', 30, 800)

      ctx.restore()

      if (s.chromatic > 1 && !reducedEl) {
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        ctx.globalAlpha = 0.25
        ctx.fillStyle = '#ff2244'
        ctx.fillRect(0, 0, W, H)
        ctx.restore()
      }
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [status, soundOn, sfx])

  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  return (
    <GameShell
      title="Centipede"
      category="Retro"
      score={score}
      best={best}
      level={level}
      status={status}
      extraStats={
        <div className="flex flex-col items-start">
          <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Lives</span>
          <span className="text-xl sm:text-2xl font-bold tabular-nums text-emerald-300">{lives}</span>
        </div>
      }
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn(v => !v)}
      pauseKey="P"
      onPause={() => setStatus(prev => prev === 'paused' ? 'playing' : prev === 'playing' ? 'paused' : prev)}
      onRestart={reset}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      mobile={(
        <TouchPad dirs={['left', 'right', 'up', 'down']} onDir={touchHold} actions={[{ label: 'Fire', icon: Crosshair, tone: 'fire', repeat: true, onPress: touchFire }]} />
      )}
      controls={[
        { key: 'Arrows', label: 'Move' },
        { key: 'Space',  label: 'Fire' },
        { key: 'P',      label: 'Pause' },
      ]}
    >
      <canvas ref={canvasRef} className="touch-none" style={fitBoard(W, H)} />
      {status === 'ready' && <StartHint low />}
    </GameShell>
  )
}
