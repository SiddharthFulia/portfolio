// Missile Command — 6 defended cities, incoming ICBMs from above,
// cursor-aim + click-to-launch counter-missiles from 3 silos. MIRVs
// split, smart bombs dodge counter-missile blasts, ammo management.
//
// Controls:
//   • Mouse / touch — aim
//   • Click / tap   — fire counter missile from nearest silo with ammo
//   • Q / A / E     — force fire from left / mid / right silo (with mouse aim)
//   • Space         — pause (shell)
//
// Every missile is a warhead + smoke trail (not a stick line). Cities
// have lit skylines. Silos show their missiles and the number left.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import GameShell from '../../components/arcade/GameShell'
import { backdrop, glow, say, seeded, stamps, stars } from '../../components/arcade/canvasArt'
import { fitBoard } from '../../components/arcade/fitBoard'
import sharpCanvas from '../../components/arcade/sharpCanvas'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'

const RULES = [
  { heading: 'Goal', body: 'Keep at least one of your six cities alive. Every wave rains more ICBMs from the sky — clear them with counter-missiles before they land.' },
  { heading: 'Controls', body: 'Aim with the mouse (or touch). Click / tap to launch a counter-missile from the nearest silo with ammo. Q, A, E force-fire from the left, middle, and right silo respectively at wherever you are aiming. Space pauses.' },
  { heading: 'Scoring', body: 'Every downed ICBM is worth 25 pts (plain) or 50 pts (smart bomb). Surviving cities pay a wave bonus at the end. Unused counter-missiles also cash in.' },
  { heading: 'Silos & ammo', body: 'Three silos with 10 counter-missiles each per wave (15 on Easy, 7 on Hard). A silo that gets hit is destroyed and can no longer fire this wave. Ammo refills at the start of every new wave.' },
  { heading: 'Incoming missile types', body: '• Plain ICBM: straight-line dive to a random ground target.\n• MIRV (from level 2, ~20%): splits into 3 warheads midway.\n• Smart bomb (from level 3, ~15%): steers around your counter-missile explosions.' },
  { heading: 'Explosions', body: 'A counter-missile detonates into an expanding fireball. Any ICBM caught inside is destroyed. Chain kills by placing the blast where several missiles converge.' },
  { heading: 'Difficulty', body: 'Easy halves the missiles per wave and gives each silo 15 shots. Hard nearly doubles them, raises MIRV and smart-bomb chances, and leaves 7 shots per silo. Custom exposes incoming rate, MIRV chance, smart-bomb chance and silo ammo.' },
]

const DIFFICULTIES = {
  Easy:   { incomingRate: 0.5, mirvChance: 0.10, smartChance: 0.05, siloAmmo: 15 },
  Medium: { incomingRate: 1.0, mirvChance: 0.20, smartChance: 0.15, siloAmmo: 10 },
  Hard:   { incomingRate: 1.8, mirvChance: 0.35, smartChance: 0.30, siloAmmo: 7 },
}

const CUSTOM_SCHEMA = {
  incomingRate: { label: 'ICBMs per wave ×',  min: 0.3, max: 3.0, step: 0.1,  default: 1.0 },
  mirvChance:   { label: 'MIRV chance',       min: 0,   max: 0.7, step: 0.05, default: 0.20 },
  smartChance:  { label: 'Smart-bomb chance', min: 0,   max: 0.6, step: 0.05, default: 0.15 },
  siloAmmo:     { label: 'Silo ammo',         min: 3,   max: 20,  step: 1,    default: 10 },
}

const W = 800
const H = 600
const GROUND_Y = H - 60
const SILO_POS = [80, W / 2, W - 80]

const cityOffsets = [
  160, 240, 340, // left cluster
  460, 560, 660, // right cluster
]

const rand = (a, b) => a + Math.random() * (b - a)

const upDown = (g, y, h, ...colors) => {
  const l = g.createLinearGradient(0, y, 0, y + h)
  colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c))
  return l
}

// The last light of the day over the bay: moon, far hills, a sleeping town
// behind them, and the ground the cities stand on.
const dusk = backdrop((g) => {
  g.fillStyle = upDown(g, 0, GROUND_Y, '#060a22', '#0d1036', '#24144c', '#4c1f57', '#8a3350')
  g.fillRect(0, 0, W, H)
  glow(g, W / 2, GROUND_Y + 20, 520, '#fb7185', 0.2)
  glow(g, 620, 130, 300, '#4338ca', 0.4)
  stars(g, W, 400, 210, 3)

  glow(g, 128, 108, 110, '#fde9c8', 0.3)
  const moon = g.createRadialGradient(118, 98, 4, 128, 108, 30)
  moon.addColorStop(0, '#fffaf0'); moon.addColorStop(1, '#d9c3ae')
  g.fillStyle = moon
  g.beginPath(); g.arc(128, 108, 27, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(148,120,120,0.35)'
  for (const [x, y, r] of [[118, 114, 6], [136, 100, 4.5], [134, 120, 3.4], [122, 97, 3]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }

  const hills = (base, high, color, seed) => {
    g.fillStyle = color
    g.beginPath(); g.moveTo(0, H)
    for (let x = 0; x <= W; x += 6) g.lineTo(x, base - high * (0.5 + 0.32 * Math.sin(x * 0.009 + seed) + 0.18 * Math.sin(x * 0.027 + seed * 2)))
    g.lineTo(W, H); g.fill()
  }
  hills(GROUND_Y, 118, 'rgba(58,26,84,0.85)', 0.6)
  const next = seeded(11)
  for (let x = 0; x < W; x += 11) {
    const h = 14 + next() * 34
    g.fillStyle = '#2a1442'
    g.fillRect(x, GROUND_Y - 6 - h, 9 + next() * 5, h + 8)
    g.fillStyle = 'rgba(255,205,150,0.5)'
    for (let i = 0; i < 3; i++) if (next() > 0.5) g.fillRect(x + 2 + next() * 6, GROUND_Y - h + next() * (h - 8), 1.3, 1.6)
  }
  hills(GROUND_Y + 4, 26, '#1d0e33', 2.4)

  g.fillStyle = upDown(g, GROUND_Y, H - GROUND_Y, '#3a2450', '#1b1030', '#0d0819')
  g.fillRect(0, GROUND_Y, W, H - GROUND_Y)
  g.fillStyle = 'rgba(251,191,214,0.75)'
  g.fillRect(0, GROUND_Y, W, 1.4)
})

// A city is 60 wide, the width in which a missile hits it.
const paintCity = (seed) => (g) => {
  const next = seeded(seed)
  g.translate(32, 58)
  glow(g, 0, -6, 34, '#f0abfc', 0.4)
  const tower = (x, w, h, light, dark) => {
    g.fillStyle = upDown(g, -h, h, light, dark)
    g.beginPath(); g.roundRect(x, -h, w, h, [1.6, 1.6, 0, 0]); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.3)'
    g.fillRect(x, -h + 1, 0.9, h - 1)
    for (let y = -h + 3.5; y < -3; y += 4.2) {
      for (let wx = x + 1.8; wx < x + w - 1.6; wx += 3) {
        g.fillStyle = next() > 0.38 ? '#ffe9b0' : 'rgba(255,255,255,0.12)'
        g.fillRect(wx, y, 1.5, 1.9)
      }
    }
  }
  for (const x of [-27, -14, 2, 15]) tower(x, 11, 13 + next() * 13, '#7c5bc7', '#3a2370')
  for (const x of [-21, -8, 8]) tower(x, 10 + next() * 3, 24 + next() * 19, '#c99bf5', '#5b2ea6')
  g.strokeStyle = '#e9d5ff'; g.lineWidth = 0.9
  g.beginPath(); g.moveTo(-3, -44); g.lineTo(-3, -30); g.stroke()
  g.fillStyle = '#fb7185'
  g.beginPath(); g.arc(-3, -45, 1.5, 0, Math.PI * 2); g.fill()
}
const paintRubble = (g) => {
  g.translate(32, 58)
  g.fillStyle = '#4a3560'
  g.beginPath(); g.moveTo(-28, 0)
  for (const [x, y] of [[-24, -5], [-19, -4], [-16, -13], [-12, -11], [-10, -5], [-4, -8], [0, -4], [5, -15], [9, -12], [11, -5], [18, -8], [22, -3], [28, 0]]) g.lineTo(x, y)
  g.fill()
  g.fillStyle = 'rgba(0,0,0,0.35)'
  g.fillRect(-14, -8, 2, 3); g.fillRect(6, -10, 2, 3); g.fillRect(18, -5, 2, 2)
}
const paintSilo = (alive) => (g) => {
  g.translate(30, 30)
  if (!alive) {
    g.fillStyle = '#3b3350'
    g.beginPath(); g.moveTo(-26, 0); g.lineTo(-18, -6); g.lineTo(-7, -3); g.lineTo(2, -7); g.lineTo(12, -3); g.lineTo(19, -6); g.lineTo(26, 0); g.fill()
    return
  }
  glow(g, 0, -10, 30, '#22d3ee', 0.35)
  g.fillStyle = upDown(g, -24, 24, '#b7e4ee', '#4b8ba0', '#1c4053')
  g.beginPath(); g.moveTo(-26, 0); g.lineTo(-18, -21); g.quadraticCurveTo(0, -27, 18, -21); g.lineTo(26, 0); g.fill()
  g.fillStyle = '#0b2230'
  g.beginPath(); g.roundRect(-14, -20, 28, 18, 3); g.fill()
  g.strokeStyle = 'rgba(224,250,255,0.6)'; g.lineWidth = 1
  g.beginPath(); g.moveTo(-18, -21); g.quadraticCurveTo(0, -27, 18, -21); g.stroke()
}

export default function MissileCommand() {
  const canvasRef = useRef(null)
  const sfx = useRef(getSfx()).current

  const [score, setScore] = useState(0)
  const [level, setLevel] = useState(1)
  const [status, setStatus] = useState('playing')
  const [soundOn, setSoundOn] = useState(true)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('missile-command'))
  const [customValues, setCustomValues] = useState(() => savedCustom('missile-command', CUSTOM_SCHEMA))
  const cfg = useMemo(
    () => difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty] || DIFFICULTIES.Medium,
    [difficulty, customValues],
  )
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const stateRef = useRef({
    cities: cityOffsets.map((x) => ({ x, alive: true, burn: 0 })),
    silos: SILO_POS.map((x) => ({ x, ammo: 10, alive: true })),
    icbms: [], // { x1,y1, x2,y2, x,y, vx,vy, mirv, smart, life }
    counters: [], // { x, y, targetX, targetY, vx, vy, exploded, radius, maxR }
    explosions: [], // { x, y, r, maxR, life, from, hue }
    particles: [],
    popups: [],
    shake: 0,
    aimX: W / 2, aimY: H / 2,
    waveIcbms: 0,
    waveTimer: 40,
    waveActive: false,
    spawnTimer: 0,
    reduced: false,
  })

  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  const startWave = useCallback((lv) => {
    const s = stateRef.current
    const rate = cfgRef.current.incomingRate || 1
    s.waveIcbms = Math.max(3, Math.round((8 + lv * 3) * rate))
    s.waveTimer = 30 / Math.max(0.5, rate)
    s.waveActive = true
    s.spawnTimer = 0
    const ammo = cfgRef.current.siloAmmo || 10
    s.silos.forEach((si) => { si.ammo = ammo; si.alive = true })
    s.popups.push({ x: W / 2, y: 220, t: 1.5, text: `Wave ${lv}`, color: '#ffffff', big: true })
  }, [])

  const reset = useCallback(() => {
    clearTimeout(stateRef.current.nextWaveId)
    setScore(0); setLevel(1); setStatus('playing')
    stateRef.current.cities = cityOffsets.map((x) => ({ x, alive: true, burn: 0 }))
    stateRef.current.silos = SILO_POS.map((x) => ({ x, ammo: cfgRef.current.siloAmmo || 10, alive: true }))
    stateRef.current.icbms = []
    stateRef.current.counters = []
    stateRef.current.explosions = []
    stateRef.current.particles = []
    stateRef.current.popups = []
    startWave(1)
  }, [startWave])

  useEffect(() => {
    startWave(1)
    const s = stateRef.current
    return () => clearTimeout(s.nextWaveId)
  }, [startWave])

  useEffect(() => sharpCanvas(canvasRef.current, W, H), [])

  // Pointer input on canvas.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const s = stateRef.current
    const toCanvas = (e) => {
      const rect = canvas.getBoundingClientRect()
      const clientX = e.touches ? e.touches[0].clientX : e.clientX
      const clientY = e.touches ? e.touches[0].clientY : e.clientY
      return { x: (clientX - rect.left) / rect.width * W, y: (clientY - rect.top) / rect.height * H }
    }
    const move = (e) => {
      const { x, y } = toCanvas(e)
      s.aimX = x; s.aimY = y
    }
    const launch = (silo) => {
      if (!silo || !silo.alive || silo.ammo <= 0) { sfx.beep({ freq: 200, dur: 0.06, gain: 0.04 }); return }
      silo.ammo -= 1
      const dx = s.aimX - silo.x
      const dy = s.aimY - (GROUND_Y - 4)
      const dist = Math.hypot(dx, dy) || 1
      const vx = dx / dist * 6.4
      const vy = dy / dist * 6.4
      s.counters.push({
        x: silo.x, y: GROUND_Y - 4, x0: silo.x,
        targetX: s.aimX, targetY: s.aimY,
        vx, vy, exploded: false, radius: 0, maxR: 42, life: 200, hue: 200,
      })
      sfx.pop()
    }
    const nearestSilo = () => {
      let best = null, bestDist = Infinity
      for (const si of s.silos) {
        if (!si.alive || si.ammo <= 0) continue
        const d = Math.abs(si.x - s.aimX)
        if (d < bestDist) { bestDist = d; best = si }
      }
      return best
    }
    const down = (e) => {
      e.preventDefault()
      const { x, y } = toCanvas(e)
      s.aimX = x; s.aimY = y
      launch(nearestSilo())
    }
    canvas.addEventListener('mousemove', move)
    canvas.addEventListener('touchmove', move, { passive: false })
    canvas.addEventListener('mousedown', down)
    canvas.addEventListener('touchstart', down, { passive: false })

    // Keyboard silo shortcuts.
    const kd = (e) => {
      if (e.key === 'q' || e.key === 'Q') launch(s.silos[0])
      if (e.key === 'a' || e.key === 'A') launch(s.silos[1])
      if (e.key === 'e' || e.key === 'E') launch(s.silos[2])
    }
    window.addEventListener('keydown', kd)
    return () => {
      canvas.removeEventListener('mousemove', move)
      canvas.removeEventListener('touchmove', move)
      canvas.removeEventListener('mousedown', down)
      canvas.removeEventListener('touchstart', down)
      window.removeEventListener('keydown', kd)
    }
  }, [sfx])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const stamp = stamps()
    let raf = 0
    let last = performance.now()
    stateRef.current.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const spawnParticles = (x, y, color, n = 20, spd = 3) => {
      const s = stateRef.current
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const v = 0.5 + Math.random() * spd
        s.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.02 + Math.random() * 0.03, size: 1 + Math.random() * 2, color })
      }
    }
    const shake = (v) => {
      if (stateRef.current.reduced) return
      stateRef.current.shake = Math.min(20, stateRef.current.shake + v)
    }
    const popup = (x, y, text, color) => stateRef.current.popups.push({ x, y, t: 1, text, color: color || '#fef3c7' })

    const spawnICBM = (lv) => {
      const s = stateRef.current
      const x1 = Math.random() * W
      const y1 = -20
      // Target city or silo.
      const targets = [
        ...s.cities.filter((c) => c.alive).map((c) => ({ x: c.x, y: GROUND_Y - 20 })),
        ...s.silos.filter((si) => si.alive).map((si) => ({ x: si.x, y: GROUND_Y - 4 })),
      ]
      const t = targets[Math.floor(Math.random() * Math.max(1, targets.length))] || { x: W / 2, y: GROUND_Y }
      const dx = t.x - x1
      const dy = t.y - y1
      const dist = Math.hypot(dx, dy) || 1
      const speed = 0.7 + lv * 0.1
      const smart = lv >= 3 && Math.random() < (cfgRef.current.smartChance ?? 0.15)
      const mirv = lv >= 2 && Math.random() < (cfgRef.current.mirvChance ?? 0.2) ? 3 : 0
      s.icbms.push({
        x1, y1, x2: t.x, y2: t.y,
        x: x1, y: y1,
        vx: dx / dist * speed, vy: dy / dist * speed,
        mirv, smart, life: 0,
        trail: [],
      })
    }

    const tick = (now) => {
      let dt = (now - last) / 16.666; last = now
      if (dt > 3) dt = 3
      const s = stateRef.current

      if (status === 'playing') {
        // Wave pacing.
        if (s.waveActive) {
          s.spawnTimer -= dt
          if (s.spawnTimer <= 0 && s.waveIcbms > 0) {
            spawnICBM(level)
            s.waveIcbms -= 1
            s.spawnTimer = Math.max(15, 60 - level * 3) - Math.random() * 30
          }
          const noneLeft = s.waveIcbms <= 0 && s.icbms.length === 0
          if (noneLeft) {
            s.waveActive = false
            // Wave bonus.
            const cityBonus = s.cities.filter((c) => c.alive).length * 100
            const ammoBonus = s.silos.reduce((sum, si) => sum + (si.alive ? si.ammo * 5 : 0), 0)
            setScore((v) => v + cityBonus + ammoBonus)
            popup(W / 2, H / 2, `Bonus +${cityBonus + ammoBonus}`, '#d9f99d')
            sfx.win()
            clearTimeout(s.nextWaveId)
            s.nextWaveId = setTimeout(() => {
              setLevel((l) => {
                const nl = l + 1
                startWave(nl)
                return nl
              })
            }, 1200)
          }
        }

        // ICBMs.
        for (const icbm of s.icbms) {
          if (icbm.smart) {
            // Steer around explosions.
            let ax = 0, ay = 0
            for (const ex of s.explosions) {
              if (!ex.exploded) continue
              const dx = icbm.x - ex.x
              const dy = icbm.y - ex.y
              const d = Math.hypot(dx, dy) || 1
              if (d < ex.r * 2.2) {
                ax += (dx / d) * 0.06
                ay += (dy / d) * 0.03
              }
            }
            icbm.vx += ax * dt
            // Dodging may slow a bomb down, never turn it round: one that climbed
            // off the top never landed, and the wave could not end.
            icbm.vy = Math.max(0.6, icbm.vy + ay * dt)
            if ((icbm.x < 10 && icbm.vx < 0) || (icbm.x > W - 10 && icbm.vx > 0)) icbm.vx *= -1
          }
          icbm.x += icbm.vx * dt
          icbm.y += icbm.vy * dt
          icbm.life += dt
          icbm.trail.push({ x: icbm.x, y: icbm.y })
          if (icbm.trail.length > 110) icbm.trail.shift()
          // MIRV split at mid-air.
          if (icbm.mirv > 0 && icbm.y > 200 + Math.random() * 60) {
            for (let i = 0; i < icbm.mirv; i++) {
              const t = s.cities.filter((c) => c.alive)
              const tgt = t.length ? t[Math.floor(Math.random() * t.length)] : { x: rand(60, W - 60) }
              const dx = tgt.x - icbm.x
              const dy = GROUND_Y - icbm.y
              const dist = Math.hypot(dx, dy) || 1
              const spd = 0.9 + level * 0.1
              s.icbms.push({
                x1: icbm.x, y1: icbm.y, x2: tgt.x, y2: GROUND_Y,
                x: icbm.x, y: icbm.y,
                vx: dx / dist * spd, vy: dy / dist * spd,
                mirv: 0, smart: icbm.smart, life: 0,
                trail: [],
              })
            }
            icbm.mirv = 0
            icbm.dead = true
            spawnParticles(icbm.x, icbm.y, '#f0abfc', 12, 2)
            sfx.chirp()
          }
        }
        s.icbms = s.icbms.filter((i) => {
          if (i.dead) return false
          if (i.y > GROUND_Y) {
            // Hit ground.
            let hit = false
            for (const c of s.cities) {
              if (c.alive && Math.abs(c.x - i.x) < 30) { c.alive = false; c.burn = 60; hit = true; break }
            }
            if (!hit) {
              for (const si of s.silos) {
                if (si.alive && Math.abs(si.x - i.x) < 30) { si.alive = false; si.ammo = 0; hit = true; break }
              }
            }
            s.explosions.push({ x: i.x, y: GROUND_Y - 6, r: 0, maxR: 40, life: 60, exploded: true, from: 'icbm', hue: 350 })
            spawnParticles(i.x, GROUND_Y - 6, '#f43f5e', 30, 4)
            shake(6)
            sfx.boom()
            return false
          }
          return true
        })

        // Counter missiles.
        for (const c of s.counters) {
          if (c.exploded) continue
          c.x += c.vx * dt; c.y += c.vy * dt
          const dx = c.x - c.targetX
          const dy = c.y - c.targetY
          const passed = (Math.sign(c.vx) === Math.sign(dx) || Math.abs(dx) < 3) &&
                         (Math.sign(c.vy) === Math.sign(dy) || Math.abs(dy) < 3)
          if (passed) {
            c.exploded = true
            s.explosions.push({ x: c.x, y: c.y, r: 0, maxR: c.maxR, life: 40, exploded: true, from: 'counter', hue: 200 })
            spawnParticles(c.x, c.y, '#22d3ee', 26, 3)
            shake(2)
            sfx.boom()
          }
        }
        s.counters = s.counters.filter((c) => !c.exploded)

        // Explosions grow, damage nearby ICBMs.
        for (const ex of s.explosions) {
          ex.life -= dt
          const t = 1 - ex.life / 40
          ex.r = ex.maxR * Math.sin(Math.min(1, t) * Math.PI)
          if (ex.from === 'counter' && ex.life > 0) {
            for (let i = s.icbms.length - 1; i >= 0; i--) {
              const im = s.icbms[i]
              if (Math.hypot(im.x - ex.x, im.y - ex.y) < ex.r) {
                s.icbms.splice(i, 1)
                spawnParticles(im.x, im.y, im.smart ? '#f0abfc' : '#fbbf24', 24, 3)
                shake(2)
                const pts = im.smart ? 50 : 25
                setScore((v) => v + pts)
                popup(im.x, im.y, `+${pts}`, im.smart ? '#f0abfc' : '#fde68a')
                sfx.boom()
              }
            }
          }
        }
        s.explosions = s.explosions.filter((ex) => ex.life > 0)

        // City burning.
        s.cities.forEach((c) => { if (c.burn > 0) c.burn -= dt })

        // Game over: no cities.
        if (!s.cities.some((c) => c.alive)) {
          setStatus('over'); sfx.death()
        }

        s.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.06 * dt; p.life -= p.decay * dt })
        s.particles = s.particles.filter((p) => p.life > 0)
        s.popups.forEach((p) => { p.y -= 0.6 * dt; p.t -= 0.014 * dt })
        s.popups = s.popups.filter((p) => p.t > 0)
      }
      s.shake *= Math.pow(0.86, dt)

      // ─── render ───
      dusk(ctx, W, H)

      const shakeX = s.shake ? (Math.random() - 0.5) * s.shake : 0
      const shakeY = s.shake ? (Math.random() - 0.5) * s.shake : 0
      ctx.save()
      ctx.translate(shakeX, shakeY)

      // Cities.
      for (const c of s.cities) {
        if (c.alive) {
          stamp(ctx, `city${c.x}`, c.x - 32, GROUND_Y - 58, 64, 60, paintCity(c.x * 7))
        } else {
          if (c.burn > 0) {
            glow(ctx, c.x, GROUND_Y - 8, 44, '#f97316', 0.8 * c.burn / 60)
            if (status === 'playing') spawnParticles(c.x + rand(-10, 10), GROUND_Y - 6, '#f97316', 1, 1)
          }
          stamp(ctx, 'rubble', c.x - 32, GROUND_Y - 58, 64, 60, paintRubble)
        }
      }

      // Silos: the missiles left inside, and how many.
      for (const si of s.silos) {
        stamp(ctx, si.alive ? 'silo' : 'gone', si.x - 30, GROUND_Y - 30, 60, 32, paintSilo(si.alive))
        if (!si.alive) continue
        ctx.fillStyle = '#fef3c7'
        for (let i = 0; i < si.ammo; i++) ctx.fillRect(si.x - 12 + (i % 7) * 3.7, GROUND_Y - 6.5 - Math.floor(i / 7) * 6, 1.9, 4.4)
        say(ctx, String(si.ammo), si.x, GROUND_Y + 28, si.ammo > 3 ? '#a5f3fc' : '#fdba74', 17)
      }

      // Counter missiles, their smoke, and the point they are sent to.
      ctx.lineCap = 'round'
      for (const c of s.counters) {
        const smoke = ctx.createLinearGradient(c.x0, GROUND_Y, c.x, c.y)
        smoke.addColorStop(0, 'rgba(103,232,249,0)'); smoke.addColorStop(1, 'rgba(165,243,252,0.85)')
        ctx.strokeStyle = smoke
        ctx.lineWidth = 2.4
        ctx.beginPath(); ctx.moveTo(c.x0, GROUND_Y - 22); ctx.lineTo(c.x, c.y); ctx.stroke()
        ctx.strokeStyle = 'rgba(165,243,252,0.8)'
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(c.targetX - 4, c.targetY - 4); ctx.lineTo(c.targetX + 4, c.targetY + 4)
        ctx.moveTo(c.targetX + 4, c.targetY - 4); ctx.lineTo(c.targetX - 4, c.targetY + 4)
        ctx.stroke()
        glow(ctx, c.x, c.y, 16, '#22d3ee', 0.9)
        ctx.fillStyle = '#ecfeff'
        ctx.beginPath(); ctx.arc(c.x, c.y, 2.8, 0, Math.PI * 2); ctx.fill()
      }

      // ICBMs (smoke trail + warhead).
      for (const im of s.icbms) {
        const color = im.smart ? '#e879f9' : '#fb7185'
        const from = im.trail[0] || im
        const smoke = ctx.createLinearGradient(from.x, from.y, im.x, im.y)
        smoke.addColorStop(0, `${color}00`); smoke.addColorStop(1, `${color}dd`)
        ctx.strokeStyle = smoke
        ctx.lineWidth = 3
        ctx.beginPath()
        im.trail.forEach((t, i) => { if (i) ctx.lineTo(t.x, t.y); else ctx.moveTo(t.x, t.y) })
        ctx.stroke()
        glow(ctx, im.x, im.y, 18, color, 0.9)
        ctx.save()
        ctx.translate(im.x, im.y)
        ctx.rotate(Math.atan2(im.vy, im.vx))
        ctx.fillStyle = '#fff1f2'
        ctx.beginPath(); ctx.moveTo(7, 0); ctx.quadraticCurveTo(2, -4, -5, -2.6); ctx.lineTo(-5, 2.6); ctx.quadraticCurveTo(2, 4, 7, 0); ctx.fill()
        ctx.fillStyle = color
        ctx.beginPath(); ctx.moveTo(-2, -2.6); ctx.lineTo(-8, -5.6); ctx.lineTo(-6, 0); ctx.lineTo(-8, 5.6); ctx.lineTo(-2, 2.6); ctx.fill()
        ctx.restore()
      }
      ctx.lineCap = 'butt'

      // Explosions: the disc is exactly as far as it reaches.
      for (const ex of s.explosions) {
        if (ex.r < 1) continue
        const own = ex.from === 'counter'
        glow(ctx, ex.x, ex.y, ex.r * 2, own ? '#38bdf8' : '#f43f5e', 0.55)
        const fire = ctx.createRadialGradient(ex.x, ex.y, 0, ex.x, ex.y, ex.r)
        if (own) {
          fire.addColorStop(0, 'rgba(255,255,255,0.95)'); fire.addColorStop(0.45, 'rgba(103,232,249,0.85)'); fire.addColorStop(1, 'rgba(14,116,190,0.45)')
        } else {
          fire.addColorStop(0, 'rgba(255,250,220,0.95)'); fire.addColorStop(0.45, 'rgba(251,146,60,0.85)'); fire.addColorStop(1, 'rgba(190,18,60,0.4)')
        }
        ctx.fillStyle = fire
        ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r, 0, Math.PI * 2); ctx.fill()
      }

      // Particles.
      for (const p of s.particles) {
        ctx.globalAlpha = Math.max(0, p.life)
        ctx.fillStyle = p.color
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
      }
      ctx.globalAlpha = 1

      // Aim reticle.
      ctx.strokeStyle = '#d9f99d'
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.arc(s.aimX, s.aimY, 12, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(s.aimX - 18, s.aimY); ctx.lineTo(s.aimX - 6, s.aimY)
      ctx.moveTo(s.aimX + 6, s.aimY); ctx.lineTo(s.aimX + 18, s.aimY)
      ctx.moveTo(s.aimX, s.aimY - 18); ctx.lineTo(s.aimX, s.aimY - 6)
      ctx.moveTo(s.aimX, s.aimY + 6); ctx.lineTo(s.aimX, s.aimY + 18)
      ctx.stroke()
      ctx.lineWidth = 1

      // Popups.
      for (const pu of s.popups) {
        ctx.globalAlpha = Math.max(0, Math.min(1, pu.t))
        say(ctx, pu.text, pu.x, pu.y, pu.color, pu.big ? 38 : 16, pu.big ? 800 : 700)
      }
      ctx.globalAlpha = 1

      ctx.restore()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [status, level, startWave, sfx])

  return (
    <GameShell
      slug="missile-command"
      title="Missile Command"
      category="Arcade"
      score={score} level={level} status={status}
      soundOn={soundOn} onSoundToggle={() => setSoundOn((v) => !v)}
      onRestart={reset}
      onPause={() => setStatus((v) => v === 'paused' ? 'playing' : (v === 'playing' ? 'paused' : v))}
      controls={[
        { key: 'Mouse', label: 'Aim' },
        { key: 'Click', label: 'Fire nearest silo' },
        { key: 'Q A E', label: 'Force left / mid / right silo' },
        { key: 'Space', label: 'Pause' },
      ]}
      subtitle="Six cities, three silos. MIRVs split, smart bombs dodge. Save who you can."
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
    >
      <canvas ref={canvasRef} className="cursor-crosshair" style={fitBoard(W, H)} />
    </GameShell>
  )
}
