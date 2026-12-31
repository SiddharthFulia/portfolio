// Disjoint Set Union — Union-Find with both path compression and
// union by rank. This is the canonical near-O(1) amortised
// data structure (inverse Ackermann α(n)).
//
// Interactive:
//   - Click Union to merge two elements' sets. Union by rank
//     picks the taller tree as the new root so trees stay shallow.
//   - Click Find to flatten the path from x to its root. Every node
//     on the path becomes a direct child of the root — you can
//     literally watch a "chain" collapse into a "star" in one call.

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ExplanationBlock, VisualiserSection, VizPanel, ControlsPanel, StepControls, useStepEngine,
  Field, TextInput, Now, Facts, Fact, MultiLangCode, ComplexityTable,
  RealWorldCard, readInt, svgTone,
} from '../../components/algorithms'
import { Button } from '../../components/ui'
import { DSU_CODE, DSU_SAMPLES } from './code/DSU'

/* ---------- ops ---------- */

function makeDSU(n) {
  return { parent: Array.from({ length: n }, (_, i) => i), rank: Array(n).fill(0) }
}

// `line` on each frame is the 0-indexed pseudocode line it shows.
function planFind(dsu, x) {
  const frames = []
  const parent = [...dsu.parent], rank = [...dsu.rank]
  const path = []
  let cur = x
  while (parent[cur] !== cur) {
    frames.push({ parent: [...parent], rank: [...rank], touch: cur, line: 2, msg: `${cur} points up to ${parent[cur]}: go there.` })
    path.push(cur)
    cur = parent[cur]
  }
  const root = cur
  frames.push({ parent: [...parent], rank: [...rank], touch: root, line: 1, msg: root === x ? `${x} points to itself: it is a root.` : `${root} points to itself: it is the root of ${x}.` })
  // Path compression
  for (const p of path) {
    if (parent[p] === root) continue
    parent[p] = root
    frames.push({ parent: [...parent], rank: [...rank], touch: p, line: 2, msg: `Let ${p} point straight to ${root}, so that the next search is shorter.` })
  }
  frames.push({ parent: [...parent], rank: [...rank], touch: null, msg: `${x} belongs to the set of ${root}.` })
  return { frames, root, next: { parent, rank } }
}

function planUnion(dsu, a, b) {
  const frames = []
  // Find roots (with path compression happening in the plan).
  const A = planFind(dsu, a)
  frames.push(...A.frames)
  const dsu2 = A.next
  const B = planFind(dsu2, b)
  frames.push(...B.frames)
  const rA = A.root, rB = B.root
  if (rA === rB) {
    frames.push({ ...B.frames[B.frames.length - 1], line: 7, msg: `${a} and ${b} have the same root, so they are together already.` })
    return { frames, next: B.next }
  }
  const parent = [...B.next.parent], rank = [...B.next.rank]
  let winner, loser
  if (rank[rA] < rank[rB]) { winner = rB; loser = rA }
  else if (rank[rA] > rank[rB]) { winner = rA; loser = rB }
  else { winner = rA; loser = rB; rank[winner] += 1 }
  parent[loser] = winner
  frames.push({ parent: [...parent], rank: [...rank], touch: loser, line: 9, msg: `Two roots: let ${loser} point to ${winner}, and the two sets are one.` })
  if (rank[winner] > B.next.rank[winner]) {
    frames.push({ parent: [...parent], rank: [...rank], touch: winner, line: 10, msg: `Both trees had the same rank, so ${winner} gets rank ${rank[winner]}.` })
  }
  return { frames, next: { parent, rank } }
}

/* ---------- layout: each root is a tree ---------- */

function forest(parent) {
  const n = parent.length
  const children = Array.from({ length: n }, () => [])
  const roots = []
  for (let i = 0; i < n; i++) {
    if (parent[i] === i) roots.push(i)
    else children[parent[i]].push(i)
  }
  return { children, roots }
}

function layoutForest(parent) {
  const { children, roots } = forest(parent)
  const H_GAP = 34, V_GAP = 46
  const positions = []
  let xCursor = 0
  function measure(r) {
    if (children[r].length === 0) return 1
    return children[r].reduce((sum, c) => sum + measure(c), 0)
  }
  function place(r, xOff, depth) {
    let cur = xOff
    const kidsPositioned = children[r].map(c => {
      const cw = measure(c) * H_GAP
      const cx = place(c, cur, depth + 1)
      cur += cw
      return { c, x: cx }
    })
    const cx = children[r].length === 0
      ? xOff + H_GAP / 2
      : (kidsPositioned[0].x + kidsPositioned[kidsPositioned.length - 1].x) / 2
    positions.push({ id: r, x: cx, y: depth * V_GAP + 26 })
    return cx
  }
  for (const r of roots) {
    place(r, xCursor, 0)
    xCursor += measure(r) * H_GAP + 10
  }
  return { positions, w: xCursor, h: Math.max(...positions.map(p => p.y)) + 30 }
}

// `room`: the size of the largest forest of these steps, so that the drawing keeps its size.
function ForestSVG({ parent, rank, touch, room }) {
  const { positions, w: own } = useMemo(() => layoutForest(parent), [parent])
  const { w, h } = room
  const byId = new Map(positions.map(p => [p.id, p]))
  return (
    <svg viewBox={`${(own - w) / 2} 0 ${w} ${h}`} className="max-h-[380px] w-full">
      {positions.map(p => {
        const par = parent[p.id]
        if (par === p.id) return null
        const parentPos = byId.get(par); if (!parentPos) return null
        return <line key={`e-${p.id}`} x1={p.x} y1={p.y} x2={parentPos.x} y2={parentPos.y} stroke="var(--edge)" strokeWidth={1.5} />
      })}
      {positions.map(p => {
        const isRoot = parent[p.id] === p.id
        const isTouch = p.id === touch
        const tone = isTouch ? { fill: 'var(--hot)', stroke: 'var(--accent)', text: 'var(--cell-ink)' }
                  : isRoot   ? { fill: 'var(--good)', stroke: 'var(--cat-game)', text: 'var(--cell-ink)' }
                  : { fill: 'var(--cell)', stroke: 'var(--cell-line)', text: 'var(--cell-ink)' }
        return (
          <motion.g key={`n-${p.id}`} initial={false} animate={{ x: p.x, y: p.y }} transition={{ type: 'spring', stiffness: 240, damping: 24 }}>
            <circle r={14} fill={tone.fill} stroke={tone.stroke} strokeWidth={2} />
            <text y={4} textAnchor="middle" fontSize={10} fill={tone.text} fontFamily="var(--font-mono)">{p.id}</text>
            {isRoot && <text y={-19} textAnchor="middle" fontSize={10} fill={svgTone('var(--cat-game)')} fontFamily="var(--font-mono)">rank {rank[p.id]}</text>}
          </motion.g>
        )
      })}
    </svg>
  )
}

const N = 10
const SEED_EDGES = [[0, 1], [2, 3], [4, 5], [1, 2], [6, 7], [8, 9]]

export default function DSU() {
  const [dsu, setDsu] = useState(() => {
    const s = makeDSU(N)
    // apply seed unions with rank/compression so the initial state
    // is a real DSU, not just parent[i]=i.
    let state = s
    for (const [a, b] of SEED_EDGES) {
      const { next } = planUnion(state, a, b); state = next
    }
    return state
  })
  const [a, setA] = useState('6'); const [b, setB] = useState('0')
  const [fx, setFx] = useState('7')
  const [frames, setFrames] = useState([{ ...dsu, msg: 'Press Play for an example, or try it yourself.' }])
  const engine = useStepEngine({ frames, demo: () => doUnion() })
  const current = frames[engine.i] || dsu

  const readId = (text) => readInt(text, 0, N - 1)
  const reject = () => {
    setFrames([{ ...dsu, msg: `The elements are the whole numbers from 0 to ${N - 1}.`, err: true }]); engine.reset()
  }
  const doUnion = () => {
    const x = readId(a), y = readId(b)
    if (x === null || y === null) return reject()
    const { frames: f, next } = planUnion(dsu, x, y)
    setFrames([{ ...dsu, msg: `Join the sets of ${x} and ${y}. First find both roots.` }, ...f]); setDsu(next); engine.reset()
  }
  const doFind = () => {
    const x = readId(fx)
    if (x === null) return reject()
    const { frames: f, next } = planFind(dsu, x)
    setFrames([{ ...dsu, msg: `Which set does ${x} belong to?` }, ...f]); setDsu(next); engine.reset()
  }
  const doReset = () => {
    let state = makeDSU(N)
    for (const [x, y] of SEED_EDGES) { const { next } = planUnion(state, x, y); state = next }
    setDsu(state); setFrames([{ ...state, msg: 'Back at the beginning.' }]); engine.reset()
  }

  const activeLine = current?.line ?? -1
  const room = useMemo(() => {
    const all = frames.map((f) => layoutForest(f.parent))
    return { w: Math.max(...all.map((x) => x.w)), h: Math.max(...all.map((x) => x.h)) }
  }, [frames])

  const numSets = useMemo(() => new Set(current.parent?.map((_, i) => {
    let x = i; while (current.parent[x] !== x) x = current.parent[x]
    return x
  })).size, [current])

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <ForestSVG parent={current.parent || dsu.parent} rank={current.rank || dsu.rank} touch={current.touch} room={room} />
          <Facts><Fact label="Elements">{N}</Fact><Fact label="Separate sets">{numSets}</Fact></Facts>
          <Now err={current?.err || current?.ok === false}>{current.msg}</Now>
        </VizPanel>

        <ControlsPanel>
          <StepControls {...engine.controls} />
          <Field label="Union" quiet>
            <div className="grid grid-cols-2 gap-2">
              <TextInput value={a} onChange={setA} name="a" />
              <TextInput value={b} onChange={setB} name="b" />
            </div>
            <Button onClick={doUnion}>Union</Button>
          </Field>

          <Field label="Find" quiet>
            <TextInput value={fx} onChange={setFx} name="x" />
            <Button onClick={doFind}>Find</Button>
          </Field>

          <Button variant="subtle" onClick={doReset}>Start over</Button>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          <b>Union-Find</b> (a.k.a. DSU) maintains a collection of disjoint sets
          with two operations: <code>find(x)</code> returns the "root" of x's
          set, and <code>union(a, b)</code> merges the two sets containing a
          and b. Both are almost O(1) — technically O(α(n)) where α is the
          inverse Ackermann function, which is &le; 4 for any n you'll ever
          see.
        </p>
        <p>
          Two optimisations are both needed to hit that bound:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Union by rank</b> — attach the shorter tree under the taller.
            Keeps trees balanced. Rank is an upper bound on height.</li>
          <li><b>Path compression</b> — during find, rewire every node on the
            walk to point directly at the root. Watch the tree flatten in
            the viz — a chain 0→1→2→3→4 becomes four direct edges to the
            root in a single find call.</li>
        </ul>
        <p>
          Green nodes are roots (their parent is themselves). Amber = the
          node currently being touched. The tag above roots shows their rank.
        </p>
      </ExplanationBlock>

      <MultiLangCode
        title="Implementation — find + union"
        code={DSU_CODE}
        samples={DSU_SAMPLES}
        activeLines={{ pseudo: activeLine }}
      />

      <ComplexityTable rows={[
        { op: 'find (amortised)',   best: 'O(1)', avg: 'O(\\alpha(n))', worst: 'O(\\log n)', space: 'O(n)' },
        { op: 'union (amortised)',  best: 'O(1)', avg: 'O(\\alpha(n))', worst: 'O(\\log n)', space: 'O(n)' },
        { op: 'makeSet',            best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
      ]} />

      <RealWorldCard>
        <p>
          Union-Find is the backbone of <b>Kruskal's MST</b> (fastest way to
          check "would this edge form a cycle?"), the offline range-query
          trick "small-to-large merging", and social-network friend-of-friend
          reachability. Every connected-component question over a live edge
          stream (Twitter friend graph, cluster in a distributed system,
          dynamic graph in a game) is DSU. Compiler union-find is used in
          type inference (Hindley-Milner). Percolation simulations in
          physics use it.
        </p>
      </RealWorldCard>
    </>
  )
}
