// Saved games. Every game is a small board with its last position; point at it
// (or focus it) and it plays its last moves. Lists rows from /api/chess/games:
// the ones this browser saved, or everybody's while the vault is open.
//
// Rows from a bulk PGN upload share a `collection` and get their own heading
// that folds away. Refreshes when refreshKey changes (after a save).
//
// Props:
//   refreshKey   — bump to re-fetch
//   onLoad(row)  — called when user picks a row to restore on the board
//   onPlay()     — go to the board (empty state)

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Modal, message } from 'antd'
import { Chess } from 'chess.js'
import { ChevronDown, Pencil, RotateCcw, Search, Trash2 } from 'lucide-react'
import { AutoLoad, Bone, Button, useReveal } from '../ui'
import MiniBoard from './MiniBoard'
import { TIME_CONTROLS } from './TimeControl'
import { modeOf } from './variants'
import { positionsOf, sanToUci } from '../../lib/chessTrack'
import FAMOUS, { famousMoves } from '../../lib/famousGames'
import { keyStays } from '../../lib/browserKey'
import { plain } from '../../lib/plainError'
import { useVault } from '../../contexts/VaultContext'
import { chessListGames, chessUpdateGame, chessDeleteGame } from '../../api/ai'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const PAGE = 200         // the most the server sends at once

const ago = (iso) => {
  if (!iso) return ''
  const m = Math.floor((Date.now() - new Date(iso)) / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  if (m < 1440) return `${Math.floor(m / 60)} h ago`
  return new Date(iso).toLocaleDateString()
}

// Moves of a row: UCI where it was stored, else read from the PGN.
function filmOf(row) {
  const uci = (row.movesUci || '').split(/\s+/).filter(Boolean)
  if (uci.length) return positionsOf({ mode: row.variant, startFen: row.startFen, moves: uci })
  const g = new Chess()
  try { g.loadPgn(row.pgn || '') } catch { return [] }
  const from = g.getHeaders().FEN
  return from
    ? positionsOf({ mode: 'standard', startFen: from, moves: g.history({ verbose: true }).map(m => m.lan) })
    : positionsOf({ mode: 'standard', moves: sanToUci(g.history()) })
}

// Whose games the list holds, as the server says it, and that it can't take any just now.
const PAUSED = 'No game can be saved right now. Please try again in a few minutes.'
const whose = (scope) => (scope === 'everyone' ? 'The vault is open, so these are the games of everybody.'
  : scope !== 'browser' ? null
  : keyStays('chess') ? "Saved games belong to this browser: another device doesn't show them."
  : 'This browser keeps no data, so saved games leave this list with a reload.')

const RESULT = { '1-0': 'White won', '0-1': 'Black won', '1/2-1/2': 'Draw' }
// Old rows carry the engine's own name; everybody sees "the engine".
const opponent = (row) => (row.engineType === 'stockfish' ? `The engine${row.engineStrength ? ` (${row.engineStrength})` : ''}` : row.engineName)

function GameCard({ row, onLoad, onRenamed, onDelete, onError }) {
  const ref = useRef(null)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(row.name)
  const load = useCallback(() => filmOf(row), [row])
  const clock = TIME_CONTROLS.find(t => t.id === row.timeControl && t.baseMs)?.short
  const variant = row.variant && row.variant !== 'standard' ? modeOf(row.variant).name : null
  const rename = async () => {
    setEditing(false)
    const next = name.trim()
    if (!next || next === row.name) { setName(row.name); return }
    const { error } = await chessUpdateGame(row.id, { name: next })
    if (error) { onError(`Not renamed: ${error}`); setName(row.name) } else onRenamed()
  }
  return (
    <li ref={ref} className="group relative flex flex-col rounded-2xl border border-line bg-surface-1/60 p-2.5 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-accent/60 focus-within:border-accent/60">
      <button type="button" onClick={() => onLoad(row)} aria-label={`Open ${row.name}`} className="block w-full rounded-lg">
        <MiniBoard fen={row.fen || START} load={load} hoverRef={ref} orientation={row.side === 'black' ? 'black' : 'white'} />
      </button>
      <div className="flex min-w-0 flex-1 flex-col px-1 pb-0.5 pt-2.5">
        {editing ? (
          <input value={name} onChange={e => setName(e.target.value)} onBlur={rename} autoFocus aria-label="Name of the game" maxLength={80}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setName(row.name); setEditing(false) } }}
            className="h-9 w-full rounded-lg border border-accent/60 bg-surface-elevated px-2 text-[13.5px] text-ink-1 focus:outline-none" />
        ) : (
          <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink-1">{row.name}</p>
        )}
        <p className="mt-1 text-[12.5px] leading-snug text-ink-2">
          {[RESULT[row.result] || 'Not finished', `${Math.ceil((row.moveCount || 0) / 2)} moves`, variant, opponent(row), clock].filter(Boolean).join(', ')}
        </p>
        <div className="mt-auto flex items-center justify-between pt-1.5">
          <span className="text-[12px] text-ink-2">{ago(row.updatedAt)}</span>
          <span className="-mr-1 flex">
            <button type="button" onClick={() => setEditing(true)} aria-label={`Rename ${row.name}`} title="Rename" className="grid h-9 w-9 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink-1 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"><Pencil size={15} /></button>
            <button type="button" onClick={() => onDelete(row)} aria-label={`Delete ${row.name}`} title="Delete" className="grid h-9 w-9 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-[#e11d48]/15 hover:text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"><Trash2 size={15} /></button>
          </span>
        </div>
      </div>
    </li>
  )
}

const Heading = ({ name, count, open, onToggle, ...rest }) => (
  <li {...rest} className="col-span-full pt-4 first:pt-0">
    <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-h-[44px] w-full items-center gap-2 text-left">
      <ChevronDown size={16} aria-hidden className={`text-ink-2 transition-transform duration-200 ${open ? '' : '-rotate-90'}`} />
      <h3 className="text-[16px] font-semibold tracking-tight">{name}</h3>
      <span className="text-[13px] text-ink-2">{count} {count === 1 ? 'game' : 'games'}</span>
    </button>
  </li>
)

export default function SavedGames({ refreshKey, onLoad, onPlay }) {
  const { isUnlocked } = useVault()
  const [items, setItems] = useState(null)
  const [scope, setScope] = useState(null)
  const [paused, setPaused] = useState(false)
  const [error, setError] = useState(null)
  const [find, setFind] = useState('')
  const [modal, modalHolder] = Modal.useModal()
  const [toast, toastHolder] = message.useMessage()
  const countRef = useRef(null)
  const turn = useRef(0)
  const refetch = useCallback(async () => {
    const mine = ++turn.current
    // One PGN upload can hold a hundred games. All of them are asked for, so the
    // search and the headings are complete; the boards come while scrolling.
    const rows = new Map()
    for (;;) {
      const { data, error: err } = await chessListGames({ limit: PAGE, offset: rows.size })
      if (mine !== turn.current) return
      if (err) { setError(plain(err)); setItems([]); return }
      const had = rows.size
      for (const row of data?.items || []) rows.set(row.id, row)
      setScope(data?.scope ?? null)
      setPaused(data?.saving === false)
      if (rows.size === had || rows.size >= (data?.total ?? 0)) break
    }
    setError(null)
    setItems([...rows.values()])
  }, [])
  // The list is another one once the vault opens or closes.
  useEffect(() => { refetch() }, [refreshKey, refetch, isUnlocked])

  // Deleting can't be undone, so it asks first; Enter keeps the game.
  const remove = (row) => modal.confirm({
    title: `Delete "${row.name}"?`,
    content: `${Math.ceil((row.moveCount || 0) / 2)} moves, ${(RESULT[row.result] || 'not finished').toLowerCase()}. There is no way to get this game back.`,
    okText: 'Delete', okButtonProps: { danger: true, className: '!min-h-[44px]' }, cancelText: 'Keep it', cancelButtonProps: { className: '!min-h-[44px]' },
    centered: true, focusable: { autoFocusButton: 'cancel' },
    // Not awaited by the dialog: a server that wants the vault for this asks for
    // the password in a dialog of its own, which has to be on top.
    onOk: () => { erase(row) },
  })
  const erase = async (row) => {
    const { error: err } = await chessDeleteGame(row.id)
    if (err) toast.error(/unauthor|vault|401/i.test(err) ? 'Only the owner can delete games. Unlock the vault in Settings first.' : `Not deleted: ${err}`)
    await refetch()
    // The button that was pressed is gone, so the keyboard goes on from the top of the list.
    if (document.activeElement === document.body) countRef.current?.focus({ preventScroll: true })
  }

  const shelves = useMemo(() => {
    const map = new Map([['', []]])
    const q = find.trim().toLowerCase()
    for (const row of items || []) {
      if (q && !`${row.name} ${row.collection || ''}`.toLowerCase().includes(q)) continue
      const key = row.collection || ''
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(row)
    }
    return [...map].filter(([, rows]) => rows.length)
  }, [items, find])
  // One list of headings and games, in the order they are on the page.
  const [folded, setFolded] = useState(() => new Set())
  const fold = (name) => setFolded(was => { const now = new Set(was); if (!now.delete(name)) now.add(name); return now })
  const entries = useMemo(() => shelves.flatMap(([name, rows]) => [
    ...(name ? [{ name, count: rows.length }] : []),
    ...(folded.has(name) ? [] : rows.map(row => ({ row }))),
  ]), [shelves, folded])
  const shown = useReveal(entries, { key: find.trim().toLowerCase(), step: 25 })
  const film = useCallback(() => positionsOf({ mode: 'standard', moves: famousMoves('century') }), [])

  if (!items) {
    return (
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5" aria-label="Loading saved games">
        {Array.from({ length: 5 }, (_, i) => <li key={i} className="aspect-[1/1.35] rounded-2xl border border-line bg-surface-2/40" />)}
      </ul>
    )
  }
  if (error) {
    return (
      <div className="mt-6 rounded-2xl border border-line p-10 text-center">
        <p className="text-[15px] text-ink-1">The saved games could not be loaded.</p>
        <p className="mt-1 text-[13px] text-ink-2">{error}</p>
        <Button variant="secondary" icon={<RotateCcw size={15} />} onClick={refetch} className="mt-4 !min-h-[44px] !rounded-xl">Try again</Button>
      </div>
    )
  }
  if (!items.length) {
    return (
      <section className="mx-auto mt-6 grid max-w-[980px] items-center gap-8 md:grid-cols-2">
        <div className="mx-auto w-full max-w-[400px] rounded-2xl border border-line-strong p-2">
          <MiniBoard fen={START} load={film} tail={18} play orientation="black" />
          <p className="px-1 pb-0.5 pt-2 text-[12.5px] text-ink-2">{FAMOUS[2].name}, {FAMOUS[2].where}.</p>
        </div>
        <div>
          <h2 className="text-h2">Keep the games worth keeping</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">Press Save during a game or after it. It shows up here as a small board that plays its last moves when you point at it.</p>
          {whose(scope) && <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{whose(scope)}</p>}
          {paused && <p className="mt-2 text-[14px] leading-relaxed text-ink-1">{PAUSED}</p>}
          <Button variant="primary" onClick={onPlay} className="mt-5 !min-h-[44px] !rounded-xl !px-5 !font-semibold">Play a game</Button>
        </div>
      </section>
    )
  }
  return (
    <div className="mt-2 space-y-8">
      {modalHolder}{toastHolder}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 text-[14px] leading-relaxed text-ink-2">
          <p ref={countRef} tabIndex={-1} className="focus:outline-none">{items.length} saved {items.length === 1 ? 'game' : 'games'}. Point at one to see how it ended, open it to play on.</p>
          {whose(scope) && <p>{whose(scope)}</p>}
          {paused && <p className="text-ink-1">{PAUSED}</p>}
        </div>
        <label className="relative w-full sm:w-64">
          <Search size={16} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-2" />
          <input type="search" value={find} onChange={e => setFind(e.target.value)} placeholder="Find a game" aria-label="Find a game"
            className="h-11 w-full rounded-xl border border-line bg-surface-elevated pl-9 pr-3 text-[14px] text-ink-1 placeholder:text-ink-2 focus:border-accent/60 focus:outline-none" />
        </label>
      </div>
      <AutoLoad
        feed={shown} as="ul" unit={['game', 'games']} className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5"
        skeleton={<div className="space-y-2.5 p-2.5"><Bone className="aspect-square w-full" /><Bone className="h-3 w-4/5" /><Bone className="h-3 w-3/5" /></div>}
        empty={<p className="py-8 text-center text-[14px] text-ink-2">No game with that name.</p>}
      >
        {shown.items.map(({ row, name, count }) => (row
          ? <GameCard key={`${row.id}-${row.updatedAt}`} row={row} onLoad={onLoad} onRenamed={refetch} onDelete={remove} onError={toast.error} />
          : <Heading key={`# ${name}`} data-head="" name={name} count={count} open={!folded.has(name)} onToggle={() => fold(name)} />))}
      </AutoLoad>
    </div>
  )
}
