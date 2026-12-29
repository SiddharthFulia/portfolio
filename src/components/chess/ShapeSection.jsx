// "Every game has a shape": the 3D drawing with a few famous games to look at,
// and the visitor's own as soon as there is one. It is drawn once when it
// comes near the screen and only moves when somebody asks it to.
import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import FAMOUS, { famousMoves } from '../../lib/famousGames'
import { followPieces, positionsOf } from '../../lib/chessTrack'
import ShapeGlyph from './ShapeGlyph'
import { stepFocus } from './Segmented'

const GameShape = lazy(() => import('./shape/GameShape'))

function facts(game) {
  const positions = positionsOf(game)
  const pieces = followPieces(positions)
  const busy = pieces.reduce((a, b) => (b.stops.length > a.stops.length ? b : a), pieces[0])
  return [
    [Math.ceil((positions.length - 1) / 2), 'moves'],
    [pieces.filter(p => p.died != null).length, 'pieces taken'],
    [busy.stops.length - 1, `moves by ${['queen', 'king'].includes(busy.role) ? 'the' : 'one'} ${busy.color} ${busy.role}`],
  ]
}

// The game on the board as a small flat drawing that grows with every move.
// Still between moves; the full 3D shape opens from it when the game is over.
export function LiveShape({ game, over, onOpen }) {
  // Drawn after the move itself, so it never holds a move up.
  const late = useDeferredValue(game)
  const Tag = over ? 'button' : 'div'
  return (
    <Tag {...(over ? { type: 'button', onClick: onOpen } : {})}
      className={`relative mt-4 min-h-[110px] flex-1 overflow-hidden rounded-xl border border-line-strong bg-[#0d0b14] text-left ${over ? 'transition-colors hover:border-accent' : ''}`}>
      <ShapeGlyph game={late} span={26} className="absolute inset-0 h-full w-full" />
      <span className="absolute left-3 top-2.5 text-[12px] font-medium text-[#d8d3e6]">{over ? 'See the shape of this game' : 'The shape of your game'}</span>
    </Tag>
  )
}

export default function ShapeSection({ own, orientation, pieceSet }) {
  const ref = useRef(null)
  const [near, setNear] = useState(false)
  const [pick, setPick] = useState('immortal')
  const [started, setStarted] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect() } }, { rootMargin: '250px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  const mine = pick === 'own' && own ? own : null
  const famous = FAMOUS.find(g => g.id === (mine ? null : pick)) || FAMOUS[1]
  const game = useMemo(() => mine || { mode: 'standard', startFen: null, moves: famousMoves(famous.id) }, [mine, famous])
  const numbers = useMemo(() => (near ? facts(game) : null), [near, game])
  const choices = [
    ...(own ? [{ id: 'own', name: 'Your game', sub: `${Math.ceil(own.moves.length / 2)} moves so far` }] : []),
    ...FAMOUS.map(g => ({ id: g.id, name: g.name, sub: g.where })),
  ]
  return (
    <section ref={ref} aria-labelledby="chess-shape" className="mt-14 grid items-center gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-10">
      <div>
        <h2 id="chess-shape" className="text-[clamp(1.9rem,3.6vw,3rem)] font-semibold leading-[1.05] tracking-tight text-ink-1">Every game has a shape</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-2">
          Time runs upwards. Each thread is one piece: it bends where the piece moved and ends in a spark where it was taken.
          No two games look the same.
        </p>
        <div role="radiogroup" onKeyDown={stepFocus} aria-label="Game to look at" className="mt-5 grid gap-1.5">
          {choices.map(c => {
            const on = mine ? c.id === 'own' : c.id === famous.id
            return (
              <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => { setPick(c.id); setStarted(true) }}
                className={`flex min-h-[48px] items-center justify-between gap-3 rounded-xl border px-3.5 text-left transition-colors ${
                  on ? 'border-accent bg-accent/10' : 'border-line hover:border-line-strong hover:bg-surface-2/50'}`}>
                <span className="text-[14px] font-semibold text-ink-1">{c.name}</span>
                <span className="text-[12.5px] text-ink-2">{c.sub}</span>
              </button>
            )
          })}
        </div>
        {numbers && (
          <dl key={mine ? 'own' : famous.id} className="gb-rise mt-6 grid grid-cols-3 gap-4">
            {numbers.map(([n, label]) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-[12.5px] leading-snug text-ink-2">{label}</dt>
                <dd className="text-[1.9rem] font-semibold leading-none tabular-nums text-accent">{n}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div>
        <div className="relative h-[440px] overflow-hidden rounded-[22px] border border-line-strong bg-[#0d0b14] sm:h-[560px]">
        {near && (
          <Suspense fallback={null}>
            <GameShape key={`${mine ? 'own' : famous.id}-${started}`} game={game} orientation={mine ? orientation : 'white'} pieceSet={pieceSet} autoPlay={started} className="h-full !rounded-none" />
          </Suspense>
        )}
        </div>
        {!mine && <p className="mt-3 text-center text-[13px] text-ink-2">{famous.players}, {famous.where}. {famous.winner === 'white' ? 'White' : 'Black'} won.</p>}
      </div>
    </section>
  )
}
