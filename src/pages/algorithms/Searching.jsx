// Searching — linear vs binary, on a sorted array, side-by-side race.
//
// User picks size, seed, target. Both searches step through the same
// array; a live pointer / lo–hi–mid overlay makes the difference
// visceral. Race mode: both start at t=0 and we track total steps.

import { useEffect, useMemo, useState } from 'react'
import { Segmented } from 'antd'
import { ExplanationBlock, VisualiserSection, VizPanel,
  ControlsPanel, StepControls, useStepEngine, linkEngines, MultiLangCode,
  ComplexityTable, RealWorldCard, Field, Chip, TeX, IntInput, TONE,
} from '../../components/algorithms'
import { Button } from '../../components/ui'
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

// ─── Linear ─────────────────────────────────────────
function* linearSearch(arr, target) {
  for (let i = 0; i < arr.length; i++) {
    yield { i, steps: i + 1, line: 1 }
    if (arr[i] === target) {
      yield { i, steps: i + 1, line: 2, found: true, at: i }
      return
    }
  }
  yield { steps: arr.length, line: 3, found: false }
}
// ─── Binary ─────────────────────────────────────────
function* binarySearch(arr, target) {
  let lo = 0, hi = arr.length - 1
  let steps = 0
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    steps++
    yield { lo, hi, mid, steps, line: 3 }
    if (arr[mid] === target) {
      yield { lo, hi, mid, steps, line: 4, found: true, at: mid }
      return
    }
    if (arr[mid] < target) { lo = mid + 1; yield { lo, hi, mid, steps, line: 6 } }
    else { hi = mid - 1; yield { lo, hi, mid, steps, line: 8 } }
  }
  yield { lo, hi, steps, line: 9, found: false }
}
// ─── Row viz ─────────────────────────────────────────
function ArrayRow({ arr, target, cur, kind }) {
  return (
    <div className='flex flex-wrap gap-0.5'>
      {arr.map((v, i) => {
        const probe = kind === 'linear' ? cur?.i : cur?.mid
        const inWindow = kind === 'binary' && cur && i >= cur.lo && i <= cur.hi
        const isProbe = probe === i
        const background = isProbe ? (cur.found ? '#34d399' : '#fbbf24') : inWindow ? '#475569' : '#1e293b'
        const color = isProbe ? '#0b0b0f' : v === target ? '#fbbf24' : '#e5e7eb'
        return (
          <div
            key={i}
            className='w-7 h-8 rounded-sm flex items-center justify-center font-mono text-[10px]'
            style={{ background, color }}
          >
            {v}
          </div>
        )
      })}
    </div>
  )
}

function Verdict({ cur }) {
  if (cur?.found === undefined) return null
  return (
    <span className='ml-2 font-mono'>
      {cur.found ? `found at index ${cur.at}` : 'not in the array'}
    </span>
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

  const lin = useStepEngine({ frameCount: linFrames.length })
  const bin = useStepEngine({ frameCount: binFrames.length })

  useEffect(() => { lin.reset(); bin.reset() /* eslint-disable-next-line */ }, [n, seed, target])

  const linCur = linFrames[lin.i] || null
  const binCur = binFrames[bin.i] || null

  const both = linkEngines(lin, bin)

  return (
    <><ExplanationBlock>
        <p>
          Linear search reads every element in turn — it works on any
          array. Binary search halves the search space every step but
          requires the array to be sorted first. On <TeX tex='n' /> items
          binary makes at most <TeX tex='\lfloor \log_2 n \rfloor + 1' />{' '}
          comparisons, so 1 million items resolves in 20 steps.
        </p>
        <p>
          Watch the pointers move below. The array is sorted ascending;
          binary jumps to the midpoint of the current lo/hi window,
          shrinks it, and repeats. Linear walks it left-to-right.
        </p>
      </ExplanationBlock>

      <VisualiserSection>
        <VizPanel>
          <div className='flex flex-wrap items-center gap-2 mb-3'>
            <Segmented
              options={[
                { label: 'Race both', value: 'race' },
                { label: 'Linear only', value: 'linear' },
                { label: 'Binary only', value: 'binary' },
              ]}
              value={mode} onChange={setMode}
            />
          </div>
          {(mode === 'race' || mode === 'linear') && (
            <div className='mb-4'>
              <div className='text-xs text-ink-1/60 mb-1'>Linear search · steps <span className={`font-mono ${TONE.amber}`}>{linCur?.steps ?? 0}</span><Verdict cur={linCur} /></div>
              <ArrayRow arr={arr} target={target} cur={linCur} kind='linear' />
            </div>
          )}
          {(mode === 'race' || mode === 'binary') && (
            <div className='mb-2'>
              <div className='text-xs text-ink-1/60 mb-1'>Binary search · steps <span className={`font-mono ${TONE.cyan}`}>{binCur?.steps ?? 0}</span><Verdict cur={binCur} /></div>
              <ArrayRow arr={arr} target={target} cur={binCur} kind='binary' />
            </div>
          )}
          <div className='mt-3 flex gap-2 flex-wrap'>
            <Button variant='primary' onClick={both.onPlay}>{mode === 'race' ? 'Play Both' : 'Play'}</Button>
            <Button variant='ghost' onClick={both.onPause}>Pause</Button>
            <Button variant='subtle' onClick={both.onReset}>Reset</Button>
          </div>
        </VizPanel>
        <ControlsPanel>
          <Field label='Array size' helper='Values are distinct and pre-sorted.'>
            <IntInput min={4} max={64} value={n} onChange={setN} />
          </Field>
          <Field label='Seed'>
            <IntInput min={0} max={9999} value={seed} onChange={setSeed} />
          </Field>
          <Field label='Target' helper='Enter a value that may or may not exist.'>
            <IntInput min={0} max={1000} value={target} onChange={setTarget} />
          </Field>
          <div className='flex flex-wrap gap-1.5 text-[11px] text-ink-1/60'>
            <Chip tone='amber'>{arr.includes(target) ? 'target present' : 'target missing'}</Chip>
            <Chip tone='gray'>binary needs at most {Math.floor(Math.log2(n)) + 1} steps</Chip>
          </div>
          <div className='pt-2'>
            <StepControls {...both} />
          </div>
        </ControlsPanel>
      </VisualiserSection>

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

      <section className='luxe-glass rounded-2xl p-5 sm:p-6'>
        <h2 className='text-lg sm:text-xl font-bold text-ink-1 mb-3'>Binary search gotchas</h2>
        <ul className='text-sm text-ink-2 space-y-2 list-disc list-inside'>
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

      <section className='luxe-glass rounded-2xl p-5 sm:p-6'>
        <h2 className='text-lg sm:text-xl font-bold text-ink-1 mb-3'>Binary search on the answer</h2>
        <p className='text-sm text-ink-2 leading-relaxed mb-2'>
          A meta-pattern that shows up often in interviews: if the
          predicate "can we finish in ≤ X time" is monotone in X, you
          can binary-search on X even without a sorted array.
        </p>
        <p className='text-sm text-ink-2 leading-relaxed'>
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
      </RealWorldCard></>
  )
}
