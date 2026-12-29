// The two charts of /atoms: how tightly nuclei hold together, and the way a
// heavy nucleus takes down to lead.
import { Button } from '../ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ELEMENTS, fmtHalfLife } from '../../lib/atomsData'

// Liquid-drop binding energy, for the curve only. The page's own numbers come
// from the compiled kernel.
function perNucleon(Z, A) {
  if (A < 2) return 0
  const N = A - Z
  const pair = Z % 2 === 0 && N % 2 === 0 ? 1 : Z % 2 && N % 2 ? -1 : 0
  const B = 15.75 * A - 17.8 * A ** (2 / 3) - (0.711 * Z * (Z - 1)) / Math.cbrt(A) - (23.7 * (A - 2 * Z) ** 2) / A + (11.18 * pair) / Math.sqrt(A)
  return Math.max(0, B / A)
}

const L = 34, R = 14, T = 16, B = 34
const BY_MASS = ELEMENTS.map((e) => ({ e, A: e.Astable, E: perNucleon(e.Z, e.Astable) })).sort((a, b) => a.A - b.A)

// Drawn at its real size, so the labels stay readable on a phone.
export function BindingCurve({ A, perNucleon: here, symbol, onPick }) {
  const box = useRef(null)
  const [W, setW] = useState(640)
  const [over, setOver] = useState(null)
  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => setW(Math.max(260, Math.round(entry.contentRect.width))))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const H = Math.round(Math.max(210, Math.min(310, W * 0.47)))
  const px = (a) => L + (a / 252) * (W - L - R)
  const py = (e) => T + (1 - e / 9.4) * (H - T - B)
  const POINTS = BY_MASS.map((p) => ({ e: p.e, x: px(p.A), y: py(p.E) }))
  const LINE = POINTS.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('')
  const IRON = POINTS.find((p) => p.e.symbol === 'Fe')
  const nearest = (ev) => {
    const x = ev.clientX - ev.currentTarget.getBoundingClientRect().left
    return POINTS.reduce((best, p) => (Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best))
  }
  const at = { x: px(A), y: py(here) }
  return (
    <div ref={box} style={{ minHeight: 210 }}>
    <svg
      width='100%' height={H} className='block cursor-pointer select-none' role='img'
      aria-label={`Binding energy per nucleon: ${symbol} at ${here.toFixed(2)} MeV; iron is highest at about 8.8 MeV`}
      onPointerMove={(ev) => setOver(nearest(ev))} onPointerLeave={() => setOver(null)} onClick={(ev) => onPick(nearest(ev).e.Z)}
    >
      <defs>
        <linearGradient id='bind-fill' x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stopColor='var(--accent)' stopOpacity='0.28' /><stop offset='1' stopColor='var(--accent)' stopOpacity='0' />
        </linearGradient>
      </defs>
      {[0, 3, 6, 9].map((e) => (
        <g key={e}>
          <line x1={L} x2={W - R} y1={py(e)} y2={py(e)} stroke='var(--line)' />
          <text x={L - 8} y={py(e) + 4} textAnchor='end' fontSize='12' fill='var(--text-3)'>{e}</text>
        </g>
      ))}
      {[50, 100, 150, 200, 250].map((a) => <text key={a} x={px(a)} y={H - 10} textAnchor='middle' fontSize='12' fill='var(--text-3)'>{a}</text>)}
      <path d={`${LINE}L${POINTS.at(-1).x},${py(0)}L${L},${py(0)}Z`} fill='url(#bind-fill)' />
      <path d={LINE} fill='none' stroke='var(--accent)' strokeWidth='2' strokeLinejoin='round' />
      <circle cx={IRON.x} cy={IRON.y} r='3.5' fill='var(--text-1)' />
      <text x={IRON.x + 4} y={IRON.y + 22} fontSize='13' fill='var(--text-2)'>Iron holds tightest</text>
      {over && (
        <g pointerEvents='none'>
          <line x1={over.x} x2={over.x} y1={T} y2={py(0)} stroke='var(--line-strong)' />
          <circle cx={over.x} cy={over.y} r='4' fill='var(--bg)' stroke='var(--accent)' strokeWidth='2' />
          <text x={Math.min(over.x + 8, W - 92)} y={py(1)} fontSize='13' fill='var(--text-1)'>{over.e.name}</text>
        </g>
      )}
      <g className='transition-transform duration-500 ease-out motion-reduce:transition-none' style={{ transform: `translate(${at.x}px, ${at.y}px)` }}>
        <circle r='12' fill='var(--rose)' opacity='0.22' /><circle r='5.5' fill='var(--rose)' stroke='var(--bg)' strokeWidth='2' />
        <text x={A > 215 ? -14 : 14} y={here > 6 ? 30 : -10} textAnchor={A > 215 ? 'end' : 'start'} fontSize='14' fontWeight='600' fill='var(--text-1)'>{symbol}</text>
      </g>
    </svg>
    </div>
  )
}

// A map of the nuclei on the way: across are neutrons, up are protons. An α
// step goes two down and two left, a β⁻ step one up and one left.
export function DecayMap({ chain, current, onPick }) {
  const { nodes, rows, at } = useMemo(() => {
    const nodes = chain.nodes.map((n) => ({ ...n, N: n.A - n.Z }))
    const zs = nodes.map((n) => n.Z), ns = nodes.map((n) => n.N)
    const [z0, z1, n0, n1] = [Math.min(...zs), Math.max(...zs), Math.min(...ns), Math.max(...ns)]
    const at = (n) => ({ x: 12 + ((n.N - n0) / Math.max(1, n1 - n0)) * 82, y: 6 + ((z1 - n.Z) / Math.max(1, z1 - z0)) * 88 })
    const rows = Array.from({ length: z1 - z0 + 1 }, (_, i) => z1 - i)
    return { nodes, rows: rows.map((z) => ({ z, symbol: ELEMENTS[z - 1].symbol, y: at({ Z: z, N: n0 }).y })), at }
  }, [chain])
  const here = nodes.findIndex((n) => n.id === current)

  return (
    <div className='relative' style={{ height: rows.length * 50 + 24 }}>
      <svg className='absolute inset-0 h-full w-full overflow-visible' aria-hidden>
        {rows.map((r) => <line key={r.z} x1='7%' x2='100%' y1={`${r.y}%`} y2={`${r.y}%`} stroke='var(--line)' />)}
        {nodes.slice(1).map((n, i) => {
          const a = at(nodes[i]), b = at(n)
          return (
            <line key={n.id} x1={`${a.x}%`} y1={`${a.y}%`} x2={`${b.x}%`} y2={`${b.y}%`}
              stroke={nodes[i].mode === 'α' ? 'var(--accent)' : 'var(--cat-eng)'} strokeWidth='2'
              opacity={here < 0 || i >= here ? 0.9 : 0.3} strokeDasharray={nodes[i].mode === 'α' ? undefined : '5 4'} />
          )
        })}
      </svg>
      {rows.map((r) => (
        <span key={r.z} className='absolute left-0 -translate-y-1/2 text-sm tabular-nums text-ink-2' style={{ top: `${r.y}%` }}>
          {r.z} <span className='font-semibold text-ink-1'>{r.symbol}</span>
        </span>
      ))}
      {nodes.map((n) => {
        const p = at(n)
        const on = n.id === current
        return (
          <Button variant='bare'
            key={n.id} onClick={() => onPick(n.id)} aria-pressed={on}
            className={`absolute h-11 w-[88px] -translate-x-1/2 -translate-y-1/2 rounded-lg border px-2 text-center leading-tight transition-colors
              ${on ? 'border-accent bg-accent text-accent-ink' : n.mode === 'stable' ? 'border-accent-emerald/60 bg-surface-1 text-ink-1 hover:bg-surface-2' : 'border-line-strong bg-surface-1 text-ink-1 hover:border-accent/70 hover:bg-surface-2'}`}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
          >
            <span className='block text-sm font-semibold'>{n.id}</span>
            <span className={`block text-xs tabular-nums ${on ? '' : 'text-ink-2'}`}>{n.mode === 'stable' ? 'stable' : fmtHalfLife(n.halfLife).replace(/\.00 /, ' ')}</span>
          </Button>
        )
      })}
    </div>
  )
}
