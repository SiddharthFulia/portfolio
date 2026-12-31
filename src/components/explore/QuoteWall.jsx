// Quotes: one large on the page that can be read aloud, its words lighting up as
// they are said, and a wall that goes on: ZenQuotes first, then the paged
// collection of DummyJSON (the server picks the source by page).
//
// Quotes have no stable id, so "quote|author" is one, also for duplicates.
// ZenQuotes 429s aggressively (~5 req / 30s per IP): the pages keep a distance.

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import useKind from '../../hooks/useKind'
import { AutoLoad, Bone, Button, useAutoLoad, useReveal } from '../ui'
import { FilterChips, Notice, SearchField, Stage, StageWait } from '../science/ModuleShell'
import { fetchQuotes } from '../../api/nasa'
import './explore.css'

// localStorage key for favourites — survives page reloads.
const FAV_KEY = 'sf.quotes.favs'
const VIEWS = ['all', 'saved']

const sig = (q) => `${q.content}|${q.author}`
const unsig = (key) => {
  const cut = key.lastIndexOf('|')
  return { content: key.slice(0, cut), author: key.slice(cut + 1) }
}

const loadQuotes = async ({ page, signal }) => {
  const { data, error } = await fetchQuotes({ page }, { signal })
  const rows = Array.isArray(data) ? data : data?.quotes // page 2+ is wrapped
  if (!Array.isArray(rows)) return { error: error || 'Upstream returned an unexpected shape' }
  return {
    items: rows.map(q => ({ content: (q.q || q.quote || '').trim(), author: q.a || q.author || 'Unknown' })).filter(q => q.content),
    done: !rows.length || (page > 1 && data.skip + rows.length >= data.total),
  }
}

const ICON = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
const Heart = ({ full }) => <svg {...ICON} fill={full ? 'currentColor' : 'none'} className={`h-5 w-5 ${full ? 'mo-pop' : ''}`}><path d="M12 20s-7.5-4.6-9.2-9A5.1 5.1 0 0 1 12 6.6 5.1 5.1 0 0 1 21.2 11c-1.7 4.4-9.2 9-9.2 9Z" /></svg>
const CopyIcon = ({ done }) => <svg {...ICON} className={`h-5 w-5 ${done ? 'mo-pop' : ''}`}>{done ? <path d="m5 13 4 4L19 7" /> : <><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5 15h-.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" /></>}</svg>

/** Copies, and says so for a moment: 'yes', 'no' or null. */
function useCopy(q) {
  const [copied, setCopied] = useState(null)
  useEffect(() => {
    if (!copied) return undefined
    const t = setTimeout(() => setCopied(null), 1800)
    return () => clearTimeout(t)
  }, [copied])
  const copy = () => navigator.clipboard.writeText(`"${q.content}" — ${q.author}`).then(() => setCopied('yes'), () => setCopied('no'))
  return [copied, copy]
}

/** The voice of the browser. `at` is the letter it has got to, -1 when silent. */
function useVoice(text) {
  const [at, setAt] = useState(-1)
  const stop = useRef(() => {})
  useEffect(() => () => stop.current(), [text])
  const say = () => {
    const words = new SpeechSynthesisUtterance(text)
    words.lang = 'en-US'
    words.rate = 0.9
    let clock = null
    const end = () => { clearInterval(clock); setAt(-1) }
    stop.current = () => { words.onend = words.onerror = words.onboundary = words.onstart = null; window.speechSynthesis.cancel(); end() }
    // Not every voice tells which word it is at: until one does, go by time.
    words.onstart = () => { const from = performance.now(); clock = setInterval(() => setAt(Math.floor((performance.now() - from) / 72)), 120) }
    words.onboundary = (e) => { if (e.name === 'sentence') return; clearInterval(clock); setAt(e.charIndex) }
    words.onend = words.onerror = end
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(words)
    setAt(0)
  }
  return [at, say, () => stop.current()]
}

const sizeOf = (n) => (n < 40 ? 'text-[3.25rem] sm:text-[5rem] lg:text-[7rem]' : n < 70 ? 'text-[2.5rem] sm:text-[4rem] lg:text-[5rem]' : n < 140 ? 'text-[2.125rem] sm:text-[3.25rem] lg:text-[4rem]' : n < 240 ? 'text-[1.75rem] sm:text-[2.5rem] lg:text-[3rem]' : 'text-[1.5rem] sm:text-[2rem] lg:text-[2.25rem]')

function Spoken({ q, kept, onKeep, onNext }) {
  const [at, say, hush] = useVoice(q.content)
  const [copied, copy] = useCopy(q)
  const words = useMemo(() => [...q.content.matchAll(/\S+/g)].map((m) => ({ text: m[0], from: m.index })), [q.content])
  const speaking = at >= 0
  const round = 'min-h-[52px] !rounded-full !px-6 !text-base'
  return (
    <Stage label="One quote" className="!bg-[#120b08] bg-[radial-gradient(90%_110%_at_12%_0%,rgb(190_96_32/0.42),transparent_62%),radial-gradient(70%_90%_at_100%_100%,rgb(150_40_80/0.35),transparent_65%)]">
      <div className="flex min-h-[32rem] flex-col p-6 sm:p-10 lg:min-h-[35rem] lg:p-14">
        <figure className="my-auto">
          <blockquote key={q.content} className={`serif-accent max-w-[22em] break-words !leading-[1.08] text-ink-1 [text-wrap:balance] ${sizeOf(q.content.length)} ${speaking ? 'quote-said' : ''}`}>
            {words.map((word, i) => <span key={i}><span className="quote-word" data-said={at >= word.from || undefined} style={{ '--i': Math.min(i, 40) }}>{word.text}</span> </span>)}
          </blockquote>
          <figcaption className="mt-6 text-lg font-medium text-ink-2 sm:text-xl">{q.author}</figcaption>
        </figure>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button variant="primary" className={`${round} !px-7 !font-semibold`} onClick={onNext}>Another one</Button>
          <Button variant="secondary" aria-pressed={kept} aria-label={kept ? 'Remove from saved' : 'Save this quote'} className={`min-h-[52px] !w-[52px] !rounded-full !p-0 ${kept ? '!text-[#ff7a9a]' : ''}`} icon={<Heart full={kept} />} onClick={onKeep} />
          {'speechSynthesis' in window && <Button variant="secondary" className={round} onClick={speaking ? hush : say}>{speaking ? 'Stop' : 'Read it aloud'}</Button>}
          <Button variant="secondary" className={round} onClick={copy}><span aria-live="polite">{copied === 'yes' ? 'Copied' : copied === 'no' ? 'Copying is blocked' : 'Copy'}</span></Button>
        </div>
      </div>
    </Stage>
  )
}

// More than a thousand of these can be on the page: only new ones are drawn.
const Card = memo(function Card({ q, kept, onKeep, onOpen }) {
  const [copied, copy] = useCopy(q)
  const n = q.content.length
  const button = 'flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-ink-1/[0.07]'
  return (
    <figure className="rounded-card bg-surface-1 p-6 pb-3">
      <blockquote>
        <button type="button" onClick={() => onOpen(q)} title="Show it large" className={`serif-accent block min-h-[44px] w-full break-words text-left leading-[1.2] text-ink-1 transition-colors hover:text-accent ${n < 70 ? 'text-[2rem]' : n < 140 ? 'text-[1.625rem]' : 'text-[1.375rem]'}`}>{q.content}</button>
      </blockquote>
      <figcaption className="mt-4 flex items-center justify-between gap-2">
        <span className="min-w-0 break-words text-[0.9375rem] font-medium text-ink-2">{q.author}</span>
        <span className="-mr-2.5 flex shrink-0">
          <button type="button" onClick={copy} aria-label={copied === 'yes' ? 'Copied' : copied === 'no' ? 'Copying is blocked' : 'Copy quote'} className={`${button} ${copied === 'yes' ? 'text-accent' : 'text-ink-2'}`}><CopyIcon done={copied === 'yes'} /></button>
          <button type="button" onClick={() => onKeep(q)} aria-pressed={kept} aria-label={kept ? 'Remove favourite' : 'Add favourite'} className={`${button} ${kept ? 'text-rose-brand' : 'text-ink-2'}`}><Heart full={kept} /></button>
        </span>
      </figcaption>
    </figure>
  )
})

const QuoteWall = () => {
  const feed = useAutoLoad({ key: 'wall', load: loadQuotes, id: sig, gap: 1500 })
  const quotes = feed.items
  const [search, setSearch] = useState('')
  const [view, setView] = useKind(VIEWS)
  const [turn, setTurn] = useState(0)
  const [picked, setPicked] = useState(null)
  const top = useRef(null)
  const [favs, setFavs] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(FAV_KEY) || '[]')) }
    catch { return new Set() }
  })
  const showFavsOnly = view === 'saved'

  const toggleFav = useCallback((q) => {
    const key = sig(q)
    setFavs(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key); else next.add(key)
      try { localStorage.setItem(FAV_KEY, JSON.stringify([...next])) } catch {}
      return next
    })
  }, [])

  // Favourites come from storage, not from the batch on screen: a saved
  // quote is rarely in today's batch.
  const filtered = useMemo(() => {
    const all = showFavsOnly ? [...favs].map(unsig) : quotes
    const q = search.trim().toLowerCase()
    return q ? all.filter(x => x.content.toLowerCase().includes(q) || x.author.toLowerCase().includes(q)) : all
  }, [showFavsOnly, favs, quotes, search])
  const saved = useReveal(filtered, { key: search, step: 60 })
  const rows = showFavsOnly ? saved.items : filtered

  const one = picked || quotes[turn % (quotes.length || 1)]
  const enlarge = useCallback((q) => {
    setPicked(q)
    top.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [])

  return (
    <div className="space-y-8">
      <div ref={top} className="scroll-mt-24">
        {one ? <Spoken q={one} kept={favs.has(sig(one))} onKeep={() => toggleFav(one)} onNext={() => { setPicked(null); setTurn(n => n + 1) }} />
          : feed.busy && <Stage label="One quote" className="min-h-[32rem] lg:min-h-[35rem]"><StageWait>Looking for the right words</StageWait></Stage>}
      </div>

      <div className="space-y-4">
        <SearchField value={search} onChange={setSearch} label="Search quotes" placeholder="A word or an author" />
        <FilterChips label="Which quotes" options={[{ key: 'all', label: 'All quotes' }, { key: 'saved', label: favs.size ? `Saved, ${favs.size}` : 'Saved' }]} value={view} onChange={setView} />
      </div>

      <AutoLoad
        key={view} feed={showFavsOnly ? saved : feed} rows={rows}
        layout="masonry" className="gap-4 [--cols:1] sm:[--cols:2] lg:[--cols:3]"
        unit={['quote', 'quotes']} first={9}
        skeleton={<div className="space-y-3 p-6"><Bone className="h-7 w-full" /><Bone className="h-7 w-2/3" /><Bone className="h-4 w-1/3" /></div>}
        empty={showFavsOnly && !favs.size
          ? <Notice title="Nothing saved yet" action="All quotes" onAction={() => setView('all')}>The heart on a quote puts it on this list.</Notice>
          : <Notice title={search ? `No quote with "${search}"` : 'No quotes came back'} action={search ? 'Clear the search' : undefined} onAction={() => setSearch('')} />}
      >
        {rows.map((q) => <Card key={sig(q)} q={q} kept={favs.has(sig(q))} onKeep={toggleFav} onOpen={enlarge} />)}
      </AutoLoad>
    </div>
  )
}

export default QuoteWall
