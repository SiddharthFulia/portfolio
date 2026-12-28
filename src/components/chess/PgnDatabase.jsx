// PGN file loader. Accepts .pgn / .txt files containing one OR many
// games — common case for tournament dumps (Lichess study export, the
// MacKenzie collection, ChessBase databases, etc).
//
// Workflow:
//   1. User picks a file via <input type="file"> OR pastes into textarea
//   2. We split the blob into individual games by `[Event ...]` header
//   3. If exactly 1 game → fire onLoad(pgn) immediately
//   4. If 2+ games → show a list modal with metadata so user picks one

import { useState } from 'react'
import { Modal, Input, message } from 'antd'
import { Chess } from 'chess.js'
import { chessBulkSaveGames } from '../../api/ai'

// Split a PGN blob into individual games. Standard PGN: each game starts
// with `[Event "..."]` tag (sometimes with leading whitespace), followed
// by other [Tag "..."] lines, blank line, move text, result, blank line.
// We slice on the [Event boundary; first chunk before the first [Event
// is discarded (usually empty / comment block).
export function splitPgn(text) {
  if (!text || typeof text !== 'string') return []
  const parts = text.split(/(?=^\[Event\b)/m)
  return parts
    .map(p => p.trim())
    .filter(p => p.startsWith('[Event'))
}

// Extract the standard 7 tags + result from a single PGN game block.
// Returns a metadata object the picker uses for display.
export function readTags(pgn) {
  const tags = {}
  const re = /^\[(\w+)\s+"([^"]*)"\]/gm
  let m
  while ((m = re.exec(pgn))) tags[m[1]] = m[2]
  return {
    event: tags.Event || '',
    site:  tags.Site || '',
    date:  tags.Date || '',
    round: tags.Round || '',
    white: tags.White || '?',
    black: tags.Black || '?',
    result: tags.Result || '*',
    eco:   tags.ECO || '',
    whiteElo: tags.WhiteElo || '',
    blackElo: tags.BlackElo || '',
  }
}

const RESULT_TONE = {
  '1-0':    'text-accent bg-accent/15 border-accent/40',
  '0-1':    'text-accent-cyan bg-accent-cyan/15 border-accent-cyan/40',
  '1/2-1/2':'text-ink-2 bg-surface-2/40 border-line-strong',
  '*':      'text-violet-300 bg-violet-500/15 border-violet-500/40',
}

export default function PgnDatabaseLoader({ onLoad, onSavedCollection }) {
  // Pending multi-game blob — opens the picker when set.
  const [games, setGames] = useState([])
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  // Bulk-save modal state — separate from the per-game picker.
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkName, setBulkName] = useState('')
  const [bulkSaving, setBulkSaving] = useState(false)

  const handleFile = async (file) => {
    if (!file) return
    setError('')
    let text
    try { text = await file.text() }
    catch (e) { setError(`Couldn't read file: ${e.message}`); return }
    const parts = splitPgn(text)
    if (parts.length === 0 && !text.trim()) {
      setError('That file is empty')
      return
    }
    // One game — or bare move text without an [Event] tag.
    if (parts.length <= 1) {
      onLoad(parts[0] || text)
      return
    }
    setGames(parts)
    setOpen(true)
  }

  const pick = (idx) => {
    onLoad(games[idx])
    setOpen(false)
  }

  // Open the bulk-save modal. Default the collection name from the first
  // game's Event tag if present — saves the user a typing pass.
  const openBulkSave = () => {
    const first = games[0] ? readTags(games[0]) : {}
    const suggested = (first.event || '').trim().slice(0, 80)
    setBulkName(suggested)
    setBulkOpen(true)
  }

  // Build a row per game and POST them all in a single transaction via
  // the bulk endpoint. The "name" is derived from PGN tags so the row
  // is recognisable in the saved-games list ("White vs Black · Event · Date").
  const commitBulkSave = async () => {
    const collection = (bulkName || '').trim()
    if (!collection) { message.warning('Pick a collection name'); return }
    setBulkSaving(true)
    try {
      const rows = games.map(pgn => {
        const t = readTags(pgn)
        const namePieces = [
          `${t.white || '?'} vs ${t.black || '?'}`,
          t.event,
          t.date,
        ].filter(Boolean)
        const name = namePieces.join(' · ').slice(0, 80)
        // Final position + ply count for the library row. A game chess.js
        // can't parse is still saved, with the starting position.
        const chess = new Chess()
        try { chess.loadPgn(pgn) } catch { /* keep the raw PGN */ }
        return {
          name,
          pgn,
          fen: chess.fen(),
          moveCount: chess.history().length,
          mode: 'analyze',
          result: t.result || '*',
        }
      })
      const { data, error: err } = await chessBulkSaveGames(rows, collection)
      if (err) {
        message.error(`Save failed: ${err}`)
      } else {
        message.success(`Saved ${data?.saved ?? rows.length} games to "${collection}"`)
        setBulkOpen(false)
        setOpen(false)
        onSavedCollection?.(collection)
      }
    } finally {
      setBulkSaving(false)
    }
  }

  return (
    <>
      <div className="glass-surface rounded-2xl p-3 space-y-2">
        <label className="text-[10px] uppercase tracking-wider text-ink-3 block">Upload PGN file</label>
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]) }}
          className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border-2 border-dashed border-line-strong hover:border-accent/60 hover:bg-accent/5 transition-colors cursor-pointer text-xs text-ink-2 hover:text-accent">
          <span className="text-base">📁</span>
          <span>Drop or pick a <span className="font-mono">.pgn</span> file</span>
          <input type="file" accept=".pgn,.txt,text/plain,application/x-chess-pgn"
            className="hidden"
            onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {error && (
          <p className="text-[10px] text-accent-rose font-mono">{error}</p>
        )}
        <p className="text-[10px] text-ink-3 leading-snug">
          Single-game and multi-game PGN files supported. Multi-game files
          open a picker so you can choose which game to load.
        </p>
      </div>

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        title={`Pick a game — ${games.length} found`}
        width={640}
      >
        {games.length > 1 && (
          <div className="mb-3 flex items-center justify-between gap-2 px-2 py-2 rounded-lg border border-accent-emerald/30 bg-accent-emerald/5">
            <span className="text-xs text-accent-emerald/90">
              💾 Save all {games.length} games into a single collection?
            </span>
            <button
              onClick={openBulkSave}
              className="text-[11px] font-semibold px-2.5 py-1 rounded border border-accent-emerald/60 hover:border-accent-emerald bg-accent-emerald/15 hover:bg-accent-emerald/25 text-accent-emerald transition-colors">
              Save all to collection
            </button>
          </div>
        )}
        <ul className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
          {games.map((pgn, i) => {
            const t = readTags(pgn)
            return (
              <li key={i}>
                <button
                  onClick={() => pick(i)}
                  className="w-full text-left rounded-lg border border-line hover:border-accent/60 bg-surface-1/40 hover:bg-surface-1/80 p-2.5 transition-colors group">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-ink-1 truncate">
                      {t.white}{t.whiteElo && <span className="text-accent/80 ml-1">({t.whiteElo})</span>}
                      <span className="text-ink-3 mx-1.5">vs</span>
                      {t.black}{t.blackElo && <span className="text-accent-cyan/80 ml-1">({t.blackElo})</span>}
                    </span>
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${RESULT_TONE[t.result] || RESULT_TONE['*']}`}>
                      {t.result === '1/2-1/2' ? '½-½' : t.result}
                    </span>
                  </div>
                  <p className="text-[10px] text-ink-3 font-mono truncate">
                    {[t.event, t.site, t.date, t.eco].filter(Boolean).join(' · ')}
                  </p>
                </button>
              </li>
            )
          })}
        </ul>
      </Modal>

      <Modal
        open={bulkOpen}
        onCancel={() => !bulkSaving && setBulkOpen(false)}
        onOk={commitBulkSave}
        okText={bulkSaving ? 'Saving…' : `Save ${games.length} games`}
        confirmLoading={bulkSaving}
        cancelButtonProps={{ disabled: bulkSaving }}
        title="📁 Save all games to collection"
        width={460}
        centered
      >
        <p className="text-xs text-ink-2 mb-2">
          Pick a collection name. All {games.length} games from this PGN will
          be filed under it in your saved-games library.
        </p>
        <Input
          autoFocus
          value={bulkName}
          maxLength={80}
          placeholder="e.g. MacKenzie, Tata Steel 2024, My Lichess study"
          onChange={(e) => setBulkName(e.target.value)}
          onPressEnter={commitBulkSave}
          disabled={bulkSaving}
        />
      </Modal>
    </>
  )
}
