import { useEffect, useRef } from 'react'
import { still } from '../redesign/motion'

// ─── Reactor core canvas — rectangular fuel-channel grid ──────
// Grid of ~50 × 25 fuel channels (compact rectangular fit vs. the real
// RBMK's ~1661 hex-arranged channels). Renders live per-cell colours,
// neutron particles, control rods dropping from the top, and SCRAM event
// ticker overlay. Everything is drawn to a single <canvas> via
// requestAnimationFrame for perf — DOM would be far too slow for
// 1250 cells × ~500 particles.
//
// Cell state:
//   fresh   → blue      (U-235 rich, unburnt)
//   normal  → light grey (mixed, baseline U-238 dominated)
//   fission → red       (currently fissioning — recent event)
//   spent   → dark      (burnup complete, fission products dominate)
//   capture → hollow ring overlay (U-238 → U-239 → Np → Pu path)
//
// Physics-lite: neutron dots walk with random velocities, each traversal
// of a fresh cell has p ≈ fissionProbability of triggering a fission →
// recolour red + spawn 2 more neutrons + increment burnup counter. Cap
// at ~500 live neutrons for perf. Numbers are chosen to look right, not
// to be a full transport calculation.
const GRID_COLS = 50
const GRID_ROWS = 25
const MAX_PARTICLES = 500

export default function CoreElevation({ power, rodPos, az5Fired, onEvent }) {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)      // persistent cell + particle state
  const rafRef = useRef(0)
  const countRef = useRef(null)
  const live = useRef({})
  live.current = { power, rodPos }
  const eventCounterRef = useRef(0)
  const scramFlashRef = useRef(0)    // countdown frames for SCRAM banner

  // Initialise cell state once
  if (!stateRef.current) {
    const cells = new Array(GRID_COLS * GRID_ROWS)
    for (let i = 0; i < cells.length; i++) {
      // Radial distance from centre → higher enrichment near middle
      const cx = i % GRID_COLS, cy = Math.floor(i / GRID_COLS)
      const dx = (cx - GRID_COLS / 2) / (GRID_COLS / 2)
      const dy = (cy - GRID_ROWS / 2) / (GRID_ROWS / 2)
      const rr = Math.hypot(dx, dy)
      // Cell type: 0 fresh, 1 normal, 2 spent, 3 capture-marked
      let type = 1
      const roll = Math.random()
      if (rr < 0.5 && roll < 0.55) type = 0
      else if (rr > 0.85 && roll < 0.35) type = 2
      else if (roll < 0.05) type = 3
      cells[i] = {
        type,
        heat: 0,          // recent fission activity 0..1, decays over time
        burnup: type === 2 ? 0.9 : type === 0 ? 0 : 0.3, // 0 fresh → 1 spent
      }
    }
    stateRef.current = {
      cells,
      particles: [],
      neutronsAlive: 0,
      fissionsThisFrame: 0,
      cumFissions: 0,
      lastTs: performance.now(),
      lastSpawn: 0,
    }
  }

  // React to AZ-5 press: cascade a flash + slam rods
  useEffect(() => {
    if (az5Fired) {
      scramFlashRef.current = 90 // ~1.5s of banner
      eventCounterRef.current += 1
      if (onEvent) onEvent({ id: eventCounterRef.current, text: 'All rods dropped', kind: 'critical' })
    }
  }, [az5Fired, onEvent])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resize = () => {
      const parent = canvas.parentElement
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = parent.clientWidth, h = parent.clientHeight
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr
        canvas.height = h * dpr
      }
      return { w, h, dpr }
    }

    const step = () => {
      const dims = resize()
      if (!dims) return
      const { w, h, dpr } = dims
      const ctx = canvas.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const now = performance.now()
      const dt = Math.min(0.05, (now - stateRef.current.lastTs) / 1000)
      stateRef.current.lastTs = now

      // Compute current power for spawn rate
      const { power, rodPos } = live.current
      const powerFrac = Math.max(0.02, Math.min(15, power / 3200))

      // Background
      ctx.fillStyle = '#05050a'
      ctx.fillRect(0, 0, w, h)

      // Cell layout
      const cellW = w / GRID_COLS
      const cellH = h / GRID_ROWS
      const cellR = Math.min(cellW, cellH) * 0.36

      const cells = stateRef.current.cells

      // Decay heat + burnup progression each frame
      // real burnup timescale is years — here we compress massively so
      // the user sees blue → red → grey → black in a demo session.
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i]
        c.heat *= Math.exp(-dt * 1.4)
        // High-flux fresh cells burn out
        if (c.type === 0 && powerFrac > 0.5) {
          c.burnup = Math.min(1, c.burnup + dt * 0.008 * powerFrac)
          if (c.burnup > 0.55) c.type = 1
          if (c.burnup > 0.9) c.type = 2
        } else if (c.type === 1 && powerFrac > 1.5) {
          c.burnup = Math.min(1, c.burnup + dt * 0.004 * powerFrac)
          if (c.burnup > 0.9) c.type = 2
        }
      }

      // Draw cells
      for (let cy = 0; cy < GRID_ROWS; cy++) {
        for (let cx = 0; cx < GRID_COLS; cx++) {
          const idx = cy * GRID_COLS + cx
          const c = cells[idx]
          const px = cx * cellW + cellW / 2
          const py = cy * cellH + cellH / 2
          let col
          if (c.heat > 0.15) {
            // Currently fissioning → red gradient with heat
            const h1 = Math.min(1, c.heat)
            col = `rgb(${Math.round(200 + 55 * h1)},${Math.round(60 * (1 - h1))},${Math.round(70 * (1 - h1))})`
          } else if (c.type === 0) {
            col = '#4a7dc9' // fresh blue
          } else if (c.type === 2) {
            col = '#1a1a22' // spent nearly black
          } else if (c.type === 3) {
            col = '#8b8b95' // capture site grey
          } else {
            col = '#6a6a75' // baseline grey
          }
          ctx.fillStyle = col
          ctx.beginPath()
          ctx.arc(px, py, cellR, 0, Math.PI * 2)
          ctx.fill()
          if (c.type === 3) {
            // hollow ring overlay = capture event
            ctx.strokeStyle = 'rgba(0,0,0,0.9)'
            ctx.lineWidth = 1.4
            ctx.beginPath()
            ctx.arc(px, py, cellR * 0.6, 0, Math.PI * 2)
            ctx.stroke()
          }
        }
      }

      // Control rods — 24 vertical bars evenly spaced across the top,
      // length ∝ (100 - rodPos)/100. On AZ-5 they slam down further.
      const insertion = 1 - rodPos / 100 // 0=out, 1=in
      const rodCount = 24
      const rodW = Math.max(3, cellW * 0.35)
      const rodStep = w / rodCount
      const rodLen = h * insertion
      ctx.fillStyle = 'rgba(15,15,20,0.92)'
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      ctx.lineWidth = 1
      for (let i = 0; i < rodCount; i++) {
        const rx = i * rodStep + rodStep / 2 - rodW / 2
        ctx.fillRect(rx, 0, rodW, rodLen)
        ctx.strokeRect(rx, 0, rodW, rodLen)
        // tip highlight (graphite displacer — the Chernobyl flaw)
        if (rodLen > 6 && rodPos > 5) {
          ctx.fillStyle = 'rgba(160, 100, 80, 0.85)' // graphite hue
          ctx.fillRect(rx, rodLen - 4, rodW, 4)
          ctx.fillStyle = 'rgba(15,15,20,0.92)'
        }
      }

      // Particle system — spawn neutrons proportional to power
      // Each fission ~2.4 free neutrons; we throttle spawn to visual
      // density. Neutrons walk at fixed speed and randomly trigger
      // new fissions.
      const P = stateRef.current
      const spawnBudget = Math.min(50, Math.floor(powerFrac * 6))
      for (let s = 0; s < spawnBudget && P.particles.length < MAX_PARTICLES; s++) {
        // Spawn at a random fresh cell interior
        const idx = Math.floor(Math.random() * cells.length)
        if (cells[idx].type === 2) continue
        const cx = (idx % GRID_COLS) * cellW + cellW / 2
        const cy = Math.floor(idx / GRID_COLS) * cellH + cellH / 2
        const angle = Math.random() * Math.PI * 2
        const speed = 60 + Math.random() * 80
        P.particles.push({
          x: cx, y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.8 + Math.random() * 1.6,
        })
      }

      // Advance particles + check collisions with cells
      ctx.fillStyle = '#e0f2fe'
      const parts = P.particles
      let kept = 0
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i]
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.life -= dt
        if (p.life <= 0 || p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue
        // Which cell is it in?
        const cx = Math.floor(p.x / cellW)
        const cy = Math.floor(p.y / cellH)
        if (cx >= 0 && cx < GRID_COLS && cy >= 0 && cy < GRID_ROWS) {
          const idx = cy * GRID_COLS + cx
          const c = cells[idx]
          // Fission probability depends on cell type + rod insertion damping
          const rodDamp = 1 - 0.85 * insertion
          let fp = 0
          if (c.type === 0) fp = 0.018 * rodDamp
          else if (c.type === 1) fp = 0.008 * rodDamp
          else if (c.type === 2) fp = 0.001 * rodDamp
          if (Math.random() < fp) {
            c.heat = Math.min(1, c.heat + 0.8)
            c.burnup = Math.min(1, c.burnup + 0.02)
            P.cumFissions++
            // Spawn 2 daughter neutrons
            for (let k = 0; k < 2 && parts.length + kept < MAX_PARTICLES; k++) {
              const a = Math.random() * Math.PI * 2
              const sp = 60 + Math.random() * 80
              parts.push({
                x: p.x, y: p.y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                life: 0.8 + Math.random() * 1.5,
              })
            }
            // Emit a UI event on rare big events
            if ((P.cumFissions % 137) === 0 && onEvent) {
              eventCounterRef.current++
              onEvent({ id: eventCounterRef.current, text: `Chain of fissions at column ${cx + 1}, row ${cy + 1}`, kind: 'info' })
            }
            continue // absorbed — don't keep the incoming neutron
          }
        }
        parts[kept++] = p
      }
      parts.length = kept
      P.neutronsAlive = kept

      // Render surviving neutrons
      ctx.fillStyle = '#f0f9ff'
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i]
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2)
      }

      // Grid border
      ctx.strokeStyle = 'rgba(255,255,255,0.1)'
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1)

      if (countRef.current && (P.frame = (P.frame || 0) + 1) % 12 === 0)
        countRef.current.textContent = `${P.neutronsAlive} neutrons in flight, ${P.cumFissions.toLocaleString('en')} nuclei split`
      if (scramFlashRef.current > 0) {
        const a = Math.min(1, scramFlashRef.current / 45)
        ctx.fillStyle = `rgba(244,63,94,${0.35 * a})`
        ctx.fillRect(0, 0, w, h)
        scramFlashRef.current--
      }

      rafRef.current = seen && !quiet ? requestAnimationFrame(step) : 0
    }
    // Asleep while off screen. With reduced motion it is a still picture.
    const quiet = still()
    let seen = false
    const look = new IntersectionObserver((entries) => {
      seen = entries.at(-1).isIntersecting
      if (seen && !rafRef.current) rafRef.current = requestAnimationFrame(step)
    })
    look.observe(canvas)
    return () => {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
      look.disconnect()
    }
  }, [onEvent])

  return (
    <div className='relative w-full overflow-hidden rounded-3xl bg-[#05050a] shadow-[inset_0_0_0_1px_var(--line)]' style={{ aspectRatio: `${GRID_COLS} / ${GRID_ROWS}` }}>
      <canvas ref={canvasRef} className='block h-full w-full' role='img' aria-label='The core from the side: fuel cells, control rods coming in from above, and neutrons splitting nuclei' />
      <p ref={countRef} className='absolute bottom-2 left-2 rounded-full bg-black/70 px-3 py-1 text-sm text-white sm:bottom-4 sm:left-4' />
    </div>
  )
}
