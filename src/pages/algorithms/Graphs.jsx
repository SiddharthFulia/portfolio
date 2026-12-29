// Graphs — adjacency list vs adjacency matrix side-by-side.
// Interactive:
//   - Add / remove nodes and edges live
//   - Toggle directed / weighted
//   - Both representations update together so you see the same graph
//     from two angles.
//
// Layout: nodes are placed on a circle for stability. Edges are drawn
// as straight lines; a directed pair a→b and b→a is drawn side by side.

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ExplanationBlock, VisualiserSection, VizPanel, ControlsPanel, Field, TextInput, Choice,
  FormNote, Facts, Fact, MultiLangCode, ComplexityTable, RealWorldCard, readInt,
} from '../../components/algorithms'
import { Button } from '../../components/ui'
import { GRAPH_CODE, GRAPH_SAMPLES } from './code/Graphs'

const INITIAL = {
  nodes: ['A', 'B', 'C', 'D', 'E'],
  edges: [
    ['A', 'B', 4], ['A', 'C', 2], ['B', 'C', 5],
    ['B', 'D', 10], ['C', 'D', 3], ['D', 'E', 7],
  ],
}

const MAX_NODES = 12
const NODE_R = 18

function nodeLayout(nodes, w = 340, h = 260) {
  const R = Math.min(w, h) / 2 - 34
  const cx = w / 2, cy = h / 2
  const n = nodes.length
  return nodes.map((id, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    return { id, x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }
  })
}

function AdjacencyList({ nodes, edges, directed, weighted }) {
  const map = new Map(nodes.map(n => [n, []]))
  for (const [u, v, w] of edges) {
    map.get(u)?.push({ to: v, w })
    if (!directed) map.get(v)?.push({ to: u, w })
  }
  return (
    <div className="space-y-1.5">
      {nodes.map(n => (
        <div key={n} className="flex items-start gap-3 font-mono text-base leading-8">
          <span className="text-accent w-6">{n}</span>
          <span className="text-ink-3">→</span>
          <span className="text-ink-1 flex-1">
            {map.get(n).length === 0
              ? <span className="text-ink-2">nobody</span>
              : map.get(n).map((e, i) => (
                <span key={i} className="mb-1 mr-1 inline-block rounded-lg bg-[var(--cell)] px-2">
                  {e.to}{weighted ? `(${e.w})` : ''}
                </span>
              ))}
          </span>
        </div>
      ))}
    </div>
  )
}

function AdjacencyMatrix({ nodes, edges, directed, weighted }) {
  const idx = new Map(nodes.map((n, i) => [n, i]))
  const n = nodes.length
  const M = Array.from({ length: n }, () => Array(n).fill(null))
  for (const [u, v, w] of edges) {
    const i = idx.get(u), j = idx.get(v)
    const val = weighted ? w : 1
    M[i][j] = val
    if (!directed) M[j][i] = val
  }
  return (
    <div className="max-w-full overflow-auto">
      <table className="cell-table !mx-0">
        <thead>
          <tr>
            <th />
            {nodes.map(x => <th key={x} className="!text-accent">{x}</th>)}
          </tr>
        </thead>
        <tbody>
          {nodes.map((row, i) => (
            <tr key={row}>
              <th className="!text-accent">{row}</th>
              {nodes.map((_, j) => (
                <td
                  key={j}
                  className={`cell ${M[i][j] !== null ? 'cell-good' : 'cell-off'}`}
                >
                  {M[i][j]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function GraphCanvas({ nodes, edges, directed, weighted }) {
  const pts = nodeLayout(nodes)
  const posById = new Map(pts.map(p => [p.id, p]))
  return (
    <svg viewBox="0 0 340 260" className="mx-auto w-full max-w-[560px]">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
        </marker>
      </defs>
      {edges.map(([u, v, w], i) => {
        const p1 = posById.get(u), p2 = posById.get(v)
        if (!p1 || !p2) return null
        // Stop at the node's rim so the arrowhead is not hidden under it,
        // and shift each half of an a→b / b→a pair to its own side.
        const len = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1
        const dx = (p2.x - p1.x) / len, dy = (p2.y - p1.y) / len
        const paired = directed && edges.some(([a, b]) => a === v && b === u)
        const off = paired ? 7 : 0
        const trim = Math.sqrt(NODE_R ** 2 - off ** 2) + 1
        const x1 = p1.x + dx * trim - dy * off, y1 = p1.y + dy * trim + dx * off
        const x2 = p2.x - dx * trim - dy * off, y2 = p2.y - dy * trim + dx * off
        const t = paired ? 0.35 : 0.5
        const mx = x1 + (x2 - x1) * t, my = y1 + (y2 - y1) * t
        return (
          <g key={i}>
            <motion.line
              initial={false}
              animate={{ x1, y1, x2, y2 }}
              stroke="var(--edge)"
              strokeWidth={2}
              markerEnd={directed ? 'url(#arrow)' : undefined}
            />
            {weighted && (
              <g>
                <rect x={mx - 11} y={my - 8} width={22} height={16} rx={6} fill="rgb(var(--surface-1-c))" />
                <text x={mx} y={my + 4} fontSize={11} textAnchor="middle" fill="var(--accent)" fontFamily="var(--font-mono)">{w}</text>
              </g>
            )}
          </g>
        )
      })}
      {pts.map(p => (
        <motion.g key={p.id} initial={false} animate={{ x: p.x, y: p.y }}>
          <circle r={NODE_R} fill="var(--cell)" stroke="var(--accent)" strokeWidth={2} />
          <text y={5} textAnchor="middle" fontSize={13} fill="var(--cell-ink)" fontFamily="var(--font-mono)">{p.id}</text>
        </motion.g>
      ))}
    </svg>
  )
}

export default function Graphs() {
  const [nodes, setNodes] = useState(INITIAL.nodes)
  const [edges, setEdges] = useState(INITIAL.edges)
  const [directed, setDirected] = useState(false)
  const [weighted, setWeighted] = useState(true)

  const [newNode, setNewNode] = useState('F')
  const [edgeU, setEdgeU] = useState('A')
  const [edgeV, setEdgeV] = useState('E')
  const [edgeW, setEdgeW] = useState('6')

  const [note, setNote] = useState('')

  const clean = (s) => String(s).trim().toUpperCase()
  // Undirected a–b and b–a are the same edge.
  const sameEdge = (e, u, v, dir = directed) =>
    (e[0] === u && e[1] === v) || (!dir && e[0] === v && e[1] === u)

  const addNode = () => {
    const nn = clean(newNode)
    if (!nn) return setNote('Type a node name first.')
    if (nodes.includes(nn)) return setNote(`Node ${nn} already exists.`)
    if (nodes.length >= MAX_NODES) return setNote(`The drawing holds up to ${MAX_NODES} nodes.`)
    setNodes([...nodes, nn]); setNote('')
  }
  const removeNode = () => {
    const nn = clean(newNode)
    if (!nodes.includes(nn)) return setNote(nn ? `There is no node ${nn}.` : 'Type a node name first.')
    setNodes(nodes.filter(x => x !== nn))
    setEdges(edges.filter(([u, v]) => u !== nn && v !== nn)); setNote('')
  }
  const addEdge = () => {
    const u = clean(edgeU), v = clean(edgeV)
    const w = readInt(edgeW, -99, 999)
    const missing = [u, v].find(x => !nodes.includes(x))
    if (missing !== undefined) return setNote(missing ? `There is no node ${missing}.` : 'Type both end nodes first.')
    if (u === v) return setNote('An edge needs two different nodes.')
    if (weighted && w === null) return setNote('Weight must be a whole number from -99 to 999.')
    // Adding an edge that is already there changes its weight.
    const old = edges.find(e => sameEdge(e, u, v))
    const weight = weighted ? w : old?.[2] ?? w ?? 1
    setEdges(old ? edges.map(e => e === old ? [e[0], e[1], weight] : e) : [...edges, [u, v, weight]])
    setNote('')
  }
  const removeEdge = () => {
    const u = clean(edgeU), v = clean(edgeV)
    if (!edges.some(e => sameEdge(e, u, v))) return setNote(`There is no edge ${u || '?'} to ${v || '?'}.`)
    setEdges(edges.filter(e => !sameEdge(e, u, v))); setNote('')
  }
  const pickDirected = (next) => {
    // Going undirected folds a→b and b→a into the first of the two.
    if (!next) setEdges(edges.filter((e, i) => edges.findIndex(o => sameEdge(o, e[0], e[1], false)) === i))
    setDirected(next); setNote('')
  }

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <GraphCanvas nodes={nodes} edges={edges} directed={directed} weighted={weighted} />
          <Facts><Fact label="Nodes">{nodes.length}</Fact><Fact label="Lines">{edges.length}</Fact></Facts>
          <div className="mt-7 grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-2">
            <div className="min-w-0">
              <p className="mb-3 font-semibold">Stored as lists</p>
              <AdjacencyList nodes={nodes} edges={edges} directed={directed} weighted={weighted} />
            </div>
            <div className="min-w-0">
              <p className="mb-3 font-semibold">Stored as a table</p>
              <AdjacencyMatrix nodes={nodes} edges={edges} directed={directed} weighted={weighted} />
            </div>
          </div>
        </VizPanel>

        <ControlsPanel>
          <Field label="Connections">
            <Choice label="Direction" options={[['un', 'Both ways'], ['di', 'One way']]} value={directed ? 'di' : 'un'} onChange={(k) => pickDirected(k === 'di')} />
            <Choice label="Weights" options={[['un', 'No weights'], ['w', 'Weights']]} value={weighted ? 'w' : 'un'} onChange={(k) => setWeighted(k === 'w')} />
          </Field>

          <Field label="Node" quiet>
            <TextInput value={newNode} onChange={setNewNode} name="name" maxLength={3} />
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={addNode}>Add node</Button>
              <Button onClick={removeNode}>Remove</Button>
            </div>
          </Field>

          <Field label="Edge" quiet>
            <div className="grid grid-cols-2 gap-2 [&>:last-child]:col-span-2">
              <TextInput value={edgeU} onChange={setEdgeU} name="from" maxLength={3} />
              <TextInput value={edgeV} onChange={setEdgeV} name="to" maxLength={3} />
              <TextInput value={edgeW} onChange={setEdgeW} name="weight" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={addEdge}>Add line</Button>
              <Button onClick={removeEdge}>Remove</Button>
            </div>
          </Field>

          <FormNote>{note}</FormNote>

          <Button variant="subtle" onClick={() => { setNodes(INITIAL.nodes); setEdges(INITIAL.edges); setNote('') }}>Start over</Button>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A <b>graph</b> is a set of nodes (vertices) connected by edges. That's
          it — but graphs model an absurd amount of the real world: road maps,
          social networks, dependency trees, TCP topologies, molecule bonds,
          game states, deadlock detection. Almost every non-trivial problem
          eventually looks like a graph.
        </p>
        <p>
          Two universal representations:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Adjacency list</b> — for each node, keep a list of its neighbours.
            Space: <code>O(V + E)</code>. Great for sparse graphs. Iterating over
            a node's neighbours is O(deg).</li>
          <li><b>Adjacency matrix</b> — an <code>V × V</code> grid of booleans (or weights).
            Space: <code>O(V²)</code>. Great for dense graphs and for O(1) edge lookups —
            "does u→v exist?" — but wasteful when most cells are 0.</li>
        </ul>
      </ExplanationBlock>

      <MultiLangCode
        title="Implementation — representations"
        code={GRAPH_CODE}
        samples={GRAPH_SAMPLES}
      />

      <ComplexityTable rows={[
        { op: 'adj-list · has edge', best: 'O(1)', avg: 'O(deg)', worst: 'O(V)', space: 'O(V + E)' },
        { op: 'adj-list · iterate neighbours', best: 'O(1)', avg: 'O(deg)', worst: 'O(V)', space: 'O(V + E)' },
        { op: 'adj-matrix · has edge', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(V^2)' },
        { op: 'adj-matrix · iterate neighbours', best: 'O(V)', avg: 'O(V)', worst: 'O(V)', space: 'O(V^2)' },
      ]} />

      <RealWorldCard>
        <p>
          Google Maps and Waze are directed weighted graphs — each intersection
          is a vertex, each road segment an edge with travel-time weight.
          Facebook / LinkedIn are undirected graphs of people. Git commit
          history is a DAG (directed acyclic graph). Neural network topologies
          are graphs. And every real-world routing protocol (OSPF, BGP)
          runs shortest-path on a graph of network nodes.
        </p>
      </RealWorldCard>
    </>
  )
}
