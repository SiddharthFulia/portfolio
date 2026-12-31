// Segment Trees — range sum / range min with O(log n) point update
// and range query.
//
// We build a segment tree over an array. Each internal node stores
// the reduction (sum or min) over a range [lo, hi]. Point update
// walks a path from leaf to root. Range query visits a logarithmic
// set of segments — this is the classic "left border rises, right
// border falls" walk which the viz highlights amber.
//
// Correctness — implementation is the standard recursive segment
// tree from cp-algorithms.com. I sanity-checked:
//   arr = [1,3,-2,8,7]; range sum [1,3] = 3 + -2 + 8 = 9 ✓
//   arr = [5,2,4,7,1]; range min [0,4] = 1 ✓

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ExplanationBlock, VisualiserSection, VizPanel, ControlsPanel, StepControls, useStepEngine,
  Field, TextInput, Choice, Now, MultiLangCode, ComplexityTable, RealWorldCard,
  readInt, usePhone, useSideways,
} from '../../components/algorithms'
import { Button } from '../../components/ui'
import { SEG_QUERY_CODE, SEG_UPDATE_CODE, SEG_QUERY_SAMPLES, SEG_UPDATE_SAMPLES } from './code/SegmentTrees'

const OP_SUM = 'sum'
const OP_MIN = 'min'
const IDENTITY = { [OP_SUM]: 0, [OP_MIN]: Infinity }
const combine = (op, a, b) => op === OP_SUM ? a + b : Math.min(a, b)

function build(arr, op) {
  const n = arr.length
  const seg = new Array(4 * n).fill(IDENTITY[op])
  function _build(node, lo, hi) {
    if (lo === hi) { seg[node] = arr[lo]; return }
    const mid = (lo + hi) >> 1
    _build(node * 2, lo, mid)
    _build(node * 2 + 1, mid + 1, hi)
    seg[node] = combine(op, seg[node * 2], seg[node * 2 + 1])
  }
  if (n > 0) _build(1, 0, n - 1)
  return seg
}

const places = (lo, hi) => (lo === hi ? `index ${lo}` : `index ${lo} to ${hi}`)
const NAMES = { [OP_SUM]: 'sum', [OP_MIN]: 'smallest' }

// `line` on each frame is the 0-indexed pseudocode line it shows.
function planQuery(seg, arr, op, ql, qh) {
  const frames = []
  const n = arr.length
  const push = (f) => frames.push({ ...f, seg, arr, range: { lo: ql, hi: qh } })
  function _q(node, lo, hi) {
    push({ node, lo, hi, line: 0, msg: `This node stands for ${places(lo, hi)}. Asked for: ${places(ql, qh)}.` })
    if (qh < lo || hi < ql) {
      push({ node, lo, hi, line: 2, msg: 'None of its places is asked for, so leave it out.', skip: true })
      return IDENTITY[op]
    }
    if (ql <= lo && hi <= qh) {
      push({ node, lo, hi, line: 4, msg: lo === hi ? `It is asked for: take its ${seg[node]}.` : `All of them are asked for: take its ${seg[node]}, without a look below.`, take: true })
      return seg[node]
    }
    const mid = (lo + hi) >> 1
    const L = _q(node * 2, lo, mid)
    const R = _q(node * 2 + 1, mid + 1, hi)
    const c = combine(op, L, R), only = ql > mid ? 'right' : qh <= mid ? 'left' : ''
    push({ node, lo, hi, line: 8, msg: only ? `${places(lo, hi)}: only the ${only} half counts, so ${c}.`.replace(/^i/, 'I') : op === OP_SUM ? `${places(lo, hi)}: ${L} + ${R} = ${c}.`.replace(/^i/, 'I') : `${places(lo, hi)}: the smaller one of ${L} and ${R} is ${c}.`.replace(/^i/, 'I'), take: false })
    return c
  }
  const result = _q(1, 0, n - 1)
  push({ msg: op === OP_SUM ? `The sum of ${places(ql, qh)} is ${result}.` : `The smallest number of ${places(ql, qh)} is ${result}.`, final: true, result })
  return { frames, result }
}

function planUpdate(seg, arr, op, idx, val) {
  const frames = []
  const n = arr.length
  const newSeg = [...seg]
  const newArr = [...arr]
  newArr[idx] = val
  // Each frame keeps the tree as it stands at that step.
  let shown = arr
  const push = (f) => frames.push({ ...f, seg: [...newSeg], arr: shown })
  function _u(node, lo, hi) {
    push({ node, lo, hi, line: 0, msg: lo === hi ? `Here is index ${idx}.` : `This node stands for ${places(lo, hi)}. Index ${idx} is one of them.` })
    if (lo === hi) {
      newSeg[node] = val
      shown = newArr
      push({ node, lo, hi, line: 2, msg: `It gets the new value ${val}.`, take: true })
      return
    }
    const mid = (lo + hi) >> 1
    if (idx <= mid) _u(node * 2, lo, mid)
    else _u(node * 2 + 1, mid + 1, hi)
    newSeg[node] = combine(op, newSeg[node * 2], newSeg[node * 2 + 1])
    push({ node, lo, hi, line: 7, msg: `On the way back up, ${places(lo, hi)} gets its new ${NAMES[op]}${op === OP_SUM ? '' : ' number'}: ${newSeg[node]}.` })
  }
  _u(1, 0, n - 1)
  return { frames, newSeg, newArr }
}

/* ---------- layout ---------- */

function collectNodes(arr) {
  // Compute (node, lo, hi) for every node so we can lay it out level-by-level.
  const nodes = []
  const n = arr.length
  function walk(node, lo, hi, depth) {
    nodes.push({ node, lo, hi, depth })
    if (lo === hi) return
    const mid = (lo + hi) >> 1
    walk(node * 2, lo, mid, depth + 1)
    walk(node * 2 + 1, mid + 1, hi, depth + 1)
  }
  if (n > 0) walk(1, 0, n - 1, 0)
  return nodes
}

function layout(arr, w, H) {
  const nodes = collectNodes(arr)
  const depths = new Map()
  for (const n of nodes) { if (!depths.has(n.depth)) depths.set(n.depth, []); depths.get(n.depth).push(n) }
  const positioned = []
  for (const [depth, list] of depths) {
    list.forEach((nd, idx) => {
      positioned.push({ ...nd, x: (idx + 0.5) * w / list.length, y: depth * H + 26 })
    })
  }
  return { positioned, w, h: (depths.size) * H + 20 }
}

function SegSVG({ seg, arr, activeNode, take, skip }) {
  const phone = usePhone(), big = useSideways() || phone
  const { positioned, w, h } = useMemo(() => layout(arr, phone ? 340 : 480, phone ? 52 : 62), [arr, phone])
  const half = phone ? 20 : 24, size = (s) => (big ? Math.min(14, 66 / String(s).length) : 10)
  const byNode = new Map(positioned.map(p => [p.node, p]))
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
      {positioned.map(p => {
        const parent = byNode.get(p.node >> 1)
        if (!parent) return null
        return <line key={`e-${p.node}`} x1={parent.x} y1={parent.y} x2={p.x} y2={p.y} stroke="var(--edge)" strokeWidth={1.4} />
      })}
      {positioned.map(p => {
        const isActive = p.node === activeNode
        const isTake = take && take.has(p.node)
        const isSkip = skip && skip.has(p.node)
        const tone = isActive ? { fill: 'var(--hot)', stroke: 'var(--accent)', text: 'var(--cell-ink)' }
                  : isTake   ? { fill: 'var(--good)', stroke: 'var(--cat-game)', text: 'var(--cell-ink)' }
                  : isSkip   ? { fill: 'var(--bad)', stroke: 'var(--rose)', text: 'var(--cell-ink)' }
                  : { fill: 'var(--cell)', stroke: 'var(--cell-line)', text: 'var(--cell-ink)' }
        return (
          <motion.g key={`n-${p.node}`} initial={false} animate={{ x: p.x, y: p.y }} transition={{ type: 'spring', stiffness: 240, damping: 24 }}>
            <rect x={-half} y={big ? -18 : -14} width={half * 2} height={big ? 36 : 28} rx={5} fill={tone.fill} stroke={tone.stroke} strokeWidth={1.5} />
            <text y={big ? -4 : -2} textAnchor="middle" fontSize={big ? 12 : 9} fill={tone.text} fontFamily="var(--font-mono)">[{p.lo},{p.hi}]</text>
            <text y={big ? 12 : 9} textAnchor="middle" fontSize={size(seg[p.node])} fontWeight="bold" fill={tone.text} fontFamily="var(--font-mono)">{seg[p.node]}</text>
          </motion.g>
        )
      })}
    </svg>
  )
}

function ArrayStrip({ arr, hi }) {
  return (
    <div className="flex flex-wrap gap-1 justify-center">
      {arr.map((v, i) => {
        const inR = hi && i >= hi.lo && i <= hi.hi
        return (
          <div
            key={i}
            className="flex h-14 w-12 flex-col items-center justify-center rounded-xl border-2 font-mono text-lg leading-tight"
            style={{
              background: inR ? 'var(--hot)' : 'var(--cell)',
              borderColor: inR ? 'var(--accent)' : 'var(--cell-line)',
              color: inR ? 'var(--cell-ink)' : 'var(--cell-ink)',
            }}
          >
            <span>{v}</span>
            <span className="text-sm text-ink-2">{i}</span>
          </div>
        )
      })}
    </div>
  )
}

const INITIAL = [1, 3, -2, 8, 7, 4, 6, 5]

export default function SegmentTrees() {
  const [arr, setArr] = useState(INITIAL)
  const [op, setOp] = useState(OP_SUM)
  const seg = useMemo(() => build(arr, op), [arr, op])
  const [ql, setQl] = useState('1')
  const [qh, setQh] = useState('4')
  const [ui, setUi] = useState('3')
  const [uv, setUv] = useState('10')
  const [mode, setMode] = useState('query')
  const [frames, setFrames] = useState([{ msg: 'Press Play for an example, or try it yourself.' }])
  const engine = useStepEngine({ frames, demo: () => doQuery() })
  const current = frames[engine.i]

  const [pendingSeg, setPendingSeg] = useState(null)
  const [pendingArr, setPendingArr] = useState(null)

  // An update is a preview until it is committed. The next operation works
  // on what is on screen, so it commits the pending update first.
  const liveArr = pendingArr || arr, liveSeg = pendingSeg || seg
  const last = arr.length - 1
  const show = (frames, nextMode) => { setFrames(frames); setMode(nextMode); engine.reset() }
  const keep = () => { setArr(liveArr); setPendingSeg(null); setPendingArr(null) }

  const doQuery = () => {
    const l = readInt(ql, 0, last), h = readInt(qh, 0, last)
    if (l === null || h === null || l > h) {
      return show([{ msg: `Both ends lie between 0 and ${last}, the first one not behind the second.`, err: true, seg: liveSeg, arr: liveArr }], 'query')
    }
    keep()
    show(planQuery(liveSeg, liveArr, op, l, h).frames, 'query')
  }
  const doUpdate = () => {
    const i = readInt(ui, 0, last), v = readInt(uv)
    if (i === null || v === null) {
      const msg = i === null ? `The index must be a whole number from 0 to ${last}.` : 'The value must be a whole number from -9999 to 9999.'
      return show([{ msg, err: true, seg: liveSeg, arr: liveArr }], 'update')
    }
    const { frames, newSeg, newArr } = planUpdate(liveSeg, liveArr, op, i, v)
    keep()
    setPendingSeg(newSeg); setPendingArr(newArr)
    show(frames, 'update')
  }
  const commit = () => { keep(); show([{ msg: 'The new value is kept.' }], mode) }
  const pickOp = (next) => { keep(); setOp(next); show([{ msg: next === OP_SUM ? 'Every node holds the sum of its places now.' : 'Every node holds the smallest number of its places now.' }], mode) }
  const doReset = () => {
    setArr(INITIAL); setPendingSeg(null); setPendingArr(null)
    show([{ msg: 'Back at the beginning.' }], mode)
  }

  const activeLine = current?.line ?? -1

  const takeSet = useMemo(() => {
    const s = new Set()
    frames.slice(0, engine.i + 1).forEach(f => { if (f.take) s.add(f.node) })
    return s
  }, [frames, engine.i])
  const skipSet = useMemo(() => {
    const s = new Set()
    frames.slice(0, engine.i + 1).forEach(f => { if (f.skip) s.add(f.node) })
    return s
  }, [frames, engine.i])

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <SegSVG
            seg={current?.seg || seg}
            arr={arr}
            activeNode={current?.node}
            take={takeSet}
            skip={skipSet}
          />
          <div className="mt-3">
            <p className="mb-2 text-center text-sm text-ink-2">The array it is built on</p>
            <ArrayStrip arr={current?.arr || arr} hi={current?.range} />
          </div>
          <Now err={current?.err || current?.ok === false}>{current?.msg}</Now>
        </VizPanel>

        <ControlsPanel>
          <StepControls {...engine.controls} />
          <Field label="What to ask for">
            <Choice options={[[OP_SUM, 'Sum'], [OP_MIN, 'Smallest']]} value={op} onChange={pickOp} />
          </Field>

          <Field label="Query" quiet>
            <div className="grid grid-cols-2 gap-2">
              <TextInput value={ql} onChange={setQl} name="from" />
              <TextInput value={qh} onChange={setQh} name="to" />
            </div>
            <Button onClick={doQuery}>Query</Button>
          </Field>

          <Field label="Point update" quiet>
            <div className="grid grid-cols-2 gap-2">
              <TextInput value={ui} onChange={setUi} name="index" />
              <TextInput value={uv} onChange={setUv} name="value" />
            </div>
            <Button onClick={doUpdate}>Update</Button>
            <Button onClick={commit} disabled={!pendingArr}>Keep the change</Button>
          </Field>
          <Button variant="subtle" onClick={doReset}>Start over</Button>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A <b>segment tree</b> supports range queries (sum, min, max, gcd, …)
          + point updates in O(log n) each. It stores an associative reduction
          of each contiguous range in an internal node. The root covers the
          whole array; its two children split it in half; leaves are single
          elements.
        </p>
        <p>
          <b>Query [l, r]:</b> walk down from the root, at each node classify
          it as disjoint (return identity), fully inside (return the stored
          value), or partial (recurse both halves and combine). Only O(log n)
          nodes are ever "fully inside" — that's why the query cost is
          logarithmic even though the tree has ~2n nodes.
        </p>
        <p>
          <b>Update idx = v:</b> walk down to the leaf, set it, then
          re-combine every node on the path back to the root. Exactly
          O(log n) nodes touched.
        </p>
        <p>
          Green nodes are values pulled into the answer. Red nodes were
          visited but disjoint (skipped). Amber is the node currently being
          examined.
        </p>
      </ExplanationBlock>

      <MultiLangCode
        title={mode === 'update' ? 'Implementation — point update' : 'Implementation — range query'}
        code={mode === 'update' ? SEG_UPDATE_CODE : SEG_QUERY_CODE}
        samples={mode === 'update' ? SEG_UPDATE_SAMPLES : SEG_QUERY_SAMPLES}
        activeLines={{ pseudo: activeLine }}
      />

      <ComplexityTable rows={[
        { op: 'build',        best: 'O(n)', avg: 'O(n)', worst: 'O(n)', space: 'O(n)' },
        { op: 'range query',  best: 'O(\\log n)', avg: 'O(\\log n)', worst: 'O(\\log n)', space: 'O(n)' },
        { op: 'point update', best: 'O(\\log n)', avg: 'O(\\log n)', worst: 'O(\\log n)', space: 'O(n)' },
      ]} />

      <RealWorldCard>
        <p>
          Segment trees are a competitive-programming staple, but they show
          up in real systems anywhere you need "aggregate over a moving
          window": analytical databases use them for window functions
          (DuckDB does), and game engines use a geometric cousin, the
          bounding-volume hierarchy, with the same divide-and-cover
          structure.
        </p>
      </RealWorldCard>
    </>
  )
}
