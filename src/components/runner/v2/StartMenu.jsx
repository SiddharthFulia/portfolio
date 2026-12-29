// StartMenu — landing card for /runner. Player name, difficulty,
// optional hand-tracking toggle, "Play" button, and a controls
// reference for the three input modes.

import { useState } from 'react'
import { Input, Segmented, Switch } from 'antd'
import { Hand, Pause, Play, Trophy } from 'lucide-react'
import { Button } from '../../ui'
import AmbientBackdrop from '../../redesign/ui/AmbientBackdrop'
import SplitHeading from '../../redesign/motion/SplitHeading'
import { Roll } from '../../redesign/motion'
import { useGameState, DIFFICULTIES } from './hooks/useGameState'

export default function StartMenu({ onPlay, onLeaderboard }) {
  const { playerName, difficulty, setPlayerName, setDifficulty, highScore } = useGameState()
  const [name, setName] = useState(playerName || '')
  const [diff, setDiff] = useState(difficulty || 'medium')
  const [handOn, setHandOn] = useState(false)

  const canPlay = name.trim().length >= 2

  const handlePlay = () => {
    if (!canPlay) return
    const cleanName = name.trim().slice(0, 24)
    setPlayerName(cleanName)
    setDifficulty(diff)
    onPlay?.({ playerName: cleanName, difficulty: diff, handEnabled: handOn })
  }

  return (
    <div className='relative min-h-screen bg-bg text-ink-1 pt-24 pb-16 px-4 sm:px-6 flex items-center justify-center overflow-hidden'>
      <AmbientBackdrop hues={['var(--cat-game)', 'var(--accent)', 'var(--rose)']} />

      <div className='relative w-full max-w-xl'>
        <header className='mb-6 text-center'>
          <SplitHeading as='h1' className='text-h2 font-extrabold tracking-tight' text='Run it with *your bare hand*' />
          <p className='mt-3 text-body text-ink-2'>
            Subway-Surfers-style 3-lane endless runner. Play with keyboard, touch, or your hand.
          </p>
          {highScore > 0 && (
            <p className='mt-3 flex items-center justify-center gap-1.5 text-caption font-mono text-ink-3'>
              <Trophy size={14} className='text-accent' aria-hidden /> Best <span className='tabular-nums text-accent'><Roll value={highScore.toLocaleString()} /></span>
            </p>
          )}
        </header>

        <div className='glass-surface rounded-card p-5 sm:p-6 space-y-5'>
          {/* Name */}
          <div>
            <label className='block text-[11px] uppercase tracking-wider text-ink-2 mb-1.5'>Your name</label>
            <Input
              size='large'
              maxLength={24}
              placeholder='SiddRunner'
              value={name}
              onChange={(e) => setName(e.target.value)}
              onPressEnter={handlePlay}
            />
          </div>

          {/* Difficulty */}
          <div>
            <label className='block text-[11px] uppercase tracking-wider text-ink-2 mb-1.5'>Difficulty</label>
            <Segmented
              block
              value={diff}
              onChange={setDiff}
              options={Object.entries(DIFFICULTIES).map(([id, d]) => ({
                value: id,
                label: <span className='text-xs'>{d.label}</span>,
              }))}
            />
            <p className='mt-1 text-[10px] text-ink-3 font-mono'>
              Start speed <Roll quiet value={DIFFICULTIES[diff].speed} /> m/s · accel <Roll quiet value={DIFFICULTIES[diff].accel.toFixed(2)} />/s²
              {DIFFICULTIES[diff].maxSpeed !== Infinity && <> · cap {DIFFICULTIES[diff].maxSpeed}</>}
            </p>
          </div>

          {/* Hand tracking opt-in — turning this on starts the camera
              when the run begins, so the privacy note lives here. */}
          <div className='rounded-xl border border-line-strong bg-surface-2/60 px-4 py-3'>
            <div className='flex items-center justify-between gap-3'>
              <div className='min-w-0'>
                <p className='flex items-center gap-1.5 text-sm font-semibold text-ink-1'><Hand size={16} className='text-accent' aria-hidden /> Hand tracking</p>
                <p className='text-[11px] text-ink-2 mt-0.5'>Single hand · move it in the air like a joystick. Center = idle, up = jump, down = roll, left/right = lane change.</p>
              </div>
              <Switch checked={handOn} onChange={setHandOn} aria-label='Enable hand tracking' />
            </div>
            {handOn && (
              <p className='mo-unfold mt-2 pt-2 border-t border-line text-[11px] text-ink-3 leading-relaxed'>
                Your browser will ask for camera access when the run starts. Frames are
                processed locally by MediaPipe — nothing is uploaded or stored.
              </p>
            )}
          </div>

          {/* Controls table */}
          <div className='rounded-xl border border-line bg-bg/50 p-3'>
            <p className='text-[10px] uppercase tracking-wider text-ink-3 mb-2'>Controls</p>
            <table className='w-full text-[11px]'>
              <thead>
                <tr className='text-ink-3'>
                  <th className='text-left font-medium pb-1'>Action</th>
                  <th className='text-left font-medium pb-1'>Keyboard</th>
                  <th className='text-left font-medium pb-1'>Touch</th>
                  <th className='text-left font-medium pb-1'>Hand</th>
                </tr>
              </thead>
              <tbody className='text-ink-2 font-mono'>
                <tr><td>Left lane</td><td>← / A</td><td>swipe ←</td><td>hand left</td></tr>
                <tr><td>Right lane</td><td>→ / D</td><td>swipe →</td><td>hand right</td></tr>
                <tr><td>Jump</td><td>↑ / W / Space</td><td>swipe ↑</td><td>hand up</td></tr>
                <tr><td>Roll</td><td>↓ / S</td><td>swipe ↓</td><td>hand down</td></tr>
                <tr><td>Reset</td><td>—</td><td>—</td><td>hand center</td></tr>
                <tr><td>Pause</td><td>Esc / P</td><td><span className='inline-flex items-center gap-1'>tap <Pause size={11} fill='currentColor' role='img' aria-label='Pause' /></span></td><td>—</td></tr>
              </tbody>
            </table>
          </div>

          {/* Actions */}
          <div className='flex items-center gap-2 justify-end pt-1'>
            <Button onClick={onLeaderboard} icon={<Trophy size={14} aria-hidden />} className='min-h-[44px] rounded-full px-4'>
              Leaderboard
            </Button>
            <Button variant='primary' onClick={handlePlay} disabled={!canPlay}
              icon={<Play size={14} fill='currentColor' aria-hidden />} className='min-h-[44px] rounded-full px-6 font-bold'>
              Play
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
