// BFS + DFS — same graph, side by side. Queue / stack shown alongside.
//
// Graph is generated as a random connected graph on N nodes with a
// user-chosen edge density. Layouts use a simple ring for readability
// (spring layout is nice but a distraction here).

import { useEffect, useMemo, useState } from 'react'
import {
  ExplanationBlock, Sides, Now, TeX, VisualiserSection, VizPanel, ControlsPanel, StepControls,
  useStepEngine, linkEngines, Field, Lane, Row, MultiLangCode, ComplexityTable,
  RealWorldCard, IntInput, SeedInput, fitBox, useSideways, usePhone,
} from '../../components/algorithms'
import { CODE as TRAVERSAL_CODE, BFS_SAMPLES, DFS_SAMPLES } from './code/GraphTraversal'

function mulberry32(seed) {
  let a = (seed | 0) || 1
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// A spanning tree uses n-1 of the n(n-1)/2 possible edges.
const maxExtraEdges = (n) => Math.min(20, (n * (n - 1)) / 2 - (n - 1))

// Build a random connected graph — spanning tree + extra edges.
function genGraph(n, extraEdges, seed) {
  const rng = mulberry32(seed)
  const nodes = Array.from({ length: n }, (_, i) => {
    const angle = (i / n) * 2 * Math.PI - Math.PI / 2
    return { id: i, x: 200 + 130 * Math.cos(angle), y: 160 + 110 * Math.sin(angle) }
  })
  const adj = Array.from({ length: n }, () => new Set())
  const shuffled = Array.from({ length: n }, (_, i) => i)
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  for (let i = 1; i < n; i++) {
    const parent = shuffled[Math.floor(rng() * i)]
    adj[shuffled[i]].add(parent)
    adj[parent].add(shuffled[i])
  }
  let added = 0
  while (added < Math.min(extraEdges, maxExtraEdges(n))) {
    const a = Math.floor(rng() * n)
    const b = Math.floor(rng() * n)
    if (a !== b && !adj[a].has(b)) {
      adj[a].add(b); adj[b].add(a); added++
    }
  }
  return { nodes, adj: adj.map(s => Array.from(s).sort((a, b) => a - b)) }
}

// ─── BFS + DFS frame builders ─────────────────
// `line` is the 0-indexed pseudocode line each frame shows.
function bfsFrames(adj, start) {
  const visited = new Set()
  const q = [start]
  const parent = new Map()
  parent.set(start, -1)
  const frames = []
  const order = []
  while (q.length) {
    const u = q.shift()
    if (visited.has(u)) continue
    visited.add(u)
    order.push(u)
    frames.push({ kind: 'visit', u, msg: order.length > 1 ? `Take ${u} from the front of the queue: it is visited now.` : `Start at ${u}: it is visited now.`, visited: new Set(visited), q: q.slice(), order: order.slice(), parent: new Map(parent), line: 7 })
    for (const v of adj[u]) {
      if (!visited.has(v) && !q.includes(v)) {
        q.push(v)
        parent.set(v, u)
        frames.push({ kind: 'enqueue', u, v, msg: `${v} is next to ${u} and new, so it waits at the end of the queue.`, visited: new Set(visited), q: q.slice(), order: order.slice(), parent: new Map(parent), line: 11 })
      }
    }
  }
  frames.push({ kind: 'done', msg: 'The queue is empty: all nodes are visited, the near ones first.', visited: new Set(visited), q: [], order: order.slice(), parent, line: 12 })
  return frames
}

function dfsFrames(adj, start) {
  const visited = new Set()
  const stack = [start]
  const parent = new Map()
  parent.set(start, -1)
  const frames = []
  const order = []
  while (stack.length) {
    const u = stack.pop()
    if (visited.has(u)) continue
    visited.add(u)
    order.push(u)
    frames.push({ kind: 'visit', u, msg: order.length > 1 ? `Take ${u} from the top of the stack: it is visited now.` : `Start at ${u}: it is visited now.`, visited: new Set(visited), stack: stack.slice(), order: order.slice(), parent: new Map(parent), line: 8 })
    for (let k = adj[u].length - 1; k >= 0; k--) {
      const v = adj[u][k]
      if (!visited.has(v)) {
        stack.push(v)
        parent.set(v, u) // the latest push is the one that gets popped
        frames.push({ kind: 'push', u, v, msg: `${v} is next to ${u} and not visited, so it goes on top of the stack.`, visited: new Set(visited), stack: stack.slice(), order: order.slice(), parent: new Map(parent), line: 9 })
      }
    }
  }
  frames.push({ kind: 'done', msg: 'The stack is empty: all nodes are visited, one way to its end before the next.', visited: new Set(visited), stack: [], order: order.slice(), parent, line: 4 })
  return frames
}

function GraphSVG({ nodes, adj, frame, tone = 'amber' }) {
  const big = useSideways(), phone = usePhone()
  const isVisited = (id) => frame?.visited?.has(id)
  const isCurrent = (id) => frame?.u === id
  const isFrontier = (id) => (frame?.q || frame?.stack || []).includes(id)
  const toneColor = tone === 'amber' ? 'var(--accent)' : 'var(--cat-eng)'
  return (
    <svg viewBox={fitBox(nodes, phone ? 26 : 44)} className='h-auto max-h-[380px] w-full'>
      {/* edges */}
      {nodes.map(u => adj[u.id].map(vId => {
        if (u.id > vId) return null
        const v = nodes[vId]
        const inTree = frame?.parent?.get(u.id) === vId || frame?.parent?.get(vId) === u.id
        return (
          <line
            key={`${u.id}-${vId}`}
            x1={u.x} y1={u.y} x2={v.x} y2={v.y}
            stroke={inTree ? toneColor : 'var(--cell-line)'}
            strokeWidth={inTree ? 2.5 : 1.5}
            opacity={inTree ? 0.95 : 0.55}
          />
        )
      }))}
      {/* nodes */}
      {nodes.map(n => (
        <g key={n.id}>
          <circle
            cx={n.x} cy={n.y} r={19}
            fill={isCurrent(n.id) ? (tone === 'amber' ? 'var(--hot)' : 'var(--cool)') : isVisited(n.id) ? 'var(--good)' : 'var(--cell)'}
            stroke={isFrontier(n.id) ? 'var(--rose)' : isCurrent(n.id) || isVisited(n.id) ? toneColor : 'var(--cell-line)'}
            strokeWidth={isCurrent(n.id) ? 4 : isFrontier(n.id) ? 2.5 : 1.5}
          />
          <text
            x={n.x} y={n.y + (big || phone ? 6 : 5)}
            textAnchor='middle' fontSize={big ? 18 : phone ? 17 : 15} fontFamily='var(--font-mono)'
            fill='var(--cell-ink)'
          >
            {n.id}
          </text>
        </g>
      ))}
    </svg>
  )
}

export default function GraphTraversal() {
  const [n, setN] = useState(8)
  const [seed, setSeed] = useState(3)
  const [extra, setExtra] = useState(3)
  const [pickedStart, setStart] = useState(0)
  const start = pickedStart < n ? pickedStart : 0
  const { nodes, adj } = useMemo(() => genGraph(n, extra, seed), [n, seed, extra])
  const bfsAll = useMemo(() => bfsFrames(adj, start), [adj, start])
  const dfsAll = useMemo(() => dfsFrames(adj, start), [adj, start])

  const bfsEng = useStepEngine({ frames: bfsAll, beside: Math.max(bfsAll.length, dfsAll.length) })
  const dfsEng = useStepEngine({ frames: dfsAll, beside: Math.max(bfsAll.length, dfsAll.length) })

  useEffect(() => { bfsEng.reset(); dfsEng.reset() /* eslint-disable-next-line */ }, [adj, start])

  const bfsF = bfsAll[bfsEng.i] || bfsAll[0]
  const dfsF = dfsAll[dfsEng.i] || dfsAll[0]

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <Sides names={['Breadth first', 'Depth first']}>
            <div className='topic-low'>
              <Lane name='Breadth first' step={bfsEng.i} of={bfsAll.length} />
              <GraphSVG nodes={nodes} adj={adj} frame={bfsF} tone='amber' />
              <Row label='Waiting in the queue' items={bfsF?.q} slots={n} tone='rose' />
              <Row label='Visited' items={bfsF?.order} slots={n} tone='emerald' />
              <Now name='Breadth first' of={bfsAll}>{bfsF?.msg}</Now>
            </div>
            <div className='topic-low'>
              <Lane name='Depth first' step={dfsEng.i} of={dfsAll.length} />
              <GraphSVG nodes={nodes} adj={adj} frame={dfsF} tone='cyan' />
              <Row label='Waiting on the stack' items={dfsF?.stack} slots={n} tone='rose' />
              <Row label='Visited' items={dfsF?.order} slots={n} tone='emerald' />
              <Now name='Depth first' of={dfsAll}>{dfsF?.msg}</Now>
            </div>
          </Sides>
        </VizPanel>
        <ControlsPanel>
          <StepControls {...linkEngines(bfsEng, dfsEng)} />
          <Field label='Nodes'>
            <IntInput min={4} max={16} value={n} onChange={setN} />
          </Field>
          <Field label='Extra lines'>
            <IntInput min={0} max={maxExtraEdges(n)} value={Math.min(extra, maxExtraEdges(n))} onChange={setExtra} />
          </Field>
          <SeedInput value={seed} onChange={setSeed} />
          <Field label='Start node'>
            <IntInput min={0} max={n - 1} value={start} onChange={setStart} />
          </Field>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          BFS and DFS are the same skeleton — mark visited, expand
          neighbours — with different frontier data structures. BFS uses
          a <b>queue</b> (FIFO), so it visits level-by-level. DFS uses a{' '}
          <b> stack</b> (LIFO), so it drills all the way down one branch
          before backtracking.
        </p>
        <p>
          Both run in <TeX tex='O(V + E)' /> on adjacency lists. Above,
          both start from the same node of the same random graph. The drawing keeps the DFS
          stack in plain sight; the code lets the call stack do that job.
          Both visit the nodes in the same order.
        </p>
      </ExplanationBlock>

      <MultiLangCode title='BFS' code={TRAVERSAL_CODE.bfs} samples={BFS_SAMPLES} activeLines={{ pseudo: bfsF.line }} />
      <MultiLangCode title='DFS' code={TRAVERSAL_CODE.dfs} samples={DFS_SAMPLES} activeLines={{ pseudo: dfsF.line }} />

      <ComplexityTable rows={[
        { op: 'BFS',                   best: 'O(V+E)', avg: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)' },
        { op: 'DFS (iterative)',       best: 'O(V+E)', avg: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)' },
        { op: 'DFS (recursive)',       best: 'O(V+E)', avg: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)' },
        { op: 'BFS shortest path (unweighted)', best: 'O(V+E)', avg: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)' },
      ]} />

      <RealWorldCard>
        <p>
          BFS is the go-to for shortest-hop distances on unweighted
          graphs — 6 degrees of Kevin Bacon, "friend of a friend"
          suggestions, Rubik's cube solvers. It also underpins the
          layer-by-layer BFS in graph databases like Neo4j.
        </p>
        <p>
          DFS is the workhorse for topological sort, cycle detection,
          strongly-connected components (Tarjan / Kosaraju), and every
          "find a path" problem where you don't need the shortest one.
        </p>
      </RealWorldCard>
    </>
  )
}
