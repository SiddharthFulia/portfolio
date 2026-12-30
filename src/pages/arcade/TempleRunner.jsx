// Temple Runner: a run over the bridges of a ruined city, with its monkey behind.
//
// This page is the frame: keys, touch, what is saved, the cards before and
// after. The rules are in temple-runner/run.js (no picture, no React), the
// scene in temple-runner/show.js (three.js, loaded when the page is there).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Circle } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import CastPicker from '../../components/arcade/runner/CastPicker'
import { useFigure } from '../../components/arcade/runner/casts'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import useSound from '../../components/arcade/useSound'
import Hud from './temple-runner/Hud'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES, levelAt } from './temple-runner/rules'
import { PACE, TURN_Z, howNear, jump, newRun, slide, steer, step } from './temple-runner/run'
import { earn, readBest, readEarned, writeBest } from './temple-runner/saved'
import makeSounds from './temple-runner/sounds'

const STEP = 1 / 60
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'slide', KeyS: 'slide' }
const TITLES = { gap: 'You fell through a gap', rock: 'You ran into a rock', vine: 'You ran into the vines', corner: 'You missed the corner', monkey: 'The monkey got you' }
const COUNTS = { coinCount: ['coin', 'coins'], gemCount: ['gem', 'gems'], turnCount: ['corner', 'corners'], slideCount: ['slide', 'slides'], jumpCount: ['jump', 'jumps'] }
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

// One true sentence about this run: what was nearly reached.
function almost(run, best) {
  const m = run.missions.filter((x) => !x.done && x.kind !== 'distance' && x.progress / x.target >= 0.7).sort((a, b) => b.progress / b.target - a.progress / a.target)[0]
  if (m) { const left = m.target - m.progress; return `${left} more ${COUNTS[m.kind][left === 1 ? 0 : 1]} and a mission would have been done.` }
  const short = best - run.end.score
  return short > 0 && short < best * 0.25 ? `${short.toLocaleString()} m short of your best.` : undefined
}

const Missions = ({ list }) => (
  <ul className="w-full max-w-xs space-y-1.5 text-left text-sm [@media(max-height:560px)]:hidden">
    {list.map((m) => (
      <li key={m.id} className="flex items-center gap-2 text-ink-2">
        {m.done ? <Check size={16} className="shrink-0 text-emerald-300" aria-label="Done" /> : <Circle size={16} className="shrink-0 text-ink-3" aria-hidden="true" />}
        <span className={m.done ? 'text-emerald-300' : ''}>{m.label}</span>
        <span className="ml-auto tabular-nums">{Math.min(m.target, Math.floor(m.progress)).toLocaleString()}/{m.target.toLocaleString()}</span>
      </li>
    ))}
  </ul>
)

export default function TempleRunner() {
  const canvasRef = useRef(null), boxRef = useRef(null), hud = useRef(null), live = useRef({ due: 0, told: 0, cheer: 0, goal: 0, lit: false, passed: false })
  const sounds = useMemo(makeSounds, [])
  const [soundOn, toggleSound] = useSound()
  const [figure, chooseFigure] = useFigure('temple')
  const [status, setStatus] = useState('ready') // ready | playing | paused | over
  const [seen, setSeen] = useState({ score: 0, level: 1, monkey: 'Far' })
  const [best, setBest] = useState(readBest)
  const [missions, setMissions] = useState([])
  const [end, setEnd] = useState(null)
  const [no3d, setNo3d] = useState(false)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('temple-runner'))
  const [customValues, setCustomValues] = useState(() => savedCustom('temple-runner', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  live.current.cfg = cfg
  live.current.status = status
  live.current.best = best

  const fresh = useCallback((next) => {
    const l = live.current
    l.run = newRun(undefined, readEarned().speedBonus)
    l.due = 0; l.lit = l.passed = false; l.cheer = 0
    l.goal = readBest()
    l.show?.fresh(l.run)
    hud.current?.clear()
    delete boxRef.current?.dataset.dip
    setSeen({ score: 0, level: 1, monkey: 'Far' })
    setMissions(l.run.missions)
    setEnd(null)
    setStatus(next)
    if (l.show) { if (next === 'ready') l.show.cast.wait(); else l.show.begin({ swing: false }) }
  }, [])
  const begin = useCallback(() => {
    if (live.current.status !== 'ready') return
    live.current.show?.begin({ swing: true })
    setStatus('playing')
  }, [])
  // Who has run once runs again at once, with the same figure.
  const again = useCallback(() => fresh('playing'), [fresh])
  const choose = useCallback(() => fresh('ready'), [fresh])
  const pause = useCallback(() => setStatus((s) => (s === 'paused' ? 'playing' : s === 'playing' && live.current.run.alive ? 'paused' : s)), [])

  const happened = useCallback((e, l) => {
    const { run, show } = l
    show.event(e, run)
    if (e.type === 'coin') hud.current?.coins(run.coinCount, sounds.coin())
    else if (e.type === 'gem') { hud.current?.gems(run.gemCount); sounds.gem() }
    else if (e.type === 'turned') { sounds.turned(); l.lit = false }
    else if (e.type === 'mission') { const { speedBonus } = earn(); hud.current?.say(e.mission.label, `Mission done. From the next run you are ${Math.round(speedBonus * 100)}% faster.`); sounds.mission() }
    else if (e.type === 'level') sounds.level()
    else if (e.type === 'end') sounds.end(e.cause)
    else sounds[e.type]?.()
  }, [sounds])

  // The card comes when the last scene is over, or at a press.
  const finish = useCallback(() => {
    const l = live.current, { run } = l
    if (!run?.end || l.status !== 'playing') return
    const { score, cause } = run.end
    setEnd({ score, cause, coins: run.coinCount, gems: run.gemCount, corners: run.turnCount, text: almost(run, l.goal) })
    setSeen({ score, level: levelAt(score), monkey: howNear(run.monkey) })
    setMissions([...run.missions])
    if (score > l.goal) { writeBest(score); setBest(score) }
    setStatus('over')
  }, [])

  const frame = useCallback((dt) => {
    const l = live.current, { run, show, cfg } = l
    if (!run || !show) return
    if (l.status === 'playing' && run.alive) {
      l.due = Math.min(l.due + dt, STEP * 5)
      while (l.due >= STEP && run.alive) {
        l.due -= STEP
        step(run, STEP, cfg)
        for (const e of run.events.splice(0)) happened(e, l)
      }
      const lit = run.turnDir !== 0 && run.turnIn < TURN_Z
      if (lit && !l.lit) sounds.now()
      l.lit = lit
      if (!l.passed && l.goal > 300 && run.distance > l.goal) { l.passed = true; hud.current?.say('Farther than ever', `Your best was ${l.goal.toLocaleString()} m`); sounds.best(); show.petals() }
      sounds.pass(dt, { speed: run.pace * 1.1, ground: run.height <= 0 && run.slide <= 0, hour: show.look.hour, monkey: run.monkey })
      l.told += dt
      if (l.told > 0.12) {
        l.told = 0
        const monkey = howNear(run.monkey)
        setSeen((was) => (was.score === run.score && was.level === run.level && was.monkey === monkey ? was : { score: run.score, level: run.level, monkey }))
      }
    }
    show.draw(run, dt, run.alive && l.status === 'playing' ? l.due : 0, cfg, l.goal > 300 && !l.passed ? (l.goal - run.distance) * PACE : null)
    if (l.status !== 'ready') { const at = show.figureOnScreen(); hud.current?.place(at.x, at.y, at.tall); hud.current?.breath(run.alive ? run.stamina : 1, run.sprinting && run.alive) }
    if (l.status === 'playing' && !run.alive && show.over) {
      if (run.end.score <= l.goal || calm.matches || l.cheer > 1.5) finish()
      else {
        // a new best: the picture dips, and the runner stands before the city
        if (!l.cheer) boxRef.current.dataset.dip = ''
        const before = l.cheer
        l.cheer += dt
        if (before < 0.26 && l.cheer >= 0.26) { show.cheer(); delete boxRef.current.dataset.dip }
      }
    }
  }, [finish, happened, sounds])

  // The scene. The page stands before it is loaded.
  useEffect(() => {
    let gone = false, show = null
    const l = live.current
    l.run ??= newRun(undefined, readEarned().speedBonus)
    setMissions(l.run.missions)
    import('./temple-runner/show').then(({ default: makeShow }) => makeShow(canvasRef.current, {
      id: l.figure, calm: () => calm.matches, frame: (dt, now) => l.frame(dt, now), onLost: () => setNo3d(true), onCall: sounds.call,
    })).then((made) => {
      if (gone) { made?.dispose(); return }
      if (!made) { setNo3d(true); return }
      show = l.show = made
      l.goal = readBest()
      show.fresh(l.run)
      if (l.status === 'playing') show.begin({ swing: true })
      show.stage.start()
    }).catch(() => { if (!gone) setNo3d(true) })
    return () => { gone = true; l.show = null; show?.dispose() }
  }, [sounds])
  live.current.frame = frame
  live.current.figure = figure

  useEffect(() => {
    const { show } = live.current
    if (status === 'paused') show?.stage.stop(); else show?.stage.start()
  }, [status])

  const act = useCallback((what) => {
    const { run, status } = live.current
    if (status !== 'playing') return
    if (!run.alive) { finish(); return }
    if (what === 'left') steer(run, -1)
    else if (what === 'right') steer(run, 1)
    else if (what === 'jump') jump(run)
    else slide(run)
    for (const e of run.events.splice(0)) happened(e, live.current)
  }, [finish, happened])

  useEffect(() => {
    const down = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, [role="dialog"]')) return
      if (e.key === 'Shift' && !e.repeat) { if (live.current.run) live.current.run.sprint = true; return }
      const what = KEYS[e.code]
      if (!what || live.current.status !== 'playing') return
      e.preventDefault()
      if (!e.repeat) act(what)
    }
    const up = (e) => { if (e.key === 'Shift' && live.current.run) live.current.run.sprint = false }
    const away = () => { if (live.current.run) live.current.run.sprint = false; if (document.hidden) setStatus((s) => (s === 'playing' && live.current.run.alive ? 'paused' : s)) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', away)
    document.addEventListener('visibilitychange', away)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', away); document.removeEventListener('visibilitychange', away) }
  }, [act])

  // Touch: a swipe counts as soon as it is one, the finger may go on into the
  // next. A tap jumps, a finger that rests sprints.
  useEffect(() => {
    const c = canvasRef.current
    let from = null, rest = 0
    const down = (e) => {
      from = { x: e.clientX, y: e.clientY, used: false }
      c.setPointerCapture?.(e.pointerId)
      rest = setTimeout(() => { if (from && live.current.status === 'playing') { from.used = true; live.current.run.sprint = true } }, 260)
    }
    const move = (e) => {
      if (!from) return
      const dx = e.clientX - from.x, dy = e.clientY - from.y
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return
      const what = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'jump' : 'slide'
      if (what !== from.was) act(what)
      from = { x: e.clientX, y: e.clientY, used: true, was: what }
    }
    const up = () => {
      clearTimeout(rest)
      if (from && !from.used) act('jump')
      from = null
      if (live.current.run) live.current.run.sprint = false
    }
    const lost = () => { clearTimeout(rest); from = null; if (live.current.run) live.current.run.sprint = false }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', lost)
    return () => { clearTimeout(rest); c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', lost) }
  }, [act])

  const pick = useCallback((id, dir) => { chooseFigure(id); live.current.show?.cast.choose(id, dir) }, [chooseFigure])
  const earned = status === 'over' ? readEarned() : null
  const numbers = useMemo(() => [{ label: 'Monkey', value: seen.monkey, low: seen.monkey === 'Close' }], [seen.monkey])

  const overlay = status === 'over' && end ? (
    <GameOverlay
      title={TITLES[end.cause]}
      text={end.text}
      stats={[['Distance', `${end.score.toLocaleString()} m`], ['Corners', end.corners], ['Coins', end.coins], ['Gems', end.gems]]}
      action="Run again" onAction={again} other="Change runner" onOther={choose}
    >
      <Missions list={missions} />
      {earned?.gems > 0 && (
        <p className="text-sm text-ink-2 [@media(max-height:560px)]:hidden">
          {earned.gems} {earned.gems === 1 ? 'mission' : 'missions'} done so far: you run {Math.round((earned.speedBonus || 0) * 100)}% faster for good.
        </p>
      )}
    </GameOverlay>
  ) : null

  return (
    <GameShell
      title="Temple Runner"
      goal="Run as far as you can, and turn where the path turns."
      category="Runner"
      score={seen.score}
      best={best}
      level={seen.level}
      status={no3d ? 'idle' : status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      pauseKey="P"
      onPause={no3d ? undefined : pause}
      onRestart={no3d ? undefined : status === 'ready' ? choose : again}
      onModeRestart={choose}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      overlay={overlay}
      numbers={numbers}
      controls={[
        { key: '← / →', label: 'Turn / lane' },
        { key: '↑', label: 'Jump' },
        { key: '↓', label: 'Slide' },
        { key: 'Shift', label: 'Sprint' },
        { key: 'Swipe', label: 'Turn, change lane, jump or slide' },
        { key: 'Hold', label: 'Sprint', only: 'touch' },
        { key: 'P', label: 'Pause' },
        { key: 'R', label: 'Restart' },
      ]}
    >
      <div ref={boxRef} className="tr-stage">
        <canvas ref={canvasRef} aria-label="The runner on the bridges of a ruined city" role="img" />
        {!no3d && status !== 'ready' && <Hud ref={hud} />}
        {!no3d && status === 'ready' && (
          <>
            <CastPicker game="temple" value={figure} onChange={pick} onStart={begin} />
            {missions.length > 0 && (
              <section className="tr-missions">
                <h2>Missions this run</h2>
                <ul>{missions.map((m) => <li key={m.id}>{m.label}</li>)}</ul>
              </section>
            )}
          </>
        )}
        {no3d && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center">
            <p className="max-w-sm rounded-2xl bg-black/70 p-6 leading-relaxed text-white">This game is drawn in 3D, and this browser does not offer that here. <Link to="/codex" className="font-semibold underline underline-offset-4">All other games</Link></p>
          </div>
        )}
      </div>
    </GameShell>
  )
}
