// StepControls — universal transport bar every algorithm page uses.
//
// Props (built to match `useStepEngine`'s return shape 1:1):
//   playing      — boolean
//   onPlay       — () => void
//   onPause      — () => void
//   onStep       — (dir: 1 | -1) => void
//   onReset      — () => void
//   speed        — 0.25 → 4
//   onSpeed      — (n) => void
//   canStepBack  — optional dim guard
//   canStepNext  — optional dim guard
//   canPlay      — optional dim guard, false while there is nothing to play
//   step, totalSteps — informational
//   disabled     — lock everything
//   compact      — skip the "Shortcuts" hint row (tight layouts)
//
// Backward-compat shim: if the caller only passes `onPlayPause`, we
// wire it to the play button.
//
// Keyboard: Space = play/pause · ← / → = step · R = reset.
// Ignored while an <input>/<textarea> has focus so parameter editors
// don't lose keystrokes, and with Ctrl / Cmd / Alt held so browser
// shortcuts (Ctrl+R, Alt+Left) keep working.

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Button, Slider } from '../ui'
import { TAP, SLIDER_TAP } from './tap'
import {
  CaretRightOutlined,
  PauseOutlined,
  StepBackwardOutlined,
  StepForwardOutlined,
  ReloadOutlined,
} from '@ant-design/icons'

// Play/Pause icon crossfade. AnimatePresence + mode="wait" swaps the two
// icons over ~90ms of opacity + tiny scale — reads as a snappy transport
// change without the wobble of a full spring. framer-motion is already
// pulled in elsewhere on the site, so this adds no bundle weight.
const iconVariants = {
  initial: { opacity: 0, scale: 0.7 },
  animate: { opacity: 1, scale: 1 },
  exit:    { opacity: 0, scale: 0.7 },
}
const iconTransition = { duration: 0.09, ease: 'easeOut' }

// Does the focused element need this key itself?
const ownsKey = (el, e) => {
  if (!el || el === document.body) return false
  const tag = el.tagName
  const role = el.getAttribute('role')
  const toggle = el.type === 'radio' || el.type === 'checkbox'
  if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable || role === 'textbox') return true
  if (tag === 'INPUT' && !toggle) return true
  // Arrows move a slider thumb or a radio group.
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return role === 'slider' || el.type === 'radio'
  // Space presses a control reached with Tab. After a mouse click the
  // button keeps focus, but there Space still means play / pause.
  if (e.code === 'Space') return el.type === 'checkbox' || (tag === 'BUTTON' && el.matches(':focus-visible'))
  return false
}

export default function StepControls({
  playing = false,
  onPlay,
  onPause,
  onPlayPause,
  onStep,
  onReset,
  speed = 1,
  onSpeed,
  canStepBack = true,
  canStepNext = true,
  canPlay = true,
  step,
  totalSteps,
  disabled = false,
  compact = false,
}) {
  const togglePlay = () => {
    if (onPlayPause) return onPlayPause()
    if (playing) return onPause?.()
    return onPlay?.()
  }

  useEffect(() => {
    const onKey = (e) => {
      if (disabled || e.ctrlKey || e.metaKey || e.altKey) return
      if (ownsKey(document.activeElement, e)) return
      if (e.code === 'Space')       { e.preventDefault(); togglePlay() }
      else if (e.key === 'ArrowLeft')  { e.preventDefault(); onStep?.(-1) }
      else if (e.key === 'ArrowRight') { e.preventDefault(); onStep?.(+1) }
      else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); onReset?.() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // togglePlay depends on onPlay/onPause/onPlayPause/playing — listing
    // primitives here is enough (function identities don't matter for
    // correctness, only that the handler reads latest state).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled, onPlay, onPause, onPlayPause, playing, onStep, onReset])

  const speedLabel = speed >= 1 ? `${speed.toFixed(2).replace(/\.?0+$/, '')}x` : `${speed}x`

  return (
    <div className="luxe-card p-3 sm:p-4 rounded-2xl border border-line bg-ink-1/[0.02] backdrop-blur">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <Button
          variant="ghost"
          size="small"
          className={TAP}
          disabled={disabled || !canStepBack}
          onClick={() => onStep?.(-1)}
          icon={<StepBackwardOutlined />}
          title="Step back (Left arrow)"
          aria-label="Step back"
        />
        <Button
          variant={playing ? 'danger' : 'primary'}
          className={TAP}
          onClick={togglePlay}
          disabled={disabled || (!canPlay && !playing)}
          icon={
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={playing ? 'pause' : 'play'}
                variants={iconVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={iconTransition}
                style={{ display: 'inline-flex' }}
              >
                {playing ? <PauseOutlined /> : <CaretRightOutlined />}
              </motion.span>
            </AnimatePresence>
          }
          title="Play / Pause (Space)"
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Button
          variant="ghost"
          size="small"
          className={TAP}
          disabled={disabled || !canStepNext}
          onClick={() => onStep?.(+1)}
          icon={<StepForwardOutlined />}
          title="Step forward (Right arrow)"
          aria-label="Step forward"
        />
        <Button
          variant="subtle"
          size="small"
          className={TAP}
          disabled={disabled}
          onClick={onReset}
          icon={<ReloadOutlined />}
          title="Reset (R)"
        >
          Reset
        </Button>

        <div className="flex-1 min-w-[140px] flex items-center gap-2 pl-1 sm:pl-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-ink-3 shrink-0">Speed</span>
          <div className={`flex-1 min-w-0 ${SLIDER_TAP}`}>
            <Slider
              accent="amber"
              min={0.25}
              max={4}
              step={0.25}
              value={speed}
              onChange={onSpeed}
              disabled={disabled}
              tooltip={{ formatter: (v) => `${v}x` }}
            />
          </div>
          <span className="text-[10.5px] font-mono text-accent shrink-0 w-14 text-right">
            {speedLabel}
          </span>
        </div>

        {typeof step === 'number' && typeof totalSteps === 'number' && (
          <div className="text-[11px] font-mono text-ink-2 whitespace-nowrap shrink-0">
            Step <span className="text-ink-1">{step}</span>
            <span className="text-ink-3"> / </span>
            <span className="text-ink-2">{totalSteps}</span>
          </div>
        )}
      </div>

      {!compact && (
        <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[10px] text-ink-3 leading-snug">
          <span className="font-bold uppercase tracking-widest text-ink-3">Shortcuts</span>
          <kbd className="px-1.5 py-[1px] rounded bg-ink-1/[0.04] border border-line text-ink-2 font-mono">Space</kbd>
          <span className="text-ink-3">Play/pause</span>
          <kbd className="px-1.5 py-[1px] rounded bg-ink-1/[0.04] border border-line text-ink-2 font-mono">←</kbd>
          <kbd className="px-1.5 py-[1px] rounded bg-ink-1/[0.04] border border-line text-ink-2 font-mono">→</kbd>
          <span className="text-ink-3">Step</span>
          <kbd className="px-1.5 py-[1px] rounded bg-ink-1/[0.04] border border-line text-ink-2 font-mono">R</kbd>
          <span className="text-ink-3">Reset</span>
        </div>
      )}
    </div>
  )
}
