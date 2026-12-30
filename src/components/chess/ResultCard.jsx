// The end of a game: who won and how, over a drawing of the game itself.
// Shown a moment after the board's own finale. Never blocks the board: it can
// be closed, and the position stays underneath.
import { X, RotateCcw, Search, Save, Box } from 'lucide-react'
import { Button } from '../ui'
import Line from '../support/Line'
import ShapeGlyph from './ShapeGlyph'

export default function ResultCard({ title, reason, tone, game, onClose, onShape, onAgain, againLabel = 'Play again', onAnalyze, onSave, children }) {
  const moves = Math.ceil(game.moves.length / 2)
  const color = tone === 'won' ? '#ffc04d' : tone === 'lost' ? '#ff7d9c' : '#d9d4e8'
  return (
    <div className="gb-over pointer-events-none absolute inset-0 z-20 grid place-items-center p-3">
      <div role="dialog" aria-label={title}
        className="gb-result pointer-events-auto relative w-full max-w-[340px] overflow-hidden rounded-2xl border border-white/15 bg-[#121019] text-[#f3eefc] shadow-[0_40px_90px_-24px_rgb(0_0_0/0.95)]">
        <div className="relative h-[clamp(84px,17vh,150px)] overflow-hidden bg-[radial-gradient(80%_90%_at_50%_100%,#2d2247,transparent)]">
          <ShapeGlyph game={game} className="absolute inset-x-0 bottom-0 h-full w-full" />
          <span className="absolute inset-0 bg-gradient-to-t from-[#121019] via-[#121019]/25 to-transparent" aria-hidden />
        </div>
        <div className="relative -mt-8 px-5 pb-5 text-center">
          <h2 className="gb-rise text-[clamp(1.6rem,5vw,2.1rem)] font-bold leading-none tracking-tight" style={{ color }}>{title}</h2>
          <p className="gb-rise mt-2 text-[13.5px] text-[#cfc8df]" style={{ animationDelay: '60ms' }}>
            {reason}{moves ? `, ${moves} ${moves === 1 ? 'move' : 'moves'}` : ''}
          </p>
          <div className="gb-rise mt-4 grid grid-cols-2 gap-2" style={{ animationDelay: '120ms' }}>
            {onShape && (
              <Button variant="primary" onClick={onShape} icon={<Box size={16} />} className="col-span-2 !min-h-[44px] !rounded-xl !font-semibold">
                See the shape of this game
              </Button>
            )}
            {onAgain && <Button onClick={onAgain} icon={<RotateCcw size={15} />} className={`gb-dark-btn !min-h-[44px] !rounded-xl ${onAnalyze ? '' : 'col-span-2'}`}>{againLabel}</Button>}
            {onAnalyze && <Button onClick={onAnalyze} icon={<Search size={15} />} className={`gb-dark-btn !min-h-[44px] !rounded-xl ${onAgain ? '' : 'col-span-2'}`}>Analyze</Button>}
            {onSave && <Button onClick={onSave} icon={<Save size={15} />} className="gb-dark-btn col-span-2 !min-h-[44px] !rounded-xl">Save this game</Button>}
          </div>
          <div data-theme="dark"><Line kind="game" ready className="mt-2 -mb-3 justify-center" /></div>
          {children}
        </div>
        <button type="button" onClick={onClose} aria-label="Close and look at the board"
          className="absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-full text-[#d9d4e8] transition-colors hover:bg-white/10 hover:text-white">
          <X size={18} />
        </button>
      </div>
    </div>
  )
}
