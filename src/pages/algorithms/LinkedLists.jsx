// Linked Lists — singly + doubly with pointer-rerouting animation.
//
// Interactive:
//   - insert head / tail / at index
//   - delete at index
//   - reverse (singly) / swap prev-next pointers (doubly)
//   - toggle singly <-> doubly to see the extra backward arrow
//
// Correctness notes:
//   - "Reverse" for singly uses the three-pointer walk
//     (prev / curr / next). We emit a frame per iteration so the
//     user can watch the direction flip one node at a time.
//   - Doubly-linked delete correctly rewires both prev.next and
//     next.prev; head/tail edges are handled explicitly.

import { useState } from 'react'
import {
  ExplanationBlock, VisualiserSection, VizPanel, ControlsPanel, StepControls, useStepEngine,
  Field, TextInput, Choice, Now, Facts, Fact, MultiLangCode, ComplexityTable,
  RealWorldCard, readInt,
} from '../../components/algorithms'
import { Button } from '../../components/ui'
import { motion } from 'framer-motion'
import { LL_INSERT_CODE, LL_REVERSE_CODE, LL_INSERT_SAMPLES, LL_REVERSE_SAMPLES } from './code/LinkedLists'

/* ---------- data model ----------
   Store list as a flat array of {id, value} nodes and a separate
   `links` map from id → {next, prev} so we can rewire pointers
   without moving DOM nodes around. That's how you get the smooth
   arrow-flip animation: the boxes stay put, only the arrows move. */

let NODE_ID = 1
const mk = (v) => ({ id: NODE_ID++, v })

function toArray(nodes, links, headId) {
  const out = []
  let cur = headId
  const guard = new Set()
  while (cur != null && !guard.has(cur)) {
    guard.add(cur)
    const n = nodes.find(n => n.id === cur)
    if (!n) break
    out.push(n)
    cur = links[cur]?.next ?? null
  }
  return out
}

// `line` is the 0-indexed pseudocode line of insertAt() or reverse(). Delete has none.
function snap(nodes, links, headId, msg, touch, line) {
  return { line, nodes: nodes.map(n => ({ ...n })), links: JSON.parse(JSON.stringify(links)), headId, msg, touch }
}

// `prev` pointers for a list that was only linked forwards so far.
function withPrev(nodes, links, headId) {
  const out = JSON.parse(JSON.stringify(links))
  toArray(nodes, links, headId).forEach((n, i, list) => { out[n.id].prev = list[i - 1]?.id ?? null })
  return out
}

function planInsert(nodes, links, headId, doubly, idx, value) {
  const length = toArray(nodes, links, headId).length
  if (idx < 0 || idx > length) {
    return { frames: [{ ...snap(nodes, links, headId, `Index ${idx} does not work. It can be 0 to ${length}.`), err: true }], headId, nodes, links }
  }
  const nn = mk(value)
  const newNodes = [...nodes, nn]
  const newLinks = { ...links, [nn.id]: { next: null, prev: null } }
  const frames = []
  frames.push(snap(newNodes, newLinks, headId, `${value} gets a node of its own. It is to stand at index ${idx}.`, nn.id, 0))
  const list = toArray(nodes, links, headId)
  if (idx <= 0 || list.length === 0) {
    // head insert
    newLinks[nn.id].next = headId
    if (doubly && headId != null) newLinks[headId] = { ...newLinks[headId], prev: nn.id }
    frames.push(snap(newNodes, newLinks, nn.id, headId == null ? 'The list was empty, so the new node is its head.' : 'The new node points to the old head, and is the head from now on.', nn.id, 3))
    return { frames, headId: nn.id, nodes: newNodes, links: newLinks }
  }
  if (idx >= list.length) {
    // tail insert
    const tail = list[list.length - 1]
    newLinks[tail.id] = { ...newLinks[tail.id], next: nn.id }
    if (doubly) newLinks[nn.id].prev = tail.id
    frames.push(snap(newNodes, newLinks, headId, `The last node, ${tail.v}, points to the new one now.`, nn.id, 9))
    return { frames, headId, nodes: newNodes, links: newLinks }
  }
  // middle: after list[idx-1], before list[idx]
  const before = list[idx - 1]
  const after = list[idx]
  newLinks[before.id] = { ...newLinks[before.id], next: nn.id }
  newLinks[nn.id].next = after.id
  if (doubly) {
    newLinks[nn.id].prev = before.id
    newLinks[after.id] = { ...newLinks[after.id], prev: nn.id }
  }
  frames.push(snap(newNodes, newLinks, headId, `${before.v} points to ${value}, and ${value} points to ${after.v}. No other node has moved.`, nn.id, 9))
  return { frames, headId, nodes: newNodes, links: newLinks }
}

function planDelete(nodes, links, headId, doubly, idx) {
  const list = toArray(nodes, links, headId)
  const frames = []
  if (idx < 0 || idx >= list.length) {
    const msg = list.length === 0 ? 'The list is empty, so there is nothing to delete.' : `Index ${idx} does not work. It can be 0 to ${list.length - 1}.`
    return { frames: [{ ...snap(nodes, links, headId, msg), err: true }], headId, nodes, links }
  }
  const target = list[idx]
  const before = idx > 0 ? list[idx - 1] : null
  const after = list[idx + 1] || null
  frames.push(snap(nodes, links, headId, `${target.v} at index ${idx} is to go.`, target.id))
  const newLinks = JSON.parse(JSON.stringify(links))
  if (before) {
    newLinks[before.id].next = after?.id ?? null
    if (doubly && after) newLinks[after.id].prev = before.id
    frames.push(snap(nodes, newLinks, headId, after ? `${before.v} points past it now, to ${after.v}.` : `${before.v} points to nothing now: it is the last one.`, before.id))
  } else {
    // deleting head
    if (doubly && after) newLinks[after.id].prev = null
    frames.push(snap(nodes, newLinks, after?.id ?? null, after ? `${after.v} is the head now.` : 'The list is empty now.', after?.id))
    const newNodes = nodes.filter(n => n.id !== target.id)
    delete newLinks[target.id]
    return { frames, headId: after?.id ?? null, nodes: newNodes, links: newLinks }
  }
  const newNodes = nodes.filter(n => n.id !== target.id)
  delete newLinks[target.id]
  frames.push(snap(newNodes, newLinks, headId, `${target.v} is out of the list, and no other node has moved.`, before?.id))
  return { frames, headId, nodes: newNodes, links: newLinks }
}

function planReverse(nodes, links, headId, doubly) {
  const frames = []
  frames.push(snap(nodes, links, headId, 'Turn the arrows round, one node after the other.', undefined, 0))
  let prev = null
  let curr = headId
  const newLinks = JSON.parse(JSON.stringify(links))
  // Mid-reversal the list is in two halves, so a walk from the head no
  // longer reaches every node. Keep the boxes in their original order.
  const order = toArray(nodes, links, headId).map(n => n.id)
  while (curr != null) {
    const nxt = newLinks[curr].next
    newLinks[curr].next = prev
    if (doubly) newLinks[curr].prev = nxt
    frames.push({ ...snap(nodes, newLinks, headId, `${nodes.find(n => n.id === curr).v} ${prev == null ? 'points to nothing: it will be the last one' : `points back to ${nodes.find(n => n.id === prev).v} now`}.`, curr, 5), order })
    prev = curr
    curr = nxt
  }
  frames.push(snap(nodes, newLinks, prev, prev == null ? 'The list is empty.' : `Every arrow is turned, and ${nodes.find(n => n.id === prev).v} is the head now.`, prev, 8))
  return { frames, headId: prev, nodes, links: newLinks }
}

/* ---------- render ---------- */

// Pointers that cross the gap between two neighbouring boxes.
function gapArrows(links, a, b) {
  const next = links[a].next === b ? '→' : links[b].next === a ? '←' : '✕'
  const left = links[b].prev === a, right = links[a].prev === b
  return { next, prev: left && right ? '⇄' : right ? '→' : left ? '←' : '' }
}

const NODE = 'h-14 w-[72px] sm:h-[68px] sm:w-[100px]'
// The room for the longest list of these steps, so that nothing below moves.
function Room({ most }) {
  return (
    <div aria-hidden className="invisible col-start-1 row-start-1 flex flex-wrap items-center justify-center">
      {Array.from({ length: most }, (_, i) => <div key={i} className="flex"><div className={NODE} />{i < most - 1 ? <span className="px-1 text-xl">→</span> : <span className="ml-2 font-mono text-sm">→ null</span>}</div>)}
    </div>
  )
}

function ListViz({ frame, doubly, most }) {
  if (!frame) return null
  const { links, order } = frame
  const list = order
    ? order.map(id => frame.nodes.find(n => n.id === id))
    : toArray(frame.nodes, links, frame.headId)
  const head = list.find(n => n.id === frame.headId)
  return (
    <div className="w-full min-h-[240px] flex flex-col items-center justify-center py-6">
      {list.length === 0 && <div className="text-ink-3 text-sm">The list is empty.</div>}
      <div className="grid">
      <Room most={most} />
      <div className="col-start-1 row-start-1 flex flex-wrap content-start items-center justify-center gap-y-1">
        {list.length > 1 && links[list[0].id].next == null && (
          <div className="mr-2 font-mono text-sm text-ink-2">null ←</div>
        )}
        {list.map((n, i) => {
          const isTouch = n.id === frame.touch
          const gap = i < list.length - 1 ? gapArrows(links, n.id, list[i + 1].id) : null
          return (
            <div key={n.id} className="flex items-center">
              <motion.div
                layout
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                className={`relative flex items-center justify-center rounded-2xl border-2 font-mono text-xl ${NODE}`}
                style={{
                  background: isTouch ? 'var(--hot)' : 'var(--cell)',
                  borderColor: isTouch ? 'var(--accent)' : 'var(--cell-line)',
                  boxShadow: isTouch ? '0 0 22px rgba(251,191,36,0.45)' : 'none',
                }}
              >
                <div className="flex items-baseline gap-1">
                  <span className={'text-ink-1'}>{n.v}</span>
                  
                </div>
              </motion.div>
              {gap && (
                <div className="flex flex-col items-center px-1">
                  <span className={gap.next === '←' ? 'text-xl text-accent' : 'text-xl text-ink-2'}>{gap.next}</span>
                  {doubly && <span className="-mt-2 text-xl text-ink-2">{gap.prev}</span>}
                </div>
              )}
            </div>
          )
        })}
        {list.length > 0 && links[list[list.length - 1].id].next == null && (
          <div className="ml-2 font-mono text-sm text-ink-2">→ null</div>
        )}
      </div>
      </div>
      <Facts><Fact label="First">{head?.v ?? '–'}</Fact><Fact label="Last">{list[list.length - 1]?.v ?? '–'}</Fact><Fact label="Length">{list.length}</Fact></Facts>
    </div>
  )
}

/* ---------- page ---------- */

export default function LinkedLists() {
  const [doubly, setDoubly] = useState(false)
  const [nodes, setNodes] = useState(() => {
    NODE_ID = 1
    return [mk(3), mk(8), mk(15), mk(21)]
  })
  const [links, setLinks] = useState(() => ({
    1: { next: 2, prev: null },
    2: { next: 3, prev: 1 },
    3: { next: 4, prev: 2 },
    4: { next: null, prev: 3 },
  }))
  const [headId, setHeadId] = useState(1)

  const [insertIdx, setInsertIdx] = useState('1')
  const [insertVal, setInsertVal] = useState('42')
  const [delIdx, setDelIdx] = useState('2')

  const [frames, setFrames] = useState([snap(nodes, links, headId, 'Press Play for an example, or try it yourself.')])
  const [mode, setMode] = useState('insert') // insert | delete | reverse
  const engine = useStepEngine({ frames, demo: () => doInsert() })
  const current = frames[engine.i]

  const activeLine = current?.line ?? -1

  const commit = (plan) => {
    setFrames(plan.frames)
    setNodes(plan.nodes)
    setLinks(plan.links)
    setHeadId(plan.headId)
    engine.reset()
  }

  const reject = (msg) => {
    setFrames([{ ...snap(nodes, links, headId, msg), err: true }])
    engine.reset()
  }
  const doInsert = () => {
    const i = readInt(insertIdx), v = readInt(insertVal)
    if (v === null) return reject('The value must be a whole number from -9999 to 9999.')
    if (i === null) return reject('The index must be a whole number.')
    setMode('insert')
    commit(planInsert(nodes, links, headId, doubly, i, v))
  }
  const doDelete = () => {
    const i = readInt(delIdx)
    if (i === null) return reject('The index must be a whole number.')
    setMode('delete')
    commit(planDelete(nodes, links, headId, doubly, i))
  }
  const pickType = (next) => {
    if (next === doubly) return
    const ls = next ? withPrev(nodes, links, headId) : links
    setDoubly(next)
    setLinks(ls)
    setFrames([snap(nodes, ls, headId, next ? 'Now every node also knows the one before it.' : 'Now every node only knows the one after it.')])
    engine.reset()
  }
  const doReverse = () => {
    setMode('reverse')
    commit(planReverse(nodes, links, headId, doubly))
  }
  const doReset = () => {
    NODE_ID = 5
    const ns = [ {id:1,v:3},{id:2,v:8},{id:3,v:15},{id:4,v:21} ]
    const ls = {
      1:{next:2,prev:null}, 2:{next:3,prev:1},
      3:{next:4,prev:2}, 4:{next:null,prev:3},
    }
    setNodes(ns); setLinks(ls); setHeadId(1)
    setFrames([snap(ns, ls, 1, 'Back at the beginning.')])
    engine.reset()
  }

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <ListViz frame={current} doubly={doubly} most={Math.max(5, ...frames.map((f) => f.order?.length ?? f.nodes.length))} />
          <Now err={current?.err || current?.ok === false}>{current?.msg}</Now>
        </VizPanel>

        <ControlsPanel>
          <StepControls {...engine.controls} />
          <Field label="Links">
            <Choice options={[['one', 'One way'], ['two', 'Both ways']]} value={doubly ? 'two' : 'one'} onChange={(k) => pickType(k === 'two')} />
          </Field>

          <Field label="Insert" quiet>
            <div className="grid grid-cols-2 gap-2">
              <TextInput value={insertIdx} onChange={setInsertIdx} name="index" />
              <TextInput value={insertVal} onChange={setInsertVal} name="value" />
            </div>
            <Button onClick={doInsert}>Insert</Button>
          </Field>

          <Field label="Delete" quiet>
            <TextInput value={delIdx} onChange={setDelIdx} name="index" />
            <Button onClick={doDelete}>Delete</Button>
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Button onClick={doReverse}>Reverse</Button>
            <Button variant="subtle" onClick={doReset}>Start over</Button>
          </div>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A linked list stores each element in its own <b>node</b> along with a{' '}
          <b>pointer</b> to the next node. The nodes don't have to live next to
          each other in memory — that's the whole point. Insertions and
          deletions in the middle become O(1) once you already have a pointer to
          the neighbour, because you're just rewiring two arrows.
        </p>
        <p>
          The cost you pay: <b>no random access</b>. To read the k-th element
          you have to walk k pointers. And every extra pointer means bad cache
          behaviour — the CPU can't prefetch nodes that live at random addresses.
          A well-tuned array will out-run a linked list on most modern hardware
          unless the workload is genuinely dominated by mid-list mutations.
        </p>
        <p>
          <b>Singly vs doubly:</b> a doubly-linked list also stores a{' '}
          <code>prev</code> pointer, which makes deletion O(1) once you have the
          node (you don't need to walk from the head to find its predecessor).
          Every OS process queue, most LRU caches, and the browser's DOM
          document (children as siblings) are doubly-linked.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Invariant:</b> exactly one node has <code>prev == null</code> (head) and one has <code>next == null</code> (tail); every other pointer chain leads to the tail.</li>
          <li><b>Edge cases:</b> deleting the head means updating the head reference; a doubly-linked delete has to fix both neighbours.</li>
        </ul>
      </ExplanationBlock>

      <MultiLangCode
        title={mode === 'reverse' ? 'Implementation — reverse (singly)' : 'Implementation — insertAt (singly)'}
        code={mode === 'reverse' ? LL_REVERSE_CODE : LL_INSERT_CODE}
        samples={mode === 'reverse' ? LL_REVERSE_SAMPLES : LL_INSERT_SAMPLES}
        activeLines={{ pseudo: activeLine }}
      />

      <ComplexityTable rows={[
        { op: 'access k-th', best: 'O(1)', avg: 'O(n)', worst: 'O(n)', space: 'O(n)' },
        { op: 'insert head', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
        { op: 'insert tail', best: 'O(1)', avg: 'O(1)^*', worst: 'O(n)', space: 'O(n)' },
        { op: 'delete (have node)', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
        { op: 'reverse', best: 'O(n)', avg: 'O(n)', worst: 'O(n)', space: 'O(1)' },
      ]} />

      <RealWorldCard>
        <p>
          Doubly-linked lists back the browser's DOM sibling structure, the
          Linux kernel's task queues (<code>list_head</code>), and most LRU
          caches — the ability to unlink an arbitrary node in O(1) is exactly
          what a cache eviction path needs. Singly-linked lists show up in
          Lisp/Scheme cons cells, functional immutable structures (linked
          "spines" over persistent trees), and hash-table separate chaining.
        </p>
      </RealWorldCard>
    </>
  )
}
