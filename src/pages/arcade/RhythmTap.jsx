// /codex/rhythm-tap: Rhythm Tap on a concert stage. Discs of light fall through
// the beams onto the drums, and who hits them plays the tune of the band.
// Rules in rhythm/rules.js, music in rhythm/music.js, picture in rhythm/board.js.
import { useCallback, useEffect, useRef, useState } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import Stars from '../../components/arcade/Stars'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard from './rhythm/board'
import { DIFFICULTIES, KEYS, TRACKS } from './rhythm/rules'
import './rhythm-tap.css'

const BEST_KEY = 'sid-arcade-rhythm-best'
const fill = { display: 'block', flexShrink: 0, width: '100cqw', height: '100cqh', touchAction: 'none' }
const keyboard = window.matchMedia('(hover: hover) and (pointer: fine)')

const RULES = [
  { heading: 'Goal', body: 'A disc of light falls through every beam. Hit the drum at the moment the disc lands on its skin. The band plays on by itself, but the tune is yours: a note you miss is not heard.' },
  { heading: 'Controls', body: 'Keys: D F J K L for the drums from left to right (3, 4 or 5 of them).\nTouch: press a drum or anywhere above it. Two discs at the same height want two fingers.' },
  { heading: 'Points', body: 'Perfect pays 300 points, Great 200, Good 100. Each makes your run of hits longer. A miss pays nothing and ends the run.' },
  { heading: 'How exact', body: 'Easy, Medium and Hard:\nPerfect within 46, 40 or 23 thousandths of a second.\nGreat within 91, 80 or 46.\nGood within 160, 140 or 80.' },
  { heading: 'Runs', body: 'Every 10 hits in a row on Easy, 20 on Medium and 30 on Hard raise the points for each hit, up to four times as much.' },
  { heading: 'Tracks', body: 'Neon Pulse: 100 beats a minute, calm.\nRush Hour: 132 beats, off the beat now and then, and two discs at once.\nStorm Front: 156 beats, dense and fast.\nEasy plays them at 80% of that tempo, Hard at 130%.' },
  { heading: 'Difficulty', body: 'Easy: 3 drums, slow, a wide window. Medium: 4 drums. Hard: 5 drums, fast, a narrow window. Custom sets the tempo, the drums, the window and the runs.' },
]

const CUSTOM_SCHEMA = {
  bpmMult:      { label: 'Tempo ×',             min: 0.5, max: 2.0, step: 0.05, default: 1.0 },
  laneCount:    { label: 'Drums',               min: 3,   max: 5,   step: 1,   default: 4 },
  hitTolerance: { label: 'Window for a hit (ms)', min: 40, max: 200, step: 10, default: 140 },
  comboBonus:   { label: 'Hits for more points', min: 5, max: 50, step: 5, default: 20 },
}

const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }
const saveBest = (n) => { try { localStorage.setItem(BEST_KEY, String(n)) } catch { /* private window */ } }
const FRESH = { score: 0, combo: 0, times: 1, accuracy: 100, done: 0 }

export default function RhythmTap() {
  const [soundOn, toggleSound] = useSound()
  const [pick, setPick] = useState(0)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('rhythm-tap'))
  const [customValues, setCustomValues] = useState(() => savedCustom('rhythm-tap', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const track = TRACKS[pick]
  const [mode, setMode] = useState('ready') // ready | playing | paused | over
  const [now, setNow] = useState(FRESH)
  const [sum, setSum] = useState(null)
  const [best, setBest] = useState(readBest)

  const canvas = useRef(null), board = useRef(null), host = useRef({})
  host.current = {
    track, cfg,
    keyed: keyboard.matches,
    onMode: setMode,
    onCount: setNow,
    onEnd: (s) => {
      const top = Math.max(readBest(), s.score)
      setSum(s)
      saveBest(top)
      setBest(top)
    },
  }
  useEffect(() => {
    const b = board.current = makeBoard(canvas.current, host)
    return () => b.close()
  }, [])
  const toReady = useCallback(() => { setNow(FRESH); board.current.toReady() }, [])
  useHeldKeys((key) => board.current?.press(key))

  const keys = KEYS.slice(0, cfg.laneCount).map((k) => k.toUpperCase()).join(' ')
  const overlay = mode === 'ready' ? (
    <GameOverlay won title="Play in the band" text={keyboard.matches ? `Hit a drum when its disc of light lands. Keys: ${keys}.` : 'Tap a drum when its disc of light lands.'} action={`Play ${track.name}`} onAction={() => board.current.begin()}>
      <CategoryRail
        small label="Track" cell={180} className="rt-tracks"
        value={pick} onChange={setPick}
        options={TRACKS.map((t, i) => ({
          key: i,
          wide: i === TRACKS.length - 1,
          label: (
            <span className="block py-2">
              <span className="block font-bold text-ink-1">{t.name}</span>
              <span className="flex items-center justify-center gap-x-2 text-ink-2">{Math.round(t.bpm * cfg.bpmMult)} beats a minute <Stars value={t.difficulty} /></span>
            </span>
          ),
        }))}
      />
    </GameOverlay>
  ) : mode === 'over' && sum ? (
    <GameOverlay
      won title={sum.counts.miss ? 'The band bows' : 'Not one note missed'}
      text={`${sum.counts.perfect} perfect, ${sum.counts.great} great, ${sum.counts.good} good, ${sum.counts.miss} missed`}
      stats={[['Score', sum.score.toLocaleString()], ['Best', best.toLocaleString()], ['Longest run', sum.most], ['Accuracy', `${sum.accuracy}%`]]}
      action="Play it again" onAction={() => board.current.begin()}
      other="Another track" onOther={toReady}
    />
  ) : null

  return (
    <GameShell
      title="Rhythm Tap"
      goal="Hit each drum as its light lands on it."
      category="Reflex"
      score={now.score}
      best={best}
      levelLabel="Song level"
      level={`${track.difficulty} of ${TRACKS.length}`}
      status={mode === 'over' ? 'won' : mode}
      numbers={[{ label: 'In a row', value: now.combo }, { label: 'Points', value: `×${now.times}` }, { label: 'Accuracy', value: `${now.accuracy}%` }]}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onPause={mode === 'playing' || mode === 'paused' ? () => board.current.pause() : undefined}
      onRestart={() => board.current.begin()}
      onModeRestart={toReady}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: keys, label: 'The drums' },
        { key: 'Tap', label: 'A drum when its light lands' },
        { key: 'Space', label: 'Pause' },
      ]}
      overlay={overlay}
    >
      <canvas ref={canvas} data-board style={fill} aria-label={`A stage with ${cfg.laneCount} drums, played with the keys ${keys}`} />
    </GameShell>
  )
}
