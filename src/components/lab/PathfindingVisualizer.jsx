import { useState, useRef, useCallback, useEffect } from 'react'
import GestureHint from '../ui/GestureHint'
import { still } from '../redesign/motion'
import { Act, Choice, Deck, Facts, Legend, Say, useSettings } from './kit'

const ROWS = 22, COLS = 48
const START = [11, 4], END = [11, 43]
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]
// The wall the hint draws, cell by cell
const SKETCH = [[8, 20], [7, 20], [6, 21], [6, 22], [7, 23], [8, 23], [9, 24], [10, 24], [11, 25], [12, 25], [13, 26], [14, 26], [15, 27], [15, 28], [14, 29], [13, 29]]

// Two walls to go around, so the first search has something to solve
const FIRST = new Set([...Array(15).keys()].flatMap((i) => [`${i + 1},16`, `${i + 6},30`]))

const initGrid = (walls = new Set()) =>
  Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => ({ r, c, wall: walls.has(`${r},${c}`), state: 'idle', parent: null })))

const heuristic = ([r1, c1], [r2, c2]) => Math.abs(r1 - r2) + Math.abs(c1 - c2)
const sleep = ms => new Promise(res => setTimeout(res, ms))
const isStart = (r, c) => r === START[0] && c === START[1]
const isEnd = (r, c) => r === END[0] && c === END[1]

const NOTES = {
  'A*': 'It always tries the cell that looks closest to the goal, and still finds the shortest way.',
  BFS: 'It spreads out evenly like water. The first way it finds is a shortest one, but it looks almost everywhere.',
  DFS: 'It runs one way as far as it can before it turns back. It gets there, but rarely by a short way.',
}
const COLORS = { idle: '#15151d', wall: '#5b6070', open: '#7c3a5c', closed: '#3a2348', path: '#fbbf24', start: '#34d399', end: '#fb7185' }

const PathfindingVisualizer = () => {
  const [grid, setGrid] = useState(() => initGrid(FIRST))
  const [algo, setAlgo] = useState('A*')
  const [running, setRunning] = useState(false)
  const [stats, setStats] = useState({ visited: 0, pathLen: 0, found: null })
  useSettings({ method: algo })
  const runRef = useRef(0) // id of the current run; changing it stops that run
  const gridRef = useRef(null)
  const paintRef = useRef(null) // true draws walls, false erases, null = pointer up

  useEffect(() => () => { runRef.current++ }, [])

  const upd = g => setGrid(g.map(row => [...row]))

  const reset = () => {
    runRef.current++
    setRunning(false)
    setGrid(initGrid())
    setStats({ visited: 0, pathLen: 0, found: null })
  }

  // The first cell decides whether the stroke draws or erases walls.
  const paintWall = e => {
    if (running) return
    const rect = gridRef.current.getBoundingClientRect()
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS)
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * COLS)
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS || isStart(r, c) || isEnd(r, c)) return
    if (paintRef.current === null) paintRef.current = !grid[r][c].wall
    const wall = paintRef.current
    setGrid(g => {
      if (g[r][c].wall === wall) return g
      const ng = [...g]
      ng[r] = g[r].map(cell => (cell.c === c ? { ...cell, wall } : cell))
      return ng
    })
  }
  const endPaint = () => { paintRef.current = null }

  const run = useCallback(async (method = algo) => {
    const id = ++runRef.current
    const stopped = () => runRef.current !== id
    setRunning(true)
    setStats({ visited: 0, pathLen: 0, found: null })

    const g = grid.map(row => row.map(cell => ({
      ...cell, state: cell.wall ? 'wall' : 'idle', parent: null, g: Infinity, f: Infinity,
    })))

    let visited = 0

    const tracePath = () => {
      let cur = [END[0], END[1]]
      let len = 0
      while (cur) {
        const [r, c] = cur
        if (!isStart(r, c) && !isEnd(r, c)) g[r][c].state = 'path'
        cur = g[r][c].parent
        len++
      }
      setStats({ visited, pathLen: len - 1, found: true })
      upd(g)
    }

    if (method === 'A*') {
      const open = [[0, START[0], START[1]]]
      g[START[0]][START[1]].g = 0
      g[START[0]][START[1]].f = heuristic(START, END)

      while (open.length) {
        open.sort((a, b) => a[0] - b[0])
        const [, r, c] = open.shift()
        if (g[r][c].state === 'closed') continue
        if (!isStart(r, c) && !isEnd(r, c)) g[r][c].state = 'closed'
        visited++; setStats(s => ({ ...s, visited }))
        upd(g); await sleep(10)
        if (stopped()) return
        if (isEnd(r, c)) { tracePath(); setRunning(false); return }
        for (const [dr, dc] of DIRS) {
          const nr = r + dr, nc = c + dc
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue
          if (g[nr][nc].wall || g[nr][nc].state === 'closed') continue
          const ng = g[r][c].g + 1
          if (ng < g[nr][nc].g) {
            g[nr][nc].g = ng
            g[nr][nc].f = ng + heuristic([nr, nc], END)
            g[nr][nc].parent = [r, c]
            if (!isEnd(nr, nc)) g[nr][nc].state = 'open'
            open.push([g[nr][nc].f, nr, nc])
          }
        }
      }
    } else if (method === 'BFS') {
      const queue = [[START[0], START[1]]]
      const seen = new Set([`${START[0]},${START[1]}`])
      while (queue.length) {
        const [r, c] = queue.shift()
        if (!isStart(r, c) && !isEnd(r, c)) g[r][c].state = 'closed'
        visited++; setStats(s => ({ ...s, visited }))
        upd(g); await sleep(14)
        if (stopped()) return
        if (isEnd(r, c)) { tracePath(); setRunning(false); return }
        for (const [dr, dc] of DIRS) {
          const nr = r + dr, nc = c + dc, key = `${nr},${nc}`
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || g[nr][nc].wall || seen.has(key)) continue
          seen.add(key); g[nr][nc].parent = [r, c]
          if (!isEnd(nr, nc)) g[nr][nc].state = 'open'
          queue.push([nr, nc])
        }
      }
    } else {
      const stack = [[START[0], START[1]]]
      const seen = new Set([`${START[0]},${START[1]}`])
      while (stack.length) {
        const [r, c] = stack.pop()
        if (!isStart(r, c) && !isEnd(r, c)) g[r][c].state = 'closed'
        visited++; setStats(s => ({ ...s, visited }))
        upd(g); await sleep(10)
        if (stopped()) return
        if (isEnd(r, c)) { tracePath(); setRunning(false); return }
        for (const [dr, dc] of DIRS) {
          const nr = r + dr, nc = c + dc, key = `${nr},${nc}`
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || g[nr][nc].wall || seen.has(key)) continue
          seen.add(key); g[nr][nc].parent = [r, c]
          if (!isEnd(nr, nc)) g[nr][nc].state = 'open'
          stack.push([nr, nc])
        }
      }
    }

    setStats(s => ({ ...s, found: false }))
    setRunning(false)
  }, [grid, algo])

  // Another method while it searches: that one starts over on the same grid.
  const choose = (method) => {
    setAlgo(method)
    if (running) run(method)
  }

  // The hint draws a short wall and takes it back.
  const sketch = (_, x) => {
    const cells = gridRef.current?.children
    if (!cells) return
    SKETCH.forEach(([r, c], i) => cells[r]?.children[c]?.toggleAttribute('data-sketch', x * SKETCH.length > i + 0.3))
  }

  const cellBg = cell => {
    if (isStart(cell.r, cell.c)) return COLORS.start
    if (isEnd(cell.r, cell.c)) return COLORS.end
    return cell.wall ? COLORS.wall : COLORS[cell.state] ?? COLORS.idle
  }

  // It searches by itself once as you arrive.
  const runLatest = useRef(run)
  runLatest.current = run
  useEffect(() => {
    if (still()) return undefined
    const id = setTimeout(() => runLatest.current(), 700)
    return () => clearTimeout(id)
  }, [])

  return (
    <Deck
      side={
        <>
          <Choice label='Method' options={['A*', 'BFS', 'DFS']} value={algo} onChange={choose} cell={76} />
          <p className='text-[15px] leading-relaxed text-ink-2'>{NOTES[algo]}</p>
          <div className='grid grid-cols-2 gap-3'>
            <Act variant='primary' onClick={() => run()} disabled={running}>{running ? 'Searching' : 'Find a way'}</Act>
            <Act onClick={reset}>Clear</Act>
          </div>
          <Facts items={[['Cells tried', stats.visited], ['Steps on the way', stats.pathLen || '0']]} />
          <Say tone={stats.found ? 'good' : stats.found === false ? 'bad' : 'plain'}>
            {stats.found ? 'Found a way' : stats.found === false ? 'The walls leave no way' : ''}
          </Say>
        </>
      }
    >
      <div ref={gridRef} role='img' aria-label='Grid with a start, a goal and walls' className='lab-shot cursor-crosshair select-none overflow-hidden rounded-2xl bg-bg'
        style={{ touchAction: 'none' }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); paintWall(e) }}
        onPointerMove={e => { if (paintRef.current !== null) paintWall(e) }}
        onPointerUp={endPaint}
        onPointerCancel={endPaint}>
        {grid.map((row, r) => (
          <div key={r} className='flex'>
            {row.map((cell, c) => (
              <div key={c} className={`group relative flex-1 ${isStart(r, c) || isEnd(r, c) ? 'z-10' : ''}`} style={{ paddingBottom: `${100 / COLS}%` }}>
                <i
                  className={`absolute transition-colors duration-100 ${isStart(r, c) || isEnd(r, c) ? '-inset-[35%] rounded-full shadow-[0_0_0_3px_rgba(255,255,255,0.9)]' : 'inset-[0.5px] rounded-[2px] group-data-[sketch]:!bg-[#5b6070]'}`}
                  style={{ backgroundColor: cellBg(cell) }}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className='mt-4 flex min-h-[44px] flex-wrap items-center justify-between gap-x-8 gap-y-2'>
        <Legend items={[[COLORS.start, 'Start'], [COLORS.end, 'Goal'], [COLORS.wall, 'Wall'], [COLORS.closed, 'Tried'], [COLORS.open, 'Next'], [COLORS.path, 'The way']]} />
        <GestureHint
          id='lab-walls' of={gridRef} steps={['draw']} bare
          say='Drag across the grid to draw walls.'
          act={sketch}
        />
      </div>
    </Deck>
  )
}

export default PathfindingVisualizer
