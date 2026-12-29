// Country Explorer: one country with its flag, its neighbours to walk on to, a
// map of the Earth to pick from, and all 250 of them as a wall of flags.
//
// Data: /api/proxy/countries. When that does not answer, the mledoze dataset on
// jsDelivr (free, CORS-enabled) has the same fields except population, time
// zones and flag pictures; those come from flagcdn.com by country code.
// Until a flag is here, or when it does not come, its colours are: flagColours.js.

import { useState, useMemo } from 'react'
import { Select } from 'antd'
import { AutoLoad, Bone, Button, OutsidePicture, useAutoLoad, useReveal } from '../ui'
import { Dialog, FilterChips, Notice, SearchField, Stage, StageWait, dialogTitle } from '../science/ModuleShell'
import WorldMap, { Dot } from '../science/WorldMap'
import Tile from './Tile'
import { flagColours } from './flagColours'
import { fetchCountries } from '../../api/nasa'
import './explore.css'

const REGIONS = ['All', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'].map((key) => ({ key, label: key === 'All' ? 'Whole world' : key }))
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
/** The flag as large as there is room for it, whatever its proportions. */
function GreatFlag({ country, className = '' }) {
  const [up, setUp] = useState(false)
  const fade = 'transition-opacity duration-300 motion-reduce:transition-none'
  return (
    <div className={`flag-sea flex items-center justify-center p-8 sm:p-12 ${className}`}>
      <span className="land-up relative flex h-full max-h-[22rem] w-full max-w-[33rem] items-center justify-center">
        <img src={flagColours(country.short)} alt="" className={`absolute aspect-[3/2] max-h-full w-full rounded-lg object-fill ${fade} delay-150 ${up ? 'opacity-0' : ''}`} />
        <img src={country.flag} alt={`The flag of ${country.name}`} width={640} height={427} onLoad={() => setUp(true)} className={`great-flag relative h-auto max-h-full w-auto max-w-full rounded-lg ${fade} ${up ? '' : 'opacity-0'}`} />
      </span>
    </div>
  )
}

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

function World({ country, countries, byCode, onPick, onAny }) {
  const [lit, setLit] = useState(null)
  const go = (c) => { setLit(null); onPick(c) }
  const pick = (lng, lat, reach) => {
    const [near, far] = countries.reduce((best, c) => { const d = c.at ? Math.hypot((c.at[0] - lng) * Math.cos((lat * Math.PI) / 180), c.at[1] - lat) : 999; return d < best[1] ? [c, d] : best }, [null, 999])
    if (far < Math.max(12, reach)) go(near)
  }
  return (
    <Stage label="One country">
      <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="relative h-[19rem] overflow-hidden sm:h-[26rem] lg:h-auto lg:min-h-[36rem]">
          <GreatFlag key={country.code} country={country} className="absolute inset-0" />
        </div>
        <div className="flex flex-col p-6 sm:p-10">
          <div aria-live="polite">
            <h2 className="break-words text-[2.25rem] font-semibold leading-[1.04] tracking-[-0.03em] text-ink-1 sm:text-[3rem]">{country.name}</h2>
            <Official country={country} />
          </div>
          <About country={country} byCode={byCode} lit={lit} onLit={setLit} onPick={go} className="mb-8 mt-6" />
          <Button variant="primary" className="mt-auto min-h-[52px] self-start !rounded-full !px-7 !text-base !font-semibold" onClick={onAny}>Take me somewhere</Button>
        </div>
      </div>
      <WorldMap look="day" focus={country.at} onPick={pick} label={`${country.name} on a map of the Earth`} under={<span aria-hidden className="absolute inset-0 bg-[#05070d]/35" />}>
        {countries.map((c) => c.at && c.code !== country.code && <Dot key={c.code} at={c.at} size={3} stroke="#fff" opacity="0.6" />)}
        {country.at && <><Dot at={country.at} size={22} stroke="#ffb02e" opacity="0.35" /><Dot at={country.at} size={8} stroke="#fff" /></>}
      </WorldMap>
    </Stage>
  )
}

const SORTS = [{ value: 'name', label: 'From A to Z' }, { value: 'population', label: 'Most people first' }, { value: 'area', label: 'Largest first' }]
const anyOf = (list) => list[Math.floor(Math.random() * list.length)]

const CountryExplorer = () => {
  const feed = useAutoLoad({ key: 'world', load: loadCountries, id: (c) => c.code })
  const countries = feed.items
  const [search, setSearch] = useState('')
  const [region, setRegion] = useState('All')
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
      .sort((a, b) => (sortBy === 'name' ? a.name.localeCompare(b.name) : b[sortBy] - a[sortBy]))
  }, [countries, search, region, sortBy])
  const shown = useReveal(filtered, { key: `${search}|${region}|${sortBy}`, step: 60, from: feed })
  const noteOf = sortBy === 'population' ? peopleOf : sortBy === 'area' ? areaOf : (c) => c.capital

  return (
    <div className="space-y-8">
      {country ? <World country={country} countries={countries} byCode={byCode} onPick={setPicked} onAny={() => setPicked(anyOf(countries.filter((c) => c.code !== country.code)))} />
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
        <Dialog label={open.name} onClose={() => setOpen(null)} picture={<GreatFlag key={open.code} country={open} className="h-[17rem] w-full sm:h-[24rem] lg:h-full" />}>
          <div><h2 className={dialogTitle}>{open.name}</h2><Official country={open} /></div>
          <About country={open} byCode={byCode} lit={lit} onLit={setLit} onPick={(c) => { setLit(null); setOpen(c) }} />
        </Dialog>
      )}
    </div>
  )
}

export default CountryExplorer
