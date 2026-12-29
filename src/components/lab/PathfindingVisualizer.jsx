import { useState, useRef, useCallback, useEffect } from 'react'
import GestureHint from '../ui/GestureHint'

const ROWS = 22, COLS = 48
const START = [11, 4], END = [11, 43]
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]
// The wall the hint draws, cell by cell
const SKETCH = [[8, 20], [7, 20], [6, 21], [6, 22], [7, 23], [8, 23], [9, 24], [10, 24], [11, 25], [12, 25], [13, 26], [14, 26], [15, 27], [15, 28], [14, 29], [13, 29]]

const initGrid = () =>
  Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => ({ r, c, wall: false, state: 'idle', parent: null })))

const heuristic = ([r1, c1], [r2, c2]) => Math.abs(r1 - r2) + Math.abs(c1 - c2)
const sleep = ms => new Promise(res => setTimeout(res, ms))
const isStart = (r, c) => r === START[0] && c === START[1]
const isEnd = (r, c) => r === END[0] && c === END[1]

const PathfindingVisualizer = () => {
  const [grid, setGrid] = useState(initGrid)
  const [algo, setAlgo] = useState('A*')
  const [running, setRunning] = useState(false)
  const [stats, setStats] = useState({ visited: 0, pathLen: 0, found: null })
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

  const run = useCallback(async () => {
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

    if (algo === 'A*') {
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
    } else if (algo === 'BFS') {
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

  // The hint draws a short wall and takes it back.
  const sketch = (_, x) => {
    const cells = gridRef.current?.children
    if (!cells) return
    SKETCH.forEach(([r, c], i) => cells[r]?.children[c]?.toggleAttribute('data-sketch', x * SKETCH.length > i + 0.3))
  }

  const cellBg = cell => {
    if (isStart(cell.r, cell.c)) return '#10b981'
    if (isEnd(cell.r, cell.c)) return '#f43f5e'
    if (cell.wall) return '#374151'
    return { idle: '#111827', open: '#1e3a5f', closed: '#1e40af55', path: '#fbbf24' }[cell.state] ?? '#111827'
  }

  return (
    <div className='bg-surface-1 rounded-xl p-6'>
      <div className='flex flex-wrap gap-2 mb-4 items-center'>
        {['A*', 'BFS', 'DFS'].map(a => (
          <button key={a} onClick={() => setAlgo(a)} disabled={running && algo !== a}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-[background-color,color] disabled:opacity-40
              ${algo === a ? 'bg-cyan-500 text-black' : 'bg-surface-2 text-ink-2 hover:bg-gray-700'}`}>
            {a}
          </button>
        ))}
        <span className='ml-3 -my-1 inline-flex h-10 items-center'>
          <GestureHint
            id='lab-walls' of={gridRef} steps={['draw']} bare
            say='Drag across the grid to draw walls.'
            act={sketch}
          />
        </span>
        <div className='ml-auto flex gap-2'>
          <button onClick={reset}
            className='px-3 py-1.5 bg-surface-2 text-ink-2 rounded-lg text-sm hover:bg-gray-700'>
            Reset
          </button>
          <button onClick={run} disabled={running}
            className='px-4 py-1.5 bg-cyan-500 text-black rounded-lg text-sm font-bold hover:bg-cyan-400 disabled:opacity-40'>
            {running ? 'Running…' : '▶ Visualize'}
          </button>
        </div>
      </div>

      <div ref={gridRef} className='rounded-lg overflow-hidden border border-line cursor-crosshair select-none'
        style={{ touchAction: 'none' }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); paintWall(e) }}
        onPointerMove={e => { if (paintRef.current !== null) paintWall(e) }}
        onPointerUp={endPaint}
        onPointerCancel={endPaint}>
        {grid.map((row, r) => (
          <div key={r} className='flex'>
            {row.map((cell, c) => (
              <div key={c}
                className='relative flex-1 transition-colors duration-75 data-[sketch]:!bg-gray-700'
                style={{ paddingBottom: `${100 / COLS}%`, backgroundColor: cellBg(cell) }}>
                {isStart(r, c) && (
                  <span className='absolute inset-0 flex items-center justify-center text-[7px] font-black text-black'>S</span>
                )}
                {isEnd(r, c) && (
                  <span className='absolute inset-0 flex items-center justify-center text-[7px] font-black text-ink-1'>E</span>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className='flex flex-wrap gap-x-6 gap-y-1 mt-4 text-sm text-ink-2 items-center'>
        <span>Visited: <strong className='text-cyan-400'>{stats.visited}</strong></span>
        <span>Path: <strong className='text-yellow-400'>{stats.pathLen || '—'}</strong> steps</span>
        {stats.found === false && <span className='text-red-400 font-semibold'>No path found!</span>}
        <span className='ml-auto text-xs text-ink-3'>
          {algo === 'A*' && '✓ Optimal · Manhattan heuristic'}
          {algo === 'BFS' && '✓ Optimal · Explores layer by layer'}
          {algo === 'DFS' && '✗ Not optimal · Goes deep first'}
        </span>
      </div>

      <div className='flex flex-wrap gap-x-5 gap-y-1 mt-2 text-xs text-ink-3'>
        {[['#10b981', 'Start'], ['#f43f5e', 'End'], ['#374151', 'Wall'], ['#1e40af55', 'Visited'], ['#fbbf24', 'Path']].map(([c, l]) => (
          <span key={l} className='flex items-center gap-1.5'>
            <span className='w-3 h-3 rounded-sm inline-block' style={{ background: c }} />{l}
          </span>
        ))}
      </div>
    </div>
  )
}

export default PathfindingVisualizer
