// Sokoban.jsx — box-pushing puzzle.
// 20 hand-crafted levels of ramping difficulty. Level select screen with
// completion stars (1 = solved, 2 = solved under par moves, 3 = solved
// well under par). Unlimited undo, restart, move counter, solution hint
// (BFS over box-push states — finds the next push toward optimal, may
// bail on the largest levels for perf). Custom level via ?lvl= query
// string, plus a small level editor.

import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Grid3x3, Lightbulb, PencilRuler, RotateCcw, Undo2 } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import Stars from '../../components/arcade/Stars'
import fillCanvas from '../../components/arcade/fillCanvas'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useWide from '../../components/arcade/useWide'
import { Button } from '../../components/ui'
import { getSfx } from '../../components/arcade/sfx'
import { drawCrate, drawHint, drawWorker, paintRoom } from './sokoban/art'
import '../../components/arcade/tools.css'
import useSound from '../../components/arcade/useSound'
import './sokoban/sokoban.css'

const RULES = [
  { heading: 'Goal', body: 'Push every crate onto a target (red ring). A crate on a target turns green and gets a tick. When every crate is on a target the level is cleared (some levels have spare targets).' },
  { heading: 'Controls', body: 'Arrows / WASD — move the player.\nSwipe or tap — the same on a touch screen.\nZ — undo the last move.\nR — restart the current level.\nH — hint (BFS solver finds the next optimal push, may bail on the biggest levels).\nEsc — back to level select.' },
  { heading: 'Rules', body: 'You can only push, never pull. Boxes cannot be pushed into walls or into another box. Getting a box stuck in a corner (not on a target) is unrecoverable — undo or restart.' },
  { heading: 'Star rating', body: '1 star — solved.\n2 stars — solved within 110% of par moves.\n3 stars — solved within 75% of par moves.\nYour stars are kept for every level.' },
  { heading: 'Hints', body: 'The hint solver runs a bounded BFS over box-push states. For small levels it finds an optimal next push instantly; for large levels it may time out and say "too complex". You get 5, 3 or 1 hints per level on Easy, Medium and Hard.' },
  { heading: 'Levels', body: '20 hand-crafted levels of ramping complexity. Custom level via ?lvl=<encoded-string> in the URL, or write one in the editor (Editor button), which can also copy a share link.' },
  { heading: 'Difficulty', body: 'Easy = 5 hints per level, undo history unlimited, par bumped by 30%. Hard = 1 hint per level, only 5 undos, par tightened by 20%. Custom exposes hint budget, undo history depth, move counter visibility, and par leniency.' },
]

const DIFFICULTIES = {
  Easy:   { hintBudget: 5, undoDepth: 999, showCounter: 1, parLenience: 1.3 },
  Medium: { hintBudget: 3, undoDepth: 500, showCounter: 1, parLenience: 1.0 },
  Hard:   { hintBudget: 1, undoDepth: 5,   showCounter: 1, parLenience: 0.8 },
}

const CUSTOM_SCHEMA = {
  hintBudget:   { label: 'Hints per level', min: 0,  max: 10,  step: 1,  default: 3 },
  undoDepth:    { label: 'Undo history',    min: 5,  max: 999, step: 5,  default: 500 },
  showCounter:  { label: 'Move counter (0/1)', min: 0, max: 1, step: 1, default: 1 },
  parLenience:  { label: 'Par leniency',    min: 0.5, max: 2.0, step: 0.05, default: 1.0 },
}

// ── Level format ─────────────────────────────────────────
// Symbols: '#' wall, ' ' floor, '.' target, '$' box, '*' box on target,
//          '@' player, '+' player on target.

const RAW_LEVELS = [
  // 1 — warmup
  `#####
#.@ #
# $ #
#   #
#####`,
  // 2
  `#######
#.    #
#  $  #
#  @  #
#   $ #
#    .#
#######`,
  // 3
  `########
#      #
#  ##  #
# $ $  #
# .@.  #
#      #
########`,
  // 4
  `########
#.    .#
#  $$  #
#  @   #
#  $$  #
#.    .#
########`,
  // 5
  `#########
#   #   #
# $ #   #
#  @$ . #
# $ #   #
#   # . #
######..#
     ####`,
  // 6
  `########
#..    #
#..  $ #
#.. $  #
#  $   #
# @    #
#      #
########`,
  // 7 — tight corridor
  `#######
#.....#
#$$$$$#
#     #
#  @  #
#######`,
  // 8
  `##########
#  #     #
# @$  $. #
#  #  #. #
#  $  $. #
#  #  ## #
#     .  #
##########`,
  // 9
  `########
#      #
# ##.# #
# $  $ #
# .@ . #
# $  $ #
# #.## #
#      #
########`,
  // 10
  `##########
#........#
#$$$$$$$@#
#        #
##########`,
  // 11
  `########
#. . . #
#  $$  #
# $ @$ #
#  $$  #
#. . . #
########`,
  // 12
  `#########
#   #   #
# $ # . #
#  $#.  #
# @     #
# $ # . #
#   #   #
#########`,
  // 13
  `##########
#........#
# $$$$$$ #
#        #
#   @    #
##########`,
  // 14
  `##########
#   #    #
# $ # $. #
#   #  . #
# $ @  . #
#   #  . #
# $ # $. #
#   #    #
##########`,
  // 15
  `##########
#. . . . #
#$ $ $ $ #
#        #
# $ $ $ $#
# . . . .#
#   @    #
##########`,
  // 16 — corner squeeze
  `#########
#.......#
#$$$$$$$#
#       #
#   @   #
#########`,
  // 17
  `##########
##...#####
##$$$#####
##   #####
##  $ .  #
##       #
##@    ..#
##########`,
  // 18
  `##########
#........#
# $$$$$$ #
#  #  #  #
# $    $ #
#  #  #  #
#        #
#   @    #
##########`,
  // 19
  `############
#          #
# $  $  $  #
#          #
#  .  .  . #
#          #
#     @    #
############`,
  // 20 — grand finale
  `############
#. . . . . #
#$ $ $ $ $ #
#          #
#$ $ $ $ $ #
#. . . . . #
#     @    #
############`,
]

function parseLevel(raw) {
  const lines = raw.split('\n')
  const rows = lines.length
  const cols = Math.max(...lines.map((l) => l.length))
  const grid = []
  const boxes = []
  let player = null
  for (let r = 0; r < rows; r++) {
    const row = []
    for (let c = 0; c < cols; c++) {
      const ch = lines[r][c] || ' '
      if (ch === '#') row.push('#')
      else if (ch === '.' || ch === '*' || ch === '+') row.push('.')
      else row.push(' ')
      if (ch === '$' || ch === '*') boxes.push([c, r])
      if (ch === '@' || ch === '+') player = [c, r]
    }
    grid.push(row)
  }
  return { grid, boxes, player, cols, rows }
}

// ── Solver — BFS over (player, boxes) states, capped for perf.
function solveNext(state, cap = 200000) {
  const { grid, cols, rows } = state
  const key = (p, b) => `${p[0]},${p[1]}|${b.map(([x,y])=>x+','+y).sort().join(';')}`
  const startBoxes = state.boxes.map((b) => [...b])
  const start = { p: state.player.slice(), b: startBoxes, prev: null }
  const seen = new Set([key(start.p, start.b)])
  const queue = [start]
  let head = 0
  let nodes = 0
  const isTarget = (x, y) => grid[y]?.[x] === '.'
  const isWall = (x, y) => grid[y]?.[x] === '#' || x < 0 || y < 0 || x >= cols || y >= rows
  while (head < queue.length && nodes < cap) {
    const cur = queue[head++]; nodes++
    const allOn = cur.b.every(([x, y]) => isTarget(x, y))
    if (allOn) {
      // Walk back to the first move
      let n = cur
      while (n.prev && n.prev.prev != null) n = n.prev
      if (n.prev) return { p: n.p, b: n.b }
      return null
    }
    for (const [dx, dy] of [[0,-1],[1,0],[0,1],[-1,0]]) {
      const nx = cur.p[0] + dx, ny = cur.p[1] + dy
      if (isWall(nx, ny)) continue
      let newB = cur.b
      const boxIdx = cur.b.findIndex(([bx, by]) => bx === nx && by === ny)
      if (boxIdx !== -1) {
        const bxN = nx + dx, byN = ny + dy
        if (isWall(bxN, byN)) continue
        if (cur.b.some(([bx, by]) => bx === bxN && by === byN)) continue
        newB = cur.b.map((b, i) => i === boxIdx ? [bxN, byN] : b)
      }
      const k = key([nx, ny], newB)
      if (seen.has(k)) continue
      seen.add(k)
      queue.push({ p: [nx, ny], b: newB, prev: cur })
    }
  }
  return null
}

function encodeLevel(text) {
  try { return btoa(unescape(encodeURIComponent(text))) } catch { return '' }
}
function decodeLevel(b64) {
  try { return decodeURIComponent(escape(atob(b64))) } catch { return null }
}

// Every par leaves three stars (75% of it) within reach of a solver-checked
// solution. Check a level with a solver before adding or changing one.
const PAR = [10, 22, 30, 39, 67, 44, 30, 60, 74, 40, 60, 90, 32, 120, 50, 39, 25, 120, 70, 60]

// A level as a small map, for its card in the list.
const LevelMap = memo(function LevelMap({ raw }) {
  const { grid, boxes, player, cols, rows } = parseLevel(raw)
  const tiles = (mark) => grid.map((row, y) => row.map((t, x) => (t === mark ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('')
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} aria-hidden="true">
      <path d={tiles('#')} fill="#7d93ab" stroke="#7d93ab" strokeWidth="0.04" />
      {grid.map((row, y) => row.map((t, x) => t === '.' && <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r="0.27" fill="none" stroke="#ff7a5c" strokeWidth="0.16" />))}
      {boxes.map(([x, y]) => <rect key={`${x}-${y}`} x={x + 0.12} y={y + 0.12} width="0.76" height="0.76" rx="0.12" fill="#e39a3f" />)}
      <circle cx={player[0] + 0.5} cy={player[1] + 0.5} r="0.32" fill="#4aa3e8" />
    </svg>
  )
})

export default function Sokoban() {
  const wide = useWide()
  const placeRef = useRef(null)           // where the room is on the canvas
  const walkRef = useRef(null)            // where the worker is drawn, between tiles
  const drawRef = useRef(null)
  const canvasRef = useRef(null)
  const sfxRef = useRef(getSfx())

  const [soundOn, toggleSound] = useSound()
  const [levelIdx, setLevelIdx] = useState(0)
  const [showLevelSelect, setShowLevelSelect] = useState(true)
  const [showEditor, setShowEditor] = useState(false)
  const [stars, setStars] = useState({})
  const [moves, setMoves] = useState(0)
  const [status, setStatus] = useState('playing')
  const [hint, setHint] = useState(null)
  const [state, setState] = useState(() => parseLevel(RAW_LEVELS[0]))
  const historyRef = useRef([])
  const customRef = useRef(null)          // source of the custom level being played
  const [shared, setShared] = useState(false)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('sokoban'))
  const [customValues, setCustomValues] = useState(() => savedCustom('sokoban', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  const [hintsUsed, setHintsUsed] = useState(0)
  useEffect(() => { cfgRef.current = cfg; setHintsUsed(0) }, [cfg])
  const [playerFacing, setPlayerFacing] = useState('down')
  const boxSlideRef = useRef([])

  useEffect(() => {
    try { setStars(JSON.parse(localStorage.getItem('sid-sokoban-stars') || '{}')) } catch {}
    const params = new URLSearchParams(window.location.search)
    const custom = params.get('lvl')
    if (custom) {
      const raw = decodeLevel(custom)
      if (raw) {
        const parsed = parseLevel(raw)
        if (parsed.player) {
          customRef.current = raw
          setState(parsed); setShowLevelSelect(false); setLevelIdx(-1); setMoves(0)
        }
      }
    }
  }, [])

  const loadLevel = (idx) => {
    if (idx !== levelIdx) setHintsUsed(0)   // the hint budget is per level
    setLevelIdx(idx)
    const parsed = parseLevel(RAW_LEVELS[idx])
    setState(parsed); setMoves(0); setStatus('playing'); setShowLevelSelect(false)
    historyRef.current = []
    setHint(null)
    boxSlideRef.current = []
  }

  const restart = () => {
    if (levelIdx >= 0) loadLevel(levelIdx)
    else {
      if (customRef.current) setState(parseLevel(customRef.current))
      setMoves(0); historyRef.current = []; setHint(null); setStatus('playing')
    }
  }

  const undo = () => {
    const h = historyRef.current
    if (!h.length) return
    const prev = h.pop()
    setState(prev.state)
    setMoves(prev.moves)
    setStatus('playing')
    setHint(null)
    sfxRef.current.chirp()
  }

  const tryMove = useCallback((dx, dy) => {
    if (status === 'won') return
    const cur = state
    {
      const [px, py] = cur.player
      const nx = px + dx, ny = py + dy
      if (cur.grid[ny]?.[nx] === '#') { sfxRef.current.hit(); return }
      const boxIdx = cur.boxes.findIndex(([bx, by]) => bx === nx && by === ny)
      let newBoxes = cur.boxes
      if (boxIdx !== -1) {
        const bxN = nx + dx, byN = ny + dy
        if (cur.grid[byN]?.[bxN] === '#') { sfxRef.current.hit(); return }
        if (cur.boxes.some(([bx, by]) => bx === bxN && by === byN)) { sfxRef.current.hit(); return }
        newBoxes = cur.boxes.map((b, i) => i === boxIdx ? [bxN, byN] : b)
        boxSlideRef.current.push({ from: [nx, ny], to: [bxN, byN], t: 0 })
        if (cur.grid[byN]?.[bxN] === '.') sfxRef.current.pop()
        else sfxRef.current.hit()
      } else {
        sfxRef.current.chirp()
      }
      historyRef.current.push({
        state: { ...cur, boxes: cur.boxes.map((b) => [...b]), player: [...cur.player] },
        moves,
      })
      if (historyRef.current.length > cfgRef.current.undoDepth) historyRef.current.shift()
      const face = dx === 1 ? 'right' : dx === -1 ? 'left' : dy === 1 ? 'down' : 'up'
      setPlayerFacing(face)
      setMoves((m) => m + 1)
      setHint(null)
      const allOn = newBoxes.every(([bx, by]) => cur.grid[by]?.[bx] === '.')
      if (allOn) {
        setStatus('won')
        sfxRef.current.win()
        if (levelIdx >= 0) {
          const par = (PAR[levelIdx] || 30) * cfgRef.current.parLenience
          const m = moves + 1
          const s = m <= par * 0.75 ? 3 : m <= par * 1.1 ? 2 : 1
          setStars((prev) => {
            const cur = prev[levelIdx] || 0
            const next = { ...prev, [levelIdx]: Math.max(cur, s) }
            try { localStorage.setItem('sid-sokoban-stars', JSON.stringify(next)) } catch {}
            return next
          })
        }
      }
      setState({ ...cur, boxes: newBoxes, player: [nx, ny] })
    }
  }, [status, moves, levelIdx, state])

  // A swipe walks, and goes on walking while the finger does. A tap walks
  // towards the place that was tapped.
  const drag = useRef(null)
  const push = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? tryMove(Math.sign(dx), 0) : tryMove(0, Math.sign(dy)))

  useEffect(() => {
    const onKey = (e) => {
      if (showLevelSelect || showEditor || e.ctrlKey || e.metaKey || document.querySelector('[role="dialog"]')) return
      const k = e.key.toLowerCase()   // R is handled by the shell
      if (k === 'arrowup' || k === 'w') { e.preventDefault(); tryMove(0, -1) }
      else if (k === 'arrowdown' || k === 's') { e.preventDefault(); tryMove(0, 1) }
      else if (k === 'arrowleft' || k === 'a') { e.preventDefault(); tryMove(-1, 0) }
      else if (k === 'arrowright' || k === 'd') { e.preventDefault(); tryMove(1, 0) }
      else if (k === 'z') undo()
      else if (k === 'h') runHint()
      else if (k === 'escape') setShowLevelSelect(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tryMove, showLevelSelect, showEditor])

  const runHint = () => {
    if (status === 'won') return
    if (hintsUsed >= cfgRef.current.hintBudget) {
      setHint({ err: `Out of hints for this level (${cfgRef.current.hintBudget} allowed).` })
      return
    }
    setHint({ loading: true })
    setTimeout(() => {
      const result = solveNext(state)
      if (!result) { setHint({ err: 'No solution found (or too complex).' }); return }
      const [px, py] = state.player
      const dx = result.p[0] - px, dy = result.p[1] - py
      const dir = dx === 1 ? 'right' : dx === -1 ? 'left' : dy === 1 ? 'down' : 'up'
      setHint({ next: result.p, dir })
      setHintsUsed((h) => h + 1)
    }, 20)
  }

  useEffect(() => fillCanvas(canvasRef.current, (w, h, k) => { placeRef.current = { w, h, k }; drawRef.current?.() }), [])

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    let raf = 0
    let last = performance.now()

    const draw = () => {
      const place = placeRef.current
      if (!place) return
      if (place.grid !== state.grid) {
        // The room does not change while it is played, so it is painted once.
        const u = Math.floor(Math.min((place.w - 16) / state.cols, (place.h - 16) / state.rows))
        Object.assign(place, { grid: state.grid, u, left: Math.round((place.w - u * state.cols) / 2), top: Math.round((place.h - u * state.rows) / 2) })
        place.room = document.createElement('canvas')
        place.room.width = Math.round(place.w * place.k)
        place.room.height = Math.round(place.h * place.k)
        const g = place.room.getContext('2d')
        g.scale(place.k, place.k)
        paintRoom(g, place.w, place.h, state, place)
      }
      const { u, left, top } = place, now = performance.now()
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      for (const s of boxSlideRef.current) s.t += dt * 8
      boxSlideRef.current = boxSlideRef.current.filter((s) => s.t < 1)

      ctx.drawImage(place.room, 0, 0, place.w, place.h)
      if (hint?.next) drawHint(ctx, left + hint.next[0] * u, top + hint.next[1] * u, u)

      const [px, py] = state.player
      let walk = walkRef.current
      if (!walk || Math.abs(walk.x - px) + Math.abs(walk.y - py) > 1.6) walk = walkRef.current = { x: px, y: py, stride: 0 }
      const dx = px - walk.x, dy = py - walk.y, far = Math.hypot(dx, dy)
      if (far > 0) {
        const go = Math.min(1, dt * 8 / far)
        walk.x += dx * go; walk.y += dy * go; walk.stride += dt * 20
      } else walk.stride = 0

      for (const [bx, by] of state.boxes) {
        const slide = boxSlideRef.current.find((s) => s.to[0] === bx && s.to[1] === by), t = slide ? 1 - slide.t : 0
        const x = bx + (slide ? (slide.from[0] - bx) * t : 0), y = by + (slide ? (slide.from[1] - by) * t : 0)
        drawCrate(ctx, left + x * u, top + y * u, u, !slide && state.grid[by]?.[bx] === '.')
      }
      drawWorker(ctx, left + walk.x * u, top + walk.y * u, u, playerFacing, walk.stride)
    }

    drawRef.current = draw
    const loop = () => { draw(); raf = requestAnimationFrame(loop) }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [state, hint, playerFacing])

  const shareUrl = () => {
    const b64 = encodeLevel(editorText)
    const u = new URL(window.location.href)
    u.searchParams.set('lvl', b64)
    return u.toString()
  }

  const [editorText, setEditorText] = useState(`########
#      #
#  $.  #
#  @   #
########`)
  const tryLoadEditor = () => {
    const parsed = parseLevel(editorText)
    if (!parsed.player) { alert('Level needs a player (@)'); return }
    if (parsed.boxes.length === 0) { alert('Level needs at least one box ($)'); return }
    let targetCount = 0
    for (const row of parsed.grid) for (const ch of row) if (ch === '.') targetCount++
    if (targetCount !== parsed.boxes.length) { alert(`Boxes (${parsed.boxes.length}) must equal targets (${targetCount})`); return }
    customRef.current = editorText
    setState(parsed); setMoves(0); setStatus('playing'); setShowEditor(false); setShowLevelSelect(false); setLevelIdx(-1)
    historyRef.current = []
  }

  // The stars are counted against this one, so it is the one to show.
  const par = (i) => Math.round(PAR[i] * cfg.parLenience)

  const tools = (
    <>
      <div className="game-tools" data-list style={{ '--cols': 6 }}>
        {[['Undo', Undo2, undo, wide ? 'col-span-3' : 'col-span-2'], ...(wide ? [] : [['Restart', RotateCcw, restart, 'col-span-2']]), ['Hint', Lightbulb, runHint, wide ? 'col-span-3' : 'col-span-2'], ['Levels', Grid3x3, () => setShowLevelSelect(true), 'col-span-3'], ['Editor', PencilRuler, () => setShowEditor(true), 'col-span-3']].map(([name, Icon, go, span]) => (
          <Button key={name} className={`${span} !px-1`} icon={<Icon size={16} aria-hidden="true" />} onClick={go}>{name}</Button>
        ))}
      </div>
      {wide && levelIdx >= 0 && (
        <div className="flex items-center justify-between gap-2 text-sm text-ink-2">
          <span>Level {levelIdx + 1} of 20, par {par(levelIdx)}</span><Stars value={stars[levelIdx] || 0} size={14} />
        </div>
      )}
    </>
  )
  const note = hint?.err ?? (hint?.loading ? 'Thinking…' : hint?.next ? `Next move: ${hint.dir}` : null)

  return (
    <GameShell
      title="Sokoban"
      goal="Push every crate onto a target."
      category="Strategy"
      score={cfg.showCounter ? moves : '—'}
      best={levelIdx >= 0 ? par(levelIdx) : '—'}
      scoreLabel="Moves"
      bestLabel="Par"
      trackBest={false}
      level={levelIdx >= 0 ? levelIdx + 1 : 'Own'}
      status={status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={restart}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: 'Arrows / WASD', label: 'Push', touch: 'Swipe' },
        { key: 'Z', label: 'Undo' },
        { key: 'R', label: 'Restart' },
        { key: 'H', label: 'Hint' },
        { key: 'Esc', label: 'Level select' },
      ]}
      footer={wide && <div className="tool-group">{tools}</div>}
      overlay={
        <>
          {showLevelSelect && (
            <div className="sk-levels" data-lenis-prevent>
              <div className="sk-head">
                <h2>Pick a level</h2>
                <Button className="!min-h-[44px]" icon={<PencilRuler size={16} aria-hidden="true" />} onClick={() => setShowEditor(true)}>Make a level</Button>
              </div>
              <div className="sk-list">
                {RAW_LEVELS.map((raw, i) => (
                  <button type="button" key={i} className="sk-card" onClick={() => loadLevel(i)} aria-label={`Level ${i + 1}, par ${par(i)}, ${stars[i] || 0} of 3 stars`}>
                    <LevelMap raw={raw} />
                    <span className="sk-line"><b>{i + 1}</b><span className="sk-par">par {par(i)}</span><Stars value={stars[i] || 0} size={12} /></span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {showEditor && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-sm p-4 overflow-auto" data-lenis-prevent>
              <div className="max-w-2xl mx-auto">
                <div className="text-2xl font-bold text-ink-1 mb-2">Level editor</div>
                <div className="text-xs text-ink-1/60 mb-3">
                  Symbols: <code className="text-ink-1">#</code> wall · <code className="text-ink-1">.</code> target · <code className="text-ink-1">$</code> box · <code className="text-ink-1">@</code> player · <code className="text-ink-1">*</code> box on target · <code className="text-ink-1">+</code> player on target · space = floor
                </div>
                <textarea
                  value={editorText}
                  onChange={(e) => setEditorText(e.target.value)}
                  className="w-full h-64 rounded-lg border border-white/15 bg-black/40 p-3 font-mono text-sm text-ink-1"
                  spellCheck={false}
                />
                <div className="mt-3 flex gap-2 flex-wrap">
                  <Button variant="primary" size="large" className="!min-h-[44px]" onClick={tryLoadEditor}>Play it</Button>
                  <Button size="large" className="!min-h-[44px]" onClick={() => setShowEditor(false)}>Cancel</Button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(shareUrl()).then(() => {
                        setShared(true)
                        setTimeout(() => setShared(false), 1500)
                      }).catch(() => {})
                    }}
                    className="min-h-[44px] px-4 rounded-lg bg-white/10 border border-white/20 text-ink-1 text-sm"
                  >{shared ? 'Link copied' : 'Copy share link'}</button>
                </div>
              </div>
            </div>
          )}
          {status === 'won' && !showLevelSelect && !showEditor && (
            <GameOverlay
              won title="Solved" text={`${moves} moves`}
              action={levelIdx >= 0 && levelIdx < RAW_LEVELS.length - 1 ? 'Next level' : null} onAction={() => loadLevel(levelIdx + 1)}
              other="All levels" onOther={() => setShowLevelSelect(true)}
            >
              {levelIdx >= 0 && <Stars value={stars[levelIdx] || 0} size={26} />}
            </GameOverlay>
          )}
        </>
      }
    >
      <div className="stage-col tool-stage">
        <div className="stage-board">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false } }}
            onPointerMove={(e) => {
              const d = drag.current; if (!d) return
              const dx = e.clientX - d.x, dy = e.clientY - d.y
              if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return
              push(dx, dy)
              drag.current = { x: e.clientX, y: e.clientY, moved: true } // go on for the next step
            }}
            onPointerUp={(e) => {
              const d = drag.current; drag.current = null
              if (!d || d.moved || !placeRef.current) return
              const r = e.currentTarget.getBoundingClientRect(), { u, left, top } = placeRef.current
              push(e.clientX - r.left - left - (state.player[0] + 0.5) * u, e.clientY - r.top - top - (state.player[1] + 0.5) * u)
            }}
            onPointerCancel={() => { drag.current = null }}
            tabIndex={0}
            aria-label="The room with crates"
            style={fillStage}
          />
          {note && <p className="board-note" role="status">{note}</p>}
        </div>
        {!wide && <div className="tool-dock">{tools}</div>}
      </div>
    </GameShell>
  )
}
