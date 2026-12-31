// Fenwick Tree — a.k.a. Binary Indexed Tree (BIT).
//
// Simpler and smaller than a segment tree, only supports prefix sum
// (and by extension range sum via prefix[r] - prefix[l-1]) + point
// update. Both O(log n). The whole trick is the "low bit" — the
// least significant 1-bit of the index — which controls how far each
// step jumps.
//
// Interactive:
//   - Point update (delta)
//   - Prefix sum query up to index r
//   - Range sum via two prefix queries
// The viz highlights the exact BIT nodes touched, drawn as a bar
// chart of responsibility ranges so users can see WHY the low-bit
// trick produces O(log n) jumps.

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ExplanationBlock, VisualiserSection, VizPanel, ControlsPanel, StepControls, useStepEngine,
  Field, TextInput, Now, Facts, Fact, MultiLangCode, ComplexityTable,
  RealWorldCard, readInt, usePhone,
} from '../../components/algorithms'
import { Button } from '../../components/ui'
import { BIT_CODE, BIT_SAMPLES } from './code/FenwickTrees'

const lowbit = (x) => x & -x

function buildBIT(arr) {
  const n = arr.length
  const bit = new Array(n + 1).fill(0)
  const update = (i, d) => { for (; i <= n; i += lowbit(i)) bit[i] += d }
  arr.forEach((v, idx) => update(idx + 1, v))
  return bit
}

// `line` on each frame is the 0-indexed pseudocode line it shows.
function planUpdate(bit, arr, idx, delta) {
  const frames = []
  const n = arr.length
  const b = [...bit]
  const newArr = [...arr]; newArr[idx] += delta
  // Each frame keeps the tree as it stands at that step.
  frames.push({ line: 0, msg: `Index ${idx} changes by ${delta > 0 ? '+' : ''}${delta}. Every bar that contains it has to change too.`, touch: null, bit, arr })
  let i = idx + 1
  while (i <= n) {
    b[i] += delta
    frames.push({ touch: i, line: 2, msg: `Bar ${i} contains it: ${b[i]} now. ${i + lowbit(i) <= n ? `The next one is ${i} + ${lowbit(i)} = ${i + lowbit(i)}.` : 'It was the last one.'}`, jump: lowbit(i), bit: [...b], arr: newArr })
    i += lowbit(i)
  }
  frames.push({ msg: 'All bars that contain it are right again.', touch: null, bit: b, arr: newArr })
  return { frames, newBit: b, newArr }
}

function planPrefix(bit, r, first = `Add up everything from index 0 to ${r}.`) {
  const frames = []
  frames.push({ line: 5, msg: first, touch: null })
  let sum = 0
  let i = r + 1
  while (i > 0) {
    sum += bit[i]
    frames.push({ touch: i, line: 8, msg: `Bar ${i} holds ${bit[i]}, for ${lowbit(i) === 1 ? 'one value' : `${lowbit(i)} values`}. So far ${sum}. ${i - lowbit(i) ? `Go on at ${i} − ${lowbit(i)} = ${i - lowbit(i)}.` : 'Nothing is left.'}`, jump: -lowbit(i), take: true })
    i -= lowbit(i)
  }
  frames.push({ line: 10, msg: `From index 0 to ${r} the sum is ${sum}.`, touch: null, result: sum })
  return { frames, result: sum }
}

/* ---------- render ---------- */

function BitChart({ bit, arr, activeSet, takeSet }) {
  // Each BIT index covers a range of the underlying array; draw that
  // range as a horizontal bar so it's obvious why the responsibilities
  // form a binary tree of ranges.
  const n = arr.length, phone = usePhone()
  const bars = []
  for (let i = 1; i <= n; i++) {
    const lb = lowbit(i)
    const lo = i - lb, hi = i - 1
    bars.push({ i, lo, hi, val: bit[i], width: lb })
  }
  const W = phone ? 326 : 460, H_ROW = 24
  const cellW = W / n
  const yPos = (i) => {
    // Sort bars: higher lowbit = higher row so shorter bars sit at bottom.
    const order = [...bars].sort((a, b) => a.width - b.width || a.i - b.i)
    return order.findIndex(b => b.i === i) * H_ROW + 18
  }
  return (
    <svg viewBox={`0 0 ${W + 32} ${bars.length * H_ROW + 40}`} className="w-full">
      {/* index labels along the top */}
      {arr.map((v, i) => (
        <g key={`hdr-${i}`}>
          <text x={i * cellW + cellW / 2 + 16} y={10} fontSize={phone ? 13 : 11} textAnchor="middle" fill="rgb(var(--ink-2-c))" fontFamily="var(--font-mono)">{i}</text>
          <text x={i * cellW + cellW / 2 + 16} y={bars.length * H_ROW + 32} fontSize={phone ? 13 : 11} textAnchor="middle" fill="rgb(var(--ink-1-c))" fontFamily="var(--font-mono)">{v}</text>
        </g>
      ))}
      {bars.map((b) => {
        const x = b.lo * cellW + 16
        const w = (b.hi - b.lo + 1) * cellW
        const y = yPos(b.i)
        const isActive = activeSet.has(b.i)
        const isTake = takeSet.has(b.i)
        const bg = isActive ? 'var(--hot)' : isTake ? 'var(--good)' : 'var(--cell)'
        const stroke = isActive ? 'var(--accent)' : isTake ? 'var(--cat-game)' : 'var(--cell-line)'
        return (
          <motion.g key={`b-${b.i}`} initial={false} animate={{ y }} transition={{ type: 'spring', stiffness: 220, damping: 24 }}>
            <rect x={x} width={w - 2} height={H_ROW - 4} fill={bg} stroke={stroke} rx={7} />
            <text x={x + w / 2} y={H_ROW / 2 + 4} fontSize={phone ? Math.min(13, (w - 6) / (`${b.i}: ${b.val}`.length * 0.6)) : 12} textAnchor="middle" fill="var(--cell-ink)" fontFamily="var(--font-mono)">
              {b.i}: {b.val}
            </text>
          </motion.g>
        )
      })}
    </svg>
  )
}

const INITIAL = [3, 5, 2, 7, 4, 1, 6, 8]

export default function FenwickTrees() {
  const [arr, setArr] = useState(INITIAL)
  const bit = useMemo(() => buildBIT(arr), [arr])
  const [ui, setUi] = useState('3')
  const [ud, setUd] = useState('4')
  const [pr, setPr] = useState('5')
  const [rl, setRl] = useState('1')
  const [rr, setRr] = useState('5')
  const [frames, setFrames] = useState([{ msg: 'Press Play for an example, or try it yourself.' }])
  const [mode, setMode] = useState('update')
  const [pendingBit, setPendingBit] = useState(null)
  const [pendingArr, setPendingArr] = useState(null)
  const engine = useStepEngine({ frames, demo: () => doRange() })
  const current = frames[engine.i]

  const activeSet = useMemo(() => {
    const s = new Set()
    for (let k = 0; k <= engine.i; k++) {
      const f = frames[k]; if (f?.touch != null) s.add(f.touch)
    }
    if (current?.touch != null) s.clear(), s.add(current.touch)
    return s
  }, [frames, engine.i, current])
  const takeSet = useMemo(() => {
    const s = new Set()
    frames.slice(0, engine.i + 1).forEach(f => { if (f.take) s.add(f.touch) })
    return s
  }, [frames, engine.i])

  // An update is a preview until it is committed. The next operation works
  // on what is on screen, so it commits the pending update first.
  const liveArr = pendingArr || arr, liveBit = pendingBit || bit
  const last = arr.length - 1
  const show = (frames, nextMode) => { setFrames(frames); setMode(nextMode); engine.reset() }
  const reject = (msg) => show([{ msg, err: true, bit: liveBit, arr: liveArr }], mode)
  const keep = () => { setArr(liveArr); setPendingBit(null); setPendingArr(null) }

  const doUpdate = () => {
    const i = readInt(ui, 0, last), d = readInt(ud)
    if (i === null) return reject(`The index must be a whole number from 0 to ${last}.`)
    if (d === null) return reject('The change must be a whole number from -9999 to 9999.')
    const { frames, newBit, newArr } = planUpdate(liveBit, liveArr, i, d)
    keep()
    setPendingBit(newBit); setPendingArr(newArr)
    show(frames, 'update')
  }
  const doPrefix = () => {
    const r = readInt(pr, 0, last)
    if (r === null) return reject(`The end must be a whole number from 0 to ${last}.`)
    keep()
    show(planPrefix(liveBit, r).frames, 'prefix')
  }
  const doRange = () => {
    const l = readInt(rl, 0, last), r = readInt(rr, 0, last)
    if (l === null || r === null || l > r) return reject(`Both ends lie between 0 and ${last}, the first one not behind the second.`)
    keep()
    // prefix(r) - prefix(l-1)
    const A = planPrefix(liveBit, r)
    const B = l === 0 ? { frames: [], result: 0 } : planPrefix(liveBit, l - 1, `Too much: everything before index ${l} has to go again.`)
    show([
      ...A.frames, ...B.frames,
      { msg: `From index ${l} to ${r}: ${A.result} − ${B.result} = ${A.result - B.result}.`, result: A.result - B.result },
    ], 'range')
  }
  const commit = () => { keep(); show([{ msg: 'The change is kept.' }], mode) }
  const doReset = () => {
    setArr(INITIAL); setPendingBit(null); setPendingArr(null)
    show([{ msg: 'Back at the beginning.' }], mode)
  }

  const activeLine = current?.line ?? -1

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <BitChart bit={current?.bit || bit} arr={current?.arr || arr} activeSet={activeSet} takeSet={takeSet} />
          <Facts>
            <Fact label="Values">{arr.length}</Fact>
            <Fact label="Steps at most">{Math.ceil(Math.log2(arr.length))}</Fact>
            <Fact label="Result" tone="emerald">{current?.result ?? '–'}</Fact>
          </Facts>
          <Now err={current?.err || current?.ok === false}>{current?.msg}</Now>
        </VizPanel>

        <ControlsPanel>
          <StepControls {...engine.controls} />
          <Field label="Point update" quiet>
            <div className="grid grid-cols-2 gap-2">
              <TextInput value={ui} onChange={setUi} name="index" />
              <TextInput value={ud} onChange={setUd} name="add" />
            </div>
            <Button onClick={doUpdate}>Update</Button>
            <Button onClick={commit} disabled={!pendingArr}>Keep the change</Button>
          </Field>

          <Field label="Prefix sum" quiet>
            <TextInput value={pr} onChange={setPr} name="to" />
            <Button onClick={doPrefix}>Prefix Sum</Button>
          </Field>

          <Field label="Range sum" quiet>
            <div className="grid grid-cols-2 gap-2">
              <TextInput value={rl} onChange={setRl} name="from" />
              <TextInput value={rr} onChange={setRr} name="to" />
            </div>
            <Button onClick={doRange}>Range Sum</Button>
          </Field>

          <Button variant="subtle" onClick={doReset}>Start over</Button>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A <b>Binary Indexed Tree</b> (Fenwick) is a compact structure for
          prefix sums with point updates: both O(log n). It uses only <b>n + 1</b>{' '}
          integers of extra space (vs ~4n for a segment tree). The whole
          thing runs on one trick — the <b>lowbit</b> function{' '}
          <code> i &amp; -i</code>, which extracts the least significant
          1-bit of i.
        </p>
        <p>
          <b>Interpretation:</b> bit[i] stores the sum of arr[i - low(i) + 1 ..
          i], counting the array from 1. That range is exactly 2<sup>k</sup> long, where k is the position
          of the low bit. So bit[6] (=110b) covers 2 elements; bit[8] (=1000b)
          covers 8; bit[3] (=11b) covers 1. The chart above draws each bit
          index as a bar over the range it covers.
        </p>
        <p>
          <b>Update</b> walks upward, adding lowbit each time — that's how it
          reaches every ancestor that contains i. <b>Prefix sum</b> walks
          downward, subtracting lowbit each time — that skips over already-
          accounted-for ranges. Both paths visit at most ⌊log₂ n⌋ + 1 nodes.
        </p>
      </ExplanationBlock>

      <MultiLangCode
        title="Implementation — BIT update / prefix"
        code={BIT_CODE}
        samples={BIT_SAMPLES}
        activeLines={{ pseudo: activeLine }}
      />

      <ComplexityTable rows={[
        { op: 'build',       best: 'O(n)',        avg: 'O(n)',        worst: 'O(n)',        space: 'O(n)' },
        { op: 'point update', best: 'O(\\log n)', avg: 'O(\\log n)', worst: 'O(\\log n)', space: 'O(n)' },
        { op: 'prefix sum',   best: 'O(\\log n)', avg: 'O(\\log n)', worst: 'O(\\log n)', space: 'O(n)' },
        { op: 'range sum',    best: 'O(\\log n)', avg: 'O(\\log n)', worst: 'O(\\log n)', space: 'O(n)' },
      ]} />

      <RealWorldCard>
        <p>
          BITs are competitive-programming's favourite tool for order-statistics
          problems (count inversions, k-th smallest online) because they nail
          both memory (n words) and cache locality (a flat array).
          They fit any running count that also changes: live leaderboards
          ("how many players score above x?"), cumulative histograms, and the
          adaptive arithmetic coders that Peter Fenwick designed them for.
        </p>
      </RealWorldCard>
    </>
  )
}
