import { useState, useRef, useCallback, useEffect } from 'react'
import { still } from '../redesign/motion'
import { Act, Choice, Deck, Dial, Facts, Legend, useSettings } from './kit'

const ALGOS = ['Bubble', 'Selection', 'Insertion', 'Quick', 'Merge']
const N = 70

const genBars = () =>
  Array.from({ length: N }, () => ({ val: Math.floor(Math.random() * 95) + 5, state: 'idle' }))

const sleep = ms => new Promise(r => setTimeout(r, ms))

const COMPLEXITY = {
  Bubble:    { time: 'n²',      space: '1',     note: 'Neighbours swap until nothing is out of place. Easy to read, slow to run.' },
  Selection: { time: 'n²',      space: '1',     note: 'It looks for the smallest bar left and puts it in front. Very few swaps.' },
  Insertion: { time: 'n²',      space: '1',     note: 'Each bar slides back to its place, as you would sort cards in your hand.' },
  Quick:     { time: 'n log n', space: 'log n', note: 'It splits the bars around one of them, then sorts both sides the same way.' },
  Merge:     { time: 'n log n', space: 'n',     note: 'It sorts small groups and zips them together. Equal bars keep their order.' },
}

// Bars wait in a dim version of their colour and light up once they are in place.
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const STOPS = [[251, 191, 36], [244, 63, 94], [217, 70, 239]]
const barColor = (val, lit) => {
  const t = (val / 100) * 2, k = Math.min(1, Math.floor(t))
  const c = mix(STOPS[k], STOPS[k + 1], t - k)
  return `rgb(${(lit ? c : mix([34, 34, 48], c, 0.42)).join(' ')})`
}
const COMPARING = '#ffffff', PIVOT = '#22d3ee'

const SortingVisualizer = () => {
  const [bars, setBars] = useState(genBars)
  const [algo, setAlgo] = useState('Bubble')
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(60)
  const [stats, setStats] = useState({ comparisons: 0, swaps: 0 })
  const runRef = useRef(null) // the current run; one that is no longer the current one draws nothing

  useSettings({ method: algo.toLowerCase() })

  const speedRef = useRef(speed)
  speedRef.current = speed

  const drop = () => {
    if (runRef.current) runRef.current.stop = true
    runRef.current = null
  }
  useEffect(() => drop, [])

  const run = useCallback(async (method = algo, from = bars) => {
    drop()
    const me = runRef.current = { stop: false }
    const mine = () => runRef.current === me
    setRunning(true)
    setStats({ comparisons: 0, swaps: 0 })
    const arr = from.map(b => ({ ...b, state: 'idle' }))
    let comparisons = 0, swaps = 0
    const delay = () => sleep(Math.max(2, 110 - speedRef.current))
    const upd = () => { if (mine()) setBars([...arr]) }
    const count = () => { if (mine()) setStats({ comparisons, swaps }) }
    const swap = (i, j) => { ;[arr[i], arr[j]] = [arr[j], arr[i]]; swaps++; count() }
    const cmp = () => { comparisons++; count() }

    if (method === 'Bubble') {
      for (let i = 0; i < arr.length && !me.stop; i++) {
        for (let j = 0; j < arr.length - i - 1 && !me.stop; j++) {
          arr[j].state = 'comparing'; arr[j + 1].state = 'comparing'
          upd(); await delay(); cmp()
          if (arr[j].val > arr[j + 1].val) swap(j, j + 1)
          arr[j].state = 'idle'; arr[j + 1].state = 'idle'
        }
        arr[arr.length - i - 1].state = 'sorted'; upd()
      }
    } else if (method === 'Selection') {
      for (let i = 0; i < arr.length && !me.stop; i++) {
        let min = i; arr[i].state = 'pivot'
        for (let j = i + 1; j < arr.length && !me.stop; j++) {
          arr[j].state = 'comparing'; upd(); await delay(); cmp()
          if (arr[j].val < arr[min].val) { if (min !== i) arr[min].state = 'idle'; min = j } else arr[j].state = 'idle'
        }
        if (min !== i) swap(i, min)
        arr[i].state = 'sorted'; if (min !== i) arr[min].state = 'idle'; upd()
      }
    } else if (method === 'Insertion') {
      arr[0].state = 'sorted'
      for (let i = 1; i < arr.length && !me.stop; i++) {
        let j = i; arr[j].state = 'comparing'
        while (j > 0 && arr[j].val < arr[j - 1].val && !me.stop) {
          upd(); await delay(); cmp(); swap(j, j - 1)
          arr[j].state = 'sorted'; j--; arr[j].state = 'comparing'
        }
        arr[j].state = 'sorted'; upd()
      }
    } else if (method === 'Quick') {
      const qs = async (lo, hi) => {
        if (lo >= hi || me.stop) return
        const pivot = arr[hi].val; arr[hi].state = 'pivot'; let i = lo - 1
        for (let j = lo; j < hi && !me.stop; j++) {
          arr[j].state = 'comparing'; upd(); await delay(); cmp()
          if (arr[j].val <= pivot) { i++; swap(i, j) }
          arr[j].state = 'idle'
        }
        swap(i + 1, hi); arr[i + 1].state = 'sorted'; arr[hi].state = 'idle'; upd()
        await qs(lo, i); await qs(i + 2, hi)
      }
      await qs(0, arr.length - 1)
    } else if (method === 'Merge') {
      const mg = async (lo, hi) => {
        if (lo >= hi || me.stop) return
        const mid = (lo + hi) >> 1
        await mg(lo, mid); await mg(mid + 1, hi)
        const L = arr.slice(lo, mid + 1).map(x => x.val)
        const R = arr.slice(mid + 1, hi + 1).map(x => x.val)
        let i = 0, j = 0, k = lo
        while (i < L.length && j < R.length && !me.stop) {
          arr[k].state = 'comparing'; upd(); await delay(); cmp()
          arr[k].val = L[i] <= R[j] ? L[i++] : (swaps++, count(), R[j++])
          arr[k].state = 'sorted'; k++
        }
        // These two always finish, even after Stop, or bars would be lost
        while (i < L.length) { arr[k].val = L[i++]; arr[k].state = 'sorted'; k++ }
        while (j < R.length) { arr[k].val = R[j++]; arr[k].state = 'sorted'; k++ }
        upd()
      }
      await mg(0, arr.length - 1)
    }

    if (!mine()) return
    arr.forEach(b => (b.state = me.stop ? 'idle' : 'sorted')); upd()
    setRunning(false)
  }, [bars, algo])

  const reset = () => {
    const fresh = genBars()
    drop()
    setRunning(false)
    setBars(fresh)
    setStats({ comparisons: 0, swaps: 0 })
    return fresh
  }

  // Another method while it sorts: that one goes on, with new bars.
  const choose = (method) => {
    setAlgo(method)
    const fresh = reset()
    if (running) run(method, fresh)
  }

  // It sorts by itself once as you arrive.
  const runLatest = useRef(run)
  runLatest.current = run
  useEffect(() => {
    if (still()) return undefined
    const id = setTimeout(() => runLatest.current(), 700)
    return () => clearTimeout(id)
  }, [])

  const cx = COMPLEXITY[algo]
  const toggle = () => {
    if (running) runRef.current.stop = true
    else run()
  }

  return (
    <Deck
      side={
        <>
          <Choice label='Method' options={ALGOS} value={algo} onChange={choose} cell={92} />
          <p className='min-h-[72px] text-[15px] leading-relaxed text-ink-2'>{cx.note}</p>
          <Dial label='Speed' say={`${speed}%`} min={5} max={100} value={speed} onChange={setSpeed} />
          <div className='grid grid-cols-2 gap-3'>
            <Act variant='primary' onClick={toggle}>{running ? 'Stop' : 'Sort'}</Act>
            <Act onClick={reset} disabled={running}>Shuffle</Act>
          </div>
          <Facts items={[['Comparisons', stats.comparisons.toLocaleString()], ['Swaps', stats.swaps.toLocaleString()]]} />
          <Facts items={[['Steps for n bars', cx.time], ['Extra memory', cx.space]]} />
        </>
      }
    >
      <div className='flex h-full flex-col gap-5'>
        <div className='lab-shot flex min-h-[300px] flex-1 items-end gap-[2px] overflow-hidden rounded-2xl bg-bg px-3 pt-6 sm:px-5 lg:min-h-[460px]'>
          {bars.map((b, i) => (
            <div key={i} className='min-w-0 flex-1 rounded-t-[3px]'
              style={{ height: `${b.val}%`, background: b.state === 'comparing' ? COMPARING : b.state === 'pivot' ? PIVOT : barColor(b.val, b.state === 'sorted') }} />
          ))}
        </div>
        <Legend items={[[barColor(50, false), 'Waiting'], [COMPARING, 'Being compared'], [PIVOT, 'Pivot'], [barColor(50, true), 'In place']]} />
      </div>
    </Deck>
  )
}

export default SortingVisualizer
