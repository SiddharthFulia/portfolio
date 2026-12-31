// Pokedex: one of them large, lit in the colour of its type, and all 386 below.
//
// Data source: pokeapi.co (via /api/proxy/pokemon* on sid-be). We fetch the
// list of a generation in one call and the details of one Pokemon when it is
// shown. Pictures come from the GitHub CDN of PokeAPI, which has no others.

import { useEffect, useMemo, useState } from 'react'
import useKind from '../../hooks/useKind'
import { AutoLoad, Bone, Button, OutsidePicture, useAutoLoad, useReveal } from '../ui'
import { Draw, Result, Roll } from '../redesign/motion'
import { Dialog, Facts, FilterChips, FriendlyError, Notice, SearchField, Stage } from '../science/ModuleShell'
import Tile from './Tile'
import { DrawnBall } from './drawn'
import { fetchPokemonList, fetchPokemonDetail } from '../../api/nasa'

const TYPE_COLORS = {
  normal: '#a8a878', fire: '#f08030', water: '#6890f0', grass: '#78c850',
  electric: '#f8d030', ice: '#98d8d8', fighting: '#c03028', poison: '#a040a0',
  ground: '#e0c068', flying: '#a890f0', psychic: '#f85888', bug: '#a8b820',
  rock: '#b8a038', ghost: '#705898', dragon: '#7038f8', dark: '#705848',
  steel: '#b8b8d0', fairy: '#ee99ac',
}
const ON_WHITE = ['fighting', 'poison', 'ghost', 'dragon', 'dark']
const STAT_LABELS = { hp: 'Health', attack: 'Attack', defense: 'Defense', 'special-attack': 'Special attack', 'special-defense': 'Special defense', speed: 'Speed' }
const LAST = 386

const spriteUrl = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
const numberOf = (id) => `#${String(id).padStart(3, '0')}`
const plain = (name) => name.replaceAll('-', ' ')

const GEN_MAP = { 'Gen 1': [1, 151], 'Gen 2': [152, 251], 'Gen 3': [252, LAST], 'All': [1, LAST] }
const GENS = Object.entries(GEN_MAP).map(([key, [start, end]]) => ({ key, label: key === 'All' ? 'All three' : key.replace('Gen', 'Generation'), count: end - start + 1 }))
const GEN_KEYS = Object.keys(GEN_MAP)

/** The details of one Pokemon: {} while they are on their way. */
const usePokemon = (id) => {
  const [answer, setAnswer] = useState({})
  const [tries, setTries] = useState(0)
  useEffect(() => {
    if (!id) return undefined
    let alive = true
    fetchPokemonDetail({ id }).then(({ data, error }) => alive && setAnswer({ id, data, error: data ? null : error || 'It did not load' }))
    return () => { alive = false }
  }, [id, tries])
  return answer.id === id ? { ...answer, retry: () => { setAnswer({}); setTries((n) => n + 1) } } : {}
}

function Art({ id, name, data, className = '' }) {
  const hue = TYPE_COLORS[data?.types?.[0]?.type.name] || '#8b93a7'
  return (
    <div className={`relative isolate flex items-center justify-center overflow-hidden ${className}`}>
      <span aria-hidden className="absolute inset-0 -z-10 transition-opacity duration-500" style={{ background: `radial-gradient(60% 62% at 50% 52%, color-mix(in srgb, ${hue} 62%, transparent), transparent 72%)`, opacity: data ? 1 : 0.35 }} />
      <span aria-hidden className="absolute left-5 top-4 -z-10 select-none text-[clamp(4.5rem,13vw,9.5rem)] font-semibold leading-none tracking-[-0.06em] text-white/[0.12] sm:left-7 sm:top-6">{numberOf(id)}</span>
      <Result on={id} how="silhouette">
        <OutsidePicture key={id} src={spriteUrl(id)} alt={plain(name)} width={475} height={475} className="aspect-square w-[min(74%,24rem)] object-contain drop-shadow-[0_24px_30px_rgb(0_0_0/0.45)]" fallback={<DrawnBall name={name} hue={hue} />} />
      </Result>
    </div>
  )
}

function Words({ id, name, data, error, retry, narrow, children }) {
  const hue = TYPE_COLORS[data?.types?.[0]?.type.name] || '#8b93a7'
  if (error) return <FriendlyError error={error} onRetry={retry} />
  return (
    <div className="min-w-0 space-y-6">
      <div>
        <p className="text-body tabular-nums text-ink-2">{numberOf(id)}</p>
        <h2 className="mt-1 break-words pr-10 text-[2.25rem] font-semibold capitalize leading-none tracking-[-0.03em] text-ink-1 sm:text-[2.75rem]">{plain(name)}</h2>
        <ul className="mt-4 flex min-h-[2rem] flex-wrap gap-2">
          {data?.types?.map(({ type }) => (
            <li key={type.name} className="rounded-lg px-3 py-1 text-[0.9375rem] font-semibold capitalize" style={{ background: TYPE_COLORS[type.name], color: ON_WHITE.includes(type.name) ? '#fff' : '#14110d' }}>{type.name}</li>
          ))}
        </ul>
      </div>
      <Facts
        loading={!data}
        className={narrow ? 'sm:[&>div]:px-3.5' : ''}
        items={[
          { label: 'tall', value: data ? `${(data.height / 10).toFixed(1)} m` : null },
          { label: 'heavy', value: data ? `${(data.weight / 10).toFixed(1)} kg` : null },
          { label: 'base XP', value: data?.base_experience ?? null },
        ]}
      />
      <Draw on={data?.id}>
        <dl className="grid gap-y-2.5">
          {(data?.stats || Object.keys(STAT_LABELS).map((k) => ({ stat: { name: k } }))).map(({ stat, base_stat }) => (
            <div key={stat.name} className="grid grid-cols-[7.5rem_2.25rem_minmax(0,1fr)] items-center gap-3 text-[0.9375rem]">
              <dt className="text-ink-2">{STAT_LABELS[stat.name] || plain(stat.name)}</dt>
              <dd className="text-right font-semibold tabular-nums text-ink-1">{base_stat == null ? '' : <Roll value={base_stat} />}</dd>
              <dd aria-hidden className="h-2 overflow-hidden rounded-full bg-ink-1/10">
                {base_stat != null && <span data-grow="x" className="block h-full origin-left rounded-full" style={{ width: `${Math.min(100, (base_stat / 180) * 100)}%`, background: `color-mix(in srgb, ${hue} 78%, rgb(var(--ink-1-c)))` }} />}
              </dd>
            </div>
          ))}
        </dl>
      </Draw>
      {data && <p className="text-body capitalize text-ink-2">{data.abilities?.map((a) => `${plain(a.ability.name)}${a.is_hidden ? ' (hidden)' : ''}`).join(', ')}</p>}
      {children}
    </div>
  )
}

const Step = ({ dir, onClick, disabled }) => (
  <Button variant="secondary" aria-label={dir < 0 ? 'The one before' : 'The next one'} disabled={disabled} onClick={onClick} className="!min-h-[48px] !w-12 !rounded-full !p-0">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="mx-auto h-5 w-5"><path d={dir < 0 ? 'm14 6-6 6 6 6' : 'm10 6 6 6-6 6'} /></svg>
  </Button>
)

const Pokedex = () => {
  const [lead, setLead] = useState(() => (Math.floor(Date.now() / 86_400_000) % LAST) + 1) // another one every day
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [gen, setGen] = useKind(GEN_KEYS)

  const feed = useAutoLoad({
    key: gen,
    load: async ({ signal }) => {
      const [start, end] = GEN_MAP[gen]
      const { data, error } = await fetchPokemonList({ limit: end - start + 1, offset: start - 1 }, { signal })
      return data?.results ? { items: data.results.map((p, i) => ({ ...p, id: start + i })), done: true } : { error: error || 'No answer' }
    },
  })
  const pokemon = feed.items
  const front = usePokemon(lead)
  const open = usePokemon(selected?.id)

  // Name / number only: filtering by type would need 386 detail calls.
  const filtered = useMemo(() => {
    let list = pokemon
    if (search) {
      const q = search.trim().toLowerCase()
      const num = q.replace(/^#?0*/, '') // cards read "#025"
      list = list.filter(p => p.name.includes(q) || String(p.id) === num)
    }
    return list
  }, [pokemon, search])
  const shown = useReveal(filtered, { key: `${feed.key}|${search}`, step: 48, from: feed })

  const move = (dir) => setLead((id) => ((id - 1 + dir + LAST) % LAST) + 1)
  const random = () => setLead((id) => { const n = Math.floor(Math.random() * (LAST - 1)) + 1; return n >= id ? n + 1 : n })
  const at = selected ? filtered.findIndex((p) => p.id === selected.id) : -1
  const name = front.data?.name || pokemon.find((p) => p.id === lead)?.name || ''

  return (
    <div className="space-y-8">
      <Stage label="One Pokemon">
        <div className="grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <Art id={lead} name={name} data={front.data} className="min-h-[19rem] sm:min-h-[26rem]" />
          <div className="flex items-center p-6 pt-2 sm:p-10 lg:pl-4">
            <div className="w-full">
              <Words id={lead} name={name} {...front}>
                <div className="flex flex-wrap items-center gap-3">
                  <Step dir={-1} onClick={() => move(-1)} />
                  <Step dir={1} onClick={() => move(1)} />
                  <Button variant="primary" className="min-h-[48px] !rounded-full !px-6 !font-semibold" onClick={random}>Surprise me</Button>
                </div>
              </Words>
            </div>
          </div>
        </div>
      </Stage>

      <div className="space-y-4">
        <SearchField value={search} onChange={setSearch} label="Search by name or number" placeholder="Pikachu, or 25" />
        <FilterChips label="Generation" unit={['Pokemon', 'Pokemon']} options={GENS} value={gen} onChange={setGen} />
      </div>

      <AutoLoad
        feed={shown} unit={['Pokemon', 'Pokemon']} first={24}
        className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6"
        skeleton={<div className="flex flex-col items-center gap-2 p-4"><Bone className="h-24 w-24 !rounded-full" /><Bone className="h-4 w-20 max-w-full" /></div>}
        empty={<Notice title={`No Pokemon called "${search}"`} action="Show all of them" onAction={() => { setSearch(''); setGen('All') }}>{gen === 'All' ? 'Only the first 386 are here.' : 'It may belong to another generation.'}</Notice>}
      >
        {shown.items.map(p => (
          <Tile key={p.id} onClick={() => setSelected(p)}>
            <span className="flex flex-col items-center px-2 pb-4 pt-3 text-center">
              <OutsidePicture src={spriteUrl(p.id)} width={112} height={112} loading="lazy" className="h-28 w-28 object-contain transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-110" fallback={<DrawnBall name={p.name} />} />
              <span className="mt-1 text-sm tabular-nums text-ink-3">{numberOf(p.id)}</span>
              <span className="max-w-full break-words text-body font-semibold capitalize leading-tight text-ink-1">{plain(p.name)}</span>
            </span>
          </Tile>
        ))}
      </AutoLoad>

      {selected && (
        <Dialog
          label={plain(selected.name)} onClose={() => setSelected(null)}
          picture={<Art id={selected.id} name={selected.name} data={open.data} className="h-full min-h-[16rem] w-full" />}
        >
          <Words id={selected.id} name={selected.name} narrow {...open}>
            {filtered.length > 1 && (
              <div className="flex gap-3">
                <Step dir={-1} disabled={at < 1} onClick={() => setSelected(filtered[at - 1])} />
                <Step dir={1} disabled={at < 0 || at >= filtered.length - 1} onClick={() => setSelected(filtered[at + 1])} />
              </div>
            )}
          </Words>
        </Dialog>
      )}
    </div>
  )
}

export default Pokedex
