import { useState, useRef, useCallback, useEffect } from 'react'
import { still } from '../redesign/motion'
import { Act, Choice, Deck, Dial, Label, Legend } from './kit'

const NODES = {
  A: { x: 350, y: 60 },
  B: { x: 180, y: 150 },
  C: { x: 520, y: 150 },
  D: { x: 80,  y: 270 },
  E: { x: 260, y: 290 },
  F: { x: 440, y: 290 },
  G: { x: 620, y: 270 },
  H: { x: 350, y: 390 },
}

const EDGES = [
  ['A', 'B'], ['A', 'C'],
  ['B', 'D'], ['B', 'E'],
  ['C', 'F'], ['C', 'G'],
  ['D', 'E'], ['E', 'H'],
  ['F', 'H'], ['F', 'G'],
  ['G', 'H'], ['A', 'F'],
]

const ADJ = {}
Object.keys(NODES).forEach(n => { ADJ[n] = [] })
EDGES.forEach(([a, b]) => { ADJ[a].push(b); ADJ[b].push(a) })
Object.keys(ADJ).forEach(k => ADJ[k].sort())

function bfsSteps(start) {
  const visited = new Set()
  const queue = [start]
  visited.add(start)
  const steps = []
  const order = []
  const queueStates = [[start]]

  while (queue.length > 0) {
    const node = queue.shift()
    order.push(node)
    steps.push({ current: node, visited: new Set(order), queue: [...queue], stack: null })
    for (const neighbor of ADJ[node]) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor)
        queue.push(neighbor)
      }
    }
    if (queue.length > 0 || steps.length < order.length) {
      steps[steps.length - 1].queue = [...queue]
    }
  }
  return { steps, order }
}

function dfsSteps(start) {
  const visited = new Set()
  const stack = [start]
  const steps = []
  const order = []

  while (stack.length > 0) {
    const node = stack.pop()
    if (visited.has(node)) continue
    visited.add(node)
    order.push(node)
    steps.push({ current: node, visited: new Set(order), stack: [...stack], queue: null })
    const neighbors = [...ADJ[node]].reverse()
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) stack.push(neighbor)
    }
    steps[steps.length - 1].stack = [...stack]
  }
  return { steps, order }
}

export default function GraphTraversal() {
  const [startNode, setStartNode] = useState('A')
  const [stepIndex, setStepIndex] = useState(-1)
  const [steps, setSteps] = useState([])
  const [order, setOrder] = useState([])
  const [mode, setMode] = useState(null)
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(600)
  const timerRef = useRef(null)

  const runTraversal = useCallback((type) => {
    if (timerRef.current) clearInterval(timerRef.current)
    const result = type === 'bfs' ? bfsSteps(startNode) : dfsSteps(startNode)
    setSteps(result.steps)
    setOrder(result.order)
    setMode(type)
    setStepIndex(-1)
    setRunning(true)

    let i = 0
    timerRef.current = setInterval(() => {
      setStepIndex(i)
      i++
      if (i >= result.steps.length) {
        clearInterval(timerRef.current)
        setRunning(false)
      }
    }, speed)
  }, [startNode, speed])

  // It walks the graph by itself once as you arrive.
  const runRef = useRef(runTraversal)
  runRef.current = runTraversal
  useEffect(() => {
    const id = still() ? 0 : setTimeout(() => runRef.current('bfs'), 700)
    return () => { clearTimeout(id); clearInterval(timerRef.current) }
  }, [])

  const reset = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    setStepIndex(-1)
    setSteps([])
    setOrder([])
    setMode(null)
    setRunning(false)
  }

  const currentStep = stepIndex >= 0 && stepIndex < steps.length ? steps[stepIndex] : null

  // Depth first leaves places on the stack that it has reached another way since
  const waiting = currentStep && (mode === 'bfs' ? currentStep.queue : currentStep.stack).filter((n) => !currentStep.visited.has(n))
  const seen = order.slice(0, stepIndex + 1)
  const look = (n) => {
    if (currentStep?.current === n) return ['#d97706', '#fde68a']
    if (currentStep?.visited.has(n)) return ['#9d174d', '#f9a8d4']
    if (waiting?.includes(n)) return ['#155e75', '#67e8f9']
    return ['#22242f', '#7b8394']
  }
  const start = (id) => { setStartNode(id); reset() }
  // An edge lights up once both of its ends have been visited.
  const lit = (a, b) => currentStep?.visited.has(a) && currentStep.visited.has(b)
  const chips = (list, tone) => list.map((n, i) => (
    <span key={i} className="mo-pop grid h-10 w-10 place-items-center rounded-xl text-lg font-semibold text-white" style={{ background: tone }}>{n}</span>
  ))

  return (
    <Deck
      side={
        <>
          <Choice label="Start at" options={Object.keys(NODES)} value={startNode} onChange={start} cell={56} />
          <div>
            <Label>Walk through it</Label>
            <div className="grid grid-cols-2 gap-2">
              <Act variant={mode === 'bfs' ? 'primary' : 'secondary'} className="!px-2" onClick={() => runTraversal('bfs')} disabled={running}>Breadth first</Act>
              <Act variant={mode === 'dfs' ? 'primary' : 'secondary'} className="!px-2" onClick={() => runTraversal('dfs')} disabled={running}>Depth first</Act>
            </div>
            <Act variant="ghost" className="mt-2 w-full" onClick={reset}>Start over</Act>
          </div>
          <Dial label="Pause between steps" say={`${(speed / 1000).toFixed(1)} s`} min={100} max={1200} step={100} value={speed} onChange={setSpeed} />
          <div>
            <Label aria-hidden>{mode === 'dfs' ? 'Stack: the last one in goes next' : 'Queue: the first one in goes next'}</Label>
            <div className="flex min-h-[40px] flex-wrap items-center gap-1.5">
              {waiting?.length ? chips(waiting, '#155e75') : <span className="text-[15px] text-ink-2">Nobody is waiting</span>}
            </div>
          </div>
        </>
      }
    >
      <div className="rounded-2xl bg-bg p-2 sm:p-5">
        <svg viewBox="40 18 620 414" role="img" aria-label="Graph with eight places" className="h-auto w-full select-none">
          {EDGES.map(([a, b]) => (
            <line key={`${a}-${b}`} x1={NODES[a].x} y1={NODES[a].y} x2={NODES[b].x} y2={NODES[b].y}
              stroke={lit(a, b) ? '#f472b6' : '#3f4452'} strokeWidth={lit(a, b) ? 4 : 2.5} style={{ transition: 'stroke 0.4s' }} />
          ))}
          {Object.entries(NODES).map(([id, { x, y }]) => (
            <g key={id} className="cursor-pointer" onClick={() => { if (!running) start(id) }}>
              {id === startNode && <circle cx={x} cy={y} r={37} fill="none" stroke="#34d399" strokeWidth="3" />}
              {currentStep?.current === id && <circle cx={x} cy={y} r={44} fill="#fbbf24" opacity="0.22" />}
              <circle cx={x} cy={y} r={29} fill={look(id)[0]} stroke={look(id)[1]} strokeWidth="2.5" style={{ transition: 'fill 0.3s, stroke 0.3s' }} />
              <text x={x} y={y + 8} textAnchor="middle" fill="#fff" fontSize="23" fontWeight="650">{id}</text>
            </g>
          ))}
        </svg>
      </div>
      <Legend className="mt-4" items={[['#34d399', 'Start'], ['#d97706', 'Here now'], ['#9d174d', 'Visited'], ['#155e75', 'Waiting'], ['#5b6070', 'Not seen yet']]} />
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <Label>Visited, in this order</Label>
          <div className="flex min-h-[40px] flex-wrap gap-1.5">{chips(seen, '#9d174d')}</div>
        </div>
        <div>
          <Label>Who knows whom</Label>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1 text-[15px] text-ink-2">
            {Object.entries(ADJ).map(([n, near]) => <li key={n}><b className="mr-2 font-semibold text-ink-1">{n}</b>{near.join(', ')}</li>)}
          </ul>
        </div>
      </div>
    </Deck>
  )
}
