// GameOverModal — antd modal shown when the run ends.
//
// Score submission lives on the user's "I'm done" actions (Play Again /
// Leaderboard / Close) rather than the modal's open effect, so a free
// Continue doesn't accidentally submit a half-finished score that gets
// followed by a higher one later.
//
// Continue: while the user still has their one free retry per run, the
// modal shows a green Continue button as the primary action. The
// Runner shell wires it to (a) trigger continueRun() on the game state
// and (b) hit playerRef.activateHoverboard() so the killer obstacle
// dies harmlessly during the 5s immunity window.

import { useState } from 'react'
import { Modal } from 'antd'
import { Coins, Heart, Play, Trophy } from 'lucide-react'
import { Button } from '../../ui'
import { Roll } from '../../redesign/motion'
import { notice } from '../../../lib/notice'
import { submitGameScore } from '../../../api/ai'
import { useGameState } from './hooks/useGameState'

export default function GameOverModal({ open, onContinue, onPlayAgain, onLeaderboard, onClose }) {
  const {
    score, coins, distance, highScore, playerName, difficulty,
    freeRetryUsed,
  } = useGameState()
  const [submitting, setSubmitting] = useState(false)
  const [submitted,  setSubmitted]  = useState(false)
  const [submitError, setSubmitError] = useState(null)

  const isNewBest = score > 0 && score >= highScore
  const canContinue = !freeRetryUsed && score > 0

  // Submit lazily — only when the user proceeds away (Play Again /
  // Leaderboard / Close). Continue doesn't submit. Idempotent: second
  // proceed in the same modal lifecycle is a no-op.
  const submitNow = async () => {
    if (submitted || submitting) return
    if (!playerName || !score)   return
    setSubmitting(true)
    const { error } = await submitGameScore({
      playerName,
      score:    Math.floor(score),
      distance: Math.floor(distance),
      difficulty,
    })
    setSubmitting(false)
    if (error) {
      setSubmitError(error)
      notice.error(`Score submit failed: ${error}`)
    } else {
      setSubmitted(true)
      notice.success('Score submitted to leaderboard')
    }
  }

  const wrap = (fn) => async () => {
    await submitNow()
    fn?.()
  }

  return (
    <Modal
      open={open}
      onCancel={wrap(onClose)}
      footer={null}
      centered
      mask={{ closable: false }}
      width={420}
      title={null}
      afterClose={() => {
        // Reset internal submit flags so the next gameover modal opens
        // fresh, not stuck in "already submitted" land.
        setSubmitted(false)
        setSubmitting(false)
        setSubmitError(null)
      }}
    >
      <div className='text-center space-y-4 py-2'>
        <p className='eyebrow font-mono'>
          {freeRetryUsed ? 'Run Complete (no retries left)' : 'You crashed'}
        </p>
        <h2 className='text-3xl sm:text-4xl font-extrabold leading-tight pb-1 text-ink-1' style={{ fontVariantNumeric: 'tabular-nums' }}>
          <Roll value={Math.floor(score).toLocaleString()} />
        </h2>
        {isNewBest && (
          <p className='mo-pop flex items-center justify-center gap-1.5 text-sm font-semibold text-accent'><Trophy size={16} aria-hidden /> New high score!</p>
        )}
        <div className='grid grid-cols-3 gap-2 pt-2'>
          <Stat label='Distance' value={`${Math.floor(distance).toLocaleString()} m`} />
          <Stat label='Coins'    value={coins.toLocaleString()} icon={<Coins size={14} className='text-accent' aria-hidden />} />
          <Stat label='Best'     value={Math.max(score, highScore).toLocaleString()} />
        </div>
        {submitError && (
          <p className='mo-nudge text-[11px] font-mono text-rose-brand'>{submitError}</p>
        )}
        {submitting && (
          <p className='text-[11px] font-mono text-ink-3'>Submitting score…</p>
        )}

        {/* Free-retry path takes the primary slot when available. */}
        {canContinue && (
          <Button variant='tonal' block onClick={onContinue} icon={<Heart size={18} aria-hidden />} className='!min-h-[48px] !font-semibold'>
            Continue · one free revive
            <span className='text-[10px] font-mono opacity-70'>5s shield</span>
          </Button>
        )}

        <div className='flex items-center justify-center gap-2 pt-1'>
          <Button onClick={wrap(onLeaderboard)} icon={<Trophy size={14} aria-hidden />} className='!min-h-[48px] flex-1'>Leaderboard</Button>
          <Button variant={canContinue ? 'secondary' : 'primary'} onClick={wrap(onPlayAgain)} icon={<Play size={14} fill='currentColor' aria-hidden />} className='!min-h-[48px] flex-1 !font-semibold'>Play again</Button>
        </div>
      </div>
    </Modal>
  )
}

function Stat({ label, value, icon }) {
  return (
    <div className='rounded-lg border border-line bg-surface-2/60 px-2 py-2' style={{ fontVariantNumeric: 'tabular-nums' }}>
      <div className='text-[9px] uppercase tracking-wider text-ink-3 font-mono'>{label}</div>
      <div className='flex items-center justify-center gap-1 text-sm font-bold text-ink-1'>{icon}<Roll value={value} /></div>
    </div>
  )
}
