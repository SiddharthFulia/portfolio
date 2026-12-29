// The opening book: search 3,700 openings by name or ECO code, open one and
// watch it being played on a small board.
//
// Nothing is fetched until the book is opened. Then, one step at a time:
//   1. the list, 40 openings a page
//   2. the full record of the opening that is opened (moves, position)
//   3. what masters played next, from the Lichess explorer. This is the only
//      part that needs a service outside our own server, so it has a switch.

import { useCallback, useEffect, useState } from 'react'
import { Switch } from 'antd'
import { BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Search } from 'lucide-react'
import { Button } from '../ui'
import MiniBoard from './MiniBoard'
import { renderPairs } from './OpeningHeading'
import { positionsOf, sanToUci } from '../../lib/chessTrack'
import { chessListOpenings, chessGetOpening, lichessMasters } from '../../api/ai'

const PAGE = 40

function useDebounced(value, delay) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return v
}

function CopyButton({ text, children }) {
  const [state, setState] = useState(null)
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('Copied') } catch { setState('Copying is blocked here') }
    setTimeout(() => setState(null), 1600)
  }
  return <Button variant="ghost" onClick={copy} icon={state === 'Copied' ? <Check size={15} /> : <Copy size={15} />} className="!min-h-[44px] !rounded-xl">{state || children}</Button>
}

const total = (m) => (m.white || 0) + (m.draws || 0) + (m.black || 0)

// White wins, draws, black wins, as one bar.
function Score({ move }) {
  const all = total(move) || 1
  const share = [move.white, move.draws, move.black].map(n => Math.round(((n || 0) / all) * 100))
  return (
    <span className="flex h-3 overflow-hidden rounded-full border border-line-strong" role="img"
      aria-label={`White won ${share[0]} percent, ${share[1]} percent draws, Black won ${share[2]} percent`}
      title={`White ${share[0]}%, draws ${share[1]}%, Black ${share[2]}%`}>
      <i className="bg-[#f4ead7]" style={{ width: `${share[0]}%` }} />
      <i className="bg-[#9a8f86]" style={{ width: `${share[1]}%` }} />
      <i className="flex-1 bg-[#2b211b]" />
    </span>
  )
}

function Detail({ row, showMasters }) {
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState(null)
  const [masters, setMasters] = useState(null)       // { moves, … } or { error }

  useEffect(() => {
    let gone = false
    chessGetOpening(row.slug).then(({ data, error: err }) => {
      if (gone) return
      if (err) setError(err)
      else setDetail(data)
    })
    return () => { gone = true }
  }, [row.slug])
  useEffect(() => {
    if (!showMasters || masters || !detail?.fen) return
    let gone = false
    lichessMasters(detail.fen, { moves: 5 }).then(({ data, error: err, status }) => {
      if (!gone) setMasters(err ? { error: status === 429 ? 'Lichess is busy. Open this again in a moment.' : 'Lichess did not answer.' } : data || { moves: [] })
    })
    return () => { gone = true }
  }, [showMasters, masters, detail])

  const film = useCallback(() => positionsOf({ mode: 'standard', moves: sanToUci(detail?.moves || []) }), [detail])
  if (error) return <p role="alert" className="px-4 pb-5 text-[13.5px] text-ink-2">This opening could not be loaded: {error}</p>
  if (!detail) return <div className="h-[220px]" aria-label="Loading the opening" />
  return (
    <div className="gb-rise grid gap-5 px-4 pb-5 pt-1 sm:grid-cols-[220px_minmax(0,1fr)]">
      <MiniBoard fen={detail.fen} load={film} tail={40} play />
      <div className="min-w-0">
        <p className="text-[14px] leading-relaxed text-ink-1">{renderPairs(detail.moves)}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <CopyButton text={detail.pgn || renderPairs(detail.moves)}>Copy the moves</CopyButton>
          <CopyButton text={detail.fen}>Copy the position</CopyButton>
        </div>
        {showMasters && (
          <div className="mt-5">
            <p className="text-[13px] font-semibold text-ink-1">What masters play next</p>
            {!masters ? <p className="mt-2 text-[13px] text-ink-2">Asking Lichess</p>
              : masters.error ? <p className="mt-2 text-[13px] text-ink-2">{masters.error}</p>
              : !masters.moves?.length ? <p className="mt-2 text-[13px] text-ink-2">No master games from here.</p>
              : (
                <ul className="mt-2 space-y-2">
                  {masters.moves.slice(0, 5).map(m => (
                    <li key={m.uci} className="grid grid-cols-[3.4rem_minmax(0,1fr)_4.6rem] items-center gap-3">
                      <span className="text-[14px] font-semibold text-ink-1">{m.san}</span>
                      <Score move={m} />
                      <span className="text-right text-[12.5px] tabular-nums text-ink-2">{total(m).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function OpeningExplorer({ defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  const [data, setData] = useState(null)             // { items, total }
  const [error, setError] = useState(null)
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const q = useDebounced(query.trim(), 300)
  const [picked, setPicked] = useState(null)
  const [showMasters, setShowMasters] = useState(true)

  useEffect(() => {
    if (!open) return
    let gone = false
    setError(null); setPicked(null)
    chessListOpenings({ page, limit: PAGE, q }).then(({ data: d, error: err }) => {
      if (gone) return
      if (err) setError(err)
      else setData({ items: Array.isArray(d?.items) ? d.items : [], total: d?.total || 0 })
    })
    return () => { gone = true }
  }, [open, page, q])

  return (
    <section className="glass-card mt-4 overflow-hidden rounded-2xl" aria-labelledby="chess-openings">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="flex min-h-[72px] w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-2/40">
        <BookOpen size={20} aria-hidden className="shrink-0 text-accent" />
        <span className="min-w-0">
          <span id="chess-openings" role="heading" aria-level={2} className="block text-lg font-semibold leading-tight tracking-tight">The opening book</span>
          <span className="mt-0.5 block text-[13px] text-ink-2">More than 3,700 named openings, each one played out on a board.</span>
        </span>
        <ChevronDown size={18} aria-hidden className={`ml-auto shrink-0 text-ink-2 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="gb-rise border-t border-line">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
            <label className="relative w-full sm:w-80">
              <Search size={16} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-2" />
              <input type="search" value={query} onChange={e => { setQuery(e.target.value); setPage(1) }}
                placeholder="Najdorf, B90, Catalan" aria-label="Find an opening by name or code"
                className="h-11 w-full rounded-xl border border-line bg-surface-elevated pl-9 pr-3 text-[14px] text-ink-1 placeholder:text-ink-2 focus:border-accent/60 focus:outline-none" />
            </label>
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[13px] text-ink-2">
              <Switch size="small" checked={showMasters} onChange={setShowMasters} aria-label="Show what masters play next" />
              Show what masters play next
            </label>
            {data && !error && <p className="text-[13px] text-ink-2 sm:ml-auto" role="status">{data.total.toLocaleString()} {data.total === 1 ? 'opening' : 'openings'}</p>}
          </div>

          {error ? <p role="alert" className="px-5 pb-6 text-[14px] text-ink-2">The book could not be opened: {error}</p>
            : !data ? <div className="h-[420px]" aria-label="Loading the openings" />
            : !data.items.length ? <p className="px-5 pb-8 text-[14px] text-ink-2">{q ? 'No opening with that name or code.' : 'The book is empty on this server.'}</p>
            : (
              <ul className="border-t border-line md:columns-2 md:gap-0">
                {data.items.map(row => {
                  const on = picked === row.slug
                  return (
                    <li key={row.slug} className={`break-inside-avoid border-b border-line/70 ${on ? 'bg-surface-2/30 md:[column-span:all]' : ''}`}>
                      <button type="button" onClick={() => setPicked(on ? null : row.slug)} aria-expanded={on}
                        className="flex min-h-[44px] w-full items-center gap-3 px-5 text-left transition-colors hover:bg-surface-2/50">
                        <span className="w-9 shrink-0 font-mono text-[12.5px] font-semibold text-accent">{row.eco}</span>
                        <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink-1">{row.name}</span>
                        <span className="shrink-0 text-[12.5px] tabular-nums text-ink-2">{Math.ceil(row.plyCount / 2)} {row.plyCount > 2 ? 'moves' : 'move'}</span>
                      </button>
                      {on && <Detail row={row} showMasters={showMasters} />}
                    </li>
                  )
                })}
              </ul>
            )}
          {data?.total > PAGE && !error && (
            <nav aria-label="Pages of the book" className="flex items-center justify-center gap-3 px-4 py-4">
              <Button variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)} icon={<ChevronLeft size={16} />} className="!min-h-[44px] !rounded-xl">Back</Button>
              <span className="min-w-[7.5rem] text-center text-[13px] tabular-nums text-ink-2">Page {page} of {Math.ceil(data.total / PAGE)}</span>
              <Button variant="ghost" disabled={page * PAGE >= data.total} onClick={() => setPage(page + 1)} icon={<ChevronRight size={16} />} iconPlacement="end" className="!min-h-[44px] !rounded-xl">Next</Button>
            </nav>
          )}
        </div>
      )}
    </section>
  )
}
