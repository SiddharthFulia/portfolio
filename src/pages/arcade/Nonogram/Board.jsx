import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { cellsOf, clueState, lineName } from './engine'
import Picture, { Preview } from './Picture'
import { lineOf, paint, toolOf } from './stroke'

const SAY = ['empty', 'filled', 'crossed']

// `line` holds one digit per cell, so a row draws again only when it changes.
const Row = memo(function Row({ r, w, line, wrong, glow, cursor }) {
  return (
    <div role="row" className="contents">
      {[...line].map((mark, c) => (
        <button
          key={c} type="button" role="gridcell" tabIndex={-1} className="ng-cell" id={`ng-${r * w + c}`} data-i={r * w + c} data-mark={mark}
          data-wrong={wrong[c] === '1' ? '' : undefined} data-glow={glow[c] === '1' ? '' : undefined} data-cursor={cursor === c ? '' : undefined}
          aria-label={`Row ${r + 1}, column ${c + 1}, ${SAY[mark]}${wrong[c] === '1' ? ', wrong' : ''}`}
        />
      ))}
    </div>
  )
})

const Clue = memo(function Clue({ name, clue, line, lit }) {
  const { broken, done } = useMemo(() => clueState(clue, [...line].map(Number)), [clue, line])
  return (
    <div className="ng-clue" role="note" aria-label={`${name}: ${clue.join(' ')}${broken ? ', broken' : done.every(Boolean) ? ', done' : ''}`} data-lit={lit ? '' : undefined} data-broken={broken ? '' : undefined}>
      {clue.map((n, k) => <span key={k} data-done={done[k] ? '' : undefined}>{n}</span>)}
    </div>
  )
})

const RIM = 0.3 // paper left over on the right and below, in cells

// The size of the board in cells: the picture, and the numbers beside and above
// it. They grow with the cells, a little less on a small picture. `gx` and `gy`
// are the room the longest clues need, in letter sizes.
export function measure({ w, h, clues }) {
  const type = Math.min(0.6, 0.18 + Math.max(w, h) * 0.028), most = (list, em) => Math.max(...list.map(em))
  const gx = most(clues.slice(0, h), (x) => x.join('').length * 0.62 + (x.length - 1) * 0.38 + 0.9), gy = most(clues.slice(h), (x) => x.length * 1.15 + 0.45)
  return { type, gx, gy, across: w + gx * type + RIM, down: h + gy * type + RIM }
}

export default function Board({ puzzle, marks, won, tool, wrong, glow, line: hinted, cursor, onPaint, onStart }) {
  const { w, h, clues } = puzzle
  const [aim, setAim] = useState(null)
  const field = useRef(null), stroke = useRef(null)

  // A quick drag is a fling to the browser, which then swallows the next tap
  // anywhere on the page. The pointer events below still come through.
  useEffect(() => {
    const el = field.current, hold = (e) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => el.removeEventListener('touchstart', hold)
  }, [])

  // The cell under a pointer; a drag that leaves the field stays on its edge.
  const cellAt = (e) => {
    const box = field.current.getBoundingClientRect(), fit = (x, n) => Math.min(n - 1, Math.max(0, Math.floor(x * n)))
    return fit((e.clientY - box.top) / box.height, h) * w + fit((e.clientX - box.left) / box.width, w)
  }
  const down = (e) => {
    if (won || stroke.current || (e.button !== 0 && e.button !== 2)) return
    const i = cellAt(e)
    field.current.setPointerCapture?.(e.pointerId)
    stroke.current = { id: `${e.pointerId}-${e.timeStamp}`, pointer: e.pointerId, from: i, at: i, base: marks, tool: toolOf(e, tool), axis: null }
    setAim(i)
    onStart()
    onPaint(paint(marks, [i], stroke.current.tool), stroke.current.id, 1)
  }
  const move = (e) => {
    if (won) return
    const s = stroke.current
    if (!s) { if (e.pointerType === 'mouse') { const i = cellAt(e); if (i !== aim) setAim(i) } return }
    if (e.pointerId !== s.pointer) return
    const i = cellAt(e)
    if (i === s.at) return
    s.at = i
    const { axis, cells } = lineOf(w, s.from, i, s.axis)
    s.axis = axis
    const end = cells[cells.length - 1]
    if (end !== s.end) { s.end = end; setAim(end); onPaint(paint(s.base, cells, s.tool), s.id, cells.length) }
  }
  const up = (e) => { if (stroke.current?.pointer === e.pointerId) stroke.current = null }
  // A screen reader's click brings no pointer events with it.
  const click = (e) => { const i = e.target.dataset?.i; if (i != null && e.detail === 0 && !won) { onStart(); onPaint(paint(marks, [Number(i)], toolOf({ button: 0 }, tool)), null, 1) } }

  const at = won ? null : cursor.on ? cursor.r * w + cursor.c : aim
  const [r, c] = at != null ? [Math.floor(at / w), at % w] : [-1, -1]
  const digits = (l) => cellsOf(puzzle, l).map((i) => marks[i]).join('')
  const flags = (set, row) => Array.from({ length: w }, (_, k) => (set.includes(row * w + k) ? '1' : '0')).join('')
  const { type, gx, gy, across, down: deep } = measure(puzzle)

  return (
    <div
      className="ng-frame" data-won={won ? '' : undefined}
      style={{ '--w': w, '--h': h, '--group': w % 5 ? 4 : 5, '--gx': gx, '--gy': gy, '--type': type, '--across': across, '--deep': deep, '--rim': RIM }}
    >
      <div className="ng-corner">{!won && <Preview w={w} h={h} marks={marks} />}</div>
      <div className="ng-columns">{clues.slice(h).map((clue, k) => <Clue key={k} name={lineName(puzzle, h + k)} clue={clue} line={digits(h + k)} lit={k === c || hinted === h + k} />)}</div>
      <div className="ng-rows">{clues.slice(0, h).map((clue, k) => <Clue key={k} name={lineName(puzzle, k)} clue={clue} line={digits(k)} lit={k === r || hinted === k} />)}</div>
      <div
        ref={field} className="ng-field" role="grid" aria-label="Picture" tabIndex={0} aria-activedescendant={cursor.on ? `ng-${at}` : undefined}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={(e) => e.pointerType === 'mouse' && !stroke.current && setAim(null)} onClick={click} onContextMenu={(e) => e.preventDefault()}
      >
        {Array.from({ length: h }, (_, k) => <Row key={k} r={k} w={w} line={digits(k)} wrong={flags(wrong, k)} glow={flags(glow, k)} cursor={cursor.on && k === r ? c : -1} />)}
      </div>
      {at != null && <><i className="ng-band ng-band-row" style={{ '--n': r }} /><i className="ng-band ng-band-column" style={{ '--n': c }} /></>}
      {won && <Picture puzzle={puzzle} />}
    </div>
  )
}
