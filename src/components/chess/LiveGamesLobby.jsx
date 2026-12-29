// Online tab: start a match with a friend, or join somebody who is waiting.
// The list is fetched once when it opens and on Refresh, never polled.

import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, UserPlus } from 'lucide-react'
import { Button } from '../ui'
import MiniBoard from './MiniBoard'
import TimeControlPicker, { TIME_CONTROLS } from './TimeControl'
import { positionsOf } from '../../lib/chessTrack'
import FAMOUS, { famousMoves } from '../../lib/famousGames'
import { chessListLiveMatches } from '../../api/ai'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

const tcLabel = (id) => {
  const t = TIME_CONTROLS.find(x => x.id === id)
  return t?.baseMs ? `${t.label}, ${t.short}` : 'No clock'
}
const ago = (iso) => {
  const s = Math.floor((Date.now() - new Date(iso)) / 1000)
  if (!iso || s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return `${Math.floor(s / 86400)} days ago`
}

export default function LiveGamesLobby({ onCreate }) {
  const navigate = useNavigate()
  const [items, setItems] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [clock, setClock] = useState(TIME_CONTROLS.find(t => t.id === 'rapid100'))
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    const { data, error: err } = await chessListLiveMatches()
    setLoading(false)
    if (err) setError(err)
    setItems(Array.isArray(data?.items) ? data.items : [])
  }, [])
  useEffect(() => { load() }, [load])

  const create = async () => {
    setCreating(true); setCreateError(null)
    const err = await onCreate(clock)
    setCreating(false)
    if (err) setCreateError(err)
  }
  const film = useCallback(() => positionsOf({ mode: 'standard', moves: famousMoves('immortal') }), [])

  return (
    <div className="mx-auto mt-4 grid max-w-[1120px] items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-10">
      <section className="glass-card rounded-2xl p-5">
        <h2 className="text-[1.5rem] font-semibold leading-tight tracking-tight">Play a friend</h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">Pick a clock and send the link. No account needed. You play White.</p>
        <div className="mt-4"><TimeControlPicker value={clock} onChange={setClock} /></div>
        <Button variant="primary" block loading={creating} onClick={create} icon={<UserPlus size={17} />} className="mt-4 !min-h-[48px] !rounded-xl !text-[15px] !font-semibold">Set up the match</Button>
        {createError && <p role="alert" className="mt-2 text-[13px] text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]">{createError}</p>}
      </section>

      <section aria-labelledby="chess-waiting">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="chess-waiting" className="text-[1.15rem] font-semibold tracking-tight">Waiting for an opponent</h2>
          <Button variant="ghost" onClick={load} disabled={loading} icon={<RefreshCw size={15} className={loading ? 'animate-spin motion-reduce:animate-none' : ''} />} className="!min-h-[44px] !rounded-xl">Refresh</Button>
        </div>
        {error ? (
          <p role="alert" className="rounded-2xl border border-line p-6 text-[14px] text-ink-2">The list could not be loaded: {error}</p>
        ) : !items ? (
          <div className="h-[220px] rounded-2xl border border-line bg-surface-2/40" aria-label="Loading" />
        ) : !items.length ? (
          <div className="grid items-center gap-5 rounded-2xl border border-line p-5 sm:grid-cols-[220px_minmax(0,1fr)]">
            <MiniBoard fen={START} load={film} tail={16} play />
            <div>
              <p className="text-[16px] font-semibold text-ink-1">Nobody is waiting right now</p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">Set up a match and it shows up here for everybody. Until then, this is {FAMOUS[1].name}, {FAMOUS[1].where}.</p>
            </div>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {items.map(m => (
              <li key={m.id} className="gb-rise flex items-center gap-3 rounded-2xl border border-line bg-surface-1/60 p-3 transition-colors hover:border-accent/60">
                <span className="w-[84px] shrink-0"><MiniBoard fen={m.fen || START} orientation="black" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-ink-1">{m.whiteName || 'Somebody'}</p>
                  <p className="text-[12.5px] text-ink-2">{tcLabel(m.timeControlId)}, {ago(m.createdAt)}</p>
                  <Button variant="tonal" onClick={() => navigate(`/chess/m/${m.id}`)} className="mt-2 !min-h-[44px] !rounded-xl !px-5 !font-semibold">Join</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
