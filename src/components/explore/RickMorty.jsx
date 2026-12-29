// Rick & Morty: somebody steps out of the portal, and everybody else is below.
//
// The Rick & Morty API answers with 20 characters a page and the total in
// `info.count`; the next page is fetched while scrolling.

import { useState, useEffect } from 'react'
import { Select } from 'antd'
import { AutoLoad, Bone, Button, useAutoLoad } from '../ui'
import { Result } from '../redesign/motion'
import { Dialog, FilterChips, Notice, SearchField, Stage } from '../science/ModuleShell'
import Tile from './Tile'
import { fetchRickMorty } from '../../api/nasa'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import './explore.css'

const STATUS_DOT = { Alive: '#35d07f', Dead: '#ff5d6c', unknown: '#9aa1ad' }
const STATUSES = [
  { key: '', label: 'Everyone', whole: true },
  { key: 'alive', label: 'Alive', hue: STATUS_DOT.Alive },
  { key: 'dead', label: 'Dead', hue: STATUS_DOT.Dead },
  { key: 'unknown', label: 'Nobody knows', hue: STATUS_DOT.unknown },
]
const SPECIES = ['Human', 'Alien', 'Humanoid', 'Robot', 'Animal', 'Poopybutthole'].map((s) => ({ value: s.toLowerCase(), label: s }))

const knownOf = (text) => (text && text !== 'unknown' ? text : 'nobody knows')
const lifeOf = (c) => (c.status === 'unknown' ? 'fate unknown' : c.status.toLowerCase())

// The API allows about 30 pictures every 10 seconds, so scrolling quickly
// gets some refused. Those are asked for again; until then the name stands in.
const RETRY_MS = [5000, 9000, 15000]
const Avatar = ({ src, name, className, lazy, how }) => {
  const [tries, setTries] = useState(0)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!failed || tries >= RETRY_MS.length) return undefined
    const t = setTimeout(() => { setTries(tries + 1); setFailed(false) }, RETRY_MS[tries] + Math.random() * 1500)
    return () => clearTimeout(t)
  }, [failed, tries])
  if (failed) {
    return (
      <span role="img" aria-label={name} className={`${className} grid aspect-square place-items-center bg-surface-2 text-4xl font-semibold text-ink-3`}>
        {name.split(/\s+/).slice(0, 2).map(w => w[0]).join('')}
      </span>
    )
  }
  return (
    <Result on={how ? src : null} how={how}>
      <img key={tries} src={src} alt={name} width={300} height={300} className={`${className} aspect-square object-cover`} loading={lazy ? 'lazy' : undefined} onError={() => setFailed(true)} />
    </Result>
  )
}

const Portal = ({ character, className = '' }) => (
  <div className={`rm-portal ${className}`} style={{ '--mo-hue': '#b9f56a' }}>
    <i key={`a${character?.id}`} aria-hidden className="rm-turn" />
    <i key={`b${character?.id}`} aria-hidden className="rm-turn-back" />
    {character && <Avatar key={character.id} how="iris" src={character.image} name={character.name} className="w-[66%] rounded-full shadow-[0_0_50px_10px_rgb(6_40_16/0.8)]" />}
  </div>
)

function Words({ character: c, children }) {
  const rows = [
    ['From', knownOf(c.origin?.name)],
    ['Last seen', knownOf(c.location?.name)],
    ['Episodes', `${c.episode?.length || 0}, the first was number ${c.episode?.[0]?.split('/').pop() || 'unknown'}`],
    ['Gender', knownOf(c.gender)],
    ...(c.type ? [['Kind', c.type]] : []),
    ...(c.created ? [['Added', new Date(c.created).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })]] : []),
  ]
  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h2 className="break-words pr-10 text-[2.25rem] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-1 sm:text-[2.75rem]">{c.name}</h2>
        <p className="mt-3 flex items-center gap-2.5 text-lg text-ink-2"><i aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: STATUS_DOT[c.status] || STATUS_DOT.unknown }} />{c.species}, {lifeOf(c)}</p>
      </div>
      <Result on={c.id} how="lines">
        <dl className="grid gap-y-3 text-body">
          {rows.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
              <dt className="text-ink-2">{label}</dt>
              <dd className="break-words font-medium text-ink-1">{value}</dd>
            </div>
          ))}
        </dl>
      </Result>
      {children}
    </div>
  )
}

const RickMorty = () => {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [speciesFilter, setSpeciesFilter] = useState('')
  const [guest, setGuest] = useState(null)

  const feed = useAutoLoad({
    key: `${query}|${statusFilter}|${speciesFilter}`,
    gap: 900, // see RETRY_MS: the pictures are what the API counts
    load: async ({ page, signal }) => {
      const params = { page }
      if (query) params.name = query
      if (statusFilter) params.status = statusFilter
      if (speciesFilter) params.species = speciesFilter
      const { data, error } = await fetchRickMorty(params, { signal })
      if (data?.results) return { items: data.results, total: data.info?.count }
      // A 404 only means nothing matched; the empty state says so.
      return /404/.test(error) ? { items: [], total: 0 } : { error: error || 'No answer' }
    },
  })
  const { items: characters } = feed

  // Search-as-you-type: fire once the text settles for 400ms. Enter does not wait.
  const debouncedSearch = useDebouncedValue(search, 400)
  useEffect(() => { setQuery(debouncedSearch.trim()) }, [debouncedSearch])

  // Whoever is on the page can step through the portal next.
  const next = () => setGuest((now) => {
    const others = characters.filter((c) => c.id !== now?.id)
    return others[Math.floor(Math.random() * others.length)] || now
  })
  useEffect(() => { if (characters.length) setGuest((now) => now || characters[Math.floor(Math.random() * characters.length)]) }, [characters])
  const clear = () => { setSearch(''); setQuery(''); setStatusFilter(''); setSpeciesFilter('') }

  return (
    <div className="space-y-8">
      {(guest || !feed.error) && (
        <Stage label="The portal" className="bg-[radial-gradient(60%_90%_at_24%_50%,#0f3a1f,transparent_75%)]">
          <div className="grid items-center gap-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="flex justify-center p-8 pb-4 sm:p-12 lg:min-h-[30rem]"><Portal character={guest} className="w-[min(100%,24rem)]" /></div>
            <div className="p-6 pt-2 sm:p-10 lg:min-h-[27rem] lg:pl-0">
              {guest ? (
                <Words character={guest}>
                  <Button variant="primary" className="min-h-[48px] !rounded-full !px-6 !font-semibold" onClick={next} disabled={characters.length < 2}>Who is next</Button>
                </Words>
              ) : <div role="status" aria-label="Loading" className="space-y-4"><Bone className="h-10 w-3/4" /><Bone className="h-6 w-1/2" /><Bone className="h-32 w-full" /></div>}
            </div>
          </div>
        </Stage>
      )}

      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_13rem]">
          <SearchField value={search} onChange={setSearch} onSubmit={(v) => setQuery(v.trim())} label="Search by name" placeholder="Birdperson" />
          <Select
            placeholder="Any species" aria-label="Species"
            allowClear size="large" className="!h-14"
            value={speciesFilter || undefined}
            onChange={v => setSpeciesFilter(v || '')}
            options={SPECIES}
          />
        </div>
        <FilterChips label="Alive or not" options={STATUSES} value={statusFilter} onChange={setStatusFilter} />
      </div>

      <AutoLoad
        feed={feed} unit={['character', 'characters']} first={12}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
        skeleton={<><Bone className="aspect-square w-full !rounded-none" /><div className="space-y-2 p-4"><Bone className="h-5 w-3/4" /><Bone className="h-4 w-1/2" /></div></>}
        empty={<Notice title="Nobody like that in this universe" action="Show everyone" onAction={clear}>Try a shorter name or any species.</Notice>}
      >
        {characters.map(c => (
          <Tile key={c.id} onClick={() => setSelected(c)}>
            <span className="block overflow-hidden"><Avatar src={c.image} name={c.name} className="w-full transition-transform duration-500 ease-out group-hover:scale-105" lazy /></span>
            <span className="block p-4">
              <span className="block break-words text-[1.0625rem] font-semibold leading-snug text-ink-1">{c.name}</span>
              <span className="mt-1.5 flex items-center gap-2 text-[0.9375rem] leading-snug text-ink-2"><i aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: STATUS_DOT[c.status] || STATUS_DOT.unknown }} />{c.type || c.species}, {lifeOf(c)}</span>
            </span>
          </Tile>
        ))}
      </AutoLoad>

      {selected && (
        <Dialog label={selected.name} onClose={() => setSelected(null)} picture={<div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle,#0f3a1f,transparent_75%)] p-6"><Portal character={selected} className="w-[min(70vw,26rem)] max-w-full" /></div>}>
          <Words character={selected} />
        </Dialog>
      )}
    </div>
  )
}

export default RickMorty
