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
import { Upload } from 'lucide-react'
import { Chess } from 'chess.js'
import { Button } from '../ui'
import { chessBulkSaveGames } from '../../api/ai'
import { MOST, megabytes, notForLong, tooLong } from '../../lib/savedGames'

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

export default function PgnDatabaseLoader({ onLoad }) {
  // Pending multi-game blob — opens the picker when set.
  const [games, setGames] = useState([])
  const [open, setOpen] = useState(false)
  const [toast, toastHolder] = message.useMessage()
  const [error, setError] = useState('')
  // Bulk-save modal state — separate from the per-game picker.
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkName, setBulkName] = useState('')
  const [bulkSaving, setBulkSaving] = useState(false)

  const handleFile = async (file) => {
    if (!file) return
    setError('')
    if (file.size > MOST.file) {
      setError(`That file is ${megabytes(file.size)}. The largest this page opens is ${megabytes(MOST.file)}.`)
      return
    }
    let text
    try { text = await file.text() }
    catch { setError('That file could not be read. Choose it again.'); return }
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
    if (!collection) { toast.warning('Pick a collection name'); return }
    const big = games.find(tooLong)
    if (big) {
      const t = readTags(big)
      toast.error(`Nothing saved. ${t.white} against ${t.black} is too large: ${tooLong(big)}`, 8)
      return
    }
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
        toast.error(`Save failed: ${err}`, 8)
      } else {
        const done = `Saved ${data?.saved ?? rows.length} games to "${collection}"`
        const warning = notForLong()
        if (warning) toast.warning(`${done}. ${warning}`, 8)
        else toast.success(done)
        setBulkOpen(false)
        setOpen(false)
      }
    } finally {
      setBulkSaving(false)
    }
  }

  return (
    <>
      <div>
        <p className="mb-1.5 text-[13px] font-semibold text-ink-1">A PGN file</p>
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]) }}
          className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong px-3 text-[13px] text-ink-2 transition-colors focus-within:border-accent hover:border-accent/60 hover:bg-accent/5 hover:text-ink-1">
          <Upload size={16} aria-hidden />
          <span>Drop a file here or choose one. It may hold many games.</span>
          <input type="file" accept=".pgn,.txt,text/plain,application/x-chess-pgn"
            className="sr-only"
            onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {error && (
          <p role="alert" className="mt-1.5 text-[12.5px] text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]">{error}</p>
        )}
      </div>
      {toastHolder}

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        title={`Choose a game, ${games.length} found`}
        width={640}
      >
        {games.length > 1 && (
          <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/50 px-3 py-2">
            {games.length > MOST.games
              ? <span className="text-[13px] text-ink-1">Saved takes {MOST.games} games at once. Split the file to keep all of them, or open one here.</span>
              : <>
                  <span className="text-[13px] text-ink-1">Keep all {games.length} games together in Saved?</span>
                  <Button variant="success" onClick={openBulkSave}>Save all</Button>
                </>}
          </div>
        )}
        <ul data-lenis-prevent className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
          {games.map((pgn, i) => {
            const t = readTags(pgn)
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => pick(i)}
                  className="w-full rounded-xl border border-line bg-surface-1/40 p-3 text-left transition-colors hover:border-accent/60 hover:bg-surface-2/60">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-semibold text-ink-1">
                      {t.white}{t.whiteElo && ` (${t.whiteElo})`}
                      <span className="mx-1.5 font-normal text-ink-2">against</span>
                      {t.black}{t.blackElo && ` (${t.blackElo})`}
                    </span>
                    <span className="shrink-0 font-mono text-[12px] font-semibold text-ink-1">{t.result === '1/2-1/2' ? '½–½' : t.result}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-ink-2">
                    {[t.event, t.site, t.date, t.eco].filter(Boolean).join(', ')}
                  </span>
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
        title="Save all games"
        width={460}
        centered
      >
        <p className="text-xs text-ink-2 mb-2">
          Give the collection a name. All {games.length} games go into it.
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
