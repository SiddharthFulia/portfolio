import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Collapse, Segmented } from 'antd'
import {
  PlayCircleFilled, PauseCircleFilled, StepForwardOutlined, ReloadOutlined,
  UpOutlined, DownOutlined, LeftOutlined, RightOutlined,
} from '@ant-design/icons'
import { Button, Slider } from '../components/ui'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'

const GRID = 20
const CELL = 18
const TICK_DEFAULT = 200

const CODE_LINES = [
  { n: 1, code: 'def step(body, d, food):',       hl: 'idle',       explain: 'Signature. `body` = deque of {x,y}. `d` = direction {x,y}. `food` = current pellet.' },
  { n: 2, code: '    head = add(body[0], d)',      hl: 'compute',    explain: 'New head position — current head plus direction vector. body[0] is the tip.' },
  { n: 3, code: '    if off(head) or head in body:', hl: 'checkDeath', explain: 'Death check. Off-grid or self-collision → dead. This line highlights the FAIL box next to the head.' },
  { n: 4, code: "        return 'dead'",             hl: 'dead',       explain: 'Bail out. Caller pauses the loop and shows game over.' },
  { n: 5, code: '    body.appendleft(head)',        hl: 'grow',       explain: 'Push the new head onto the front. Snake grows by one; we may pop the tail next.' },
  { n: 6, code: '    if head != food:',             hl: 'checkFood',  explain: 'Did we eat? If the head DIDN\'T land on the food, we must shrink to keep length constant.' },
  { n: 7, code: '        body.pop()',               hl: 'shrink',     explain: 'Drop the tail. Net effect: snake slides forward by one cell.' },
  { n: 8, code: "    return 'ok'",                  hl: 'ok',         explain: 'Handoff. Caller renders the frame, waits `tickMs`, repeats.' },
]

const HL_TO_LINE = CODE_LINES.reduce((acc, l) => { acc[l.hl] = l.n; return acc }, {})

const DIRS = {
  ArrowUp:    { x: 0,  y: -1 },
  ArrowDown:  { x: 0,  y: 1  },
  ArrowLeft:  { x: -1, y: 0  },
  ArrowRight: { x: 1,  y: 0  },
  w: { x: 0, y: -1 }, s: { x: 0, y: 1 }, a: { x: -1, y: 0 }, d: { x: 1, y: 0 },
}

function eq(a, b) { return a.x === b.x && a.y === b.y }
function off(p)   { return p.x < 0 || p.y < 0 || p.x >= GRID || p.y >= GRID }
function randomFood(body) {
  while (true) {
    const p = { x: (Math.random() * GRID) | 0, y: (Math.random() * GRID) | 0 }
    if (!body.some(b => eq(b, p))) return p
  }
}

const INITIAL_BODY = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]

function initialState() {
  return {
    body:   [...INITIAL_BODY],
    dir:    { x: 1, y: 0 },
    moved:  { x: 1, y: 0 },   // direction of the last completed tick
    food:   { x: 15, y: 10 },
    score:  0,
    dead:   false,
    hl:     'idle',
    lastHead: INITIAL_BODY[0],
  }
}

/**
 * Pure one-tick reducer. Returns { next, hlLine, event } — no I/O so we can
 * also drive it from the "Step" button without touching timers.
 */
function stepOnce(state) {
  const head = { x: state.body[0].x + state.dir.x, y: state.body[0].y + state.dir.y }
  if (off(head) || state.body.some(b => eq(b, head))) {
    return { next: { ...state, dead: true, hl: 'dead', lastHead: head }, event: 'dead' }
  }
  const newBody = [head, ...state.body]
  const ateFood = eq(head, state.food)
  if (!ateFood) newBody.pop()
  return {
    next: {
      ...state,
      body:  newBody,
      moved: state.dir,
      food:  ateFood ? randomFood(newBody) : state.food,
      score: ateFood ? state.score + 1 : state.score,
      hl:    ateFood ? 'grow' : 'shrink',
      lastHead: head,
    },
    event: ateFood ? 'ate' : 'moved',
  }
}

const GAMES = [{ label: 'Snake', value: 'snake' }]

export default function SimpleGame() {
  const { id } = useParams()
  const navigate = useNavigate()
  const gameId = GAMES.some(g => g.value === id) ? id : 'snake'

  useEffect(() => { document.title = 'Simple Games · Sid' }, [])

  return (
    <div className='relative min-h-screen bg-bg text-ink-1 pt-24 sm:pt-28 pb-16 px-3 sm:px-6 overflow-hidden' style={{ fontVariantNumeric: 'tabular-nums' }}>
      <AmbientBackdrop hues={['var(--cat-eng)', 'var(--cat-game)']} />
      <div className='relative max-w-6xl mx-auto'>
        <header className='mb-6'>
          <p className='eyebrow font-mono'>~/simple-game</p>
          <SplitHeading as='h1' className='mt-2 text-h2 font-extrabold tracking-tight' text='Code + game, *side by side*' />
          <p className='text-sm text-ink-2 mt-2 max-w-2xl'>
            Watch the algorithm execute one line at a time. Pause anywhere, step through, and inspect the state as the snake moves.
          </p>
          <div className='mt-3 flex flex-wrap gap-2 text-[10px] font-mono text-ink-3'>
            <span className='px-2.5 py-1 rounded-full border border-line bg-surface-2/60'>8 lines of Python</span>
            <span className='px-2.5 py-1 rounded-full border border-line bg-surface-2/60'>{GRID}×{GRID} grid</span>
            <span className='px-2.5 py-1 rounded-full border border-line bg-surface-2/60'>live line highlight</span>
          </div>
        </header>

        <Segmented
          value={gameId}
          onChange={(v) => navigate(`/simple-game${v === 'snake' ? '' : `/${v}`}`)}
          options={GAMES}
          className='mb-4'
        />

        {gameId === 'snake' && <SnakeGame />}
      </div>
    </div>
  )
}

function SnakeGame() {
  const [state, setState] = useState(initialState)
  const [running, setRunning] = useState(false)
  const [tickMs, setTickMs] = useState(TICK_DEFAULT)
  const stateRef = useRef(state)
  stateRef.current = state
  const timerRef = useRef(null)

  const reset = useCallback(() => {
    setRunning(false)
    setState(initialState())
  }, [])

  const step = useCallback(() => {
    setState(prev => {
      if (prev.dead) return prev
      return stepOnce(prev).next
    })
  }, [])

  useEffect(() => {
    if (!running) { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null } ; return }
    timerRef.current = setInterval(() => {
      const cur = stateRef.current
      if (cur.dead) { setRunning(false); return }
      const { next } = stepOnce(cur)
      setState(next)
      if (next.dead) setRunning(false)
    }, tickMs)
    return () => { if (timerRef.current) clearInterval(timerRef.current); timerRef.current = null }
  }, [running, tickMs])

  // Compared with the direction last moved, not last pressed: two quick turns
  // inside one tick would otherwise add up to a 180.
  const steer = useCallback((d) => {
    setState(prev => (
      prev.moved.x + d.x === 0 && prev.moved.y + d.y === 0 ? prev : { ...prev, dir: d }
    ))
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      // The speed slider and any text field keep their own arrow keys.
      if (e.target.closest?.('input, textarea, [role="slider"], [role="dialog"]')) return
      const d = DIRS[e.key.length === 1 ? e.key.toLowerCase() : e.key]
      if (!d) return
      e.preventDefault()   // arrows would scroll the page
      steer(d)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [steer])

  const activeLine = HL_TO_LINE[state.hl] || null

  return (
    <div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
      <div className='space-y-3'>
        <Board state={state} score={state.score} onReplay={reset} />
        <Controls
          running={running}
          onPlayPause={() => setRunning(r => !r)}
          onStep={step}
          onReset={reset}
          tickMs={tickMs}
          onTick={setTickMs}
          score={state.score}
          dead={state.dead}
        />
        <DPad onSteer={steer} />
        <div className='text-center text-[10px] text-ink-3 uppercase tracking-widest'>
          arrows / WASD steer · snake can't reverse into itself
        </div>
      </div>

      <div className='space-y-3'>
        <CodePanel activeLine={activeLine} />
        <Explainer activeLine={activeLine} />
      </div>
    </div>
  )
}

function Board({ state, score, onReplay }) {
  const size = GRID * CELL
  return (
    <div className='relative glass-surface rounded-card p-4 flex items-center justify-center'>
      <svg
        width={size}
        height={size}
        className='rounded-xl max-w-full h-auto'
        viewBox={`0 0 ${size} ${size}`}
        style={{ background: 'rgb(var(--bg-c) / 0.7)' }}
      >
        {Array.from({ length: GRID }).map((_, x) =>
          Array.from({ length: GRID }).map((_, y) => (
            <circle key={`${x}-${y}`} cx={x * CELL + CELL / 2} cy={y * CELL + CELL / 2} r={0.9} fill='rgb(var(--ink-3-c) / 0.35)' />
          ))
        )}
        {state.body.map((b, i) => (
          <rect
            key={i}
            x={b.x * CELL + 1}
            y={b.y * CELL + 1}
            width={CELL - 2}
            height={CELL - 2}
            rx={i === 0 ? 5 : 4}
            fill='var(--cat-eng)'
            opacity={i === 0 ? 1 : Math.max(0.35, 0.8 - i * 0.03)}
          />
        ))}
        <circle
          cx={state.food.x * CELL + CELL / 2}
          cy={state.food.y * CELL + CELL / 2}
          r={CELL / 2 - 2}
          fill='var(--cat-game)'
        />
        {state.hl === 'checkDeath' || state.hl === 'dead' ? (
          <rect
            x={state.lastHead.x * CELL + 1}
            y={state.lastHead.y * CELL + 1}
            width={CELL - 2}
            height={CELL - 2}
            fill='none'
            stroke='var(--accent)'
            strokeWidth={1.5}
            strokeDasharray='3 2'
          />
        ) : null}
      </svg>

      {/* Game-over overlay — glass panel over the board with a Replay CTA. */}
      {state.dead && (
        <div className='absolute inset-0 z-10 grid place-items-center rounded-card bg-bg/60 backdrop-blur-sm p-4'>
          <div className='glass-surface rounded-card px-6 py-5 text-center max-w-[260px] w-full'>
            <p className='eyebrow font-mono'>Game over</p>
            <p className='mt-1 text-3xl font-extrabold text-ink-1'>{score}</p>
            <p className='text-[11px] text-ink-3 mt-0.5'>pellets eaten</p>
            <Button
              variant='primary'
              onClick={onReplay}
              className='mt-4 w-full min-h-[44px] rounded-full font-bold'>
              <ReloadOutlined /> Replay
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function Controls({ running, onPlayPause, onStep, onReset, tickMs, onTick, score, dead }) {
  return (
    <div className='glass-surface rounded-card p-3 flex flex-wrap items-center gap-3'>
      <Button variant='primary' onClick={onPlayPause} disabled={dead} className='min-h-[44px] rounded-full px-4 text-xs font-semibold'>
        {running ? <><PauseCircleFilled /> Pause</> : <><PlayCircleFilled /> Play</>}
      </Button>
      <Button onClick={onStep} disabled={dead || running} className='min-h-[44px] rounded-full px-4 text-xs'>
        <StepForwardOutlined /> Step
      </Button>
      <Button variant='ghost' onClick={onReset} className='min-h-[44px] rounded-full px-4 text-xs'>
        <ReloadOutlined /> Reset
      </Button>
      <div className='flex items-center gap-2 flex-1 min-w-[180px]'>
        <span className='text-[10px] uppercase tracking-widest text-ink-3'>Speed</span>
        <Slider
          accent='cyan'
          min={40} max={500} step={20} value={tickMs} onChange={onTick}
          className='flex-1 !max-w-[180px]'
          tooltip={{ formatter: v => `${v}ms/tick` }}
        />
      </div>
      <div className='ml-auto text-xs font-mono text-ink-2'>
        score <span className='text-accent font-bold'>{score}</span>
      </div>
    </div>
  )
}

// On-screen steering for touch devices, which have no arrow keys.
function DPad({ onSteer }) {
  const key = (icon, label, dir, cell) => (
    <Button aria-label={`Steer ${label}`} icon={icon} onClick={() => onSteer(DIRS[dir])} className={`!w-14 !min-h-[48px] ${cell}`} />
  )
  return (
    <div className='hidden [@media(hover:none)]:grid grid-cols-3 gap-2 w-max mx-auto'>
      {key(<UpOutlined />, 'up', 'ArrowUp', 'col-start-2')}
      {key(<LeftOutlined />, 'left', 'ArrowLeft', 'col-start-1 row-start-2')}
      {key(<DownOutlined />, 'down', 'ArrowDown', 'col-start-2 row-start-2')}
      {key(<RightOutlined />, 'right', 'ArrowRight', 'col-start-3 row-start-2')}
    </div>
  )
}

function CodePanel({ activeLine }) {
  return (
    <div className='glass-surface rounded-card overflow-hidden'>
      <div className='flex items-center justify-between px-4 py-2 border-b border-line'>
        <div className='flex items-center gap-2'>
          <span className='w-2.5 h-2.5 rounded-full' style={{ background: 'var(--rose)' }} />
          <span className='w-2.5 h-2.5 rounded-full' style={{ background: 'var(--cat-ai)' }} />
          <span className='w-2.5 h-2.5 rounded-full' style={{ background: 'var(--cat-game)' }} />
          <span className='text-xs text-ink-2 ml-2 font-mono'>snake.py</span>
        </div>
        <span className='text-[10px] text-ink-3 uppercase tracking-widest'>@Sid</span>
      </div>
      <pre className='p-4 font-mono text-[13px] leading-6 overflow-x-auto'>
        {CODE_LINES.map(l => {
          const active = activeLine === l.n
          return (
            <div
              key={l.n}
              className={`flex items-start gap-3 px-2 -mx-2 rounded transition-colors ${active ? 'bg-accent/15' : ''}`}
            >
              <span className={`w-5 text-right shrink-0 ${active ? 'text-accent' : 'text-ink-3'}`}>{l.n}</span>
              <code className={active ? 'text-ink-1' : 'text-ink-2'}>{l.code}</code>
            </div>
          )
        })}
      </pre>
    </div>
  )
}

function Explainer({ activeLine }) {
  // Follows the running line; a click opens any other line until the next tick.
  const [openKey, setOpenKey] = useState(null)
  useEffect(() => { setOpenKey(activeLine != null ? String(activeLine) : null) }, [activeLine])
  const items = useMemo(() => CODE_LINES.map(l => ({
    key: String(l.n),
    label: (
      <span className='text-xs font-mono flex items-center gap-2'>
        <span className={`w-5 text-right shrink-0 ${activeLine === l.n ? 'text-accent font-bold' : 'text-ink-3'}`}>{l.n}</span>
        <span className={activeLine === l.n ? 'text-ink-1' : 'text-ink-2'}>{l.code.trim()}</span>
      </span>
    ),
    children: <p className='text-sm text-ink-2 leading-relaxed'>{l.explain}</p>,
  })), [activeLine])

  return (
    <div className='glass-surface rounded-card p-2'>
      <div className='px-3 py-2 border-b border-line'>
        <p className='eyebrow font-mono'>How each line works</p>
      </div>
      <Collapse
        accordion
        items={items}
        activeKey={openKey}
        onChange={(k) => setOpenKey((Array.isArray(k) ? k[0] : k) ?? null)}
        bordered={false}
        ghost
        className='!bg-transparent'
      />
    </div>
  )
}
