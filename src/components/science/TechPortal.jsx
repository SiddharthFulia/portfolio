// TechPortal: NASA inventions that companies can license, from the
// TechTransfer catalogue. The answer holds every match; the cards come in while
// scrolling. A click shows the picture and the whole text.

import { useState, useEffect, useMemo } from 'react'
import { fetchTechTransfer } from '../../api/nasa'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { AutoLoad, Bone, Button, useAutoLoad, useReveal } from '../ui'
import { ModuleHero, FilterChips, SearchField, Notice, Dialog, dialogTitle, dialogPicture } from './ModuleShell'

const QUICK_TERMS = ['engine', 'solar', 'propulsion', 'material', 'sensor', 'robot', 'thermal', 'optical']
const upper = (s) => s[0].toUpperCase() + s.slice(1)
// How the catalogue shortens NASA's centres
const CENTERS = {
  ARC: 'Ames Research Center', AFRC: 'Armstrong Flight Research Center', GRC: 'Glenn Research Center', GSFC: 'Goddard Space Flight Center',
  HQ: 'headquarters', JPL: 'the Jet Propulsion Laboratory', JSC: 'Johnson Space Center', KSC: 'Kennedy Space Center',
  LARC: 'Langley Research Center', MSFC: 'Marshall Space Flight Center', SSC: 'Stennis Space Center',
}

// technology.nasa.gov sends each patent as a bare array and wraps the matched
// words in <span class="highlight">.
const stripTags = (s = '') => s.replace(/<[^>]+>/g, '').trim()
const parsePatent = (p, i) => ({
  key: `${p[1] || ''}-${i}`,
  id: p[1] || '',
  title: stripTags(p[2]) || 'NASA-developed technology',
  desc: stripTags(p[3]),
  category: stripTags(p[5]),
  center: p[9] || '',
  image: p[10] || '',
  url: p[1] ? `https://technology.nasa.gov/patent/${encodeURIComponent(p[1])}` : '',
})

/* ── The picture of an invention; its number where there is none ── */
const Picture = ({ patent, className = '' }) => {
  const [bad, setBad] = useState(false)
  return patent.image && !bad ? (
    <img src={patent.image} alt="" loading="lazy" decoding="async" onError={() => setBad(true)} className={`h-full w-full object-cover ${className}`} />
  ) : (
    <span className="flex h-full w-full items-center justify-center bg-surface-2 p-6 text-center text-xl font-semibold tracking-tight text-ink-2">{patent.category || patent.id}</span>
  )
}

const DetailModal = ({ patent, onClose }) => {
  const { id: patentId, category, title, desc, center, url, image } = patent
  return (
    <Dialog label={title} onClose={onClose} picture={image && <img src={image} alt="" className={`${dialogPicture} lg:p-6`} onError={(e) => { e.currentTarget.style.display = 'none' }} />}>
      <h2 className={dialogTitle}>{title}</h2>
      <p className="text-body text-ink-2">{[category, center && `made at ${CENTERS[center.toUpperCase()] || `NASA ${center}`}`, patentId].filter(Boolean).join(' · ')}</p>
      {url && <Button variant="primary" className="min-h-[48px] !rounded-full !px-6 !font-semibold" href={url} target="_blank" rel="noopener noreferrer">View the patent</Button>}
      {desc && <p className="whitespace-pre-line text-body leading-[1.7] text-ink-1">{desc}</p>}
    </Dialog>
  )
}

const TechPortal = () => {
  const [query, setQuery] = useState('engine')
  const [asked, setAsked] = useState('engine')
  const [selectedPatent, setSelectedPatent] = useState(null)

  const feed = useAutoLoad({
    key: asked, id: (p) => p.key,
    load: async ({ signal }) => {
      const { data, error } = await fetchTechTransfer({ q: asked }, { signal })
      return data?.results ? { items: data.results.map(parsePatent), done: true, meta: { updated: new Date() } } : { error: error || 'No answer' }
    },
  })
  const patents = feed.items
  const loading = feed.busy
  const shown = useReveal(patents, { key: feed.key, step: 12, from: feed })

  // Searches while typing; Enter and the quick terms do not wait.
  const ask = (q) => setAsked(q.trim() || 'engine')
  const typed = useDebouncedValue(query, 500)
  useEffect(() => { ask(typed) }, [typed])
  const onQuick = (q) => { setQuery(q); ask(q) }

  const fields = useMemo(() => new Set(patents.map((p) => p.category).filter(Boolean)).size, [patents])

  return (
    <div className="space-y-8">
      <ModuleHero
        title="Tech *portal*"
        subtitle="Things NASA invented for space and now lets companies build. Search them by what they are for."
        live={false}
        loading={loading && !patents.length}
        facts={[
          { label: patents.length === 1 ? 'invention found' : 'inventions found', value: feed.error ? null : patents.length },
          { label: fields === 1 ? 'field' : 'fields', value: feed.error ? null : fields },
        ]}
      />

      <div className="space-y-4">
        <SearchField value={query} onChange={setQuery} onSubmit={ask} label="Search NASA tech portal" placeholder="Engine, solar, propulsion, sensor" />
        <FilterChips
          label="Suggested searches"
          options={QUICK_TERMS.map(t => ({ key: t, label: upper(t) }))}
          value={query.toLowerCase()}
          onChange={onQuick}
        />
      </div>

      <AutoLoad
        feed={shown} unit={['patent', 'patents']} first={6} className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3"
        skeleton={<div className="space-y-3"><Bone className="aspect-[3/2] w-full !rounded-2xl" /><Bone className="h-5 w-4/5" /><Bone className="h-4 w-full" /></div>}
        empty={<Notice title={`No invention found for "${asked}"`}>Try a broader word, or one of the suggestions.</Notice>}
      >
        {shown.items.map((patent) => (
          <button key={patent.key} type="button" onClick={() => setSelectedPatent(patent)} className="group block w-full min-w-0 self-start rounded-2xl text-left">
            <span className="relative block aspect-[3/2] overflow-hidden rounded-2xl bg-surface-2"><Picture patent={patent} className="transition-transform duration-500 ease-out group-hover:scale-[1.04]" /></span>
            {patent.category && <span className="mt-4 block text-sm text-ink-2">{patent.category}</span>}
            <span className="mt-1 line-clamp-3 text-[1.1875rem] font-semibold leading-snug tracking-tight text-ink-1">{patent.title}</span>
            {patent.desc && <span className="mt-2 line-clamp-2 text-body text-ink-2">{patent.desc}</span>}
          </button>
        ))}
      </AutoLoad>

      {selectedPatent && <DetailModal patent={selectedPatent} onClose={() => setSelectedPatent(null)} />}
    </div>
  )
}

export default TechPortal
