import { useState, useRef, useCallback, useEffect } from 'react'
import { CaretRightFilled, PauseOutlined } from '@ant-design/icons'
import { still } from '../redesign/motion'
import { Act, Deck, Dial, Facts, Label, useSettings } from './kit'

const ROWS = 68, COLS = 90
const CELL = 10

const empty = () => Array.from({ length: ROWS }, () => new Uint8Array(COLS))
const rand = () => Array.from({ length: ROWS }, () => Uint8Array.from({ length: COLS }, () => (Math.random() > 0.72 ? 1 : 0)))

const wait = speed => Math.max(20, 220 - speed * 2) // ms between two generations

const tick = grid => {
  const next = empty()
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      let n = 0
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue
          n += grid[(r + dr + ROWS) % ROWS][(c + dc + COLS) % COLS]
        }
      next[r][c] = grid[r][c] ? (n === 2 || n === 3 ? 1 : 0) : (n === 3 ? 1 : 0)
    }
  }
  return next
}

// Preset patterns
const PRESETS = {
  Glider: { r: 5, c: 5, cells: [[0,1],[1,2],[2,0],[2,1],[2,2]] },
  Pulsar: { r: 8, c: 8, cells: [
    [0,2],[0,3],[0,4],[0,8],[0,9],[0,10],
    [2,0],[2,5],[2,7],[2,12],[3,0],[3,5],[3,7],[3,12],
    [4,0],[4,5],[4,7],[4,12],[4,2],[4,3],[4,4],[4,8],[4,9],[4,10],
    [6,2],[6,3],[6,4],[6,8],[6,9],[6,10],
    [7,0],[7,5],[7,7],[7,12],[8,0],[8,5],[8,7],[8,12],
    [9,0],[9,5],[9,7],[9,12],[9,2],[9,3],[9,4],[9,8],[9,9],[9,10],
    [11,2],[11,3],[11,4],[11,8],[11,9],[11,10],
  ]},
  'R-Pentomino': { r: 20, c: 44, cells: [[0,1],[0,2],[1,0],[1,1],[2,1]] },
}

const GameOfLife = () => {
  const [grid, setGrid] = useState(rand)
  const [running, setRunning] = useState(false)
  const [gen, setGen] = useState(0)
  const [speed, setSpeed] = useState(60)
  const timerRef = useRef(null)
  const speedRef = useRef(60)
  speedRef.current = speed
  useSettings({ speed: Math.round(10000 / wait(speed)) / 10 }) // in the code: generations a second
  const canvasRef = useRef()
  const paintRef = useRef(null) // value being painted while the pointer is down

  // Draw grid on canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#030712'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c]) {
          ctx.fillStyle = '#22d3ee'
          ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 1, CELL - 1)
        }
      }
    }
  }, [grid])

  const runGame = useCallback(() => {
    setGrid(g => tick(g))
    setGen(n => n + 1)
    timerRef.current = setTimeout(runGame, wait(speedRef.current))
  }, [])

  const stop = () => { clearTimeout(timerRef.current); setRunning(false) }
  useEffect(() => () => clearTimeout(timerRef.current), [])

  const toggleRun = () => {
    if (running) return stop()
    setRunning(true)
    runGame()
  }

  // It runs by itself as you arrive.
  useEffect(() => {
    if (still()) return undefined
    const id = setTimeout(() => { setRunning(true); runGame() }, 500)
    return () => clearTimeout(id)
  }, [runGame])

  const clearGrid = () => { stop(); setGrid(empty()); setGen(0) }
  const randomize = () => { stop(); setGrid(rand()); setGen(0) }
  const stepOnce = () => {
    if (running) return
    setGrid(g => tick(g)); setGen(n => n + 1)
  }

  const addPreset = name => {
    const { r, c, cells } = PRESETS[name]
    setGrid(g => {
      const ng = g.map(row => new Uint8Array(row))
      cells.forEach(([dr, dc]) => { ng[r + dr][c + dc] = 1 })
      return ng
    })
  }

  const cellAt = e => {
    const rect = canvasRef.current.getBoundingClientRect()
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * COLS)
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS)
    return r >= 0 && r < ROWS && c >= 0 && c < COLS ? [r, c] : null
  }

  // The first cell decides whether the stroke draws or erases.
  const paint = e => {
    const cell = cellAt(e)
    if (!cell) return
    const [r, c] = cell
    if (paintRef.current === null) paintRef.current = grid[r][c] ? 0 : 1
    const value = paintRef.current
    setGrid(g => {
      if (g[r][c] === value) return g
      const ng = g.map(row => new Uint8Array(row))
      ng[r][c] = value
      return ng
    })
  }
  const endPaint = () => { paintRef.current = null }

  const population = grid.reduce((sum, row) => sum + row.reduce((a, b) => a + b, 0), 0)

  return (
    <Deck
      side={
        <>
          <div className='grid grid-cols-2 gap-3'>
            <Act variant='primary' className='col-span-2' icon={running ? <PauseOutlined /> : <CaretRightFilled />} onClick={toggleRun}>{running ? 'Pause' : 'Play'}</Act>
            <Act onClick={stepOnce} disabled={running}>One step</Act>
            <Act onClick={randomize}>Random</Act>
          </div>
          <Dial label='Speed' min={1} max={100} value={speed} onChange={setSpeed} />
          <div>
            <Label>Drop in a pattern</Label>
            <div className='grid grid-cols-2 gap-3'>
              {Object.keys(PRESETS).map((name) => <Act key={name} onClick={() => addPreset(name)}>{name}</Act>)}
              <Act variant='danger' onClick={clearGrid}>Clear</Act>
            </div>
          </div>
          <Facts items={[['Generation', gen.toLocaleString('en-US')], ['Cells alive', population.toLocaleString('en-US')]]} />
          <p className='text-[15px] leading-relaxed text-ink-2'>Three neighbours bring a cell to life, two or three keep it alive, and with any other number it dies.</p>
        </>
      }
    >
      <canvas
        ref={canvasRef}
        width={COLS * CELL}
        height={ROWS * CELL}
        className='w-full cursor-crosshair rounded-2xl'
        style={{ imageRendering: 'pixelated', touchAction: 'none' }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); paint(e) }}
        onPointerMove={e => { if (paintRef.current !== null) paint(e) }}
        onPointerUp={endPaint}
        onPointerCancel={endPaint}
      />

    </Deck>
  )
}

export default GameOfLife
