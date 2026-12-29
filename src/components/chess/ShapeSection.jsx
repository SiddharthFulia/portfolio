// "Every game has a shape": the 3D drawing with a few famous games to look at,
// and the visitor's own as soon as there is one. It is drawn once when it
// comes near the screen and only moves when somebody asks it to.
import { lazy, Suspense, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Box } from 'lucide-react'
import FAMOUS, { FIRST, famousGame } from '../../lib/famousGames'
import { followPieces, positionsOf } from '../../lib/chessTrack'
import ShapeGlyph from './ShapeGlyph'
import { stepFocus } from './Segmented'
import useBoardLook, { BOARDS } from './boardLook'
import { prefersStill } from './boardFx'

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

const ROOM = 4   // half-moves of room above a game that is still going

// The game on the board as a small flat drawing that grows with every move;
// before the first move, a famous one. Still between moves. Nothing is worked
// out before the box is seen, so where the rail is hidden it costs nothing.
//
//   onOpen — opens the full 3D shape: of the famous game, or of a finished one
export function LiveShape({ game, over, onOpen }) {
  const ref = useRef(null)
  const ownRef = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.3 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  const look = useBoardLook()
  const board = BOARDS.find(b => b.id === look) || BOARDS[0]
  // Drawn after the move itself, so it never holds a move up.
  const late = useDeferredValue(game)
  const shown = useDeferredValue(seen)
  const plies = late.moves.length
  const own = plies > 0
  const count = Math.ceil(plies / 2)
  const famous = useMemo(() => (shown ? famousGame(FIRST.id) : null), [shown])

  // Every move makes the drawing a little denser. Its height is linear in
  // time, so stretching it back to the old scale and letting go is exact.
  const before = useRef(plies)
  useLayoutEffect(() => {
    const was = before.current
    before.current = plies
    if (!ownRef.current || over || prefersStill() || was < 1 || plies !== was + 1) return
    ownRef.current.animate({ transform: [`scaleY(${(plies + ROOM) / (was + ROOM)})`, 'none'] }, { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
  }, [plies, over])

  const opens = over || !own
  return (
    <div ref={ref} data-opens={opens} className="gb-live relative mt-4 flex min-h-[150px] flex-1 flex-col">
      <div className="px-3 pt-2.5 leading-tight">
        <p className="truncate text-[12.5px] font-semibold text-ink-1">{own ? 'The shape of your game' : 'The shape of a game'}</p>
        <p className="mt-0.5 flex items-center justify-between gap-2 text-[12px] text-ink-2">
          <span className="truncate tabular-nums">{!own ? FIRST.short : over ? `${count} ${count === 1 ? 'move' : 'moves'}, see it in 3D` : `${count} ${count === 1 ? 'move' : 'moves'} so far`}</span>
          {opens && <Box size={14} aria-hidden className="gb-live-icon shrink-0" />}
        </p>
      </div>
      <div className="relative mx-2 mt-1.5 min-h-0 flex-1 overflow-hidden" aria-hidden>
        {famous && (
          <div className="gb-live-layer absolute inset-0" data-on={!own}>
            <ShapeGlyph game={famous} className="gb-glyph-slow h-full w-full" />
          </div>
        )}
        {shown && own && (
          <div ref={ownRef} className="absolute inset-0 origin-bottom">
            <ShapeGlyph key={over ? 'over' : 'live'} game={late} rest={over ? 0 : ROOM} className="h-full w-full" />
          </div>
        )}
      </div>
      {/* The first rank, where every thread starts. */}
      <div aria-hidden className="mx-2 mb-2 h-[6px] shrink-0 rounded-[2px]"
        style={{ background: `repeating-linear-gradient(90deg, ${board.dark} 0 12.5%, ${board.light} 0 25%)` }} />
      {opens && (
        <button type="button" onClick={onOpen} className="absolute inset-0 rounded-[inherit]"
          aria-label={own ? 'The shape of your game, see it in 3D' : `The shape of a game, ${FIRST.short}, see it in 3D`} />
      )}
    </div>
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
  const game = useMemo(() => mine || famousGame(famous.id), [mine, famous])
  const numbers = useMemo(() => (near ? facts(game) : null), [near, game])
  const choices = [
    ...(own ? [{ id: 'own', name: 'Your game', sub: `${Math.ceil(own.moves.length / 2)} moves` }] : []),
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
        {/* The numbers come when the section is near; their room is there before. */}
        <div className="mt-6 min-h-[72px]">
          {numbers && (
            <dl key={mine ? 'own' : famous.id} className="gb-rise grid grid-cols-3 gap-4">
              {numbers.map(([n, label]) => (
                <div key={label} className="flex flex-col-reverse justify-end">
                  <dt className="mt-1 text-[12.5px] leading-snug text-ink-2">{label}</dt>
                  <dd className="text-[1.9rem] font-semibold leading-none tabular-nums text-accent">{n}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
      <div>
        <div className="gb-room h-[440px] sm:h-[560px]">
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
