// CoreChannelMap — cinematic top-down view of the RBMK-1000 pile cap.
//
// A circular lattice of fuel channels coloured by local power/temperature
// (programmatic blue → red heat ramp — DATA-driven simulation colour),
// a Cherenkov-blue glow that breathes with reactor power, control-rod
// channels whose caps visibly drive in/out with the live rod state, and
// void bubbles sparkling wherever the coolant is boiling (α).
//
// Presentation only: every number it draws comes in via props from the
// page's existing sim state — it never touches the simulator.
//
// Theme: the map is a dark instrument bay (own data-theme="dark" island —
// allowed for control-room panels). Neutral chrome (background, hairlines,
// text) is resolved from tokens via cssRgb/cssVar AT the canvas element,
// and re-resolved on theme flips per the kit contract.
//
// Reduced motion: no flicker, no bubble animation (static stipple), rods
// snap to position, no AZ-5 flash decay theatrics.
import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'
import { cssRgb, cssVar, onThemeChange } from '../redesign/theme'

const N = 23 // lattice pitch — ~400 channels inside the circle

// Blue → red → white-hot heat ramp. t is relative channel power, 0..~1.6.
function heatColor(t) {
  const x = Math.max(0, Math.min(1.6, t))
  if (x <= 1) {
    const hue = Math.round(226 * (1 - x))        // 226 (blue) → 0 (red)
    const light = Math.round(15 + 36 * x)
    return `hsl(${hue} 72% ${light}%)`
  }
  // beyond nominal — climb towards white-hot
  const o = x - 1
  return `hsl(14 ${Math.round(72 - 40 * o)}% ${Math.round(51 + 40 * o)}%)`
}

export default function CoreChannelMap({
  power = 3200,      // MW thermal
  rodPos = 60,       // % withdrawn (0 = fully in)
  voidFrac = 0,      // α, 0..1
  az5Fired = false,
  danger = 0,        // 0 nominal · 1 warning · 2 critical
  children,          // caption overlay slot (replay)
}) {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const rafRef = useRef(0)
  const reduce = useReducedMotion()

  // Latest props readable from the rAF loop without re-subscribing.
  const propsRef = useRef({})
  propsRef.current = { power, rodPos, voidFrac, danger, reduce }

  // Build the lattice once.
  if (!stateRef.current) {
    const channels = []
    const R = (N - 1) / 2 - 0.2
    for (let gy = 0; gy < N; gy++) {
      for (let gx = 0; gx < N; gx++) {
        const dx = gx - (N - 1) / 2
        const dy = gy - (N - 1) / 2
        const r = Math.hypot(dx, dy)
        if (r > R) continue
        channels.push({
          gx, gy,
          r: r / R,                                  // 0 centre → 1 rim
          isRod: ((gx * 3 + gy * 5) % 9) === 0,      // ~1/9 are rod channels
          seed: ((gx * 7919 + gy * 104729) % 628) / 100, // deterministic phase
        })
      }
    }
    stateRef.current = {
      channels,
      bubbles: [],
      disp: { p: power / 3200, ins: 1 - rodPos / 100, al: voidFrac },
      slam: 0,
      flash: 0,
      pal: null,
      lastTs: performance.now(),
    }
  }

  // AZ-5 edge → rods slam + white flash.
  useEffect(() => {
    if (az5Fired && stateRef.current) {
      stateRef.current.slam = 1
      stateRef.current.flash = 1
    }
  }, [az5Fired])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resolvePal = () => {
      const el = canvas
      stateRef.current.pal = {
        bg:         cssRgb('--bg-c', 1, el),
        vessel:     cssRgb('--surface-2-c', 1, el),
        line:       cssRgb('--line-c', 0.1, el),
        lineStrong: cssRgb('--line-c', 0.22, el),
        inkMut:     cssRgb('--ink-3-c', 1, el),
        rodFill:    cssRgb('--bg-c', 0.95, el),
        accent:     cssRgb('--accent-c', 0.9, el),
        rose:       cssVar('--rose', el) || '#f43f5e',
      }
    }
    resolvePal()
    const offTheme = onThemeChange(resolvePal)

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return null
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = parent.clientWidth
      if (!w) return null
      if (canvas.width !== w * dpr || canvas.height !== w * dpr) {
        canvas.width = w * dpr
        canvas.height = w * dpr
      }
      return { w, dpr }
    }

    const step = () => {
      rafRef.current = requestAnimationFrame(step)
      const dims = resize()
      if (!dims) return
      const { w, dpr } = dims
      const ctx = canvas.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const S = stateRef.current
      const { power: P, rodPos: rp, voidFrac: vf, danger: dng, reduce: rm } = propsRef.current
      const now = performance.now()
      const dt = Math.min(0.05, (now - S.lastTs) / 1000)
      S.lastTs = now
      const pal = S.pal

      // Ease displayed values toward targets (snap under reduced motion).
      const targets = { p: Math.max(0, P / 3200), ins: 1 - rp / 100, al: Math.max(0, Math.min(1, vf)) }
      const k = rm ? 1 : 1 - Math.exp(-dt * (S.slam > 0.05 ? 9 : 3))
      S.disp.p += (targets.p - S.disp.p) * k
      S.disp.ins += (targets.ins - S.disp.ins) * k
      S.disp.al += (targets.al - S.disp.al) * k
      S.slam *= rm ? 0 : Math.exp(-dt * 1.6)
      S.flash *= rm ? 0 : Math.exp(-dt * 2.4)

      const cx = w / 2, cy = w / 2
      const vesselR = w * 0.47

      // Background + vessel
      ctx.fillStyle = pal.bg
      ctx.fillRect(0, 0, w, w)
      ctx.fillStyle = pal.vessel
      ctx.beginPath(); ctx.arc(cx, cy, vesselR, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = pal.lineStrong
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.strokeStyle = pal.line
      ctx.beginPath(); ctx.arc(cx, cy, vesselR * 0.985, 0, Math.PI * 2); ctx.stroke()

      // Channels
      const pitch = (vesselR * 2 * 0.92) / N
      const chR = pitch * 0.4
      const rodDamp = 1 - 0.75 * S.disp.ins // inserted rods flatten the field
      const t0 = now * 0.0022
      for (let i = 0; i < S.channels.length; i++) {
        const ch = S.channels[i]
        const px = cx + (ch.gx - (N - 1) / 2) * pitch
        const py = cy + (ch.gy - (N - 1) / 2) * pitch
        const profile = 1.18 - 0.6 * ch.r * ch.r // cosine-ish radial flux shape
        const flick = rm ? 1 : 0.92 + 0.14 * Math.sin(t0 + ch.seed)
        const t = S.disp.p * profile * flick * (ch.isRod ? rodDamp : 1)
        ctx.fillStyle = heatColor(t)
        ctx.beginPath()
        ctx.arc(px, py, chR, 0, Math.PI * 2)
        ctx.fill()
        // hot channels bloom a little
        if (t > 0.85) {
          ctx.globalAlpha = Math.min(0.5, (t - 0.85) * 0.9)
          ctx.beginPath()
          ctx.arc(px, py, chR * 1.8, 0, Math.PI * 2)
          ctx.fill()
          ctx.globalAlpha = 1
        }
      }

      // Cherenkov glow — additive blue breath over the hot zone.
      // Simulation colour (Cherenkov blue), generated programmatically.
      const glowA = Math.min(0.5, 0.08 + 0.3 * Math.sqrt(Math.max(0, S.disp.p)))
      ctx.globalCompositeOperation = 'lighter'
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, vesselR)
      grad.addColorStop(0, `rgba(88, 170, 255, ${glowA})`)
      grad.addColorStop(0.55, `rgba(70, 140, 240, ${glowA * 0.4})`)
      grad.addColorStop(1, 'rgba(60, 120, 230, 0)')
      ctx.fillStyle = grad
      ctx.beginPath(); ctx.arc(cx, cy, vesselR, 0, Math.PI * 2); ctx.fill()
      ctx.globalCompositeOperation = 'source-over'

      // Control-rod caps — disc grows as the rod drives IN.
      for (let i = 0; i < S.channels.length; i++) {
        const ch = S.channels[i]
        if (!ch.isRod) continue
        const px = cx + (ch.gx - (N - 1) / 2) * pitch
        const py = cy + (ch.gy - (N - 1) / 2) * pitch
        const ins = S.disp.ins
        const rr = chR * (0.34 + 0.72 * ins)
        ctx.fillStyle = pal.rodFill
        ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = pal.lineStrong
        ctx.lineWidth = 1
        ctx.stroke()
        // graphite displacer hint while the tip transits the core
        if (ins > 0.02 && ins < 0.3) {
          ctx.strokeStyle = pal.accent
          ctx.beginPath(); ctx.arc(px, py, rr + 1.5, 0, Math.PI * 2); ctx.stroke()
        }
      }

      // Void bubbles — spawn where coolant boils (α).
      if (!rm) {
        const spawnN = S.disp.al * S.disp.p > 0.02 ? Math.round(S.disp.al * 5 + S.slam * 4) : 0
        for (let s = 0; s < spawnN && S.bubbles.length < 110; s++) {
          const ch = S.channels[(Math.random() * S.channels.length) | 0]
          if (ch.r > 0.92) continue
          S.bubbles.push({
            x: cx + (ch.gx - (N - 1) / 2) * pitch + (Math.random() - 0.5) * pitch,
            y: cy + (ch.gy - (N - 1) / 2) * pitch + (Math.random() - 0.5) * pitch,
            r: chR * (0.3 + Math.random() * 0.5),
            life: 1,
          })
        }
        let kept = 0
        for (let i = 0; i < S.bubbles.length; i++) {
          const b = S.bubbles[i]
          b.life -= dt * 1.5
          b.r += dt * pitch * 0.9
          if (b.life <= 0) continue
          ctx.strokeStyle = `rgba(205, 232, 255, ${0.55 * b.life})`
          ctx.lineWidth = 1.2
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke()
          S.bubbles[kept++] = b
        }
        S.bubbles.length = kept
      } else if (S.disp.al > 0.03) {
        // Reduced motion: static stipple on a deterministic channel subset.
        ctx.strokeStyle = 'rgba(205, 232, 255, 0.4)'
        ctx.lineWidth = 1.2
        for (let i = 0; i < S.channels.length; i++) {
          const ch = S.channels[i]
          if (((ch.gx * 7 + ch.gy * 11) % 13) / 13 >= S.disp.al) continue
          const px = cx + (ch.gx - (N - 1) / 2) * pitch
          const py = cy + (ch.gy - (N - 1) / 2) * pitch
          ctx.beginPath(); ctx.arc(px, py, chR * 0.8, 0, Math.PI * 2); ctx.stroke()
        }
      }

      // AZ-5 flash
      if (S.flash > 0.02) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.2 * S.flash})`
        ctx.beginPath(); ctx.arc(cx, cy, vesselR, 0, Math.PI * 2); ctx.fill()
      }

      // Danger ring around the vessel
      if (dng > 0) {
        const pulse = rm ? 0.8 : 0.55 + 0.45 * Math.sin(now * 0.008)
        ctx.strokeStyle = pal.rose
        ctx.globalAlpha = (dng >= 2 ? 0.9 : 0.5) * pulse
        ctx.lineWidth = dng >= 2 ? 3 : 2
        ctx.beginPath(); ctx.arc(cx, cy, vesselR + 2, 0, Math.PI * 2); ctx.stroke()
        ctx.globalAlpha = 1
      }

      // Status line
      ctx.fillStyle = pal.inkMut
      ctx.font = '10px ui-monospace, Menlo, monospace'
      ctx.fillText(
        `${S.channels.length} ch · rods ${rp.toFixed(0)}% out · α ${S.disp.al.toFixed(2)} · ${(S.disp.p * 3200).toFixed(0)} MW`,
        10, w - 10,
      )
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(rafRef.current)
      offTheme()
    }
  }, [])

  return (
    <div data-theme='dark' className='glass-surface rounded-card p-3 h-full' style={{ background: 'var(--surface-1)' }}>
      <div className='flex items-center justify-between gap-2 mb-2'>
        <p className='eyebrow'>Core channel map · top-down</p>
        <span className='text-[10px] font-mono text-ink-3'>RBMK-1000 pile cap</span>
      </div>
      <div className='relative mx-auto w-full max-w-[560px]'>
        <canvas
          ref={canvasRef}
          className='block w-full rounded-xl'
          style={{ aspectRatio: '1 / 1' }}
          role='img'
          aria-label='Top-down reactor core map: fuel channels coloured by local power, control rods and void bubbles animated from the live simulation state'
        />
        {children}
      </div>
      <div className='mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono text-ink-3'>
        <span className='inline-flex items-center gap-1'>
          <span className='inline-block h-2 w-6 rounded-sm' style={{ background: `linear-gradient(90deg, ${heatColor(0.08)}, ${heatColor(0.5)}, ${heatColor(1)}, ${heatColor(1.5)})` }} />
          channel power
        </span>
        <span className='inline-flex items-center gap-1'>
          <span className='inline-block w-2.5 h-2.5 rounded-full border border-line-strong bg-bg' /> control rod (in)
        </span>
        <span className='inline-flex items-center gap-1'>
          <span className='inline-block w-2.5 h-2.5 rounded-full border' style={{ borderColor: 'rgba(205,232,255,0.7)' }} /> void bubble
        </span>
        <span className='inline-flex items-center gap-1'>
          <span className='inline-block w-2.5 h-2.5 rounded-full' style={{ background: 'radial-gradient(circle, rgba(88,170,255,0.9), rgba(88,170,255,0))' }} /> Cherenkov glow
        </span>
      </div>
    </div>
  )
}
