// StepControls — the transport every topic uses: the words of the step, play, step,
// a track to drag along, speed. Takes what useStepEngine returns: <StepControls {...engine.controls} />
//
//   playing, onPlay, onPause, onReset
//   onStep(dir)              1 or -1
//   step, steps, onSeek(n)   the track; left out when there is nothing to seek
//   speed, onSpeed           0.25 to 4
//   says                     the sentences of all steps, so that the longest has its room from the start
//   canStepBack, canStepNext, canPlay
//
// Keyboard: Space plays and pauses, the arrow keys step, R starts over.
// Ignored while an <input>/<textarea> has focus so parameter editors
// don't lose keystrokes, and with Ctrl / Cmd / Alt held so browser
// shortcuts (Ctrl+R, Alt+Left) keep working.

import { createContext, useContext, useEffect, useMemo } from 'react'
import { CaretRightFilled, PauseOutlined, ReloadOutlined, StepBackwardOutlined, StepForwardOutlined } from '@ant-design/icons'
import { Button, Slider } from '../ui'
import useThrough from './useThrough'

// Where the words of the step (<Now>) stand: { place, setPlace } of the stage around.
export const SayPlace = createContext(null)

// The longest sentences, for the room they need. One that is a little shorter may break into more lines.
export function longest(says) {
  const all = [...new Set(says?.filter((s) => typeof s === 'string'))].sort((a, b) => b.length - a.length)
  return all.filter((s, n) => n < 5 && s.length > all[0].length - 30)
}

const SPEEDS = [1, 2, 4, 0.25, 0.5]

// Does the focused element need this key itself?
const ownsKey = (el, e) => {
  if (!el || el === document.body) return false
  const tag = el.tagName
  const role = el.getAttribute('role')
  const toggle = el.type === 'radio' || el.type === 'checkbox'
  if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable || role === 'textbox') return true
  if (tag === 'INPUT' && !toggle) return true
  // Arrows move a slider thumb or a radio group.
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return role === 'slider' || role === 'radio' || role === 'tab' || el.type === 'radio'
  // Space presses a control reached with Tab. After a mouse click the
  // button keeps focus, but there Space still means play / pause.
  if (e.code === 'Space') return el.type === 'checkbox' || (tag === 'BUTTON' && el.matches(':focus-visible'))
  return false
}

export default function StepControls({
  playing = false,
  onPlay,
  onPause,
  onStep,
  onReset,
  onSeek,
  step = 0,
  steps = 0,
  speed = 1,
  onSpeed,
  canStepBack = true,
  canStepNext = true,
  canPlay = true,
  says,
}) {
  const setPlace = useContext(SayPlace)?.setPlace
  const rooms = useMemo(() => longest(says), [says])
  const at = useThrough({ step, steps, playing })
  const togglePlay = () => (playing ? onPause?.() : onPlay?.())

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (ownsKey(document.activeElement, e)) return
      if (e.code === 'Space')       { e.preventDefault(); togglePlay() }
      else if (e.key === 'ArrowLeft')  { e.preventDefault(); onStep?.(-1) }
      else if (e.key === 'ArrowRight') { e.preventDefault(); onStep?.(+1) }
      else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); onReset?.() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // togglePlay depends on onPlay/onPause/playing — listing
    // primitives here is enough (function identities don't matter for
    // correctness, only that the handler reads latest state).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onPlay, onPause, playing, onStep, onReset])

  const side = '!min-h-[48px] !min-w-[44px] !px-0'
  return (
    <div ref={at} className="topic-transport">
      <div className="topic-say">
        {rooms.map((s) => <p key={s} aria-hidden className="topic-room">{s}</p>)}
        <div ref={setPlace} />
      </div>
      <div className="flex items-center gap-2">
        <Button className={side} disabled={!canStepBack} onClick={() => onStep?.(-1)} icon={<StepBackwardOutlined />} title="Step back (left arrow)" aria-label="Step back" />
        <Button
          variant="primary" className="!min-h-[48px] min-w-0 flex-1 !px-2" onClick={togglePlay} disabled={!canPlay && !playing}
          icon={playing ? <PauseOutlined className="mo-pop" /> : <CaretRightFilled className="mo-pop" />} title="Play and pause (space bar)"
        >
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Button className={side} disabled={!canStepNext} onClick={() => onStep?.(+1)} icon={<StepForwardOutlined />} title="Step forward (right arrow)" aria-label="Step forward" />
        <Button className={side} onClick={onReset} icon={<ReloadOutlined />} title="Start over (R)" aria-label="Reset" />
        <Button className={`${side} font-mono`} onClick={() => onSpeed?.(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} title="Speed" aria-label={`Speed ${speed}, press to change`}>{speed}×</Button>
      </div>
      {onSeek && (
        <div className={`topic-track ${steps > 1 ? '' : 'invisible'}`}>
          <Slider accent="amber" min={0} max={Math.max(1, steps - 1)} step={1} value={step} onChange={onSeek} tooltip={{ open: false }} ariaLabelForHandle="Step" />
          <span>{step + 1} of {steps}</span>
        </div>
      )}
    </div>
  )
}
