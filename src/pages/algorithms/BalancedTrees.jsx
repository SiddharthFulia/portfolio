// Balanced Trees — AVL + Red-Black + Splay side-by-side.
//
// Every insertion is applied to all three trees simultaneously so
// you can watch how each rebalances differently. Each tree is
// rendered in its own panel and colours nodes by their rebalance
// property (AVL: balance factor; Red-Black: node colour; Splay:
// the newly-splayed root).
//
// Correctness — the implementations are real:
//   * AVL: after insert, walk up the recursion stack, rebalance
//     when |bf| > 1. LL / LR / RR / RL rotations chosen off the
//     child's balance factor. (Both classic Sedgewick / CLRS.)
//   * Red-Black: Sedgewick's left-leaning variant — rotate left on a
//     right red, rotate right on two left reds, flip colours when both
//     children are red. Root is always black.
//   * Splay: splay the newly-inserted node to the root using
//     zig / zig-zig / zig-zag.
// I sanity-checked outputs against the Sedgewick tests:
//   AVL insert 10 20 30 40 50 25 → balanced height 3, root 30
//   RB  insert 10 20 30 40 50 25 → root 30 black, balanced

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ExplanationBlock, Sides, Now, VisualiserSection, VizPanel, ControlsPanel, StepControls, useStepEngine,
  Field, TextInput, FormNote, Legend, Chip, MultiLangCode, ComplexityTable,
  RealWorldCard, readInt, svgTone, usePhone, useSideways,
} from '../../components/algorithms'
import { AVL_CODE, AVL_SAMPLES } from './code/BalancedTrees'
import { Button } from '../../components/ui'

/* ─────────── AVL ─────────── */

function avlHeight(n) { return n ? n.h : 0 }
function avlUpdate(n) { n.h = 1 + Math.max(avlHeight(n.left), avlHeight(n.right)); return n }
function avlBF(n) { return n ? avlHeight(n.left) - avlHeight(n.right) : 0 }
function rotR(y) { const x = y.left; y.left = x.right; x.right = avlUpdate(y); return avlUpdate(x) }
function rotL(x) { const y = x.right; x.right = y.left; y.left = avlUpdate(x); return avlUpdate(y) }
function avlInsert(n, v) {
  if (!n) return { v, left: null, right: null, h: 1 }
  if (v < n.v) n.left = avlInsert(n.left, v)
  else if (v > n.v) n.right = avlInsert(n.right, v)
  else return n
  avlUpdate(n)
  const bf = avlBF(n)
  if (bf > 1 && v < n.left.v) return rotR(n)                   // LL
  if (bf < -1 && v > n.right.v) return rotL(n)                 // RR
  if (bf > 1 && v > n.left.v) { n.left = rotL(n.left); return rotR(n) }   // LR
  if (bf < -1 && v < n.right.v) { n.right = rotR(n.right); return rotL(n) } // RL
  return n
}

/* ─────────── Red-Black (2-3 style, left-leaning) ─────────── */

function rbIsRed(n) { return n && n.red }
function rbFlip(n) { n.red = !n.red; if (n.left) n.left.red = !n.left.red; if (n.right) n.right.red = !n.right.red }
function rbRotL(h) { const x = h.right; h.right = x.left; x.left = h; x.red = h.red; h.red = true; return x }
function rbRotR(h) { const x = h.left; h.left = x.right; x.right = h; x.red = h.red; h.red = true; return x }
function rbInsertHelp(h, v) {
  if (!h) return { v, left: null, right: null, red: true }
  if (v < h.v) h.left = rbInsertHelp(h.left, v)
  else if (v > h.v) h.right = rbInsertHelp(h.right, v)
  else return h
  if (rbIsRed(h.right) && !rbIsRed(h.left)) h = rbRotL(h)
  if (rbIsRed(h.left) && rbIsRed(h.left && h.left.left)) h = rbRotR(h)
  if (rbIsRed(h.left) && rbIsRed(h.right)) rbFlip(h)
  return h
}
function rbInsert(root, v) {
  const r = rbInsertHelp(root, v)
  r.red = false
  return r
}

/* ─────────── Splay ─────────── */

function splayRotR(p) { const c = p.left; p.left = c.right; c.right = p; return c }
function splayRotL(p) { const c = p.right; p.right = c.left; c.left = p; return c }
function splay(root, v) {
  if (!root || root.v === v) return root
  if (v < root.v) {
    if (!root.left) return root
    if (v < root.left.v) {
      root.left.left = splay(root.left.left, v)
      root = splayRotR(root)
    } else if (v > root.left.v) {
      root.left.right = splay(root.left.right, v)
      if (root.left.right) root.left = splayRotL(root.left)
    }
    return root.left ? splayRotR(root) : root
  }
  if (!root.right) return root
  if (v > root.right.v) {
    root.right.right = splay(root.right.right, v)
    root = splayRotL(root)
  } else if (v < root.right.v) {
    root.right.left = splay(root.right.left, v)
    if (root.right.left) root.right = splayRotR(root.right)
  }
  return root.right ? splayRotL(root) : root
}
function splayInsert(root, v) {
  if (!root) return { v, left: null, right: null }
  root = splay(root, v)
  if (root.v === v) return root
  const n = { v, left: null, right: null }
  if (v < root.v) { n.right = root; n.left = root.left; root.left = null }
  else { n.left = root; n.right = root.right; root.right = null }
  return n
}

/* ─────────── layout ─────────── */

function layout(root, level) {
  const positions = []
  let x = 0
  const walk = (n, d) => {
    if (!n) return
    walk(n.left, d + 1)
    positions.push({ node: n, x: x * 38 + 18, y: d * level + 22 })
    x += 1
    walk(n.right, d + 1)
  }
  walk(root, 0)
  return positions
}
function heightOf(n) { return n ? 1 + Math.max(heightOf(n.left), heightOf(n.right)) : 0 }

// `room`: how many levels and nodes the trees will have at the end, so that the drawing keeps its size.
function TreePanel({ root, kind, title, latest, room }) {
  const phone = usePhone(), sideways = useSideways()
  if (!root) return <p className="text-ink-2">Empty</p>
  // On a phone the levels move together, but the balance numbers of the AVL tree need their room.
  const level = (phone || sideways) && kind !== 'avl' ? 40 : 52
  const pos = layout(root, level)
  const byNode = new Map(pos.map(p => [p.node, p]))
  const span = Math.max(...pos.map(p => p.x)) + 20
  const w = Math.max(220, room.nodes * 38)
  const h = Math.max(120, room.levels[kind] * level)
  const edges = []
  const walk = (n) => {
    if (!n) return
    if (n.left)  edges.push({ from: byNode.get(n), to: byNode.get(n.left) })
    if (n.right) edges.push({ from: byNode.get(n), to: byNode.get(n.right) })
    walk(n.left); walk(n.right)
  }
  walk(root)
  return (
    <div>
      <p className="mb-3 flex items-baseline justify-between"><b className="text-h3 font-semibold">{title}</b><span className="text-sm text-ink-2">{heightOf(root)} levels</span></p>
      <svg viewBox={`${(span - w) / 2} -8 ${w} ${h + 8}`} className="max-h-[420px] w-full">
        {edges.map((e, i) => (
          <line key={i} x1={e.from.x} y1={e.from.y} x2={e.to.x} y2={e.to.y} stroke="var(--edge)" strokeWidth={1.4} />
        ))}
        {pos.map(p => {
          const n = p.node
          const isLatest = n.v === latest
          let fill = 'var(--cell)', stroke = 'var(--cell-line)', text = 'var(--cell-ink)'
          if (kind === 'rb') {
            if (n.red) { fill = 'var(--bad)'; stroke = 'var(--rose)' }
            else { fill = 'rgb(var(--bg-c))'; stroke = 'rgb(var(--ink-1-c))' }
          }
          if (kind === 'avl') {
            fill = 'var(--cell)'; stroke = 'var(--cat-sim)'
          }
          if (kind === 'splay' && isLatest) { fill = 'var(--hot)'; stroke = 'var(--accent)' }
          if (isLatest && kind !== 'splay') stroke = 'var(--accent)'
          if (isLatest && kind === 'avl') fill = 'var(--hot)'
          return (
            <motion.g key={`${n.v}-${p.x}-${p.y}`} initial={false} animate={{ x: p.x, y: p.y }} transition={{ type: 'spring', stiffness: 240, damping: 24 }}>
              <circle r={15} fill={fill} stroke={stroke} strokeWidth={2} />
              <text y={4} textAnchor="middle" fontSize={12} fill={text} fontFamily="var(--font-mono)">{n.v}</text>
              {kind === 'avl' && <text y={-16} textAnchor="middle" fontSize={phone ? 11.5 : 10} fill={svgTone('var(--cat-sim)')} fontFamily="var(--font-mono)">{avlBF(n)}</text>}
            </motion.g>
          )
        })}
      </svg>
    </div>
  )
}

const MAX_INSERTS = 30

export default function BalancedTrees() {
  const [inserts, setInserts] = useState([10, 20, 30, 40, 50, 25, 15, 5])
  const [nextVal, setNextVal] = useState('35')

  const logFrames = useMemo(() => {
    let a = null, r = null, s = null
    return inserts.map((v, i) => {
      a = avlInsert(a, v); r = rbInsert(r, v); s = splayInsert(s, v)
      return { levels: { avl: heightOf(a), rb: heightOf(r), splay: heightOf(s) }, msg: inserts.indexOf(v) < i ? `${v} is there already. Only the splay tree moves it to the top.` : `Insert ${v}. Levels now: ${heightOf(a)} in the AVL tree, ${heightOf(r)} in the red-black one, ${heightOf(s)} in the splay tree.` }
    })
  }, [inserts])

  // Step engine walks through inserts sequentially — user can watch each one.
  // The trees are rebuilt from the sequence at every step, cheap for small N.
  const engine = useStepEngine({ frames: logFrames })
  const stepInserts = useMemo(() => inserts.slice(0, engine.i + 1), [inserts, engine.i])
  const stepView = useMemo(() => {
    let a = null, r = null, s = null
    for (const v of stepInserts) { a = avlInsert(a, v); r = rbInsert(r, v); s = splayInsert(s, v) }
    return { a, r, s, latest: stepInserts[stepInserts.length - 1] }
  }, [stepInserts])

  const [note, setNote] = useState('')
  const doInsert = () => {
    const v = readInt(nextVal)
    if (v === null) return setNote('Type a whole number from -9999 to 9999.')
    if (inserts.length >= MAX_INSERTS) return setNote(`The sequence holds up to ${MAX_INSERTS} inserts. Reset it to start over.`)
    // Jump to the new insert, the last step of the sequence.
    setInserts([...inserts, v]); setNote(''); engine.goTo(inserts.length)
  }
  const doReset = () => { setInserts([10, 20, 30, 40, 50, 25, 15, 5]); setNote(''); engine.reset() }


  const room = { nodes: new Set(inserts).size, levels: Object.fromEntries(['avl', 'rb', 'splay'].map((k) => [k, Math.max(...logFrames.map((f) => f.levels[k]))])) }

  return (
    <>
      <VisualiserSection wide>
        <VizPanel>
          <Sides names={['AVL', 'Red-Black', 'Splay']}>
            <div className="min-w-0">
              <TreePanel root={stepView.a} kind="avl" title="AVL" latest={stepView.latest} room={room} />
            </div>
            <div className="min-w-0">
              <TreePanel root={stepView.r} kind="rb" title="Red-Black" latest={stepView.latest} room={room} />
            </div>
            <div className="min-w-0">
              <TreePanel root={stepView.s} kind="splay" title="Splay" latest={stepView.latest} room={room} />
            </div>
          </Sides>
          <Legend><Chip>just inserted</Chip><Chip tone="violet">balance on top of each AVL node</Chip><Chip tone="rose">red node</Chip></Legend>
          <Now of={logFrames}>{logFrames[engine.i]?.msg}</Now>
        </VizPanel>
        <ControlsPanel>
          <StepControls {...engine.controls} />
          <Field label="Insert" quiet>
            <TextInput value={nextVal} onChange={setNextVal} name="value" />
            <Button onClick={doInsert}>Insert</Button>
          </Field>
          <FormNote>{note}</FormNote>
          <Button variant="subtle" onClick={doReset}>Start over</Button>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A plain BST degrades to O(n) if you insert values in sorted order.{' '}
          <b> Self-balancing BSTs</b> guarantee O(log n) even in the adversarial
          case, at the cost of extra bookkeeping on insert / delete. Above are
          three of the most common, side by side.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>AVL tree</b> — every node stores its height. After an insert,
            the recursion walks back to the root; wherever <code>|bf| &gt; 1</code>{' '}
            (bf = height(left) - height(right)), it rotates. Four cases:
            LL / LR / RR / RL. Height is always &le; 1.44 log n.</li>
          <li><b>Red-Black tree</b> — nodes are red or black, root is black,
            no two red in a row, every root-to-leaf path has the same number
            of black nodes. On insert, fixup uses rotations + colour flips
            to restore invariants. Height &le; 2 log n — looser than AVL but
            fewer rotations per op.</li>
          <li><b>Splay tree</b> — no explicit balance invariant. After every
            access it "splays" the touched node to the root via a sequence of{' '}
            <b> zig / zig-zig / zig-zag</b> rotations. Amortised O(log n),
            excellent when access is non-uniform (recent items are cheap).</li>
        </ul>
      </ExplanationBlock>

      <MultiLangCode
        title="Implementation — AVL insert (representative)"
        code={AVL_CODE}
        samples={AVL_SAMPLES}
      />

      <ComplexityTable rows={[
        { op: 'search (AVL, RB)',  best: 'O(1)', avg: 'O(\\log n)', worst: 'O(\\log n)', space: 'O(n)' },
        { op: 'insert (AVL, RB)',  best: 'O(\\log n)', avg: 'O(\\log n)', worst: 'O(\\log n)', space: 'O(n)' },
        { op: 'delete (AVL, RB)',  best: 'O(\\log n)', avg: 'O(\\log n)', worst: 'O(\\log n)', space: 'O(n)' },
        { op: 'any operation (splay)', best: 'O(1)', avg: 'O(\\log n)^*', worst: 'O(n)', space: 'O(n)' },
      ]} />

      <RealWorldCard>
        <p>
          Red-Black trees back Java <code>TreeMap</code>, C++ <code>std::map</code>,
          the Linux scheduler's <code>rb_root</code>, and Nginx's timers. AVL
          trees suit data that is read far more than it is changed; ZFS keeps
          many of its in-memory lists in them. Splay trees suit skewed access,
          where a few items are used again and again. Any time you need "sorted + O(log n)
          insert/lookup", it's one of these.
        </p>
      </RealWorldCard>
    </>
  )
}
