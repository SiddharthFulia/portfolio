// /codex/simon: Simon on a glass harp. Drinks on a bar at night light up and
// ring one after the other, and whoever plays taps them again in that order.
// Rules in simon/rules.js, the picture in simon/board.js.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Music, Repeat } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import makeBoard from './simon/board'
import { DIFFICULTIES, goalOf } from './simon/rules'

const BEST_KEY = 'sid-arcade-simon-best' // the longest row of notes, not the points
const fill = { display: 'block', flexShrink: 0, width: '100cqw', height: '100cqh', touchAction: 'none' }
const keyboard = window.matchMedia('(hover: hover) and (pointer: fine)')

const RULES = [
  { heading: 'Goal', body: 'Glasses light up and ring one after the other. Tap them again in the same order. Every round adds one more note, until the melody is whole: 8 notes on Easy, 12 on Medium, 14 on Hard.\nThen the bar plays it for you, and you can go on for as long as you remember it.' },
  { heading: 'Controls', body: 'Mouse or finger: press a glass.\nKeys: the numbers under the glasses.\nTake your time, nothing runs out.' },
  { heading: 'A wrong glass', body: 'The right one lights up. While you have a second try left, the same notes are played once more. Without one the game is over. Easy gives two second tries, Medium one, Hard none.' },
  { heading: 'Points', body: 'A finished round pays 10 points for each of its notes, so long rows are worth the most.' },
  { heading: 'Tempo', body: 'In the first round a note lasts a little over half a second. Every round is slightly faster, until a note takes 0.18 seconds from round 14 on.' },
  { heading: 'Four or six glasses', body: 'Four is the classic game. With six there is a violet and a turquoise drink more, and the notes lie closer together.' },
  { heading: 'Difficulty', body: 'Easy: four glasses, notes half as long again. Medium: four glasses. Hard: six glasses, it begins with three notes, and they are a third shorter. Custom sets all of it.' },
]

const CUSTOM_SCHEMA = {
  startLen:     { label: 'Notes at the start', min: 1,   max: 6,   step: 1,   default: 1 },
  playbackMult: { label: 'Length of a note ×', min: 0.4, max: 2.0, step: 0.1, default: 1.0 },
  padCount:     { label: 'Glasses',            min: 4,   max: 6,   step: 2,   default: 4 },
  goal:         { label: 'Notes in the melody', min: 4,  max: 24,  step: 1,   default: 10 },
  again:        { label: 'Second tries',       min: 0,   max: 3,   step: 1,   default: 0 },
}

const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }
const saveBest = (n) => { try { localStorage.setItem(BEST_KEY, String(n)) } catch { /* private window */ } }
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth']

function lastWord({ kept, won, goal, at, notes, was }, longest) {
  const meant = notes === 1 ? `It was the ${was} one.` : `The ${NTH[at] ?? `${at + 1}th`} of ${notes} was the ${was} one.`
  if (!won && goal - kept <= 3) return `${meant} ${goal - kept === 1 ? 'One note' : `${goal - kept} notes`} more and the melody would have been whole.`
  if (won && kept > goal) return `${meant} You kept ${kept} notes, ${kept - goal} more than the melody has.`
  if (kept > longest && kept > 1) return `${meant} ${kept} notes in a row is your longest yet.`
  if (longest > 2 && longest - kept === 1) return `${meant} One note short of your longest row.`
  return meant
}

export default function Simon() {
  const [soundOn, toggleSound] = useSound()
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('simon'))
  const [customValues, setCustomValues] = useState(() => savedCustom('simon', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const [count, setCount] = useState(cfg.padCount)
  const [mode, setMode] = useState('ready')
  const [now, setNow] = useState({ score: 0, notes: 0, phase: 'ready', at: 0, again: cfg.again })
  const [longest, setLongest] = useState(readBest)
  const [end, setEnd] = useState(null)

  const canvas = useRef(null), board = useRef(null), host = useRef({})
  const again = useCallback(() => { setEnd(null); board.current.begin() }, [])
  const goOn = useCallback(() => { setEnd(null); board.current.goOn() }, [])
  host.current = {
    cfg, count,
    keyed: keyboard.matches,
    onMode: setMode,
    onCount: setNow,
    onEnd: (sum) => {
      const was = readBest()
      setEnd({ title: 'Wrong glass', text: lastWord(sum, was) })
      if (sum.kept > was) saveBest(sum.kept)
      setLongest(Math.max(was, sum.kept))
    },
    onAgain: again,
    onGoOn: goOn,
  }
  useEffect(() => {
    const b = board.current = makeBoard(canvas.current, host)
    return () => b.close()
  }, [])
  // Another difficulty brings its own number of glasses.
  useEffect(() => { setCount(cfg.padCount) }, [cfg.padCount, difficulty])
  useEffect(() => { setEnd(null); board.current.toReady() }, [count])
  useHeldKeys((key) => board.current?.press(key))

  // A row that was kept counts at once: whoever stops after the melody has it too.
  const kept = mode === 'won' ? now.notes : 0
  useEffect(() => { if (kept > readBest()) { saveBest(kept); setLongest(kept) } }, [kept])

  const { phase, notes, at } = now, goal = goalOf(cfg)
  const card = mode === 'won' ? { title: 'The melody is whole', text: `You played all ${notes} notes. It goes on for as long as you remember it.`, action: 'Go on', onAction: goOn, other: 'New melody', onOther: again } : end
  return (
    <GameShell
      title="Simon"
      goal={`Repeat the melody until it has ${goal} notes.`}
      category="Reflex"
      score={now.score}
      status={mode}
      end={card}
      numbers={[
        { label: 'Notes', value: notes > goal ? `${notes}` : `${notes} of ${goal}`, Icon: Music, bar: notes / goal },
        ...(cfg.again ? [{ label: 'Second tries', value: now.again, of: cfg.again, Icon: Repeat, gold: true }] : []),
        { label: 'Longest row', value: longest },
      ]}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onPause={() => board.current?.pause()}
      onRestart={again}
      onModeRestart={() => { setEnd(null); board.current?.toReady() }}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: 'Click / Tap', label: 'Play a glass' },
        { key: `1 to ${count}`, label: 'Play it with a key' },
        { key: 'Space', label: 'Pause' },
      ]}
      footer={(
        <CategoryRail
          small label="Glasses" value={count} onChange={setCount}
          options={[4, 6].map((n) => ({ key: n, label: `${n} glasses`, disabled: mode === 'playing' || mode === 'paused' }))}
        />
      )}
    >
      <canvas ref={canvas} style={{ ...fill, cursor: phase === 'turn' || mode === 'ready' ? 'pointer' : 'default' }} aria-label={`${count} glasses on a bar, played with the keys 1 to ${count}`} />
      <p className="sr-only" role="status">{phase === 'watch' ? `Listen, ${notes} ${notes === 1 ? 'note' : 'notes'}.` : phase === 'turn' && at === 0 ? 'Your turn.' : phase === 'wrong' && mode === 'playing' ? 'Wrong glass.' : ''}</p>
    </GameShell>
  )
}
