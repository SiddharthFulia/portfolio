// Searching — linear vs binary, on a sorted array, side-by-side race.
//
// User picks size, seed, target. Both searches step through the same
// array; a live pointer / lo–hi–mid overlay makes the difference
// visceral. Race mode: both start at t=0 and we track total steps.

import { useEffect, useMemo, useState } from 'react'
import {
  ExplanationBlock, Now, TeX, VisualiserSection, VizPanel, ControlsPanel, StepControls,
  useStepEngine, linkEngines, Field, Choice, MultiLangCode, ComplexityTable, RealWorldCard,
  IntInput, SeedInput,
} from '../../components/algorithms'
import { CODE as SEARCHING_CODE, SEARCHING_LINEAR_SAMPLES, SEARCHING_BINARY_SAMPLES } from './code/Searching'

function mulberry32(seed) {
  let a = (seed | 0) || 1
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function genSorted(n, seed) {
  const rng = mulberry32(seed)
  // Distinct sorted values in [1, 500]
  const set = new Set()
  while (set.size < n) set.add(Math.floor(rng() * 500) + 1)
  return [...set].sort((a, b) => a - b)
}

// Every frame carries `steps`, the comparisons made so far, and `line`,
// the 0-indexed pseudocode line it shows. The last frame is the result.

const looks = (n) => (n === 1 ? 'one look' : `${n} looks`)

// ─── Linear ─────────────────────────────────────────
function* linearSearch(arr, target) {
  for (let i = 0; i < arr.length; i++) {
    yield { i, steps: i + 1, line: 1, msg: `Look at place ${i}: ${arr[i]}${arr[i] === target ? '' : `, not ${target}`}.` }
    if (arr[i] === target) {
      yield { i, steps: i + 1, line: 2, found: true, at: i, msg: `${target} is at place ${i}, found after ${looks(i + 1)}.` }
      return
    }
  }
  yield { steps: arr.length, line: 3, found: false, msg: `Every place was looked at: ${target} is not there.` }
}
// ─── Binary ─────────────────────────────────────────
function* binarySearch(arr, target) {
  let lo = 0, hi = arr.length - 1
  let steps = 0
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    steps++
    yield { lo, hi, mid, steps, line: 3, msg: lo === hi ? `Only place ${mid} is left: ${arr[mid]}.` : `The middle of places ${lo} to ${hi} is place ${mid}: ${arr[mid]}.` }
    if (arr[mid] === target) {
      yield { lo, hi, mid, steps, line: 4, found: true, at: mid, msg: `${target} is at place ${mid}, found after ${looks(steps)}.` }
      return
    }
    if (arr[mid] < target) { lo = mid + 1; yield { lo, hi, mid, steps, line: 6, msg: `${arr[mid]} is smaller than ${target}, so everything up to place ${mid} can go.` } }
    else { hi = mid - 1; yield { lo, hi, mid, steps, line: 8, msg: `${arr[mid]} is larger than ${target}, so everything from place ${mid} on can go.` } }
  }
  yield { lo, hi, steps, line: 9, found: false, msg: `Nothing is left: ${target} is not there.` }
}
// ─── Row viz ─────────────────────────────────────────
function ArrayRow({ arr, target, cur, kind }) {
  return (
    <div className='topic-numbers grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5'>
      {arr.map((v, i) => {
        const probe = kind === 'linear' ? cur?.i : cur?.mid
        const inWindow = kind === 'binary' && cur && i >= cur.lo && i <= cur.hi
        const isProbe = probe === i
        const out = kind === 'binary' ? cur && !inWindow : cur && i < cur.i
        const state = isProbe ? (cur.found ? 'cell-good' : 'cell-hot') : out ? 'cell-off' : ''
        return (
          <div
            key={i}
            className={`cell h-11 text-base ${state} ${v === target ? 'underline decoration-accent decoration-2 underline-offset-4' : ''}`}
          >
            {v}
          </div>
        )
      })}
    </div>
  )
}

// ─── Per-algo player ────────────────────────────────
function useFrames(gen, arr, target) {
  return useMemo(() => [...gen(arr, target)], [gen, arr, target])
}

export default function Searching() {
  const [n, setN] = useState(24)
  const [seed, setSeed] = useState(5)
  const arr = useMemo(() => genSorted(n, seed), [n, seed])
  const [target, setTarget] = useState(arr[Math.floor(arr.length / 2)])
  useEffect(() => { setTarget(arr[Math.floor(arr.length / 2)]) }, [arr])
  const [mode, setMode] = useState('race')

  const linFrames = useFrames(linearSearch, arr, target)
  const binFrames = useFrames(binarySearch, arr, target)

  const lin = useStepEngine({ frames: linFrames, beside: Math.max(linFrames.length, binFrames.length) })
  const bin = useStepEngine({ frames: binFrames, beside: Math.max(linFrames.length, binFrames.length) })

  useEffect(() => { lin.reset(); bin.reset() /* eslint-disable-next-line */ }, [n, seed, target])

  const linCur = linFrames[lin.i] || null
  const binCur = binFrames[bin.i] || null

  const both = linkEngines(lin, bin)

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          {(mode === 'race' || mode === 'linear') && (
            <div className='mb-8 [@media(max-height:700px)]:mb-3'>
              <p className='mb-3 flex flex-wrap items-baseline gap-x-3'><b className='text-h3 font-semibold'>One by one</b><span className='font-mono text-ink-2'>{looks(linCur?.steps ?? 0)}</span></p>
              <ArrayRow arr={arr} target={target} cur={linCur} kind='linear' />
              <Now name='One by one' of={linFrames}>{linCur?.msg}</Now>
            </div>
          )}
          {(mode === 'race' || mode === 'binary') && (
            <div className='mb-2'>
              <p className='mb-3 flex flex-wrap items-baseline gap-x-3'><b className='text-h3 font-semibold'>Always the middle</b><span className='font-mono text-ink-2'>{looks(binCur?.steps ?? 0)}</span></p>
              <ArrayRow arr={arr} target={target} cur={binCur} kind='binary' />
              <Now name='The middle' of={binFrames}>{binCur?.msg}</Now>
            </div>
          )}
        </VizPanel>
        <ControlsPanel>
          <StepControls {...both} />
          <Field label='Search'>
            <Choice cell={76} options={[['race', 'Both'], ['linear', 'Linear'], ['binary', 'Binary']]} value={mode} onChange={setMode} />
          </Field>
          <Field label='Numbers'>
            <IntInput min={4} max={64} value={n} onChange={setN} />
          </Field>
          <SeedInput value={seed} onChange={setSeed} />
          <Field label='Look for' helper={arr.includes(target) ? 'It is in there.' : 'It is not in there.'}>
            <IntInput min={0} max={1000} value={target} onChange={setTarget} />
          </Field>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          Linear search reads every element in turn — it works on any
          array. Binary search halves the search space every step but
          requires the array to be sorted first. On <TeX tex='n' /> items
          binary makes at most <TeX tex='\lfloor \log_2 n \rfloor + 1' />{' '}
          comparisons, so 1 million items resolves in 20 steps.
        </p>
        <p>
          The array is sorted ascending; binary jumps to the midpoint of the current lo/hi window,
          shrinks it, and repeats. Linear walks it left-to-right.
        </p>
      </ExplanationBlock>

      {(mode === 'race' || mode === 'linear') && (
        <MultiLangCode title='Linear Search' code={SEARCHING_CODE.linear} samples={SEARCHING_LINEAR_SAMPLES} />
      )}
      {(mode === 'race' || mode === 'binary') && (
        <MultiLangCode title='Binary Search' code={SEARCHING_CODE.binary} samples={SEARCHING_BINARY_SAMPLES} />
      )}

      <ComplexityTable rows={[
        { op: 'Linear Search',      best: 'O(1)',        avg: 'O(n)',        worst: 'O(n)',        space: 'O(1)' },
        { op: 'Binary Search',      best: 'O(1)',        avg: 'O(\\log n)',   worst: 'O(\\log n)',   space: 'O(1)' },
        { op: 'Interpolation',      best: 'O(1)',        avg: 'O(\\log\\log n)', worst: 'O(n)',    space: 'O(1)' },
        { op: 'Exponential (bounded)', best: 'O(1)',    avg: 'O(\\log n)',   worst: 'O(\\log n)',   space: 'O(1)' },
      ]} />

      <section className='topic-extra topic-prose'>
        <h2>Binary search gotchas</h2>
        <ul>
          <li>
            <b>Off-by-one</b> — the <TeX tex='lo <= hi' /> vs{' '}
            <TeX tex='lo < hi' /> distinction depends on whether you
            include <TeX tex='hi' /> as a valid index. Pick one
            convention and stick with it.
          </li>
          <li>
            <b>Overflow</b> — <TeX tex='(lo + hi) / 2' /> overflows in
            C/Java when both are large. Use <TeX tex='lo + (hi - lo) / 2' />.
            JS's Number handles it fine up to <TeX tex='2^{53}' />.
          </li>
          <li>
            <b>Duplicates</b> — vanilla binary search returns{' '}
            <i> some </i> index of the target if it exists. For "first"
            or "last" occurrence you need <TeX tex='lower\_bound' /> or{' '}
            <TeX tex='upper\_bound' /> (finding the boundary of the
            equal range).
          </li>
          <li>
            <b>Non-uniform data</b> — if values are roughly uniformly
            distributed, interpolation search averages{' '}
            <TeX tex='O(\log\log n)' />. Beats binary on huge sorted
            files.
          </li>
        </ul>
      </section>

      <section className='topic-extra topic-prose'>
        <h2>Binary search on the answer</h2>
        <p>
          A meta-pattern that shows up often in interviews: if the
          predicate "can we finish in ≤ X time" is monotone in X, you
          can binary-search on X even without a sorted array.
        </p>
        <p>
          Classic examples: "minimum capacity to ship packages within D
          days", "smallest divisor with sum ≤ threshold", "aggressive
          cows on a fence". All reduce to{' '}
          <TeX tex='O(\log R \cdot n)' /> where <TeX tex='R' /> is the
          range of answers.
        </p>
      </section>

      <RealWorldCard>
        <p>
          Every DB index resolves in log time via a B-tree, which is
          "binary search but with wider fan-out". Rust's{' '}
          <code>slice::binary_search</code>, C++'s{' '}
          <code>std::lower_bound</code>, Python's <code>bisect</code>, and
          the lookup phase of Git's object database all use binary search
          under the hood.
        </p>
        <p>
          Linear stays useful when data is unsorted, small (cache-line
          scan), or when you also need to <i>process</i> each element
          (average, sum, first-match with side effects).
        </p>
      </RealWorldCard>
    </>
  )
}
