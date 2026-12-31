// Topological Sort — Kahn's algorithm + DFS post-order side-by-side.
//
// Kahn's: repeatedly remove a node with in-degree 0.
// DFS: run DFS; on finish, push node onto a stack; reversed stack is
// the topological order.
//
// Both fail on cyclic graphs. Kahn's detects it: if we can't remove
// all nodes, there's a cycle. DFS detects it: on a back edge to a
// node currently on the recursion stack, we've found a cycle.

import { useEffect, useMemo, useState } from 'react'
import {
  ExplanationBlock, Sides, TeX, VisualiserSection, VizPanel, ControlsPanel, StepControls,
  useStepEngine, linkEngines, Field, Toggle, Now, Legend, Chip, Lane, Row, MultiLangCode,
  ComplexityTable, RealWorldCard, IntInput, SeedInput, fitBox, useSideways, usePhone,
} from '../../components/algorithms'
import { CODE as TOPO_CODE, KAHN_SAMPLES, DFS_TOPO_SAMPLES } from './code/TopologicalSort'

function mulberry32(seed) {
  let a = (seed | 0) || 1
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Build a DAG on layered layout, optionally add a back-edge to force a cycle.
function genDAG(n, extra, seed, addCycle) {
  const rng = mulberry32(seed)
  const layerCount = Math.max(2, Math.min(4, Math.ceil(n / 3)))
  const layers = Array.from({ length: layerCount }, () => [])
  for (let i = 0; i < n; i++) layers[Math.floor(rng() * layerCount)].push(i)
  // Fill any empty layer from the fullest one.
  layers.forEach((l) => {
    if (l.length === 0) l.push(layers.reduce((a, b) => (b.length > a.length ? b : a)).pop())
  })
  const nodes = []
  const yStep = 260 / (layerCount + 1)
  layers.forEach((layer, li) => {
    const y = yStep * (li + 1) + 20
    layer.forEach((id, i) => {
      const x = (400 / (layer.length + 1)) * (i + 1)
      nodes[id] = { id, x, y, layer: li }
    })
  })

  const edges = []
  const seen = new Set()
  const addEdge = (u, v) => {
    const key = `${u}-${v}`
    if (seen.has(key)) return
    seen.add(key)
    edges.push({ from: u, to: v })
  }
  // Connect each non-first-layer node to a previous-layer node so the DAG is meaningful.
  const feeder = {}
  for (let li = 1; li < layerCount; li++) {
    for (const v of layers[li]) {
      const prev = layers[li - 1]
      const u = prev[Math.floor(rng() * prev.length)]
      addEdge(u, v)
      feeder[v] = u
    }
  }
  // Extra forward edges
  let added = 0
  let guard = 0
  while (added < extra && guard++ < 200) {
    const u = Math.floor(rng() * n)
    const v = Math.floor(rng() * n)
    if (u === v) continue
    if (nodes[u].layer >= nodes[v].layer) continue
    if (!seen.has(`${u}-${v}`)) { addEdge(u, v); added++ }
  }
  if (addCycle && n >= 3) {
    // Back-edge from a last-layer node to the first-layer node that leads to it.
    const late = layers[layerCount - 1][0]
    let early = late
    while (feeder[early] !== undefined) early = feeder[early]
    addEdge(late, early)
  }
  return { nodes, edges, layers }
}

function buildAdj(n, edges) {
  const adj = Array.from({ length: n }, () => [])
  const indeg = new Array(n).fill(0)
  for (const e of edges) { adj[e.from].push(e.to); indeg[e.to]++ }
  return { adj, indeg }
}

// ─── Kahn's frames ─────────────────────
// `line` is the 0-indexed pseudocode line each frame shows.
function kahnFrames(n, edges) {
  const { adj, indeg } = buildAdj(n, edges)
  const inDeg = indeg.slice()
  const q = []
  for (let i = 0; i < n; i++) if (inDeg[i] === 0) q.push(i)
  const order = []
  const frames = [{ kind: 'init', msg: q.length ? `Nothing comes before ${q.join(', ')}, so ${q.length > 1 ? 'they are' : 'it is'} ready.` : 'Every node waits for another one, so none is ready.', q: q.slice(), order: [], indeg: inDeg.slice(), line: 2 }]
  while (q.length) {
    const u = q.shift()
    order.push(u)
    frames.push({ kind: 'take', u, msg: `Take ${u}: it is next in the order.`, q: q.slice(), order: order.slice(), indeg: inDeg.slice(), line: 6 })
    for (const v of adj[u]) {
      inDeg[v]--
      if (inDeg[v] === 0) q.push(v)
      frames.push({ kind: 'decr', u, v, msg: inDeg[v] ? `${v} no longer waits for ${u}, but for ${inDeg[v]} more.` : `${v} waited only for ${u}. Now it is ready.`, q: q.slice(), order: order.slice(), indeg: inDeg.slice(), line: inDeg[v] === 0 ? 10 : 8 })
    }
  }
  const hasCycle = order.length < n
  frames.push({ kind: 'done', msg: hasCycle ? `${n - order.length} nodes wait for each other in a loop, so no order exists.` : 'Every node has its place in the order.', order: order.slice(), indeg: inDeg.slice(), hasCycle, line: hasCycle ? 12 : 13 })
  return { frames, order, hasCycle }
}

// ─── DFS frames ────────────────────────
function dfsTopoFrames(n, edges) {
  const { adj } = buildAdj(n, edges)
  const state = new Array(n).fill(0)   // 0 = white, 1 = gray, 2 = black
  const finished = []
  const frames = []
  let hasCycle = false

  // Returns false as soon as a cycle turns up, like the code below.
  function dfs(u) {
    state[u] = 1
    frames.push({ kind: 'enter', u, msg: `Go to ${u} and follow its arrows.`, state: state.slice(), finished: finished.slice(), line: 11 })
    for (const v of adj[u]) {
      if (state[v] === 1) {
        hasCycle = true
        frames.push({ kind: 'back-edge', u, v, msg: `${u} leads back to ${v}, where we came from: a loop.`, state: state.slice(), finished: finished.slice(), line: 13 })
        return false
      }
      if (state[v] === 0 && !dfs(v)) return false
    }
    state[u] = 2
    finished.push(u)
    frames.push({ kind: 'finish', u, msg: `All that comes after ${u} is finished, so ${u} is too.`, state: state.slice(), finished: finished.slice(), line: 16 })
    return true
  }

  for (let i = 0; i < n; i++) {
    if (state[i] === 0 && !dfs(i)) break
  }
  const order = hasCycle ? [] : finished.slice().reverse()
  frames.push({ kind: 'done', msg: hasCycle ? 'There is a loop, so no order exists.' : 'Turn the list round: what was finished last comes first.', state: state.slice(), finished: finished.slice(), order, hasCycle, line: hasCycle ? 6 : 8 })
  return { frames, order, hasCycle }
}

// Beside a node, the first corner that no arrow of this node runs through.
const CORNERS = [-45, -135, 45, 135, 0, 180].map(d => (d * Math.PI) / 180)
function freeCorner(node, nodes, edges) {
  const lines = edges.filter(e => e.from === node.id || e.to === node.id).map(e => {
    const o = nodes[e.from === node.id ? e.to : e.from]
    return Math.atan2(o.y - node.y, o.x - node.x)
  })
  const room = a => Math.min(Math.PI, ...lines.map(l => Math.abs(Math.atan2(Math.sin(a - l), Math.cos(a - l)))))
  const best = CORNERS.find(a => room(a) > 0.55) ?? CORNERS.reduce((a, b) => (room(b) > room(a) ? b : a))
  return { x: node.x + 27 * Math.cos(best), y: node.y + 25 * Math.sin(best) }
}

function GraphSVG({ nodes, edges, frame, kahn }) {
  const big = useSideways(), phone = usePhone()
  const corners = useMemo(() => nodes.map(n => freeCorner(n, nodes, edges)), [nodes, edges])
  return (
    <svg viewBox={fitBox(nodes, phone ? 33 : 44)} className='h-auto max-h-[380px] w-full'>
      {edges.map((e, i) => {
        const a = nodes[e.from], b = nodes[e.to]
        const dx = b.x - a.x, dy = b.y - a.y
        const len = Math.hypot(dx, dy) || 1
        const nx = dx / len, ny = dy / len
        const t = 21
        const x2 = b.x - nx * t, y2 = b.y - ny * t
        const isBack = frame?.kind === 'back-edge' && frame.u === e.from && frame.v === e.to
        return (
          <line
            key={i}
            x1={a.x} y1={a.y} x2={x2} y2={y2}
            stroke={isBack ? 'var(--rose)' : 'var(--cell-line)'}
            strokeWidth={isBack ? 2.5 : 1.5}
            markerEnd='url(#arrow-topo)'
            opacity={0.85}
          />
        )
      })}
      <defs>
        <marker id='arrow-topo' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='6' markerHeight='6' orient='auto-start-reverse'>
          <path d='M 0 0 L 10 5 L 0 10 z' fill='rgb(var(--ink-2-c))' />
        </marker>
      </defs>
      {nodes.map(n => {
        const isCur = frame?.u === n.id
        // Kahn: colour by in-degree
        // DFS: colour by state
        let fill = 'var(--cell)', stroke = 'var(--cell-line)'
        if (kahn) {
          const deg = frame?.indeg?.[n.id] ?? 0
          if (frame?.order?.includes(n.id)) { fill = 'var(--good)'; stroke = 'var(--cat-eng)' }
          else if (deg === 0) { fill = 'var(--hot)'; stroke = 'var(--accent)' }
        } else {
          const s = frame?.state?.[n.id]
          if (s === 1) { fill = 'var(--mark)'; stroke = 'var(--cat-sim)' }
          else if (s === 2) { fill = 'var(--good)'; stroke = 'var(--cat-eng)' }
        }
        if (isCur) { fill = 'var(--accent)'; stroke = 'var(--cell-ink)' }
        return (
          <g key={n.id}>
            <circle cx={n.x} cy={n.y} r={19} fill={fill} stroke={stroke} strokeWidth={isCur ? 3 : 1.5} />
            <text
              x={n.x} y={n.y + (big ? 6 : 5)}
              textAnchor='middle' fontSize={big ? 17 : 15} fontFamily='var(--font-mono)'
              fill={isCur ? 'var(--accent-ink)' : 'var(--cell-ink)'}
            >
              {n.id}
            </text>
            {kahn && (
              <text x={corners[n.id].x} y={corners[n.id].y + (big ? 6 : 5)} textAnchor='middle' fontSize={big ? 17 : 14} fontWeight={600} fill='rgb(var(--accent-c))' fontFamily='var(--font-mono)'>
                {frame?.indeg?.[n.id] ?? 0}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

export default function TopologicalSort() {
  const [n, setN] = useState(7)
  const [extra, setExtra] = useState(3)
  const [seed, setSeed] = useState(2)
  const [addCycle, setAddCycle] = useState(false)

  const { nodes, edges } = useMemo(() => genDAG(n, extra, seed, addCycle), [n, extra, seed, addCycle])
  const kahn = useMemo(() => kahnFrames(n, edges), [n, edges])
  const dfs = useMemo(() => dfsTopoFrames(n, edges), [n, edges])

  const kEng = useStepEngine({ frames: kahn.frames, beside: Math.max(kahn.frames.length, dfs.frames.length) })
  const dEng = useStepEngine({ frames: dfs.frames, beside: Math.max(kahn.frames.length, dfs.frames.length) })

  useEffect(() => { kEng.reset(); dEng.reset() /* eslint-disable-next-line */ }, [n, edges])

  const kF = kahn.frames[kEng.i] || kahn.frames[0]
  const dF = dfs.frames[dEng.i] || dfs.frames[0]

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <Sides names={['Kahn', 'Depth first']}>
            <div className='topic-low topic-beside'>
              <Lane name='Kahn' step={kEng.i} of={kahn.frames.length} />
              <GraphSVG nodes={nodes} edges={edges} frame={kF} kahn={true} />
              <Row label='Ready' items={kF?.q} slots={n} tone='rose' />
              <Row label='Order' slots={n} items={kF?.order} tone='emerald' />
              <Now name='Kahn' of={kahn.frames} err={!!kF?.hasCycle}>{kF?.msg}</Now>
            </div>
            <div className='topic-low topic-beside'>
              <Lane name='Depth first' step={dEng.i} of={dfs.frames.length} />
              <GraphSVG nodes={nodes} edges={edges} frame={dF} kahn={false} />
              <Row label='Finished' slots={n} items={dF?.finished} tone='cyan' />
              <Row label='Order' slots={n} items={dF?.order} tone='emerald' />
              <Now name='Depth first' of={dfs.frames} err={dF?.kind === 'back-edge' || !!dF?.hasCycle}>{dF?.msg}</Now>
            </div>
          </Sides>
          <Legend>
            <Chip tone='amber'>current</Chip>
            <Chip tone='violet'>on the stack</Chip>
            <Chip tone='cyan'>finished</Chip>
            <Chip tone='rose'>closes a loop</Chip>
            <span>Small number: how many it still waits for</span>
          </Legend>
        </VizPanel>
        <ControlsPanel>
          <StepControls {...linkEngines(kEng, dEng)} />
          <Field label='Nodes'>
            <IntInput min={4} max={12} value={n} onChange={setN} />
          </Field>
          <Field label='Extra lines'>
            <IntInput min={0} max={15} value={extra} onChange={setExtra} />
          </Field>
          <SeedInput value={seed} onChange={setSeed} />
          <Toggle label='Add a loop' helper='Both must notice that no order exists.' value={addCycle} onChange={setAddCycle} />
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A topological sort of a directed acyclic graph orders the
          nodes so every edge points forward. Any DAG has at least one
          such ordering (usually many); a cyclic graph has none.
        </p>
        <p>
          <b>Kahn's algorithm</b> repeatedly plucks any node with
          in-degree 0 and decrements its neighbours. Beautifully simple
          and inherently BFS-like — but crucially: if we run out of
          zero-indegree nodes before we've placed all <TeX tex='n' />{' '}
          of them, the graph has a cycle.
        </p>
        <p>
          <b>DFS</b> topological sort colours nodes WHITE → GRAY (in the
          stack) → BLACK (finished). When DFS finishes with a node, push
          it onto a list; the reverse of that list is a valid ordering.
          If we ever see a GRAY neighbour, that's a back edge — a cycle.
        </p>
        <p>Both run in <TeX tex='O(V + E)' />.</p>
      </ExplanationBlock>

      <MultiLangCode title="Kahn's algorithm (BFS on in-degree)" code={TOPO_CODE.kahn} samples={KAHN_SAMPLES} activeLines={{ pseudo: kF.line }} />
      <MultiLangCode title='DFS post-order topological sort' code={TOPO_CODE.dfs} samples={DFS_TOPO_SAMPLES} activeLines={{ pseudo: dF.line }} />

      <ComplexityTable rows={[
        { op: "Kahn's algorithm", best: 'O(V+E)', avg: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)' },
        { op: 'DFS post-order',   best: 'O(V+E)', avg: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)' },
        { op: 'Cycle detection (via either)', best: 'O(V+E)', avg: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)' },
        { op: 'All linear extensions',        best: 'O(V!)',  avg: 'O(V!)',  worst: 'O(V!)',  space: 'O(V)' },
      ]} />

      <RealWorldCard>
        <p>
          Build systems (Make, Bazel, Turborepo) topologically sort
          tasks so every dependency finishes before its dependants.
          Package managers (npm, pip) resolve install order the same
          way. Course-prerequisite planners, spreadsheet cell
          recomputation, and scheduler pipelines all rely on it.
        </p>
        <p>
          When any of the above throws "cyclic dependency detected",
          that's almost always Kahn's failure mode (indegree never
          hits 0) or DFS's failure mode (back edge to a GRAY node).
        </p>
      </RealWorldCard>
    </>
  )
}
