// What a run did to the fuel: heat, new elements, radiation, and what happens
// in a single split. All counted from the power curve of the run.
import { useEffect, useMemo, useRef } from 'react'
import { Tooltip } from 'antd'
import { Draw, Roll } from '../redesign/motion'
import { useSiteTheme } from '../redesign/theme'
import { plotYield } from './plots'
import { Tex } from './tex'

// The numbers are real:
//   RBMK-1000 load: about 114 t of uranium at 2 % U-235, so 2280 kg fissile.
//   One fission gives 200 MeV = 3.204e-11 J, so 1 MW is 3.12e16 fissions a second.
//   Yields: Cs-137 6.2 %, Sr-90 5.8 %, I-131 2.9 %, Xe-135 6.4 % (mostly from I-135).
//   Plutonium: about 0.8 captures in U-238 for every fission.
//   Sources: IAEA-TECDOC-1250; Kessler, Sustainable and Safe Nuclear Fission Energy.
const U235 = 2280, U238 = 111720

function inventory(series) {
  let fissions = 0, joules = 0
  for (let i = 1; i < series.length; i++) {
    const dt = series[i].t - series[i - 1].t
    fissions += series[i].power * 3.12e16 * dt
    joules += series[i].power * 1e6 * dt
  }
  const mol = fissions / 6.022e23
  return {
    fissions,
    megajoules: joules / 1e6,
    u235: Math.max(0, U235 - (mol * 235) / 1000),
    u238: Math.max(0, U238 - (mol * 0.8 * 238) / 1000),
    pu239: mol * 0.8 * 239,
    xe135: mol * 135 * 0.064,
    i131: mol * 131 * 0.029,
    cs137: mol * 137 * 0.062,
    sr90: mol * 90 * 0.058,
  }
}

const grams = (g) => (g >= 1000 ? `${(g / 1000).toFixed(2)} kg` : `${g.toFixed(g < 10 ? 2 : 1)} g`)
const energy = (mj) => (mj >= 3.6e6 ? [(mj / 3.6e6).toFixed(2), 'GWh'] : [(mj / 3600).toFixed(1), 'MWh'])

// Time at this distance until half of all people would die of it.
function survival(rate) {
  const min = (4.5 / rate) * 60
  if (min < 1) return [Math.max(1, Math.round(min * 60)), 'seconds']
  if (min < 120) return [Math.round(min), min < 1.5 ? 'minute' : 'minutes']
  if (min < 48 * 60) return [Math.round(min / 60), 'hours']
  return [Math.round(min / 1440), 'days']
}

const DOSES = [
  { key: 'gamma', name: 'Gamma', share: 12, least: 1e-4, color: 'var(--cat-eng)' },
  { key: 'neutron', name: 'Neutrons', share: 6, least: 2e-5, color: 'var(--cat-tool)' },
  { key: 'beta', name: 'Beta', share: 3.5, least: 5e-5, color: 'var(--cat-sim)' },
  { key: 'alpha', name: 'Alpha', share: 0.02, least: 1e-5, color: 'var(--cat-ai)' },
]

const SPLIT = [
  { name: 'Fragments flying apart', mev: 168, color: 'var(--cat-ai)' },
  { name: 'Antineutrinos, lost to space', mev: 10, color: 'rgb(var(--ink-3-c))' },
  { name: 'Late beta', mev: 8, color: 'var(--cat-game)' },
  { name: 'Prompt gamma', mev: 7, color: 'var(--cat-eng)' },
  { name: 'Late gamma', mev: 7, color: 'var(--cat-tool)' },
  { name: 'Free neutrons', mev: 5, color: 'var(--cat-sim)' },
]

export function FuelReport({ series, power }) {
  const inv = useMemo(() => inventory(series), [series])
  const [heat, unit] = energy(inv.megajoules)
  const doses = DOSES.map((d) => ({ ...d, rate: Math.max(d.least, (power / 3200) * d.share) }))
  const total = doses.reduce((a, d) => a + d.rate, 0)
  const [time, timeUnit] = survival(total)
  const elements = [
    ['U', 235, `${inv.u235.toFixed(1)} kg`, 'left to split', 'var(--cat-eng)'],
    ['U', 238, `${(inv.u238 / 1000).toFixed(1)} t`, 'the bulk of the fuel', 'var(--cat-eng)'],
    ['Pu', 239, grams(inv.pu239), 'bred from U-238', 'var(--fuchsia)'],
    ['Xe', 135, grams(inv.xe135), 'swallows neutrons', 'var(--cat-sim)'],
    ['I', 131, grams(inv.i131), 'half gone in 8 days', 'var(--cat-ai)'],
    ['Cs', 137, grams(inv.cs137), 'half gone in 30 years', 'var(--rose)'],
    ['Sr', 90, grams(inv.sr90), 'half gone in 29 years', 'var(--cat-tool)'],
  ]
  return (
    <section aria-labelledby='rx-fuel'>
      <h2 id='rx-fuel' className='text-h2 font-semibold'>What it <span className='serif-accent text-grad'>leaves behind</span></h2>
      <div className='mt-6 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]'>
        <div className='space-y-8'>
          <div>
            <p className='text-body text-ink-2'>One metre away, a deadly dose takes</p>
            <p className='mt-1 text-5xl font-semibold tracking-tight sm:text-6xl'><Roll quiet value={time} /> <span className='text-panel text-ink-2'>{timeUnit}</span></p>
            <Draw>
              <div className='mt-4 space-y-2.5'>
                {doses.map((d) => (
                  <div key={d.key} className='grid grid-cols-[5.5rem_minmax(0,1fr)_6.5rem] items-center gap-3 text-sm'>
                    <span className='text-ink-2'>{d.name}</span>
                    <span className='h-2 overflow-hidden rounded-full bg-ink-1/10'>
                      <span data-grow='x' className='block h-full origin-left rounded-full' style={{ width: `${Math.min(100, Math.max(0, ((Math.log10(d.rate) + 5) / 9) * 100))}%`, background: d.color }} />
                    </span>
                    <span className='text-right'>{d.rate >= 1000 ? d.rate.toFixed(0) : d.rate.toPrecision(3)} Sv/h</span>
                  </div>
                ))}
              </div>
            </Draw>
            <p className='mt-3 text-sm text-ink-2'>4.5 sieverts at once kill half of those exposed. Each bar step is ten times the one before.</p>
          </div>
          <div className='flex flex-wrap items-end gap-x-10 gap-y-4 border-t border-line pt-6'>
            <div>
              <p className='text-sm text-ink-2'>Heat made in this run</p>
              <p className='text-4xl font-semibold tracking-tight'>{heat} <span className='text-h3 text-ink-2'>{unit}</span></p>
            </div>
            <div>
              <p className='text-sm text-ink-2'>Nuclei split</p>
              <p className='text-h3 font-semibold'><Tex src={inv.fissions ? inv.fissions.toExponential(2).replace(/e\+?(-?\d+)/, String.raw`\times 10^{$1}`) : '0'} /></p>
            </div>
          </div>
        </div>
        <ul className='grid grid-cols-2 content-start gap-3 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4'>
          {elements.map(([symbol, mass, amount, note, color], i) => (
            <li
              key={`${symbol}${mass}`}
              className={`relative flex min-h-[172px] flex-col justify-between overflow-hidden rounded-2xl p-4 shadow-[inset_0_0_0_1px_var(--line)] ${i === 0 ? 'col-span-2 lg:col-span-3 xl:col-span-2' : ''}`}
              style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${color} 22%, rgb(var(--surface-1-c))), rgb(var(--surface-1-c)) 75%)` }}
            >
              <p className='flex items-start text-4xl font-semibold leading-none tracking-tight'>
                <sup className='mr-0.5 mt-0.5 text-sm font-medium leading-none text-ink-2'>{mass}</sup>{symbol}
              </p>
              <div>
                <p className='text-lg font-semibold'>{amount}</p>
                <p className='text-sm leading-snug text-ink-2'>{note}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function OneFission() {
  const ref = useRef(null)
  const theme = useSiteTheme()
  useEffect(() => {
    const paint = () => plotYield(ref.current)
    paint()
    const size = new ResizeObserver(paint)
    size.observe(ref.current.parentElement)
    return () => size.disconnect()
  }, [theme])
  const total = SPLIT.reduce((a, p) => a + p.mev, 0)
  return (
    <section aria-labelledby='rx-split'>
      <h2 id='rx-split' className='text-h2 font-semibold'>One uranium nucleus <span className='serif-accent text-grad'>splits</span></h2>
      <Tex display src={String.raw`{}^{235}_{92}U + n \rightarrow {}^{92}_{36}Kr + {}^{141}_{56}Ba + 3n + {\sim}200\ \text{MeV}`} className='mt-4 text-[0.9rem] sm:text-xl' />
      <div className='mt-6 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2'>
        <div>
          <h3 className='text-h3 font-semibold'>Rarely into equal halves</h3>
          <p className='mt-2 max-w-prose text-body text-ink-2'>
            One fragment is usually near mass 95, the other near 137. An even split is about 600 times rarer. On average 2.42 neutrons fly free.
          </p>
          <div className='mt-4 h-[220px]'><canvas ref={ref} className='block h-full w-full' role='img' aria-label='Share of fission fragments by mass: two peaks, at 95 and 137' /></div>
          <p className='text-center text-sm text-ink-2'>Mass of the fragment</p>
        </div>
        <div>
          <h3 className='text-h3 font-semibold'>Where 200 MeV go</h3>
          <p className='mt-2 max-w-prose text-body text-ink-2'>Nearly all of it is speed: the fragments crash into the fuel and heat it. About {total - 10} MeV stay in the reactor as heat.</p>
          <Draw>
            <div className='mt-6 flex h-12 gap-1 overflow-hidden rounded-xl' role='img' aria-label={SPLIT.map((p) => `${p.name} ${p.mev} MeV`).join(', ')}>
              {SPLIT.map((p) => <Tooltip key={p.name} title={`${p.name}, ${p.mev} MeV`}><span data-grow='x' className='h-full origin-left' style={{ flexGrow: p.mev, background: p.color }} /></Tooltip>)}
            </div>
          </Draw>
          <ul className='mt-5 grid grid-cols-1 gap-x-8 gap-y-2 text-sm sm:grid-cols-2'>
            {SPLIT.map((p) => (
              <li key={p.name} className='flex items-center gap-2.5'>
                <span className='h-3 w-3 shrink-0 rounded-full' style={{ background: p.color }} />
                <span className='text-ink-2'>{p.name}</span>
                <span className='ml-auto font-medium'>{p.mev} MeV</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
