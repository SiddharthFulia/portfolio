// StepControls — the transport every topic uses: play, step, a track to drag
// along, speed. Takes what useStepEngine returns: <StepControls {...engine.controls} />
//
//   playing, onPlay, onPause, onReset
//   onStep(dir)              1 or -1
//   step, steps, onSeek(n)   the track; left out when there is nothing to seek
//   speed, onSpeed           0.25 to 4
//   canStepBack, canStepNext, canPlay
//
// Keyboard: Space plays and pauses, the arrow keys step, R starts over.
// Ignored while an <input>/<textarea> has focus so parameter editors
// don't lose keystrokes, and with Ctrl / Cmd / Alt held so browser
// shortcuts (Ctrl+R, Alt+Left) keep working.

import { useEffect } from 'react'
import { CaretRightFilled, PauseOutlined, ReloadOutlined, StepBackwardOutlined, StepForwardOutlined } from '@ant-design/icons'
import { Button, Slider } from '../ui'
import useThrough from './useThrough'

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
}) {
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
    <div ref={at}>
      <div className="flex items-center gap-2">
        <Button className={side} disabled={!canStepBack} onClick={() => onStep?.(-1)} icon={<StepBackwardOutlined />} title="Step back (left arrow)" aria-label="Step back" />
        <Button
          variant="primary" className="!min-h-[48px] min-w-0 flex-1" onClick={togglePlay} disabled={!canPlay && !playing}
          icon={playing ? <PauseOutlined className="mo-pop" /> : <CaretRightFilled className="mo-pop" />} title="Play and pause (space bar)"
        >
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Button className={side} disabled={!canStepNext} onClick={() => onStep?.(+1)} icon={<StepForwardOutlined />} title="Step forward (right arrow)" aria-label="Step forward" />
        <Button className={side} onClick={onReset} icon={<ReloadOutlined />} title="Start over (R)" aria-label="Reset" />
      </div>
      {onSeek && steps > 1 && (
        <div className="mt-3">
          <p className="flex justify-between text-sm"><span className="text-ink-2">Step</span><span className="font-medium">{step + 1} of {steps}</span></p>
          <Slider accent="amber" min={0} max={steps - 1} step={1} value={step} onChange={onSeek} tooltip={{ open: false }} ariaLabelForHandle="Step" />
        </div>
      )}
      <div className="mt-2">
        <p className="flex justify-between text-sm"><span className="text-ink-2">Speed</span><span className="font-medium">{speed}x</span></p>
        <Slider accent="gray" min={0.25} max={4} step={0.25} value={speed} onChange={onSpeed} tooltip={{ open: false }} ariaLabelForHandle="Speed" />
      </div>
    </div>
  )
}
