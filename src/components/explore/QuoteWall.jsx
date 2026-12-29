// Quote Wall — masonry of inspiring quotes: ZenQuotes first, then the paged
// collection of DummyJSON (the server picks the source by page).
//
// Quotes have no stable id, so "quote|author" is one, also for duplicates.
// ZenQuotes 429s aggressively (~5 req / 30s per IP): the pages keep a distance.

import { useMemo, useState } from 'react'
import { Input, Tooltip, message } from 'antd'
import { HeartOutlined, HeartFilled, CopyOutlined, SearchOutlined } from '@ant-design/icons'
import { AutoLoad, Bone, Button, useAutoLoad, useReveal } from '../ui'
import { Roll } from '../redesign/motion'
import { fetchQuotes } from '../../api/nasa'

const COLORS = [
  'from-cyan-500/10 to-blue-500/10 border-cyan-500/25',
  'from-purple-500/10 to-pink-500/10 border-purple-500/25',
  'from-amber-500/10 to-orange-500/10 border-amber-500/25',
  'from-emerald-500/10 to-teal-500/10 border-emerald-500/25',
  'from-rose-500/10 to-red-500/10 border-rose-500/25',
  'from-indigo-500/10 to-violet-500/10 border-indigo-500/25',
]

// localStorage key for favourites — survives page reloads.
const FAV_KEY = 'sf.quotes.favs'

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
    items: rows.map(q => ({ content: q.q || q.quote, author: q.a || q.author || 'Unknown' })).filter(q => q.content),
    done: !rows.length || (page > 1 && data.skip + rows.length >= data.total),
  }
}

const QuoteWall = () => {
  const feed = useAutoLoad({ key: 'wall', load: loadQuotes, id: sig, gap: 1500, endless: true })
  const quotes = feed.items
  const [search, setSearch] = useState('')
  const [showFavsOnly, setShowFavsOnly] = useState(false)
  const [favs, setFavs] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(FAV_KEY) || '[]')) }
    catch { return new Set() }
  })

  const persistFavs = (next) => {
    try { localStorage.setItem(FAV_KEY, JSON.stringify([...next])) } catch {}
  }

  const toggleFav = (q) => {
    const key = sig(q)
    setFavs(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key); else next.add(key)
      persistFavs(next)
      return next
    })
  }

  const copyQuote = async (q) => {
    const text = `"${q.content}" — ${q.author}`
    try {
      await navigator.clipboard.writeText(text)
      message.success('Copied to clipboard')
    } catch {
      message.error('Could not copy')
    }
  }

  // Favourites come from storage, not from the batch on screen: a saved
  // quote is rarely in today's batch.
  const filtered = useMemo(() => {
    const all = showFavsOnly ? [...favs].map(unsig) : quotes
    const q = search.toLowerCase()
    return q ? all.filter(x => x.content.toLowerCase().includes(q) || x.author.toLowerCase().includes(q)) : all
  }, [showFavsOnly, favs, quotes, search])
  const saved = useReveal(filtered, { key: search, step: 60 })
  const rows = showFavsOnly ? saved.items : filtered

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Filter by keyword or author..."
          prefix={<SearchOutlined className="text-ink-3" />}
          allowClear size="large"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1"
        />
        <Button
          variant={showFavsOnly ? 'primary' : 'secondary'}
          icon={showFavsOnly ? <HeartFilled /> : <HeartOutlined />}
          onClick={() => setShowFavsOnly(v => !v)}
        >
          {showFavsOnly ? 'Show all' : `Favs (${favs.size})`}
        </Button>
      </div>
      <p className="text-xs text-ink-3 -mt-3">
        Filter by any word in the quote or the author's name. Favourites persist in this browser only.
      </p>

      {/* Counter */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
        <span className="text-ink-3">
          <Roll quiet value={filtered.length} /> of {showFavsOnly ? favs.size : quotes.length} quotes
          {favs.size > 0 && ` · ${favs.size} favourited`}
        </span>
      </div>

      {/* Content */}
      <AutoLoad
        key={showFavsOnly ? 'favs' : 'wall'} feed={showFavsOnly ? saved : feed} rows={rows}
        layout="masonry" className="gap-4 [--cols:1] sm:[--cols:2] lg:[--cols:3]"
        unit={['quote', 'quotes']} first={9}
        skeleton={
          <div className="space-y-3 p-5">
            <Bone className="h-5 w-6" />
            <div className="space-y-2"><Bone className="h-3 w-full" /><Bone className="h-3 w-11/12" /><Bone className="h-3 w-2/3" /></div>
            <Bone className="h-3 w-1/3" />
          </div>
        }
        empty={
          <div className="rounded-xl border border-white/5 bg-ink-1/[0.02] p-10 text-center">
            <p className="text-ink-2 text-sm">
              {showFavsOnly && !favs.size ? 'No favourites yet. Tap the heart on any quote to save it.' :
               search ? 'No quotes match that filter.' : 'No quotes returned.'}
            </p>
          </div>
        }
      >
          {rows.map((q, i) => {
            const key = sig(q)
            const isFav = favs.has(key)
            return (
              <div key={key}
                className={`rounded-xl border bg-gradient-to-br p-5 transition-colors hover:border-white/20 ${COLORS[i % COLORS.length]}`}>
                <svg className="w-6 h-6 text-ink-3 mb-2" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path d="M4.583 17.321C3.553 16.227 3 15 3 13.011c0-3.5 2.457-6.637 6.03-8.188l.893 1.378c-3.335 1.804-3.987 4.145-4.247 5.621.537-.278 1.24-.375 1.929-.311C9.591 11.69 11 13.17 11 15c0 1.93-1.57 3.5-3.5 3.5-1.073 0-2.099-.49-2.917-1.179zM14.583 17.321C13.553 16.227 13 15 13 13.011c0-3.5 2.457-6.637 6.03-8.188l.893 1.378c-3.335 1.804-3.987 4.145-4.247 5.621.537-.278 1.24-.375 1.929-.311C19.591 11.69 21 13.17 21 15c0 1.93-1.57 3.5-3.5 3.5-1.073 0-2.099-.49-2.917-1.179z" />
                </svg>
                <p className="text-ink-1 text-sm leading-relaxed mb-3">{q.content}</p>
                <div className="flex items-center justify-between">
                  <span className="text-ink-2 text-xs font-medium">— {q.author}</span>
                  <div className="flex items-center gap-1">
                    <Tooltip title="Copy">
                      <button onClick={() => copyQuote(q)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-ink-3 hover:opacity-80 hover:bg-white/5 transition-colors"
                        aria-label="Copy quote">
                        <CopyOutlined />
                      </button>
                    </Tooltip>
                    <Tooltip title={isFav ? 'Unfavourite' : 'Favourite'}>
                      <button onClick={() => toggleFav(q)}
                        className={`w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/5 transition-colors ${
                          isFav ? 'tone-rose' : 'text-ink-3 hover:opacity-80'
                        }`}
                        aria-label={isFav ? 'Remove favourite' : 'Add favourite'}>
                        {isFav ? <HeartFilled className="mo-pop" /> : <HeartOutlined />}
                      </button>
                    </Tooltip>
                  </div>
                </div>
              </div>
            )
          })}
      </AutoLoad>
    </div>
  )
}

export default QuoteWall
