// Six real answers, each with its picture. They are asked when somebody comes
// near them, and each opens its lookup.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import WorldMap, { Pin } from '../science/WorldMap'
import { known, lookUp } from './api'
import { country, dollars, km, num } from './say'
import { hrefFor, toolOf } from './tools'
import { OutsidePicture } from '../ui'
import { Initials, Spine } from './pictures'
import { skyOf } from './reports/places'

const today = () => new Date().toISOString().slice(0, 10)
const TILES = [
  { id: 'ipwho', inputs: { ip: '8.8.8.8' }, wide: true, say: (d) => ['8.8.8.8', `${d.city}, ${country(d.country_code)}`], picture: (d) => <div className="absolute inset-0 overflow-hidden"><div className="absolute -top-12 left-0 w-[56rem]"><WorldMap look="night" label="" className="pointer-events-none !overflow-hidden"><Pin at={[d.longitude, d.latitude]} hue="#ffb454" size={11} active /></WorldMap></div></div> },
  { id: 'wikipedia', inputs: { query: 'Ada Lovelace' }, say: (d) => [d.title, d.description], picture: (d) => <OutsidePicture src={d.thumbnail?.source} fallback={<Initials name={d.title} />} className="osint-face absolute inset-0 object-cover object-[50%_15%]" /> },
  { id: 'coingecko', inputs: { coinId: 'bitcoin' }, say: (d) => [dollars(d.market_data?.current_price?.usd), `One Bitcoin, ${d.market_data?.price_change_percentage_24h < 0 ? 'down' : 'up'} ${num(Math.abs(d.market_data?.price_change_percentage_24h), 1)}% since yesterday`], picture: (d) => <div className="absolute inset-0 bg-[radial-gradient(90%_90%_at_80%_0%,#8a4b08,#1b1005_70%)]"><OutsidePicture src={d.image?.large} fallback={<Initials name="BTC" />} className="absolute -right-8 -top-8 h-44 w-44 rounded-full" /></div> },
  { id: 'open-meteo', inputs: { lat: '40.7', lng: '-74.0' }, say: (d) => [`${num(d.current.temperature_2m)} °C`, `${skyOf(d.hourly.weather_code[new Date().getUTCHours()])[1]} in New York`], picture: (d) => { const Icon = skyOf(d.hourly.weather_code[new Date().getUTCHours()])[2]; return <div className="absolute inset-0 bg-[linear-gradient(160deg,#28639c,#0e1c33_75%)]"><Icon aria-hidden strokeWidth={1} className="absolute -right-4 -top-4 h-44 w-44 text-white/80" /></div> } },
  { id: 'openlibrary', inputs: { isbn: '9780140328721' }, say: (d) => { const b = Object.values(d)[0]; return [b.title, `by ${b.authors?.[0]?.name}`] }, picture: (d) => <div className="absolute inset-0 bg-[linear-gradient(160deg,#a8641f,#2a1507_75%)]"><OutsidePicture src={Object.values(d)[0].cover?.large} fallback={<Spine title={Object.values(d)[0].title} />} className="absolute right-6 top-4 aspect-[2/3] h-36 object-cover rotate-6 rounded-r-lg shadow-2xl" /></div> },
  { id: 'nasa-neo', wide: true, inputs: () => ({ date: today() }), say: (d) => { const near = Object.values(d.near_earth_objects).flat().map((a) => +a.close_approach_data[0].miss_distance.kilometers).sort((a, b) => a - b)[0]; return near ? [km(near), 'The nearest asteroid today'] : ['None', 'No asteroid passes today'] }, picture: () => <div className="absolute inset-0 bg-[radial-gradient(70%_120%_at_100%_50%,#12305c,transparent_70%),#05060a]"><span className="osint-earth !left-auto !-right-16" /></div> },
]

function Tile({ tile, near }) {
  const tool = toolOf(tile.id)
  const inputs = useRef(typeof tile.inputs === 'function' ? tile.inputs() : tile.inputs).current
  const [state, setState] = useState(() => ({ data: known(tool, inputs)?.data }))
  useEffect(() => {
    if (!near || state.data) return undefined
    const stop = new AbortController()
    lookUp(tool, inputs, { signal: stop.signal }).then((a) => setState({ data: a.data })).catch((e) => e.name !== 'AbortError' && setState({ failed: true }))
    return () => stop.abort()
  }, [near]) // eslint-disable-line react-hooks/exhaustive-deps
  const [big, small] = state.data ? tile.say(state.data) : [tool.title, state.failed ? 'Not answering right now' : tool.desc]
  return (
    <li className={tile.wide ? 'sm:col-span-2' : ''}>
      <Link to={hrefFor(tile.id, inputs)} data-theme="dark" className={`group relative isolate flex h-64 flex-col justify-end overflow-hidden rounded-3xl bg-[#0d0f16] p-6 text-ink-1 sm:h-72 ${near && !state.data && !state.failed ? 'mo-sweep' : ''}`}>
        {state.data && <span aria-hidden className="mo-rise absolute inset-0 -z-10 transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none">{tile.picture(state.data)}</span>}
        <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(5_6_10/0.92),rgb(5_6_10/0.5)_38%,transparent_72%)]" />
        <span className="block text-balance text-[1.75rem] font-semibold leading-none tracking-tight tabular-nums">{big}</span>
        <span className="mt-2.5 block text-body leading-snug text-ink-1/85">{small}</span>
      </Link>
    </li>
  )
}

export default function Samples() {
  const root = useRef(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect() } }, { rootMargin: '60px' })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])
  return (
    <section ref={root}>
      <h2 className="mb-6 text-2xl font-semibold tracking-tight text-ink-1 sm:text-3xl">What answers look like</h2>
      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {TILES.map((t) => <Tile key={t.id} tile={t} near={near} />)}
      </ul>
    </section>
  )
}
