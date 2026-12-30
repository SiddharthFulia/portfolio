// The board one plays on: the discs in it, the disc in your hand, the
// computer's hand, and everything a finger, the mouse or the keys do to it.
// It keeps the hand to itself, so a move of the mouse draws only the board.
// In a room (components/play) `you` may also have the red discs, and `words` name the
// two sides: [yours, theirs].
import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { BoardText, DISCS } from '../../../components/arcade/BoardTable'
import { fitBoard } from '../../../components/arcade/fitBoard'
import useGameKeys from '../../../components/arcade/useGameKeys'
import { Button } from '../../../components/ui'
import { Back, Front, Room, VIEW } from './Art'
import { AI, COLS, EMPTY, HUMAN, ROWS, cellsOf, idx, nextRow } from './engine'
import * as sounds from './sounds'

export const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
export const fallMs = (r) => Math.round(158 * Math.sqrt(1.19 + r)) // see cf-fall in connect-four.css
const HIT = 0.7 // of that time, then it jumps once

const COLUMNS = Array.from({ length: COLS }, (_, c) => c)
const COLOURS = { [HUMAN]: DISCS.gold, [AI]: DISCS.red }
const placeOf = (i) => ({ r: Math.floor(i / COLS), c: i % COLS })

const Piece = ({ who, className = '', style, ...rest }) => <i className={`cf-piece ${className}`} data-who={who} style={{ ...COLOURS[who], ...style }} {...rest} />
const Ring = ({ is, r, c, style, children }) => <i className="cf-ring" data-is={is} style={{ '--r': r, '--c': c, ...style }}>{children}</i>

// Over which column the computer's disc hangs, null for none.
function TheirHand({ hand, who }) {
  const [col, setCol] = useState(null)
  useImperativeHandle(hand, () => (c) => setCol(calm.matches ? null : c), [])
  return col === null ? null : <div className="cf-hand" data-theirs="" style={{ '--c': col }}><Piece who={who} /></div>
}

export default function Board({ board, mine, winner, winLine, lastMove, gone, threats, fresh, theirs, onPress, you = HUMAN, words = ['yours', 'computer'] }) {
  const [hand, setHand] = useState(3)       // the column your disc hangs over
  const [down, setDown] = useState(false)   // a finger or the mouse is on the board
  const all = useRef(null), held = useRef(null), cols = useRef(null), finger = useRef(null)
  const spot = nextRow(board, hand)

  // The whole board gives a little when a disc lands.
  useEffect(() => {
    if (lastMove < 0 || calm.matches) return
    all.current.animate([{ transform: 'none' }, { transform: 'translateY(0.022em)' }, { transform: 'none' }], { duration: 120, delay: fallMs(placeOf(lastMove).r) * HIT })
  }, [lastMove])

  const press = (col) => {
    setHand(col)
    if (mine && nextRow(board, col) < 0) {
      sounds.full()
      if (!calm.matches) held.current?.firstChild.animate([{ translate: '0' }, { translate: '-0.1em' }, { translate: '0.1em' }, { translate: '-0.05em' }, { translate: '0' }], { duration: 260 })
    }
    onPress(col)
  }

  useGameKeys((k, e) => {
    if (k >= '1' && k <= String(COLS)) press(Number(k) - 1)
    else if (e.target.closest?.('.game-rail, .game-bar, .game-more')) return
    else if (k === 'arrowleft' || k === 'arrowright') {
      const to = Math.max(0, Math.min(COLS - 1, hand + (k === 'arrowleft' ? -1 : 1)))
      if (to === hand || !mine) return
      setHand(to)
      sounds.take()
      if (cols.current.contains(document.activeElement)) cols.current.children[to].focus()
    } else if (k === 'arrowdown' || ((k === ' ' || k === 'enter') && !e.target.closest?.('button, a'))) press(hand)
  })

  // The disc follows the mouse, or the finger as long as it is down. It falls
  // where the finger lets go; dragged off the board, it stays in the hand.
  const colAt = (e) => {
    const box = cols.current.getBoundingClientRect(), em = box.width / 7.6
    return Math.max(0, Math.min(COLS - 1, Math.floor((e.clientX - box.left - em * 0.3) / em)))
  }
  const pointer = {
    onPointerDown: (e) => { if (e.button > 0) return; finger.current = e.pointerId; setDown(true); setHand(colAt(e)) },
    onPointerMove: (e) => {
      if (e.pointerType !== 'mouse' && finger.current !== e.pointerId) return
      const to = colAt(e)
      if (to !== hand && finger.current !== null && mine) sounds.take()
      setHand(to)
    },
    onPointerUp: (e) => {
      if (finger.current !== e.pointerId) return
      finger.current = null
      setDown(false)
      const box = cols.current.getBoundingClientRect(), off = 48
      if (e.clientX > box.left - off && e.clientX < box.right + off && e.clientY > box.top - off && e.clientY < box.bottom + off) press(colAt(e))
    },
    onPointerCancel: () => { finger.current = null; setDown(false) },
    onMouseDown: (e) => e.preventDefault(), // the keys stay with the game
  }

  return (
    <div data-board className="cf-board" style={fitBoard(VIEW.w, VIEW.h)}>
      <Room />
      <div className="cf-light" data-on={winner === you || undefined} />
      <div ref={all} className="cf-in">
        <Back />
        <div className="cf-discs" data-over={winLine ? '' : undefined}>
          {cellsOf(board).map((d) => {
            const n = winLine ? winLine.indexOf(d.i) : -1
            return <Piece key={d.i} who={d.who} className="cf-disc" style={{ '--r': d.r, '--c': d.c, '--t': `${fallMs(d.r)}ms`, '--n': n }} data-won={n >= 0 || undefined} />
          })}
        </div>
        {gone && (
          <div key={`gone${gone.id}`} className="cf-gone" data-is={gone.is} data-red={you === AI || undefined}>
            {gone.list.map((d) => <Piece key={d.i} who={d.who} className="cf-disc" style={{ '--r': d.r, '--c': d.c, '--w': d.w }} />)}
          </div>
        )}
        <Front />
        <i key={`gate${gone?.is === 'pour' ? gone.id : ''}`} className="cf-gate" data-open={gone?.is === 'pour' || undefined} />
        {lastMove >= 0 && !winLine && <Ring key={`last${lastMove}`} is="last" {...placeOf(lastMove)} style={{ '--t': `${fallMs(placeOf(lastMove).r)}ms` }} />}
        {winLine?.map((i, n) => <Ring key={i} is="won" {...placeOf(i)} style={{ '--n': n }} />)}
        {threats.map((c) => <Ring key={c} is="warn" r={nextRow(board, c)} c={c}><TriangleAlert strokeWidth={2.4} /></Ring>)}
        {mine && spot >= 0 && !threats.includes(hand) && <Ring is="spot" r={spot} c={hand} />}
        {mine && <div ref={held} className="cf-hand" data-first={fresh || undefined} data-down={down || undefined} data-full={spot < 0 || undefined} style={{ '--c': hand }}><Piece who={you} /></div>}
        <TheirHand hand={theirs} who={you === HUMAN ? AI : HUMAN} />
        <div ref={cols} className="cf-cols" data-wait={!mine || undefined} role="group" aria-label="Columns" {...pointer}>
          {COLUMNS.map((c) => {
            const free = nextRow(board, c) + 1
            return (
              <Button
                key={c} variant="bare" className="cf-col" tabIndex={c === hand ? 0 : -1}
                aria-label={`Column ${c + 1}, ${free ? `${free} free` : 'full'}${threats.includes(c) ? ', the computer could have four here' : ''}`}
                aria-disabled={!mine || !free}
                onFocus={() => setHand(c)}
                onClick={(e) => { if (e.detail === 0) press(c) }}
              />
            )
          })}
        </div>
      </div>
      <BoardText label="The board, from the top row down" rows={ROWS} cols={COLS} cell={(r, c) => { const who = board[idx(r, c)]; return who === EMPTY ? 'empty' : words[who === you ? 0 : 1] }} />
    </div>
  )
}
