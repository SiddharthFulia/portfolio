// /codex/simon: Simon on a glass harp. Drinks on a bar at night light up and
// ring one after the other, and whoever plays taps them again in that order.
// Rules in simon/rules.js, the picture in simon/board.js.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Music } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import makeBoard from './simon/board'
import { DIFFICULTIES } from './simon/rules'

const BEST_KEY = 'sid-arcade-simon-best' // the longest row of notes, not the points
const fill = { display: 'block', flexShrink: 0, width: '100cqw', height: '100cqh', touchAction: 'none' }
const keyboard = window.matchMedia('(hover: hover) and (pointer: fine)')

const RULES = [
  { heading: 'Goal', body: 'Glasses light up and ring one after the other. Tap them again in the same order. Every round adds one more note.' },
  { heading: 'Controls', body: 'Mouse or finger: press a glass.\nKeys: the numbers under the glasses.\nTake your time, nothing runs out. But one wrong glass ends the game.' },
  { heading: 'Points', body: 'A finished round pays 10 points for each of its notes, so long rows are worth the most.' },
  { heading: 'Tempo', body: 'In the first round a note lasts a little over half a second. Every round is slightly faster, until a note takes 0.18 seconds from round 14 on.' },
  { heading: 'Four or six glasses', body: 'Four is the classic game. With six there is a violet and a turquoise drink more, and the notes lie closer together.' },
  { heading: 'Difficulty', body: 'Easy: four glasses, notes half as long again. Medium: four glasses. Hard: six glasses, it begins with three notes, and they are a third shorter. Custom sets all of it.' },
]

const CUSTOM_SCHEMA = {
  startLen:     { label: 'Notes at the start', min: 1,   max: 6,   step: 1,   default: 1 },
  playbackMult: { label: 'Length of a note ×', min: 0.4, max: 2.0, step: 0.1, default: 1.0 },
  padCount:     { label: 'Glasses',            min: 4,   max: 6,   step: 2,   default: 4 },
}

const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }
const saveBest = (n) => { try { localStorage.setItem(BEST_KEY, String(n)) } catch { /* private window */ } }
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth']

function lastWord({ kept, at, notes, was }, longest) {
  const meant = notes === 1 ? `It was the ${was} one.` : `The ${NTH[at] ?? `${at + 1}th`} of ${notes} was the ${was} one.`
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
  const [now, setNow] = useState({ score: 0, notes: 0, phase: 'ready', at: 0 })
  const [longest, setLongest] = useState(readBest)
  const [end, setEnd] = useState(null)

  const canvas = useRef(null), board = useRef(null), host = useRef({})
  const again = useCallback(() => { setEnd(null); board.current.begin() }, [])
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
  }
  useEffect(() => {
    const b = board.current = makeBoard(canvas.current, host)
    return () => b.close()
  }, [])
  // Another difficulty brings its own number of glasses.
  useEffect(() => { setCount(cfg.padCount) }, [cfg.padCount, difficulty])
  useEffect(() => { setEnd(null); board.current.toReady() }, [count])
  useHeldKeys((key) => board.current?.press(key))

  const { phase, notes, at } = now
  return (
    <GameShell
      title="Simon"
      goal="Watch the glasses, then play them again."
      category="Reflex"
      score={now.score}
      level={mode === 'ready' ? undefined : Math.max(1, notes - Math.max(1, cfg.startLen) + 1)}
      levelLabel="Round"
      status={mode}
      end={end}
      numbers={[
        { label: 'Notes', value: notes, Icon: Music },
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
      <p className="sr-only" role="status">{phase === 'watch' ? `Listen, ${notes} ${notes === 1 ? 'note' : 'notes'}.` : phase === 'turn' && at === 0 ? 'Your turn.' : ''}</p>
    </GameShell>
  )
}
