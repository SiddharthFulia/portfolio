// IdleMiner.jsx — Idle-clicker mining simulation
//
// Sim game #3 of 5. Click to swing your pickaxe, earn gold per swing, spend
// gold on:
//   • Pickaxes — auto-swingers that mine on their own (auto-click).
//   • Shafts — parallel worker crews that produce a flat rate per second.
//   • Prestige — reset progress in exchange for a permanent gold multiplier
//                (based on total gold ever earned).
//
// Growth curve:
//   Upgrade cost curve is `base * 1.15^owned` — the same shape that made
//   Cookie Clicker feel like every purchase is *almost* out of reach but
//   never blocking. Base costs are seeded so early upgrades cost < 20 gold
//   and the endgame tier crosses into the billions.
//
// Rendering:
//   One canvas for the cave (idle-miner/art.js), as large as the stage. The
//   miner swings on every click, and by himself once something mines for him.
//   What is owned stands on the ledges above him. Floating "+gold" numbers pop
//   from the point that was hit and drift upward.
//
// Persistence:
//   Whole state (gold, ownedTiers, prestigeMult, lastTs) → localStorage on
//   every state change. Offline earnings are computed at mount from the delta
//   between `lastTs` and `now`, capped at 12 h so you don't come back to an
//   overflow.
//
// Achievements:
//   9 milestone achievements — first click, first pickaxe, million gold, first
//   prestige, all-tier-owned, etc. Toast on unlock; the list under the numbers
//   shows which are still open.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Star } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import ToolList, { ToolArt } from '../../components/arcade/ToolList'
import fillCanvas from '../../components/arcade/fillCanvas'
import useWide from '../../components/arcade/puzzle/useWide'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'
import { put, sprite } from '../../components/arcade/sprite'
import { Button } from '../../components/ui'
import { drawArm, drawCart, drawCave, drawMiner, drawOre, drawPickaxe, glow, METALS, planCave, TIER_ART } from './idle-miner/art'
import './idle-miner/idle-miner.css'

const RULES = [
  { heading: 'Goal', body: 'This is a classic idle-clicker. Click to earn gold, spend gold on upgrades, spend upgrades on generating more gold per second. Prestige when growth stalls to unlock a permanent multiplier and start again faster.' },
  { heading: 'Controls', body: 'Click or tap the cave: the miner swings his pickaxe and you earn gold at once (Enter does the same when the cave has the focus). Upgrades do this for you in the background. The list beside the cave shows what you can afford; click to buy.' },
  { heading: 'Upgrade tiers', body: 'Wooden Pickaxe (15g) — 0.1 gold/sec.\nStone (100g) — 1/sec.\nIron (1.1K) — 8/sec.\nGold (12K) — 47/sec.\nDiamond (130K) — 260/sec.\n... up to Planetary Core (14T) — 65M/sec. Every purchase multiplies the tier\'s next cost (×1.15 on Medium).' },
  { heading: 'Prestige', body: 'When growth slows, hit Prestige. Everything resets: gold, upgrades, autoclickers. In exchange you get a permanent multiplier based on total gold ever earned: +1× at the prestige threshold (100M on Easy, 1B on Medium, 10B on Hard), +2× at four times that, +3× at nine times, and so on.' },
  { heading: 'Offline earnings', body: 'The game keeps ticking while you\'re away. On return, offline gold is credited based on the elapsed time × your last per-second rate. Capped at 12 hours on Medium (24 on Easy, 6 on Hard).' },
  { heading: 'Achievements', body: '9 milestones from "First Swing" to "Completionist (own every tier)". A toast pops on unlock. The list of achievements shows which are still open.' },
  { heading: 'Difficulty', body: 'Easy = 500 starting gold, 1.10× cost growth (way easier), fast prestige threshold, 24 h offline cap. Hard = 0 starting gold, 1.20× cost growth (way steeper), high prestige threshold, 6 h offline cap. Custom exposes all four.' },
]

// prestigeThreshold is a power of ten, like the Custom slider.
const DIFFICULTIES = {
  Easy:   { startGold: 500, costMult: 1.10, prestigeThreshold: 8,  offlineCap: 24 },
  Medium: { startGold: 0,   costMult: 1.15, prestigeThreshold: 9,  offlineCap: 12 },
  Hard:   { startGold: 0,   costMult: 1.20, prestigeThreshold: 10, offlineCap: 6 },
}

const CUSTOM_SCHEMA = {
  startGold:         { label: 'Starting gold',       min: 0,    max: 5000,   step: 100, default: 0 },
  costMult:          { label: 'Cost growth (1.10-1.20)', min: 1.05, max: 1.30, step: 0.01, default: 1.15 },
  prestigeThreshold: { label: 'Prestige @ (log10)',  min: 6,    max: 15,     step: 1,  default: 9 },
  offlineCap:        { label: 'Offline cap (hours)', min: 1,    max: 48,     step: 1,  default: 12 },
}

// ── Upgrade tiers ── 12 tiers. Costs scale on purchase via 1.15^owned.
const TIERS = [
  { id: 'wooden',   name: 'Wooden Pickaxe',   baseCost: 15,        cps: 0.1, short: 'Wooden' },
  { id: 'stone',    name: 'Stone Pickaxe',    baseCost: 100,       cps: 1, short: 'Stone' },
  { id: 'iron',     name: 'Iron Pickaxe',     baseCost: 1100,      cps: 8, short: 'Iron' },
  { id: 'gold',     name: 'Gold Pickaxe',     baseCost: 12000,     cps: 47, short: 'Gold' },
  { id: 'diamond',  name: 'Diamond Pickaxe',  baseCost: 130000,    cps: 260, short: 'Diamond' },
  { id: 'shaft-1',  name: 'Small Shaft Crew', baseCost: 1.4e6,     cps: 1400, short: 'Small crew' },
  { id: 'shaft-2',  name: 'Big Shaft Crew',   baseCost: 20e6,      cps: 7800, short: 'Big crew' },
  { id: 'shaft-3',  name: 'Mining Rig',       baseCost: 330e6,     cps: 44000, short: 'Rig' },
  { id: 'drill',    name: 'Auto-Drill',       baseCost: 5.1e9,     cps: 260000, short: 'Drill' },
  { id: 'quarry',   name: 'Quarry',           baseCost: 75e9,      cps: 1.6e6, short: 'Quarry' },
  { id: 'refinery', name: 'Refinery',         baseCost: 1e12,      cps: 10e6, short: 'Refinery' },
  { id: 'core',     name: 'Planetary Core',   baseCost: 14e12,     cps: 65e6, short: 'Core' },
]

// ── Achievements ──
const ACHIEVEMENTS = [
  { id: 'first-swing',   name: 'First Swing',    desc: 'Land your first pickaxe blow.',           check: (s) => s.totalClicks >= 1 },
  { id: 'first-pickaxe', name: 'Iron Grip',      desc: 'Buy your first pickaxe upgrade.',         check: (s) => s.totalBought >= 1 },
  { id: 'thousand',      name: 'Making Bank',    desc: 'Earn a total of 1 000 gold.',              check: (s) => s.totalEarned >= 1_000 },
  { id: 'million',       name: 'Millionaire',    desc: 'Earn a total of 1 000 000 gold.',          check: (s) => s.totalEarned >= 1_000_000 },
  { id: 'billion',       name: 'Billionaire',    desc: 'Earn a total of 1 000 000 000 gold.',      check: (s) => s.totalEarned >= 1_000_000_000 },
  { id: 'first-prestige',name: 'Reset & Rise',   desc: 'Prestige for the first time.',            check: (s) => s.prestiges >= 1 },
  { id: 'auto-100',      name: 'Automation',     desc: 'Reach 100 gold/sec passive income.',      check: (s) => s.cps >= 100 },
  { id: 'auto-1m',       name: 'Industrial',     desc: 'Reach 1M gold/sec passive income.',       check: (s) => s.cps >= 1_000_000 },
  { id: 'all-tiers',     name: 'Completionist',  desc: 'Own at least 1 of every tier.',           check: (s) => TIERS.every(t => (s.owned[t.id] || 0) >= 1) },
]

const STORAGE_KEY = 'sid-idle-miner-v1'

// Format big numbers as e.g. 1.23K, 15.7M, 4.2B, 12.5T.
function fmt(n) {
  if (!isFinite(n)) return '∞'
  if (n < 1000) return Math.floor(n).toString()
  const units = ['K', 'M', 'B', 'T', 'Q', 'Qi', 'Sx', 'Sp']
  let u = -1
  while (n >= 1000 && u < units.length - 1) { n /= 1000; u++ }
  return `${n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0)}${units[u]}`
}

// Rates start at 0.1/s, which fmt() would round down to 0.
const fmtRate = (n) => (n < 10 && n % 1 ? n.toFixed(1) : fmt(n))

function costOf(tier, owned, mult = 1.15) {
  return Math.ceil(tier.baseCost * Math.pow(mult, owned))
}

function cpsForOwned(owned) {
  let cps = 0
  for (const t of TIERS) cps += (owned[t.id] || 0) * t.cps
  return cps
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch { return null }
}

export default function IdleMiner() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('idle-miner'))
  const [customValues, setCustomValues] = useState(() => savedCustom('idle-miner', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const now = Date.now()
  const initial = useMemo(() => {
    const saved = loadState()
    if (!saved) return {
      gold: cfg.startGold, totalEarned: 0, totalClicks: 0, totalBought: 0,
      owned: {}, prestigeMult: 1, prestiges: 0, unlocked: {}, lastTs: now,
    }
    // Compute offline earnings.
    const cps = cpsForOwned(saved.owned || {}) * (saved.prestigeMult || 1)
    const delta = Math.min(cfg.offlineCap * 3600 * 1000, Math.max(0, now - (saved.lastTs || now)))
    const offline = (cps * delta) / 1000
    return {
      gold: (saved.gold || 0) + offline,
      totalEarned: (saved.totalEarned || 0) + offline,
      totalClicks: saved.totalClicks || 0,
      totalBought: saved.totalBought || 0,
      owned: saved.owned || {},
      prestigeMult: saved.prestigeMult || 1,
      prestiges: saved.prestiges || 0,
      unlocked: saved.unlocked || {},
      lastTs: now,
      offlineEarnings: offline,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [gold, setGold]           = useState(initial.gold)
  const [totalEarned, setEarned]  = useState(initial.totalEarned)
  const [totalClicks, setClicks]  = useState(initial.totalClicks)
  const [totalBought, setBought]  = useState(initial.totalBought)
  const [owned, setOwned]         = useState(initial.owned)
  const [prestigeMult, setMult]   = useState(initial.prestigeMult)
  const [prestiges, setPrestiges] = useState(initial.prestiges)
  const [unlocked, setUnlocked]   = useState(initial.unlocked)
  const [soundOn, setSoundOn]     = useState(true)
  const [toast, setToast]         = useState(null)       // achievement unlock
  const [offlineMsg, setOffline]  = useState(initial.offlineEarnings > 1 ? initial.offlineEarnings : 0)

  const sfx = useMemo(() => getSfx(), [])
  useEffect(() => sfx.setEnabled(soundOn), [soundOn, sfx])

  const cps = useMemo(() => cpsForOwned(owned) * prestigeMult, [owned, prestigeMult])
  const goldPerClick = useMemo(() => Math.max(1, 1 * prestigeMult), [prestigeMult])

  // Passive income tick — 10 Hz so counters feel alive without hammering
  // localStorage.
  useEffect(() => {
    let last = performance.now()
    let raf = 0
    const loop = (t) => {
      const dt = (t - last) / 1000
      if (dt >= 0.1) {
        setGold(g => g + cps * dt)
        setEarned(e => e + cps * dt)
        last = t
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [cps])

  // Persist to localStorage on state change (debounced by react's own batch).
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        gold, totalEarned, totalClicks, totalBought, owned,
        prestigeMult, prestiges, unlocked, lastTs: Date.now(),
      }))
    } catch { /* quota exceeded — ignore */ }
  }, [gold, totalEarned, totalClicks, totalBought, owned, prestigeMult, prestiges, unlocked])

  // Achievement checks — run when any counter changes.
  useEffect(() => {
    const snap = { gold, totalEarned, totalClicks, totalBought, prestiges, cps, owned }
    let pending = null
    for (const a of ACHIEVEMENTS) {
      if (!unlocked[a.id] && a.check(snap)) {
        setUnlocked(prev => ({ ...prev, [a.id]: Date.now() }))
        pending = a
        break
      }
    }
    if (pending) {
      setToast(pending)
      sfx.win()
      setTimeout(() => setToast(t => t?.id === pending.id ? null : t), 3000)
    }
  }, [gold, totalEarned, totalClicks, totalBought, prestiges, cps, owned, unlocked, sfx])

  // ── Picture ──
  const wide = useWide()
  const canvasRef = useRef(null)
  const viewRef = useRef(null)
  viewRef.current = { owned, cps }
  const showRef = useRef({ swung: -9, floaters: [], chips: [] })
  useEffect(() => {
    const canvas = canvasRef.current, still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let room = null, art = null, raf = 0, last = performance.now() / 1000, auto = 0
    const stop = fillCanvas(canvas, (w, h, k) => {
      const plan = planCave(w, h, TIERS.length), size = plan.man / 100
      room = { w, h, k, plan, size }
      const cart = Math.min(1.7, size * 0.7)
      art = {
        cave: sprite(k, w, h, (c) => { c.translate(-w / 2, -h / 2); drawCave(c, w, h, plan) }),
        ore: sprite(k, plan.man * 1.3, plan.man * 1.1, (c) => { c.translate(0, plan.man * 0.45); drawOre(c, plan.man * 0.86) }),
        man: sprite(k, size * 70, size * 110, (c) => { c.scale(size, size); c.translate(0, 48); drawMiner(c) }),
        arm: sprite(k, size * 60, size * 60, (c) => { c.scale(size, size); drawArm(c) }),
        cart: sprite(k, cart * 60, cart * 60, (c) => { c.scale(cart, cart); c.translate(0, 20); drawCart(c) }), cartSize: cart,
        picks: Object.fromEntries(Object.entries(METALS).map(([id, m]) => [id, sprite(k, size * 60, size * 100, (c) => { c.scale(size, size); drawPickaxe(c, ...m, 36) })])),
        things: Object.fromEntries(TIERS.map(({ id }) => [id, sprite(k, plan.step * 0.8, plan.step * 0.8, (c) => { c.scale(plan.step / 34, plan.step / 34); TIER_ART[id](c) })])),
      }
    })
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!room) return
      const now = performance.now() / 1000, dt = Math.min(0.05, now - last); last = now
      const t = still ? 0 : now, ctx = canvas.getContext('2d'), { w, h, plan, size } = room, show = showRef.current
      const { owned: have, cps: rate } = viewRef.current
      put(ctx, art.cave, w / 2, h / 2)
      for (const x of [w * 0.2, w * 0.8]) glow(ctx, x, plan.floor - plan.man * 0.9, plan.man * 1.5, '255,176,84', 0.2 + Math.sin(t * 3 + x) * 0.02)

      TIERS.forEach(({ id }, i) => {
        const n = have[id]
        if (!n) return
        const [x, y] = plan.spot(i), s = plan.step
        glow(ctx, x, y, s * 0.5, '255,190,96', 0.34)
        ctx.save()
        ctx.translate(x, y + Math.sin(t * 2.4 + i) * s * 0.02)
        if (METALS[id]) ctx.rotate(Math.sin(t * 4 + i * 1.7) * 0.22) // pickaxes swing, the rest hums
        ctx.drawImage(art.things[id].img, -s * 0.4, -s * 0.4, s * 0.8, s * 0.8)
        ctx.restore()
        const text = Math.max(11, Math.min(14, s * 0.15))
        ctx.font = `700 ${text}px Poppins, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        const label = `×${n}`, half = ctx.measureText(label).width / 2 + 5
        ctx.fillStyle = 'rgba(20,12,10,0.82)'; ctx.beginPath(); ctx.roundRect(x + s * 0.36 - half * 2, y + s * 0.34 - text * 0.8, half * 2, text * 1.5, text * 0.75); ctx.fill()
        ctx.fillStyle = '#ffe27a'; ctx.fillText(label, x + s * 0.36 - half, y + s * 0.35)
      })

      // A cart of gold rolls by, the faster the mine works.
      const speed = rate > 0 ? 16 + Math.min(90, Math.log10(rate + 1) * 12) : 0
      if (speed) { const x = ((t * speed) % (w + 160)) - 80, y = plan.floor + (h - plan.floor) * 0.52; put(ctx, art.cart, x, y - art.cartSize * 20) }

      // By himself he swings every second and a half.
      if (rate > 0 && !still && now - auto > 1.5 && now - show.swung > 1.2) { auto = now; show.swung = now }
      const x = w / 2 - plan.man * 0.42, y = plan.floor + 6, ore = [w / 2 + plan.man * 0.5, y]
      const part = Math.min(1, (now - show.swung) / 0.34)
      const hit = part < 0.35 ? part / 0.35 : 1 - (part - 0.35) / 0.65 // down fast, up slowly
      const shake = part > 0.3 && part < 0.6 && !still ? Math.sin(now * 90) * 1.6 : 0
      put(ctx, art.ore, ore[0] + shake, ore[1] - plan.man * 0.45)
      const best = [...TIERS].reverse().find((tier) => METALS[tier.id] && have[tier.id])?.id || 'wooden'
      const breath = Math.sin(t * 2) * size * 0.8
      put(ctx, art.man, x, y - size * 48 + breath * 0.4)
      ctx.save()
      ctx.translate(x + size * 3, y - size * 49 + breath)
      ctx.rotate(-0.95 + hit * 1.5)
      ctx.save(); ctx.translate(size * 19, size * 6); ctx.rotate(0.35 + hit * 0.45); put(ctx, art.picks[best], 0, 0); ctx.restore()
      put(ctx, art.arm, 0, 0)
      ctx.restore()

      for (const c of show.chips) {
        c.life -= dt; c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt
        ctx.globalAlpha = Math.max(0, Math.min(1, c.life * 3)); ctx.fillStyle = c.colour
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill()
      }
      ctx.textAlign = 'center'; ctx.lineJoin = 'round'
      for (const f of show.floaters) {
        f.life -= dt
        const age = 1.2 - f.life
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 0.6)); ctx.font = `800 ${20 + age * 8}px Poppins, sans-serif`
        ctx.strokeStyle = 'rgba(40,18,4,0.8)'; ctx.lineWidth = 4; ctx.strokeText(f.text, f.x, f.y - age * 62); ctx.fillStyle = '#ffe27a'; ctx.fillText(f.text, f.x, f.y - age * 62)
      }
      ctx.globalAlpha = 1
      show.chips = show.chips.filter((c) => c.life > 0); show.floaters = show.floaters.filter((f) => f.life > 0)
      show.ore = [ore[0] - plan.man * 0.42, ore[1] - plan.man * 0.42]
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); stop() }
  }, [])

  // ── Interactions ──
  const clickMine = useCallback((e) => {
    setGold(g => g + goldPerClick)
    setEarned(g => g + goldPerClick)
    setClicks(c => c + 1)
    sfx.hit()
    // Chips fly from the ore, the number pops where it was clicked.
    const rect = e.currentTarget.getBoundingClientRect(), show = showRef.current, [ox, oy] = show.ore || [100, 100]
    const byKey = e.clientX === undefined
    show.swung = performance.now() / 1000
    show.floaters = [...show.floaters, { x: byKey ? ox : e.clientX - rect.left, y: byKey ? oy - 40 : e.clientY - rect.top, text: `+${fmt(goldPerClick)}`, life: 1.2 }].slice(-20)
    for (let i = 0; i < 9; i++) show.chips.push({ x: ox, y: oy, vx: (Math.random() - 0.7) * 380, vy: -120 - Math.random() * 300, r: 1.6 + Math.random() * 3, life: 0.5 + Math.random() * 0.4, colour: i % 3 ? '#ffd34d' : '#a77c58' })
  }, [goldPerClick, sfx])

  const buy = useCallback((tier) => {
    const have = owned[tier.id] || 0
    const cost = costOf(tier, have, cfgRef.current.costMult)
    if (gold < cost) return
    setGold(g => g - cost)
    setOwned(o => ({ ...o, [tier.id]: (o[tier.id] || 0) + 1 }))
    setBought(b => b + 1)
    sfx.coin()
  }, [gold, owned, sfx])

  // Total earned is lifetime, so what earlier prestiges already paid out has to
  // come off — otherwise the button could be pressed again right away, forever.
  const threshold = 10 ** cfg.prestigeThreshold
  const nextPrestigeAt = Math.max(1, prestigeMult) ** 2 * threshold
  const prestigeGain = useMemo(() => {
    // 1 point per 10^12 gold earned (rounded down), min 0.
    return Math.max(0, Math.floor(Math.sqrt(totalEarned / threshold)) - (prestigeMult - 1))
  }, [totalEarned, threshold, prestigeMult])

  const doPrestige = () => {
    if (prestigeGain < 1) return
    if (!confirm(`Prestige for +${prestigeGain}× production multiplier?\n\nYou'll reset gold + upgrades but keep the multiplier permanently.`)) return
    setMult(m => m + prestigeGain)
    setPrestiges(p => p + 1)
    setGold(0)
    setOwned({})
    setBought(0)
    setClicks(0)
    // totalEarned intentionally preserved so achievements don't unlock twice.
    sfx.win()
  }

  const resetAll = () => {
    if (!confirm('Wipe everything (gold, upgrades, prestige, achievements)?')) return
    localStorage.removeItem(STORAGE_KEY)
    setGold(cfgRef.current.startGold); setEarned(0); setClicks(0); setBought(0)
    setOwned({}); setMult(1); setPrestiges(0); setUnlocked({})
  }

  const upgrades = (
    <ToolList
      label="Upgrades"
      cols={4}
      items={TIERS.filter((t, i) => !i || owned[t.id] || owned[TIERS[i - 1].id]).map((t) => {
        const have = owned[t.id] || 0, cost = costOf(t, have, cfg.costMult)
        return { id: t.id, name: wide ? t.name : t.short, note: `+${fmtRate(t.cps)} a second`, art: <ToolArt draw={TIER_ART[t.id]} view={26} />, badge: have, price: fmt(cost), disabled: gold < cost, hint: `Each mines ${fmtRate(t.cps)} gold a second`, onPick: () => buy(t) }
      })}
    />
  )

  return (
    <GameShell
      title="Idle Miner"
      category="Sim"
      score={Math.floor(totalEarned)}
      best={fmtRate(cps)}
      scoreLabel="Total mined"
      bestLabel="Gold / s"
      trackBest={false}
      levelLabel="Prestige"
      level={`×${prestigeMult}`}
      status="playing"
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn(v => !v)}
      onRestart={resetAll}
      onModeRestart={() => {
        // Switching mode keeps the mine; only an untouched one gets the new starting gold.
        if (!totalClicks && !totalBought && !prestiges) setGold(cfgRef.current.startGold)
      }}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      extraStats={
        <div className="flex flex-col items-start">
          <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Gold</span>
          <span className="text-xl sm:text-2xl font-bold text-amber-300 tabular-nums">{fmt(gold)}</span>
        </div>
      }
      footer={
        <div className="tool-group">
          <div className="mine-box">
            <div className="tool-head"><span>Prestige, {prestiges} so far</span><b className="text-fuchsia-300">×{prestigeMult}</b></div>
            <Button variant="accent" block onClick={doPrestige} disabled={prestigeGain < 1}>{prestigeGain < 1 ? `At ${fmt(nextPrestigeAt)} mined` : `Start again with +${prestigeGain}×`}</Button>
          </div>
          <div className="mine-box">
            <div className="tool-head"><span>Achievements</span><span>{Object.keys(unlocked).length} of {ACHIEVEMENTS.length}</span></div>
            <ul className="mine-goals">
              {ACHIEVEMENTS.map((a) => (
                <li key={a.id} title={a.desc} data-got={unlocked[a.id] ? '' : undefined}>
                  <Star size={13} fill={unlocked[a.id] ? 'currentColor' : 'none'} aria-label={unlocked[a.id] ? 'Done:' : 'Open:'} />{a.name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      }
      controls={[
        { key: 'Click', label: 'Swing pickaxe' },
      ]}
    >
      <div className="stage-row mine">
        <div className="stage-board">
          <Button
            variant="bare"
            className="mine-cave"
            aria-label={`Swing the pickaxe for ${fmt(goldPerClick)} gold`}
            onPointerDown={clickMine}
            onKeyDown={(e) => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); clickMine(e) } }}
          >
            <canvas ref={canvasRef} className="block h-full w-full" />
          </Button>
          {offlineMsg > 1 ? (
            <Button variant="bare" className="board-note mine-back" onClick={() => setOffline(0)}>Welcome back: <b>{fmt(offlineMsg)}</b> gold was mined while you were away</Button>
          ) : !totalClicks && !totalBought && <p className="board-note">{wide ? 'Click' : 'Tap'} the cave to mine, and buy your first pickaxe for {fmt(costOf(TIERS[0], 0, cfg.costMult))}</p>}
          {toast && (
            <div role="status" className="mine-toast">
              <Star size={20} fill="currentColor" aria-hidden="true" />
              <div><b>{toast.name}</b><span>{toast.desc}</span></div>
            </div>
          )}
        </div>
        <div className={`stage-side ${wide ? 'tool-group mine-shop' : 'tool-dock'}`}>
          {wide && <div className="tool-head"><span>Upgrades</span><span>each costs ×{cfg.costMult.toFixed(2)} more</span></div>}
          {upgrades}
        </div>
      </div>
    </GameShell>
  )
}
