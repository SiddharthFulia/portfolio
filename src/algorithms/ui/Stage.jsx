// The drawing with everything that moves it: the views of a step, its sentence,
// the variables, and the controls. The sentence is the live text for screen
// readers; the drawing itself is hidden from them.
//
// Drawing, sentence and buttons are on the screen together: fit.js chooses how they
// stand, and the buttons stay at the lower edge as long as the stage is in view.
//
//   <Stage player={usePlayer(frames)} views={approach.views} strip={…} fill instead={…} />
//     strip     shown under the sentence on small screens: the lines of code of the step
//     fill      it is as high as the pane around it. The buttons lie at its lower edge, always
//               in the same place, and what has no room above them scrolls
//     answer    stands with the values from the last step on
//     instead   with `fill`: something else in the place of the drawing, moved by the same buttons
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ListOrdered, Pause, Play, RotateCcw } from 'lucide-react'
import { Button, Slider } from '../../components/ui'
import { still } from '../../components/redesign/motion'
import { useMedia } from '../../components/swarm/lib/hooks'
import Canvas, { useWidth } from '../scene/Canvas'
import { NARROW, rowsOf } from '../scene/layouts'
import { word } from '../scene/words'
import { arrange, beside } from './fit'
import Rich from './Rich'

const TONES = { now: 'in focus', pair: 'belongs together', good: 'fits, or part of the answer', kept: 'done or kept', bad: 'does not fit', gone: 'left out' }
const SPEEDS = [1, 1.5, 2, 0.5]

// Held sideways, a phone shows the drawing beside the rest (library.css has the same line).
const SIDEWAYS = '(orientation: landscape) and (max-height: 500px) and (min-width: 600px) and (max-width: 999px)'

// The width of the stage and the height that is there for it: of the screen with all bars of the browser
// on it, so that nothing changes when they go, or of the pane it stands in. `bar` is what is covered of it:
// above by the navigation, below by the switch between question and code (--dock).
function useSpace(fill) {
  const box = useRef(null), [space, setSpace] = useState(null)
  useLayoutEffect(() => {
    const look = () => {
      const el = box.current
      if (!el.clientWidth) return // out of sight, for example behind another tab
      const pane = fill ? el : el.closest('[data-pane]'), rule = document.createElement('i')
      rule.style.cssText = 'position:fixed;top:0;height:100svh;visibility:hidden'
      if (!pane) document.body.append(rule)
      const style = getComputedStyle(el), px = (x) => parseFloat(x) || 0
      const next = { wide: el.clientWidth, high: pane?.clientHeight ?? (rule.offsetHeight || window.innerHeight), bar: pane ? 0 : px(style.scrollMarginTop) + px(style.getPropertyValue('--dock')) }
      rule.remove()
      setSpace((old) => (old && Object.keys(next).every((k) => old[k] === next[k]) ? old : next))
    }
    const see = new ResizeObserver(look)
    look()
    see.observe(box.current)
    window.addEventListener('resize', look)
    return () => { see.disconnect(); window.removeEventListener('resize', look) }
  }, [fill])
  return [box, space]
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
    if ((v?.shape?.of ?? v?.shape)?.length > 2) used.add(v.shape.tone ?? 'good')
    for (const [, , tone] of v?.lines ?? []) if (tone) used.add(tone)
    if (v?.arrows?.length) used.add('now')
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

export default function Stage({ player, views, strip, fill = false, instead, answer }) {
  const { frames, i, frame, last, playing, touched, speed } = player
  const [listed, setListed] = useState(false)
  const id = useId()
  const flat = useMedia(SIDEWAYS) && !fill, narrow = useMedia('(max-width: 559px)') && !fill
  const parts = useMemo(() => Object.entries(views).map(([name, view]) => ({ name, view, states: frames.map((f) => f.views[name]).filter(Boolean) })).filter((p) => p.states.length), [views, frames])
  const rows = useMemo(() => rowsOf(parts), [parts]), mates = useRef(new Set()).current
  const kin = parts.filter((p) => p.view.type === 'row').length > 1 ? { rows, mates } : {}
  const tones = useMemo(() => usedTones(frames), [frames])
  const values = useMemo(() => valuesOf(frames), [frames])
  // Room for the longest sentence, so that nothing below it jumps. One that is a little shorter may break into more lines.
  const [longest, ...nearly] = useMemo(() => {
    const all = [...new Set(frames.map((f) => f.say))].sort((a, b) => b.length - a.length)
    return all.filter((say, n) => n < 8 && say.length > all[0].length - 45)
  }, [frames])
  const [box, space] = useSpace(fill), { place } = player
  const here = useCallback((el) => { box.current = el; place(el) }, [box, place])
  const { side, sheet, tight, low, scale, share, left } = useMemo(() => {
    if (!space) return { side: flat, low: true, scale: 1 }
    if (flat) return { side: true, low: true, ...beside(parts, space.wide - Math.max(282, space.wide * 0.41) - 25, space.high) }
    return arrange(parts, { ...space, narrow, fill, say: longest, chips: [...values.map((v) => v.name.length + v.room), ...(answer === undefined ? [] : [Math.min(40, answer.length + 6)])], tones: tones.map((t) => TONES[t].length) })
  }, [space, flat, narrow, fill, parts, longest, values, tones, answer])
  // Where the bar with the buttons is short it has one row, and what is needed least stands below it.
  const slim = space && space.wide < (fill ? 560 : 500), small = slim || (!fill && (side || narrow)), paired = side && !instead && !(fill && listed)
  const ms = still() ? 0 : Math.min(420, 420 / speed)
  const square = '!h-12 !min-h-[44px] !w-12 !min-w-0 !p-0'
  const legend = tones.length > 0 && !instead && <ul className="alg-legend" aria-hidden>{tones.map((t) => <li key={t}><i data-tone={t} />{TONES[t]}</li>)}</ul>
  const more = (
    <>
      {!(fill && slim) && <Button className={`alg-over-again ${square}`} onClick={player.restart} icon={<RotateCcw size={17} />} aria-label="Start over" title="Start over (R)" />}
      <Button className="!h-12 !min-h-[44px] !min-w-[56px] !px-2 font-mono" onClick={() => player.setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} aria-label={`Speed ${speed}, press to change`} title="Speed">{speed}×</Button>
    </>
  )
  const steps = (
    <ol id={id} hidden={!listed} className="alg-steps">
      {listed && frames.map((f, n) => <li key={n}><Button variant="bare" data-on={n === i || undefined} aria-current={n === i ? 'step' : undefined} onClick={() => player.seek(n)}><b>{n + 1}</b><span><Rich>{f.say}</Rich></span></Button></li>)}
    </ol>
  )
  const list = { 'aria-expanded': listed, 'aria-controls': id, onClick: () => setListed(!listed) }

  const draw = (some) => space && some.map((p) => <View key={p.name} view={p.view} states={p.states} state={frame.views[p.name]} scale={scale} ms={ms} {...(p.view.type === 'row' && kin)} />)

  return (
    <div className="alg-stage topic-stage" ref={here} data-side={paired || undefined} data-sheet={(!fill && sheet) || undefined} data-tight={tight || undefined} data-fill={fill || undefined}>
      <div className="alg-ground topic-viz" data-lenis-prevent={fill || undefined}>
        {fill && steps}
        {fill && listed ? null : instead ?? (
          <div className="alg-views" data-two={left ? '' : undefined} style={left ? { gridTemplateColumns: `minmax(0, ${share}fr) minmax(0, ${1 - share}fr)` } : undefined}>
            {left ? [true, false].map((first) => <div key={first ? 'left' : 'right'}>{draw(parts.filter((_, n) => left.includes(n) === first))}</div>) : draw(parts)}
          </div>
        )}
        {(fill ? !paired && !listed && !low : !low) && legend}
      </div>
      <div className="alg-below">
        <div className="alg-words">
          <div className="alg-say">
            {[longest, ...nearly].map((say) => <p key={say} aria-hidden className="alg-room"><Rich>{say}</Rich></p>)}
            <p aria-live={touched && !playing ? 'polite' : 'off'}><span className="sr-only">Step {i + 1} of {last + 1}. </span><Rich>{frame.say}</Rich></p>
          </div>
          {(values.length > 0 || answer !== undefined) && (
            <dl className="alg-vars">
              {values.map(({ name, room, at }) => (
                <div key={name} data-off={name in frame.vars ? undefined : ''} data-new={at[i].fresh || undefined}>
                  <dt>{name}</dt>
                  <dd style={{ minWidth: `${room}ch` }}>{at[i].was && <span aria-hidden className="alg-was">{at[i].was} → </span>}{at[i].now}</dd>
                </div>
              ))}
              {answer !== undefined && <div className="alg-end" data-on={i === last || undefined} aria-hidden={i < last || undefined}><dt>Answer</dt><dd title={answer}>{answer}</dd></div>}
            </dl>
          )}
          {strip}
          {fill && paired && legend}
        </div>
        <div className="alg-controls" data-own-corner role="group" aria-label="Steps">
          <Button className={square} disabled={i === 0} onClick={() => player.go(-1)} icon={<ChevronLeft size={20} />} aria-label="Step back" title="Step back (left arrow)" />
          <Button variant="primary" className={small ? square : 'alg-play !h-12 !min-h-[44px] !min-w-[104px] !px-4'} onClick={player.toggle} icon={playing ? <Pause size={18} /> : <Play size={18} />} aria-label={playing ? 'Pause' : 'Play'} title="Play and pause (space bar)">{small ? null : playing ? 'Pause' : 'Play'}</Button>
          <Button className={square} disabled={i === last} onClick={() => player.go(1)} icon={<ChevronRight size={20} />} aria-label="Step forward" title="Step forward (right arrow)" />
          <div className="alg-track">
            <Slider accent="amber" min={0} max={Math.max(1, last)} step={1} value={i} onChange={player.seek} tooltip={{ open: false }} ariaLabelForHandle="Step" />
            <span className="alg-count">{i + 1} / {last + 1}</span>
          </div>
          {(fill || !small) && more}
          {fill && <Button variant={listed ? 'tonal' : 'secondary'} className={square} icon={<ListOrdered size={18} />} aria-label={listed ? 'Hide the text' : 'Read all steps as text'} title={listed ? 'Hide the text' : 'Read all steps as text'} {...list} />}
        </div>
        {!fill && (
          <>
            <div className="alg-more">
              {small && more}
              <Button variant="subtle" className="!min-h-[44px] !px-2" icon={small ? undefined : <ListOrdered size={17} />} {...list}>{listed ? 'Hide the text' : 'Read all steps as text'}</Button>
            </div>
            {low && legend}
            {steps}
          </>
        )}
      </div>
    </div>
  )
}
