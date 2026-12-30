// The OSINT Framework directory: over a thousand sources to look things up in.
// Loaded when the tab is opened, the list alone is 650 KB.
// scripts/sync-osint-catalog.js writes it.
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import catalog from '../../constants/osintCatalog.json'
import CategoryRail from '../redesign/ui/CategoryRail'
import { AutoLoad, Button, useReveal } from '../ui'
import { Facts, Notice, SearchField } from '../science/ModuleShell'
import { day, num } from './say'
import '../../styles/picked.css'

const PRICES = [{ key: 'all', label: 'All', whole: true }, { key: 'free', label: 'Free', hue: 'var(--cat-game)' }, { key: 'freemium', label: 'Partly free', hue: 'var(--cat-eng)' }, { key: 'paid', label: 'Paid', hue: 'var(--cat-ai)' }, { key: 'unknown', label: 'Not stated', hue: 'var(--text-3)' }]
const COST = { free: 'Free', freemium: 'Partly free', 'free/freemium': 'Partly free', paid: 'Paid' }
const priceOf = (a) => (/freemium/.test(a.pricing) ? 'freemium' : COST[a.pricing] ? a.pricing : 'unknown')
const ALL = catalog.categories.flatMap((c) => c.apis.map((a, i) => ({
  ...a, id: `${c.name}${i}`, shelf: c.name, price: priceOf(a), text: `${a.name} ${a.description} ${a.bestFor} ${c.name} ${a.categoryPath?.[1] || ''}`.toLowerCase(),
})))
const UNIT = ['source', 'sources']
const count = (list, by) => list.reduce((n, a) => { n[a[by]] = (n[a[by]] || 0) + 1; return n }, {})

function Source({ a }) {
  const traits = [COST[a.pricing], a.categoryPath?.[1], a.api && 'has an API', a.registration && 'needs an account', a.localInstall && 'runs on your computer', /^active$/i.test(a.opsec) && 'touches the target'].filter(Boolean)
  return (
    <li>
      <a href={a.url} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-5 py-5">
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold leading-snug text-ink-1 [overflow-wrap:anywhere]">{a.name}</span>
          {(a.description || a.bestFor) && <span className="mt-1 block max-w-2xl text-pretty text-body leading-relaxed text-ink-2">{a.description || a.bestFor}</span>}
          <span className="mt-1.5 block text-sm font-medium text-ink-1">{traits.join(' · ')}</span>
        </span>
        <ArrowUpRight aria-hidden size={20} className="mt-1 shrink-0 text-ink-2 transition-[transform,color] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink-1 motion-reduce:transition-none" />
      </a>
    </li>
  )
}

export default function Directory() {
  const [params, setParams] = useSearchParams()
  const wanted = params.get('shelf')
  const shelf = catalog.categories.some((c) => c.name === wanted) ? wanted : ''
  const setShelf = (name) => { const p = new URLSearchParams(params); if (name) p.set('shelf', name); else p.delete('shelf'); setParams(p, { replace: true }) }
  const [q, setQ] = useState('')
  const [price, setPrice] = useState('all')
  const words = q.trim().toLowerCase()

  const found = useMemo(() => { const parts = words.split(/\s+/).filter(Boolean); return parts.length ? ALL.filter((a) => parts.every((p) => a.text.includes(p))) : ALL }, [words])
  const inShelf = useMemo(() => (shelf ? found.filter((a) => a.shelf === shelf) : found), [found, shelf])
  const list = useMemo(() => (price === 'all' ? inShelf : inShelf.filter((a) => a.price === price)), [inShelf, price])
  const feed = useReveal(list, { key: `${words}|${price}|${shelf}`, step: 24 })

  const prices = useMemo(() => {
    const [now, total] = [count(inShelf, 'price'), count(shelf ? ALL.filter((a) => a.shelf === shelf) : ALL, 'price')]
    const sum = (n) => Object.values(n).reduce((a, b) => a + b, 0)
    return PRICES.map((p) => (p.whole ? { ...p, count: sum(now), total: sum(total) } : { ...p, count: now[p.key] || 0, total: total[p.key] || 0 })).filter((p) => p.whole || p.total)
  }, [inShelf, shelf])
  const shelves = useMemo(() => { const n = count(price === 'all' ? found : found.filter((a) => a.price === price), 'shelf'); return catalog.categories.map((c) => ({ name: c.name, n: n[c.name] || 0 })) }, [found, price])
  const s = catalog.stats
  const reset = () => { setQ(''); setPrice('all'); setShelf('') }
  return (
    <div className="space-y-8 sm:space-y-10">
      <Facts items={[{ label: 'sources', value: num(s.total) }, { label: 'subjects', value: num(s.categoriesCount) }, { label: 'free or partly free', value: `${Math.round(((s.free + s.freemium) / s.total) * 100)}%` }, { label: 'with an API', value: num(s.withApi) }]} />
      <div className="space-y-4">
        <SearchField value={q} onChange={setQ} label="Search the directory" placeholder="Name, purpose or subject" />
        <CategoryRail label="Price" unit={UNIT} options={prices} value={price} onChange={setPrice} />
        <label className="block lg:hidden"><span className="mb-2 block text-sm font-medium text-ink-2">Subject</span>
          <select className="osint-input" value={shelf} onChange={(e) => setShelf(e.target.value)}><option value="">All subjects</option>{shelves.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.n})</option>)}</select>
        </label>
      </div>
      <div className="grid gap-x-14 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav aria-label="Subject" data-lenis-prevent className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto overscroll-contain pr-2 scrollbar-thin lg:block">
          {[{ name: '', n: shelves.reduce((a, c) => a + c.n, 0) }, ...shelves].map((c) => (
            <Button key={c.name} variant="subtle" block aria-pressed={shelf === c.name} disabled={!c.n && shelf !== c.name} onClick={() => setShelf(c.name)} className={`osint-row picked-glass !min-h-[44px] !rounded-xl !px-3 !py-2 !text-left !text-body ${shelf === c.name ? '!font-semibold !text-ink-1' : ''}`}>
              <span className="flex w-full items-baseline justify-between gap-3"><span className="min-w-0">{c.name || 'All subjects'}</span><span className="tabular-nums">{num(c.n)}</span></span>
            </Button>
          ))}
        </nav>
        {list.length ? (
          <AutoLoad feed={feed} as="ul" how="row" unit={UNIT} className="rep-rows min-w-0">{feed.items.map((a) => <Source key={a.id} a={a} />)}</AutoLoad>
        ) : <Notice title="No source fits all of that" action="Show all sources" onAction={reset}>Take one word away, or choose another price or subject.</Notice>}
      </div>
      <p className="text-sm text-ink-2">From the <a href="https://osintframework.com" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center font-medium text-ink-1 underline underline-offset-4">OSINT Framework</a>, as of {day(catalog.generatedAt)}.</p>
    </div>
  )
}
