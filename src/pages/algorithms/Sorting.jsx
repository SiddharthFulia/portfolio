// Sorting — Bubble, Counting, Quick, Merge, Radix.
//
// Two modes:
//   • Race mode  — all five algorithms run in parallel on the same
//                  random array, one lane each with its live counters.
//                  Starts by itself when the page opens.
//   • Detail mode — pick one algorithm and step through its execution
//                   with pseudocode highlighting.
//
// Each sort is a JS generator that yields a plain-object frame per
// interesting event. Race mode consumes N frames per animation tick per
// algorithm and enforces a 5-second timeout so a slow bubble sort
// doesn't hold the whole race hostage.

import { useEffect, useMemo, useRef, useState } from 'react'
import { CaretRightFilled } from '@ant-design/icons'
import {
  ExplanationBlock, Now, TeX, VisualiserSection, VizPanel, ControlsPanel, StepControls, Steps,
  useStepEngine, Field, Choice, Facts, Fact, Legend, Chip, MultiLangCode, ComplexityTable,
  RealWorldCard, IntInput, SeedInput, TONE,
} from '../../components/algorithms'
import { Button, Slider } from '../../components/ui'
import { still } from '../../components/redesign/motion'
import {
  CODE as SORTING_CODE,
  SORTING_BUBBLE_SAMPLES,
  SORTING_COUNTING_SAMPLES,
  SORTING_QUICK_SAMPLES,
  SORTING_MERGE_SAMPLES,
  SORTING_RADIX_SAMPLES,
} from './code/Sorting'

// ─── RNG ──────────────────────────────────────────────────
function mulberry32(seed) {
  let a = (seed | 0) || 1
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function genArray(n, seed) {
  const rng = mulberry32(seed)
  const a = new Array(n)
  for (let i = 0; i < n; i++) a[i] = Math.floor(rng() * 100) + 1
  return a
}

// `line` on each frame is the 0-indexed line of the pseudocode in
// code/Sorting.js that the frame shows.

// ─── Bubble sort ─────────────────────────────────────────
function* bubbleSort(a) {
  a = a.slice()
  const n = a.length
  let cmp = 0, swap = 0
  for (let i = 0; i < n - 1; i++) {
    let swapped = false
    for (let j = 0; j < n - i - 1; j++) {
      cmp++
      yield { a: a.slice(), cmp, swap, line: 3, hi: [j, j + 1], msg: `Compare ${a[j]} and ${a[j + 1]}: ${a[j] > a[j + 1] ? 'the wrong way round' : 'nothing to do'}.` }
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]]
        swap++
        swapped = true
        yield { a: a.slice(), cmp, swap, line: 4, hi: [j, j + 1], swapped: [j, j + 1], msg: `Swap them, so ${a[j + 1]} is further right.` }
      }
    }
    if (!swapped) break
  }
  return { a, cmp, swap }
}
// ─── Counting sort (assumes non-negative bounded values) ─
function* countingSort(a) {
  a = a.slice()
  const n = a.length
  let cmp = 0, swap = 0
  const max = a.reduce((m, v) => v > m ? v : m, 0)
  const count = new Array(max + 1).fill(0)
  for (let i = 0; i < n; i++) {
    count[a[i]]++
    yield { a: a.slice(), cmp, swap, line: 2, hi: [i], count: count.slice(), msg: count[a[i]] === 1 ? `Count ${a[i]}: seen once.` : `Count ${a[i]}: seen ${count[a[i]]} times.` }
  }
  let out = 0
  for (let v = 0; v <= max; v++) {
    while (count[v] > 0) {
      a[out++] = v; count[v]--; swap++
      yield { a: a.slice(), cmp, swap, line: 6, hi: [out - 1], count: count.slice(), msg: `${v} is the smallest number left in the counts: write it at place ${out - 1}.` }
    }
  }
  return { a, cmp, swap }
}
// ─── Quicksort (Lomuto) ──────────────────────────────────
function* quickSort(a) {
  a = a.slice()
  let cmp = 0, swap = 0
  function* rec(lo, hi) {
    if (lo >= hi) return
    const pivot = a[hi]
    let i = lo - 1
    for (let j = lo; j < hi; j++) {
      cmp++
      yield { a: a.slice(), cmp, swap, line: 2, hi: [j, hi], pivot: hi, msg: `Compare ${a[j]} with the pivot ${pivot}.` }
      if (a[j] < pivot) {
        i++
        if (i !== j) { [a[i], a[j]] = [a[j], a[i]]; swap++ }
        yield { a: a.slice(), cmp, swap, line: 2, hi: [i, j], pivot: hi, msg: `${a[i]} is smaller, so it stands on the left side.` }
      }
    }
    [a[i + 1], a[hi]] = [a[hi], a[i + 1]]; swap++
    yield { a: a.slice(), cmp, swap, line: 2, hi: [i + 1, hi], pivot: i + 1, msg: `The pivot ${pivot} goes between the smaller and the larger ones, and stays there.` }
    yield* rec(lo, i)
    yield* rec(i + 2, hi)
  }
  yield* rec(0, a.length - 1)
  return { a, cmp, swap }
}
// ─── Merge sort ──────────────────────────────────────────
function* mergeSort(a) {
  a = a.slice()
  let cmp = 0, swap = 0
  function* rec(lo, hi) {
    if (hi - lo <= 1) return
    const mid = (lo + hi) >> 1
    yield* rec(lo, mid)
    yield* rec(mid, hi)
    const merged = []
    let i = lo, j = mid
    while (i < mid && j < hi) {
      cmp++
      yield { a: a.slice(), cmp, swap, line: 5, hi: [i, j], msg: `The two parts begin with ${a[i]} and ${a[j]}: ${Math.min(a[i], a[j])} goes first.` }
      if (a[i] <= a[j]) merged.push(a[i++])
      else merged.push(a[j++])
    }
    while (i < mid) merged.push(a[i++])
    while (j < hi) merged.push(a[j++])
    for (let k = 0; k < merged.length; k++) {
      a[lo + k] = merged[k]; swap++
      yield { a: a.slice(), cmp, swap, line: 5, hi: [lo + k], msg: `Write ${merged[k]} back at place ${lo + k}.` }
    }
  }
  yield* rec(0, a.length)
  return { a, cmp, swap }
}
// ─── Radix sort (LSD, base 10) ───────────────────────────
function* radixSort(a) {
  a = a.slice()
  let cmp = 0, swap = 0
  const max = a.reduce((m, v) => v > m ? v : m, 0)
  for (let exp = 1; exp <= max; exp *= 10) {
    const buckets = Array.from({ length: 10 }, () => [])
    for (let i = 0; i < a.length; i++) {
      const digit = Math.floor(a[i] / exp) % 10
      buckets[digit].push(a[i])
      yield { a: a.slice(), cmp, swap, line: 4, hi: [i], exp, digit, msg: `The ${exp === 1 ? 'last' : exp === 10 ? 'second last' : 'third last'} digit of ${a[i]} is ${digit}: into box ${digit}.` }
    }
    let k = 0
    for (let d = 0; d < 10; d++) {
      for (const v of buckets[d]) {
        a[k++] = v; swap++
        yield { a: a.slice(), cmp, swap, line: 4, hi: [k - 1], exp, msg: `Take ${v} out of box ${d}.` }
      }
    }
  }
  return { a, cmp, swap }
}
// ─── Registry ──────────────────────────────────────────
const ALGS = {
  bubble:   { name: 'Bubble Sort',   gen: bubbleSort,   stable: 'yes', color: 'var(--accent)' },
  counting: { name: 'Counting Sort', gen: countingSort, stable: 'yes', color: 'var(--cat-game)' },
  quick:    { name: 'Quick Sort',    gen: quickSort,    stable: 'no',  color: 'var(--rose)' },
  merge:    { name: 'Merge Sort',    gen: mergeSort,    stable: 'yes', color: 'var(--cat-sim)' },
  radix:    { name: 'Radix Sort',    gen: radixSort,    stable: 'yes', color: 'var(--cat-eng)' },
}

// ─── Bar chart ─────────────────────────────────────────
function BarChart({ arr, highlight = [], pivot = null, color = 'var(--accent)', height = 140, maxVal = 100 }) {
  const n = arr.length
  const barW = 100 / n
  return (
    <svg viewBox='0 0 100 100' preserveAspectRatio='none' className='w-full' style={{ height }}>
      {arr.map((v, i) => (
        <rect
          key={i}
          x={i * barW}
          y={100 - (v / maxVal) * 95 - 3}
          width={barW * 0.85}
          height={(v / maxVal) * 95}
          fill={
            i === pivot ? 'var(--accent)' :
            highlight.includes(i) ? 'var(--rose)' : color
          }
          opacity={i === pivot ? 1 : highlight.includes(i) ? 1 : 0.85}
        />
      ))}
    </svg>
  )
}

// ─── Race controller ───────────────────────────────────
function useRace(baseArray, running, speed) {
  const [states, setStates] = useState({})
  const stateRef = useRef({})
  const rafRef = useRef(0)
  const startRef = useRef(0)
  const speedRef = useRef(speed)
  useEffect(() => { speedRef.current = speed }, [speed]) // applies mid-race

  // A new array makes the last race's charts and counts stale.
  useEffect(() => { setStates({}) }, [baseArray])

  useEffect(() => {
    if (!running) return
    // init all iterators
    const st = {}
    for (const key of Object.keys(ALGS)) {
      st[key] = {
        it: ALGS[key].gen(baseArray),
        frame: { a: baseArray.slice(), cmp: 0, swap: 0 },
        done: false, timedOut: false, elapsed: 0,
      }
    }
    stateRef.current = st
    startRef.current = performance.now()
    setStates({ ...st })
    let running2 = true
    const STEPS_PER_FRAME_BASE = 12
    function tick() {
      if (!running2) return
      const now = performance.now()
      const elapsed = now - startRef.current
      const stepsPerFrame = Math.max(1, Math.floor(STEPS_PER_FRAME_BASE * speedRef.current))
      const cur = stateRef.current
      for (const key of Object.keys(cur)) {
        const s = cur[key]
        if (s.done || s.timedOut) continue
        if (elapsed > 5000) { s.timedOut = true; continue }
        for (let k = 0; k < stepsPerFrame; k++) {
          const step = s.it.next()
          if (step.done) {
            s.done = true
            s.frame = { a: step.value.a, cmp: step.value.cmp, swap: step.value.swap }
            s.elapsed = elapsed
            break
          }
          s.frame = step.value
        }
        if (!s.done) s.elapsed = elapsed
      }
      setStates({ ...cur })
      const allSettled = Object.values(cur).every(s => s.done || s.timedOut)
      if (!allSettled) rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => { running2 = false; cancelAnimationFrame(rafRef.current) }
  }, [running, baseArray])

  return states
}

// ─── Detail mode component ────────────────────────────
// Every step of one algorithm, for the step-through.
function record(pick, base) {
  const out = []
  const it = ALGS[pick].gen(base)
  let step
  while (!(step = it.next()).done) out.push(step.value)
  out.push({ ...step.value, hi: [], line: -1, msg: 'All numbers are in order.' }) // nothing lit
  return out
}

const SAMPLES = {
  bubble: SORTING_BUBBLE_SAMPLES, counting: SORTING_COUNTING_SAMPLES, quick: SORTING_QUICK_SAMPLES,
  merge: SORTING_MERGE_SAMPLES, radix: SORTING_RADIX_SAMPLES,
}
const PLACES = ['1st', '2nd', '3rd', '4th', '5th']
const NONE = []
const RACE = [{ msg: 'Counting was first. It compared nothing at all, Bubble 19900 times.' }] // the longest sentence of the race

// One algorithm in the race: its numbers on the left, its bars on the right.
function Racer({ name, meta, state, place }) {
  const { frame, elapsed, done, timedOut } = state
  return (
    <li className='grid items-end gap-x-6 gap-y-1 sm:grid-cols-[216px_minmax(0,1fr)]'>
      <div className='max-sm:flex max-sm:flex-wrap max-sm:items-baseline max-sm:gap-x-3'>
        <p className='flex items-baseline justify-between gap-3'>
          <b className='text-h3 font-semibold'>{name}</b>
          {place >= 0 && <span className={`mo-pop text-h3 font-semibold ${place === 0 ? 'text-accent' : 'text-ink-2'}`}>{PLACES[place]}</span>}
        </p>
        <p className='text-sm text-ink-2 max-sm:ml-auto sm:mt-1'>
          {timedOut ? <span className={TONE.rose}>stopped after 5 s</span> : <span className='font-mono text-ink-1'>{(elapsed / 1000).toFixed(done ? 2 : 1)} s</span>}
          {meta.stable === 'yes' ? ', stable' : ', not stable'}
        </p>
        <p className='text-sm text-ink-2 max-sm:w-full sm:whitespace-nowrap'><span className='font-mono'>{frame.cmp}</span> compared, <span className='font-mono'>{frame.swap}</span> moved</p>
      </div>
      <div className='topic-lap'>
        <BarChart arr={frame.a} highlight={frame.hi || NONE} color={meta.color} height='100%' />
      </div>
    </li>
  )
}

export default function Sorting() {
  const [n, setN] = useState(40)
  const [seed, setSeed] = useState(3)
  const base = useMemo(() => genArray(n, seed), [n, seed])
  const [mode, setMode] = useState('race')
  const [pick, setPick] = useState('bubble')
  // The array being raced, or null. A new array therefore stops the race in
  // the same render, before a single step runs on it.
  const [raced, setRaced] = useState(null)
  const running = raced === base
  const [raceSpeed, setRaceSpeed] = useState(0.5)

  const races = useRace(base, running, raceSpeed)
  const order = Object.keys(ALGS).filter((k) => races[k]?.done).sort((a, b) => races[a].elapsed - races[b].elapsed)

  // What the race shows at this moment, in words.
  const settled = Object.keys(races).length > 0 && Object.values(races).every((r) => r.done || r.timedOut)
  const nameOf = (k) => ALGS[k].name.replace(' Sort', '')
  const sayRace = settled && order.length > 1 ? `${nameOf(order[0])} was first. It compared ${races[order[0]].frame.cmp ? `${races[order[0]].frame.cmp} times` : 'nothing at all'}, ${nameOf(order[order.length - 1])} ${races[order[order.length - 1]].frame.cmp} times.`
    : order.length ? `${nameOf(order[0])} is through first.`
    : `Five ways to sort the same ${n} numbers. Which one is first?`

  // The race starts when the page opens and again for every new array.
  const run = (wait) => { setRaced(null); return setTimeout(() => setRaced(base), wait) }
  const opened = useRef(false)
  useEffect(() => {
    if (mode !== 'race' || still()) { setRaced(null); return undefined }
    const t = run(opened.current ? 250 : 900)
    opened.current = true
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, base])

  const frames = useMemo(() => (mode === 'detail' ? record(pick, base) : NONE), [mode, pick, base])
  const engine = useStepEngine({ frames })
  const cur = frames[engine.i] || { a: base, cmp: 0, swap: 0, hi: [], line: -1 }

  return (
    <>
      {/* above both panels: what it changes stands below it */}
      <div className='mb-5'>
        <Field label='Watch'>
          <Choice options={[['race', 'All five'], ['detail', 'One of them']]} value={mode} onChange={setMode} />
        </Field>
      </div>
      <VisualiserSection>
        <VizPanel>
          {mode === 'race' ? (
            <>
            <ul className='topic-race'>
              {Object.entries(ALGS).map(([key, meta]) => (
                <Racer
                  key={key} name={meta.name.replace(' Sort', '')} meta={meta} place={order.indexOf(key)}
                  state={races[key] || { frame: { a: base, cmp: 0, swap: 0 }, elapsed: 0 }}
                />
              ))}
            </ul>
            <Now of={RACE}>{sayRace}</Now>
            </>
          ) : (
            <>
              <BarChart arr={cur.a} highlight={cur.hi || NONE} pivot={cur.pivot ?? null} color={ALGS[pick].color} height={320} />
              <Facts><Fact label='Compared'>{cur.cmp}</Fact><Fact label='Moved'>{cur.swap}</Fact></Facts>
              <Now>{cur.msg}</Now>
              <Legend><Chip tone='rose'>looked at now</Chip>{pick === 'quick' && <Chip tone='amber'>pivot</Chip>}</Legend>
            </>
          )}
        </VizPanel>
        <ControlsPanel>
          {mode === 'race' ? (
            <Steps><div className='flex gap-2'>
              <Button variant='primary' className='!min-h-[48px] flex-1' icon={<CaretRightFilled />} onClick={() => run(30)}>{running ? 'Race again' : 'Start the race'}</Button>
              <Button className='!min-h-[48px]' onClick={() => setRaced(null)} disabled={!running}>Stop</Button>
            </div></Steps>
          ) : <StepControls {...engine.controls} />}
          {mode === 'detail' && (
            <Field label='Which one'>
              <Choice cell={84} options={Object.entries(ALGS).map(([k, v]) => [k, v.name.replace(' Sort', '')])} value={pick} onChange={setPick} />
            </Field>
          )}
          <Field label='Numbers'>
            <IntInput min={5} max={200} value={n} onChange={setN} />
          </Field>
          <SeedInput value={seed} onChange={setSeed} />
          {mode === 'race' && (
            <Field label='Speed' value={`${raceSpeed}x`}>
              <Slider accent='gray' min={0.25} max={4} step={0.25} value={raceSpeed} onChange={setRaceSpeed} tooltip={{ open: false }} ariaLabelForHandle='Speed' />
            </Field>
          )}
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          Sorting is the algorithmic pantry. Almost every non-trivial
          problem starts with "first, sort the input" — searches become
          binary, dedupe becomes a linear scan, medians become O(1)
          lookups. So the question is never "should I sort" but "which
          sort matches the shape of my data".
        </p>
        <p>
          Above, five classic sorts race on the same random array.{' '}
          <b>Bubble Sort</b> crawls, <b>Counting Sort</b> finishes in a
          single pass (but only works for small integer keys), <b>Quick
          Sort</b> is fast on average but hates already-sorted input,{' '}
          <b> Merge Sort</b> is rock-solid <TeX tex='O(n\log n)' /> always
          but needs O(n) extra memory, and <b>Radix Sort</b> beats them all
          on fixed-width integer keys.
        </p>
        <p>Choose "One of them" to step through a single sort and read its code.</p>
      </ExplanationBlock>

      {mode === 'detail' && <MultiLangCode title={ALGS[pick].name} code={SORTING_CODE[pick]} samples={SAMPLES[pick]} activeLines={{ pseudo: cur.line }} />}

      <ComplexityTable rows={[
        { op: 'Bubble Sort',   best: 'O(n)',        avg: 'O(n^2)',       worst: 'O(n^2)',       space: 'O(1)' },
        { op: 'Counting Sort', best: 'O(n+k)',      avg: 'O(n+k)',       worst: 'O(n+k)',       space: 'O(k)' },
        { op: 'Quick Sort',    best: 'O(n\\log n)', avg: 'O(n\\log n)',  worst: 'O(n^2)',       space: 'O(\\log n)' },
        { op: 'Merge Sort',    best: 'O(n\\log n)', avg: 'O(n\\log n)',  worst: 'O(n\\log n)',  space: 'O(n)' },
        { op: 'Radix Sort',    best: 'O(nk)',       avg: 'O(nk)',        worst: 'O(nk)',        space: 'O(n+k)' },
      ]} />

      <RealWorldCard>
        <p>
          <b>Quicksort</b> is the core of <code>std::sort</code> and
          Rust's <code>slice::sort_unstable</code>, which switch to other
          sorts for tiny or badly behaved ranges.{' '}
          <b> Timsort</b> (a hybrid of Merge + Insertion) powers Python's{' '}
          <code>sorted()</code>, Java's <code>Arrays.sort(Object[])</code>
          {' '}and, since 2018, V8's <code>Array.sort</code>.
        </p>
        <p>
          <b>Radix</b> and <b>Counting</b> show up in specialised paths:
          GPU sort, IP-address sorting, database column sort on integer
          keys. They dodge the <TeX tex='\Omega(n \log n)' /> comparison
          lower bound by not using comparisons.
        </p>
      </RealWorldCard>
    </>
  )
}

