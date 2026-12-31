// Line Rider: draw a line, send the rider, bring him to the flag.
//
//   line-rider/levels.js   the 24 levels, each with a solution that is ridden
//                          by scripts/test-line-rider.mjs
//   line-rider/ride.js     the ride: fixed steps, the same every time
//   line-rider/strokes.js  from the hand to a line
//   line-rider/valley.js   the free valley: no end, own tracks, the demo
//   line-rider/board.js    the canvas: loop, camera, pen
//   line-rider/backdrop.js, world.js, rider.js   what it looks like
//
// This file knows what is drawn, what may be undone and what comes next.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Star } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'
import { fillStage } from '../../components/arcade/stageCanvas'
import useGameKeys from '../../components/arcade/useGameKeys'
import useWide from '../../components/arcade/useWide'
import { Button } from '../../components/ui'
import { useTheme } from '../../hooks/useTheme'
import { LOOKS } from './line-rider/backdrop'
import makeBoard from './line-rider/board'
import Dock from './line-rider/Dock'
import LevelMap from '../../components/arcade/LevelMap'
import useSound from '../../components/arcade/useSound'
import { LEVELS, PARTS } from './line-rider/levels'
import { LevelPanel, ValleyPanel } from './line-rider/Panel'
import { clearedIn, timesOf } from '../../lib/player/times'
import { VALLEY, allStars, loadProgress, saveProgress } from './line-rider/progress'
import { solve } from './line-rider/ride'
import { curve, inkOf, rub } from './line-rider/strokes'
import { CUSTOM_SCHEMA, DIFFICULTIES, demo, loadBest, loadTrack, onlyHere, saveBest, saveTrack } from './line-rider/valley'
import { whatHappened } from './line-rider/words'
import './line-rider/line-rider.css'

const RULES = [
  { heading: 'What to do', body: 'Bring the rider to the black and white flag. He cannot steer: he slides wherever your line takes him. Draw it from the end of the wooden ramp, press "Send the rider" and watch. If he falls, your drawing stays and you mend it.' },
  { heading: 'Levels', body: 'There are 24 levels in four parts. Reaching the flag opens the next one. The stars are extra: he collects them on his way. The map shows every level, and you can go back to any that is open.' },
  { heading: 'Drawing', body: 'Hold and drag to draw. A line that begins or ends near the ramp, the ground or another line catches on to it. The eraser takes away just the piece you rub over. Undo, Redo and Clear do what they say. In orange air lines melt, there he has to fly.' },
  { heading: 'Lines', body: 'He rides on the upper side of a line. The red line pushes him on, the violet one throws him back up and the green one slows him down. A coloured line only appears in the levels that have one, and its ink is short. Drawn along the ground, it paints the ground.' },
  { heading: 'Falling', body: 'A steep drop onto flat ground is too hard for him. Let the line run the way he falls and he lands softly. After two tries without luck, "Show me" draws a solution and rides it. Your own drawing is still there afterwards.' },
  { heading: 'The free valley', body: 'No goal and no short pencil: draw a track as long as you like. The picture moves along when you draw near its edge. A flag stands at the end of your track. Save keeps the track, Demo shows one. Here you choose how strongly he is pulled down and how smooth the snow is.' },
  { heading: 'Keys', body: 'Space sends the rider and stops him. D draws, E erases, Z is undo, Y is redo, M opens the map, N goes to the next open level. With the board in focus the arrow keys move the pencil, and Enter sets it down and lifts it.' },
]

const EMPTY = []
const HINT = curve(solve(LEVELS[0])[0].pts)
const SPECIAL = ['fast', 'bounce', 'slow']
const HUES = ['#6fb4f2', '#55cdb7', '#c69af0', '#86a4ff']
const mapOf = ({ open, stars }, times) => PARTS.map((name, part) => {
  const each = LEVELS.length / PARTS.length
  return { name, hue: HUES[part], levels: LEVELS.slice(part * each, part * each + each).map((level, k) => ({ name: level.name, locked: part * each + k >= open, done: stars[part * each + k] !== undefined, stars: stars[part * each + k] ?? 0, time: times[part * each + k + 1] })) }
})
const CARDS = ['Made it!', 'Down safely!', 'What a ride!', 'Well drawn!']

export default function LineRider() {
  const [progress, setProgress] = useState(loadProgress)
  const place = progress.last, valley = place === VALLEY, level = valley ? null : LEVELS[place]
  const [strokes, setStrokes] = useState(() => (progress.last === VALLEY ? loadTrack() : progress.tracks[progress.last] ?? EMPTY))
  const [past, setPast] = useState([]), [future, setFuture] = useState([])
  const [tool, setTool] = useState('draw'), [kind, setKind] = useState('snow')
  const [phase, setPhase] = useState('draw') // draw | ride | done
  const [tries, setTries] = useState(0), [guide, setGuide] = useState(null), [trail, setTrail] = useState(null)
  const [note, setNote] = useState(null), [won, setWon] = useState(null), [map, setMap] = useState(false)
  const [saved, setSaved] = useState(valley), [best, setBest] = useState(loadBest)
  const [soundOn, toggleSound] = useSound()
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('line-rider', 'Medium'))
  const [custom, setCustom] = useState(() => savedCustom('line-rider', CUSTOM_SCHEMA))
  const [still, setStill] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const night = useTheme().theme === 'dark', wide = useWide()

  const canvasRef = useRef(null), board = useRef(null), props = useRef(null), live = useRef(new Set()), rubbed = useRef(null), shown = useRef(null)
  const sfx = useMemo(getSfx, []), finger = useMemo(() => window.matchMedia('(pointer: coarse)').matches, [])
  const riding = phase !== 'draw'
  const how = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty] ?? DIFFICULTIES.Medium

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)'), sync = () => setStill(mq.matches)
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  useEffect(() => { saveProgress(progress) }, [progress])
  // The drawing of a level is kept with it. A valley is saved by its button.
  useEffect(() => { if (!valley) setProgress((p) => (p.tracks[place] === strokes ? p : { ...p, tracks: { ...p.tracks, [place]: strokes } })) }, [strokes, place, valley])

  /* ── Ink ─────────────────────────────────────────── */
  const kinds = useMemo(() => ['snow', ...(valley ? SPECIAL : SPECIAL.filter((k) => level.lines?.[k]))], [valley, level])
  const full = useMemo(() => ({ snow: level?.ink ?? Infinity, fast: Infinity, bounce: Infinity, slow: Infinity, ...level?.lines }), [level])
  const left = useMemo(() => Object.fromEntries(kinds.map((k) => [k, full[k] - inkOf(strokes, k)])), [kinds, full, strokes])
  const pencil = kinds.includes(kind) ? kind : 'snow'

  /* ── What changes the drawing ────────────────────── */
  const change = (next) => { setPast((p) => [...p.slice(-99), strokes]); setFuture([]); setStrokes(next); setSaved(false); setTrail(null) }
  const undo = () => { if (riding || !past.length) return; setFuture((f) => [strokes, ...f]); setStrokes(past[past.length - 1]); setPast((p) => p.slice(0, -1)); setSaved(false); setTrail(null); sfx.beep({ freq: 420, type: 'triangle', dur: 0.05, gain: 0.03, sweep: -120 }) }
  const redo = () => { if (riding || !future.length) return; setPast((p) => [...p, strokes]); setStrokes(future[0]); setFuture((f) => f.slice(1)); setSaved(false); setTrail(null); sfx.beep({ freq: 420, type: 'triangle', dur: 0.05, gain: 0.03, sweep: 160 }) }
  const wipe = () => { if (!riding && strokes.length) { change(EMPTY); setNote(null); sfx.noise({ dur: 0.18, gain: 0.03, filterFreq: 900 }) } }

  const go = useCallback((to) => {
    setMap(false); setWon(null); setNote(null); setGuide(null); setTrail(null); setTries(0); setPhase('draw')
    setPast([]); setFuture([]); setTool('draw'); setKind('snow')
    setSaved(to === VALLEY)
    setStrokes(to === VALLEY ? loadTrack() : progress.tracks[to] ?? EMPTY)
    setProgress((p) => ({ ...p, last: to }))
  }, [progress.tracks])
  useLayoutEffect(() => { board.current?.reset() }, [place])

  /* ── The ride ────────────────────────────────────── */
  const send = () => { if (riding || map) return; setNote(null); setPhase('ride'); setMap(false); board.current.send(); sfx.jump() }
  const stop = () => { board.current.stop(); setPhase('draw'); setWon(null) }
  const showMe = () => { if (riding) return; setNote({ text: 'Watch: this is one way to do it.' }); setPhase('ride'); setTrail(null); board.current.show() }
  const showMap = () => { if (riding) stop(); setWon(null); setMap((m) => !m) }
  const keep = () => { saveTrack(strokes); setSaved(true); if (onlyHere()) setNote({ text: 'Saved. The track is too long for your account, so your other devices don’t get it.' }) }
  const showDemo = () => { if (riding) return; shown.current = demo(); change(shown.current); setNote(null); board.current.reset(); setPhase('ride'); requestAnimationFrame(() => board.current?.send()) }

  const onEnd = ({ state, ride, stars, shown: showed, way, best: far }) => {
    if (showed) { setPhase('draw'); setGuide(solve(level)); setNote({ text: 'Follow the dots, or find a way of your own.' }); return }
    if (valley) {
      live.current.forEach((f) => f(far, 'way')) // the board counts now and then: here is the last metre
      // The demo is not the player's work: no best distance for it.
      const ofDemo = strokes === shown.current, top = !ofDemo && far > best
      if (top) { setBest(far); saveBest(far) }
      if (state === 'done') { setPhase('done'); setWon({ far, top, ofDemo }) } else { setPhase('draw'); setTrail(way); setNote({ text: `He fell after ${far.toLocaleString()} m.${top ? ' That is your best so far.' : ''} Carry on from there.`, tone: 'bad' }) }
      return
    }
    if (state === 'done') {
      setPhase('done')
      // How long he was on his way: how long somebody draws doesn't matter here.
      setWon({ stars, title: CARDS[place % CARDS.length], took: clearedIn('line-rider', '', place, ride.time * 1000).text })
      setProgress((p) => ({ ...p, open: Math.max(p.open, Math.min(LEVELS.length, place + 2)), stars: { ...p.stars, [place]: Math.max(p.stars[place] ?? 0, stars) } }))
      sfx.win()
      return
    }
    setPhase('draw'); setTrail(way); setTries((n) => n + 1)
    setNote({ text: whatHappened(ride, level), tone: 'bad' })
  }

  const onEvent = (e) => {
    if (e.type === 'pen') { setNote((n) => (n && !e.keys ? null : e.keys ? { text: e.keys === 'down' ? 'The pencil is down.' : 'The pencil is up.' } : n)) }
    else if (e.type === 'dry') { setNote({ text: e.kind === 'snow' ? 'The pencil is used up. Rub something out, or undo.' : 'That colour is used up. Rub something out, or undo.' }); sfx.beep({ freq: 200, type: 'triangle', dur: 0.12, gain: 0.05, sweep: -60 }) }
    else if (e.type === 'melt') setNote({ text: 'Lines melt in the warm air. Let him fly across.' })
    else if (e.type === 'slide') {
      if (e.on && e.speed > 40) sfx.noise({ dur: 0.16, gain: Math.min(0.026, 0.004 + e.speed / 24000), filterFreq: 700 + e.speed * 3 })
      if (valley) live.current.forEach((f) => f(Math.floor(e.best), 'way'))
    } else if (e.type === 'land') sfx.noise({ dur: 0.12, gain: 0.02 + e.hard * 0.05, filterFreq: 420 })
    else if (e.type === 'star') sfx.coin()
    else if (e.type === 'bell') { sfx.beep({ freq: 1318, type: 'sine', dur: 0.7, gain: 0.07 }); sfx.beep({ freq: 1976, type: 'sine', dur: 0.45, gain: 0.03 }) }
    else if (e.type === 'bounce') sfx.beep({ freq: 260, type: 'triangle', dur: 0.18, gain: 0.07, sweep: 420 })
    else if (e.type === 'hole') sfx.beep({ freq: 620, type: 'sine', dur: 0.24, gain: 0.06, sweep: -420 })
    else if (e.type === 'crack' || e.type === 'break') sfx.noise({ dur: e.type === 'break' ? 0.4 : 0.14, gain: 0.06, filterFreq: 2600 })
    else if (e.type === 'finish') sfx.win()
    else if (e.type === 'crash') { if (e.why === 'fell' || e.why === 'out') sfx.beep({ freq: 420, type: 'triangle', dur: 0.5, gain: 0.05, sweep: -320 }); else sfx.death() }
  }

  const first = place === 0 && progress.stars[0] === undefined
  props.current = {
    level, valley, strokes, tool, kind: pencil, how, night, guide, trail, still,
    look: LOOKS[night ? 'dark' : 'light'][valley ? 0 : Math.floor(place / 6)],
    hint: first ? HINT : null, closed: map || !!won, paused: false,
    onDraw: (lines) => change([...strokes, ...lines]),
    onInk: (n) => live.current.forEach((f) => f(n, pencil)),
    onRub: (at, r, begin) => {
      if (begin) rubbed.current = strokes
      const next = rub(props.current.strokes, at, r)
      if (next === props.current.strokes) return
      if (props.current.strokes === rubbed.current) { change(next); sfx.noise({ dur: 0.08, gain: 0.02, filterFreq: 1500 }) } else setStrokes(next)
      props.current.strokes = next
    },
    onEvent, onEnd,
  }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, () => props.current)
    return () => board.current.close()
  }, [])

  const next = place + 1
  const forward = () => go(next < LEVELS.length ? next : VALLEY)
  useGameKeys((key, e) => {
    const button = e.target?.closest?.('button, a')
    if (key === ' ') { if (riding) { e.preventDefault(); if (!won && !button) stop() } else if (!button && !map) { e.preventDefault(); send() } return }
    if (key === 'escape' && map) return setMap(false)
    if (key === 'm') return showMap()
    if (key === 'n' && !valley && (won || next < progress.open)) return forward()
    if (riding || map) return
    if (key === 'z') undo()
    else if (key === 'y') redo()
    else if (key === 'd') setTool('draw')
    else if (key === 'e') setTool('erase')
  })

  // Before the first line there is one sentence about the board itself.
  const start = !strokes.length && !note && !riding && !map
    ? valley ? 'Draw a slope that begins at the ramp. Demo shows you one.' : first ? `Draw along the dots ${finger ? 'with your finger' : 'with the mouse'}.` : null
    : first && strokes.length && !note && phase === 'draw' && !tries ? 'Now press "Send the rider".' : null
  const says = note?.text ?? start

  return (
    <GameShell
      title="Line Rider"
      category="Physics"
      score={0}
      best={best}
      status={phase === 'ride' ? 'playing' : 'idle'}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      panel={valley
        ? <ValleyPanel best={best} live={live} wide={wide} onMap={showMap} />
        : <LevelPanel index={place} progress={progress} inkLeft={left.snow} live={live} wide={wide} onMap={showMap} />}
      controls={[
        { key: 'Drag', label: 'Draw a line' },
        { key: 'Space', label: 'Send or stop the rider' },
        { key: 'Z', label: 'Undo' },
        { key: 'E', label: 'Eraser' },
        { key: 'M', label: 'All levels' },
      ]}
      rules={RULES}
      difficulty={valley ? difficulty : undefined}
      onDifficultyChange={valley ? (m) => { if (riding) stop(); setDifficulty(m) } : undefined}
      customSchema={valley ? CUSTOM_SCHEMA : null}
      customValues={custom}
      onCustomChange={setCustom}
      overlay={map ? (
        <LevelMap parts={mapOf(progress, timesOf('line-rider'))} here={valley ? -1 : place} summary={<><Star size={18} aria-hidden="true" /> {allStars(progress)} of {LEVELS.length * 3} stars</>} onPick={go} onClose={() => setMap(false)}>
          <Button className="lm-more" variant={valley ? 'tonal' : 'secondary'} onClick={() => go(VALLEY)}>The free valley: draw as far as you like</Button>
        </LevelMap>
      ) : won ? (
        valley ? (
          <GameOverlay
            title="He rode all of it!" won text={won.ofDemo ? 'That was the demo. Change it, or press Clear and draw your own.' : won.top ? 'Your best distance so far. Draw on from the flag.' : 'Draw on from the flag and make it longer.'}
            stats={[['Distance', `${won.far.toLocaleString()} m`], ['Best', `${best.toLocaleString()} m`]]}
            action="Draw on" onAction={stop} other="Ride again" onOther={() => { stop(); setPhase('ride'); board.current.send() }}
          />
        ) : (
          <GameOverlay
            title={next < LEVELS.length ? won.title : 'You are at the top!'} won
            text={next < LEVELS.length ? `He was there in ${won.took}. Next: ${LEVELS[next].name}.` : `He was there in ${won.took}. All ${LEVELS.length} levels done. The free valley is yours now.`}
            action={next < LEVELS.length ? 'Next level' : 'Into the free valley'} onAction={forward}
            other={won.stars < 3 ? 'Try for all stars' : 'Once more'} onOther={stop}
          >
            <span className="lr-won" role="img" aria-label={`${won.stars} of 3 stars`}>
              {[0, 1, 2].map((n) => <Star key={n} size={46} strokeWidth={1.6} fill={n < won.stars ? 'currentColor' : 'none'} className={n < won.stars ? '' : 'text-ink-1/30'} aria-hidden="true" />)}
            </span>
          </GameOverlay>
        )
      ) : null}
    >
      <div className="lr-play">
        <div className="lr-board">
          <canvas
            ref={canvasRef} tabIndex={0} role="application"
            aria-label={`${valley ? 'The free valley' : `Level ${place + 1}, ${level.name}. ${level.goal}`} Arrow keys move the pencil, Enter sets it down and lifts it, Space sends the rider.`}
            style={{ ...fillStage, cursor: riding ? 'default' : { draw: 'crosshair', erase: 'none', move: 'grab' }[tool] }}
          />
          {says && <p key={says} className="lr-note" data-tone={note?.tone} data-low={valley || undefined}>{says}</p>}
          <p className="sr-only" role="status">{says}</p>
        </div>
        <Dock
          valley={valley} kinds={kinds} tool={tool} kind={pencil} full={full} left={left} live={live} wide={wide}
          riding={riding} empty={!strokes.length} canUndo={past.length > 0} canRedo={future.length > 0} saved={saved && strokes.length > 0}
          ready={!valley && place < 3 && strokes.length > 0 && !tries && progress.stars[place] === undefined} helps={!valley && tries > 1}
          onKind={(k) => { setTool('draw'); setKind(k) }} onTool={setTool} onUndo={undo} onRedo={redo} onClear={wipe}
          onMap={showMap} onSend={send} onStop={stop} onShow={showMe}
          onHome={() => board.current.home()} onDemo={showDemo} onSave={keep}
        />
      </div>
    </GameShell>
  )
}
