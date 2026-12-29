// HUD — score / coins / distance / speed overlay + touch-mode corner
// buttons. Absolutely positioned over the GameCanvas. Pure presentation;
// every interaction is forwarded to the page shell.

import { useEffect, useRef } from 'react'
import { Coins, Hand, Pause, Play } from 'lucide-react'
import { play } from '../../redesign/motion'
import { useGameState } from './hooks/useGameState'

const fmtScore = (n) => Math.floor(n || 0).toLocaleString()
const fmtMeters = (n) => `${Math.floor(n || 0).toLocaleString()} m`
const fmtSpeed = (n) => `${(n || 0).toFixed(1)} m/s`

export default function HUD({
  onPause, onLeft, onRight, onJump, onRoll,
  handStatus, handVideoRef,
  showTouchControls,
}) {
  const { score, coins, distance, speed, status, highScore } = useGameState()

  // The purse jumps with every coin.
  const purse = useRef(null)
  useEffect(() => {
    if (coins > 0) play(purse.current, [{ scale: 1.35 }, { scale: 1 }], { duration: 260 })
  }, [coins])

  return (
    <>
      {/* Top bar: score on the left, speed + pause on the right.
          Stacks tighter under sm: so phones don't run out of room.
          Starts below the fixed navbar, which would cover speed + pause. */}
      <div className='absolute top-20 sm:top-24 left-3 right-3 z-20 flex items-start justify-between gap-2 pointer-events-none'
        style={{ fontVariantNumeric: 'tabular-nums' }}>
        {/* Score stat tile */}
        <div className='pointer-events-auto glass-surface rounded-card px-4 py-2.5'>
          <div className='eyebrow font-mono text-[9px]'>Score</div>
          <div className='text-3xl sm:text-4xl font-extrabold leading-none text-ink-1 mt-0.5'>
            {fmtScore(score)}
          </div>
          <div className='mt-1.5 flex items-center gap-3 text-[11px] sm:text-xs text-ink-2'>
            <span ref={purse} className='inline-flex items-center gap-1'><Coins size={14} className='text-accent' aria-hidden /> {coins}</span>
            <span className='text-ink-3'>{fmtMeters(distance)}</span>
          </div>
          {highScore > 0 && (
            <div className='mt-0.5 text-[10px] text-accent font-mono'>Best · {fmtScore(highScore)}</div>
          )}
        </div>

        <div className='flex items-center gap-2 pointer-events-auto'>
          {/* Speed stat tile */}
          <span className='hidden sm:flex flex-col items-end glass-surface rounded-card px-3 py-2'>
            <span className='eyebrow font-mono text-[9px]'>Speed</span>
            <span className='text-sm font-mono font-semibold text-ink-1'>{fmtSpeed(speed)}</span>
          </span>
          <button
            onClick={onPause}
            aria-label={status === 'paused' ? 'Resume' : 'Pause'}
            className='glass-surface grid place-items-center rounded-full text-ink-1 hover:text-accent transition-colors min-h-[44px] min-w-[44px]'>
            {status === 'paused' ? <Play size={16} fill='currentColor' aria-hidden /> : <Pause size={16} fill='currentColor' aria-hidden />}
          </button>
        </div>
      </div>

      {/* Hand-tracking mini preview (bottom-left). Only renders if the
          page passed a handVideoRef. */}
      {handVideoRef && (
        <div className='absolute bottom-3 left-3 z-20 pointer-events-none'>
          <div className='rounded-lg border border-line-strong bg-bg/70 overflow-hidden'>
            <video
              ref={handVideoRef}
              autoPlay
              playsInline
              muted
              className='w-24 h-[72px] sm:w-32 sm:h-24 object-cover transform scale-x-[-1]'
            />
          </div>
          <div className='mt-1 text-[10px] font-mono text-ink-2'>
            {handStatus?.error
              ? <span className='text-rose-brand'>{handStatus.error}</span>
              : handStatus?.active
                ? <span className='inline-flex items-center gap-1'><Hand size={12} aria-hidden /> {handStatus.lastGesture || 'tracking'}</span>
                : 'starting…'}
          </div>
        </div>
      )}

      {/* Touch controls — corner D-pad. Only visible on touch devices.
          The page passes showTouchControls based on matchMedia. */}
      {showTouchControls && (
        <div className='absolute inset-x-0 bottom-3 z-20 px-3 pointer-events-none'>
          <div className='max-w-md mx-auto flex items-end justify-between'>
            {/* Left rocker */}
            <div className='flex flex-col items-center gap-2 pointer-events-auto'>
              <PadButton label='↑' onClick={onJump} />
              <div className='flex items-center gap-2'>
                <PadButton label='←' onClick={onLeft} />
                <PadButton label='→' onClick={onRight} />
              </div>
            </div>
            <div className='pointer-events-auto'>
              <PadButton label='↓' onClick={onRoll} big />
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function PadButton({ label, onClick, big = false }) {
  return (
    <button
      onClick={onClick}
      className={`select-none touch-manipulation rounded-full glass-surface text-ink-1 ${big ? 'w-20 h-20 text-3xl' : 'w-16 h-16 text-2xl'} font-bold active:scale-[0.96] transition-transform`}>
      {label}
    </button>
  )
}
