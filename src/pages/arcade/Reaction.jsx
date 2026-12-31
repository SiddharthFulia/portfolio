// /codex/reaction: Reaction Test in a studio for fast photos. A needle bursts a
// water balloon at a moment nobody knows, the press takes the photo.
// Rules in reaction/rules.js, the picture in reaction/board.js.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import NewBest from '../../components/arcade/NewBest'
import { EndChip } from '../../components/arcade/scoreboard/EndLine'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import useSound from '../../components/arcade/useSound'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { Button } from '../../components/ui'
import makeBoard from './reaction/board'
import { COLOURS, DIFFICULTIES, MODES, limitOf, median } from './reaction/rules'
import * as sound from './reaction/sound'
import './reaction.css'

const KEY = (mode) => `sid-arcade-reaction-${mode}-best`

const RULES = [
  { heading: 'Goal', body: 'A water balloon hangs in a studio. At a moment nobody knows a needle bursts it and the light turns from red to green. Press as fast as you can: your press takes a photo, and it shows the water exactly that many milliseconds after the burst.\nA photo taken in time has a golden edge: under 400 ms on Easy, 290 on Medium, 270 on Hard. In Stroop, where one has to choose, it is 1,040, 750 and 700 ms.' },
  { heading: 'What is fast', body: 'Under 200 ms is world class, most adults need 240 to 290 ms. Your fastest time is kept for each test.' },
  { heading: 'The three tests', body: 'Single: one balloon. Whoever presses too early starts again.\nAverage: several balloons in a row, the average counts. Pressing too early adds a penalty to that try.\nStroop: a colour word stands on a balloon of another colour. Choose the colour of the balloon, not the word. A wrong colour ends the test.' },
  { heading: 'Controls', body: 'Press anywhere on the picture, or Space or Enter. In Stroop press one of the six colours, or the keys 1 to 6.' },
  { heading: 'How it is measured', body: 'The clock starts with the picture that shows the burst and stops with your press. Your screen, mouse or keyboard add a few milliseconds of their own.' },
  { heading: 'Difficulty', body: 'Easy: a long wait of 2 to 4 seconds, 3 tries, no penalty. Medium: 1.2 to 3.6 seconds, 5 tries, 100 ms penalty. Hard: 0.5 to 1.5 seconds, 10 tries, 200 ms penalty. Custom sets all of it.' },
]

const CUSTOM_SCHEMA = {
  minWait:           { label: 'Shortest wait (ms)', min: 300, max: 3000, step: 100, default: 1200 },
  maxWait:           { label: 'Longest wait (ms)', min: 800, max: 6000, step: 100, default: 3600 },
  trialCount:        { label: 'Tries',        min: 1,   max: 20,   step: 1,   default: 5 },
  falseStartPenalty: { label: 'Penalty for too early (ms)', min: 0, max: 500, step: 25, default: 100 },
  under:             { label: 'Goal (ms), in Stroop 2.6 times that', min: 150, max: 800, step: 10, default: 300 },
}

const GOALS = { single: 'Press the moment the balloon bursts.', sequence: 'Press the moment each balloon bursts.', stroop: 'Choose the colour of the balloon, not the word.' }
const fmt = (ms) => (ms == null ? '—' : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`)
const read = (mode) => { try { return Number(localStorage.getItem(KEY(mode))) || null } catch { return null } }
const save = (mode, ms) => { try { localStorage.setItem(KEY(mode), String(ms)) } catch { /* private window */ } }

/* Where a time stands between a tenth and six tenths of a second. To choose a
   colour takes longer, so the scale of Stroop goes to one and a half seconds. */
function Scale({ ms, best, limit, stroop }) {
  const at = (t) => `${Math.max(0, Math.min(100, stroop ? (t - 200) / 13 : (t - 100) / 5))}%`
  return (
    <div className="rx-scale" data-stroop={stroop || undefined} aria-hidden="true">
      <div className="rx-track">
        {stroop ? <i style={{ left: 0, width: at(limit) }} /> : <><i style={{ left: 0, width: '20%' }} /><i style={{ left: at(240), width: '10%' }} /></>}
        <u style={{ left: at(limit) }} />
        {best != null && best < ms ? <b data-best style={{ left: at(best) }} /> : null}
        <b style={{ left: at(ms) }} />
      </div>
      <span>{stroop ? 'In time' : 'World class'}</span>
      {stroop ? null : <span>Most adults</span>}
      <span>{stroop ? '1.5 s' : '600 ms'}</span>
    </div>
  )
}

export default function Reaction() {
  const [soundOn, toggleSound] = useSound()
  const [mode, setMode] = useState('single')
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('reaction'))
  const [customValues, setCustomValues] = useState(() => savedCustom('reaction', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const [now, setNow] = useState({ state: 'idle', times: [] })
  const [ms, setMs] = useState(null) // the result of the last run
  const [won, setWon] = useState(false)
  const [best, setBest] = useState(() => Object.fromEntries(Object.keys(MODES).map((m) => [m, read(m)])))
  const [record, setRecord] = useState(null) // { label, was } when the last run was the fastest yet

  const canvas = useRef(null), board = useRef(null), result = useRef(null), host = useRef({})
  host.current = {
    cfg, mode,
    resultHeight: () => result.current?.offsetHeight ?? 0,
    onState: setNow,
    onStart: () => { setMs(null); setRecord(null) },
    onEnd: (time, inTime) => {
      const old = read(mode)
      setMs(time)
      setWon(inTime)
      if (old != null && time >= old) { if (inTime) sound.won(); return }
      save(mode, time)
      setBest((b) => ({ ...b, [mode]: time }))
      setRecord({ label: 'New fastest time', was: old != null ? fmt(old) : null })
      sound.record()
    },
  }
  useEffect(() => {
    const b = board.current = makeBoard(canvas.current, host)
    return () => b.close()
  }, [])
  const toReady = useCallback(() => { setMs(null); setRecord(null); board.current.toReady() }, [])
  const pick = (m) => { setMode(m); host.current.mode = m; toReady() }

  // Space and Enter press like a finger, also right after a test was picked:
  // the switch keeps the focus and has nothing more to do itself.
  useEffect(() => {
    const down = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]') || e.target.closest?.('input, textarea')) return
      const c = COLOURS[Number(e.key) - 1]
      if (c) { board.current.choose(c.name, e.timeStamp); return }
      if ((e.key !== ' ' && e.key !== 'Enter') || e.target.closest?.('button:not([aria-selected="true"]), a')) return
      e.preventDefault()
      board.current.press(e.timeStamp)
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])

  const { state, times, ink } = now, over = state === 'done' || state === 'failed', limit = limitOf(mode, cfg)
  const said = { waiting: 'Wait', early: 'Too early', done: `${fmt(ms)}`, failed: mode === 'stroop' ? 'Wrong colour' : 'Too early' }[state] ?? ''
  return (
    <GameShell
      title="Reaction Test"
      goal={GOALS[mode]}
      category="Reflex"
      score={fmt(ms)}
      scoreLabel={mode === 'single' ? 'Your time' : 'Average'}
      best={fmt(best[mode])}
      bestLabel="Fastest"
      trackBest={false}
      newBest={record}
      ownEndScreen
      result={{ value: Math.round(ms ?? 0), level: mode }}
      status={state === 'idle' ? 'ready' : state === 'done' && won ? 'won' : over ? 'over' : 'playing'}
      numbers={[{ label: 'Goal', value: `under ${fmt(limit)}` }, ...(mode === 'single' ? [] : [{ label: 'Tries', value: times.length, of: cfg.trialCount, bar: times.length / cfg.trialCount }])]}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={() => board.current.start()}
      onModeRestart={toReady}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={mode === 'stroop'
        ? [{ key: 'Space', label: 'Start' }, { key: 'Click / Tap', label: 'Choose a colour' }, { key: '1 to 6', label: 'Choose it with a key' }]
        : [{ key: 'Click / Tap', label: 'Take the photo' }, { key: 'Space', label: 'Take the photo' }]}
    >
      <div data-board className="rx" data-mode={mode}>
        <div className="rx-stage">
          <canvas ref={canvas} aria-label="A water balloon in a photo studio" />
          <div className="rx-tests">
            <CategoryRail
              small kind="tabs" label="Test" className="[--rail-solid:0.92]"
              value={mode} onChange={pick}
              options={Object.entries(MODES).map(([key, label]) => ({ key, label }))}
            />
          </div>
          {over && (
            <div ref={result} className="rx-result">
              <NewBest row />
              <strong>{said}</strong>
              {state === 'done' && <p className="rx-goal" data-won={won || undefined}>{won ? <><Check size={18} strokeWidth={3} aria-hidden="true" />In time, under {fmt(limit)}</> : `${Math.max(1, Math.round(ms - limit))} ms too late for the goal`}</p>}
              {state === 'done' && <Scale ms={ms} best={best[mode]} limit={limit} stroop={mode === 'stroop'} />}
              {state === 'done' && times.length > 1 && <p data-times>Fastest {fmt(Math.min(...times))}, slowest {fmt(Math.max(...times))}, median {fmt(median(times))}</p>}
              {state === 'failed' && <p>{mode === 'stroop' ? `The balloon was ${ink?.toLowerCase()}. The word does not count.` : 'The balloon was still whole.'}</p>}
              <div className="rx-on">
                <Button variant="primary" size="large" onClick={() => board.current.start()}>{state === 'done' ? 'Again' : 'Try again'}</Button>
                <EndChip />
              </div>
            </div>
          )}
        </div>
        {mode === 'stroop' && (
          <div className="rx-colours" data-over={over || undefined}>
            {COLOURS.map((c, i) => (
              <Button
                key={c.name} variant="bare" disabled={state !== 'ready'}
                data-dark={['Red', 'Blue', 'Purple'].includes(c.name) || undefined}
                style={{ '--ink': `rgb(${c.rgb.join(' ')})` }}
                onPointerDown={(e) => { e.preventDefault(); board.current.choose(c.name, e.timeStamp) }}
              >
                <kbd aria-hidden="true">{i + 1}</kbd>{c.name}
              </Button>
            ))}
          </div>
        )}
        <p className="sr-only" role="status">{said}</p>
      </div>
    </GameShell>
  )
}
