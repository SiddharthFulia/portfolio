// What moves a run: the bar with its buttons, the row of phases, and the sentence of the frame on show.
import { useMemo, useRef } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { Button, Slider } from '../../components/ui'
import { words } from './fmt.js'
import { frameOf, useRead } from './read.js'
import './stage.css'

const SPEEDS = [1, 2, 4, 0.25, 0.5]

export function toEnd(run) { run.seek(run.count - 1); if (run.state === 'running') { if (!run.playing) run.play() } else if (run.playing) run.pause() }
export function restart(run) { run.seek(0); if (!run.playing) run.play() }
export const toggle = (run) => (run.playing ? run.pause() : run.play())

export function Transport({ run, label = 'Training' }) {
  const [at, count] = useRead(run, (r) => [Math.min(r.at, Math.max(0, r.count - 1)), r.count], 70)
  const [playing, speed, state] = useRead(run, (r) => [r.playing, r.speed, r.state]), held = useRef(false)
  const last = Math.max(0, count - 1), f = frameOf(run, at), live = state === 'running', button = 'mls-btn'
  const drag = (i) => { if (run.playing) { held.current = true; run.pause() } run.seek(i) }
  const let_go = () => { if (held.current && run.at < run.count - 1) run.play(); held.current = false }
  return (
    <div className="mls-bar-box" role="group" aria-label={label} data-own-corner>
      <div className="mls-keys">
        <Button variant="subtle" className={`${button} mls-again`} disabled={!count} onClick={() => restart(run)} icon={<RotateCcw size={18} />} aria-label="Start over" title="Start over (R)" />
        <Button variant="subtle" className={button} disabled={at <= 0} onClick={() => run.step(-1)} icon={<ChevronLeft size={22} />} aria-label="One step back" title="One step back (left arrow)" />
        <Button variant="primary" className="mls-play" disabled={!count} onClick={() => toggle(run)} icon={playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />} aria-label={playing ? 'Pause' : 'Play'} title="Play and pause (space bar)" />
        <Button variant="subtle" className={button} disabled={at >= last} onClick={() => run.step(1)} icon={<ChevronRight size={22} />} aria-label="One step forward" title="One step forward (right arrow)" />
        <Button variant="subtle" className={button} disabled={!count || (at >= last && !live)} onClick={() => toEnd(run)} icon={<SkipForward size={18} />} aria-label="To the end" title="To the end (End)" />
      </div>
      <div className="mls-track" data-live={live || undefined}>
        <Slider accent="amber" min={0} max={Math.max(1, last)} step={1} value={at} disabled={!count} onChange={drag} onChangeComplete={let_go} tooltip={{ open: false }} ariaLabelForHandle="Step" ariaValueTextFormatterForHandle={() => `Picture ${at + 1} of ${count}, step ${f?.step ?? at}`} />
        <span className="mls-count">{count ? <><b>{f?.step ?? at}</b><i>of {(live ? f?.of ?? last : frameOf(run, last)?.step ?? last).toLocaleString('en-US')}</i></> : live ? 'Starting' : 'No run yet'}</span>
      </div>
      <Button variant="subtle" className="mls-btn mls-speed" onClick={() => run.setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} aria-label={`Speed ${speed}, press to change`} title="Speed">{speed}×</Button>
    </div>
  )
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
  const lit = useRead(run, (r) => {
    const i = Math.min(r.at, r.count - 1), fast = r.playing && (r.pace ?? 4) > 2.2, from = fast && i > last.current ? Math.max(last.current + 1, i - 12) : i, on = []
    for (let j = from; j <= i; j++) { const p = r.frames[j]?.phase; if (p && !on.includes(p)) on.push(p) }
    last.current = i
    return on.sort().join(' ')
  }, 420).split(' ')
  const list = phases?.length ? phases : seen.map((id) => ({ id, title: words(id) }))
  if (list.length < 2) return null
  const go = (id) => { // the next one of its kind, and after the last the first again
    const { frames, count, at } = run
    for (let n = 1; n <= count; n++) { const i = (at + n) % count; if (frames[i]?.phase === id) { if (run.playing) run.pause(); run.seek(i); return } }
  }
  return (
    <ol className="mls-rail" aria-label="Phases">
      {list.map((p) => <li key={p.id}><Button variant="bare" data-on={lit.includes(p.id) || undefined} aria-current={lit.includes(p.id) ? 'step' : undefined} disabled={!seen.includes(p.id)} onClick={() => go(p.id)} title={p.say || `To the next one: ${p.title}`}><i aria-hidden="true" /><span>{p.title}</span></Button></li>)}
    </ol>
  )
}

/** The sentence of the frame, with room for the longest one from the start. */
export function Say({ run }) {
  const count = useRead(run, (r) => r.count, 250), at = useRead(run, (r) => r.at, 560), playing = useRead(run, (r) => r.playing), mine = useRef({ frames: null, n: 0, long: [] })
  const long = useMemo(() => {
    const s = mine.current
    if (s.frames !== run.frames || s.n > count) Object.assign(s, { frames: run.frames, n: 0, long: [] })
    for (; s.n < count; s.n++) { const t = run.frames[s.n]?.say; if (t && !s.long.includes(t) && (s.long.length < 3 || t.length > s.long.at(-1).length)) s.long = [...s.long, t].sort((a, b) => b.length - a.length).slice(0, 3) }
    return s.long
  }, [run, count])
  const say = frameOf(run, at)?.say ?? ''
  return (
    <div className="mls-say">
      {long.map((t) => <p key={t} aria-hidden="true" className="mls-room">{t}</p>)}
      <p aria-live={playing ? 'off' : 'polite'}>{say || ' '}</p>
    </div>
  )
}
