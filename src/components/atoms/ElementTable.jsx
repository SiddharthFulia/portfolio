// The periodic table of /atoms. From 640px up it is the classic 18 columns and
// the gap above the metals holds a large card for the element under the
// pointer; below that every period is a wrapped row of keys. Nothing scrolls
// sideways at any width.
import { Button } from '../ui'
import { useEffect, useRef, useState } from 'react'
import { ELEMENTS, BY_Z } from '../../lib/atomsData'
import { useSiteTheme } from '../redesign/theme'
import { play, still } from '../redesign/motion'

const FAMILIES = [
  ['nonmetal', 'Nonmetals', 152], ['noble', 'Noble gases', 262], ['alkali', 'Alkali metals', 347],
  ['alkaline', 'Alkaline earths', 326], ['metalloid', 'Metalloids', 190], ['halogen', 'Halogens', 42],
  ['transition', 'Transition metals', 27], ['poor-metal', 'Poor metals', 205],
  ['lanthanide', 'Lanthanides', 290], ['actinide', 'Actinides', 2],
]
const HUE = Object.fromEntries(FAMILIES.map(([id, , hue]) => [id, hue]))
const NAME = Object.fromEntries(FAMILIES.map(([id, name]) => [id, name]))

function tint(category, light) {
  const h = HUE[category] ?? 190
  return light
    ? { bg: `hsl(${h} 62% 42% / 0.12)`, border: `hsl(${h} 55% 36% / 0.38)`, ink: `hsl(${h} 72% 28%)` }
    : { bg: `hsl(${h} 70% 62% / 0.13)`, border: `hsl(${h} 70% 62% / 0.3)`, ink: `hsl(${h} 80% 76%)` }
}

const inFBlock = (e) => (e.Z >= 57 && e.Z <= 71) || (e.Z >= 89 && e.Z <= 98)
const MAIN = ELEMENTS.filter((e) => !inFBlock(e))
const LANTHANIDES = ELEMENTS.filter((e) => e.Z >= 57 && e.Z <= 71)
const ACTINIDES = ELEMENTS.filter((e) => e.Z >= 89)

export default function ElementTable({ Z, onPick }) {
  const light = useSiteTheme() === 'light'
  const [over, setOver] = useState(null)
  const [family, setFamily] = useState(null)

  // The frame hops from tile to tile: a decay walks to its daughter.
  const table = useRef(null)
  const lastZ = useRef(Z)
  useEffect(() => {
    const from = lastZ.current
    lastZ.current = Z
    if (from === Z || still() || !table.current) return
    const tile = (z) => [...table.current.querySelectorAll(`[data-z="${z}"]`)].find((el) => el.offsetParent)
    const a = tile(from)?.getBoundingClientRect()
    const el = tile(Z)
    if (!a || !el) return
    const b = el.getBoundingClientRect()
    const box = table.current.getBoundingClientRect()
    const frame = document.createElement('span')
    frame.setAttribute('aria-hidden', 'true')
    frame.setAttribute('data-mo-ghost', '')
    frame.style.cssText = `position:absolute;pointer-events:none;z-index:2;left:${b.left - box.left}px;top:${b.top - box.top}px;width:${b.width}px;height:${b.height}px;border:2px solid var(--accent);border-radius:8px;box-shadow:0 0 18px rgb(var(--accent-c) / 0.6)`
    table.current.append(frame)
    const run = frame.animate([{ translate: `${a.left - b.left}px ${a.top - b.top}px` }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' })
    run.onfinish = () => frame.remove()
    run.oncancel = () => frame.remove()
    play(el, [{ filter: 'brightness(1)' }, { filter: 'brightness(1)', offset: 0.45 }, { filter: 'brightness(2.4)', offset: 0.55 }, { filter: 'brightness(1)' }], { duration: 760, easing: 'linear' })
  }, [Z])

  const key = (e, props) => (
    <Key key={e.Z} e={e} light={light} active={e.Z === Z} dim={family && e.category !== family}
      onPick={() => onPick(e.Z)} onOver={setOver} {...props} />
  )
  const legend = (
    <Legend family={family} light={light} onOver={(id) => { if (matchMedia('(hover: hover)').matches) setFamily(id) }} onPick={(id) => setFamily((f) => (f === id ? null : id))} />
  )

  return (
    <div ref={table} className='relative' onPointerLeave={() => { setOver(null); setFamily(null) }}>
      <div className='hidden sm:grid' style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))', gap: 'clamp(2px, 0.4vw, 6px)' }}>
        <div className='flex min-w-0 flex-col justify-between self-stretch px-3 pb-3 lg:px-6' style={{ gridColumn: '3 / 13', gridRow: '1 / 4' }}>
          <Portrait e={BY_Z.get(over ?? Z)} light={light} />
          <div className='hidden lg:block'>{legend}</div>
        </div>
        {MAIN.map((e) => key(e, { style: { gridColumn: e.group, gridRow: e.period } }))}
        <Range style={{ gridColumn: 3, gridRow: 6 }} light={light} active={Z >= 57 && Z <= 71} category='lanthanide' label='57–71' onPick={() => onPick(57)} />
        <Range style={{ gridColumn: 3, gridRow: 7 }} light={light} active={Z >= 89} category='actinide' label='89–98' onPick={() => onPick(89)} />
        <div aria-hidden className='h-2' style={{ gridColumn: '1 / -1', gridRow: 8 }} />
        {LANTHANIDES.map((e, i) => key(e, { style: { gridColumn: 4 + i, gridRow: 9 } }))}
        {ACTINIDES.map((e, i) => key(e, { style: { gridColumn: 4 + i, gridRow: 10 } }))}
      </div>
      <div className='hidden pt-5 sm:block lg:hidden'>{legend}</div>

      <div className='space-y-3 sm:hidden'>
        {legend}
        {[1, 2, 3, 4, 5, 6, 7].map((p) => (
          <div key={p} className='flex flex-wrap gap-1'>{MAIN.filter((e) => e.period === p).map((e) => key(e, { small: true }))}</div>
        ))}
        <div className='flex flex-wrap gap-1'>{LANTHANIDES.map((e) => key(e, { small: true }))}</div>
        <div className='flex flex-wrap gap-1'>{ACTINIDES.map((e) => key(e, { small: true }))}</div>
      </div>
    </div>
  )
}

function Key({ e, active, dim, light, small, style, onPick, onOver }) {
  const t = tint(e.category, light)
  return (
    <Button variant='bare' data-z={e.Z}
      aria-pressed={active}
      aria-label={`${e.name}, element ${e.Z}`}
      onClick={onPick}
      onPointerEnter={() => onOver(e.Z)}
      onFocus={() => onOver(e.Z)}
      style={{ ...style, background: active ? 'var(--accent)' : t.bg, borderColor: active ? 'var(--accent)' : t.border }}
      className={`${small ? 'h-11 w-11' : 'aspect-square w-full min-w-0'} flex flex-col items-center justify-center rounded-md border transition-[transform,opacity] duration-150 lg:rounded-lg
        ${dim ? 'opacity-20' : ''} ${active ? '' : 'hover:-translate-y-0.5 focus-visible:-translate-y-0.5'} motion-reduce:transform-none`}
    >
      <span className='font-mono leading-none' style={{ color: active ? 'var(--accent-ink)' : t.ink, fontSize: small ? 10 : 'clamp(7px, 0.8vw, 11px)' }}>{e.Z}</span>
      <span className='font-semibold leading-tight' style={{ color: active ? 'var(--accent-ink)' : 'var(--text-1)', fontSize: small ? 14 : 'clamp(10px, 1.35vw, 19px)' }}>{e.symbol}</span>
    </Button>
  )
}

function Range({ style, active, category, label, light, onPick }) {
  const t = tint(category, light)
  return (
    <Button variant='bare' onClick={onPick} aria-pressed={active} aria-label={NAME[category]}
      style={{ ...style, borderColor: active ? 'var(--accent)' : t.border, color: t.ink, fontSize: 'clamp(7px, 0.8vw, 11px)' }}
      className='flex aspect-square w-full min-w-0 items-center justify-center rounded-md border border-dashed font-mono transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:transform-none lg:rounded-lg'
    >
      {label}
    </Button>
  )
}

function Portrait({ e, light }) {
  const t = tint(e.category, light)
  const most = Math.max(...e.shells)
  return (
    <div className='flex min-w-0 items-start gap-4 lg:gap-7'>
      <span className='font-semibold leading-[0.82] tracking-tight' style={{ color: t.ink, fontSize: 'clamp(44px, 9vw, 124px)' }}>{e.symbol}</span>
      <div className='min-w-0'>
        <p className='truncate text-base font-semibold text-ink-1 lg:text-xl'>{e.name}</p>
        <p className='truncate text-xs text-ink-2 lg:text-sm'>{NAME[e.category]}, mass {e.Astable}</p>
        <div className='mt-2 hidden items-end gap-1.5 md:flex lg:mt-3' aria-label={`Electrons per shell: ${e.shells.join(', ')}`}>
          {e.shells.map((n, i) => (
            <span key={i} className='flex w-7 flex-col items-center gap-1 text-xs tabular-nums text-ink-2'>
              <span className='w-full rounded-sm' style={{ height: 4 + (n / most) * 24, background: t.ink, opacity: 0.75 }} />
              {n}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function Legend({ family, light, onOver, onPick }) {
  return (
    <div className='flex flex-wrap gap-x-4 gap-y-0 lg:gap-x-5'>
      {FAMILIES.map(([id, name]) => (
        <Button variant='bare'
          key={id} aria-pressed={family === id}
          onClick={() => onPick(id)} onPointerEnter={() => onOver(id)} onPointerLeave={() => onOver(null)}
          className={`inline-flex min-h-[44px] items-center gap-2 text-sm transition-colors lg:min-h-[32px] ${family === id ? 'text-ink-1' : 'text-ink-2 hover:text-ink-1'}`}
        >
          <span className='h-2 w-2 rounded-full' style={{ background: tint(id, light).ink }} />{name}
        </Button>
      ))}
    </div>
  )
}
