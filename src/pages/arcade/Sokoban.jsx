// /codex/sokoban: push every crate onto a place. Twenty levels in four halls.
//
//   sokoban/engine.js   the rules; levels.js the levels; hint.js and solver.js the
//                       hint, worked out beside the page (think.worker.js)
//   sokoban/halls.js    the four places, crates.js what is pushed, figure.js the worker
//   sokoban/board.js    hands, steps, light and sound
//   sokoban/Editor.jsx  a level of one's own; ?lvl= opens one somebody sent
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Infinity as NoLimit, Lightbulb, PencilRuler, RotateCcw, Star, Undo2 } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import LevelMap from '../../components/arcade/LevelMap'
import Stars from '../../components/arcade/Stars'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'
import { fillStage } from '../../components/arcade/stageCanvas'
import makeThinker from '../../components/arcade/thinker'
import '../../components/arcade/tools.css'
import useGameKeys from '../../components/arcade/useGameKeys'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useLater from '../../components/arcade/useLater'
import useSound from '../../components/arcade/useSound'
import useTimePlayed from '../../components/arcade/useTimePlayed'
import useWide from '../../components/arcade/useWide'
import { Button } from '../../components/ui'
import { clearedIn, record, timesOf } from '../../lib/player/times'
import Editor from './sokoban/Editor'
import Mini from './sokoban/Mini'
import makeBoard from './sokoban/board'
import { decode, move, parse, solved, starsFor } from './sokoban/engine'
import { HALLS } from './sokoban/halls'
import help, { makeGuide } from './sokoban/hint'
import { LEVELS, PAR } from './sokoban/levels'
import './sokoban/sokoban.css'

const RULES = [
  { heading: 'Goal', body: 'Push every crate onto a marked place on the floor. A crate that stands right gets a green tick, and the corners around it turn green. When all of them stand right, the level is solved.' },
  { heading: 'Pushing', body: 'You can only push, never pull, and only one crate at a time. A crate does not move against a wall or another crate. One that is stuck in a corner stays there: take the step back, or start the level again.' },
  { heading: 'Keyboard', body: 'Arrow keys or WASD take a step. Hold one down to walk on.\nZ takes a step back, hold it to go back further. H shows the next step, R starts the level again, M or Escape opens all levels.' },
  { heading: 'Mouse and touch', body: 'Swipe for a step, and keep the finger down to walk on. Tap a spot to walk there. Tap the crate beside you to push it.' },
  { heading: 'Stars', body: 'Three stars for a solution within 75% of par, two within 110%, one for any solution. Every step counts as a move. The best result of each level is kept.' },
  { heading: 'Hints', body: 'A hint looks for a way to the solution and shows its next step. If the level cannot be solved any more, it says how many steps to take back, and does not count. Easy has no limit, but three stars need 5 hints or fewer. Medium has 3 per level, Hard has 1.' },
  { heading: 'Levels', body: 'Twenty levels in four halls, all of them open. Below the list of all levels you can make one of your own and send it to somebody as a link.' },
  { heading: 'Difficulty', body: 'The levels are the same on every difficulty. Easy raises par by 30% and lets you go back as far as you like. Hard lowers par by 20% and lets you go back 5 steps. With Custom you set all of it yourself.' },
]
// endless: more hints than hintBudget may be taken, but not for three stars.
const DIFFICULTIES = {
  Easy: { hintBudget: 5, endless: true, undoDepth: 999, showCounter: 1, parLenience: 1.3 },
  Medium: { hintBudget: 3, undoDepth: 500, showCounter: 1, parLenience: 1.0 },
  Hard: { hintBudget: 1, undoDepth: 5, showCounter: 1, parLenience: 0.8 },
}
const CUSTOM_SCHEMA = {
  hintBudget: { label: 'Hints per level', min: 0, max: 10, step: 1, default: 3 },
  undoDepth: { label: 'Undo history', min: 5, max: 999, step: 5, default: 500 },
  showCounter: { label: 'Count the moves', min: 0, max: 1, step: 1, default: 1 },
  parLenience: { label: 'Par leniency', min: 0.5, max: 2.0, step: 0.05, default: 1.0 },
}
const CONTROLS = [
  { key: 'Arrows / WASD', label: 'Walk and push', touch: 'Swipe' },
  { key: 'Z', label: 'Undo' }, { key: 'R', label: 'Restart' }, { key: 'H', label: 'Hint' }, { key: 'M', label: 'All levels' },
]
const KEYS = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', z: 'undo' }
const HALL = 5, STARS = 'sid-sokoban-stars', MAPS = LEVELS.map(([, text]) => parse(text))
const FIRST_DRAFT = '########\n#      #\n#  $.  #\n#  @   #\n########'
const readStars = () => { try { return JSON.parse(localStorage.getItem(STARS)) ?? {} } catch { return {} } }
const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`

// Where a visit begins: the level of a link, or the first one without stars.
function firstRun(stars) {
  const code = new URLSearchParams(window.location.search).get('lvl'), text = code && decode(code), own = text && parse(text)
  if (own?.player) return fresh(own, -1)
  const next = LEVELS.findIndex((_, i) => !stars[i])
  return fresh(MAPS[Math.max(0, next)], Math.max(0, next))
}
const fresh = (first, index) => ({ first, index, level: first, moves: 0, past: [], won: false, hint: null, hints: 0, hall: index < 0 ? 0 : Math.floor(index / HALL) })

const starsOf = (run, cfg, moves = run.moves) => starsFor(moves, PAR[run.index] * cfg.parLenience, cfg.endless && run.hints > cfg.hintBudget)

export default function Sokoban() {
  const wide = useWide(), [soundOn, toggleSound] = useSound()
  const [stars, setStars] = useState(readStars)
  const [run, setRun] = useState(() => firstRun(stars))
  const [open, setOpen] = useState(null) // 'map' or 'editor'
  const [draft, setDraft] = useState(FIRST_DRAFT)
  const [hintsUsed, setHintsUsed] = useState(0)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('sokoban'))
  const [customValues, setCustomValues] = useState(() => savedCustom('sokoban', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const { index, level, moves, won, hint } = run
  const par = index < 0 ? null : Math.round(PAR[index] * cfg.parLenience)
  const [covered, setCovered] = useState(false) // the rules or the scoreboard lie over it
  const clock = useTimePlayed(moves > 0 && !won && !open && !covered)
  const hintsLeft = cfg.endless ? Infinity : Math.max(0, cfg.hintBudget - hintsUsed)
  useEffect(() => setHintsUsed(0), [cfg, index])

  // The board asks between two frames, so what counts is what `now` holds.
  const now = useRef(run), canvas = useRef(null), board = useRef(null), host = useRef({}), think = useRef(null), guide = useRef(null), order = useRef([])
  const put = (next) => { now.current = host.current.play = next; setRun(next) }
  const change = (next) => { think.current?.drop(); put(next) }
  const begin = (map, i) => { clock.reset(); change(fresh(map, i)) }

  const onStep = (way) => {
    const was = now.current, got = !was.won && move(was.level, way)
    if (!got) return null
    const done = solved(got.level), past = [...was.past, was.level].slice(-cfg.undoDepth), next = { ...was, level: got.level, moves: was.moves + 1, past, won: done, hint: null, took: '' }
    // Best times are for those who found the way themselves, as on the scoreboard.
    if (done && was.index >= 0 && !hintsUsed) {
      next.took = clearedIn('sokoban', '', was.index, clock.ms()).text
      record({ game: 'sokoban', level: String(was.index + 1), kind: 'moves', value: next.moves, quiet: true })
    }
    change(next)
    if (done && was.index >= 0) {
      const s = starsOf(next, cfg)
      setStars((all) => { const more = { ...all, [was.index]: Math.max(all[was.index] || 0, s) }; try { localStorage.setItem(STARS, JSON.stringify(more)) } catch { /* private mode */ } return more })
    }
    return { box: got.box, home: got.home, won: done }
  }
  const onUndo = () => {
    const was = now.current
    if (!was.past.length) return
    getSfx().beep({ freq: 300, type: 'sine', dur: 0.05, gain: 0.03, sweep: -80 })
    change({ ...was, level: was.past.at(-1), past: was.past.slice(0, -1), moves: was.moves - 1, won: false, hint: null })
  }
  const load = (i) => { begin(MAPS[i], i); setOpen(null) }
  const restart = () => begin(now.current.first, now.current.index)
  const playOwn = (text) => { begin(parse(text), -1); setHintsUsed(0); setOpen(null) }

  const askHint = () => {
    const was = now.current
    if (was.won || was.hint?.busy) return
    if (!hintsLeft) { put({ ...was, hint: { text: `No hints left for this level. There ${cfg.hintBudget === 1 ? 'is' : 'are'} ${cfg.hintBudget || 'none'} on this difficulty.` } }); return }
    const show = (way) => {
      const hints = now.current.hints + 1, tells = cfg.endless && hints === cfg.hintBudget + 1 ? ` Three stars need ${cfg.hintBudget} hints or fewer.` : ''
      put({ ...now.current, hints, hint: { way, text: `Next step: ${board.current.wayOnStage(way)}.${tells}` } })
      setHintsUsed((n) => n + 1)
    }
    guide.current ??= makeGuide(move)
    const known = guide.current.next(was.level)
    if (known) { show(known); return }
    put({ ...was, hint: { busy: true, text: 'Looking for a way…' } })
    think.current.ask([was.level, was.past]).then(({ steps, lost, back }) => {
      if (steps) { guide.current.learn(was.level, steps); show(steps[0]); return }
      const text = !lost ? 'No solution found from here. Take some steps back, or try without a hint.'
        : back ? `This can't be solved any more. Take back ${count(back, 'step')}, then it can.`
        : was.moves ? "This can't be solved any more. Start the level again." : 'This level has no solution.'
      put({ ...now.current, hint: { text } })
    })
  }

  // Keys: the last one that is still down says where to go.
  const keys = useHeldKeys((key) => {
    const way = KEYS[key]
    if (!way || open) return
    order.current = [...order.current.filter((k) => k.key !== key), { key, at: performance.now() }]
    if (way === 'undo') { onUndo(); board.current.sync() } else board.current.press(way)
  })
  const held = (ms) => {
    order.current = order.current.filter((k) => keys.current[k.key])
    const last = order.current.at(-1), way = KEYS[last?.key]
    return way && performance.now() - last.at >= (way === 'undo' && ms ? 380 : ms) ? way : null
  }
  const shows = useLater(won, 1250)
  const next = index >= 0 && index < LEVELS.length - 1 ? index + 1 : null
  useGameKeys((key, e) => {
    if (key === 'm' || key === 'escape') { setOpen(open ? null : 'map'); return }
    if (open) return
    if (key.startsWith('arrow')) e.preventDefault()
    else if (key === 'h') askHint()
    else if (key === 'enter' && shows && e.target === document.body) { if (next === null) setOpen('map'); else load(next) }
  })

  Object.assign(host.current, { play: now.current, away: open !== null, held, onStep, onUndo })
  useEffect(() => {
    think.current = makeThinker(() => new Worker(new URL('./sokoban/think.worker.js', import.meta.url), { type: 'module' }), help)
    board.current = makeBoard(canvas.current, host)
    return () => { board.current.close(); think.current.close() }
  }, [])
  useEffect(() => { board.current.sync() }, [run])

  const openMap = useCallback(() => setOpen('map'), [])
  const all = LEVELS.filter((_, i) => stars[i]).length, hall = Math.floor(Math.max(0, index) / HALL), got = Object.values(stars).reduce((sum, s) => sum + (Number(s) || 0), 0)
  const way = useMemo(() => ({
    dots: Array.from({ length: HALL }, (_, k) => ({ done: !!stars[hall * HALL + k], open: true, here: hall * HALL + k === index })),
    text: `${all} of ${LEVELS.length} solved`,
    onOpen: openMap,
  }), [stars, hall, index, all, openMap])
  const parts = useMemo(() => {
    if (open !== 'map') return null
    const times = timesOf('sokoban')
    return HALLS.map(({ name, hue }, h) => ({
      name, hue,
      levels: Array.from({ length: HALL }, (_, k) => { const i = h * HALL + k; return { name: LEVELS[i][0], art: <Mini level={MAPS[i]} hall={h} />, done: !!stars[i], stars: stars[i] || 0, time: times[i + 1] } }),
    }))
  }, [open, stars])
  const numbers = useMemo(() => (!wide || index < 0 || !cfg.showCounter ? [] : [{ label: won ? 'Stars' : 'Stars in reach', value: starsOf(run, cfg, won ? moves : moves + 1), of: 3, Icon: Star, gold: true }]), [wide, cfg, run])

  const tools = (
    <div className="game-tools" data-list={!wide || undefined} style={{ '--cols': wide ? 2 : 3 }}>
      <Button icon={<Undo2 size={16} aria-hidden="true" />} disabled={!run.past.length} onClick={() => { onUndo(); board.current.sync() }}>Undo</Button>
      {!wide && <Button icon={<RotateCcw size={16} aria-hidden="true" />} onClick={restart}>Restart</Button>}
      <Button icon={<Lightbulb size={16} aria-hidden="true" />} disabled={won} onClick={askHint} aria-label={cfg.endless ? 'Hint, as many as you like' : `Hint, ${hintsLeft} left`} title={cfg.endless ? 'As many hints as you like (H)' : 'Hint (H)'}>
        Hint<b className="sk-left">{cfg.endless ? <NoLimit aria-hidden="true" /> : hintsLeft}</b>
      </Button>
    </div>
  )

  return (
    <GameShell
      title="Sokoban" goal="Push every crate onto a marked place." category="Strategy" hue={HALLS[run.hall].hue}
      heading={index < 0 ? 'Own level' : `Level ${index + 1} of ${LEVELS.length}`} name={LEVELS[index]?.[0]}
      way={way} numbers={numbers}
      score={cfg.showCounter ? moves : null} scoreLabel="Moves" best={par ?? '—'} bestLabel="Par" trackBest={false}
      result={index < 0 ? null : { value: hintsUsed ? null : moves, level: String(index + 1) }}
      status={won ? 'won' : 'playing'} soundOn={soundOn} onSoundToggle={toggleSound} onRestart={restart} ownRestart={!wide}
      rules={RULES} controls={CONTROLS}
      difficulty={difficulty} onDifficultyChange={setDifficulty} customSchema={CUSTOM_SCHEMA} customValues={customValues} onCustomChange={setCustomValues}
      footer={wide && tools} onRulesOpen={setCovered}
      overlay={
        open === 'map' ? (
          <div className="sk-map contents">
            <LevelMap summary={<><Star size={17} fill="currentColor" aria-hidden="true" /> {got} of {LEVELS.length * 3} stars</>} parts={parts} here={index} onPick={load} onClose={() => setOpen(null)}>
              <Button className="sk-make" icon={<PencilRuler size={16} aria-hidden="true" />} onClick={() => setOpen('editor')}>Make a level</Button>
            </LevelMap>
          </div>
        ) : open === 'editor' ? <Editor text={draft} onText={setDraft} onPlay={playOwn} onClose={() => setOpen(null)} />
          : shows ? (
            <GameOverlay
              won title={all === LEVELS.length && index === LEVELS.length - 1 ? 'All halls are in order' : 'Solved'} text={`${count(moves, 'move')}${par === null ? '' : `, par ${par}`}${index >= 0 && starsOf(run, cfg) < starsFor(moves, PAR[index] * cfg.parLenience) ? '. Three stars need fewer hints.' : ''}${run.took ? `. ${run.took}.` : ''}`}
              action={next === null ? 'All levels' : 'Next level'} onAction={() => (next === null ? setOpen('map') : load(next))}
              other="Play it again" onOther={restart}
            >
              {index >= 0 && <Stars value={starsOf(run, cfg)} size={30} />}
            </GameOverlay>
          ) : <></>
      }
    >
      <div className="stage-col tool-stage">
        <div className="stage-board sk" data-hall={run.hall}>
          <canvas ref={canvas} style={fillStage} data-scenery role="img" aria-label={`The room: ${count(level.boxes.length, 'crate')}, ${level.boxes.filter(([x, y]) => level.grid[y][x] === '.').length} in place`} />
          <div className="sk-air" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
          {hint && !won && <p className="board-note" role="status">{hint.text}</p>}
        </div>
        {!wide && <div className="tool-dock">{tools}</div>}
      </div>
    </GameShell>
  )
}
