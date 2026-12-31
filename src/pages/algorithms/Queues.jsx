// Queues — enqueue / dequeue with two implementations side-by-side:
//   1. Logical FIFO strip (what the queue conceptually looks like)
//   2. Circular buffer ring (physical storage — head/tail wrap around)
// The whole point of showing both is that the second lets a
// queue live in a fixed slice of memory without ever shifting.

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ExplanationBlock, VisualiserSection, VizPanel, ControlsPanel, StepControls, useStepEngine,
  Field, TextInput, Now, Facts, Fact, MultiLangCode, ComplexityTable,
  RealWorldCard, svgTone,
} from '../../components/algorithms'
import { Button } from '../../components/ui'
import { QUEUE_CODE, QUEUE_SAMPLES } from './code/Queues'

const CAP = 8

// `line` on each frame is the 0-indexed pseudocode line it shows.
function planEnq(state, v) {
  const frames = []
  const { cbuf, head, tail, size } = state
  frames.push({ ...state, msg: `${v} is to stand at the end of the queue.`, touch: tail, line: 0 })
  if (size >= CAP) {
    frames.push({ ...state, msg: `All ${CAP} slots are taken, so the queue is full.`, err: true, line: 1 })
    return { frames, next: state }
  }
  const buf = [...cbuf]
  buf[tail] = v
  const newTail = (tail + 1) % CAP
  const next = { cbuf: buf, head, tail: newTail, size: size + 1 }
  frames.push({ ...next, msg: `Write ${v} into slot ${tail}, the tail. The tail moves on to slot ${newTail}.`, touch: tail, line: 2 })
  return { frames, next }
}

function planDeq(state) {
  const frames = []
  const { cbuf, head, tail, size } = state
  if (size === 0) {
    frames.push({ ...state, msg: 'The queue is empty, so there is nothing to take.', err: true, line: 7 })
    return { frames, next: state }
  }
  const v = cbuf[head]
  frames.push({ ...state, msg: `Take ${v} out of slot ${head}, the head: it has waited longest.`, touch: head, line: 8 })
  const buf = [...cbuf]; buf[head] = null
  const newHead = (head + 1) % CAP
  const next = { cbuf: buf, head: newHead, tail, size: size - 1 }
  frames.push({ ...next, msg: `Slot ${head} is free again, and the head moves on to slot ${newHead}.`, touch: head, line: 9 })
  return { frames, next }
}

/* ---------- render ---------- */

function CircularViz({ frame }) {
  if (!frame) return null
  const R = 90
  const cx = 120, cy = 120
  const slots = []
  for (let i = 0; i < CAP; i++) {
    const angle = (i / CAP) * Math.PI * 2 - Math.PI / 2
    const x = cx + R * Math.cos(angle)
    const y = cy + R * Math.sin(angle)
    slots.push({ i, x, y, v: frame.cbuf[i] })
  }
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="-8 -8 256 256" className="w-full max-w-[340px]">
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="var(--cell-line)" strokeDasharray="4 6" />
        {slots.map(s => {
          const filled = s.v != null
          const isHead = s.i === frame.head
          const isTail = s.i === frame.tail
          const isTouch = s.i === frame.touch
          const tone = isTouch ? 'var(--accent)' : isHead ? 'var(--cat-game)' : isTail ? 'var(--rose)' : filled ? 'var(--cell-line)' : 'var(--cell-line)'
          return (
            <g key={s.i}>
              <circle cx={s.x} cy={s.y} r={21} fill={filled ? 'var(--cell)' : 'rgb(var(--surface-1-c))'} stroke={tone} strokeWidth={2} />
              <text x={s.x} y={s.y + 5} textAnchor="middle" fontSize={15} fill={filled ? 'var(--cell-ink)' : 'rgb(var(--ink-3-c))'} fontFamily="var(--font-mono)">
                {filled ? s.v : s.i}
              </text>
            </g>
          )
        })}
        {(() => {
          const hAngle = (frame.head / CAP) * Math.PI * 2 - Math.PI / 2
          const tAngle = (frame.tail / CAP) * Math.PI * 2 - Math.PI / 2
          const hx = cx + (R + 32) * Math.cos(hAngle)
          const hy = cy + (R + 32) * Math.sin(hAngle)
          const tx = cx + (R + 32) * Math.cos(tAngle)
          const ty = cy + (R + 32) * Math.sin(tAngle)
          return (
            <>
              <text x={hx} y={hy + 3} textAnchor="middle" fontSize={12} fill={svgTone('var(--cat-game)')} fontFamily="var(--font-mono)">next</text>
              {frame.tail !== frame.head && (
                <text x={tx} y={ty + 3} textAnchor="middle" fontSize={12} fill={svgTone('var(--rose)')} fontFamily="var(--font-mono)">end</text>
              )}
            </>
          )
        })()}
      </svg>
    </div>
  )
}

function LinearViz({ frame }) {
  if (!frame) return null
  const order = []
  let idx = frame.head
  for (let i = 0; i < frame.size; i++) {
    order.push({ v: frame.cbuf[idx], pos: idx })
    idx = (idx + 1) % CAP
  }
  return (
    <div className="flex flex-col items-center min-h-[120px]">
      <div className="flex items-center gap-1 flex-wrap justify-center">
        <span className="mr-1 text-sm text-ink-2">next</span>
        <AnimatePresence>
          {order.length === 0 && <div className="px-2 text-base text-ink-2">Nobody is waiting</div>}
          {order.map((n, i) => (
            <motion.div
              key={`${n.pos}-${n.v}-${i}`}
              layout
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              className="flex h-12 w-12 items-center justify-center rounded-xl border-2 font-mono text-lg"
              style={{
                background: i === 0 ? 'var(--good)' : 'var(--cell)',
                borderColor: i === 0 ? 'var(--cat-game)' : 'var(--cell-line)',
                color: 'var(--cell-ink)',
              }}
            >
              {n.v}
            </motion.div>
          ))}
        </AnimatePresence>
        <span className="ml-1 text-sm text-ink-2">end</span>
      </div>
      <Facts><Fact label="Waiting">{frame.size} of {CAP}</Fact><Fact label="Next out" tone="emerald">{order[0]?.v ?? '–'}</Fact></Facts>
    </div>
  )
}

export default function Queues() {
  const [state, setState] = useState(() => ({
    cbuf: [11, 22, 33, null, null, null, null, null],
    head: 0, tail: 3, size: 3,
  }))
  const [enqVal, setEnqVal] = useState('77')
  const [frames, setFrames] = useState(() => [{
    cbuf: [11, 22, 33, null, null, null, null, null], head: 0, tail: 3, size: 3, msg: 'Press Play for an example, or try it yourself.',
  }])
  const engine = useStepEngine({ frames, demo: () => doEnq() })
  const current = frames[engine.i]

  const activeLine = current?.line ?? -1

  const doEnq = () => {
    const v = enqVal.trim()
    if (!v) { setFrames([{ ...state, msg: 'Type a value first.', err: true }]); engine.reset(); return }
    const { frames: f, next } = planEnq(state, v)
    setFrames(f); setState(next); engine.reset()
  }
  const doDeq = () => {
    const { frames: f, next } = planDeq(state)
    setFrames(f); setState(next); engine.reset()
  }
  const doReset = () => {
    const s = { cbuf: [11, 22, 33, null, null, null, null, null], head: 0, tail: 3, size: 3 }
    setState(s); setFrames([{ ...s, msg: 'Back at the beginning.' }]); engine.reset()
  }

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <CircularViz frame={current} />
            <LinearViz frame={current} />
          </div>
          <Now err={current?.err || current?.ok === false}>{current?.msg}</Now>
        </VizPanel>

        <ControlsPanel>
          <StepControls {...engine.controls} />
          <Field label="Enqueue" quiet>
            <TextInput value={enqVal} onChange={setEnqVal} name="value" maxLength={4} />
            <Button onClick={doEnq}>Enqueue</Button>
          </Field>

          <Button onClick={doDeq}>Dequeue</Button>
          <Button variant="subtle" onClick={doReset}>Start over</Button>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A <b>queue</b> is a FIFO (First-In-First-Out) collection. The first
          element to go in is the first to come out — like a line at a coffee
          shop. Two operations: <code>enqueue</code> at the tail,{' '}
          <code>dequeue</code> at the head. Both are O(1) with the right storage.
        </p>
        <p>
          The naive implementation — array + shift — makes dequeue O(n) because
          you have to slide every remaining element left. A{' '}
          <b>circular buffer</b> fixes this by keeping the storage array
          stationary and moving two indices: <code>head</code> (next to read)
          and <code>tail</code> (next to write). When either index reaches
          the end, it wraps back to 0. That's why circular queues are the
          bread-and-butter of embedded systems, kernel schedulers, and
          ring-buffer audio pipelines — no allocations, cache-friendly.
        </p>
        <p>
          The drawing shows the same queue twice: the ring is the storage,
          where head and tail slide around, and the strip is the order in
          which the values leave.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Invariant:</b> after N enqueues and M dequeues, size = N - M and
            0 &le; head, tail &lt; CAP.</li>
          <li><b>Edge case:</b> when head == tail the buffer is either full or empty —
            distinguish via <code>size</code>.</li>
        </ul>
      </ExplanationBlock>

      <MultiLangCode
        title="Implementation — circular-buffer queue"
        code={QUEUE_CODE}
        samples={QUEUE_SAMPLES}
        activeLines={{ pseudo: activeLine }}
      />

      <ComplexityTable rows={[
        { op: 'enqueue', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
        { op: 'dequeue', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
        { op: 'peek', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
        { op: 'search', best: 'O(1)', avg: 'O(n)', worst: 'O(n)', space: 'O(n)' },
      ]} />

      <RealWorldCard>
        <p>
          Every OS scheduler puts runnable processes in a queue (usually one per
          priority level). Message brokers — Kafka, RabbitMQ, SQS — are
          distributed queues at their core. BFS traversal uses a queue. Every
          audio driver and DMA buffer is a ring buffer (fixed-capacity circular
          queue). BFS on unweighted graphs is optimal precisely because the
          queue enforces "process every node at depth k before any node at
          depth k+1."
        </p>
      </RealWorldCard>
    </>
  )
}
