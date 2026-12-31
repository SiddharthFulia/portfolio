// The drawing with everything that moves it: the views of a step, its sentence,
// the variables, and the controls. The sentence is the live text for screen
// readers; the drawing itself is hidden from them.
//
//   <Stage player={usePlayer(frames)} views={approach.views} strip={…}>
//     strip   shown under the sentence on small screens: the lines of code of the step
import { useId, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ListOrdered, Pause, Play, RotateCcw } from 'lucide-react'
import { Button, Slider } from '../../components/ui'
import { still } from '../../components/redesign/motion'
import { useMedia } from '../../components/swarm/lib/hooks'
import Canvas, { useWidth } from '../scene/Canvas'
import { LAYOUTS, NARROW, rowsOf } from '../scene/layouts'
import { word } from '../scene/words'
import { SMALLEST, beside } from './beside'
import Rich from './Rich'

const TONES = { now: 'in focus', pair: 'belongs together', good: 'fits, or part of the answer', kept: 'done or kept', bad: 'does not fit', gone: 'left out' }
const SPEEDS = [1, 1.5, 2, 0.5]

// How much of the height a phone has left for the drawing: the bar, the values and
// three lines of text have to stay in sight with it. Letters get no smaller than this.
const REST = 292
const fitting = (parts, width) => {
  const rows = rowsOf(parts), tall = parts.reduce((sum, p) => sum + LAYOUTS[p.view.type].plan(p.states, width, p.view, p.view.type === 'row' ? rows : undefined).h + 46, 0)
  return Math.max(SMALLEST, Math.min(1, (window.innerHeight - REST) / tall))
}
// Held sideways, a phone shows the drawing beside the rest (library.css has the same line).
const SIDEWAYS = '(orientation: landscape) and (max-height: 500px) and (min-width: 600px) and (max-width: 1099px)'

function View({ view, states, state, ...look }) {
  const [box, width] = useWidth()
  return (
    <div className="alg-view" data-narrow={NARROW.has(view.type) || undefined} style={state ? undefined : { visibility: 'hidden' }}>
      <p className="alg-label">{view.label}</p>
      <div ref={box}><Canvas view={view} states={states} state={state ?? states[0]} width={width} {...look} /></div>
    </div>
  )
}

function usedTones(frames) {
  const used = new Set()
  for (const f of frames) for (const v of Object.values(f.views)) {
    for (const from of [v?.tone, v?.paths]) for (const [name, ids] of Object.entries(from ?? {})) if (ids?.length) used.add(name)
    if (v?.shape?.tone) used.add(v.shape.tone)
  }
  return Object.keys(TONES).filter((t) => used.has(t))
}

// What each value is in each step. One that has just changed says what it was before, as long as both are short,
// and there is room for the longest from the start, so that nothing below it jumps. A new answer replaces no old one.
// What only the first step names (n, k, a limit) holds for all the others too, so it stays.
function valuesOf(frames) {
  const text = (f, name) => (name in f.vars ? word(f.vars[name]) || '–' : '–')
  return [...new Set(frames.flatMap((f) => Object.keys(f.vars)))].map((name) => {
    const holds = name in frames[0].vars && !frames.some((f, n) => n && name in f.vars && (n < frames.length - 1 || text(f, name) !== text(frames[0], name)))
    const at = frames.map((f, n) => {
      if (holds) return { now: text(frames[0], name), fresh: false, was: '' }
      const now = text(f, name), old = n ? text(frames[n - 1], name) : now, fresh = now !== old && now !== '–'
      return { now, fresh, was: fresh && name !== 'answer' && old !== '–' && old.length < 5 && now.length < 5 ? old : '' }
    })
    return { name, at, room: Math.min(11, Math.max(...at.map(({ now, was }) => now.length + (was ? was.length + 3 : 0)))) }
  })
}

export default function Stage({ player, views, strip, sticky = false }) {
  const { frames, i, frame, last, playing, touched, speed } = player
  const [listed, setListed] = useState(false)
  const id = useId()
  // On a phone the bar at the bottom has one row, and what is needed least stands below it.
  const flat = useMedia(SIDEWAYS), narrow = useMedia('(max-width: 559px)'), small = flat || narrow
  const parts = useMemo(() => Object.entries(views).map(([name, view]) => ({ name, view, states: frames.map((f) => f.views[name]).filter(Boolean) })).filter((p) => p.states.length), [views, frames])
  const rows = useMemo(() => rowsOf(parts), [parts]), mates = useRef(new Set()).current
  const kin = parts.filter((p) => p.view.type === 'row').length > 1 ? { rows, mates } : {}
  const tones = useMemo(() => usedTones(frames), [frames])
  const values = useMemo(() => valuesOf(frames), [frames])
  // Room for the longest sentence, so that nothing below it jumps.
  const longest = useMemo(() => frames.reduce((a, f) => (f.say.length > a.length ? f.say : a), ''), [frames])
  const [space, width] = useWidth()
  const { scale, share, left } = useMemo(() => (!width || !small ? { scale: 1 } : flat ? beside(parts, width, window.innerHeight) : { scale: fitting(parts, width) }), [small, flat, width, parts])
  const ms = still() ? 0 : Math.min(420, 420 / speed)
  const square = '!h-12 !w-12 !min-w-0 !p-0'
  const legend = tones.length > 0 && <ul className="alg-legend" aria-hidden>{tones.map((t) => <li key={t}><i data-tone={t} />{TONES[t]}</li>)}</ul>
  const more = (
    <>
      <Button className={square} onClick={player.restart} icon={<RotateCcw size={17} />} aria-label="Start over" title="Start over (R)" />
      <Button className="!h-12 !min-w-[56px] !px-2 font-mono" onClick={() => player.setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} aria-label={`Speed ${speed}, press to change`} title="Speed">{speed}×</Button>
    </>
  )

  const draw = (list) => list.map((p) => <View key={p.name} view={p.view} states={p.states} state={frame.views[p.name]} scale={scale} ms={ms} {...(p.view.type === 'row' && kin)} />)

  return (
    <div className="alg-stage topic-stage" ref={player.place}>
      <div className="alg-ground topic-viz">
        <div ref={space} className="alg-views" data-two={left ? '' : undefined} style={left ? { gridTemplateColumns: `minmax(0, ${share}fr) minmax(0, ${1 - share}fr)` } : undefined}>
          {left ? [true, false].map((here) => <div key={here ? 'left' : 'right'}>{draw(parts.filter((_, n) => left.includes(n) === here))}</div>) : draw(parts)}
        </div>
        {!small && legend}
      </div>
      <div className="alg-below">
        <div className="alg-say">
          <p aria-hidden className="alg-room"><Rich>{longest}</Rich></p>
          <p aria-live={touched && !playing ? 'polite' : 'off'}><span className="sr-only">Step {i + 1} of {last + 1}. </span><Rich>{frame.say}</Rich></p>
        </div>
        {values.length > 0 && (
          <dl className="alg-vars">
            {values.map(({ name, room, at }) => (
              <div key={name} data-off={name in frame.vars ? undefined : ''} data-new={at[i].fresh || undefined}>
                <dt>{name}</dt>
                <dd style={{ minWidth: `${room}ch` }}>{at[i].was && <span aria-hidden className="alg-was">{at[i].was} → </span>}{at[i].now}</dd>
              </div>
            ))}
          </dl>
        )}
        {strip}
        <div className={`alg-controls ${sticky || flat ? 'alg-sticky' : ''}`} data-own-corner role="group" aria-label="Steps">
          <Button className={square} disabled={i === 0} onClick={() => player.go(-1)} icon={<ChevronLeft size={20} />} aria-label="Step back" title="Step back (left arrow)" />
          <Button variant="primary" className={small ? square : '!h-12 !min-w-[104px] !px-4'} onClick={player.toggle} icon={playing ? <Pause size={18} /> : <Play size={18} />} aria-label={playing ? 'Pause' : 'Play'} title="Play and pause (space bar)">{small ? null : playing ? 'Pause' : 'Play'}</Button>
          <Button className={square} disabled={i === last} onClick={() => player.go(1)} icon={<ChevronRight size={20} />} aria-label="Step forward" title="Step forward (right arrow)" />
          <div className="alg-track">
            <Slider accent="amber" min={0} max={Math.max(1, last)} step={1} value={i} onChange={player.seek} tooltip={{ open: false }} ariaLabelForHandle="Step" />
            <span className="alg-count">{i + 1} / {last + 1}</span>
          </div>
          {!small && more}
        </div>
        <div className="alg-more">
          {small && more}
          <Button variant="subtle" className="!min-h-[44px] !px-2" icon={small ? undefined : <ListOrdered size={17} />} aria-expanded={listed} aria-controls={id} onClick={() => setListed(!listed)}>{listed ? 'Hide the text' : 'Read all steps as text'}</Button>
        </div>
        {small && legend}
        <ol id={id} hidden={!listed} className="alg-steps">
          {listed && frames.map((f, n) => <li key={n}><Button variant="bare" data-on={n === i || undefined} aria-current={n === i ? 'step' : undefined} onClick={() => player.seek(n)}><b>{n + 1}</b><span><Rich>{f.say}</Rich></span></Button></li>)}
        </ol>
      </div>
    </div>
  )
}
