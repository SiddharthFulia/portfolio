// Country Explorer: the outline of one country with its flag, its neighbours to
// walk on to, a map of the Earth to pick from, and all 250 of them as a wall of
// flags.
//
// Data: /api/proxy/countries. When that does not answer, the mledoze dataset on
// jsDelivr (free, CORS-enabled) has the same fields except population, time
// zones and flag pictures; those come from flagcdn.com by country code.
// Until a flag is here, or when it does not come, its colours are: flagColours.js.
// Outlines: public/media/earth/countries.json, with the borders of India as
// India draws them. See shapes.js and CountryStage.jsx.

import { useState, useMemo } from 'react'
import useKind from '../../hooks/useKind'
import { Select } from 'antd'
import { AutoLoad, Bone, Button, OutsidePicture, useAutoLoad, useReveal } from '../ui'
import { Dialog, FilterChips, Notice, SearchField, Stage, StageWait, dialogTitle } from '../science/ModuleShell'
import WorldMap, { Dot } from '../science/WorldMap'
import Tile from './Tile'
import { CountryStage, Land, Lands, NameTag } from './CountryStage'
import { countryAt, useShapes } from './shapes'
import { flagColours } from './flagColours'
import { fetchCountries } from '../../api/nasa'
import './explore.css'

const REGIONS = ['All', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'].map((key) => ({ key, label: key === 'All' ? 'Whole world' : key }))
const REGION_KEYS = REGIONS.map((r) => r.key)
const MLEDOZE_URL = 'https://cdn.jsdelivr.net/gh/mledoze/countries@master/countries.json'

const normalise = (rows) => rows.map((c) => ({
  code: c.cca3 || c.name?.common,
  name: c.name?.common || '',
  official: c.name?.official || '',
  short: c.cca2,
  flag: c.cca2 ? `https://flagcdn.com/w640/${c.cca2.toLowerCase()}.webp` : c.flags?.png,
  small: c.cca2 ? `https://flagcdn.com/w320/${c.cca2.toLowerCase()}.webp` : c.flags?.png,
  at: c.latlng?.length === 2 ? [c.latlng[1], c.latlng[0]] : null,
  capital: c.capital?.[0] || '',
  population: c.population || 0,
  area: c.area > 0 ? c.area : 0,
  region: c.region || '',
  subregion: c.subregion || '',
  languages: Object.values(c.languages || {}),
  currencies: Object.values(c.currencies || {}).map(({ name, symbol }) => (symbol ? `${name} (${symbol})` : name)),
  zones: (c.timezones || []).map((zone) => zone.replace('-', '\u2212')),
  borders: c.borders || [],
}))

// Try the BE proxy first; if it returns an error (or any non-array), fall back
// to the mledoze dataset on jsDelivr.
const loadCountries = async ({ signal }) => {
  const { data } = await fetchCountries({}, { signal })
  if (Array.isArray(data) && data.length > 0) return { items: normalise(data), done: true }
  const res = await fetch(MLEDOZE_URL, { headers: { Accept: 'application/json' }, signal })
  return res.ok ? { items: normalise(await res.json()), done: true } : { error: 'Could not load country data' }
}

const peopleOf = ({ population: n }) => (!n ? '' : n >= 1e9 ? `${(n / 1e9).toFixed(2)} billion` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} million` : n.toLocaleString('en'))
const areaOf = ({ area: n }) => (!n ? '' : `${n < 10 ? n : Math.round(n).toLocaleString('en')} km²`)

const zonesOf = ({ zones }) => (zones.length > 1 ? `${zones.length} zones, ${zones[0]} to ${zones[zones.length - 1]}` : zones[0])

/** The flag in a small picture. */
const Flag = ({ country, className, ...size }) => (
  <OutsidePicture src={country.small} loading="lazy" className={className} {...size} fallback={<img src={flagColours(country.short)} alt="" className="block h-full w-full" />} />
)

function About({ country, byCode, lit, onLit, onPick, className = '' }) {
  const around = country.borders.map((code) => byCode.get(code)).filter(Boolean)
  const facts = [
    ['Capital', country.capital], ['People', peopleOf(country)], ['Area', areaOf(country)],
    ['Where', country.subregion || country.region], ['Spoken', country.languages.join(', ')], ['Money', country.currencies.join(', ')],
    ['Time', zonesOf(country)],
    ['Code', country.code],
  ].filter(([, value]) => value)
  return (
    <div className={className}>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5 text-[1.0625rem] leading-snug">
        {facts.map(([label, value]) => <div key={label} className="contents"><dt className="text-ink-2">{label}</dt><dd className="break-words font-medium tabular-nums text-ink-1">{value}</dd></div>)}
      </dl>
      {around.length > 0 && (
        <ul aria-label="Neighbours" className="mt-6 flex flex-wrap gap-2">
          {around.map((n) => (
            <li key={n.code}>
              <button
                type="button" onClick={() => onPick(n)} onPointerEnter={() => onLit(n.code)} onPointerLeave={() => onLit(null)} onFocus={() => onLit(n.code)} onBlur={() => onLit(null)}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-xl py-1.5 pl-2 pr-3.5 text-left text-[0.9375rem] font-medium text-ink-1 transition-colors ${lit === n.code ? 'bg-ink-1/15' : 'bg-ink-1/[0.06]'}`}
              >
                <Flag country={n} width={36} height={24} className="h-6 w-9 shrink-0 rounded-[4px] object-cover" />{n.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const Official = ({ country }) => (country.official && country.official !== country.name ? <p className="mt-2 text-lg leading-snug text-ink-2">{country.official}</p> : null)

function World({ country, countries, shapes, onFlag, byCode, onPick, onAny }) {
  const [lit, setLit] = useState(null)
  const go = (c) => { setLit(null); onPick(c) }
  const pick = (lng, lat, reach) => {
    const [near, far] = countries.reduce((best, c) => { const d = c.at ? Math.hypot((c.at[0] - lng) * Math.cos((lat * Math.PI) / 180), c.at[1] - lat) : 999; return d < best[1] ? [c, d] : best }, [null, 999])
    // Right on a dot is that country, however small. Then the land under the
    // finger, and at sea the nearest island.
    const hit = far < reach / 5 ? near : byCode.get(countryAt(shapes, lng, lat)) || (far < Math.max(shapes ? 6 : 12, reach) && near)
    if (hit) go(hit)
  }
  return (
    <div>
      <Stage label="One country">
        <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <CountryStage key={country.code} country={country} shapes={shapes} byCode={byCode} lit={lit} onLit={setLit} onPick={go} onFlag={onFlag} className="h-[21rem] sm:h-[28rem] lg:h-auto lg:min-h-[36rem]" />
          <div className="flex flex-col p-6 sm:p-10">
            <div aria-live="polite">
              <h2 className="break-words text-[2.25rem] font-semibold leading-[1.04] tracking-[-0.03em] text-ink-1 sm:text-[3rem]">{country.name}</h2>
              <Official country={country} />
            </div>
            <About country={country} byCode={byCode} lit={lit} onLit={setLit} onPick={go} className="mb-8 mt-6" />
            <Button variant="primary" className="mt-auto min-h-[52px] self-start !rounded-full !px-7 !text-base !font-semibold" onClick={onAny}>Take me somewhere</Button>
          </div>
        </div>
        <NameTag name={lit && byCode.get(lit)?.name}>
          <WorldMap look="day" focus={country.at} onPick={pick} label={`${country.name} on a map of the Earth`} under={<span aria-hidden className="absolute inset-0 bg-[#05070d]/35" />}>
            <Lands shapes={shapes} onLit={setLit} />
            {lit && lit !== country.code && <Land shapes={shapes} code={lit} fill="#fff" fillOpacity="0.4" stroke="#fff" strokeWidth="1" />}
            <Land shapes={shapes} code={country.code} fill="#ffb02e" fillOpacity="0.6" stroke="#fff" strokeWidth="1.25" />
            <g className="pointer-events-none">
              {countries.map((c) => c.at && c.code !== country.code && <Dot key={c.code} at={c.at} size={3} stroke="#fff" opacity="0.6" />)}
              {country.at && <><Dot at={country.at} size={22} stroke="#ffb02e" opacity="0.35" /><Dot at={country.at} size={8} stroke="#fff" /></>}
            </g>
          </WorldMap>
        </NameTag>
      </Stage>
      <p className="mt-3 px-1 text-sm text-ink-2">Outlines: Natural Earth for India, public domain</p>
    </div>
  )
}

const SORTS = [{ value: 'name', label: 'From A to Z' }, { value: 'population', label: 'Most people first' }, { value: 'area', label: 'Largest first' }]
const anyOf = (list) => list[Math.floor(Math.random() * list.length)]

// How well a name fits a search: all of it, its beginning, or some part of the country.
const fit = (country, q) => { const name = country.name.toLowerCase(); return name === q ? 2 : Number(name.startsWith(q)) }

const CountryExplorer = () => {
  const feed = useAutoLoad({ key: 'world', load: loadCountries, id: (c) => c.code })
  const countries = feed.items
  const [flagUp, setFlagUp] = useState(false)
  const shapes = useShapes(flagUp)
  const [search, setSearch] = useState('')
  const [region, setRegion] = useKind(REGION_KEYS)
  const [sortBy, setSortBy] = useState('name')
  const [picked, setPicked] = useState(null)
  const [open, setOpen] = useState(null)
  const [lit, setLit] = useState(null)

  const byCode = useMemo(() => new Map(countries.map((c) => [c.code, c])), [countries])
  // The visit starts in a country with something around it.
  const start = useMemo(() => anyOf(countries.filter((c) => c.borders.length > 2 && c.area > 60_000)) || countries[0], [countries])
  const country = picked || start

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return countries
      .filter((c) => (region === 'All' || c.region === region) && (!q || [c.name, c.official, c.capital].some((s) => s.toLowerCase().includes(q))))
      // "India" comes before "British Indian Ocean Territory", and "Niger" before "Nigeria".
      .sort((a, b) => (q && fit(b, q) - fit(a, q)) || (sortBy === 'name' ? a.name.localeCompare(b.name) : b[sortBy] - a[sortBy]))
  }, [countries, search, region, sortBy])
  const shown = useReveal(filtered, { key: `${search}|${region}|${sortBy}`, step: 60, from: feed })
  const noteOf = sortBy === 'population' ? peopleOf : sortBy === 'area' ? areaOf : (c) => c.capital

  return (
    <div className="space-y-8">
      {country ? <World country={country} countries={countries} shapes={shapes} onFlag={() => setFlagUp(true)} byCode={byCode} onPick={setPicked} onAny={() => setPicked(anyOf(countries.filter((c) => c.code !== country.code)))} />
        : feed.busy && <Stage label="One country" className="min-h-[40rem]"><StageWait>Unfolding the map</StageWait></Stage>}

      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchField className="sm:flex-1" value={search} onChange={setSearch} label="Search countries" placeholder="A country or its capital" />
          <Select value={sortBy} onChange={setSortBy} size="large" aria-label="Order" className="!h-14 sm:w-56" options={SORTS} />
        </div>
        <FilterChips label="Region" options={REGIONS} value={region} onChange={setRegion} />
      </div>

      <AutoLoad
        feed={shown} how="rise" unit={['country', 'countries']} first={15}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5"
        skeleton={<><Bone className="aspect-[3/2] w-full !rounded-none" /><div className="space-y-2 p-4"><Bone className="h-5 w-3/4" /><Bone className="h-4 w-1/2" /></div></>}
        empty={<Notice title="No country of that name" action="Show all" onAction={() => { setSearch(''); setRegion('All') }}>Capitals work too, such as Lima.</Notice>}
      >
        {shown.items.map((c) => (
          <Tile key={c.code} onClick={() => setOpen(c)}>
            <span className="block overflow-hidden"><Flag country={c} width={320} height={213} className="aspect-[3/2] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105" /></span>
            <span className="block p-4">
              <span className="block break-words text-[1.0625rem] font-semibold leading-snug text-ink-1">{c.name}</span>
              <span className="mt-1 block break-words text-[0.9375rem] leading-snug text-ink-2">{noteOf(c) || '\u00a0'}</span>
            </span>
          </Tile>
        ))}
      </AutoLoad>

      {open && (
        <Dialog label={open.name} onClose={() => setOpen(null)} picture={<CountryStage key={open.code} window country={open} shapes={shapes} byCode={byCode} lit={lit} onLit={setLit} onPick={(c) => { setLit(null); setOpen(c) }} className="h-[19rem] w-full sm:h-[25rem] lg:h-full" />}>
          <div><h2 className={dialogTitle}>{open.name}</h2><Official country={open} /></div>
          <About country={open} byCode={byCode} lit={lit} onLit={setLit} onPick={(c) => { setLit(null); setOpen(c) }} />
        </Dialog>
      )}
    </div>
  )
}

export default CountryExplorer
