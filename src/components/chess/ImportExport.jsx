// Bring your own position or game: a FEN, a pasted PGN, or a PGN file.
import { useState } from 'react'
import { Button } from '../ui'
import PgnDatabaseLoader from './PgnDatabase'

const FIELD = 'w-full rounded-xl border border-line bg-surface-elevated px-3 py-2 font-mono text-[12.5px] text-ink-1 placeholder:text-ink-3 focus:border-accent/60 focus:outline-none'

export default function ImportExport({ fen, onFen, onPgn }) {
  const [fenText, setFenText] = useState('')
  const [pgnText, setPgnText] = useState('')
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="chess-fen" className="mb-1.5 block text-[13px] font-semibold text-ink-1">A position (FEN)</label>
        <div className="flex gap-2">
          <input id="chess-fen" value={fenText} onChange={e => setFenText(e.target.value)} placeholder={fen} spellCheck={false}
            onKeyDown={e => { if (e.key === 'Enter' && fenText.trim() && onFen(fenText)) setFenText('') }}
            className={`${FIELD} h-11 min-w-0`} />
          <Button variant="tonal" className="!min-h-[44px] !rounded-xl" disabled={!fenText.trim()} onClick={() => { if (onFen(fenText)) setFenText('') }}>Load</Button>
        </div>
      </div>
      <div>
        <label htmlFor="chess-pgn" className="mb-1.5 block text-[13px] font-semibold text-ink-1">A game (PGN)</label>
        <textarea id="chess-pgn" value={pgnText} onChange={e => setPgnText(e.target.value)} rows={3} spellCheck={false}
          placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5" data-lenis-prevent className={`${FIELD} resize-y`} />
        <Button variant="tonal" className="mt-2 !min-h-[44px] !rounded-xl" disabled={!pgnText.trim()} onClick={() => { if (onPgn(pgnText)) setPgnText('') }}>Load the game</Button>
      </div>
      <PgnDatabaseLoader onLoad={onPgn} />
    </div>
  )
}
