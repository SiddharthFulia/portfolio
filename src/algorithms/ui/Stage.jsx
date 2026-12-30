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
import Rich from './Rich'

const TONES = { now: 'in focus', pair: 'belongs together', good: 'fits, or part of the answer', kept: 'done or kept', bad: 'does not fit', gone: 'left out' }
const SPEEDS = [1, 1.5, 2, 0.5]

// How much of the height a phone has left for the drawing: the bar, the values and
// three lines of text have to stay in sight with it. Letters get no smaller than this.
const REST = 292, SMALLEST = 0.82
const fitting = (parts, width) => {
  const rows = rowsOf(parts), tall = parts.reduce((sum, p) => sum + LAYOUTS[p.view.type].plan(p.states, width, p.view, p.view.type === 'row' ? rows : undefined).h + 46, 0)
  return Math.max(SMALLEST, Math.min(1, (window.innerHeight - REST) / tall))
}
// Held sideways, a phone shows the drawing beside the rest (library.css has the same line).
// Then it may take the whole height, less the edge and a label for each view.
const SIDEWAYS = '(orientation: landscape) and (max-height: 500px) and (min-width: 600px) and (max-width: 1099px)'
const fittingBeside = (parts, width) => {
  const rows = rowsOf(parts), room = window.innerHeight - 20 - parts.length * 29
  const tall = (k) => parts.reduce((sum, p) => sum + LAYOUTS[p.view.type].plan(p.states, width / k, p.view, p.view.type === 'row' ? rows : undefined).h * k, 0)
  return [1, 0.94, 0.88].find((k) => tall(k) <= room) ?? SMALLEST
}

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
  const names = useMemo(() => [...new Set(frames.flatMap((f) => Object.keys(f.vars)))], [frames])
  // Room for the longest sentence, so that nothing below it jumps.
  const longest = useMemo(() => frames.reduce((a, f) => (f.say.length > a.length ? f.say : a), ''), [frames])
  const [space, width] = useWidth()
  const scale = useMemo(() => (!width || !small ? 1 : flat ? fittingBeside(parts, width) : fitting(parts, width)), [small, flat, width, parts])
  const ms = still() ? 0 : Math.min(420, 420 / speed)
  const square = '!h-12 !w-12 !min-w-0 !p-0'
  const legend = tones.length > 0 && <ul className="alg-legend" aria-hidden>{tones.map((t) => <li key={t}><i data-tone={t} />{TONES[t]}</li>)}</ul>
  const more = (
    <>
      <Button className={square} onClick={player.restart} icon={<RotateCcw size={17} />} aria-label="Start over" title="Start over (R)" />
      <Button className="!h-12 !min-w-[56px] !px-2 font-mono" onClick={() => player.setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} aria-label={`Speed ${speed}, press to change`} title="Speed">{speed}×</Button>
    </>
  )

  return (
    <div className="alg-stage topic-stage" ref={player.place}>
      <div className="alg-ground topic-viz">
        <div ref={space} className="alg-views">{parts.map((p) => <View key={p.name} view={p.view} states={p.states} state={frame.views[p.name]} scale={scale} ms={ms} {...(p.view.type === 'row' && kin)} />)}</div>
        {!small && legend}
      </div>
      <div className="alg-below">
        <div className="alg-say">
          <p aria-hidden className="alg-room"><Rich>{longest}</Rich></p>
          <p aria-live={touched && !playing ? 'polite' : 'off'}><span className="sr-only">Step {i + 1} of {last + 1}. </span><Rich>{frame.say}</Rich></p>
        </div>
        {names.length > 0 && (
          <dl className="alg-vars">{names.map((n) => <div key={n} data-off={n in frame.vars ? undefined : ''}><dt>{n}</dt><dd>{n in frame.vars ? word(frame.vars[n]) || '–' : '–'}</dd></div>)}</dl>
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
