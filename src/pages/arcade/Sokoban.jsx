// Sokoban.jsx — box-pushing puzzle.
// 20 hand-crafted levels of ramping difficulty. Level select screen with
// completion stars (1 = solved, 2 = solved under par moves, 3 = solved
// well under par). Unlimited undo, restart, move counter, solution hint
// (BFS over box-push states — finds the next push toward optimal, may
// bail on the largest levels for perf). Custom level via ?lvl= query
// string, plus a small level editor.

import { useCallback, useEffect, useRef, useState } from 'react'
import GameShell from '../../components/arcade/GameShell'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { Button } from '../../components/ui'
import { getSfx } from '../../components/arcade/sfx'

const RULES = [
  { heading: 'Goal', body: 'Push every box (brown) onto a target (orange ring). A box on a target turns bright orange. When every box is on a target the level is cleared (some levels have spare targets).' },
  { heading: 'Controls', body: 'Arrows / WASD — move the player.\nZ — undo the last move.\nR — restart the current level.\nH — hint (BFS solver finds the next optimal push, may bail on the biggest levels).\nEsc — back to level select.' },
  { heading: 'Rules', body: 'You can only push, never pull. Boxes cannot be pushed into walls or into another box. Getting a box stuck in a corner (not on a target) is unrecoverable — undo or restart.' },
  { heading: 'Star rating', body: '1 star — solved.\n2 stars — solved within 110% of par moves.\n3 stars — solved within 75% of par moves.\nStars persist per level in localStorage.' },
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

export default function Sokoban() {
  const canvasRef = useRef(null)
  const sfxRef = useRef(getSfx())

  const [soundOn, setSoundOn] = useState(true)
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

  useEffect(() => { sfxRef.current.setEnabled(soundOn) }, [soundOn])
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

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')
    const dpr = Math.max(1, window.devicePixelRatio || 1)
    const cellPx = 40
    const cw = Math.round(state.cols * cellPx * dpr), ch = Math.round(state.rows * cellPx * dpr)
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    let raf = 0
    let last = performance.now()

    const draw = () => {
      const now = performance.now()
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      for (const s of boxSlideRef.current) s.t += dt * 6
      boxSlideRef.current = boxSlideRef.current.filter((s) => s.t < 1)

      ctx.fillStyle = '#0a0a0e'
      ctx.fillRect(0, 0, state.cols * cellPx, state.rows * cellPx)
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          const tile = state.grid[r][c]
          if (tile === '#') {
            ctx.fillStyle = '#57534e'
            ctx.fillRect(c * cellPx, r * cellPx, cellPx, cellPx)
            ctx.strokeStyle = '#292524'
            ctx.strokeRect(c*cellPx + 0.5, r*cellPx + 0.5, cellPx - 1, cellPx - 1)
            ctx.fillStyle = '#78716c'
            for (let bi = 0; bi < 3; bi++) {
              const y = r*cellPx + bi * 13 + 3
              const off = bi % 2 === 0 ? 0 : cellPx / 2
              ctx.fillRect(c*cellPx + off + 2, y, cellPx / 2 - 4, 10)
            }
          } else {
            const shade = (c + r) % 2 === 0 ? '#1e293b' : '#293548'
            ctx.fillStyle = shade
            ctx.fillRect(c*cellPx, r*cellPx, cellPx, cellPx)
          }
          if (tile === '.') {
            ctx.strokeStyle = '#f97316'
            ctx.lineWidth = 2
            ctx.beginPath(); ctx.arc(c*cellPx + cellPx/2, r*cellPx + cellPx/2, cellPx*0.28, 0, Math.PI*2); ctx.stroke()
            ctx.strokeStyle = '#fed7aa'
            ctx.beginPath(); ctx.arc(c*cellPx + cellPx/2, r*cellPx + cellPx/2, cellPx*0.12, 0, Math.PI*2); ctx.stroke()
          }
        }
      }

      if (hint?.next) {
        const [hx, hy] = hint.next
        ctx.strokeStyle = '#fbbf24'
        ctx.lineWidth = 3
        ctx.setLineDash([4, 3])
        ctx.strokeRect(hx*cellPx + 3, hy*cellPx + 3, cellPx - 6, cellPx - 6)
        ctx.setLineDash([])
      }

      for (const box of state.boxes) {
        const [bx, by] = box
        const slide = boxSlideRef.current.find((s) => s.to[0] === bx && s.to[1] === by)
        const t = slide ? Math.max(0, 1 - slide.t) : 0
        const dx = slide ? (slide.from[0] - slide.to[0]) * t : 0
        const dy = slide ? (slide.from[1] - slide.to[1]) * t : 0
        const px = (bx + dx) * cellPx
        const py = (by + dy) * cellPx
        const onTarget = state.grid[by]?.[bx] === '.'
        ctx.fillStyle = 'rgba(0,0,0,0.35)'
        ctx.fillRect(px + 6, py + 8, cellPx - 6, cellPx - 6)
        ctx.fillStyle = onTarget ? '#f59e0b' : '#a16207'
        ctx.fillRect(px + 4, py + 4, cellPx - 8, cellPx - 8)
        ctx.strokeStyle = onTarget ? '#7c2d12' : '#451a03'
        ctx.lineWidth = 2
        ctx.strokeRect(px + 4, py + 4, cellPx - 8, cellPx - 8)
        ctx.strokeStyle = onTarget ? '#78350f' : '#3d1500'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(px + 6, py + 6); ctx.lineTo(px + cellPx - 6, py + cellPx - 6)
        ctx.moveTo(px + cellPx - 6, py + 6); ctx.lineTo(px + 6, py + cellPx - 6)
        ctx.stroke()
        if (onTarget) {
          ctx.fillStyle = '#fef3c7'
          ctx.font = 'bold 12px system-ui'
          ctx.textAlign = 'center'
          ctx.fillText('✓', px + cellPx/2, py + cellPx/2 + 4)
        }
      }

      const [px, py] = state.player
      const cx = px * cellPx + cellPx/2
      const cy = py * cellPx + cellPx/2
      ctx.fillStyle = 'rgba(0,0,0,0.35)'
      ctx.beginPath(); ctx.ellipse(cx, cy + 12, 10, 4, 0, 0, Math.PI*2); ctx.fill()
      ctx.fillStyle = '#f472b6'
      ctx.beginPath(); ctx.arc(cx, cy, cellPx*0.32, 0, Math.PI*2); ctx.fill()
      ctx.strokeStyle = '#831843'; ctx.lineWidth = 1.5; ctx.stroke()
      ctx.fillStyle = '#fce7f3'
      const eyes = { up: [[-3,-3],[3,-3]], down: [[-3,3],[3,3]], left: [[-4,0],[-2,-3]], right: [[4,0],[2,-3]] }[playerFacing] || [[-3,0],[3,0]]
      ctx.fillRect(cx + eyes[0][0] - 1, cy + eyes[0][1] - 1, 2, 2)
      ctx.fillRect(cx + eyes[1][0] - 1, cy + eyes[1][1] - 1, 2, 2)

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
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

  return (
    <GameShell
      title="Sokoban"
      category="Strategy"
      score={cfg.showCounter ? moves : '—'}
      best={levelIdx >= 0 ? par(levelIdx) : '—'}
      scoreLabel="Moves"
      bestLabel="Par"
      trackBest={false}
      level={levelIdx >= 0 ? levelIdx + 1 : 'Own'}
      status={status}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((v) => !v)}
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
      footer={
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={undo}
            className="px-3 py-2 rounded-lg bg-white/5 border border-white/15 hover:border-white/30 text-sm"
          >Undo (Z)</button>
          <button
            type="button"
            onClick={restart}
            className="px-3 py-2 rounded-lg bg-white/5 border border-white/15 hover:border-white/30 text-sm"
          >Restart (R)</button>
          <button
            type="button"
            onClick={runHint}
            className="px-3 py-2 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-sm font-semibold hover:bg-amber-500/30"
          >Hint (H)</button>
          <Button onClick={() => setShowLevelSelect(true)} className="!h-auto !py-2 !font-semibold">Levels</Button>
          <button
            type="button"
            onClick={() => setShowEditor(true)}
            className="px-3 py-2 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200 text-sm font-semibold hover:bg-fuchsia-500/30"
          >Editor</button>
          {hint?.err && <div className="col-span-full text-xs text-rose-300">{hint.err}</div>}
          {hint?.loading && <div className="col-span-full text-xs text-ink-1/50">Thinking…</div>}
          {hint?.next && <div className="col-span-full text-xs text-amber-300">Suggested next move: {hint.dir}</div>}
          {levelIdx >= 0 && (
            <div className="col-span-full text-xs text-ink-1/50 mt-2">
              Level {levelIdx + 1}/20 · Par {par(levelIdx)} moves · Stars: {stars[levelIdx] || 0}/3
            </div>
          )}
        </div>
      }
      overlay={
        <>
          {showLevelSelect && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-sm p-4 overflow-auto">
              <div className="max-w-3xl mx-auto">
                <div className="text-2xl font-bold bg-gradient-to-r from-amber-300 to-fuchsia-400 bg-clip-text text-transparent mb-4">
                  Select Level
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                  {RAW_LEVELS.map((_, i) => {
                    const s = stars[i] || 0
                    return (
                      <button
                        type="button"
                        key={i}
                        onClick={() => loadLevel(i)}
                        className="rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 hover:border-white/30 p-3 text-left"
                      >
                        <div className="text-lg font-bold text-ink-1">{i + 1}</div>
                        <div className="text-[10px] text-ink-1/50 mb-1">Par {par(i)}</div>
                        <div className="text-xs">
                          <span className={s >= 1 ? 'text-amber-300' : 'text-ink-1/20'}>★</span>
                          <span className={s >= 2 ? 'text-amber-300' : 'text-ink-1/20'}>★</span>
                          <span className={s >= 3 ? 'text-amber-300' : 'text-ink-1/20'}>★</span>
                        </div>
                      </button>
                    )
                  })}
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEditor(true)}
                    className="px-4 py-2 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200 text-sm font-semibold"
                  >Custom level editor</button>
                </div>
              </div>
            </div>
          )}
          {showEditor && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-sm p-4 overflow-auto">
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
                  <button
                    type="button"
                    onClick={tryLoadEditor}
                    className="px-4 py-2 rounded-lg bg-amber-500 text-black font-semibold text-sm"
                  >Play custom</button>
                  <button
                    type="button"
                    onClick={() => setShowEditor(false)}
                    className="px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-ink-1 text-sm"
                  >Cancel</button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(shareUrl()).then(() => {
                        setShared(true)
                        setTimeout(() => setShared(false), 1500)
                      }).catch(() => {})
                    }}
                    className="ml-auto px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-ink-1 text-sm"
                  >{shared ? 'Link copied' : 'Copy share link'}</button>
                </div>
              </div>
            </div>
          )}
          {status === 'won' && !showLevelSelect && !showEditor && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm">
              <div className="text-center">
                <div className="text-4xl font-bold bg-gradient-to-r from-amber-300 to-fuchsia-400 bg-clip-text text-transparent mb-2">
                  Solved!
                </div>
                <div className="text-ink-1/70 mb-1">{moves} moves</div>
                {levelIdx >= 0 && (
                  <div className="text-xl mb-3">
                    <span className={stars[levelIdx] >= 1 ? 'text-amber-300' : 'text-ink-1/20'}>★</span>
                    <span className={stars[levelIdx] >= 2 ? 'text-amber-300' : 'text-ink-1/20'}>★</span>
                    <span className={stars[levelIdx] >= 3 ? 'text-amber-300' : 'text-ink-1/20'}>★</span>
                  </div>
                )}
                <div className="flex gap-2 justify-center">
                  {levelIdx >= 0 && levelIdx < RAW_LEVELS.length - 1 && (
                    <button
                      type="button"
                      onClick={() => loadLevel(levelIdx + 1)}
                      className="px-5 py-2 rounded-lg bg-white text-black font-semibold"
                    >Next level</button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowLevelSelect(true)}
                    className="px-5 py-2 rounded-lg bg-white/10 border border-white/20 text-ink-1 font-semibold"
                  >Level select</button>
                </div>
              </div>
            </div>
          )}
        </>
      }
    >
      <div className="w-full flex items-center justify-center bg-bg py-4">
        <canvas
          ref={canvasRef}
          onTouchStart={(e) => {
            const t = e.touches[0]; if (!t || !canvasRef.current) return
            const rect = canvasRef.current.getBoundingClientRect()
            const cx = rect.left + rect.width / 2
            const cy = rect.top + rect.height / 2
            const dx = t.clientX - cx, dy = t.clientY - cy
            if (Math.abs(dx) > Math.abs(dy)) tryMove(dx > 0 ? 1 : -1, 0)
            else tryMove(0, dy > 0 ? 1 : -1)
          }}
          tabIndex={0}
          style={{ maxWidth: '100%', maxHeight: '68vh', display: 'block', imageRendering: 'pixelated' }}
        />
      </div>
    </GameShell>
  )
}
