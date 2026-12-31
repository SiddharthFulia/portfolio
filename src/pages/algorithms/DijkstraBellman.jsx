// Dijkstra vs Bellman–Ford — same graph, side by side.
//
// Dijkstra uses a priority queue and greedily extracts the smallest
// tentative distance; only works on non-negative edges. If you toggle
// the "allow negative edges" switch, Dijkstra will happily return a
// wrong answer — we call that out explicitly so users see the failure.
//
// Bellman–Ford relaxes every edge V-1 times, so it always converges
// on a negative-cycle-free graph. On the V-th pass, if anything is
// still relaxable, we've found a negative cycle.

import { useEffect, useMemo, useState } from 'react'
import {
  ExplanationBlock, Sides, TeX, VisualiserSection, VizPanel, ControlsPanel, StepControls,
  useStepEngine, linkEngines, Field, Toggle, Now, Lane, MultiLangCode, ComplexityTable,
  RealWorldCard, IntInput, SeedInput, TONE, fitBox, useSideways,
} from '../../components/algorithms'
import { CODE as SP_CODE, DIJKSTRA_SAMPLES, BELLMAN_SAMPLES } from './code/DijkstraBellman'

function mulberry32(seed) {
  let a = (seed | 0) || 1
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const INF = 1e9

// ─── Graph ────────────────────────────────────
function genGraph(n, extra, seed, allowNeg) {
  const rng = mulberry32(seed)
  const nodes = Array.from({ length: n }, (_, i) => {
    const angle = (i / n) * 2 * Math.PI - Math.PI / 2
    return { id: i, x: 200 + 130 * Math.cos(angle), y: 160 + 110 * Math.sin(angle) }
  })
  const edges = []
  const seen = new Set()
  const addEdge = (u, v, w) => {
    if (u === v) return
    const key = `${u}-${v}`
    if (seen.has(key)) return
    seen.add(key)
    edges.push({ from: u, to: v, w })
  }
  // Spanning path so graph is connected
  const perm = Array.from({ length: n }, (_, i) => i)
  for (let i = perm.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[perm[i], perm[j]] = [perm[j], perm[i]]
  }
  for (let i = 1; i < n; i++) {
    const w = Math.floor(rng() * 6) + 1
    addEdge(perm[i - 1], perm[i], w)
  }
  // Extra edges
  let added = 0
  let guard = 0
  while (added < extra && guard++ < 200) {
    const u = Math.floor(rng() * n)
    const v = Math.floor(rng() * n)
    let w = Math.floor(rng() * 8) + 1
    if (allowNeg && rng() < 0.35) w = -(Math.floor(rng() * 4) + 1)
    if (u !== v && !seen.has(`${u}-${v}`)) { addEdge(u, v, w); added++ }
  }
  return { nodes, edges }
}

// ─── Adjacency ────────────────────────────────
function buildAdj(n, edges) {
  const adj = Array.from({ length: n }, () => [])
  for (const e of edges) adj[e.from].push({ to: e.to, w: e.w, edgeIdx: edges.indexOf(e) })
  return adj
}

// ─── Dijkstra frames ──────────────────────────
// `line` is the 0-indexed pseudocode line each frame shows.
function dijkstraFrames(n, edges, start) {
  const adj = buildAdj(n, edges)
  const dist = new Array(n).fill(INF); dist[start] = 0
  const parent = new Array(n).fill(-1)
  const visited = new Set()
  const heap = [{ id: start, key: 0 }]
  const frames = []
  while (heap.length) {
    heap.sort((a, b) => a.key - b.key)
    const { id: u } = heap.shift()
    if (visited.has(u)) continue
    visited.add(u)
    frames.push({ kind: 'extract', u, msg: u === start ? `Begin at ${u}. The way to itself is 0 long.` : `${u} is the nearest one left. Its way of ${dist[u]} is final.`, dist: dist.slice(), parent: parent.slice(), visited: new Set(visited), line: 6 })
    for (const { to: v, w } of adj[u]) {
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w
        parent[v] = u
        heap.push({ id: v, key: dist[v] })
        frames.push({ kind: 'relax', u, v, msg: `The way to ${v} is shorter by way of ${u}: ${dist[v]}.`, dist: dist.slice(), parent: parent.slice(), visited: new Set(visited), line: 10 })
      }
    }
  }
  frames.push({ kind: 'done', msg: 'No node is left: every way is the shortest.', dist: dist.slice(), parent: parent.slice(), visited: new Set(visited), line: 12 })
  return { frames, dist }
}

// ─── Bellman–Ford frames ─────────────────────
function bellmanFordFrames(n, edges, start) {
  const dist = new Array(n).fill(INF); dist[start] = 0
  const parent = new Array(n).fill(-1)
  const frames = [{ kind: 'init', msg: `Begin at ${start}. No other way is known yet.`, dist: dist.slice(), parent: parent.slice(), line: 2, iter: 0 }]
  for (let iter = 0; iter < n - 1; iter++) {
    let changed = false
    for (const e of edges) {
      if (dist[e.from] < INF && dist[e.from] + e.w < dist[e.to]) {
        dist[e.to] = dist[e.from] + e.w
        parent[e.to] = e.from
        changed = true
        frames.push({ kind: 'relax', iter, msg: `Round ${iter + 1}: the way to ${e.to} is shorter by way of ${e.from}: ${dist[e.to]}.`, u: e.from, v: e.to, w: e.w, dist: dist.slice(), parent: parent.slice(), line: 6 })
      }
    }
    frames.push({ kind: 'iter-end', msg: changed ? `Round ${iter + 1} is over. It made ways shorter, so go on.` : `Round ${iter + 1} changed nothing, so that was the last one.`, iter, changed, dist: dist.slice(), parent: parent.slice(), line: 3 })
    if (!changed) break
  }
  // Detect negative cycle
  let negCycle = null
  for (const e of edges) {
    if (dist[e.from] < INF && dist[e.from] + e.w < dist[e.to]) {
      negCycle = { u: e.from, v: e.to }; break
    }
  }
  frames.push({ kind: 'done', msg: negCycle ? 'A loop gets cheaper every round: there is no shortest way.' : 'Every way is the shortest.', dist: dist.slice(), parent: parent.slice(), line: negCycle ? 10 : 11, negCycle })
  return { frames, dist, negCycle }
}

// The shortest way known so far, node by node.
function Distances({ dist }) {
  return (
    <ul className='mt-4 flex flex-wrap gap-1' aria-label='Distance from the start'>
      {dist.map((d, i) => (
        <li key={i} className='min-w-[42px] flex-1 rounded-lg bg-ink-1/[0.05] py-1.5 text-center'>
          <span className='block text-sm text-ink-2'>{i}</span>
          <span className={`block font-mono text-base font-medium ${d >= INF ? 'text-ink-3' : TONE.emerald}`}>{d >= INF ? '∞' : d}</span>
        </li>
      ))}
    </ul>
  )
}

function GraphSVG({ nodes, edges, frame, tone = 'amber' }) {
  const big = useSideways(), r = big ? 25 : 21
  const isVisited = (id) => frame?.visited?.has(id)
  const toneColor = tone === 'amber' ? 'var(--accent)' : 'var(--cat-eng)'
  const rimColor = tone === 'amber' ? 'var(--accent)' : 'var(--cat-eng)'
  return (
    <svg viewBox={fitBox(nodes)} className='h-auto max-h-[380px] w-full'>
      {/* edges */}
      {edges.map((e, i) => {
        const a = nodes[e.from], b = nodes[e.to]
        const dx = b.x - a.x, dy = b.y - a.y
        const len = Math.hypot(dx, dy) || 1
        const nx = dx / len, ny = dy / len
        const t = r + 2
        const x2 = b.x - nx * t, y2 = b.y - ny * t
        const isInTree = frame?.parent?.[e.to] === e.from
        const isCur = frame?.u === e.from && frame?.v === e.to
        const negFlag = e.w < 0
        // With an edge each way, slide the two labels apart.
        const paired = edges.some(o => o.from === e.to && o.to === e.from)
        const at = paired ? 0.32 : 0.5
        const lx = a.x + dx * at, ly = a.y + dy * at
        return (
          <g key={i}>
            <line
              x1={a.x} y1={a.y} x2={x2} y2={y2}
              stroke={isCur ? 'var(--rose)' : isInTree ? toneColor : negFlag ? 'var(--rose)' : 'var(--edge)'}
              strokeWidth={isCur ? 2.4 : isInTree ? 2 : 1}
              opacity={isCur ? 1 : 0.9}
              markerEnd='url(#arrow)'
            />
            <rect
              x={lx - (big ? 14 : 10)}
              y={ly - (big ? 10 : 8)}
              width={big ? 28 : 20} height={big ? 20 : 16} rx={6}
              fill='rgb(var(--surface-1-c))'
            />
            <text
              x={lx}
              y={ly + (big ? 5.5 : 4)}
              textAnchor='middle' fontSize={big ? 16 : 11} fontFamily='var(--font-mono)'
              fill={negFlag ? 'var(--rose)' : 'var(--cell-ink)'}
            >
              {e.w}
            </text>
          </g>
        )
      })}
      <defs>
        <marker id='arrow' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='6' markerHeight='6' orient='auto-start-reverse'>
          <path d='M 0 0 L 10 5 L 0 10 z' fill='var(--cell-line)' />
        </marker>
      </defs>
      {/* nodes */}
      {nodes.map(n => {
        const isLit = frame?.u === n.id || frame?.v === n.id
        return (
        <g key={n.id}>
          <circle
            cx={n.x} cy={n.y} r={r}
            fill={isLit ? (tone === 'amber' ? 'var(--hot)' : 'var(--cool)') : isVisited(n.id) ? 'var(--good)' : 'var(--cell)'}
            stroke={frame?.u === n.id ? rimColor : isVisited(n.id) ? toneColor : 'var(--cell-line)'}
            strokeWidth={frame?.u === n.id ? 3 : 1.5}
          />
          <text
            x={n.x} y={n.y - (big ? 5 : 6)}
            textAnchor='middle' fontSize={big ? 16 : 11} fontFamily='var(--font-mono)'
            fill='var(--cell-ink)'
          >
            {n.id}
          </text>
          <text
            x={n.x} y={n.y + (big ? 13 : 10)}
            textAnchor='middle' fontSize={big ? 17 : 15} fontWeight={600} fontFamily='var(--font-mono)'
            fill='var(--cell-ink)'
          >
            {(frame?.dist?.[n.id] ?? INF) >= INF ? '∞' : frame.dist[n.id]}
          </text>
        </g>
        )
      })}
    </svg>
  )
}

export default function DijkstraBellman() {
  const [n, setN] = useState(6)
  const [extra, setExtra] = useState(3)
  const [seed, setSeed] = useState(4)
  const [allowNeg, setAllowNeg] = useState(false)
  const [pickedStart, setStart] = useState(0)
  const start = pickedStart < n ? pickedStart : 0

  const { nodes, edges } = useMemo(() => genGraph(n, extra, seed, allowNeg), [n, extra, seed, allowNeg])

  const dj = useMemo(() => dijkstraFrames(n, edges, start), [n, edges, start])
  const bf = useMemo(() => bellmanFordFrames(n, edges, start), [n, edges, start])

  const djEng = useStepEngine({ frames: dj.frames, beside: Math.max(dj.frames.length, bf.frames.length) })
  const bfEng = useStepEngine({ frames: bf.frames, beside: Math.max(dj.frames.length, bf.frames.length) })

  useEffect(() => { djEng.reset(); bfEng.reset() /* eslint-disable-next-line */ }, [n, edges, start])

  const djF = dj.frames[djEng.i] || dj.frames[0]
  const bfF = bf.frames[bfEng.i] || bf.frames[0]

  const disagreement = allowNeg && djEng.atEnd && bfEng.atEnd
    ? dj.dist.some((d, i) => (d !== bf.dist[i]) && d < INF && bf.dist[i] < INF)
    : false

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <Sides names={['Dijkstra', 'Bellman–Ford']}>
            <div>
              <Lane name='Dijkstra' step={djEng.i} of={dj.frames.length} />
              <GraphSVG nodes={nodes} edges={edges} frame={djF} tone='amber' />
              <Distances dist={djF.dist} />
              <Now name='Dijkstra' of={dj.frames} err={!!disagreement}>{disagreement ? 'Wrong here: a negative weight came too late.' : djF.msg}</Now>
            </div>
            <div>
              <Lane name='Bellman–Ford' step={bfEng.i} of={bf.frames.length} />
              <GraphSVG nodes={nodes} edges={edges} frame={bfF} tone='cyan' />
              <Distances dist={bfF.dist} />
              <Now name='Bellman–Ford' of={bf.frames} err={!!bfF.negCycle}>{bfF.msg}</Now>
            </div>
          </Sides>
        </VizPanel>
        <ControlsPanel>
          <StepControls {...linkEngines(djEng, bfEng)} />
          <Field label='Nodes'>
            <IntInput min={4} max={10} value={n} onChange={setN} />
          </Field>
          <Field label='Extra lines'>
            <IntInput min={0} max={12} value={extra} onChange={setExtra} />
          </Field>
          <SeedInput value={seed} onChange={setSeed} />
          <Field label='Start node'>
            <IntInput min={0} max={n - 1} value={start} onChange={setStart} />
          </Field>
          <Toggle label='Negative weights' helper='Dijkstra then gives wrong answers.' value={allowNeg} onChange={setAllowNeg} />
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          Both algorithms compute single-source shortest paths, but with
          different trade-offs.
        </p>
        <p>
          <b>Dijkstra</b> maintains a priority queue and always extracts
          the vertex with the smallest tentative distance. That greedy
          extraction only works when edges are non-negative — otherwise
          a later relaxation could improve a supposedly-settled node.
          Runtime: <TeX tex='O((V + E) \log V)' /> with a binary heap.
        </p>
        <p>
          <b>Bellman–Ford</b> relaxes every edge <TeX tex='V - 1' />{' '}
          times, no priority queue needed. It handles negative edges
          natively and can detect a <b>negative cycle</b> by trying one
          more relaxation pass — if anything still improves,
          you've found one. Runtime: <TeX tex='O(V \cdot E)' />.
        </p>
        <p>
          Switch on "Negative weights" and watch what happens: Dijkstra
          confidently returns wrong distances, while Bellman–Ford keeps
          working (or flags a negative cycle if one exists).
        </p>
        <p>
          The drawing settles each node once, as the textbook proof does.
          The Dijkstra code below only skips stale heap entries, so it
          re-opens a node when a negative edge improves it: the answer can
          still come out right, but the speed guarantee is gone, and on a
          negative cycle it never stops.
        </p>
      </ExplanationBlock>

      <MultiLangCode title='Dijkstra (priority queue)' code={SP_CODE.dijkstra} samples={DIJKSTRA_SAMPLES} activeLines={{ pseudo: djF.line }} />
      <MultiLangCode title='Bellman–Ford (with negative-cycle detection)' code={SP_CODE.bellman} samples={BELLMAN_SAMPLES} activeLines={{ pseudo: bfF.line }} />

      <ComplexityTable rows={[
        { op: 'Dijkstra (binary heap)', best: 'O((V+E) \\log V)', avg: 'O((V+E) \\log V)', worst: 'O((V+E) \\log V)', space: 'O(V+E)' },
        { op: 'Dijkstra (Fibonacci heap)', best: 'O(V \\log V + E)', avg: 'O(V \\log V + E)', worst: 'O(V \\log V + E)', space: 'O(V+E)' },
        { op: 'Bellman–Ford',            best: 'O(V+E)',          avg: 'O(VE)',            worst: 'O(VE)',            space: 'O(V+E)' },
        { op: 'SPFA (Bellman variant)',  best: 'O(V+E)',          avg: 'O(kE)',            worst: 'O(VE)',            space: 'O(V+E)' },
      ]} />

      <RealWorldCard>
        <p>
          Dijkstra powers virtually every routing engine you touch:
          Google Maps, OSRM, Uber's dispatch. Real deployments use
          contraction hierarchies or A* on top for speed, but Dijkstra
          is the correctness reference.
        </p>
        <p>
          Bellman–Ford is the algorithm behind distance-vector routing
          (RIP), currency arbitrage detection (negative cycle == free
          money), and any graph problem with negative "costs" (rewards,
          discounts).
        </p>
      </RealWorldCard>
    </>
  )
}
