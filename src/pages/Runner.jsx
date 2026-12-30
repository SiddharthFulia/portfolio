// /runner — Hand Runner v2.
//
// Subway-Surfers-style 3-lane endless runner. Three input modes wired
// in parallel: keyboard, touch swipe, MediaPipe hand gestures.
// Aspect-ratio aware camera + lane spacing so it plays the same on a
// phone in portrait, a tablet, or a wide desktop.
//
// Architecture lives in src/components/runner/v2/:
//   GameStateProvider + useGameState ─ score / status / persistence
//   useInput  ─ keyboard + touch + hand → callback fan-out
//   GameCanvas ─ Three.js scene root (Track + Player + Spawner + loop)
//   HUD / StartMenu / GameOverModal / Leaderboard ─ React UI

import { useEffect, useRef, useState } from 'react'
import { CaretRightOutlined, RollbackOutlined } from '@ant-design/icons'
import { GameStateProvider, useGameState } from '../components/runner/v2/hooks/useGameState'
import { Button } from '../components/ui'
import { Overlay } from '../components/redesign/motion'
import useInput from '../components/runner/v2/hooks/useInput'
import GameCanvas from '../components/runner/v2/GameCanvas'
import StartMenu from '../components/runner/v2/StartMenu'
import HUD from '../components/runner/v2/HUD'
import GameOverModal from '../components/runner/v2/GameOverModal'
import Leaderboard from '../components/runner/v2/Leaderboard'

export default function Runner() {
  return (
    <GameStateProvider>
      <RunnerInner />
    </GameStateProvider>
  )
}

function RunnerInner() {
  const playerRef = useRef(null)
  const [view, setView] = useState('menu')           // 'menu' | 'game' | 'leaderboard'
  const [handEnabled, setHandEnabled] = useState(false)

  const { status, start, pause, resume, reset, continueRun, playerName, difficulty } = useGameState()

  // Touch-device detection — drives whether the HUD shows on-screen
  // D-pad buttons.
  const [isTouch, setIsTouch] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined') return
    setIsTouch(window.matchMedia('(hover: none)').matches)
  }, [])

  // Pause callback is enabled even when status is not 'playing' so the
  // user can resume from paused state via the same key. The useInput
  // hook handles that by gating non-pause callbacks on `enabled`.
  const handlePause = () => {
    if (status === 'playing') pause()
    else if (status === 'paused') resume()
  }

  const { handStatus, handVideoRef } = useInput({
    enabled:     status === 'playing',
    handEnabled: handEnabled && (status === 'playing' || status === 'paused'),
    onLeft:  () => playerRef.current?.changeLane(-1),
    onRight: () => playerRef.current?.changeLane(+1),
    onJump:  () => playerRef.current?.jump(),
    onRoll:  () => playerRef.current?.roll(),
    onPause: handlePause,
  })

  // Switch back to the menu view whenever the run hits idle (after a
  // game-over modal close + reset()).
  useEffect(() => {
    if (status === 'idle' && view === 'game') setView('menu')
  }, [status, view])

  // ── Leaderboard view (independent of the canvas) ──
  if (view === 'leaderboard') {
    return <Leaderboard onBack={() => setView('menu')} />
  }

  // ── Menu view ──
  if (view === 'menu' && status === 'idle') {
    return (
      <StartMenu
        onPlay={({ playerName: pn, difficulty: d, handEnabled: he }) => {
          setHandEnabled(!!he)
          setView('game')
          start({ playerName: pn, difficulty: d })
        }}
        onLeaderboard={() => setView('leaderboard')}
      />
    )
  }

  // ── In-game view ──
  return (
    <div className='relative min-h-screen bg-bg overflow-hidden'>
      {/* Three.js scene — fills the viewport via absolute inset. */}
      <GameCanvas playerRef={playerRef} />

      {/* HUD overlay */}
      <HUD
        onPause={handlePause}
        onLeft={()  => playerRef.current?.changeLane(-1)}
        onRight={() => playerRef.current?.changeLane(+1)}
        onJump={()  => playerRef.current?.jump()}
        onRoll={()  => playerRef.current?.roll()}
        handStatus={handStatus}
        handVideoRef={handEnabled ? handVideoRef : null}
        showTouchControls={isTouch}
      />

      {/* Paused overlay — gentle dim + resume CTA. */}
      {status === 'paused' && (
        <Overlay>
        <div className='absolute inset-0 z-30 bg-bg/60 backdrop-blur-sm flex items-center justify-center p-4'>
          <div className='glass-surface rounded-card p-6 text-center max-w-xs w-full'>
            <p className='eyebrow font-mono'>Paused</p>
            <h2 className='mt-2 text-2xl font-bold text-ink-1'>
              Catch your <span className='serif-accent text-grad'>breath</span>
            </h2>
            <div className='mt-5 flex items-center gap-2 justify-center'>
              <Button variant='primary' onClick={resume} icon={<CaretRightOutlined />} className='!min-h-[48px] flex-1 !font-semibold'>Resume</Button>
              <Button onClick={() => { reset(); setView('menu') }} icon={<RollbackOutlined />} className='!min-h-[48px] flex-1'>Menu</Button>
            </div>
          </div>
        </div>
        </Overlay>
      )}

      {/* Game-over modal — submits score on Play Again / Leaderboard /
          Close. Continue does NOT submit (the run isn't really over) and
          fires playerRef.activateHoverboard() so the killer obstacle
          gets vaporised during the 5s immunity window when the player
          resumes from the exact spot they died. */}
      <GameOverModal
        open={status === 'gameover'}
        onContinue={() => {
          playerRef.current?.activateHoverboard?.()
          continueRun()
        }}
        onPlayAgain={() => {
          reset()
          // Brief defer so the modal-close animation finishes before we
          // tear down + remount the canvas via state transitions.
          setTimeout(() => start({ playerName, difficulty }), 50)
        }}
        onLeaderboard={() => { reset(); setView('leaderboard') }}
        onClose={() => { reset(); setView('menu') }}
      />
    </div>
  )
}
