// FarmingSim.jsx — 6×6 tile-based farming loop
//
// Sim game #4 of 5. Player tills soil, plants seeds, waters, watches crops
// grow through 4 stages (seed → sprout → mature → harvest-ready), harvests
// to inventory, and sells to gain gold.
//
// World state:
//   • Tiles are one of: grass, tilled, watered, planted.
//   • A planted tile carries: seedId, growthStage (0..3), stageProgress (0..1),
//     wetness (0..1). Growth advances only while wetness > 0. Rain during
//     rainy weather auto-waters every tile.
//
// Seasons:
//   Spring · Summer · Autumn · Winter, each 5 in-game days (1 tick/sec = 1
//   in-game hour → 24 real seconds per day → 120 real seconds per season).
//   Different seeds are only plantable in their allowed seasons — winter is
//   fallow, so watch the countdown.
//
// Crops (7):
//   Tomato (spring/summer), Corn (summer), Wheat (spring/autumn),
//   Pumpkin (autumn), Blueberry (summer/autumn), Carrot (spring),
//   Sunflower (summer). Each has: seedCost, sellPrice, growthTime
//   (in game hours), season list.
//
// Weather:
//   Sunny, Rain, Clouds. Rolled once per in-game day. Rain waters everything
//   automatically; clouds slow growth a hair.
//
// Persistence:
//   Whole state → localStorage on every save (throttled ~1/sec via a ref) so
//   quitting mid-game recovers exactly where you left off.
//
// Rendering:
//   One canvas for the meadow, the beds and the crops (farming-sim/art.js),
//   as large as the stage. Over it lies a grid of 36 invisible buttons, so the
//   beds can be reached with the keyboard as well.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Cloud, CloudRain, Flower2, Leaf, Snowflake, Sun } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import ToolList, { Picked, ToolArt } from '../../components/arcade/ToolList'
import fillCanvas from '../../components/arcade/fillCanvas'
import useWide from '../../components/arcade/useWide'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'
import { put, putTurned, speck, sprite } from '../../components/arcade/sprite'
import { Button } from '../../components/ui'
import { BEDS, drawCrop, drawMeadow, FRUIT, TOOL_ART } from './farming-sim/art'
import './farming-sim/farming-sim.css'

const RULES = [
  { heading: 'Goal', body: 'Grow crops, harvest them, sell them, buy more seeds. There\'s no fixed win state — best score is peak gold total. The clock only runs while the page is open.' },
  { heading: 'Controls', body: 'Pick a tool, then click or tap a bed.\nHoe — tills grass into soil.\nWater — waters a tilled bed.\nPlant — sows the picked seed on a watered bed.\nHarvest — picks a ripe crop into the basket.\nClear — returns any bed to grass.\nPicking a seed also picks the Plant tool.' },
  { heading: 'Crops', body: 'Seven crops with their own season / cost / growth time / sell price:\nTomato (spring/summer) — 8 → 22 in 12 h.\nCorn (summer) — 12 → 36 in 18 h.\nWheat (spring/autumn) — 5 → 14 in 8 h.\nPumpkin (autumn) — 20 → 80 in 30 h.\nBlueberry (summer/autumn) — 14 → 40 in 20 h.\nCarrot (spring) — 6 → 18 in 10 h.\nSunflower (summer) — 10 → 30 in 14 h.' },
  { heading: 'Seasons', body: 'Spring → Summer → Autumn → Winter, each 5 in-game days. Winter is fallow (growth multiplier 0). Different crops only accept plants in their allowed seasons.' },
  { heading: 'Weather', body: 'Rolled once per in-game day. Sunny (default) — normal growth. Rain — automatically waters every tile that day. Cloudy — 15% slower growth.' },
  { heading: 'Saving', body: 'The farm is saved in this browser as you play. Close the tab, come back days later, and every plant is where you left it.' },
  { heading: 'Difficulty', body: 'Easy = 500 starting gold, short 12 s days (game moves fast), stable weather, all seven crops. Hard = 20 starting gold, long 60 s days, wild weather, only tomato, corn and wheat. Custom exposes all four.' },
]

const DIFFICULTIES = {
  Easy:   { startFunds: 500, dayLength: 12, weatherVariance: 0.2, cropCount: 7 },
  Medium: { startFunds: 50,  dayLength: 24, weatherVariance: 1.0, cropCount: 7 },
  Hard:   { startFunds: 20,  dayLength: 60, weatherVariance: 2.0, cropCount: 3 },
}

const CUSTOM_SCHEMA = {
  startFunds:      { label: 'Starting gold',       min: 10,  max: 800, step: 10, default: 50 },
  dayLength:       { label: 'Day length (s)',      min: 8,   max: 90,  step: 2,  default: 24 },
  weatherVariance: { label: 'Weather variance',    min: 0.1, max: 3.0, step: 0.1, default: 1.0 },
  cropCount:       { label: 'Crop variety',        min: 2,   max: 7,   step: 1,  default: 7 },
}

const ROWS = 6
const COLS = 6
const TILES = ROWS * COLS

// ── Crops ──
const CROPS = {
  tomato:   { name: 'Tomato',    seed: 8,   sell: 22,  time: 12, seasons: ['spring', 'summer'] },
  corn:     { name: 'Corn',      seed: 12,  sell: 36,  time: 18, seasons: ['summer'] },
  wheat:    { name: 'Wheat',     seed: 5,   sell: 14,  time: 8,  seasons: ['spring', 'autumn'] },
  pumpkin:  { name: 'Pumpkin',   seed: 20,  sell: 80,  time: 30, seasons: ['autumn'] },
  blueberry:{ name: 'Blueberry', seed: 14,  sell: 40,  time: 20, seasons: ['summer', 'autumn'] },
  carrot:   { name: 'Carrot',    seed: 6,   sell: 18,  time: 10, seasons: ['spring'] },
  sunflower:{ name: 'Sunflower', seed: 10,  sell: 30,  time: 14, seasons: ['summer'] },
}
const CROP_IDS = Object.keys(CROPS)

const SEASONS = [
  { id: 'spring', name: 'Spring', Icon: Flower2, grow: 1.0 },
  { id: 'summer', name: 'Summer', Icon: Sun, grow: 1.2 },
  { id: 'autumn', name: 'Autumn', Icon: Leaf, grow: 0.9 },
  { id: 'winter', name: 'Winter', Icon: Snowflake, grow: 0 },
]

const WEATHERS = [
  { id: 'sun',   name: 'Sunny',  Icon: Sun,  waters: false, growMult: 1.0 },
  { id: 'rain',  name: 'Rain',   Icon: CloudRain, waters: true,  growMult: 1.0 },
  { id: 'cloud', name: 'Cloudy', Icon: Cloud,  waters: false, growMult: 0.85 },
]

const TOOLS = [
  { id: 'hoe',     name: 'Hoe',     desc: 'Turns grass into soil' },
  { id: 'water',   name: 'Water',   desc: 'Waters tilled soil' },
  { id: 'seed',    name: 'Plant',   desc: 'Sows the picked seed on watered soil' },
  { id: 'harvest', name: 'Harvest', desc: 'Collects ripe crops' },
  { id: 'sell',    name: 'Clear',   desc: 'Turns a bed back into grass' },
]
const BED = 40 // the edge of a bed in the units of its drawings

const STORAGE_KEY = 'sid-farming-sim-v1'
const DAY_HOURS = 24              // real time per day = cfg.dayLength seconds

const makeGrass = () => ({ kind: 'grass' })

function initialState(startFunds = 50) {
  return {
    tiles: Array.from({ length: TILES }, makeGrass),
    inventory: {},                 // crop id → count
    seeds: { tomato: 5, wheat: 5 }, // starter seeds
    gold: startFunds,
    hour: 0,                       // total hours elapsed
    weather: 'sun',
    lastTs: Date.now(),
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const s = JSON.parse(raw)
    if (!Array.isArray(s.tiles) || s.tiles.length !== TILES) return null
    return s
  } catch { return null }
}

function seasonOf(hour) {
  const day = Math.floor(hour / DAY_HOURS)
  const seasonIdx = Math.floor(day / 5) % 4
  return SEASONS[seasonIdx]
}
function dayInSeason(hour) {
  const day = Math.floor(hour / DAY_HOURS)
  return (day % 5) + 1
}

export default function FarmingSim() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('farming-sim'))
  const [customValues, setCustomValues] = useState(() => savedCustom('farming-sim', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const boot = useMemo(() => loadState() || initialState(cfg.startFunds), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [tiles, setTiles]        = useState(boot.tiles)
  const [inventory, setInventory]= useState(boot.inventory || {})
  const [seeds, setSeeds]        = useState(boot.seeds || {})
  const [gold, setGold]          = useState(boot.gold ?? 50)
  const [hour, setHour]          = useState(boot.hour || 0)
  const [weather, setWeather]    = useState(boot.weather || 'sun')
  const [tool, setTool]          = useState('hoe')
  const [selectedSeed, setSeedSel] = useState('tomato')
  const [soundOn, setSoundOn]    = useState(true)
  const [flash, setFlash]        = useState(null)

  const sfx = useMemo(() => getSfx(), [])
  useEffect(() => sfx.setEnabled(soundOn), [soundOn, sfx])

  const hourRef = useRef(hour)
  hourRef.current = hour
  const season = seasonOf(hour)
  const seasonDay = dayInSeason(hour)
  const weatherObj = WEATHERS.find(w => w.id === weather) || WEATHERS[0]

  // Persist, at most twice a second. The last change is always written, also
  // when the tab is closed or the page left right after it.
  const saveRef = useRef({ timer: 0, farm: null })
  const flushSave = useCallback(() => {
    const s = saveRef.current
    clearTimeout(s.timer)
    s.timer = 0
    if (!s.farm) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...s.farm, lastTs: Date.now() }))
    } catch { /* quota — ignore */ }
    s.farm = null
  }, [])
  useEffect(() => {
    const s = saveRef.current
    s.farm = { tiles, inventory, seeds, gold, hour, weather }
    if (!s.timer) s.timer = setTimeout(flushSave, 500)
  }, [tiles, inventory, seeds, gold, hour, weather, flushSave])
  useEffect(() => {
    window.addEventListener('pagehide', flushSave)
    return () => { window.removeEventListener('pagehide', flushSave); flushSave() }
  }, [flushSave])

  // ── Time tick ──
  useEffect(() => {
    let last = performance.now()
    const step = () => {
      const t = performance.now()
      if (t - last >= (cfgRef.current.dayLength * 1000) / DAY_HOURS) {
        last = t
        const next = hourRef.current + 1
        setHour(next)
        setTiles(prevTiles => advanceCrops(prevTiles, next, weatherObj, season))
        // Roll weather at each new day.
        if (next % DAY_HOURS === 0) {
          const roll = Math.random()
          const change = Math.min(0.9, 0.45 * cfgRef.current.weatherVariance)   // chance of anything but sun
          setWeather(roll >= change ? 'sun' : roll < change / 3 ? 'rain' : 'cloud')
        }
      }
      raf = requestAnimationFrame(step)
    }
    let raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weather, season.id])

  // ── Picture ──
  const wide = useWide()
  const canvasRef = useRef(null)
  const viewRef = useRef(null)
  viewRef.current = { tiles, weather, season: season.id }
  const [field, setField] = useState(null) // where the beds are, for the buttons over them
  useEffect(() => {
    const canvas = canvasRef.current, still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let room = null, art = null, raf = 0
    const stop = fillCanvas(canvas, (w, h, k) => {
      const size = Math.min(w, h), x = (w - size) / 2, y = (h - size) / 2, edge = size * 0.036
      room = { w, h, k, x, y, size, left: x + edge, top: y + edge, bed: (size - edge * 2) / COLS }
      art = null
      setField({ left: room.left, top: room.top, width: room.bed * COLS, height: room.bed * ROWS })
    })
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!room) return
      const { tiles: beds, weather: sky, season: now } = viewRef.current
      const { w, h, k, left, top, bed } = room, scale = bed / BED, ctx = canvas.getContext('2d')
      if (art?.season !== now) {
        const ground = sprite(k, w, h, (c) => { c.translate(-w / 2, -h / 2); drawMeadow(c, w, h, room, now) })
        art = { season: now, ground, crops: {}, beds: Object.fromEntries(Object.entries(BEDS).map(([id, draw]) => [id, sprite(k, bed, bed, (c) => { c.scale(scale, scale); draw(c, now) })])) }
      }
      const t = still ? 0 : performance.now() / 1000
      put(ctx, art.ground, w / 2, h / 2)
      const middle = (i) => [left + ((i % COLS) + 0.5) * bed, top + (Math.floor(i / COLS) + 0.5) * bed]
      beds.forEach((b, i) => put(ctx, art.beds[b.kind === 'grass' ? 'grass' : b.wetness > 0 ? 'wet' : 'dry'], ...middle(i)))
      beds.forEach((b, i) => {
        if (b.kind !== 'planted' || !CROPS[b.seedId]) return
        const id = `${b.seedId}${b.stage}`, [x, y] = middle(i)
        const crop = art.crops[id] ||= sprite(k, bed * 1.2, bed * 1.4, (c) => { c.scale(scale, scale); drawCrop(c, b.seedId, b.stage) })
        if (b.stage === 3) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, bed * 0.6)
          g.addColorStop(0, 'rgba(255,236,150,0.5)'); g.addColorStop(1, 'rgba(255,236,150,0)')
          ctx.fillStyle = g; ctx.fillRect(x - bed * 0.6, y - bed * 0.6, bed * 1.2, bed * 1.2)
        }
        putTurned(ctx, crop, x, y - scale * (3 + (b.stage === 3 ? Math.abs(Math.sin(t * 2 + i)) * 1.6 : 0)), Math.sin(t * 1.3 + i * 0.9) * 0.025)
      })
      if (sky === 'sun') return
      ctx.fillStyle = sky === 'rain' ? 'rgba(20,40,70,0.24)' : 'rgba(30,40,60,0.14)'
      ctx.fillRect(0, 0, w, h)
      if (sky === 'rain') {
        ctx.strokeStyle = 'rgba(206,232,255,0.55)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'
        ctx.beginPath()
        const drops = Math.min(170, (w * h) / 4200)
        for (let i = 0; i < drops; i++) {
          const fall = (speck(i, 1) + t * (0.9 + speck(i, 2) * 0.5)) % 1, x = speck(i, 3) * (w + 60) - fall * 40, y = fall * (h + 40) - 20
          ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 15)
        }
        ctx.stroke()
      } else for (let i = 0; i < 3; i++) {
        const x = ((speck(i, 6) + t * 0.012) % 1) * (w * 1.6) - w * 0.3, y = h * (0.2 + i * 0.3), r = Math.max(w, h) * 0.26
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, 'rgba(16,26,44,0.34)'); g.addColorStop(1, 'rgba(16,26,44,0)')
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2)
      }
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); stop() }
  }, [])

  const showFlash = (text) => {
    setFlash({ text })
    setTimeout(() => setFlash(f => (f && f.text === text ? null : f)), 1400)
  }

  // ── Tile action ──
  const onTileClick = (idx) => {
    const tile = tiles[idx]
    if (tool === 'hoe') {
      if (tile.kind !== 'grass') return
      setTiles(t => t.map((x, i) => i === idx ? { kind: 'tilled', wetness: 0 } : x))
      sfx.hit()
    } else if (tool === 'water') {
      if (tile.kind === 'grass') return
      setTiles(t => t.map((x, i) => i === idx ? { ...x, wetness: 1, kind: x.kind === 'tilled' ? 'watered' : x.kind } : x))
      sfx.pop()
    } else if (tool === 'seed') {
      if (tile.kind !== 'watered') { showFlash(tile.kind === 'planted' ? 'Something grows here already' : tile.kind === 'grass' ? 'Hoe and water this bed first' : 'Water this bed first'); return }
      const crop = CROPS[selectedSeed]
      if (!crop) return
      if (!crop.seasons.includes(season.id)) { showFlash(`${crop.name} won't grow in ${season.name}`); return }
      if (!(seeds[selectedSeed] > 0)) { showFlash(`No ${crop.name.toLowerCase()} seeds left: buy some`); return }
      setSeeds(s => ({ ...s, [selectedSeed]: (s[selectedSeed] || 0) - 1 }))
      setTiles(t => t.map((x, i) => i === idx ? {
        kind: 'planted',
        seedId: selectedSeed,
        stage: 0,
        progress: 0,
        wetness: x.wetness || 0.5,
        plantedAt: hour,
      } : x))
      sfx.chirp()
    } else if (tool === 'harvest') {
      if (tile.kind !== 'planted' || tile.stage < 3) { showFlash(tile.kind === 'planted' ? 'Not ripe yet' : 'Nothing grows here'); return }
      const cropId = tile.seedId
      setInventory(inv => ({ ...inv, [cropId]: (inv[cropId] || 0) + 1 }))
      setTiles(t => t.map((x, i) => i === idx ? { kind: 'tilled', wetness: 0 } : x))
      sfx.coin()
    } else if (tool === 'sell') {
      setTiles(t => t.map((x, i) => i === idx ? { kind: 'grass' } : x))
      sfx.pop()
    }
  }

  // ── Buy seeds / sell inventory ──
  const buySeed = (id, count = 1) => {
    const crop = CROPS[id]
    const cost = crop.seed * count
    if (gold < cost) { showFlash('Not enough gold'); return }
    setGold(g => g - cost)
    setSeeds(s => ({ ...s, [id]: (s[id] || 0) + count }))
    sfx.coin()
  }
  const sellCrop = (id, count = 1) => {
    const have = inventory[id] || 0
    if (have < count) { showFlash('None to sell'); return }
    const crop = CROPS[id]
    setInventory(inv => ({ ...inv, [id]: have - count }))
    setGold(g => g + crop.sell * count)
    sfx.coin()
  }
  const sellAll = () => {
    let total = 0
    for (const [id, count] of Object.entries(inventory)) {
      if (count > 0) total += (CROPS[id]?.sell || 0) * count
    }
    if (total === 0) { showFlash('Empty basket'); return }
    setGold(g => g + total)
    setInventory({})
    sfx.win()
  }

  const resetAll = () => {
    if (!confirm('Reset the farm? This wipes gold, beds and basket.')) return
    const fresh = initialState(cfgRef.current.startFunds)
    setTiles(fresh.tiles); setInventory({}); setSeeds(fresh.seeds)
    setGold(fresh.gold); setHour(0); setWeather('sun')
  }

  // Derived: total crops in inventory + value.
  const invTotal = useMemo(() => {
    let value = 0, count = 0
    for (const [id, n] of Object.entries(inventory)) {
      value += (CROPS[id]?.sell || 0) * n
      count += n
    }
    return { value, count }
  }, [inventory])

  const crop = CROPS[selectedSeed]
  const shown = CROP_IDS.filter((id, i) => i < cfg.cropCount || seeds[id] > 0)
  const pickSeed = (id) => { setSeedSel(id); setTool('seed') }
  const picture = (draw, size = 30) => <ToolArt draw={draw} view={25} size={size} />

  // The steps up to the first plant.
  const untouched = !invTotal.count && tiles.every((t) => t.kind !== 'planted')
  const advice = flash?.text || (!untouched || hour > DAY_HOURS * 3 ? null
    : tiles.some((t) => t.kind === 'watered') ? 'Now pick a seed for this season and plant it'
      : tiles.some((t) => t.kind === 'tilled') ? 'Water the soil: seeds only grow in wet beds'
        : 'Take the hoe and turn some grass into soil')

  const basket = (
    <div className="farm-basket">
      <div className="tool-head"><span>Basket</span>{invTotal.count > 0 && <span>worth <b className="text-amber-300">{invTotal.value} gold</b></span>}</div>
      {invTotal.count > 0 ? (
        <div className="farm-crops">
          {CROP_IDS.filter((id) => inventory[id] > 0).map((id) => (
            <Button key={id} variant="bare" className="tool farm-crop" onClick={() => sellCrop(id)} title={`Sell one for ${CROPS[id].sell} gold`} aria-label={`Sell one ${CROPS[id].name.toLowerCase()} for ${CROPS[id].sell} gold`}>
              <span className="tool-art">{picture(FRUIT[id], 26)}<span className="tool-badge">{inventory[id]}</span></span>
              <span className="tool-price">+{CROPS[id].sell}</span>
            </Button>
          ))}
        </div>
      ) : <p className="farm-empty">Ripe crops land here. Sell them one by one or all at once.</p>}
    </div>
  )
  const sellButton = <Button variant="primary" block disabled={!invTotal.count} onClick={sellAll}>{invTotal.count ? `Sell all for ${invTotal.value}` : 'Nothing to sell'}</Button>

  return (
    <GameShell
      title="Farming Sim"
      category="Sim"
      score={gold}
      scoreLabel="Gold"
      bestLabel="Peak"
      status="playing"
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn(v => !v)}
      onRestart={resetAll}
      onModeRestart={() => {
        // Switching mode keeps the farm; only an untouched one gets the new starting gold.
        if (tiles.every((t) => t.kind === 'grass') && !invTotal.count && seeds.tomato === 5 && seeds.wheat === 5) setGold(cfgRef.current.startFunds)
      }}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      extraStats={
        <>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Day</span>
            <span className="text-lg font-bold text-ink-1">{seasonDay} / 5</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Season</span>
            <span className="text-lg font-bold text-emerald-300 inline-flex items-center gap-1.5"><season.Icon size={16} aria-hidden="true" />{season.name}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Weather</span>
            <span className="text-lg font-bold text-cyan-300 inline-flex items-center gap-1.5"><weatherObj.Icon size={16} aria-hidden="true" />{weatherObj.name}</span>
          </div>
        </>
      }
      footer={!wide && basket}
      controls={[
        { key: 'Click', label: 'Use the picked tool on a bed' },
      ]}
    >
      <div className="stage-row farm">
        <div className="stage-board">
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
          {field && (
            <div className="farm-beds" style={field}>
              {tiles.map((t, i) => (
                <Button key={i} variant="bare" className="farm-bed" onClick={() => onTileClick(i)} aria-label={`Bed ${i + 1}: ${bedName(t)}`} />
              ))}
            </div>
          )}
          {advice && <p className="board-note" role="status">{advice}</p>}
        </div>
        <div className="stage-side tool-dock farm-side">
          <ToolList label="Tools" cols={5} items={TOOLS.map(({ id, name, desc }) => ({ id, name, hint: desc, art: picture(TOOL_ART[id]), on: tool === id, onPick: () => setTool(id) }))} />
          {wide ? (
            <div className="farm-seeds" role="group" aria-label="Seeds">
              {shown.map((id) => {
                const c = CROPS[id], grows = c.seasons.includes(season.id)
                return (
                  <div key={id} className="farm-seed" data-off={!grows || undefined}>
                    <Button variant="bare" className="farm-pick" aria-pressed={selectedSeed === id} onClick={() => pickSeed(id)} title={`Grows in ${c.seasons.join(' and ')}, ${c.time} hours, sells for ${c.sell}`}>
                      {selectedSeed === id && <Picked />}
                      <span className="tool-art">{picture(FRUIT[id])}{seeds[id] > 0 && <span className="tool-badge">{seeds[id]}</span>}</span>
                      <span className="farm-words"><b>{c.name}</b><span>{grows ? `${c.time} h, sells for ${c.sell}` : `not in ${season.name.toLowerCase()}`}</span></span>
                    </Button>
                    <Button variant="success" className="!min-h-[44px] !px-2" disabled={gold < c.seed} onClick={() => buySeed(id)} aria-label={`Buy a ${c.name.toLowerCase()} seed for ${c.seed} gold`}>Buy {c.seed}</Button>
                  </div>
                )
              })}
            </div>
          ) : (
            <ToolList label="Seeds" cols={7} items={shown.map((id) => ({ id, name: CROPS[id].name, art: picture(FRUIT[id], 28), price: CROPS[id].seasons.includes(season.id) ? CROPS[id].seed : 'off', badge: seeds[id], on: selectedSeed === id, onPick: () => pickSeed(id) }))} />
          )}
          {wide && basket}
          <div className="farm-trade">
            {!wide && <Button variant="success" block disabled={gold < crop.seed} onClick={() => buySeed(selectedSeed)}>Buy {crop.name.toLowerCase()}: {crop.seed}</Button>}
            {sellButton}
          </div>
        </div>
      </div>
    </GameShell>
  )
}

const bedName = ({ kind, seedId, stage, wetness }) => (kind === 'planted'
  ? `${CROPS[seedId]?.name || 'plant'}, ${stage === 3 ? 'ripe' : `stage ${stage + 1} of 4${wetness > 0 ? '' : ', dry'}`}`
  : { grass: 'grass', tilled: 'soil', watered: 'wet soil' }[kind])

// ── Time-step: advance every planted tile by 1 in-game hour ──
function advanceCrops(tiles, hour, weather, season) {
  return tiles.map(t => {
    if (t.kind === 'planted') {
      const crop = CROPS[t.seedId]
      if (!crop) return t
      // Growth requires water and non-winter.
      let wet = Math.max(0, (t.wetness || 0) - 0.03)      // slow dry
      if (weather.waters) wet = 1                          // rain restocks
      const canGrow = wet > 0 && season.grow > 0
      const dt = canGrow ? (3 / crop.time)    /* three stages in crop.time hours */ * season.grow * weather.growMult : 0
      let progress = (t.progress || 0) + dt
      let stage = t.stage
      while (progress >= 1 && stage < 3) { progress -= 1; stage++ }
      progress = stage >= 3 ? 1 : progress
      return { ...t, wetness: wet, progress, stage }
    }
    if (t.kind === 'watered') {
      // Watered dries back to tilled after a while.
      let wet = Math.max(0, (t.wetness || 1) - 0.02)
      if (weather.waters) wet = 1
      return wet <= 0 ? { kind: 'tilled', wetness: 0 } : { ...t, wetness: wet }
    }
    if (t.kind === 'tilled' && weather.waters) {
      return { kind: 'watered', wetness: 1 }
    }
    return t
  })
}
