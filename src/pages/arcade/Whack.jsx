// /codex/whack: Whack-a-Mole on the deck of a ship. Octopuses look out of the
// hatches, a mallet sends them back, and a squall comes up while the clock runs.
// Rules in whack/rules.js, the picture in whack/board.js.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Timer } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard from './whack/board'
import { DIFFICULTIES, goalOf } from './whack/rules'

const BEST_KEY = 'sid-arcade-whack-best'
const fill = { display: 'block', flexShrink: 0, width: '100cqw', height: '100cqh', touchAction: 'none' }

const RULES = [
  { heading: 'Goal', body: 'Octopuses look out of the hatches. Hit enough of them before the time is up and you have held the deck: 60 in 90 seconds on Easy, 72 in 60 seconds on Medium, 60 in 45 seconds on Hard.\nThe signal flags go up when you are there. The round goes on until the time is up, and every hit still counts for your score.' },
  { heading: 'Controls', body: 'Mouse or finger: press on the octopus. Anywhere around its hatch counts.\nKeys: Q W E, A S D and Z X C hit the first nine hatches directly. Or move the mallet with the arrow keys and hit with Space.' },
  { heading: 'Points', body: 'An octopus pays 100, a golden one with a captain\'s hat 300, and each pays 20 more for every hit in a row before it.\nA blow on an empty hatch ends the run of hits. One that gets away costs nothing.' },
  { heading: 'The weather', body: 'Every 8 seconds they come up faster and stay for a shorter time, up to level 9. From level 6 on all 25 hatches are open.' },
  { heading: 'Difficulty', body: 'How long they stay at the start, and how often a new one comes up:\nEasy: 2 seconds, one every 1.2 seconds, and one in five is golden.\nMedium: 1.3 seconds, one every 0.9.\nHard: 1 second, one every 0.6.\nNobody ducks sooner than after 0.6 seconds. Custom sets all of it, and the number to hit follows from it.' },
]

const CUSTOM_SCHEMA = {
  popDuration: { label: 'They stay for (ms)', min: 300, max: 2500, step: 50, default: 1300 },
  popFreq:     { label: 'One comes up every (ms)', min: 250, max: 1500, step: 25, default: 900 },
  goldenRate:  { label: 'Share of golden ones', min: 0, max: 0.4, step: 0.02, default: 0.07 },
  gameLen:     { label: 'Seconds in a round', min: 20, max: 180, step: 5, default: 60 },
}

const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }
const saveBest = (n) => { try { localStorage.setItem(BEST_KEY, String(n)) } catch { /* private window */ } }

// One true thing about the round that has just ended.
function lastWord({ won, short, hits, misses, gone, most }, score, was) {
  if (!hits) return 'Not one was hit. They noticed.'
  if (!won) return `${hits} hit, ${short} more would have held the deck.`
  if (!misses && !gone) return `All ${hits} hit, and not one blow beside.`
  if (was > score && was - score <= Math.max(400, was * 0.1)) return `${(was - score).toLocaleString()} points short of your best.`
  if (!misses) return `${hits} hit without one blow beside, ${gone} got away.`
  return `${hits} hit, ${gone} got away. The longest run was ${most} in a row.`
}

export default function Whack() {
  const [soundOn, toggleSound] = useSound()
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('whack'))
  const [customValues, setCustomValues] = useState(() => savedCustom('whack', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const [mode, setMode] = useState('ready')
  const [now, setNow] = useState({ score: 0, combo: 0, hits: 0, left: cfg.gameLen })
  const [best, setBest] = useState(readBest)
  const [end, setEnd] = useState(null)

  const canvas = useRef(null), board = useRef(null), host = useRef({}), score = useRef(0), keys = useRef({})
  const again = useCallback(() => { setEnd(null); board.current.begin() }, [])
  host.current = {
    cfg,
    onMode: setMode,
    onCount: (n) => { score.current = n.score; setNow(n) },
    onEnd: (sum) => {
      const was = readBest(), got = score.current
      setEnd({ won: sum.won, title: sum.won ? 'You held the deck' : 'Time is up', text: lastWord(sum, got, was) })
      if (got > was) saveBest(got)
      setBest(Math.max(was, got))
    },
    onAgain: again,
  }
  useEffect(() => {
    const b = board.current = makeBoard(canvas.current, host)
    return () => b.close()
  }, [])
  useHeldKeys((key) => { board.current?.press(key); keys.current[key] = true })
  useEffect(() => {
    const up = (e) => board.current?.release(e.key)
    const all = () => ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].forEach((key) => board.current?.release(key))
    window.addEventListener('keyup', up)
    window.addEventListener('blur', all)
    return () => { window.removeEventListener('keyup', up); window.removeEventListener('blur', all) }
  }, [])

  const left = mode === 'ready' ? cfg.gameLen : now.left, aim = goalOf(cfg), hits = mode === 'ready' ? 0 : now.hits
  return (
    <GameShell
      title="Whack-a-Mole"
      goal={`Hit ${aim} octopuses in ${cfg.gameLen} seconds.`}
      category="Reflex"
      score={mode === 'ready' ? 0 : now.score}
      best={best}
      status={mode === 'over' && end?.won ? 'won' : mode}
      end={end}
      numbers={[
        { label: 'Time', value: `${left} s`, Icon: Timer, bar: left / cfg.gameLen, low: mode === 'playing' && left <= 10 },
        { label: 'Hit', value: hits > aim ? hits : `${hits} of ${aim}`, bar: hits / aim },
        { label: 'In a row', value: mode === 'ready' ? 0 : now.combo },
      ]}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onPause={() => board.current?.pause()}
      onRestart={again}
      onModeRestart={() => { setEnd(null); setNow({ score: 0, combo: 0, hits: 0, left: cfg.gameLen }); board.current?.toReady() }}
      pauseKey="P"
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: 'Click / Tap', label: 'Hit' },
        { key: '← → ↑ ↓', label: 'Move the mallet' },
        { key: 'Space', label: 'Hit there' },
        { key: 'QWE ASD ZXC', label: 'Hit the first nine hatches' },
        { key: 'P', label: 'Pause' },
      ]}
    >
      <canvas ref={canvas} style={{ ...fill, cursor: mode === 'playing' || mode === 'ready' ? 'none' : 'default' }} aria-label="The deck of a ship with hatches" />
      {mode === 'ready' && <StartHint low text="The first blow starts the clock." tap="Tap the octopus" keys="Click it, or press Space" />}
    </GameShell>
  )
}
