// Hand Runner: a path of light over the sea, steered with the hand, with keys or
// with a finger.
//
// The rules are in components/runner/rules.js and know nothing of the picture; the
// picture is in components/runner/scene (three.js) and decides nothing; the hand is
// in components/runner/hand and only says which lane, jump and slide. This page
// holds them together. Kept in the browser: sid-runner-highscore, -difficulty, -name.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ChevronDown, ChevronUp, ChevronsLeftRight, Hand, Heart, Keyboard, MoveDown, MoveHorizontal, MoveUp, Pointer, Trophy } from 'lucide-react'
import GameOverlay from '../components/arcade/GameOverlay'
import GameShell from '../components/arcade/GameShell'
import CastPicker from '../components/arcade/runner/CastPicker'
import { useFigure } from '../components/arcade/runner/casts'
import { CALM_CARD, HITS } from '../components/arcade/runner/hits'
import PowerUps from '../components/arcade/runner/PowerUps'
import { fillStage } from '../components/arcade/stageCanvas'
import useSound from '../components/arcade/useSound'
import HandCoach from '../components/runner/hand/HandCoach'
import useHandSteer from '../components/runner/hand/useHandSteer'
import Ranks, { NameField, readName, saveName } from '../components/runner/Ranks'
import { change, clear, goalOf, goTo, jump, LEVELS, metres, newRun, POWER_S, release, revive, slide, step, STEP } from '../components/runner/rules'
import { LONG, PLACES } from '../components/runner/scene/places'
import makeSounds from '../components/runner/sounds'
import { submitGameScore } from '../api/ai'
import { Button } from '../components/ui'
import '../components/runner/hand-runner.css'

const BEST_KEY = 'sid-runner-highscore', LEVEL_KEY = 'sid-runner-difficulty', KNOWN_KEY = 'codex.hand-runner.known'
const MODES = Object.values(LEVELS).map((l) => l.label)
const MARK = 25 // so many metres at a time the way to the goal is told
const TRIPS = ['once', 'twice', 'three times']
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

const read = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key, v) => { try { localStorage.setItem(key, String(v)) } catch { /* private mode */ } }
const readBest = () => parseInt(read(BEST_KEY) || '0', 10) || 0
const readLevel = () => { const l = (read(LEVEL_KEY) || '').toLowerCase(); return Object.hasOwn(LEVELS, l) ? l : 'medium' }

// A little less every time: the ring of a power taken again starts from the beginning.
const powerOf = (run, kind) => ({ kind, left: run[kind] - (run.id % 9) * 1e-4, of: POWER_S[kind] })

const CONTROLS = [
  { key: '← / →', label: 'Change lane' },
  { key: '↑ / Space', label: 'Jump' },
  { key: '↓', label: 'Slide' },
  { key: 'Swipe', label: 'Change lane, jump or slide' },
  { key: 'P', label: 'Pause' },
  { key: 'R', label: 'Restart' },
]

const RULES = [
  { heading: 'Goal', body: 'Run through sea, gardens and northern light: once on Easy (1,200 m), twice on Medium and Classic (2,400 m), three times on Hard (3,600 m). After that the run goes on for as long as you like.' },
  { heading: 'Lives', body: 'Four on Easy, three on Medium and Classic, two on Hard. A hit takes one and clears the way for a moment.' },
  { heading: 'With your hand', body: 'The camera watches one hand. Hold it left, in the middle or right: the runner takes that lane. Lift it quickly to jump, lower it quickly to slide. The picture is looked at in your browser and goes nowhere else.' },
  { heading: 'What stands in the way', body: 'Amber with arrows up: jump over it. Blue with arrows down: slide under it. Rose with arrows to the sides: go round it. There is always a free lane.' },
  { heading: 'Points', body: 'One for every metre, 50 for a coin.' },
  { heading: 'What helps', body: 'A shield keeps every hit away for five seconds. A magnet draws in the coins of all three lanes for eight. Both work at the same time.' },
  { heading: 'Go on', body: 'Once in every run you can go on from where you fell, with a shield and one life. The list marks such runs.' },
  { heading: 'Four speeds', body: 'Easy, Medium and Hard get faster up to a limit of their own: 18, 24 and 32 metres a second. Classic starts slowly and has none.' },
]

export default function Runner() {
  const canvasRef = useRef(null), coinRef = useRef(null)
  const sounds = useMemo(makeSounds, [])
  const [soundOn, toggleSound] = useSound()
  const [figure, setFigure] = useFigure('hand')
  const [level, setLevel] = useState(readLevel)
  const [status, setStatus] = useState('ready')
  const [handOn, setHandOn] = useState(false)
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(readBest)
  const [way, setWay] = useState(0)
  const [lives, setLives] = useState(LEVELS[level].lives)
  const [powers, setPowers] = useState([])     // [{ kind, left, of }], in the order they came
  const [place, setPlace] = useState(null)     // the place just reached
  const [off, setOff] = useState(false)        // the run has really begun: scene and runner are there
  const [end, setEnd] = useState(null)
  const [name, setName] = useState(readName)
  const [list, setList] = useState(null)       // the list of the best runs is open, and which run is mine
  const [sent, setSent] = useState(null)       // 'sending' | 'sent' | 'failed'
  const [runs, setRuns] = useState(0)
  const [trouble, setTrouble] = useState(null) // 'none': no WebGL here, 'lost': the picture went away
  const [turn, setTurn] = useState(0)          // a new canvas after that
  const [learnt, setLearnt] = useState(() => (read(KNOWN_KEY) ? null : {}))

  // What the loop reads: always of this moment, never of the last render.
  const live = useRef(null)
  if (!live.current) live.current = { run: newRun(level), due: 0, told: 0, pace: 1, hold: false, scene: null, from: readBest(), near: -1, mark: 0 }
  const L = live.current
  L.status = status
  L.level = level
  L.figure = figure
  L.name = name

  // Points and coins change many times a second: they are drawn without the page around them.
  const followPoints = useCallback((set) => { live.current.points = set; return () => { live.current.points = null } }, [])
  const followCoins = useCallback((set) => { live.current.coins = set; return () => { live.current.coins = null } }, [])
  const count = useCallback((run) => {
    setScore(run.score)
    setWay(live.current.mark = Math.floor(metres(run)))
    setLives(run.lives)
    live.current.points?.(run.score)
    live.current.coins?.(run.coins)
  }, [])

  const act = useCallback((what, lane) => {
    const L = live.current, { run } = L
    if (L.status !== 'playing' && L.status !== 'practice') return
    if (what === 'left' || what === 'right' || what === 'lane') {
      if (what === 'lane' ? goTo(run, lane) : change(run, what === 'left' ? -1 : 1)) sounds.lane()
      setLearnt((l) => (l && !l.side ? { ...l, side: true } : l))
    } else if (what === 'jump') {
      if (jump(run)) { sounds.jump(); L.scene?.happened({ type: 'jump' }, run) }
      setLearnt((l) => (l && !l.jump ? { ...l, jump: true } : l))
    } else {
      if (slide(run)) sounds.slide()
      setLearnt((l) => (l && !l.slide ? { ...l, slide: true } : l))
    }
  }, [sounds])

  const hand = useHandSteer({
    on: handOn,
    onLane: (i) => act('lane', i),
    onJump: () => act('jump'),
    onSlide: () => act('slide'),
    onLost: () => { live.current.hold = true },
    onBack: () => { const L = live.current; if (!L.hold) return; L.hold = false; clear(L.run, 1.3) },
  })
  L.hand = handOn ? hand.live : null

  // The score goes to the list when the run can no longer go on.
  const send = useCallback(async () => {
    const L = live.current, run = L.unsent
    if (!run || !L.name) return
    L.unsent = null
    setSent('sending')
    const { data, error } = await submitGameScore({ playerName: L.name, ...run })
    if (error) { L.unsent ??= run; setSent('failed'); return }
    L.mine = data?.item?.id ?? data?.id ?? null
    setSent('sent')
  }, [])

  const begin = useCallback((how) => {
    const L = live.current, practice = how === 'hand'
    send()
    if (how) setHandOn(practice)
    L.run = newRun(L.level, { practice, byHand: how ? practice : L.run.byHand })
    Object.assign(L, { due: 0, told: 0, pace: 1, hold: false, from: readBest(), near: -1, status: practice ? 'practice' : 'playing' })
    count(L.run)
    setPowers([])
    setEnd(null)
    setSent(null)
    setPlace(null)
    setOff(false)
    setRuns((n) => n + 1)
    setStatus(L.status)
    sounds.start()
    L.scene?.start(Boolean(how))
  }, [count, send, sounds])

  // Back to the choosing of who runs, and the camera goes off.
  const wait = useCallback(() => {
    const L = live.current, sore = L.status === 'over'
    send()
    L.run = newRun(L.level)
    L.status = 'ready'
    L.hold = false
    L.pace = 1
    setHandOn(false)
    count(L.run)
    setPowers([])
    setEnd(null)
    setPlace(null)
    setStatus('ready')
    L.scene?.wait({ sore })
  }, [count, send])

  // The first seconds with the hand are over: now it counts.
  const ready = useCallback(() => {
    const L = live.current
    if (!L.run.practice) return
    release(L.run)
    L.hold = false
    setStatus('playing')
  }, [])

  const goOn = useCallback(() => {
    const L = live.current, { run } = L
    if (!revive(run)) return
    L.unsent = null
    L.due = 0
    L.pace = 1
    L.status = 'playing'
    clear(run, 0.8)
    setLives(run.lives)
    L.scene?.happened({ type: 'revive' }, run)
    setEnd(null)
    setPowers([powerOf(run, 'shield')])
    setStatus('playing')
    sounds.gift('shield')
  }, [sounds])

  const pause = useCallback(() => {
    const L = live.current
    if (L.status === 'paused') { setStatus(L.before); return }
    if (L.status !== 'playing' && L.status !== 'practice') return
    L.before = L.status
    setPowers((list) => list.map(({ kind }) => powerOf(L.run, kind)))
    setStatus('paused')
  }, [])

  // The scene comes after the frame, so the page is there at once.
  useEffect(() => {
    const canvas = canvasRef.current, L = live.current
    let gone = false
    const answer = (e) => {
      const { run } = L
      if (e.type === 'coin') { L.coins?.(run.coins); sounds.coin(performance.now()) }
      else if (e.type === 'gift') { setPowers((list) => [...list.filter((p) => p.kind !== e.kind), powerOf(run, e.kind)]); sounds.gift(e.kind) }
      else if (e.type === 'spent') { setPowers((list) => list.filter((p) => p.kind !== e.kind)); sounds.spent() }
      else if (e.type === 'saved') sounds.saved()
      else if (e.type === 'hurt') { setLives(run.lives); sounds.hurt() }
      else if (e.type === 'won') { L.near = Math.floor(run.way / LONG); setPlace({ n: 'won', name: 'You made it' }); sounds.won() }
      else if (e.type === 'close') sounds.close()
      else if (e.type === 'land') sounds.land()
      else if (e.type === 'jump') sounds.jump()
      else if (e.type === 'crash') {
        const beaten = run.score > L.from
        L.status = 'over'
        L.fell = performance.now()
        L.hit = e.hit
        L.unsent = { score: run.score, distance: Math.floor(metres(run)), difficulty: run.level, revived: run.revived }
        if (run.revived) send()
        count(run)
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
      const { run } = L, moving = L.status === 'playing' || L.status === 'practice'
      if (moving && L.scene.here) {
        L.pace = L.hold ? Math.max(0, L.pace - dt / 0.45) : Math.min(1, L.pace + dt / 0.6)
        L.due = Math.min(L.due + dt, STEP * 3.5)
        while (L.due >= STEP && run.alive) { L.due -= STEP; for (const e of step(run, L.pace)) answer(e) }
        const now = performance.now(), here = Math.floor(run.way / LONG)
        if (!L.told) setOff(true)
        if (here !== L.near && !run.practice) { L.near = here; setPlace({ n: here, name: PLACES[here % PLACES.length].name }) }
        if (run.alive && now - L.told > 110) { L.told = now; L.points?.(run.score) }
        const m = metres(run)
        if (m - L.mark >= MARK) setWay(L.mark = Math.floor(m / MARK) * MARK)
      }
      return { run, rest: L.due, status: L.status, pace: L.pace, hand: L.hand }
    }
    import('../components/runner/scene/scene').then(({ default: makeScene }) => {
      if (gone) return
      L.scene = makeScene(canvas, { id: L.figure, tick, sounds, onLost: () => setTrouble('lost') })
      if (!L.scene) { setTrouble('none'); return }
      if (L.status !== 'ready') L.scene.start(false)
      aim()
      return L.scene.begin().then(() => { if (!gone) canvas.dataset.ready = '' })
    }).catch(() => { if (!gone) setTrouble('lost') })
    // coins fly to the number that counts them
    const aim = () => {
      const a = canvas.getBoundingClientRect(), b = coinRef.current?.getBoundingClientRect()
      if (!L.scene || !b || !a.width) return
      L.scene.counter[0] = ((b.left + 18 - a.left) / a.width) * 2 - 1
      L.scene.counter[1] = 1 - ((b.top + b.height / 2 - a.top) / a.height) * 2
    }
    const box = new ResizeObserver(aim)
    box.observe(canvas)
    return () => { gone = true; box.disconnect(); L.scene?.dispose(); L.scene = null }
  }, [count, sounds, send, turn])

  useEffect(() => () => { send() }, [send])

  useEffect(() => {
    const onHide = () => { const { status: s } = live.current; if (document.hidden && (s === 'playing' || s === 'practice')) pause() }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [pause])

  useEffect(() => {
    if (!place) return undefined
    const id = setTimeout(() => setPlace(null), place.n === 'won' ? 5000 : 2600)
    return () => clearTimeout(id)
  }, [place])

  // The fall is a short scene of its own; the card comes when it has been seen.
  useEffect(() => {
    if (status !== 'over') return undefined
    const L = live.current, { run, from } = L
    L.show = () => { clearTimeout(id); L.show = null; setEnd({ run, text: says(run, from) }); if (run.score > from) sounds.best() }
    const id = setTimeout(() => L.show?.(), 1000 * (calm.matches ? CALM_CARD : HITS[L.hit].card))
    return () => { clearTimeout(id); L.show = null }
  }, [status, sounds])
  const skip = useCallback(() => { const L = live.current; if (L.show && performance.now() - L.fell > 450) L.show() }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [role="dialog"]')) return
      const L = live.current
      if (L.status === 'over') {
        if (e.repeat || (e.code !== 'Space' && e.code !== 'Enter') || e.target.closest?.('button, a')) return
        e.preventDefault()
        if (!L.ended) skip(); else if (L.run.revived) begin(); else goOn()
        return
      }
      const what = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'slide', KeyS: 'slide' }[e.code]
      if (!what || (L.status !== 'playing' && L.status !== 'practice') || (e.code === 'Space' && e.target.closest?.('button, a'))) return
      e.preventDefault()
      if (!e.repeat) act(what)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [act, begin, goOn, skip])
  // A key still held from the run is no answer to the card.
  useEffect(() => {
    live.current.ended = false
    if (!end || list) return undefined
    const id = setTimeout(() => { live.current.ended = true }, 350)
    return () => clearTimeout(id)
  }, [end, list])

  // Without this Chrome swallows the tap that follows a quick swipe.
  useEffect(() => {
    const canvas = canvasRef.current, take = (e) => e.preventDefault()
    canvas.addEventListener('touchmove', take, { passive: false })
    return () => canvas.removeEventListener('touchmove', take)
  }, [turn])

  // A finger that has gone far enough counts at once, not when it is lifted.
  const finger = useRef(null)
  const onDown = (e) => { skip(); finger.current = { x: e.clientX, y: e.clientY, id: e.pointerId } }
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
  const changeLevel = (label) => {
    const next = Object.keys(LEVELS).find((k) => LEVELS[k].label === label)
    write(LEVEL_KEY, next)
    live.current.level = next
    setLevel(next)
  }
  const sign = (value) => { saveName(value); setName(value); live.current.name = value; send() }
  const openList = () => { if (status === 'playing' || status === 'practice') pause(); send(); setList({}) }

  const touch = useMemo(() => window.matchMedia('(pointer: coarse)').matches, [])
  const going = status === 'playing' || status === 'practice'
  const teaching = learnt && off && !handOn && status === 'playing' && !powers.length && score < 900 && !(learnt.side && learnt.jump && learnt.slide)

  const goal = goalOf(level), part = Math.min(1, way / goal)

  const overlay = list ? (
    <Ranks level={level} name={name} mine={L.mine} sent={sent} onName={sign} onRetry={send} onClose={() => setList(null)} />
  ) : status === 'over' && end ? (
    <GameOverlay
      title={end.run.won ? 'You made it' : `${end.run.score.toLocaleString()} points`} won={end.run.won} text={end.text}
      stats={[end.run.won ? ['Points', end.run.score.toLocaleString()] : ['Coins', end.run.coins], ['Distance', `${Math.floor(metres(end.run)).toLocaleString()} m`], ['Best', best.toLocaleString()]]}
      action={end.run.revived ? 'Run again' : 'Go on with a shield'} onAction={() => (end.run.revived ? begin() : goOn())}
      other={end.run.revived ? null : 'Run again'} onOther={() => begin()}
    >
      {name ? null : <NameField onSave={sign} />}
      <div className="hr-more">
        <Button variant="subtle" icon={<Trophy size={16} aria-hidden />} onClick={openList}>{name ? 'Best runs' : 'Sign the list'}</Button>
        <Button variant="subtle" onClick={wait}>Choose a runner</Button>
      </div>
    </GameOverlay>
  ) : trouble ? (
    <GameOverlay
      title={trouble === 'none' ? 'This browser cannot draw 3D' : 'The picture was interrupted'}
      text={trouble === 'none' ? 'Hand Runner needs it. Another browser, or this one with hardware acceleration switched on, can show the game.' : 'The graphics card took it away. Your best run is saved.'}
      action={trouble === 'lost' ? 'Load again' : null} onAction={() => { setTrouble(null); wait(); setTurn((n) => n + 1) }}
    >
      <Link to="/codex" className="hr-away">See the other games</Link>
    </GameOverlay>
  ) : null

  return (
    <GameShell
      slug="hand-runner"
      title="Hand Runner"
      goal={`Run ${goal.toLocaleString()} m: jump over, slide under, go round.`}
      category="Runner"
      score={score} follow={followPoints}
      best={best}
      numbers={[{ label: 'Goal', value: part < 1 ? `${goal.toLocaleString()} m` : 'Reached', bar: part }]}
      status={status === 'practice' ? 'playing' : status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      pauseKey="P"
      onPause={pause}
      onRestart={() => (status === 'ready' ? wait() : begin())}
      onModeRestart={wait}
      rules={RULES}
      difficulty={LEVELS[level].label}
      difficultyModes={MODES}
      onDifficultyChange={changeLevel}
      ownEndScreen
      overlay={overlay}
      controls={CONTROLS}
      footer={<Button block icon={<Trophy size={16} aria-hidden />} onClick={openList}>Best runs</Button>}
    >
      <canvas key={turn} ref={canvasRef} style={fillStage} className="hr-canvas" aria-label="A runner on a path of light over the sea, seen from behind" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { finger.current = null }} />
      {runs > 1 && <i key={runs} className="hr-veil" aria-hidden="true" />}
      {status === 'ready' && !trouble && (
        <>
          <CastPicker game="hand" value={figure} onChange={choose} onStart={() => begin('keys')}>
            <div className="hr-start">
              <Button variant="primary" size="large" icon={<Hand size={20} aria-hidden />} onClick={() => begin('hand')}>Play with your hand</Button>
              <Button size="large" icon={touch ? <Pointer size={20} aria-hidden /> : <Keyboard size={20} aria-hidden />} onClick={() => begin('keys')}>{touch ? 'Play by swiping' : 'Play with keys'}</Button>
              <p>Your hand is seen by the camera. The picture never leaves this browser.</p>
            </div>
          </CastPicker>
          <ul className="hr-legend">
            <li data-kind="low"><i><ChevronUp size={22} strokeWidth={3} aria-hidden /></i>Jump</li>
            <li data-kind="high"><i><ChevronDown size={22} strokeWidth={3} aria-hidden /></i>Slide</li>
            <li data-kind="wall"><i><ChevronsLeftRight size={22} strokeWidth={3} aria-hidden /></i>Go round</li>
          </ul>
        </>
      )}
      <Coins at={coinRef} follow={followCoins} off={status === 'ready' || Boolean(trouble)} />
      {status !== 'ready' && !trouble && <Lives left={lives} of={LEVELS[level].lives} />}
      {status !== 'ready' && <PowerUps items={powers} still={!going} />}
      {place && status === 'playing' && (
        <p className="hr-place" key={place.n} data-won={place.n === 'won' || undefined} role="status">
          {place.name}{place.n === 'won' && <span>Run on for as long as you like</span>}
        </p>
      )}
      {going && !off && !trouble && <p className="hr-wait" role="status">Getting ready</p>}
      {teaching && (
        <ul className="hr-teach" aria-hidden="true">
          <Lesson done={learnt.side} text="Change lane">{touch ? <MoveHorizontal size={24} /> : <><ArrowLeft size={22} /><ArrowRight size={22} /></>}</Lesson>
          <Lesson done={learnt.jump} text="Jump">{touch ? <MoveUp size={24} /> : <ArrowUp size={22} />}</Lesson>
          <Lesson done={learnt.slide} text="Slide">{touch ? <MoveDown size={24} /> : <ArrowDown size={22} />}</Lesson>
        </ul>
      )}
      <HandCoach hand={hand} status={status} run={runs} onReady={ready} onKeys={() => { ready(); L.run.byHand = false; setHandOn(false) }} onAgain={() => begin()} />
    </GameShell>
  )
}

function Coins({ at, follow, off }) {
  const [n, setN] = useState(0)
  useEffect(() => follow(setN), [follow])
  return <p ref={at} className="hr-coins" data-off={off || undefined} aria-label={`${n} coins`}><i aria-hidden="true" /><b key={n}>{n}</b></p>
}

const Lives = ({ left, of }) => (
  <p className="hr-lives" role="img" aria-label={`${left} of ${of} lives`}>
    {Array.from({ length: of }, (_, i) => <Heart key={i} size={22} data-gone={i >= left || undefined} aria-hidden />)}
  </p>
)

const Lesson = ({ done, text, children }) => (
  <li data-done={done || undefined}><span>{done ? <Check size={22} /> : children}</span>{text}</li>
)

// One true thing about this run.
function says(run, from) {
  const { score, way, close, level } = run, past = Math.floor(metres(run)) - goalOf(level)
  if (run.won) return `Through all three places ${TRIPS[LEVELS[level].trips - 1]}${past > 0 ? `, and ${past.toLocaleString()} m more` : ''}.`
  if (past > -200) return `The goal was only ${-past} m away.`
  if (score > from) return from > 0 ? `${(score - from).toLocaleString()} more than ever before.` : 'Your first run is on the books.'
  if (from - score < from * 0.1) return `Only ${(from - score + 1).toLocaleString()} points short of your best.`
  const next = Math.ceil(LONG - (way % LONG)), n = Math.floor(way / LONG)
  if (next < 90) return `It was only ${next} m to ${PLACES[(n + 1) % PLACES.length].the}.`
  if (close > 2) return `${close} times only a hand's breadth from a hit.`
  return n > 0 ? `You came as far as ${PLACES[n % PLACES.length].the}.` : `${next} m further on begin ${PLACES[1].the}.`
}
