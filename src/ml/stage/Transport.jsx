// What moves a run: the bar with its buttons, the row of phases, and the sentence of the frame on show.
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { Button, Slider } from '../../components/ui'
import { readable } from '../core/fit.js'
import { told, words } from './fmt.js'
import { frameOf, placeOf, useRead, useSaid } from './read.js'
import './stage.css'

const SPEEDS = [1, 2, 4, 0.25, 0.5]
const steps = (n) => (n >= 1e6 ? n.toLocaleString('en-US', { notation: 'compact', maximumSignificantDigits: 4 }) : readable(n))

export function toEnd(run) { run.seek(run.count - 1); if (run.state === 'running') { if (!run.playing) run.play() } else if (run.playing) run.pause() }
export function restart(run) { run.seek(0); if (!run.playing) run.play() }
export const toggle = (run) => (run.playing ? run.pause() : run.play())

// The buttons, the slider and the speed are apart, so that a frame on its way draws the slider again and nothing else.
const Keys = memo(function Keys({ run }) {
  const [none, first, last, live, playing] = useRead(run, (r) => [!r.count, r.at <= 0, r.at >= r.count - 1, r.state === 'running', r.playing])
  return (
    <div className="mls-keys">
      <Button variant="subtle" className="mls-btn mls-again" disabled={none} onClick={() => restart(run)} icon={<RotateCcw size={18} />} aria-label="Start over" title="Start over (R)" />
      <Button variant="subtle" className="mls-btn" disabled={first} onClick={() => run.step(-1)} icon={<ChevronLeft size={22} />} aria-label="One step back" title="One step back (left arrow)" />
      <Button variant="primary" className="mls-play" disabled={none} onClick={() => toggle(run)} icon={playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />} aria-label={playing ? 'Pause' : 'Play'} title="Play and pause (space bar)" />
      <Button variant="subtle" className="mls-btn" disabled={last} onClick={() => run.step(1)} icon={<ChevronRight size={22} />} aria-label="One step forward" title="One step forward (right arrow)" />
      <Button variant="subtle" className="mls-btn" disabled={none || (last && !live)} onClick={() => toEnd(run)} icon={<SkipForward size={18} />} aria-label="To the end" title="To the end (End)" />
    </div>
  )
})
const Speed = memo(function Speed({ run }) {
  const speed = useRead(run, (r) => r.speed)
  return <Button variant="subtle" className="mls-btn mls-speed" onClick={() => run.setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} aria-label={`Speed ${speed}, press to change`} title="Speed">{speed}×</Button>
})
function Line({ run }) {
  const [at, count, live] = useRead(run, (r) => [placeOf(r), r.count, r.state === 'running'], 90), held = useRef(false)
  const last = Math.max(0, count - 1), f = frameOf(run, useSaid(run))
  // The steps of the model, as the sentence says them, and not the places in the list: a step can have several frames, and some have none.
  const step = f?.step ?? at, end = (live ? f?.of : null) ?? frameOf(run, last)?.step ?? last, whole = Math.max(step, end)
  const drag = (i) => { if (run.playing) { held.current = true; run.pause() } run.seek(i) }
  const let_go = () => { if (held.current && run.at < run.count - 1) run.play(); held.current = false }
  return (
    <div className="mls-track" data-live={live || undefined}>
      <Slider accent="amber" min={0} max={Math.max(1, last)} step={1} value={at} disabled={!count} onChange={drag} onChangeComplete={let_go} tooltip={{ open: false }} ariaLabelForHandle="Step" ariaValueTextFormatterForHandle={() => `Step ${frameOf(run, at)?.step ?? at} of ${whole}`} />
      <span className="mls-count">{count && whole > 0 ? <><b>{steps(step)}</b> <i>of {steps(whole)}</i></> : live ? 'Starting' : count ? null : 'No run yet'}</span>
    </div>
  )
}
export function Transport({ run, label = 'Training' }) {
  return <div className="mls-bar-box" role="group" aria-label={label} data-own-corner><Keys run={run} /><Line run={run} /><Speed run={run} /></div>
}

// Which phases the frames up to now have had, without going through all of them again.
function useSeen(run) {
  const mine = useRef({ frames: null, n: 0, ids: [] }), count = useRead(run, (r) => r.count, 250)
  return useMemo(() => {
    const s = mine.current
    if (s.frames !== run.frames || s.n > count) Object.assign(s, { frames: run.frames, n: 0, ids: [] })
    for (; s.n < count; s.n++) { const p = run.frames[s.n]?.phase; if (p && !s.ids.includes(p)) s.ids.push(p) }
    return [...s.ids]
  }, [run, count])
}

export function Phases({ run, phases }) {
  const seen = useSeen(run), last = useRef(0)
  // When it goes quickly several phases run in one blink: then all of them are lit, and nothing flickers.
  const at = useSaid(run), lit = useMemo(() => {
    const fast = run.playing && (run.pace ?? 4) > 2.2, from = fast && at > last.current ? Math.max(last.current + 1, at - 16) : at, on = []
    for (let j = from; j <= at; j++) { const p = run.frames[j]?.phase; if (p && !on.includes(p)) on.push(p) }
    last.current = at
    return on
  }, [run, at, run.frames, run.frames[at]]) // eslint-disable-line react-hooks/exhaustive-deps -- the frame itself too: the first one comes into the same list while `at` stays 0
  const over = useRead(run, (r) => r.count > 0 && r.state !== 'running' && r.state !== 'idle')
  const list = phases?.length ? phases.filter((p) => !over || seen.includes(p.id)) : seen.map((id) => ({ id, title: words(id) })) // after the run only those that came
  const go = useCallback((id) => { // the next one of its kind, and after the last the first again
    const { frames, count, at } = run
    for (let n = 1; n <= count; n++) { const i = (at + n) % count; if (frames[i]?.phase === id) { if (run.playing) run.pause(); run.seek(i); return } }
  }, [run])
  if (list.length < 2) return null
  return <Rail list={list} most={Math.max(list.length, phases?.length ?? 0)} lit={lit} seen={seen} go={go} />
}

const Station = memo(({ id, title, say, on, off, bare, go }) => <Button variant="bare" data-on={on || undefined} aria-current={on ? 'step' : undefined} aria-label={bare ? title : undefined} disabled={off} onClick={() => go(id)} title={say || `To the next one: ${title}`}><i aria-hidden="true" />{!bare && <span>{title}</span>}</Button>)
const STATION = 41, DOT = 44 // what a station needs beside its name, and the room of a dot without one
// All phases in one line at every width: with their names where these fit, else as dots with one name behind them, or below where
// there are many: the name of the phase that runs, or of the dot that is pointed at.
function Rail({ list, most, lit, seen, go }) {
  const box = useRef(null), all = useRef(null), [dot, setDot] = useState(0), [per, setPer] = useState(0), [over, setOver] = useState(null), key = list.map((p) => p.title).join('\n')
  useLayoutEffect(() => {
    const look = () => {
      const wide = [...all.current.children].map((e) => Math.ceil(e.getBoundingClientRect().width)), room = box.current.clientWidth + 14, left = box.current.clientWidth - 20 - Math.max(...wide) // the name has 9 px on both sides
      const finger = innerWidth < 700 || matchMedia('(pointer: coarse)').matches, one = Math.min(DOT, Math.floor(left / wide.length))
      setDot(wide.reduce((a, b) => a + b + STATION, 0) <= room ? 0 : one < (finger ? DOT : 32) ? 1 : one)
      // A finger needs 44 px: dots that don't fit beside each other stand in two rows then.
      const rows = finger ? Math.ceil(most / Math.max(1, Math.floor(box.current.clientWidth / DOT))) : 1
      setPer(rows > 1 ? Math.ceil(most / rows) : 0)
    }
    look()
    const see = new ResizeObserver(look)
    see.observe(box.current); see.observe(all.current)
    return () => see.disconnect()
  }, [key, most])
  const point = (e) => setOver(e.target.closest?.('li')?.dataset.id ?? null), named = list.find((p) => p.id === over) ?? list.find((p) => p.id === lit.at(-1))
  return (
    <div ref={box} className="mls-phases" data-tight={!dot ? undefined : dot === 1 ? 'below' : 'beside'} data-rows={(dot === 1 && per) || undefined} style={dot > 1 ? { '--dot': `${dot}px` } : dot && per ? { '--per': per, '--rows': Math.ceil(most / per) } : undefined}>
      <span ref={all} className="mls-rail-all" aria-hidden="true">{list.map((p) => <span key={p.id}>{p.title}</span>)}</span>
      <ol className="mls-rail" aria-label="Phases" onPointerOver={(e) => e.pointerType === 'mouse' && point(e)} onPointerLeave={() => setOver(null)} onFocus={(e) => e.target.matches(':focus-visible') && point(e)} onBlur={() => setOver(null)}>
        {list.map((p, i) => <li key={p.id} data-id={p.id} data-turn={(per > 0 && (i + 1) % per === 0) || undefined}><Station id={p.id} title={p.title} say={p.say} on={lit.includes(p.id)} off={!seen.includes(p.id)} bare={dot > 0} go={go} /></li>)}
      </ol>
      {dot > 0 && <span className="mls-phase" aria-hidden="true">{named?.title}</span>}
    </div>
  )
}

/** The sentence of the frame, with room for the longest one from the start. */
export function Say({ run }) {
  const count = useRead(run, (r) => r.count, 250), at = useSaid(run), playing = useRead(run, (r) => r.playing), mine = useRef({ frames: null, n: 0, long: [] })
  const long = useMemo(() => {
    const s = mine.current
    if (s.frames !== run.frames || s.n > count) Object.assign(s, { frames: run.frames, n: 0, long: [] })
    for (; s.n < count; s.n++) { const t = run.frames[s.n]?.say; if (t && !s.long.includes(t) && (s.long.length < 3 || t.length > s.long.at(-1).length)) s.long = [...s.long, t].sort((a, b) => b.length - a.length).slice(0, 3) }
    return s.long
  }, [run, count])
  const say = frameOf(run, at)?.say ?? ''
  return (
    <div className="mls-say">
      {long.map((t) => <p key={t} aria-hidden="true" className="mls-room">{told(t)}</p>)}
      <p aria-live={playing ? 'off' : 'polite'}>{told(say) || ' '}</p>
    </div>
  )
}
