// Trees — general N-ary with the four traversals.
//
// Interactive:
//   - Add child under any node
//   - Delete a node (and its subtree)
//   - Run pre-order / in-order / post-order / level-order
//     traversal — every visit highlights the current node
//     and appends to a growing "visit order" strip below.
//
// For general N-ary "in-order" doesn't really exist. We use a
// pragmatic version: recurse left-half children, visit self,
// recurse right-half children — a standard interpretation you'll
// find in most competitive programming references.

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ExplanationBlock, Now, VisualiserSection, VizPanel, ControlsPanel, StepControls, useStepEngine,
  Field, TextInput, Choice, FormNote, MultiLangCode, ComplexityTable,
  RealWorldCard,
} from '../../components/algorithms'
import { Button } from '../../components/ui'
import { TREES_PRE, TREES_IN, TREES_POST, TREES_LEVEL, TREES_SAMPLES } from './code/Trees'

let NID = 100
const mkNode = (v, children = []) => ({ id: NID++, v, children })

const seedTree = () => ({
  id: 1, v: 'A', children: [
    { id: 2, v: 'B', children: [
      { id: 5, v: 'E', children: [] },
      { id: 6, v: 'F', children: [] },
    ]},
    { id: 3, v: 'C', children: [
      { id: 7, v: 'G', children: [] },
    ]},
    { id: 4, v: 'D', children: [
      { id: 8, v: 'H', children: [] },
      { id: 9, v: 'I', children: [] },
    ]},
  ],
})

/* ---------- traversals ---------- */

function preOrder(node, out = []) {
  if (!node) return out
  out.push({ id: node.id, v: node.v })
  for (const c of node.children) preOrder(c, out)
  return out
}
function postOrder(node, out = []) {
  if (!node) return out
  for (const c of node.children) postOrder(c, out)
  out.push({ id: node.id, v: node.v })
  return out
}
function inOrderNary(node, out = []) {
  if (!node) return out
  const half = Math.floor(node.children.length / 2)
  for (let i = 0; i < half; i++) inOrderNary(node.children[i], out)
  out.push({ id: node.id, v: node.v })
  for (let i = half; i < node.children.length; i++) inOrderNary(node.children[i], out)
  return out
}
function levelOrder(root) {
  const out = []
  if (!root) return out
  const q = [root]
  while (q.length) {
    const n = q.shift()
    out.push({ id: n.id, v: n.v })
    for (const c of n.children) q.push(c)
  }
  return out
}

// What stands below a node decides when it is visited.
function sayVisits(root, visits, order) {
  const known = new Map(), walk = (n, level) => { known.set(n.id, { kids: n.children.length, level }); n.children.forEach((c) => walk(c, level + 1)) }
  if (root) walk(root, 1)
  return visits.map(({ id, v }) => {
    const { kids, level } = known.get(id)
    if (order === 'level') return `Visit ${v}, on level ${level}.`
    if (!kids) return `Visit ${v}. Nothing stands below it.`
    if (order === 'pre') return `Visit ${v}, before anything below it.`
    if (order === 'post') return `Visit ${v}: everything below it has been visited.`
    return kids === 1 ? `Visit ${v}, before the one below it.` : `Visit ${v}, between the ones below it.`
  })
}

/* ---------- layout ---------- */

function layoutTree(node) {
  // Reingold-Tilford simplified: compute subtree width first, then place.
  const H_GAP = 34, V_GAP = 60
  function measure(n) {
    if (n.children.length === 0) return { ...n, w: 1 }
    const children = n.children.map(measure)
    return { ...n, children, w: children.reduce((a, b) => a + b.w, 0) }
  }
  const measured = measure(node)
  const positions = []
  function place(n, xOffset, depth) {
    let cursor = xOffset
    const positioned = []
    for (const c of n.children) {
      const cw = c.w * H_GAP
      const cx = place(c, cursor, depth + 1)
      positioned.push({ id: c.id, x: cx })
      cursor += cw
    }
    const cx = n.children.length === 0
      ? xOffset + H_GAP / 2
      : (positioned[0].x + positioned[positioned.length - 1].x) / 2
    positions.push({ id: n.id, v: n.v, x: cx, y: depth * V_GAP + 40, children: n.children.map(c => c.id) })
    return cx
  }
  place(measured, 20, 0)
  return positions
}

function findNode(root, v) {
  if (!root) return null
  if (root.v === v) return root
  for (const c of root.children) {
    const r = findNode(c, v); if (r) return r
  }
  return null
}
function removeNode(root, v) {
  if (!root || root.v === v) return null
  return {
    ...root,
    children: root.children
      .filter(c => c.v !== v)
      .map(c => removeNode(c, v)).filter(Boolean),
  }
}
function addChild(root, parentV, val) {
  if (root.v === parentV) {
    return { ...root, children: [...root.children, mkNode(val)] }
  }
  return { ...root, children: root.children.map(c => addChild(c, parentV, val)) }
}

/* ---------- render ---------- */

function TreeSVG({ root, visits, currentIdx }) {
  const positions = useMemo(() => (root ? layoutTree(root) : []), [root])
  if (!root) return <div className="py-16 text-ink-2 text-center">The tree is empty. Add a node to start a new one.</div>
  const byId = new Map(positions.map(p => [p.id, p]))
  const xs = positions.map(p => p.x)
  const span = Math.max(...xs) - Math.min(...xs) + 60
  const w = Math.max(320, span)
  const left = Math.min(...xs) - 30 - (w - span) / 2 // the tree stands in the middle
  const h = Math.max(200, Math.max(...positions.map(p => p.y)) + 40)
  const visited = new Set(visits.slice(0, currentIdx + 1).map(v => v.id))
  const currentId = visits[currentIdx]?.id
  return (
    <svg viewBox={`${left} 0 ${w} ${h}`} className="max-h-[430px] w-full">
      {/* edges */}
      {positions.map(p => p.children.map(cid => {
        const c = byId.get(cid); if (!c) return null
        return <line key={`${p.id}-${cid}`} x1={p.x} y1={p.y} x2={c.x} y2={c.y} stroke="var(--edge)" strokeWidth={1.5} />
      }))}
      {/* nodes */}
      {positions.map(p => {
        const isCurrent = p.id === currentId
        const isVisited = visited.has(p.id) && !isCurrent
        const tone = isCurrent ? { fill: 'var(--hot)', stroke: 'var(--accent)', text: 'var(--cell-ink)' }
                   : isVisited ? { fill: 'var(--good)', stroke: 'var(--cat-game)', text: 'var(--cell-ink)' }
                   : { fill: 'var(--cell)', stroke: 'var(--cell-line)', text: 'var(--cell-ink)' }
        return (
          <motion.g key={p.id} initial={false} animate={{ x: p.x, y: p.y }} transition={{ type: 'spring', stiffness: 220, damping: 24 }}>
            {isCurrent && (
              // framer-motion needs an initial `r` value to interpolate
              // from — without it the very first frame sends r="undefined"
              // to the SVG element, which triggers a console.error
              // ("<circle> attribute r: Expected length, undefined").
              // Same fix pattern used in the other node visualisers.
              <motion.circle
                fill="none" stroke="var(--accent)" strokeWidth={2}
                initial={{ r: 20, opacity: 0.7 }}
                animate={{ r: [20, 28, 20], opacity: [0.7, 0, 0.7] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              />
            )}
            <circle r={16} fill={tone.fill} stroke={tone.stroke} strokeWidth={2} />
            <text y={5} textAnchor="middle" fontSize={13} fill={tone.text} fontFamily="var(--font-mono)">{p.v}</text>
          </motion.g>
        )
      })}
    </svg>
  )
}

const TRAVERSAL_CODE = { pre: TREES_PRE, in: TREES_IN, post: TREES_POST, level: TREES_LEVEL }
// 0-indexed pseudocode line that says visit(node).
const VISIT_LINE = { pre: 1, in: 3, post: 3, level: 4 }
const MAX_NODES = 24

export default function Trees() {
  const [root, setRoot] = useState(seedTree())
  const [order, setOrder] = useState('pre')
  const visits = useMemo(() => {
    if (order === 'pre') return preOrder(root)
    if (order === 'in') return inOrderNary(root)
    if (order === 'post') return postOrder(root)
    return levelOrder(root)
  }, [root, order])
  const visitFrames = useMemo(() => sayVisits(root, visits, order).map((msg) => ({ msg })), [root, visits, order])
  const engine = useStepEngine({ frames: visitFrames, frameCount: Math.max(1, visits.length) })
  const currentIdx = Math.min(engine.i, visits.length - 1)

  const [parent, setParent] = useState('B')
  const [child, setChild] = useState('J')
  const [delV, setDelV] = useState('F')

  const [note, setNote] = useState('')

  // Names are how you point at a node, so they have to be unique.
  const clean = (s) => s.trim().toUpperCase()
  const doAdd = () => {
    const p = clean(parent), c = clean(child)
    if (!c) return setNote('Type a name for the new node.')
    if (findNode(root, c)) return setNote(`Node ${c} already exists.`)
    if (visits.length >= MAX_NODES) return setNote(`The drawing holds up to ${MAX_NODES} nodes.`)
    if (root && !findNode(root, p)) return setNote(p ? `There is no node ${p}.` : 'Type the parent first.')
    setRoot(root ? addChild(root, p, c) : mkNode(c)); setNote(''); engine.reset()
  }
  const doRemove = () => {
    const v = clean(delV)
    if (!findNode(root, v)) return setNote(v ? `There is no node ${v}.` : 'Type the node to remove.')
    setRoot(removeNode(root, v)); setNote(''); engine.reset()
  }
  const doReset = () => { NID = 100; setRoot(seedTree()); setNote(''); engine.reset() }

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <TreeSVG root={root} visits={visits} currentIdx={currentIdx} />
          <div className="mt-3">
            <p className="mb-2 text-center text-sm text-ink-2">Visited so far</p>
            <div className="flex min-h-[36px] flex-wrap justify-center gap-1.5">
              {visits.map((v, i) => ( // those still to come have their room already
                <motion.span
                  key={`${v.id}-${i}`}
                  initial={false} aria-hidden={i > currentIdx}
                  animate={i > currentIdx ? { scale: 0.6, opacity: 0 } : { scale: 1, opacity: 1 }}
                  className="rounded-lg bg-[color-mix(in_srgb,var(--cat-game)_18%,transparent)] px-2.5 py-1 font-mono text-base text-ink-1"
                >
                  {v.v}
                </motion.span>
              ))}
            </div>
          </div>
          <Now of={visitFrames}>{visitFrames[currentIdx]?.msg}</Now>
        </VizPanel>

        <ControlsPanel>
          <StepControls {...engine.controls} />
          <Field label="Walk through it">
            <Choice options={[['pre', 'Pre-order'], ['in', 'In-order'], ['post', 'Post-order'], ['level', 'Level-order']]} value={order} onChange={(k) => { setOrder(k); engine.reset() }} />
          </Field>

          <Field label="Add child" quiet>
            <div className="grid grid-cols-2 gap-2">
              <TextInput value={parent} onChange={setParent} name="under" maxLength={3} />
              <TextInput value={child} onChange={setChild} name="new" maxLength={3} />
            </div>
            <Button onClick={doAdd}>Add</Button>
          </Field>

          <Field label="Remove subtree" quiet>
            <TextInput value={delV} onChange={setDelV} name="value" maxLength={3} />
            <Button onClick={doRemove}>Remove</Button>
          </Field>

          <FormNote>{note}</FormNote>

          <Button variant="subtle" onClick={doReset}>Start over</Button>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A <b>tree</b> is a connected graph with no cycles and one designated
          root. Every non-root node has exactly one parent; nodes with no
          children are called leaves. When we say "N-ary" we mean the branching
          factor is unbounded — each parent can have any number of children.
        </p>
        <p>
          Four canonical traversals cover most needs:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Pre-order</b> — visit node, then its children. Used for tree
            serialisation, expression cloning, and rendering an outline.</li>
          <li><b>In-order</b> — for a binary tree, visits left → self → right,
            which returns values in sorted order for a BST. For N-ary trees
            "in-order" is not standard; we use half-then-self-then-half.</li>
          <li><b>Post-order</b> — visit children first, then the node.
            Used for computing subtree sums, freeing memory bottom-up,
            expression evaluation.</li>
          <li><b>Level-order</b> — BFS from the root. Used for shortest depth,
            printing by level, tree diffing algorithms.</li>
        </ul>
      </ExplanationBlock>

      <MultiLangCode
        title={`Implementation — ${order}-order`}
        code={TRAVERSAL_CODE[order]}
        samples={TREES_SAMPLES}
        activeLines={{ pseudo: currentIdx >= 0 ? VISIT_LINE[order] : -1 }}
      />

      <ComplexityTable rows={[
        { op: 'traversal', best: 'O(n)', avg: 'O(n)', worst: 'O(n)', space: 'O(h)' },
        { op: 'search (unsorted)', best: 'O(1)', avg: 'O(n)', worst: 'O(n)', space: 'O(h)' },
        { op: 'insert child', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(1)' },
        { op: 'delete subtree', best: 'O(1)', avg: 'O(k)', worst: 'O(k)', space: 'O(h)' },
      ]} />

      <RealWorldCard>
        <p>
          File systems are trees (directories → subdirectories → files). HTML
          DOM is a tree — every element is a node. Abstract syntax trees are
          what every compiler and parser produces. Game-tree search (chess,
          Go, MCTS) reasons over trees. React reconciles component trees.
          B-trees back nearly every database index — one N-ary tree per
          index, one node per disk page.
        </p>
      </RealWorldCard>
    </>
  )
}
