// Binary Search Tree (BST) — insert / search / delete with a
// side-by-side balanced-vs-skewed comparison so users can see
// why we need self-balancing trees at all.
//
// Delete uses the classic three-case algorithm:
//   1. leaf                 → detach
//   2. one child            → replace with child
//   3. two children         → swap with in-order successor,
//                             then remove that successor
//
// (Plain BSTs don't rotate on delete — rotations belong to AVL /
// Red-Black. The brief conflates them; we show both delete AND
// the failure mode of a skewed BST here, and cover rotations in
// /algorithms/balanced-trees. Every operation animates.)

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ExplanationBlock, VisualiserSection, VizPanel, ControlsPanel, StepControls, useStepEngine,
  Field, TextInput, Now, MultiLangCode, ComplexityTable, RealWorldCard,
  readInt, usePhone, useSideways,
} from '../../components/algorithms'
import { Button } from '../../components/ui'
import { BST_INSERT_CODE, BST_DELETE_CODE, BST_INSERT_SAMPLES, BST_DELETE_SAMPLES } from './code/BST'

/* ---------- tree ops ---------- */

const mkNode = (v) => ({ v, left: null, right: null })

function insertBST(root, v) {
  if (!root) return mkNode(v)
  if (v < root.v) return { ...root, left: insertBST(root.left, v) }
  if (v > root.v) return { ...root, right: insertBST(root.right, v) }
  return root
}
function minNode(n) { while (n.left) n = n.left; return n }
function deleteBST(root, v) {
  if (!root) return null
  if (v < root.v) return { ...root, left: deleteBST(root.left, v) }
  if (v > root.v) return { ...root, right: deleteBST(root.right, v) }
  // match
  if (!root.left) return root.right
  if (!root.right) return root.left
  const succ = minNode(root.right)
  return { v: succ.v, left: root.left, right: deleteBST(root.right, succ.v) }
}

/* ---------- planners: emit a frame per step of the walk ---------- */
// Every frame carries the tree as it stands at that step (`root`). `line` is the
// 0-indexed pseudocode line; the search has none.
const sayWay = (target, v) => (target < v ? `${target} is smaller than ${v}: go left.` : `${target} is larger than ${v}: go right.`)
const NOT_THERE = (target, root) => (root ? `Nothing stands on that side, so ${target} is not in the tree.` : 'The tree is empty.')

function planInsert(root, target) {
  const path = []
  const walk = (n) => {
    if (!n) return
    path.push(n.v)
    if (target < n.v) walk(n.left)
    else if (target > n.v) walk(n.right)
  }
  walk(root)
  const frames = path.map((v, i) => ({ msg: v === target ? `${v} is there already, so nothing changes.` : sayWay(target, v), line: target < v ? 2 : target > v ? 3 : -1, path: path.slice(0, i + 1), current: v, root }))
  if (path[path.length - 1] === target) return { frames, next: root }
  const newRoot = insertBST(root, target)
  frames.push({ msg: path.length ? `Here is a free place: ${target} moves in below ${path[path.length - 1]}.` : `The tree was empty, so ${target} is its root.`, line: 1, path, current: target, root: newRoot })
  return { frames, next: newRoot }
}
function planSearch(root, target) {
  const path = []
  let found = false
  const walk = (n) => {
    if (!n) return
    path.push(n.v)
    if (target === n.v) { found = true; return }
    if (target < n.v) walk(n.left); else walk(n.right)
  }
  walk(root)
  const frames = path.map((v, i) => ({
    msg: v === target ? `Here is ${target}, found after ${i === 0 ? 'one look' : `${i + 1} looks`}.` : sayWay(target, v),
    path: path.slice(0, i + 1), current: v, root,
  }))
  if (!found) frames.push({ msg: NOT_THERE(target, root), path, current: null, err: true, root })
  return { frames, next: root }
}
function planDelete(root, target) {
  const frames = []
  // Walk to target
  const path = []
  const walk = (n) => {
    if (!n) return null
    path.push(n.v)
    if (target < n.v) return walk(n.left)
    if (target > n.v) return walk(n.right)
    return n
  }
  const t = walk(root)
  path.forEach((v, i) => frames.push({ msg: target === v ? `Here is ${v}.` : sayWay(target, v), line: target < v ? 1 : target > v ? 2 : 3, path: path.slice(0, i + 1), current: v, root }))
  if (!t) {
    frames.push({ msg: NOT_THERE(target, root), err: true, path, current: null, root })
    return { frames, next: root }
  }
  if (!t.left && !t.right) frames.push({ msg: `Nothing stands below ${target}, so it can simply go.`, line: 4, path, current: target, root })
  else if (!t.left || !t.right) frames.push({ msg: `Only one node stands right below ${target}. It moves up into its place.`, line: t.left ? 5 : 4, path, current: target, root })
  else {
    const succ = minNode(t.right)
    frames.push({ msg: `Two nodes stand right below ${target}. The next larger number, ${succ.v}, takes its place.`, line: 6, path, current: target, root })
  }
  const newRoot = deleteBST(root, target)
  frames.push({ msg: `${target} is gone, and every number is still where the search will look for it.`, line: 9, path: path.slice(0, -1), current: null, root: newRoot })
  return { frames, next: newRoot }
}

/* ---------- layout (in-order x, depth y) ---------- */

function layout(root) {
  const positions = []
  let x = 0
  const H = 60
  const walk = (n, d) => {
    if (!n) return
    walk(n.left, d + 1)
    positions.push({ v: n.v, x: x * 44 + 20, y: d * H + 30 })
    x += 1
    walk(n.right, d + 1)
  }
  walk(root, 0)
  return positions
}
function edges(root) {
  const pos = new Map(layout(root).map(p => [p.v, p]))
  const list = []
  const walk = (n) => {
    if (!n) return
    if (n.left)  list.push({ from: pos.get(n.v), to: pos.get(n.left.v) })
    if (n.right) list.push({ from: pos.get(n.v), to: pos.get(n.right.v) })
    walk(n.left); walk(n.right)
  }
  walk(root)
  return list
}

/* ---------- render ---------- */

// `room`: the levels and nodes of the largest tree of these steps, so that the drawing keeps its size.
function TreeSVG({ root, current, path, title, room = { levels: 0, nodes: 0 } }) {
  const phone = usePhone(), big = useSideways() || phone
  if (!root) return <p className="grid min-h-[200px] place-items-center text-ink-2">The tree is empty. Insert a value.</p>
  const pos = layout(root)
  const ed = edges(root)
  const xs = pos.map(p => p.x)
  const span = Math.max(...xs) - Math.min(...xs) + 60
  const w = Math.max(320, span, (room.nodes - 1) * 44 + 60)
  const left = Math.min(...xs) - 30 - (w - span) / 2 // the tree stands in the middle
  const h = Math.max(180, Math.max(...pos.map(p => p.y)) + 40, room.levels * 60 + 10)
  const pathSet = new Set(path || [])
  return (
    <div>
      {title && <p className="mb-3 text-h3 font-semibold">{title}</p>}
      <svg viewBox={`${left} 0 ${w} ${h}`} className="max-h-[430px] w-full">
        {ed.map((e, i) => (
          <line key={i} x1={e.from.x} y1={e.from.y} x2={e.to.x} y2={e.to.y}
                stroke={pathSet.has(e.to.v) ? 'var(--accent)' : 'var(--edge)'} strokeWidth={pathSet.has(e.to.v) ? 2 : 1.5} />
        ))}
        {pos.map(p => {
          const isCur = p.v === current
          const isPath = pathSet.has(p.v) && !isCur
          const t = isCur ? { fill: 'var(--hot)', stroke: 'var(--accent)', text: 'var(--cell-ink)' }
                  : isPath ? { fill: 'var(--mark)', stroke: 'var(--cat-sim)', text: 'var(--cell-ink)' }
                  : { fill: 'var(--cell)', stroke: 'var(--cell-line)', text: 'var(--cell-ink)' }
          return (
            <motion.g key={`${p.v}-${p.x}`} initial={false} animate={{ x: p.x, y: p.y }} transition={{ type: 'spring', stiffness: 220, damping: 24 }}>
              <circle r={16} fill={t.fill} stroke={t.stroke} strokeWidth={2} />
              <text y={big ? 4.5 : 4} textAnchor="middle" fontSize={big ? 13 : 11} fill={t.text} fontFamily="var(--font-mono)">{p.v}</text>
            </motion.g>
          )
        })}
      </svg>
    </div>
  )
}

// Skewed shape: inserting in sorted order makes a right-leaning list.
function buildSkewed(vals) {
  return vals.reduce((r, v) => insertBST(r, v), null)
}
function buildBalanced(vals) {
  // Recursive midpoint insertion gives a balanced tree from a sorted array.
  const sorted = [...vals].sort((a, b) => a - b)
  const buildFromMid = (lo, hi) => {
    if (lo > hi) return null
    const mid = Math.floor((lo + hi) / 2)
    return { v: sorted[mid], left: buildFromMid(lo, mid - 1), right: buildFromMid(mid + 1, hi) }
  }
  return buildFromMid(0, sorted.length - 1)
}
function heightOf(n) { return n ? 1 + Math.max(heightOf(n.left), heightOf(n.right)) : 0 }

export default function BST() {
  const [root, setRoot] = useState(() => [50, 30, 70, 20, 40, 60, 80].reduce((r, v) => insertBST(r, v), null))
  const [mode, setMode] = useState('insert')
  const [frames, setFrames] = useState([{ msg: 'Press Play for an example, or try it yourself.', path: [], current: null }])
  const engine = useStepEngine({ frames, demo: () => doInsert() })
  const current = frames[engine.i]

  const [insertVal, setInsertVal] = useState('45')
  const [searchVal, setSearchVal] = useState('60')
  const [delVal, setDelVal] = useState('30')

  const activeLine = current?.line ?? -1

  const reject = () => {
    setFrames([{ msg: 'Type a whole number from -9999 to 9999.', path: [], current: null, err: true, root }])
    engine.reset()
  }
  const doInsert = () => {
    const v = readInt(insertVal); if (v === null) return reject()
    const { frames: f, next } = planInsert(root, v)
    setFrames(f); setRoot(next); setMode('insert'); engine.reset()
  }
  const doSearch = () => {
    const v = readInt(searchVal); if (v === null) return reject()
    const { frames: f } = planSearch(root, v)
    setFrames(f); setMode('search'); engine.reset()
  }
  const doDelete = () => {
    const v = readInt(delVal); if (v === null) return reject()
    const { frames: f, next } = planDelete(root, v)
    setFrames(f); setRoot(next); setMode('delete'); engine.reset()
  }
  const doReset = () => {
    setRoot([50, 30, 70, 20, 40, 60, 80].reduce((r, v) => insertBST(r, v), null))
    setFrames([{ msg: 'Back at the beginning.', path: [], current: null }]); engine.reset()
  }

  const room = useMemo(() => {
    const all = [root, ...frames.map((f) => f.root)].filter(Boolean), size = (n) => (n ? 1 + size(n.left) + size(n.right) : 0)
    return { levels: Math.max(4, ...all.map(heightOf)), nodes: Math.max(8, ...all.map(size)) }
  }, [root, frames])

  const sorted = [10, 20, 30, 40, 50, 60, 70]
  const skewed = buildSkewed(sorted)
  const balanced = buildBalanced(sorted)

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <TreeSVG
            root={current && 'root' in current ? current.root : root}
            current={current?.current}
            path={current?.path}
            room={room}
          />
          <Now err={current?.err || current?.ok === false}>{current?.msg}</Now>
        </VizPanel>

        <ControlsPanel>
          <StepControls {...engine.controls} />
          <Field label="Insert" quiet>
            <TextInput value={insertVal} onChange={setInsertVal} name="value" />
            <Button onClick={doInsert}>Insert</Button>
          </Field>

          <Field label="Search" quiet>
            <TextInput value={searchVal} onChange={setSearchVal} name="value" />
            <Button onClick={doSearch}>Search</Button>
          </Field>

          <Field label="Delete" quiet>
            <TextInput value={delVal} onChange={setDelVal} name="value" />
            <Button onClick={doDelete}>Delete</Button>
          </Field>

          <Button variant="subtle" onClick={doReset}>Start over</Button>
        </ControlsPanel>
      </VisualiserSection>

      <VisualiserSection even>
        <VizPanel>
          <TreeSVG root={skewed} title={`Inserted in order: ${heightOf(skewed)} levels`} />
        </VizPanel>
        <VizPanel>
          <TreeSVG root={balanced} title={`Middle value first: ${heightOf(balanced)} levels`} />
        </VizPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A <b>Binary Search Tree</b> is a binary tree with an ordering
          invariant: for every node <code>x</code>, all values in the left
          subtree are strictly less than <code>x.v</code>, and all values in
          the right subtree are strictly greater. That single rule makes
          search, insert, and delete O(h) — where h is the tree's height.
        </p>
        <p>
          <b>Delete</b> has three cases:
        </p>
        <ol className="list-decimal pl-5 space-y-1">
          <li><b>Leaf</b> — just detach; the parent's pointer becomes null.</li>
          <li><b>One child</b> — replace the node with its only child.</li>
          <li><b>Two children</b> — swap the node's value with its <b>in-order
            successor</b> (the smallest value in the right subtree), then
            recursively delete that successor (which is guaranteed to be in
            case 1 or 2). This preserves the BST invariant.</li>
        </ol>
        <p>
          The catch: a BST's speed depends entirely on staying{' '}
          <b>balanced</b>. Insert values in sorted order and you get a
          right-skewed "linked list" — every search is O(n). The two trees
          above hold the same 7 values: inserted in order, and with the
          middle value first. The difference in height is
          exactly why AVL / Red-Black exist.
        </p>
      </ExplanationBlock>

      <MultiLangCode
        title={mode === 'delete' ? 'Implementation — delete' : 'Implementation — insert'}
        code={mode === 'delete' ? BST_DELETE_CODE : BST_INSERT_CODE}
        samples={mode === 'delete' ? BST_DELETE_SAMPLES : BST_INSERT_SAMPLES}
        activeLines={{ pseudo: activeLine }}
      />

      <ComplexityTable rows={[
        { op: 'search',  best: 'O(1)', avg: 'O(\\log n)', worst: 'O(n)', space: 'O(n)' },
        { op: 'insert',  best: 'O(\\log n)', avg: 'O(\\log n)', worst: 'O(n)', space: 'O(n)' },
        { op: 'delete',  best: 'O(\\log n)', avg: 'O(\\log n)', worst: 'O(n)', space: 'O(n)' },
        { op: 'in-order traversal', best: 'O(n)', avg: 'O(n)', worst: 'O(n)', space: 'O(h)' },
      ]} />

      <RealWorldCard>
        <p>
          A pure BST is mostly a teaching structure — production code uses
          self-balancing variants (AVL, Red-Black) so worst-case bounds don't
          bite. But the recursive "left is smaller, right is larger"
          invariant is everywhere: the Linux scheduler's red-black tree of
          runnable tasks, Java's <code>TreeMap</code>, and
          C++ <code>std::map</code>.
        </p>
      </RealWorldCard>
    </>
  )
}
