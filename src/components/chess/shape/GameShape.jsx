// "The shape of a game": the board tips back and the whole game stands under
// it. See scene.js for the drawing. This file is the stage around it: size,
// drag, play button, move slider, and the label that rides on the board.
//
//   game      — { mode, startFen, moves: uci[] }
//   inPlace   — opens over the board on the page, starting as that same board
//   fromStart — that board shows the start position, not the end of the game
//   caption   — { name, note }: whose game this is, when it is not the visitor's
//   onClose   — shown as a close button when given
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, X } from 'lucide-react'
import { Slider } from '../../ui'
import { positionsOf } from '../../../lib/chessTrack'
import { getTier } from '../../../lib/perfTier'
import useBoardLook, { BOARDS } from '../boardLook'
import { prefersStill } from '../boardFx'
import { whenSmooth } from '../../effects/afterPaint'
import { withGlyph } from '../MoveList'
import { createShape } from './scene'

const moveName = (positions, ply) => {
  if (!ply) return 'Start'
  const blackFirst = positions[0].fen.split(' ')[1] === 'b'
  const n = ply - 1 + (blackFirst ? 1 : 0)
  return `${Math.floor(n / 2) + 1}${n % 2 ? '…' : '.'} ${withGlyph(positions[ply].san)}`
}

export default function GameShape({ game, orientation = 'white', pieceSet, inPlace = false, fromStart = false, caption, autoPlay = false, onClose, className = '' }) {
  const look = useBoardLook()
  const stageRef = useRef(null)
  const canvasRef = useRef(null)
  const tagRef = useRef(null)
  const shapeRef = useRef(null)
  const [ply, setPly] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [open, setOpen] = useState(!inPlace)
  const [broken, setBroken] = useState(false)

  const key = `${game.mode}|${game.startFen || ''}|${game.moves.join(' ')}`
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const positions = useMemo(() => positionsOf(game), [key])
  const plies = positions.length - 1

  useEffect(() => {
    const canvas = canvasRef.current
    const stage = stageRef.current
    let shown = -1
    let shape, ro, timer
    // React can run this twice on one canvas (development); a context that was
    // given back can't be used again, so each run gets its own element.
    const el = canvas.cloneNode()
    canvas.replaceWith(el)
    canvasRef.current = el
    const begin = () => {
      try {
        shape = createShape({
          canvas: el, positions, pieceSet, white: orientation === 'white',
          look: BOARDS.find(b => b.id === look) || BOARDS[0],
          fine: getTier() !== 'low', still: prefersStill(), overhead: inPlace, fromStart,
          onFrame: ({ ply: p, x, y, tilt }) => {
            if (p !== shown) { shown = p; setPly(p) }
            const tag = tagRef.current
            if (tag) {
              tag.style.transform = `translate(${Math.min(x * stage.clientWidth, stage.clientWidth - 92)}px, ${y * stage.clientHeight}px)`
              tag.style.opacity = tilt > 0.9 ? 1 : 0
            }
          },
          onEnd: () => setPlaying(false),
        })
      } catch { setBroken(true); return }
      shapeRef.current = shape
      ro = new ResizeObserver(() => shape.size(stage.clientWidth, stage.clientHeight))
      ro.observe(stage)
      shape.size(stage.clientWidth, stage.clientHeight)
      const start = () => { if (!prefersStill()) { setPlaying(true); shape.play() } }
      if (inPlace) {
        // One beat as the plain board, then it tips back.
        timer = setTimeout(() => { setOpen(true); shape.open(start) }, 120)
      } else if (autoPlay) start()
    }
    // Pressed for, it opens at once. On a page that is just opening it waits for the graphics card.
    let cancel
    if (inPlace) begin(); else cancel = whenSmooth(begin)
    return () => { cancel?.(); clearTimeout(timer); ro?.disconnect(); shape?.dispose(); shapeRef.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [positions, pieceSet, look, orientation, inPlace, fromStart])

  // Drag to turn. Vertical swipes on a phone still scroll the page.
  const drag = useRef(null)
  const down = (e) => {
    if (e.button) return
    drag.current = { x: e.clientX, y: e.clientY, v: 0 }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const moveBy = (e) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.pointerType === 'touch' ? 0 : e.clientY - d.y
    drag.current = { x: e.clientX, y: e.clientY, v: d.v * 0.6 + dx * 0.4 }
    shapeRef.current?.turn(dx, dy)
  }
  const up = () => {
    if (drag.current) shapeRef.current?.fling(drag.current.v)
    drag.current = null
  }

  const toggle = () => {
    if (playing) { shapeRef.current?.pause(); setPlaying(false) }
    else { shapeRef.current?.play(ply >= plies ? 0 : ply); setPlaying(true) }
  }
  const close = () => {
    setPlaying(false)
    if (!shapeRef.current) { onClose(); return }
    setOpen(false)
    shapeRef.current.close(onClose)
  }
  useEffect(() => {
    if (!onClose) return
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close() } }
    window.addEventListener('keydown', esc, true)
    return () => window.removeEventListener('keydown', esc, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose])

  return (
    <div
      ref={stageRef}
      role="group"
      aria-label={caption ? `The shape of ${caption.name}` : 'The shape of this game'}
      className={`gb-stage relative isolate overflow-hidden ${className}`}
      data-open={open}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
        onPointerDown={down} onPointerMove={moveBy} onPointerUp={up} onPointerCancel={up}
        role="img"
        aria-label={`A sculpture of the game after ${ply} of ${plies} moves. Drag to turn it.`}
      />
      {broken ? (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-[#e9e6f2]">
          This picture needs WebGL, and this browser has it switched off.
        </p>
      ) : (
        <span ref={tagRef} aria-hidden
          className="pointer-events-none absolute left-0 top-0 flex items-center opacity-0 transition-opacity duration-200">
          <i className="block h-px w-4 bg-[#ffe2a6]" />
          <b className="-translate-y-px whitespace-nowrap rounded-md bg-[#17141f]/90 px-2 py-1 text-[13px] font-semibold tabular-nums text-[#ffe2a6]">
            {moveName(positions, ply)}
          </b>
        </span>
      )}
      {caption && (
        <p className="gb-stage-ui pointer-events-none absolute left-4 top-3.5 right-16 leading-snug">
          <b className="block text-[15px] font-semibold text-[#f3eefc]">{caption.name}</b>
          <span className="text-[12.5px] text-[#cfc8df]">{caption.note}</span>
        </p>
      )}
      <div className="gb-stage-ui absolute inset-x-0 bottom-0 flex items-center gap-2 px-3 pb-2 pt-10">
        <button type="button" onClick={toggle} disabled={broken}
          aria-label={playing ? 'Pause' : 'Play the game'}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#f6b23c] text-[#1b1206] transition-transform hover:scale-105 active:scale-95">
          {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="translate-x-px" />}
        </button>
        <Slider className="!mx-2 !my-0 min-w-0 flex-1" min={0} max={plies} value={ply} disabled={broken}
          tooltip={{ open: false }}
          styles={{ rail: { background: 'rgb(255 255 255 / 0.22)' }, track: { background: '#f6b23c' }, handle: { borderRadius: '50%' } }}
          ariaLabelForHandle="Move"
          onChange={(v) => { setPlaying(false); shapeRef.current?.seek(v) }} />
        <span className="w-14 shrink-0 text-right text-[12px] tabular-nums text-[#d8d3e6]">{ply} / {plies}</span>
      </div>
      {onClose && (
        <button type="button" onClick={close} aria-label="Back to the board"
          className="gb-stage-ui absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-[#17141f]/80 text-[#f3eefc] transition-colors hover:bg-[#2a2438]">
          <X size={18} />
        </button>
      )}
    </div>
  )
}
