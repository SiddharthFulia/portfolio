import { useState, useRef, useCallback, useEffect } from 'react'
import { still } from '../redesign/motion'
import { Act, Choice, Deck, Dial, Label, Legend, Words, useSettings } from './kit'

// Shows a list of steps one after the other; with reduced motion it goes to the end at once.
function useSteps() {
  const [running, setRunning] = useState(false)
  const timers = useRef([])
  const stop = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setRunning(false)
  }, [])
  useEffect(() => stop, [stop])
  const play = useCallback((count, gap, show, end) => {
    stop()
    if (still()) { show(count - 1); end(); return }
    setRunning(true)
    timers.current = Array.from({ length: count }, (_, i) => setTimeout(() => show(i), i * gap))
    timers.current.push(setTimeout(() => { setRunning(false); end() }, (count - 1) * gap + 380))
  }, [stop])
  return { running, play, stop }
}

// Fills its table once by itself as it appears.
function useOnce(run) {
  const latest = useRef(run)
  latest.current = run
  useEffect(() => {
    const id = setTimeout(() => latest.current(), still() ? 0 : 500)
    return () => clearTimeout(id)
  }, [])
}

const TONE = { now: '#d97706', path: '#9d174d', full: '#17455a', zero: '#22242f', open: '#17171f' }
const toneOf = (value, now, path) => (now ? TONE.now : path ? TONE.path : value == null ? TONE.open : value > 0 ? TONE.full : TONE.zero)
const LEGEND = [[TONE.now, 'Working on it'], [TONE.full, 'Filled in'], [TONE.path, 'Part of the answer']]

// The answer has its own line, so the page does not jump when it arrives.
const Answer = ({ children }) => (
  <p role='status' className='mt-5 min-h-[40px] text-2xl font-semibold leading-tight text-ink-1'>{children}</p>
)
const Rule = ({ children, says }) => (
  <div>
    <Label>The rule</Label>
    <p className='text-[15px] leading-relaxed text-ink-2'>{says}</p>
    <code className='mt-3 block break-words rounded-xl bg-bg px-4 py-3 font-mono text-[15px] leading-relaxed text-ink-1'>{children}</code>
  </div>
)

// The table of the two larger problems. Its cells share the width, and only a
// narrow phone has to scroll it.
function Table({ head, rows, cell, corner, side = '64px' }) {
  return (
    <div className='overflow-x-auto rounded-2xl bg-bg p-3 sm:p-5'>
      <table className='w-full table-fixed border-separate border-spacing-[3px] text-center text-base tabular-nums' style={{ minWidth: head.length * 32 + 70 }}>
        <colgroup><col style={{ width: side }} /></colgroup>
        <thead>
          <tr><th className='text-left text-sm font-medium text-ink-2'>{corner}</th>{head.map((h, j) => <th key={j} scope='col' className='h-8 font-semibold text-ink-1'>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((name, i) => (
            <tr key={i}>
              <th scope='row' className='h-11 pr-2 text-left text-[15px] font-semibold text-ink-1'>{name}</th>
              {head.map((_, j) => {
                const { value, now, path } = cell(i, j)
                return <td key={j} className='h-11 rounded-lg font-semibold text-white transition-colors duration-200' style={{ background: toneOf(value, now, path) }}>{value ?? ''}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Fibonacci ────────────────────────────────────────────────
function FibSection({ picker }) {
  const [n, setN] = useState(12)
  const [done, setDone] = useState(-1)   // how many cells are filled, minus one
  const { running, play, stop } = useSteps()
  useSettings({ problem: 'fib', n })

  const table = [0, 1]
  for (let i = 2; i <= n; i++) table[i] = table[i - 1] + table[i - 2]

  const run = useCallback(() => {
    setDone(-1)
    play(n + 1, 260, setDone, () => setDone(n))
  }, [n, play])
  useOnce(run)
  const reset = () => { stop(); setDone(-1) }
  const over = !running && done === n

  return (
    <Deck side={
      <>
        {picker}
        <Rule says='Each number is the sum of the two before it. Because both are already in the table, nothing is worked out twice.'>F(n) = F(n-1) + F(n-2)</Rule>
        <Dial label='How far' say={`F(${n})`} min={2} max={15} value={n} onChange={(v) => { reset(); setN(v) }} />
        <div className='grid grid-cols-2 gap-3'>
          <Act variant='primary' onClick={run} disabled={running}>{running ? 'Filling in' : 'Fill it in'}</Act>
          <Act onClick={reset}>Empty it</Act>
        </div>
      </>
    }>
      <ol className='grid grid-cols-4 gap-2 rounded-2xl bg-bg p-3 sm:grid-cols-6 sm:p-5 lg:min-h-[340px] lg:content-center'>
        {table.slice(0, n + 1).map((v, i) => {
          const now = running && i === done
          const source = running && (i === done - 1 || i === done - 2) && done > 1
          return (
            <li key={i} className='rounded-xl px-2 pb-2 pt-3 text-center transition-colors duration-300' style={{ background: i > done ? TONE.zero : now ? TONE.now : source || (over && i === n) ? TONE.path : TONE.full }}>
              <span className='block text-2xl font-semibold tabular-nums text-white'>{i > done ? '\u00a0' : v}</span>
              <span className='block text-sm text-white/75'>F({i})</span>
            </li>
          )
        })}
      </ol>
      <Legend className='mt-4' items={[[TONE.now, 'Working on it'], [TONE.path, 'Added up for it'], [TONE.full, 'Filled in']]} />
      <Answer>{over ? `F(${n}) is ${table[n]}` : ''}</Answer>
    </Deck>
  )
}

// ── LCS ─────────────────────────────────────────────────────
function LCSSection({ picker }) {
  const [s1, setS1] = useState('ABCBDAB')
  const [s2, setS2] = useState('BDCAB')
  const [dpTable, setDpTable] = useState([])
  const [path, setPath] = useState([])
  const [current, setCurrent] = useState(null)
  const [result, setResult] = useState(null)
  const { running, play, stop } = useSteps()
  useSettings({ problem: 'lcs', first: s1.toUpperCase(), second: s2.toUpperCase() })

  const run = useCallback(() => {
    if (!s1 || !s2) return
    setPath([])
    setCurrent(null)
    setResult(null)

    const a = s1.slice(0, 8).toUpperCase()
    const b = s2.slice(0, 8).toUpperCase()
    const m = a.length, nnLen = b.length
    const dp = Array(m + 1).fill(null).map(() => Array(nnLen + 1).fill(0))

    const steps = []
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= nnLen; j++) {
        if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1
        else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1])
        steps.push({ i, j, snap: dp.map(r => [...r]) })
      }
    }

    // Backtrack
    const pathSet = new Set()
    let i = m, j = nnLen
    const lcsChars = []
    while (i > 0 && j > 0) {
      if (a[i - 1] === b[j - 1]) {
        pathSet.add(`${i},${j}`)
        lcsChars.unshift(a[i - 1])
        i--; j--
      } else if (dp[i - 1][j] > dp[i][j - 1]) {
        i--
      } else {
        j--
      }
    }

    play(steps.length, 80, (idx) => {
      setDpTable(steps[idx].snap)
      setCurrent(`${steps[idx].i},${steps[idx].j}`)
    }, () => {
      setDpTable(dp)
      setPath([...pathSet])
      setCurrent(null)
      setResult(lcsChars.join(''))
    })
  }, [s1, s2, play])
  useOnce(run)

  const a = s1.slice(0, 8).toUpperCase()
  const b = s2.slice(0, 8).toUpperCase()

  const reset = () => { stop(); setDpTable([]); setPath([]); setCurrent(null); setResult(null) }

  // Letters of both words that ended up in the answer
  const used = path.map((k) => k.split(',').map(Number))
  const word = (text, axis) => text.split('').map((c, k) => (
    <span key={k} className='grid h-11 w-9 place-items-center rounded-lg text-xl font-semibold text-white transition-colors duration-300 sm:w-11' style={{ background: used.some((u) => u[axis] === k + 1) ? TONE.path : TONE.zero }}>{c}</span>
  ))

  return (
    <Deck side={
      <>
        {picker}
        <Rule says='If two letters match, take the cell up and left and add one. If not, take the better one of above and left.'>
          match: d[i-1][j-1] + 1<br />else: max(d[i-1][j], d[i][j-1])
        </Rule>
        <Words label='First word' say={`${s1.length}/8`} value={s1} maxLength={8} onChange={(v) => { reset(); setS1(v.slice(0, 8)) }} placeholder='SOLVE' />
        <Words label='Second word' say={`${s2.length}/8`} value={s2} maxLength={8} onChange={(v) => { reset(); setS2(v.slice(0, 8)) }} placeholder='RESOLVED' />
        <div className='grid grid-cols-2 gap-3'>
          <Act variant='primary' onClick={run} disabled={running || !s1 || !s2}>{running ? 'Comparing' : 'Compare'}</Act>
          <Act onClick={reset}>Empty it</Act>
        </div>
      </>
    }>
      <Table
        corner='' side='34px' head={['', ...b]} rows={['', ...a]}
        cell={(i, j) => ({ value: dpTable[i]?.[j], now: current === `${i},${j}`, path: path.includes(`${i},${j}`) })}
      />
      <Legend className='mt-4' items={LEGEND} />
      <Answer>{result === null ? '' : result ? `${result} is in both, ${result.length} letter${result.length === 1 ? '' : 's'} long` : 'They share no letter'}</Answer>
      <div className='mt-3 space-y-1.5' aria-hidden>
        <div className='flex flex-wrap gap-1.5'>{word(a, 0)}</div>
        <div className='flex flex-wrap gap-1.5'>{word(b, 1)}</div>
      </div>
    </Deck>
  )
}

// ── 0/1 Knapsack ────────────────────────────────────────────
const ITEMS = [{ w: 2, v: 6 }, { w: 2, v: 10 }, { w: 3, v: 12 }, { w: 5, v: 20 }, { w: 1, v: 3 }]

function KnapsackSection({ picker }) {
  const items = ITEMS
  const [capacity, setCapacity] = useState(8)
  const [dpTable, setDpTable] = useState([])
  const [selected, setSelected] = useState([])
  const [current, setCurrent] = useState(null)
  const [result, setResult] = useState(null)
  const { running, play, stop } = useSteps()
  useSettings({ problem: 'knapsack', capacity })

  const run = useCallback(() => {
    setSelected([])
    setCurrent(null)
    setResult(null)

    const W = Math.min(capacity, 15)
    const n = items.length
    const dp = Array(n + 1).fill(null).map(() => Array(W + 1).fill(0))
    const steps = []

    for (let i = 1; i <= n; i++) {
      for (let w = 0; w <= W; w++) {
        const item = items[i - 1]
        if (item.w <= w) {
          dp[i][w] = Math.max(dp[i - 1][w], dp[i - 1][w - item.w] + item.v)
        } else {
          dp[i][w] = dp[i - 1][w]
        }
        steps.push({ i, w, snap: dp.map(r => [...r]) })
      }
    }

    // Backtrack
    const sel = []
    let i = n, w = W
    while (i > 0 && w > 0) {
      if (dp[i][w] !== dp[i - 1][w]) {
        sel.push(i - 1)
        w -= items[i - 1].w
      }
      i--
    }

    play(steps.length, 60, (idx) => {
      setDpTable(steps[idx].snap)
      setCurrent(`${steps[idx].i},${steps[idx].w}`)
    }, () => {
      setDpTable(dp)
      setSelected(sel)
      setCurrent(null)
      setResult(dp[n][W])
    })
  }, [items, capacity, play])
  useOnce(run)

  const W = Math.min(capacity, 15)

  const reset = () => { stop(); setDpTable([]); setSelected([]); setCurrent(null); setResult(null) }

  const load = selected.reduce((sum, i) => sum + items[i].w, 0)

  return (
    <Deck side={
      <>
        {picker}
        <Rule says='For every thing, compare the bag without it and the bag with it, and keep the more valuable one.'>max(d[i-1][w], d[i-1][w-weight] + value)</Rule>
        <Dial label='The bag holds' say={`${capacity} kg`} min={1} max={15} value={capacity} onChange={(v) => { reset(); setCapacity(v) }} />
        <div className='grid grid-cols-2 gap-3'>
          <Act variant='primary' onClick={run} disabled={running}>{running ? 'Packing' : 'Pack it'}</Act>
          <Act onClick={reset}>Empty it</Act>
        </div>
      </>
    }>
      <ul className='mb-4 grid grid-cols-3 gap-2 sm:grid-cols-5'>
        {items.map((item, i) => (
          <li key={i} className='rounded-2xl px-3 py-3 text-center text-white transition-[background-color,transform] duration-300 motion-reduce:transform-none' style={{ background: selected.includes(i) ? TONE.path : TONE.zero, transform: selected.includes(i) ? 'translateY(-4px)' : 'none' }}>
            <span className='block text-xl font-semibold'>{item.w} kg</span>
            <span className='block text-[15px] text-white/80'>worth {item.v}</span>
          </li>
        ))}
      </ul>
      <Table
        corner='Bag, kg' head={Array.from({ length: W + 1 }, (_, j) => j)} rows={['none', ...items.map((it) => `+ ${it.w} kg`)]}
        cell={(i, j) => ({ value: dpTable[i]?.[j], now: current === `${i},${j}`, path: result !== null && i === items.length && j === W })}
      />
      <Legend className='mt-4' items={LEGEND} />
      <Answer>{result === null ? '' : `The best bag is worth ${result} and weighs ${load} kg`}</Answer>
    </Deck>
  )
}

const TABS = [
  { key: 'fib', label: 'Fibonacci' },
  { key: 'lcs', label: 'Shared letters' },
  { key: 'knapsack', label: 'Pack a bag' },
]

export default function DPVisualizer() {
  const [tab, setTab] = useState('fib')
  const picker = <Choice label='Problem' options={TABS} value={tab} onChange={setTab} cell={140} />
  if (tab === 'lcs') return <LCSSection picker={picker} />
  if (tab === 'knapsack') return <KnapsackSection picker={picker} />
  return <FibSection picker={picker} />
}
