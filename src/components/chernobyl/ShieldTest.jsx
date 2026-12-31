// Fire one kind of radiation at one kind of shield and see what comes out on
// the other side. The beam only runs while it is on screen.
import { useEffect, useRef, useState } from 'react'
import { CheckCircleFilled, CloseCircleFilled, MinusCircleFilled } from '@ant-design/icons'
import CategoryRail from '../redesign/ui/CategoryRail'
import { still } from '../redesign/motion'
import { Tex } from './tex'

const RAYS = {
  alpha: {
    label: 'Alpha', name: 'alpha particles', hue: 'var(--cat-ai)', color: '#f6b23c', size: 5, speed: 190,
    text: 'Two protons and two neutrons, heavy and slow. Three centimetres of air stop it, but it does great harm once swallowed or breathed in.',
    eq: String.raw`{}^A_Z X \rightarrow {}^{A-4}_{Z-2}Y + {}^{4}_{2}\text{He} + Q_\alpha`,
  },
  beta: {
    label: 'Beta', name: 'beta particles', hue: 'var(--cat-sim)', color: '#a78bfa', size: 2.6, speed: 420,
    text: 'A neutron turns into a proton and throws out an electron and an antineutrino. A sheet of aluminium or plastic is enough.',
    eq: String.raw`n \rightarrow p^+ + e^- + \bar{\nu}_e`,
  },
  gamma: {
    label: 'Gamma', name: 'gamma rays', hue: 'var(--cat-eng)', color: '#22d3ee', size: 0, speed: 560,
    text: 'Light of very high energy. At Chernobyl it came mostly from caesium-137 at 662 keV and cobalt-60 at 1.17 and 1.33 MeV. It takes lead or thick concrete.',
    eq: String.raw`E_\gamma = E_i - E_f`,
  },
  neutron: {
    label: 'Neutrons', name: 'neutrons', hue: 'var(--cat-tool)', color: '#f472b6', size: 3.6, speed: 300,
    text: 'No charge, so they go deep until they meet a hydrogen nucleus. Water, plastic and concrete slow them. They make other materials radioactive.',
    eq: String.raw`\sigma_a(E) \propto 1/\sqrt{E}`,
  },
}
const SHIELDS = {
  paper: { label: 'Paper', wide: 5 },
  aluminium: { label: 'Aluminium', wide: 26 },
  lead: { label: 'Lead', wide: 62 },
  concrete: { label: 'Concrete', wide: 130 },
}
const STOPS = {
  paper: { alpha: 'stops' },
  aluminium: { alpha: 'stops', beta: 'stops' },
  lead: { alpha: 'stops', beta: 'stops', gamma: 'stops', neutron: 'partial' },
  concrete: { alpha: 'stops', beta: 'stops', gamma: 'stops', neutron: 'stops' },
}

const SAY = {
  stops: { Icon: CheckCircleFilled, tone: 'text-[color:var(--cat-game)]', text: (s, r) => `${s} stops ${r}.` },
  partial: { Icon: MinusCircleFilled, tone: 'text-[color:var(--cat-ai)]', text: (s, r) => `${s} stops only some ${r}.` },
  passes: { Icon: CloseCircleFilled, tone: 'text-[color:var(--cat-tool)]', text: (s, r) => `${s} lets ${r} through.` },
}

const SPECKS = Array.from({ length: 260 }, (_, i) => [((i * 97) % 251) / 251, ((i * 61) % 257) / 257, 0.6 + ((i * 31) % 17) / 9])

function slab(ctx, kind, x, w, top, h) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0)
  const [a, b, c] = {
    paper: ['#efe9dc', '#fffdf6', '#d9d2c2'], aluminium: ['#7d848f', '#e6ebf2', '#8a919c'],
    lead: ['#2c3140', '#6c758b', '#262b38'], concrete: ['#5d5b58', '#8a8783', '#55534f'],
  }[kind]
  g.addColorStop(0, a); g.addColorStop(0.35, b); g.addColorStop(1, c)
  ctx.fillStyle = g
  ctx.beginPath(); ctx.roundRect(x, top, w, h, Math.min(8, w / 3)); ctx.fill()
  if (kind !== 'concrete') return
  for (const [sx, sy, r] of SPECKS) {
    ctx.fillStyle = r > 1.4 ? 'rgb(40 38 36 / 0.5)' : 'rgb(226 222 214 / 0.35)'
    ctx.beginPath(); ctx.arc(x + 5 + sx * (w - 10), top + 5 + sy * (h - 10), r * 1.5, 0, 7); ctx.fill()
  }
}

export default function ShieldTest() {
  const [shield, setShield] = useState('paper')
  const [ray, setRay] = useState('alpha')
  const canvasRef = useRef(null)
  const now = useRef({})
  const R = RAYS[ray], S = SHIELDS[shield], result = STOPS[shield][ray] || 'passes'
  now.current = { R, S, shield, ray, result }
  const say = SAY[result]

  useEffect(() => {
    const canvas = canvasRef.current, ctx = canvas.getContext('2d')
    const quiet = still()
    let raf = 0, last = 0, bits = [], wide = S.wide, shot = 0

    const paint = (t) => {
      const { R, S, shield, ray, result } = now.current
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr) }
      const dt = Math.min(0.04, (t - last) / 1000 || 0)
      last = t
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const size = Math.min(1, w / 760), goal = S.wide * size
      wide = quiet ? goal : wide + (goal - wide) * Math.min(1, dt * 9)
      const mid = h * 0.56, x0 = 34 * size + 18, x1 = w - 40 * size - 14, sx = w / 2 - wide / 2, spread = h * 0.2

      // the source and what it throws out
      if (quiet) {
        bits = Array.from({ length: 26 }, (_, i) => ({ d: ((i * 53) % 100) / 100, y: (((i * 37) % 60) / 60 - 0.5) * 2, deep: ((i * 17) % 10) / 10, through: i % 3 === 0, kind: ray, x: null }))
        for (const b of bits) b.x = x0 + b.d * (x1 - x0)
      } else {
        shot += dt * 22
        while (shot > 1) { shot--; bits.push({ x: x0, y: (Math.random() - 0.5) * 2, deep: Math.random(), through: Math.random() < 0.35, kind: ray }) }
      }
      const cone = ctx.createLinearGradient(x0, 0, x1, 0)
      const reach = result === 'passes' ? 1 : 0.5
      cone.addColorStop(0, `${R.color}55`); cone.addColorStop(Math.max(0.05, reach * 0.98), `${R.color}18`); cone.addColorStop(Math.min(1, reach + 0.02), result === 'stops' ? `${R.color}00` : `${R.color}0c`); cone.addColorStop(1, `${R.color}00`)
      ctx.fillStyle = cone
      ctx.beginPath(); ctx.moveTo(x0, mid - 5); ctx.lineTo(x1, mid - spread); ctx.lineTo(x1, mid + spread); ctx.lineTo(x0, mid + 5); ctx.fill()

      slab(ctx, shield, sx, wide, h * 0.24, h * 0.64)

      ctx.globalCompositeOperation = 'lighter'
      const kept = []
      for (const b of bits) {
        const K = RAYS[b.kind]
        if (!quiet) b.x += K.speed * size * dt
        const goes = result === 'passes' || (result === 'partial' && b.through)
        const depth = sx + (0.15 + 0.7 * b.deep) * wide
        if (!goes && b.x > depth) {
          ctx.fillStyle = `${K.color}66`
          ctx.beginPath(); ctx.arc(depth, mid + b.y * spread * ((depth - x0) / (x1 - x0)), 7, 0, 7); ctx.fill()
          continue
        }
        if (b.x > x1) continue
        const y = mid + b.y * spread * ((b.x - x0) / (x1 - x0))
        ctx.fillStyle = ctx.strokeStyle = K.color
        if (b.kind === 'gamma') {
          ctx.lineWidth = 2
          ctx.beginPath()
          for (let i = 0; i <= 18; i++) { const u = i / 18; ctx[i ? 'lineTo' : 'moveTo'](b.x - 34 * size + u * 34 * size, y + Math.sin(u * 19) * 5 * Math.sin(u * Math.PI)) }
          ctx.stroke()
        } else if (b.kind === 'alpha') {
          for (const [ox, oy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { ctx.beginPath(); ctx.arc(b.x + ox * size, y + oy * size, K.size * size, 0, 7); ctx.fill() }
        } else {
          ctx.beginPath(); ctx.arc(b.x, y, K.size, 0, 7); ctx.fill()
          ctx.globalAlpha = 0.35
          ctx.fillRect(b.x - 18 * size, y - 0.8, 18 * size, 1.6)
          ctx.globalAlpha = 1
        }
        kept.push(b)
      }
      if (!quiet) bits = kept
      ctx.globalCompositeOperation = 'source-over'

      // the source and the counter
      ctx.fillStyle = '#23222b'
      ctx.beginPath(); ctx.roundRect(x0 - 40 * size, mid - 26 * size, 42 * size, 52 * size, 9); ctx.fill()
      ctx.fillStyle = R.color
      ctx.shadowColor = R.color; ctx.shadowBlur = 18
      ctx.beginPath(); ctx.arc(x0 - 6 * size, mid, 7 * size, 0, 7); ctx.fill()
      ctx.shadowBlur = 0
      const live = result === 'passes' ? 1 : result === 'partial' ? 0.45 : 0
      ctx.fillStyle = '#23222b'
      ctx.beginPath(); ctx.roundRect(x1, mid - spread - 8, 16, spread * 2 + 16, 8); ctx.fill()
      const lit = live * (quiet ? 1 : 0.75 + 0.25 * Math.sin(t / 60))
      ctx.fillStyle = lit ? R.color : 'rgb(255 255 255 / 0.12)'
      ctx.globalAlpha = lit || 1
      ctx.beginPath(); ctx.roundRect(x1 + 4, mid - spread, 8, spread * 2, 4); ctx.fill()
      ctx.globalAlpha = 1
    }
    const loop = (t) => { paint(t); raf = requestAnimationFrame(loop) }
    const look = new IntersectionObserver((entries) => {
      cancelAnimationFrame(raf)
      if (!entries.at(-1).isIntersecting) return
      if (quiet) paint(0)
      else { last = performance.now(); raf = requestAnimationFrame(loop) }
    })
    look.observe(canvas)
    canvas.repaint = () => { if (quiet) paint(0) }
    const resize = new ResizeObserver(() => quiet && paint(0))
    resize.observe(canvas)
    return () => { cancelAnimationFrame(raf); look.disconnect(); resize.disconnect() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { canvasRef.current?.repaint?.() }, [ray, shield])

  const options = (of) => Object.entries(of).map(([key, o]) => ({ key, label: o.label, hue: o.hue }))
  return (
    <section aria-labelledby='rx-ray'>
      <h2 id='rx-ray' className='text-h2 font-semibold'>Stop the <span className='serif-accent text-grad'>ray</span></h2>
      <div data-theme='dark' className='relative mt-6 overflow-hidden rounded-3xl bg-bg text-ink-1 shadow-[inset_0_0_0_1px_var(--line)]'>
        <canvas ref={canvasRef} className='block h-[280px] w-full sm:h-[340px]' role='img' aria-label={say.text(S.label, R.name)} />
        <p role='status' key={`${ray}${shield}`} className='mo-pop absolute inset-x-5 top-5 flex items-center gap-3 text-h3 font-semibold sm:inset-x-7 sm:top-6'>
          <say.Icon className={`text-2xl ${say.tone}`} aria-hidden /> {say.text(S.label, R.name)}
        </p>
      </div>
      <div className='mt-4 grid grid-cols-1 gap-x-10 gap-y-4 lg:grid-cols-2'>
        <CategoryRail label='Radiation' value={ray} onChange={setRay} options={options(RAYS)} />
        <CategoryRail label='Shield' value={shield} onChange={setShield} options={options(SHIELDS)} />
      </div>
      <div key={ray} className='mo-rise mt-6 grid grid-cols-1 items-center gap-x-10 gap-y-4 lg:grid-cols-2'>
        <p className='max-w-prose text-body text-ink-2'>{R.text}</p>
        <div className='flex min-h-[76px] flex-wrap items-center gap-x-8 gap-y-3'>
          <Tex src={R.eq} className='text-lg' />
          {ray === 'beta' && <BetaDecay />}
        </div>
      </div>
    </section>
  )
}

// Feynman's picture of the same equation.
function BetaDecay() {
  const lines = [['n', 10, 12, 'var(--cat-eng)', 2, 16], ['p', 130, 12, 'var(--cat-tool)', 134, 16], ['e⁻', 130, 38, 'var(--cat-ai)', 134, 42], ['ν̄', 130, 64, 'var(--cat-sim)', 134, 68]]
  return (
    <svg width='160' height='76' viewBox='-6 0 160 76' role='img' aria-label='A neutron becomes a proton, an electron and an antineutrino' className='font-medium'>
      {lines.map(([name, x, y, color, tx, ty], i) => (
        <g key={name}>
          <line x1={x} y1={y} x2='70' y2='38' stroke={color} strokeWidth='2' strokeDasharray={i > 1 ? '4 3' : undefined} />
          <text x={i ? tx : -6} y={ty} fill='rgb(var(--ink-1-c))' fontSize='14'>{name}</text>
        </g>
      ))}
    </svg>
  )
}
