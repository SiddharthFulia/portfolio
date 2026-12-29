// Space Launches: the next rocket with its countdown, and the timetable after it.
//
// Upcoming launches from The Space Devs' LL2 API, proxied via
// /api/proxy/launches. The BE proxy is hard-locked to the `upcoming` endpoint
// (see sid-be/services/nasa.js), so past launches are not reachable from here.
//
// The list loads itself 100 at a time while scrolling, and all of it for a search.
// Launch Library allows 15 calls an hour, so the server keeps the whole list and
// says how old it is. It also keeps two small copies of each picture (`pictures`);
// where there is none, or it does not come, the rocket is drawn.

import { useState, useEffect, useMemo, useSyncExternalStore } from 'react'
import { Select } from 'antd'
import { AutoLoad, Bone, Button, OutsidePicture, useAutoLoad } from '../ui'
import { Roll } from '../redesign/motion'
import { Dialog, ListAge, Notice, SearchField, SectionHeader, Stage, StageWait, dialogTitle } from '../science/ModuleShell'
import { fetchLaunches } from '../../api/nasa'
import Rocket from './Rocket'

const STATUS_HUE = { 1: '#35d07f', 2: '#9aa1ad', 3: '#35d07f', 4: '#ff5d6c', 5: '#ffb020', 6: '#4cc9f0', 7: '#ffb020', 8: '#ffb020' }

// How exactly the time is known, from the source: 0 to 2 a time of day, up to
// 5 the day, 6 the week, 7 the month, then quarters, halves and years.
const CLOCK = 2
const DAY = 5
const exactness = (l) => l.net_precision?.id ?? CLOCK
const show = (net, format, utc) => new Date(net).toLocaleDateString(undefined, { ...format, ...(utc && { timeZone: 'UTC' }) })

const formatDate = (l) => {
  if (!l?.net) return 'no date yet'
  const known = exactness(l)
  if (known <= CLOCK) return show(l.net, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })
  if (known <= DAY) return `${show(l.net, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }, true)}, time not set`
  if (known === 6) return `the week of ${show(l.net, { month: 'long', day: 'numeric', year: 'numeric' }, true)}`
  if (known === 7) return `some time in ${show(l.net, { month: 'long', year: 'numeric' }, true)}`
  const year = new Date(l.net).getUTCFullYear()
  if (known <= 11) return `in the ${['first', 'second', 'third', 'last'][known - 8]} quarter of ${year}`
  return `some time in ${year}`
}

/** The date as a block of two lines: [large, small]. */
const dateBlock = (l) => {
  const known = exactness(l)
  const year = String(new Date(l.net).getUTCFullYear())
  if (known <= 6) return [show(l.net, { day: 'numeric' }, known > CLOCK), show(l.net, { month: 'short' }, known > CLOCK)]
  if (known === 7) return [show(l.net, { month: 'short' }, true), year]
  if (known <= 11) return [`Q${known - 7}`, year]
  return [year, 'some time']
}

const countdownParts = (l, now) => {
  if (!l?.net || exactness(l) > DAY) return null
  const diff = new Date(l.net) - now
  if (diff < 0) return null
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor((diff % 86400000) / 3600000)
  const mins  = Math.floor((diff % 3600000) / 60000)
  const secs  = Math.floor((diff % 60000) / 1000)
  const two = (n) => String(n).padStart(2, '0')
  return {
    days, hours, mins, secs,
    text: exactness(l) > CLOCK ? `${days} ${days === 1 ? 'day' : 'days'}`
      : days > 0 ? `${days}d ${hours}h ${two(mins)}m` : `${two(hours)}:${two(mins)}:${two(secs)}`,
    isImminent: days === 0,
  }
}

// One clock for every countdown. A row is only drawn again when its own text
// changes, which for most launches is once a minute.
const watching = new Set()
let clock = Date.now()
let timer = null
const everySecond = (fn) => {
  watching.add(fn)
  clock = Date.now()
  timer ??= setInterval(() => { clock = Date.now(); watching.forEach((f) => f()) }, 1000)
  return () => {
    watching.delete(fn)
    if (!watching.size) { clearInterval(timer); timer = null }
  }
}
const Countdown = ({ launch, seconds, children }) => {
  useSyncExternalStore(everySecond, () => { const cd = countdownParts(launch, clock); return cd ? cd.text + (seconds ? cd.secs : '') : '' })
  return children(countdownParts(launch, clock))
}

const SERVER = import.meta.env.VITE_BE_URL || 'http://localhost:4001'
/** size: 'small' for a row, 'large' for the stage and the dialog. */
const pictureOf = (l, size) => {
  if (l.pictures?.[size]) return SERVER + l.pictures[size]
  const img = l.image?.image_url || (typeof l.image === 'string' ? l.image : null)
  return img?.startsWith('http') ? img : null
}
/** "Falcon 9 Block 5 | USSF-494": what flies, and on which rocket. */
const namesOf = (l) => {
  const [rocket, ...rest] = (l.name || '').split(' | ')
  return rest.length ? { mission: rest.join(' | '), rocket } : { mission: l.name || 'Unnamed launch', rocket: l.rocket?.configuration?.full_name || '' }
}

const PAGE = 100
const loadLaunches = async ({ page, signal }) => {
  const offset = (page - 1) * PAGE
  const { data, error } = await fetchLaunches(offset ? { limit: PAGE, offset } : { limit: PAGE }, { signal })
  if (!data?.results) return { error: error || 'No answer' }
  // A server that does not pass `offset` on answers with the first page again.
  const again = offset > 0 && !data.previous
  return { items: again ? [] : data.results, total: data.count, done: again || !data.next, meta: { asOf: data.as_of } }
}

const Status = ({ status, className = '' }) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <i aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: STATUS_HUE[status?.id] || STATUS_HUE[2] }} />{status?.name || 'Status unknown'}
  </span>
)

function NextUp({ launch, onOpen }) {
  const { mission, rocket } = namesOf(launch)
  return (
    <Stage label="The next launch">
      <div className="relative h-64 overflow-hidden sm:h-80 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[58%]">
        <OutsidePicture src={pictureOf(launch, 'large')} className="h-full w-full object-cover" fallback={<Rocket launch={launch} />} />
        <span aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,#05060a_12%,transparent_60%)] lg:bg-[linear-gradient(to_right,#05060a,rgb(5_6_10/0.55)_34%,transparent_75%)]" />
      </div>
      <div className="relative -mt-6 p-6 pt-0 sm:p-10 sm:pt-0 lg:mt-0 lg:max-w-[46rem] lg:py-16">
        <p className="text-lg text-ink-2">Next to fly: {rocket || 'a rocket'}</p>
        <h2 className="mt-2 break-words text-[2.25rem] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-1 sm:text-[3.25rem]">{mission}</h2>
        <Countdown launch={launch} seconds>{(cd) => (cd ? (
          <div role="timer" aria-label={`${cd.days} days, ${cd.hours} hours and ${cd.mins} minutes to go`} className="mt-8 grid w-full max-w-xl grid-cols-4 gap-2 sm:gap-6">
            {[[cd.days, 'days'], [cd.hours, 'hours'], [cd.mins, 'minutes'], [cd.secs, 'seconds']].map(([n, unit]) => (
              <div key={unit} aria-hidden>
                <div className="text-[clamp(2.5rem,11vw,5.25rem)] font-semibold leading-none tracking-[-0.05em] tabular-nums text-ink-1"><Roll quiet value={String(n).padStart(2, '0')} /></div>
                <div className="mt-2 text-sm text-ink-2 sm:text-body">{unit}</div>
              </div>
            ))}
          </div>
        ) : <p className="mt-8 text-[2rem] font-semibold tracking-tight text-ink-1">{launch.status?.name || 'Waiting for news'}</p>)}</Countdown>
        <p className="mt-8 text-body leading-relaxed text-ink-2">
          <Status status={launch.status} className="font-medium text-ink-1" /><br />
          {formatDate(launch)}<br />{launch.pad?.location?.name}
        </p>
        <Button variant="primary" className="mt-6 min-h-[48px] !rounded-full !px-6 !font-semibold" onClick={onOpen}>About this mission</Button>
      </div>
    </Stage>
  )
}

function Row({ launch: l, onOpen }) {
  const { mission, rocket } = namesOf(l)
  const [large, small] = dateBlock(l)
  return (
    <button type="button" onClick={onOpen} className="group grid w-full grid-cols-[3.75rem_minmax(0,1fr)] items-center gap-4 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-ink-1/[0.05] sm:grid-cols-[4.5rem_6rem_minmax(0,1fr)_auto] sm:gap-6 sm:px-4">
      <span className="text-center">
        <span className="block text-[1.75rem] font-semibold leading-none tracking-tight tabular-nums text-ink-1">{large}</span>
        <span className="mt-1 block text-sm text-ink-2">{small}</span>
      </span>
      <span className="hidden aspect-[4/3] overflow-hidden rounded-xl bg-surface-2 sm:block">
        <OutsidePicture src={pictureOf(l, 'small')} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110" fallback={<Rocket close launch={l} />} />
      </span>
      <span className="min-w-0">
        <span className="block break-words text-lg font-semibold leading-snug text-ink-1">{mission}</span>
        <span className="mt-1 block text-[0.9375rem] leading-snug text-ink-2">{[rocket, l.pad?.location?.name].filter(Boolean).join(', ')}</span>
        <Countdown launch={l}>{(cd) => cd && <span className={`mt-1 block text-[0.9375rem] font-semibold tabular-nums sm:hidden ${cd.isImminent ? 'text-accent' : 'text-ink-1'}`}>in {cd.text}</span>}</Countdown>
      </span>
      <span className="hidden min-w-[9rem] text-right sm:block">
        <Countdown launch={l}>{(cd) => (
          <span className={`block text-lg font-semibold tabular-nums ${cd?.isImminent ? 'text-accent' : 'text-ink-1'}`}>{cd ? cd.text : ''}</span>
        )}</Countdown>
        <span className="block text-[0.9375rem] text-ink-2">{l.status?.name || 'Status unknown'}</span>
      </span>
    </button>
  )
}

function Details({ launch: l, onClose }) {
  const rows = [
    ['When', formatDate(l)],
    ['Rocket', l.rocket?.configuration?.full_name],
    ['Flown by', l.launch_service_provider?.name],
    ['From', [l.pad?.name, l.pad?.location?.name].filter(Boolean).join(', ')],
    ['Mission', [l.mission?.name, l.mission?.type].filter(Boolean).join(', ')],
  ].filter(([, v]) => v)
  return (
    <Dialog label={l.name} onClose={onClose} picture={<OutsidePicture src={pictureOf(l, 'large')} className="h-[min(42dvh,20rem)] w-full object-cover lg:h-full" fallback={<Rocket launch={l} />} />}>
      <h2 className={dialogTitle}>{namesOf(l).mission}</h2>
      <Status status={l.status} className="text-lg text-ink-2" />
      <Countdown launch={l}>{(cd) => cd && <p className="text-[2rem] font-semibold leading-none tracking-tight tabular-nums text-ink-1"><Roll quiet value={cd.text} /></p>}</Countdown>
      <dl className="grid gap-y-3 pt-2 text-body">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-4"><dt className="text-ink-2">{label}</dt><dd className="break-words font-medium text-ink-1">{value}</dd></div>
        ))}
      </dl>
      {l.mission?.description && <p className="whitespace-pre-line pt-2 text-body leading-relaxed text-ink-2">{l.mission.description}</p>}
    </Dialog>
  )
}

const SpaceLaunches = () => {
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState(null)
  const feed = useAutoLoad({ key: 'upcoming', load: loadLaunches, gap: 0 })
  const launches = feed.items
  const [whole, setWhole] = useState(false)

  // Who searches or picks a company looks through all of them, also while the
  // list itself is still below the screen.
  useEffect(() => { if (whole && feed.status === 'idle') feed.next() }, [whole, feed])

  const providers = useMemo(() => {
    const names = new Set(launches.map(l => l.launch_service_provider?.name).filter(Boolean))
    return [...names].sort().map(n => ({ value: n, label: n }))
  }, [launches])

  const filtered = useMemo(() => {
    let list = launches
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(l =>
        l.name?.toLowerCase().includes(q) ||
        l.mission?.name?.toLowerCase().includes(q) ||
        l.rocket?.configuration?.full_name?.toLowerCase().includes(q) ||
        l.launch_service_provider?.name?.toLowerCase().includes(q)
      )
    }
    if (provider) list = list.filter(l => l.launch_service_provider?.name === provider)
    return list
  }, [launches, search, provider])

  const next = useMemo(() => launches.find((l) => countdownParts(l, Date.now())) || launches[0], [launches])
  const asked = search || provider
  const clear = () => { setSearch(''); setProvider(null) }

  return (
    <div className="space-y-10">
      {next ? <NextUp key={next.id} launch={next} onOpen={() => setSelected(next)} />
        : feed.busy && <Stage label="The next launch" className="min-h-[26rem]"><StageWait>Asking the launch sites</StageWait></Stage>}

      <section>
        <SectionHeader trailing={feed.total != null && (
          <div className="flex flex-wrap gap-x-5">
            <ListAge asOf={feed.meta?.asOf} />
            <p className="text-body text-ink-2"><span className="font-semibold tabular-nums text-ink-1">{asked ? filtered.length : feed.total}</span> {asked ? `of ${launches.length < feed.total ? `the first ${launches.length}` : feed.total}` : 'on the list'}</p>
          </div>
        )}>Timetable</SectionHeader>
        <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_17rem]">
          <SearchField value={search} onChange={(q) => { setSearch(q); setWhole(true) }} label="Search rocket, mission or company" placeholder="Rocket, mission or company" />
          <Select placeholder="Any company" aria-label="Company" allowClear size="large" className="!h-14" value={provider} onChange={(v) => setProvider(v || null)} onOpenChange={() => setWhole(true)} options={providers} showSearch optionFilterProp="label" />
        </div>
        <AutoLoad
          feed={feed} rows={filtered} how="row" className="-mx-3 grid gap-1 sm:-mx-4" first={5} unit={['launch', 'launches']}
          skeleton={
            <div className="grid grid-cols-[3.75rem_minmax(0,1fr)] items-center gap-4 px-3 py-3 sm:grid-cols-[4.5rem_6rem_minmax(0,1fr)] sm:gap-6 sm:px-4">
              <Bone className="mx-auto h-10 w-10" /><Bone className="hidden h-[4.5rem] w-full sm:block" />
              <div className="space-y-2.5"><Bone className="h-5 w-3/5" /><Bone className="h-4 w-2/5" /></div>
            </div>
          }
          empty={<Notice title="No launch like that is planned" action="Show all launches" onAction={clear}>Try the name of a rocket, such as Electron.</Notice>}
        >
          {filtered.map(l => <Row key={l.id} launch={l} onOpen={() => setSelected(l)} />)}
        </AutoLoad>
      </section>

      {selected && <Details launch={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

export default SpaceLaunches
