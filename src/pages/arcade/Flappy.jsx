// Flappy: a kingfisher over a lake at night. Every pair of lanterns it passes
// lights up behind it.
//
//   flappy/rules.js      the game itself, without a picture
//   flappy/board.js      hands, loop, picture and sound around the rules
//   flappy/lake.js       sky, hills and water, from the evening to the morning
//   flappy/lanterns.js   the lanterns, and the post it starts from
//   flappy/bird.js       the bird and its feathers
//
// This file is the frame around it: panel, rules, cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import makeBoard from './flappy/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, GOAL, MEDALS, medalOf } from './flappy/rules'

const BEST_KEY = 'arcade.flappy.best'

const RULES = [
  { heading: 'Goal', body: 'Fly through the gaps between the lanterns until the day breaks: with 50 pairs lit you have won. It goes on after that, for whoever wants more. Every pair is one point, and the round is over when the bird touches a lantern, the water or the top of the sky.' },
  { heading: 'Controls', body: 'Space, ↑, W, a click or a tap beats the wings once. Hold it, and they go on beating: the bird climbs. P pauses, R starts again.' },
  { heading: 'Flying', body: 'Every beat lifts the bird by the same amount, however fast it was falling. Between two beats it falls faster and faster, up to 720 px a second. Short, calm beats hold a height best.' },
  { heading: 'It gets harder', body: 'With every pair the bird flies a little faster, up to 90% more, the pairs come sooner, and the gap gets narrower, by 50 px at most.' },
  { heading: 'The night', body: 'You start at sunset. After 8 pairs it is dusk, after 18 night, after 32 there are northern lights, after 50 the day breaks, after 70 it is morning.' },
  { heading: 'Medals', body: 'Bronze for 4 pairs, silver for 12, gold for 25, platinum for 40, and the daybreak medal for the win at 50.' },
  { heading: 'Difficulty', body: 'Easy has a gap of 210 px, a pair every 2 seconds and a lighter bird. Hard has a gap of 170 px, a pair every 1.5 seconds and a heavier bird. Custom lets you set all four.' },
]
const CONTROLS = [
  { key: 'Space', label: 'Beat the wings' },
  { key: 'Tap', label: 'Beat the wings' },
  { key: 'P', label: 'Pause' },
  { key: 'R', label: 'Restart' },
]

const readBest = () => { try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0 } catch { return 0 } }
const writeBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)) } catch { /* private window */ } }
const pairs = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`

function Medal({ medal, size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="-22 -22 44 44" aria-hidden="true">
      <circle r="21" fill={medal.dark} />
      <circle r="18" fill={medal.tint} />
      <circle r="13.6" fill="none" stroke={medal.dark} strokeOpacity="0.4" />
      <path d="M-8 -9.5h16v3h-16zM-8 6.5h16v3h-16zM-6 -6.5h12v13h-12z" fill={medal.dark} />
      <path d="M-3.4 -4.2h6.8v8.4h-6.8z" fill="#fff6cf" />
    </svg>
  )
}

// One true thing about this round, whichever is nearest.
function lastWord({ score, was, why }) {
  if (!score) return why === 'water' ? 'The first pair was still ahead. Beat the wings a little sooner.' : 'That was the first pair. Short, calm beats hold a height best.'
  if (score >= GOAL) return score > GOAL ? `The day broke over the lake, and you lit ${pairs(score - GOAL)} more.` : 'The day broke over the lake.'
  const next = MEDALS.find((m) => m.at > score)
  if (was > score && was - score <= 3) return `${was - score} short of your best.`
  return `${pairs(next.at - score)} more ${next.at - score === 1 ? 'is' : 'are'} ${next.at === GOAL ? 'the daybreak, and the win' : `the ${next.name.toLowerCase()} medal`}.`
}

export default function Flappy() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('flappy'))
  const [custom, setCustom] = useState(() => savedCustom('flappy', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | falling | paused | over
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(readBest)
  const [end, setEnd] = useState(null)
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), board = useRef(null), host = useRef(null)

  host.current = {
    cfg,
    onMode: setStatus,
    onScore: setScore,
    onEnd: (round) => { setEnd({ ...round, was: best }); if (round.score > best) { setBest(round.score); writeBest(round.score) } },
  }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, host)
    return () => board.current.close()
  }, [])
  const again = () => board.current.begin()
  const numbers = useMemo(() => [{ label: 'Daybreak', value: score < GOAL ? `${GOAL - score} to go` : 'Reached', bar: score / GOAL }], [score])

  const medal = status === 'over' && end ? medalOf(end.score) : null
  return (
    <GameShell
      title="Flappy"
      goal="Fly through the gaps and light 50 pairs of lanterns, until the day breaks."
      category="Runner"
      hue="#ffb057"
      score={score}
      best={best}
      numbers={numbers}
      status={status === 'falling' ? 'playing' : status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      pauseKey="P"
      onPause={() => board.current.toggle()}
      onRestart={again}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      controls={CONTROLS}
      overlay={status === 'over' && end ? (
        <GameOverlay won={end.score >= GOAL} title={end.score >= GOAL ? 'You flew through the night' : end.why === 'water' ? 'Into the lake' : 'Into the lanterns'} text={lastWord(end)} stats={[['Pairs lit', end.score.toLocaleString()], ['Best', best.toLocaleString()]]} action="Play again" onAction={again}>
          {medal && <p className="flex items-center gap-3 font-semibold text-ink-1"><Medal medal={medal} />{medal.name} medal</p>}
        </GameOverlay>
      ) : null}
    >
      <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label="A kingfisher flies over a lake, between lanterns. Space beats its wings." />
      {status === 'ready' && <StartHint low title="Light the lanterns" text="Fly between them, without touching." tap="Tap to fly" keys="Press Space to fly" />}
    </GameShell>
  )
}
