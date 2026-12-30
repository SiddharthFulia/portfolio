// Subway Runner: three tracks, three places, one run.
//
// The rules are in subway-runner/engine.js and know nothing of the picture; the
// picture is in subway-runner/scene.js (three.js) and decides nothing. This page
// holds the two together: keys and fingers in, words and numbers out.
// The best distance is kept under `arcade.subway.best`.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import CastPicker from '../../components/arcade/runner/CastPicker'
import { useFigure } from '../../components/arcade/runner/casts'
import { CALM_CARD, HITS } from '../../components/arcade/runner/hits'
import PowerUps from '../../components/arcade/runner/PowerUps'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import { changeLane, jump, newRun, POWER_S, POWERS, slide, step } from './subway-runner/engine'
import { CUSTOM_SCHEMA, DIFFICULTIES, goalOf, levelAt, PLACE_NAMES, RULES } from './subway-runner/rules'
import makeSounds from './subway-runner/sounds'
import './subway-runner/subway-runner.css'

const BEST_KEY = 'arcade.subway.best'
const KNOWN_KEY = 'codex.subway-runner.known'
const STEP = 1 / 60
const AGAIN = 0.4 // seconds after a crash until a press is a new run and not a late answer to the old one
const SOON = 1.5  // a power-up says that it is nearly over
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

const read = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key, v) => { try { localStorage.setItem(key, String(v)) } catch { /* private mode */ } }
const readBest = () => parseInt(read(BEST_KEY) || '0', 10) || 0
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'slide', KeyS: 'slide' }
const timesOf = ({ trips = 2 }) => ['once', 'twice', 'three times'][trips - 1]

const CONTROLS = [
  { key: '← / →', label: 'Switch lane' },
  { key: '↑ / Space', label: 'Jump' },
  { key: '↓', label: 'Slide' },
  { key: 'Swipe', label: 'Change lane, jump or slide' },
  { key: 'P', label: 'Pause' },
  { key: 'R', label: 'Restart' },
]

export default function SubwayRunner() {
  const canvasRef = useRef(null)
  const sounds = useMemo(makeSounds, [])
  const [soundOn, toggleSound] = useSound()
  const [figure, setFigure] = useFigure('subway')
  const [status, setStatus] = useState('ready')
  const [score, setScore] = useState(0)
  const [coins, setCoins] = useState(0)
  const [best, setBest] = useState(readBest)
  const [powers, setPowers] = useState([])
  const [place, setPlace] = useState(null)     // the name of the place just reached
  const [off, setOff] = useState(false)        // the run has really begun: scene and runner are there
  const [end, setEnd] = useState(null)
  const [trouble, setTrouble] = useState(null) // 'none': no WebGL here, 'lost': the picture went away
  const [turn, setTurn] = useState(0)          // a new canvas after that
  const [learnt, setLearnt] = useState(() => (read(KNOWN_KEY) ? null : {}))
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('subway-runner'))
  const [customValues, setCustomValues] = useState(() => savedCustom('subway-runner', CUSTOM_SCHEMA))

  // What the loop reads: always of this moment, never of the last render.
  const live = useRef(null)
  if (!live.current) live.current = { run: newRun(), due: 0, told: 0, toldPowers: 0, since: 0, of: {}, scene: null, best: { from: readBest(), beaten: false } }
  const L = live.current
  L.status = status
  L.cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  L.trouble = trouble

  const begin = useCallback((swing) => {
    const L = live.current
    L.run = newRun(undefined, !read(KNOWN_KEY))
    L.due = L.told = L.since = 0
    L.of = {}
    L.best = { from: readBest(), beaten: false }
    L.status = 'playing'
    setScore(0)
    setCoins(0)
    setPowers([])
    setEnd(null)
    setPlace(null)
    setOff(false)
    setStatus('playing')
    L.scene?.start(swing)
  }, [])

  // Back to the choosing of who runs. After a crash it still hurts.
  const wait = useCallback(() => {
    const L = live.current, sore = L.status === 'over'
    L.run = newRun()
    L.status = 'ready'
    setScore(0)
    setCoins(0)
    setPowers([])
    setEnd(null)
    setPlace(null)
    setStatus('ready')
    L.scene?.wait({ sore })
  }, [])

  const learn = useCallback((what) => setLearnt((l) => (l && !l[what] ? { ...l, [what]: true } : l)), [])
  const act = useCallback((what) => {
    const L = live.current, { run } = L
    if (L.status !== 'playing') return
    if (what === 'left' || what === 'right') { if (changeLane(run, what === 'left' ? -1 : 1)) sounds.lane(); learn('side') }
    else if (what === 'jump') { if (jump(run)) sounds.jump(); learn('jump') }
    else { if (slide(run)) sounds.slide(); learn('slide') }
  }, [sounds, learn])

  // The rings run on by themselves; now and then they are told the time.
  const tellPowers = useCallback(() => {
    const L = live.current, { powers, layers } = L.run
    L.toldPowers = performance.now()
    setPowers(POWERS.filter((kind) => powers[kind] > 0).map((kind) => ({ kind, left: powers[kind], of: L.of[kind] ?? POWER_S, ...(kind === 'shield' && { layers }) })))
  }, [])

  const pause = useCallback(() => {
    const L = live.current
    if (L.status !== 'playing' && L.status !== 'paused') return
    tellPowers()
    setStatus(L.status === 'playing' ? 'paused' : 'playing')
  }, [tellPowers])

  // The scene comes after the frame, so the page is there at once.
  useEffect(() => {
    const canvas = canvasRef.current, L = live.current
    let gone = false
    const answer = (e) => {
      const { run } = L
      if (e.type === 'coin') { setCoins(run.coinCount); sounds.coin(performance.now()) }
      else if (e.type === 'pickup') {
        L.of[e.kind] = Math.max(POWER_S, run.powers[e.kind])
        tellPowers()
        sounds.pickup(e.kind, POWERS.some((kind) => kind !== e.kind && run.powers[kind] > 0))
      } else if (e.type === 'spent') { tellPowers(); sounds.spent(performance.now()) }
      else if (e.type === 'saved') { tellPowers(); sounds.saved() }
      else if (e.type === 'land') sounds.land()
      else if (e.type === 'level') { const i = (e.level - 1) % 3; setPlace({ level: e.level, name: PLACE_NAMES[i] }); sounds.place(i) }
      else if (e.type === 'won') { setPlace({ level: 'won', name: 'You made it' }); sounds.won() }
      else if (e.type === 'crash') {
        const { from } = L.best, beaten = run.score > from
        L.best = { from, beaten }
        L.status = 'over'
        L.since = 0
        L.card = calm.matches ? CALM_CARD : HITS[e.hit].card
        setScore(run.score)
        setPowers([])
        setPlace(null)
        setStatus('over')
        if (beaten) { write(BEST_KEY, run.score); setBest(run.score) }
        write(KNOWN_KEY, 1)
        setLearnt(null)
      }
      L.scene.happened(e, run)
    }
    const tick = (dt) => {
      const { run } = L
      if (L.status === 'playing' && L.scene.here) {
        L.due = Math.min(L.due + dt, STEP * 3.5)
        const had = POWERS.map((kind) => run.powers[kind])
        while (L.due >= STEP && run.alive) { L.due -= STEP; for (const e of step(run, STEP, L.cfg)) answer(e) }
        if (run.alive && POWERS.some((kind, i) => had[i] > SOON && run.powers[kind] > 0 && run.powers[kind] <= SOON)) { sounds.soon(); tellPowers() }
        const now = performance.now()
        if (!L.told) { setOff(true); setPlace({ level: 1, name: PLACE_NAMES[0] }) }
        if (run.alive && now - L.told > 110) { L.told = now; setScore(run.score) }
        if (run.alive && now - L.toldPowers > 1000 && POWERS.some((kind) => run.powers[kind] > 0)) tellPowers()
      } else if (L.status === 'over') {
        // The crash is a short scene of its own; the card comes when it has been
        // seen. It counts pictures and not the clock: behind a hidden page
        // neither goes on.
        L.since += dt
        if (L.since >= L.card) L.show?.()
      }
      return { run, rest: L.due, status: L.status, best: L.best }
    }
    import('./subway-runner/scene').then(({ default: makeScene }) => {
      if (gone) return
      L.scene = makeScene(canvas, { id: L.figure, tick, sounds, onLost: () => setTrouble('lost') })
      if (!L.scene) { setTrouble('none'); return }
      if (L.status !== 'ready') L.scene.start(false)
      return L.scene.begin().then(() => { if (!gone) canvas.dataset.ready = '' })
    }).catch(() => { if (!gone) setTrouble('lost') })
    return () => { gone = true; L.scene?.dispose(); L.scene = null }
  }, [sounds, turn, tellPowers])
  L.figure = figure

  useEffect(() => {
    const onHide = () => { if (document.hidden && live.current.status === 'playing') pause() }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [pause])

  useEffect(() => {
    if (!place) return undefined
    const id = setTimeout(() => setPlace(null), place.level === 'won' ? 5000 : 2600)
    return () => clearTimeout(id)
  }, [place])

  useEffect(() => {
    if (status !== 'over') return undefined
    const L = live.current, { run, best: { from, beaten } } = L
    L.show = () => { L.show = null; setEnd({ score: run.score, coins: run.coinCount, won: run.won, text: says(run, from, beaten, L.cfg) }) }
    return () => { L.show = null }
  }, [status])

  // Who has seen the crash does not have to wait for the card: any press is the
  // next run. What was pressed for the run that has just ended is none.
  const again = useCallback(() => {
    const L = live.current
    if (L.status !== 'over' || L.since < AGAIN || L.trouble) return false
    begin(false)
    return true
  }, [begin])

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [role="dialog"]')) return
      const L = live.current, what = KEYS[e.code]
      if ((!what && e.code !== 'Enter') || (/^(Space|Enter)$/.test(e.code) && e.target.closest?.('button, a'))) return
      if (L.status === 'over') {
        e.preventDefault()
        if (!e.repeat && again()) L.held = e.code
        return
      }
      if (!what || L.status !== 'playing') return
      e.preventDefault()
      if (!e.repeat || L.held !== e.code) act(what)
    }
    // the key that has begun the run is still down: it is no jump yet
    const onKeyUp = () => { live.current.held = null }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKeyUp)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp) }
  }, [act, again])

  // Without this Chrome swallows the tap that follows a quick swipe.
  useEffect(() => {
    const canvas = canvasRef.current, hold = (e) => e.preventDefault()
    canvas.addEventListener('touchmove', hold, { passive: false })
    return () => canvas.removeEventListener('touchmove', hold)
  }, [turn])

  // A finger that has gone far enough counts at once, not when it is lifted.
  const finger = useRef(null)
  const onDown = (e) => { finger.current = again() ? null : { x: e.clientX, y: e.clientY, id: e.pointerId } }
  const onMove = (e) => {
    const f = finger.current
    if (!f || f.id !== e.pointerId || f.done) return
    const dx = e.clientX - f.x, dy = e.clientY - f.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return
    f.done = true
    act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'jump' : 'slide')
  }
  const onUp = (e) => {
    const f = finger.current
    finger.current = null
    if (f && !f.done && f.id === e.pointerId) act('jump')
  }

  const choose = (id, dir) => { setFigure(id); live.current.scene?.choose(id, dir) }
  const changeSet = (mode) => { setDifficulty(mode) }

  const overlay = status === 'over' && end ? (
    <GameOverlay
      title={end.won ? 'You made it' : 'Crashed'} won={end.won} text={end.text}
      stats={[['Distance', `${end.score.toLocaleString()} m`], ['Best', `${best.toLocaleString()} m`], ['Coins', end.coins]]}
      action="Run again" onAction={() => begin(false)} other="Choose a runner" onOther={wait}
    />
  ) : trouble ? (
    <GameOverlay
      title={trouble === 'none' ? 'This browser cannot draw 3D' : 'The picture was interrupted'}
      text={trouble === 'none' ? 'Subway Runner needs it. Another browser, or this one with hardware acceleration switched on, can show the game.' : 'The graphics card took it away. Your best run still counts.'}
      action={trouble === 'lost' ? 'Load again' : null} onAction={() => { setTrouble(null); wait(); setTurn((n) => n + 1) }}
    >
      <Link to="/codex" className="sr-away">See the other games</Link>
    </GameOverlay>
  ) : null

  const teaching = learnt && off && status === 'playing' && !powers.length && score < 3600 && !(learnt.side && learnt.jump && learnt.slide)

  const goal = goalOf(L.cfg), part = Math.min(1, score / goal)
  return (
    <GameShell
      title="Subway Runner"
      goal={`Run the whole line ${timesOf(L.cfg)}: Subway, Bridge, Tunnel.`}
      category="Runner"
      score={score}
      best={best}
      level={levelAt(score)}
      status={status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      pauseKey="P"
      onPause={pause}
      onRestart={() => (status === 'ready' ? wait() : begin(false))}
      onModeRestart={wait}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={changeSet}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      ownEndScreen
      overlay={overlay}
      numbers={[{ label: 'Goal', value: part < 1 ? `${goal.toLocaleString()} m` : 'Reached', bar: part }, { label: 'Coins', value: coins }]}
      controls={CONTROLS}
    >
      <canvas key={turn} ref={canvasRef} style={fillStage} className="sr-canvas" aria-label="A runner on three tracks, seen from behind" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { finger.current = null }} />
      {status === 'ready' && !trouble && <CastPicker game="subway" value={figure} onChange={choose} onStart={() => begin(true)} />}
      {status !== 'ready' && <PowerUps items={powers} still={status === 'paused'} />}
      {place && status === 'playing' && (
        <p className="sr-place" key={place.level} data-won={place.level === 'won' || undefined} role="status">
          <span>{place.level === 'won' ? `The whole line, ${timesOf(L.cfg)}` : `Level ${place.level}`}</span>{place.name}{place.level === 'won' && <span>Run on for as long as you like</span>}
        </p>
      )}
      {status === 'playing' && !off && !trouble && <p className="sr-wait" role="status">Getting ready</p>}
      {teaching && (
        <ul className="sr-teach" aria-hidden="true">
          <Lesson done={learnt.side} text="Change lane"><ArrowLeft size={22} /><ArrowRight size={22} /></Lesson>
          <Lesson done={learnt.jump} text="Jump"><ArrowUp size={22} /></Lesson>
          <Lesson done={learnt.slide} text="Slide"><ArrowDown size={22} /></Lesson>
        </ul>
      )}
    </GameShell>
  )
}

const Lesson = ({ done, text, children }) => (
  <li data-done={done || undefined}><span>{done ? <Check size={22} /> : children}</span>{text}</li>
)

// One true thing about this run.
function says(run, from, beaten, cfg) {
  if (run.won) { const past = run.score - goalOf(cfg); return `The whole line ${timesOf(cfg)}${past > 0 ? `, and ${past.toLocaleString()} m more` : ''}.` }
  if (beaten) return from > 0 ? `${(run.score - from).toLocaleString()} m farther than ever before.` : 'Your first run is in the book.'
  const left = from - run.score
  if (left < from * 0.12) return `Only ${left.toLocaleString()} m short of your best.`
  const next = (run.level * 5000) - run.score
  if (next < 900) return `${PLACE_NAMES[run.level % 3]} was ${next.toLocaleString()} m away.`
  return `You came as far as level ${run.level}, ${PLACE_NAMES[(run.level - 1) % 3]}.`
}
