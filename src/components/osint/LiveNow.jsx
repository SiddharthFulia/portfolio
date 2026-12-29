// What is happening right now, on one map: earthquakes of the last day, big
// fires, and the space station. Asks again every half minute while the tab is open.
import { useEffect, useMemo, useRef, useState } from 'react'
import { fetchEarthEvents } from '../../api/nasa'
import { AutoLoad, Button, useReveal } from '../ui'
import { Arrive } from '../redesign/motion'
import WorldMap, { Dot, Pin } from '../science/WorldMap'
import { Facts, Stage, StageWait } from '../science/ModuleShell'
import { osintGet } from './api'
import { degrees, num } from './say'
import { Out } from './reports/parts'

const FEEDS = {
  quakes: [30, () => osintGet('/earthquakes?window=day').then((d) => d.features.filter((f) => f.geometry?.coordinates && f.properties?.mag != null).map((f) => ({ id: f.id, kind: 'quake', at: f.geometry.coordinates, deep: f.geometry.coordinates[2], mag: f.properties.mag, place: f.properties.place, time: f.properties.time, url: f.properties.url })))],
  fires: [300, () => fetchEarthEvents({ days: 10, limit: 200 }).then(({ data }) => {
    if (!data) throw new Error('EONET is not answering')
    return data.events.filter((e) => (e.categories || []).some((c) => /fire/i.test(c.title))).map((e) => { const g = e.geometry?.at(-1); return g?.type === 'Point' && { id: e.id, kind: 'fire', at: g.coordinates, place: e.title, time: Date.parse(g.date), url: e.sources?.[0]?.url } }).filter(Boolean)
  })],
  iss: [30, () => osintGet('/iss').then((d) => ({ id: 'iss', kind: 'iss', at: [+d.iss_position.longitude, +d.iss_position.latitude], high: d.altitude, speed: d.velocity }))],
  people: [3600, () => osintGet('/astros')],
  alerts: [120, () => osintGet('/weather-alerts')],
}

function useFeeds() {
  const [state, setState] = useState({})
  useEffect(() => {
    let on = true
    const next = {}
    const tick = () => {
      if (document.hidden) return
      for (const [name, [every, load]] of Object.entries(FEEDS)) {
        if (Date.now() < (next[name] || 0)) continue
        next[name] = Date.now() + every * 1000 - 500
        load().then((data) => on && setState((s) => ({ ...s, [name]: { data } })))
          // What was there stays. A feed that never answered says so.
          .catch(() => on && setState((s) => (s[name]?.data ? s : { ...s, [name]: { failed: true } })))
      }
    }
    tick()
    const t = setInterval(tick, 10_000)
    document.addEventListener('visibilitychange', tick)
    return () => { on = false; clearInterval(t); document.removeEventListener('visibilitychange', tick) }
  }, [])
  return state
}

const ago = (t) => { const m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? `${m} min ago` : m < 2160 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago` }
const QUAKE = '#ffb454'
const FIRE = '#ff5a3c'

function Picked({ it }) {
  if (it.kind === 'iss') return <><p className="text-xl font-semibold text-ink-1 sm:text-2xl">The space station is over {degrees(it.at[1], it.at[0])}</p><p className="mt-1 text-body text-ink-2">{num(it.high)} km up, at {num(it.speed)} km/h</p></>
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6">
      <div className="min-w-0"><p className="text-xl font-semibold text-ink-1 sm:text-2xl">{it.kind === 'quake' ? `${num(it.mag, 1)}, ${it.place || 'unknown place'}` : it.place}</p><p className="mt-1 text-body text-ink-2">{it.kind === 'quake' ? `Earthquake ${ago(it.time)}, ${num(it.deep)} km deep` : `Wildfire, seen ${ago(it.time)}`}</p></div>
      <Out href={it.url}>Open the source</Out>
    </div>
  )
}

export default function LiveNow() {
  const f = useFeeds()
  const quakes = useMemo(() => [...(f.quakes?.data || [])].sort((a, b) => b.mag - a.mag), [f.quakes])
  const fires = f.fires?.data || []
  const iss = f.iss?.data
  const [chosen, setChosen] = useState(null)
  const all = [...quakes, ...fires, ...(iss ? [iss] : [])]
  const it = all.find((x) => x.id === chosen) || quakes[0] || iss || fires[0]
  const stage = useRef(null)
  const feed = useReveal(quakes, { key: 'quakes', step: 10 })
  const pick = (lng, lat, reach) => {
    const far = (x) => Math.hypot(x.at[0] - lng, x.at[1] - lat)
    const near = all.reduce((a, b) => (!a || far(b) < far(a) ? b : a), null)
    if (near && far(near) < reach * 1.6) setChosen(near.id)
  }
  const people = f.people?.data?.people || []
  const crafts = Object.entries(people.reduce((n, p) => ({ ...n, [p.craft]: [...(n[p.craft] || []), p.name] }), {}))
  const waiting = !all.length && ['quakes', 'fires', 'iss'].some((k) => !f[k])
  const quiet = [['quakes', 'earthquakes'], ['fires', 'wildfires'], ['iss', 'the space station'], ['people', 'people in space'], ['alerts', 'US weather warnings']].filter(([k]) => f[k]?.failed).map(([, n]) => n)
  const value = (k, v) => (f[k]?.data ? v : f[k]?.failed ? null : '…')
  return (
    <div className="space-y-12 sm:space-y-16">
      <div ref={stage}>
        <Stage label="World map with what is happening now">
          <div className="relative min-h-[18rem]">
            <WorldMap look="night" focus={it?.at} onPick={pick} label={`${quakes.length} earthquakes, ${fires.length} wildfires and the space station`}>
              {fires.map((x) => <Dot key={x.id} at={x.at} size={5} stroke={FIRE} opacity={0.85} />)}
              {[...quakes].reverse().map((x) => <Dot key={x.id} at={x.at} size={Math.max(3, x.mag * 3.2)} stroke={QUAKE} opacity={x.mag > 4 ? 0.8 : 0.45} />)}
              {it && it.kind !== 'iss' && <Pin at={it.at} hue={it.kind === 'fire' ? FIRE : QUAKE} size={9} active />}
              {iss && <Pin at={iss.at} hue="#6fe3ff" size={9} active />}
            </WorldMap>
            {waiting && <StageWait>Asking the earthquake and fire watchers</StageWait>}
          </div>
          <div className="flex min-h-[6rem] flex-col justify-center gap-4 border-t border-line px-5 py-5 sm:px-8" aria-live="polite">
            {it && !waiting ? <Picked it={it} /> : !waiting && <p className="text-body text-ink-2">None of the three sources answers at the moment. This page keeps asking.</p>}
          </div>
        </Stage>
        <ul className="mt-4 flex flex-wrap gap-x-7 gap-y-2 text-body text-ink-2">
          {[[QUAKE, 'Earthquake, the bigger the stronger'], [FIRE, 'Wildfire'], ['#22b8d8', 'Space station']].map(([c, t]) => <li key={t} className="flex items-center gap-2.5"><span aria-hidden className="h-3 w-3 rounded-full" style={{ background: c }} />{t}</li>)}
          <li>Choose one on the map.</li>
        </ul>
      </div>
      <Facts items={[
        { label: 'earthquakes since yesterday', value: value('quakes', num(quakes.length)) },
        { label: fires.length === 1 ? 'big wildfire' : 'big wildfires', value: value('fires', num(fires.length)) },
        { label: 'people in space', value: value('people', num(f.people?.data?.number ?? 0)) },
        { label: 'US weather warnings', value: value('alerts', num(f.alerts?.data?.total ?? 0)) },
      ]} />
      {quiet.length > 0 && <p role="status" className="text-body text-ink-2">Not answering right now: {new Intl.ListFormat('en').format(quiet)}. This page asks again by itself.</p>}
      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="min-w-0">
          <h2 className="mb-3 text-2xl font-semibold tracking-tight text-ink-1">The strongest earthquakes</h2>
          {quakes.length > 0 ? (
            <AutoLoad feed={feed} as="ul" how="row" unit={['earthquake', 'earthquakes']} className="rep-rows">
              {feed.items.map((x) => (
                <li key={x.id}>
                  <Button variant="subtle" block aria-pressed={it?.id === x.id} onClick={() => { setChosen(x.id); stage.current.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }} className="osint-row !min-h-[64px] !rounded-xl !px-2 !py-3 !text-left">
                    <span className="flex w-full items-center gap-5"><span className="w-12 shrink-0 text-2xl font-semibold tabular-nums tracking-tight text-ink-1">{x.mag.toFixed(1)}</span><span className="min-w-0"><span className="block text-body font-medium text-ink-1">{x.place || 'Unknown place'}</span><span className="block text-sm text-ink-2">{ago(x.time)}, {num(x.deep)} km deep</span></span></span>
                  </Button>
                </li>
              ))}
            </AutoLoad>
          ) : <p className="text-body text-ink-2">{f.quakes?.failed ? 'The US Geological Survey is not answering. This page asks again by itself.' : f.quakes ? 'None since yesterday.' : 'Asking the US Geological Survey'}</p>}
        </section>
        <section className="min-w-0">
          <h2 className="mb-3 text-2xl font-semibold tracking-tight text-ink-1">In space right now</h2>
          {crafts.length ? <Arrive watch={people.length}><div className="space-y-6">{crafts.map(([craft, who]) => <div key={craft}><p className="text-body font-medium text-ink-1">{craft === 'ISS' ? 'International Space Station' : craft}</p><p className="mt-1 text-body leading-relaxed text-ink-2">{new Intl.ListFormat('en').format(who)}</p></div>)}</div></Arrive>
            : <p className="text-body text-ink-2">{f.people?.failed ? 'The crew list is not answering.' : 'Asking for the crew list'}</p>}
        </section>
      </div>
    </div>
  )
}
