import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { asImage, crossing, shading } from '../../../components/arcade/puzzle/pencil'
import { speck } from '../../../components/arcade/sprite'
import Loupe from '../../../components/arcade/puzzle/Loupe'
import LyingPencil, { pencilCursor } from '../../../components/arcade/puzzle/LyingPencil'
import Sheet from '../../../components/arcade/puzzle/Sheet'
import { cellsOf, clueState, CROSS, FILL, lineName, runsOf } from './engine'
import Finale from './Finale'
import Reason from './Reason'
import { lineOf, paint, runAt, toolOf } from './stroke'

const SAY = ['empty', 'filled', 'crossed']
const SMALL = 34 // px: under that a finger covers more than one cell
const HOLD = 230 // ms on such a cell until the loupe comes
const CURSORS = { [FILL]: pencilCursor('lead'), [CROSS]: pencilCursor('blue') }

// Nine ways to shade a cell and five to cross one, so that no two next to each
// other look printed. A style sheet, because as variables on 150 cells these
// long pictures would be read anew with every change.
const SHADES = Array.from({ length: 9 }, (_, k) => asImage([shading(0, 0, k, 7, 0.12), '#6b6774', 0.2], [shading(0, 0, k + 300, 12, 0.07), '#36333e', 0.085]))
const CROSSES = Array.from({ length: 5 }, (_, k) => asImage([crossing(0, 0, k), '#837a6c', 0.065]))
const LOOKS = [...SHADES.map((x, k) => `.ng-cell[data-shade='${k}']::before{background-image:${x}}`), ...CROSSES.map((x, k) => `.ng-cell[data-cross='${k}']::after{background-image:${x}}`)].join('')
const some = (i, n) => Math.floor(speck(i, 3) * n)

// `line` holds one digit per cell, so a row draws again only when it changes.
// `turns` says how long each changed cell waits for the one before it, in ms.
const Row = memo(function Row({ r, w, line, turns, wrong }) {
  const wait = turns ? turns.split(',') : null
  return (
    <div role="row" className="contents">
      {[...line].map((mark, c) => {
        const i = r * w + c
        return (
          <button
            key={c} type="button" role="gridcell" tabIndex={-1} className="ng-cell" id={`ng-${i}`} data-i={i} data-mark={mark}
            data-shade={some(i, 9)} data-cross={some(i, 5)} style={wait?.[c] > 0 ? { '--turn': `${wait[c]}ms` } : undefined}
            aria-label={`Row ${r + 1}, column ${c + 1}, ${SAY[mark]}${wrong[c] === '1' ? ', wrong' : ''}`}
          />
        )
      })}
    </div>
  )
})

// The cells around the one in the loupe, in its own units.
const Near = ({ i, w, h, marks }) => Array.from({ length: 25 }, (_, k) => [(i % w) + (k % 5) - 2, Math.floor(i / w) + Math.floor(k / 5) - 2]).map(([c, r]) => {
  if (c < 0 || r < 0 || c >= w || r >= h) return null
  const mark = marks[r * w + c]
  return <g key={`${c} ${r}`}><path className="loupe-rules" d={`M${c} ${r}h1v1h-1z`} />{mark > 0 && <path className={mark === FILL ? 'loupe-fill' : 'loupe-cross'} d={mark === FILL ? shading(c, r, r * w + c, 9) : crossing(c, r, r * w + c)} />}</g>
})

const Clue = memo(function Clue({ name, clue, line, lit }) {
  const { broken, done } = useMemo(() => clueState(clue, [...line].map(Number)), [clue, line])
  return (
    <div className="ng-clue" role="note" aria-label={`${name}: ${clue.join(' ')}${broken ? ', broken' : done.every(Boolean) ? ', done' : ''}`} data-lit={lit ? '' : undefined} data-broken={broken ? '' : undefined}>
      {clue.map((n, k) => <span key={k} data-done={done[k] ? '' : undefined}>{n}</span>)}
    </div>
  )
})

// The picture so far, one pixel per cell, in the corner between the numbers.
function Preview({ w, h, marks }) {
  const d = marks.map((x, i) => (x === FILL ? `M${i % w} ${Math.floor(i / w)}h1v1h-1z` : '')).join('')
  return <svg viewBox={`-0.5 -0.5 ${w + 1} ${h + 1}`} aria-hidden="true"><path d={d} /></svg>
}

const RIM = 0.3 // paper left over on the right and below, in cells

// The size of the board in cells: the picture, and the numbers beside and above
// it. They grow with the cells, a little less on a small picture. `gx` and `gy`
// are the room the longest clues need, in letter sizes.
export function measure({ w, h, clues }) {
  const type = Math.min(0.6, 0.18 + Math.max(w, h) * 0.028), most = (list, em) => Math.max(...list.map(em))
  const gx = most(clues.slice(0, h), (x) => x.join('').length * 0.62 + (x.length - 1) * 0.38 + 0.9), gy = most(clues.slice(h), (x) => x.length * 1.15 + 0.45)
  return { type, gx, gy, across: w + gx * type + RIM, down: h + gy * type + RIM }
}

// What the last step did: which cell waits how long for its turn, so that a run
// is drawn in one go and undone the way it came, and which lines it finished. A
// new puzzle gets a new `sheet`: nothing on it is left to rub out.
function useStep(puzzle, marks, pace) {
  const right = (m) => puzzle.clues.map((clue, l) => String(runsOf(cellsOf(puzzle, l).map((i) => m[i]))) === String(clue))
  const [step, setStep] = useState(() => ({ puzzle, marks, right: right(marks), wait: null, finished: [], n: 0, sheet: 0 }))
  if (step.marks === marks) return step
  const now = right(marks), changed = marks.flatMap((v, i) => (v !== step.marks[i] ? [i] : [])), wait = Array(marks.length).fill(0)
  if (changed.every((i) => !marks[i])) changed.reverse()
  changed.forEach((i, n) => { wait[i] = Math.round(n * Math.min(pace, 800 / changed.length)) })
  const same = step.puzzle === puzzle, finished = same ? now.flatMap((v, l) => (v && !step.right[l] && puzzle.clues[l][0] ? [l] : [])) : []
  const next = { puzzle, marks, right: now, wait: same && changed.length > 1 ? wait : null, finished, n: step.n + 1, sheet: step.sheet + (same ? 0 : 1) }
  setStep(next)
  return next
}

// `told` is what a hint or a check points at, `lesson` the same for a move that
// is still to be made: its cells stay open, and a pencil shows the stroke.
export default function Board({ puzzle, marks, won, tool, told, lesson, cursor, run, onPaint, onStart }) {
  const { w, h, clues } = puzzle
  const [aim, setAim] = useState(null)
  const [drawn, setDrawn] = useState(null) // the run under the pointer: { i, n, touch }
  const [near, setNear] = useState(null) // the cell in the loupe, and where the finger is
  const field = useRef(null), stroke = useRef(null)
  const step = useStep(puzzle, marks, told?.pace ?? 22)

  // A quick drag is a fling to the browser, which then swallows the next tap
  // anywhere on the page. The pointer events below still come through.
  useEffect(() => {
    const el = field.current, hold = (e) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => { el.removeEventListener('touchstart', hold); clearTimeout(stroke.current?.timer) }
  }, [])

  // The cell under a pointer; a drag that leaves the field stays on its edge.
  // The box is measured once per stroke: asking again makes the browser lay out.
  const spot = (e) => { const box = stroke.current?.box ?? field.current.getBoundingClientRect(); return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height, box.width / w] }
  const cellAt = (e) => { const [x, y] = spot(e), fit = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v * n))); return fit(y, h) * w + fit(x, w) }
  const lay = (s, cells) => {
    const next = paint(s.base, cells, s.tool), end = cells[cells.length - 1], n = next[s.from] === FILL ? runAt(next, w, h, end, s.axis) : cells.length
    if (cells.length > 1) setDrawn({ i: end, n, touch: s.touch })
    onPaint(next, s.id, n)
  }
  const look = (e, i) => { const [x, y] = spot(e); setNear({ i, place: [Math.min(1, Math.max(0, x)) * 100, Math.min(1, Math.max(0, y)) * 100] }) }

  const down = (e) => {
    if (won || stroke.current || (e.button !== 0 && e.button !== 2)) return
    const i = cellAt(e), touch = e.pointerType !== 'mouse'
    field.current.setPointerCapture?.(e.pointerId)
    const s = stroke.current = { id: `${e.pointerId}-${e.timeStamp}`, pointer: e.pointerId, from: i, at: i, base: marks, tool: toolOf(e, tool), axis: null, touch, box: field.current.getBoundingClientRect() }
    setAim(i)
    onStart()
    // Small cells: a tap marks when the finger goes, a drag from its first step
    // on, and a finger that stays gets the loupe and marks what it ends on.
    if (touch && spot(e)[2] < SMALL) { s.open = true; s.timer = setTimeout(() => { s.loupe = true; look(e, i) }, HOLD) } else lay(s, [i])
  }
  const move = (e) => {
    if (won) return
    const s = stroke.current, i = cellAt(e)
    if (!s) { if (e.pointerType === 'mouse' && i !== aim) setAim(i); return }
    if (e.pointerId !== s.pointer) return
    if (s.loupe) { s.from = i; setAim(i); look(e, i); return }
    if (i === s.at) return
    clearTimeout(s.timer)
    s.open = false
    s.at = i
    const { axis, cells } = lineOf(w, s.from, i, s.axis), end = cells[cells.length - 1]
    s.axis = axis
    if (end !== s.end) { s.end = end; setAim(end); lay(s, cells) }
  }
  const up = (e) => {
    const s = stroke.current
    if (s?.pointer !== e.pointerId) return
    clearTimeout(s.timer)
    stroke.current = null
    setNear(null)
    setDrawn(null)
    if (s.open && e.type !== 'pointercancel') lay(s, [s.from])
  }
  // A screen reader's click brings no pointer events with it.
  const click = (e) => { const i = e.target.dataset?.i; if (i != null && e.detail === 0 && !won) { onStart(); onPaint(paint(marks, [Number(i)], toolOf({ button: 0 }, tool)), null, 1) } }

  const at = won ? null : cursor.on ? cursor.r * w + cursor.c : aim
  const [r, c] = at != null ? [Math.floor(at / w), at % w] : [-1, -1]
  const digits = (l) => cellsOf(puzzle, l).map((i) => marks[i]).join('')
  const turnsOf = (row) => { const some = step.wait?.slice(row * w, row * w + w); return some?.some(Boolean) ? some.join(',') : '' }
  const flags = (set, row) => Array.from({ length: w }, (_, k) => (set?.includes(row * w + k) ? '1' : '0')).join('')
  const { type, gx, gy, across, down: deep } = measure(puzzle)
  const shown = won ? null : told ?? lesson, count = drawn ?? run
  const rules = (step5) => Array.from({ length: w - 1 }, (_, k) => k + 1).filter((k) => (k % (w % 5 ? 4 : 5) === 0) === step5).map((k) => `M${k} 0V${h}`).join('') + Array.from({ length: h - 1 }, (_, k) => k + 1).filter((k) => (k % (w % 5 ? 4 : 5) === 0) === step5).map((k) => `M0 ${k}H${w}`).join('')

  return (
    <Sheet
      of={puzzle} className="ng-frame" data-won={won ? '' : undefined}
      style={{ '--w': w, '--h': h, '--gx': gx, '--gy': gy, '--type': type, '--across': across, '--deep': deep, '--rim': RIM }}
    >
      <style>{LOOKS}</style>
      <div className="ng-corner">{!won && <Preview w={w} h={h} marks={marks} />}</div>
      <div className="ng-layer">{at != null && <><i className="ng-band ng-band-row" style={{ '--n': r }} /><i className="ng-band ng-band-column" style={{ '--n': c }} /></>}</div>
      <div key={`c${step.sheet}`} className="ng-columns">{clues.slice(h).map((clue, k) => <Clue key={k} name={lineName(puzzle, h + k)} clue={clue} line={digits(h + k)} lit={shown?.line === h + k} />)}</div>
      <div key={`r${step.sheet}`} className="ng-rows">{clues.slice(0, h).map((clue, k) => <Clue key={k} name={lineName(puzzle, k)} clue={clue} line={digits(k)} lit={shown?.line === k} />)}</div>
      <div
        ref={field} className="ng-field" role="grid" aria-label={`Picture, ${h} rows and ${w} columns`} tabIndex={0} aria-activedescendant={cursor.on ? `ng-${at}` : undefined} style={{ cursor: won ? undefined : CURSORS[tool] }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={(e) => e.pointerType === 'mouse' && !stroke.current && setAim(null)} onClick={click} onContextMenu={(e) => e.preventDefault()}
      >
        {Array.from({ length: h }, (_, k) => <Row key={`${step.sheet}-${k}`} r={k} w={w} line={digits(k)} turns={turnsOf(k)} wrong={flags(told?.wrong, k)} />)}
        <div className="ng-layer">
          <i className="sheet-tooth" />
          <svg className="ng-rules" viewBox={`0 0 ${w} ${h}`} aria-hidden="true"><path className="ng-rule" d={rules(false)} /><path className="ng-rule ng-rule-strong" d={rules(true)} /></svg>
        </div>
        <div className="ng-layer ng-over">
          {!won && step.finished.map((l) => <i key={`${step.n}-${l}`} className="ng-settle" data-way={l < h ? 'row' : 'column'} style={{ '--n': l < h ? l : l - h }} />)}
          {cursor.on && !won && <i className="ng-cursor" style={{ '--c': c, '--r': r }} />}
          {shown && <Reason key={shown.id} w={w} h={h} {...shown} open={!told} />}
          {shown?.path && !stroke.current && <LyingPencil key={`p${shown.id}`} w={w} h={h} path={shown.path} tone={shown.value === CROSS ? 'blue' : 'lead'} again={!told} step={shown.pace} />}
          {count && !won && <b className="ng-count" data-touch={count.touch || undefined} style={{ '--c': count.i % w, '--r': Math.floor(count.i / w) }}>{count.n}</b>}
          {near && <Loupe at={[near.i % w, Math.floor(near.i / w)]} place={near.place}><Near i={near.i} w={w} h={h} marks={marks} /></Loupe>}
        </div>
      </div>
      {won && <><Finale puzzle={puzzle} /><p className="ng-caption">{puzzle.name}</p></>}
    </Sheet>
  )
}
