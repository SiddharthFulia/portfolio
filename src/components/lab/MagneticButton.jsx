// A button that leans towards the pointer, in a field of needles that point at it.
// The one animation frame loop runs only while something still moves.
import { useEffect, useRef, useState } from 'react'
import { Button } from '../ui'
import { still } from '../redesign/motion'

const REACH = 190      // px around the button where it starts to lean
const PULL = 0.35
const GRID = 34        // px between needles
const REST = -0.7      // the angle of a needle nothing pulls at
const WAVE = 900       // ms a click travels through the field

const MagneticButton = () => {
  const stage = useRef(null)
  const canvas = useRef(null)
  const button = useRef(null)
  const wave = useRef(() => {})
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = stage.current
    const ctx = canvas.current.getContext('2d')
    const calm = still()
    const m = { x: 0, y: 0, tx: 0, ty: 0, power: 0, goal: 0 } // where the field points
    const lean = { x: 0, y: 0, tx: 0, ty: 0 }
    let w = 0, h = 0, frame = 0, start = 0, clicked = -1, touring = !calm, close = false

    const draw = (ring) => {
      ctx.clearRect(0, 0, w, h)
      ctx.lineCap = 'round'
      for (let y = (h % GRID) / 2 + GRID / 2; y < h; y += GRID) {
        for (let x = (w % GRID) / 2 + GRID / 2; x < w; x += GRID) {
          const dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy) || 1
          const s = m.power / (1 + (d / 260) ** 2)
          let glow = m.power * Math.exp(-((d / 170) ** 2))
          if (ring >= 0) glow = Math.min(1, glow + (1 - ring) * Math.exp(-(((Math.hypot(x - w / 2, y - h / 2) - ring * w * 0.6) / 46) ** 2)))
          const a = Math.atan2(Math.sin(REST) * (1 - s) + (dy / d) * s, Math.cos(REST) * (1 - s) + (dx / d) * s)
          const len = 6 + 7 * glow
          ctx.strokeStyle = `rgba(${Math.round(120 + 131 * glow)}, ${Math.round(126 + 40 * glow)}, ${Math.round(150 - 80 * glow)}, ${0.34 + 0.66 * glow})`
          ctx.lineWidth = 2 + 1.4 * glow
          ctx.beginPath()
          ctx.moveTo(x - Math.cos(a) * len, y - Math.sin(a) * len)
          ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len)
          ctx.stroke()
        }
      }
    }

    const tick = (now) => {
      frame = 0
      // As you arrive the magnet circles the button once, so you see what it does.
      if (touring) {
        start ||= now
        const t = (now - start) / 2600
        if (t < 1) aim(w / 2 + Math.cos(t * 6.6 - 2.4) * Math.min(150, w * 0.32), h / 2 + Math.sin(t * 6.6 - 2.4) * 110)
        else { touring = false; letGo() }
      }
      const ease = calm ? 1 : 0.14
      m.x += (m.tx - m.x) * ease; m.y += (m.ty - m.y) * ease; m.power += (m.goal - m.power) * ease
      lean.x += (lean.tx - lean.x) * ease; lean.y += (lean.ty - lean.y) * ease
      const ring = clicked < 0 ? -1 : (now - clicked) / WAVE
      if (ring > 1) clicked = -1
      draw(ring > 1 ? -1 : ring)
      button.current.style.transform = `translate(${lean.x.toFixed(2)}px, ${lean.y.toFixed(2)}px) scale(${close ? 1.06 : 1})`
      const left = Math.abs(m.tx - m.x) + Math.abs(m.ty - m.y) + Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) + Math.abs(m.goal - m.power) * 50
      if (touring || clicked >= 0 || left > 0.3) wake()
    }
    const wake = () => { frame ||= requestAnimationFrame(tick) }

    const aim = (x, y) => {
      if (m.goal === 0 && m.power < 0.02) { m.x = x; m.y = y }
      m.tx = x; m.ty = y; m.goal = 1
      const dx = x - w / 2, dy = y - h / 2, d = Math.hypot(dx, dy)
      close = d < REACH
      const pull = close && !calm ? (1 - d / REACH) * PULL + 0.12 : 0
      lean.tx = dx * pull; lean.ty = dy * pull
      setNear(close)
    }
    const letGo = () => { m.goal = 0; lean.tx = lean.ty = 0; close = false; setNear(false); wake() }

    const onMove = (e) => {
      touring = false
      const r = el.getBoundingClientRect()
      aim(e.clientX - r.left, e.clientY - r.top)
      wake()
    }
    wave.current = () => { if (!calm) { clicked = performance.now(); wake() } }

    const size = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = el.clientWidth; h = el.clientHeight
      canvas.current.width = w * dpr; canvas.current.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(-1)
      wake()
    })
    size.observe(el)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerdown', onMove)
    el.addEventListener('pointerleave', letGo)
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onMove)
      el.removeEventListener('pointerleave', letGo)
    }
  }, [])

  return (
    <div ref={stage} className='relative grid h-[min(62svh,560px)] min-h-[320px] place-items-center overflow-hidden rounded-2xl bg-bg'>
      <canvas ref={canvas} aria-hidden className='absolute inset-0 h-full w-full' />
      <div ref={button} className='relative overflow-hidden rounded-full p-[3px] shadow-[0_18px_50px_-12px_rgba(0,0,0,0.9)]'>
        <i
          aria-hidden
          className={`absolute left-1/2 top-1/2 -ml-[200px] -mt-[200px] h-[400px] w-[400px] animate-[spin_3s_linear_infinite] transition-opacity duration-300 motion-reduce:animate-none ${near ? 'opacity-100' : 'opacity-60 [animation-play-state:paused]'}`}
          style={{ background: 'conic-gradient(#fbbf24, #f43f5e, #d946ef, #22d3ee, #fbbf24)' }}
        />
        <Button variant='bare' onClick={() => wave.current()} className='relative min-h-[72px] rounded-full bg-[#0d0d13] px-12 text-2xl font-semibold text-white transition-colors active:bg-[#1c1c27] sm:min-h-[88px] sm:px-16 sm:text-3xl'>
          Come closer
        </Button>
      </div>
    </div>
  )
}

export default MagneticButton
