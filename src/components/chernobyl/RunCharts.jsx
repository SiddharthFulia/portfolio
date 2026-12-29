// The run as six charts that share one point in time. Point at any of them and
// all six, and the control room above, show that moment.
import { useEffect, useRef } from 'react'
import { Result } from '../redesign/motion'
import { useSiteTheme } from '../redesign/theme'
import { PAD, plot } from './plots'
import { HELP, Sym } from './tex'

const PINK = '#f472b6', AMBER = '#f6b23c', CYAN = '#22d3ee', GREEN = '#34d399', VIOLET = '#a78bfa'
const pct = (v) => `${(v * 100).toFixed(2)} %`
const mw = (v) => (v >= 1e4 ? `${(v / 1000).toPrecision(3)} GW` : `${v.toFixed(0)} MW`)

const CHARTS = [
  {
    title: 'Heat', about: 'megawatts, each line ten times the last',
    left: { log: true, mark: [3200, 'Normal, 3200 MW'], lines: [{ key: 'power', color: PINK, name: 'Heat', tex: 'P', help: HELP.power, say: mw }] },
  },
  {
    title: 'Temperature', about: 'degrees Celsius, fuel left, water right',
    left: { mark: [2800, 'Fuel melts, 2800 °C'], lines: [{ key: 'Tf', color: AMBER, name: 'Fuel', tex: 'T_f', help: HELP.fuel, say: (v) => `${v.toFixed(0)} °C` }] },
    right: { lines: [{ key: 'Tc', color: CYAN, name: 'Water', tex: 'T_c', help: HELP.water, say: (v) => `${v.toFixed(0)} °C` }] },
  },
  {
    title: 'What pushes and what brakes', about: 'reactivity in percent, above zero speeds it up',
    left: {
      times: 100,
      lines: [
        { key: 'rhoRod', color: CYAN, name: 'Rods', tex: String.raw`\rho_c`, help: HELP.rods, fill: true, say: pct },
        { key: 'rhoVoid', color: PINK, name: 'Steam', tex: String.raw`\rho_v`, help: HELP.steam, fill: true, say: pct },
        { key: 'rhoD', color: GREEN, name: 'Hot fuel', tex: String.raw`\rho_D`, help: HELP.doppler, fill: true, say: pct },
        { key: 'rhoXe', color: VIOLET, name: 'Xenon', tex: String.raw`\rho_{Xe}`, help: HELP.xenon, fill: true, say: pct },
      ],
    },
  },
  {
    title: 'Iodine and xenon', about: 'against steady full power',
    left: {
      lines: [
        { key: 'Xe', color: VIOLET, name: 'Xenon-135', tex: 'X', help: HELP.xenon135, say: (v) => `${v.toFixed(3)}x` },
        { key: 'I', color: AMBER, name: 'Iodine-135', tex: 'I', help: HELP.iodine, say: (v) => `${v.toFixed(3)}x` },
      ],
    },
  },
  {
    title: 'Steam and water', about: 'steam in percent left, water in kg/s right',
    left: { times: 100, from: 0, to: 100, lines: [{ key: 'alpha', color: PINK, name: 'Steam', tex: String.raw`\alpha`, help: HELP.void, say: (v) => `${(v * 100).toFixed(0)} %` }] },
    right: { from: 0, to: 12000, lines: [{ key: 'Wcool', color: CYAN, name: 'Water', tex: 'W', help: HELP.flow, say: (v) => `${v.toFixed(0)} kg/s` }] },
  },
  {
    title: 'Late neutrons on the way', about: 'against steady full power, each line ten times the last',
    left: { log: true, lines: [{ key: 'Csum', color: AMBER, name: 'Fragments', tex: String.raw`\textstyle\sum C_i`, help: HELP.late, say: (v) => v.toPrecision(3) }] },
  },
]

function Chart({ chart, data, index, onPoint, run }) {
  const canvas = useRef(null)
  const theme = useSiteTheme()
  useEffect(() => {
    const paint = () => plot(canvas.current, data, chart)
    paint()
    const size = new ResizeObserver(paint)
    size.observe(canvas.current.parentElement)
    return () => size.disconnect()
  }, [data, chart, theme])

  const point = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const f = (e.clientX - box.left - PAD.left) / (box.width - PAD.left - PAD.right)
    onPoint(Math.round(Math.max(0, Math.min(1, f)) * (data.length - 1)))
  }
  const at = index ?? data.length - 1
  const now = data[at], lines = [...chart.left.lines, ...(chart.right?.lines || [])]
  const place = data.length > 1 ? at / (data.length - 1) : 1
  return (
    <figure className='flex min-w-0 flex-col'>
      <figcaption>
        <h3 className='text-h3 font-semibold'>{chart.title}</h3>
        <p className='text-sm text-ink-2'>{chart.about}</p>
        <p className='mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm'>
          {lines.map((l) => (
            <span key={l.key} className='flex items-center gap-2'>
              <span aria-hidden className='h-1.5 w-4 rounded-full' style={{ background: l.color }} />
              <span className='text-ink-2'>{l.name} <Sym tex={l.tex} help={l.help} /></span>
              <span className='min-w-[6ch] font-medium'>{now ? l.say(now[l.key]) : ''}</span>
            </span>
          ))}
        </p>
      </figcaption>
      <div className='relative mt-auto h-[218px] touch-pan-y pt-2' onPointerMove={point} onPointerDown={point} onPointerLeave={() => onPoint(null)}>
        <Result on={run} how='plot'><canvas ref={canvas} className='block h-full w-full' role='img' aria-label={`${chart.title}, ${chart.about}`} /></Result>
        {index != null && (
          <span aria-hidden className='pointer-events-none absolute w-px bg-ink-1/70' style={{ top: PAD.top, bottom: PAD.bottom, left: `calc(${PAD.left}px + ${place} * (100% - ${PAD.left + PAD.right}px))` }} />
        )}
      </div>
    </figure>
  )
}

export default function RunCharts(props) {
  return (
    <div className='mt-6 grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2 xl:grid-cols-3'>
      {CHARTS.map((chart) => <Chart key={chart.title} chart={chart} {...props} />)}
    </div>
  )
}
