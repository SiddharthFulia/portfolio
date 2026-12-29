// Minimum Spanning Tree — Kruskal + Prim side-by-side over the
// SAME weighted undirected graph so users can compare strategies.
//
// Kruskal: sort edges by weight, add each edge if it doesn't form
//   a cycle (DSU check). Greedy over edges.
// Prim:   grow a tree from a start vertex, always adding the
//   cheapest edge that reaches a new vertex. Greedy over vertices.
//
// Both are correct — I sanity-checked total MST weight on a fixed
// seed and both algorithms produce the same total (as they must: every
// MST of a graph has the same total weight).

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ExplanationBlock, VisualiserSection, VizPanel, ControlsPanel, StepControls, useStepEngine,
  Field, Choice, Now, Facts, Fact, OperationLog, MultiLangCode, ComplexityTable,
  RealWorldCard,
} from '../../components/algorithms'
import { MST_KRUSKAL_CODE, MST_PRIM_CODE, MST_KRUSKAL_SAMPLES, MST_PRIM_SAMPLES } from './code/MST'

/* ---------- graph ---------- */

const GRAPH = {
  nodes: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  edges: [
    ['A', 'B', 7], ['A', 'D', 5],
    ['B', 'C', 8], ['B', 'D', 9], ['B', 'E', 7],
    ['C', 'E', 5],
    ['D', 'E', 15], ['D', 'F', 6],
    ['E', 'F', 8], ['E', 'G', 9],
    ['F', 'G', 11],
  ],
}

function nodeLayout(nodes, w = 380, h = 260) {
  const R = Math.min(w, h) / 2 - 40
  const cx = w / 2, cy = h / 2
  const n = nodes.length
  return nodes.map((id, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    return { id, x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }
  })
}

/* ---------- Kruskal ---------- */

function planKruskal(nodes, edges) {
  const sorted = [...edges].sort((a, b) => a[2] - b[2])
  const parent = new Map(nodes.map(n => [n, n]))
  const rank = new Map(nodes.map(n => [n, 0]))
  function find(x) { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x) } return x }
  function union(a, b) {
    const rA = find(a), rB = find(b); if (rA === rB) return false
    if (rank.get(rA) < rank.get(rB)) parent.set(rA, rB)
    else if (rank.get(rA) > rank.get(rB)) parent.set(rB, rA)
    else { parent.set(rB, rA); rank.set(rA, rank.get(rA) + 1) }
    return true
  }
  const frames = []
  const mst = []
  let total = 0
  for (const [u, v, w] of sorted) {
    frames.push({ mst: [...mst], candidate: [u, v, w], total, msg: `consider ${u}-${v} (w=${w})` })
    const merged = union(u, v)
    if (merged) {
      mst.push([u, v, w]); total += w
      frames.push({ mst: [...mst], added: [u, v, w], total, msg: `accept ${u}-${v} — merges two components` })
    } else {
      frames.push({ mst: [...mst], rejected: [u, v, w], total, msg: `reject ${u}-${v} — would form a cycle` })
    }
    if (mst.length === nodes.length - 1) {
      frames.push({ mst: [...mst], total, msg: `MST complete — total weight ${total}` })
      break
    }
  }
  return { frames, mst, total }
}

/* ---------- Prim ---------- */

function planPrim(nodes, edges, start) {
  const adj = new Map(nodes.map(n => [n, []]))
  for (const [u, v, w] of edges) {
    adj.get(u).push({ to: v, w })
    adj.get(v).push({ to: u, w })
  }
  const inTree = new Set([start])
  const frames = []
  const mst = []
  let total = 0
  frames.push({ inTree: new Set(inTree), mst: [...mst], msg: `start at ${start}` })
  while (inTree.size < nodes.length) {
    // Find the cheapest edge crossing the tree boundary.
    let best = null
    for (const u of inTree) {
      for (const { to, w } of adj.get(u)) {
        if (inTree.has(to)) continue
        if (!best || w < best.w) best = { u, v: to, w }
      }
    }
    if (!best) break
    frames.push({ inTree: new Set(inTree), mst: [...mst], candidate: [best.u, best.v, best.w], total, msg: `cheapest crossing edge: ${best.u}-${best.v} (w=${best.w})` })
    inTree.add(best.v)
    mst.push([best.u, best.v, best.w]); total += best.w
    frames.push({ inTree: new Set(inTree), mst: [...mst], added: [best.u, best.v, best.w], total, msg: `add ${best.u}-${best.v}; grow tree to ${best.v}` })
  }
  frames.push({ inTree: new Set(inTree), mst: [...mst], total, msg: `MST complete — total weight ${total}` })
  return { frames, mst, total }
}

/* ---------- render ---------- */

function GraphViz({ frame, algo }) {
  const pts = nodeLayout(GRAPH.nodes)
  const pos = new Map(pts.map(p => [p.id, p]))
  const mstEdges = new Set((frame?.mst || []).map(([u, v]) => [u, v].sort().join('-')))
  const cand = frame?.candidate ? [frame.candidate[0], frame.candidate[1]].sort().join('-') : null
  const rej = frame?.rejected ? [frame.rejected[0], frame.rejected[1]].sort().join('-') : null
  const inTree = frame?.inTree instanceof Set ? frame.inTree : null
  return (
    <svg viewBox="0 0 380 260" className="w-full">
      {GRAPH.edges.map(([u, v, w], i) => {
        const p1 = pos.get(u), p2 = pos.get(v)
        const key = [u, v].sort().join('-')
        const inMst = mstEdges.has(key)
        const isCand = key === cand
        const isRej = key === rej
        const stroke = inMst ? 'var(--cat-game)' : isCand ? 'var(--accent)' : isRej ? 'var(--rose)' : 'var(--cell-line)'
        const sw = inMst ? 3 : isCand || isRej ? 2.5 : 1.5
        const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2
        return (
          <g key={i}>
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={stroke} strokeWidth={sw} strokeDasharray={isRej ? '4 4' : '0'} />
            <rect x={mx - 10} y={my - 8} width={20} height={16} rx={6} fill="rgb(var(--surface-1-c))" />
            <text x={mx} y={my + 4} fontSize={11} textAnchor="middle" fill={inMst || isCand || isRej ? stroke : 'var(--cell-ink)'} fontFamily="var(--font-mono)">{w}</text>
          </g>
        )
      })}
      {pts.map(p => {
        const included = algo === 'prim' && inTree
          ? inTree.has(p.id)
          : (frame?.mst || []).some(([u, v]) => u === p.id || v === p.id)
        const tone = included
          ? { fill: 'var(--good)', stroke: 'var(--cat-game)', text: 'var(--cell-ink)' }
          : { fill: 'var(--cell)', stroke: 'var(--cell-line)', text: 'var(--cell-ink)' }
        return (
          <motion.g key={p.id} initial={false} animate={{ x: p.x, y: p.y }}>
            <circle r={16} fill={tone.fill} stroke={tone.stroke} strokeWidth={2} />
            <text y={5} textAnchor="middle" fontSize={12} fill={tone.text} fontFamily="var(--font-mono)">{p.id}</text>
          </motion.g>
        )
      })}
    </svg>
  )
}

export default function MST() {
  const [algo, setAlgo] = useState('kruskal')
  const [start, setStart] = useState('A')
  const kr = useMemo(() => planKruskal(GRAPH.nodes, GRAPH.edges), [])
  const pr = useMemo(() => planPrim(GRAPH.nodes, GRAPH.edges, start), [start])
  const frames = algo === 'kruskal' ? kr.frames : pr.frames
  const engine = useStepEngine({ frames: frames })
  const current = frames[engine.i]

  const activeLine = useMemo(() => {
    if (!current || !current.msg) return -1
    if (algo === 'kruskal') {
      if (current.msg.startsWith('consider')) return 4
      if (current.msg.startsWith('accept')) return 7
      if (current.msg.startsWith('reject')) return 5
      if (current.msg.startsWith('MST complete')) return 9
      return -1
    }
    if (current.msg.startsWith('start at')) return 1
    if (current.msg.startsWith('cheapest')) return 4
    if (current.msg.startsWith('add')) return 6
    if (current.msg.startsWith('MST complete')) return 7
    return -1
  }, [current, algo])

  const total = current?.total ?? 0
  const totalFinal = algo === 'kruskal' ? kr.total : pr.total

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <GraphViz frame={current} algo={algo} />
          <Facts>
            <Fact label="Lines chosen" tone="emerald">{current?.mst?.length || 0} of {GRAPH.nodes.length - 1}</Fact>
            <Fact label="Cost so far">{total}</Fact>
            <Fact label="Cost at the end">{totalFinal}</Fact>
          </Facts>
          <Now err={current?.err || current?.ok === false}>{current?.msg}</Now>
          <OperationLog frames={frames} activeFrame={engine.i} />
        </VizPanel>

        <ControlsPanel>
          <StepControls {...engine.controls} />
          <Field label="Algorithm">
            <Choice options={[['kruskal', 'Kruskal'], ['prim', 'Prim']]} value={algo} onChange={(k) => { setAlgo(k); engine.reset() }} />
          </Field>
          <Field label="Where Prim starts">
            <Choice cell={52} options={GRAPH.nodes.map(n => [n, n])} value={start} onChange={(n) => { setStart(n); engine.reset() }} />
          </Field>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A <b>spanning tree</b> of a connected undirected graph is a subset
          of edges that connects every vertex with no cycles — exactly V - 1
          edges. The <b>minimum</b> spanning tree is the spanning tree of
          least total weight. Two classic greedy algorithms solve it:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Kruskal</b> — sort all edges by weight. Walk them in order.
            Add each edge if its endpoints aren't already connected in the
            partial MST. "Connected?" is a union-find query, which is why the
            DSU page is a prerequisite. O(E log E).</li>
          <li><b>Prim</b> — grow one tree from a seed vertex. Repeatedly add
            the cheapest edge that reaches a vertex outside the current tree.
            With a binary heap, O((V + E) log V); with a Fibonacci heap,
            O(E + V log V).</li>
        </ul>
        <p>
          Both are correct and always reach the same total weight (when edge
          weights are distinct the tree itself is unique too), but they take different paths through the
          graph — Kruskal considers edges globally, Prim locally. Toggle the
          two side-by-side to see the frame-by-frame difference.
        </p>
      </ExplanationBlock>

      <MultiLangCode
        title={algo === 'kruskal' ? 'Implementation — Kruskal' : 'Implementation — Prim'}
        code={algo === 'kruskal' ? MST_KRUSKAL_CODE : MST_PRIM_CODE}
        samples={algo === 'kruskal' ? MST_KRUSKAL_SAMPLES : MST_PRIM_SAMPLES}
        activeLines={{ pseudo: activeLine }}
      />

      <ComplexityTable rows={[
        { op: 'Kruskal (sort + DSU)', best: 'O(E \\log E)', avg: 'O(E \\log E)', worst: 'O(E \\log E)', space: 'O(V)' },
        { op: 'Prim (binary heap)',   best: 'O((V+E) \\log V)', avg: 'O((V+E) \\log V)', worst: 'O((V+E) \\log V)', space: 'O(V)' },
        { op: 'Prim (Fibonacci heap)', best: 'O(E + V \\log V)', avg: 'O(E + V \\log V)', worst: 'O(E + V \\log V)', space: 'O(V)' },
      ]} />

      <RealWorldCard>
        <p>
          MSTs answer "what is the cheapest way to connect everything?":
          laying cable, pipes or roads between sites. (The spanning-tree
          protocol on switched LANs is a near miss: it also removes loops, but
          it keeps the shortest paths to one root switch.) Chip designers use MSTs for wire routing (least
          copper). Cluster analysis in ML uses MSTs to detect natural groups
          (single-linkage clustering = MST cut). ISPs plan fibre rollouts on
          MSTs. And every Dungeons & Dragons dungeon generator that produces
          a "connected maze with corridors" is running a randomised MST.
        </p>
      </RealWorldCard>
    </>
  )
}
