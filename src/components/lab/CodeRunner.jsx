import { useState, useRef, useCallback, useEffect } from 'react'

const EXAMPLES = [
  {
    label: 'Fibonacci (recursive vs memoized)',
    code: `// Fibonacci: recursive vs memoized
function fibRecursive(n) {
  if (n <= 1) return n
  return fibRecursive(n - 1) + fibRecursive(n - 2)
}

function fibMemo(n, memo = {}) {
  if (n in memo) return memo[n]
  if (n <= 1) return n
  memo[n] = fibMemo(n - 1, memo) + fibMemo(n - 2, memo)
  return memo[n]
}

const n = 35
console.log('Computing fib(' + n + ')...')

const t1 = performance.now()
const r1 = fibRecursive(n)
console.log('Recursive result:', r1, '| time:', (performance.now() - t1).toFixed(4) + 'ms')

const t2 = performance.now()
const r2 = fibMemo(n)
const t3 = performance.now()
console.log('Memoized result:', r2, '| time:', (t3 - t2).toFixed(4) + 'ms')
console.log('First 10:', Array.from({length:10}, (_,i) => fibMemo(i)))`,
  },
  {
    label: 'Binary Search',
    code: `// Binary Search implementation
function binarySearch(arr, target) {
  let left = 0, right = arr.length - 1, steps = 0
  while (left <= right) {
    steps++
    const mid = Math.floor((left + right) / 2)
    console.log('  Step', steps + ': checking index', mid, '→ value', arr[mid])
    if (arr[mid] === target) return { index: mid, steps }
    if (arr[mid] < target) left = mid + 1
    else right = mid - 1
  }
  return { index: -1, steps }
}

const arr = Array.from({ length: 20 }, (_, i) => i * 3)
console.log('Array:', arr.join(', '))

const target = 33
console.log('\\nSearching for', target + ':')
const result = binarySearch(arr, target)
console.log(result.index !== -1
  ? 'Found at index ' + result.index + ' in ' + result.steps + ' steps'
  : 'Not found after ' + result.steps + ' steps')

console.log('\\nSearching for 100:')
const r2 = binarySearch(arr, 100)
console.log('Not found after', r2.steps, 'steps (array has', arr.length, 'elements)')`,
  },
  {
    label: 'Quicksort with step counter',
    code: `// Quicksort with step counter
let comparisons = 0, swaps = 0

function quicksort(arr, lo = 0, hi = arr.length - 1) {
  if (lo < hi) {
    const pi = partition(arr, lo, hi)
    quicksort(arr, lo, pi - 1)
    quicksort(arr, pi + 1, hi)
  }
  return arr
}

function partition(arr, lo, hi) {
  const pivot = arr[hi]
  let i = lo - 1
  for (let j = lo; j < hi; j++) {
    comparisons++
    if (arr[j] <= pivot) {
      i++
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
      swaps++
    }
  }
  ;[arr[i + 1], arr[hi]] = [arr[hi], arr[i + 1]]
  swaps++
  return i + 1
}

const arr = [64, 34, 25, 12, 22, 11, 90, 47, 3, 78, 55, 31]
console.log('Input:', arr.join(', '))
const sorted = quicksort([...arr])
console.log('Sorted:', sorted.join(', '))
console.log('Comparisons:', comparisons)
console.log('Swaps:', swaps)
console.log('Array length:', arr.length, '| O(n log n) ≈', Math.round(arr.length * Math.log2(arr.length)))`,
  },
  {
    label: 'Palindrome checker',
    code: `// Check if string is a palindrome (handles Unicode, spaces, punctuation)
function isPalindrome(str) {
  const clean = str.toLowerCase().replace(/[^a-z0-9]/g, '')
  return clean === clean.split('').reverse().join('')
}

function isPalindromePointer(str) {
  const clean = str.toLowerCase().replace(/[^a-z0-9]/g, '')
  let l = 0, r = clean.length - 1
  while (l < r) {
    if (clean[l] !== clean[r]) return false
    l++; r--
  }
  return true
}

const tests = [
  'racecar',
  'A man, a plan, a canal: Panama',
  'Was it a car or a cat I saw?',
  'hello world',
  'No lemon, no melon',
  'Never odd or even',
  'JavaScript',
  '12321',
  '12345',
]

console.log('Palindrome tests:')
tests.forEach(t => {
  const result = isPalindromePointer(t)
  console.log((result ? '✓' : '✗') + ' "' + t + '"')
})`,
  },
  {
    label: 'Flatten nested array',
    code: `// Flatten nested arrays — multiple approaches
function flattenRecursive(arr) {
  return arr.reduce((acc, val) =>
    Array.isArray(val) ? acc.concat(flattenRecursive(val)) : [...acc, val], [])
}

function flattenIterative(arr) {
  const stack = [...arr]
  const result = []
  while (stack.length) {
    const item = stack.pop()
    if (Array.isArray(item)) stack.push(...item)
    else result.unshift(item)
  }
  return result
}

function flattenDepth(arr, depth = 1) {
  if (depth === 0) return arr.slice()
  return arr.reduce((acc, val) =>
    Array.isArray(val) ? acc.concat(flattenDepth(val, depth - 1)) : [...acc, val], [])
}

const nested = [1, [2, 3], [4, [5, 6]], [7, [8, [9, [10]]]]]
console.log('Input:    ', JSON.stringify(nested))
console.log('Recursive:', JSON.stringify(flattenRecursive(nested)))
console.log('Iterative:', JSON.stringify(flattenIterative(nested)))
console.log('Depth 1:  ', JSON.stringify(flattenDepth(nested, 1)))
console.log('Depth 2:  ', JSON.stringify(flattenDepth(nested, 2)))
console.log('Built-in: ', JSON.stringify(nested.flat(Infinity)))`,
  },
]

// Code runs in a throwaway Web Worker: it cannot touch the page, and an
// endless loop is cut off instead of freezing the tab.
const TIME_LIMIT = 5000
const MAX_LINES = 1000
const WORKER_SRC = `
let lines = 0
const format = a => {
  if (typeof a === 'string') return a
  if (a instanceof Error || typeof a === 'function' || typeof a === 'symbol') return String(a)
  try { return JSON.stringify(a) ?? String(a) } catch { return String(a) }
}
const send = (type, args) => {
  if (++lines <= ${MAX_LINES}) postMessage({ type, text: args.map(format).join(' ') })
  else if (lines === ${MAX_LINES} + 1) postMessage({ type: 'warn', text: 'Only the first ${MAX_LINES} lines are shown' })
}
for (const type of ['log', 'info', 'debug', 'warn', 'error']) console[type] = (...args) => send(type, args)
addEventListener('error', e => { e.preventDefault(); send('error', [e.message]) })
addEventListener('unhandledrejection', e => { e.preventDefault(); send('error', [e.reason]) })
onmessage = async ({ data }) => {
  const AsyncFunction = (async () => {}).constructor
  const t0 = performance.now()
  try { await new AsyncFunction(data)() } catch (e) { send('error', [e]) }
  postMessage({ time: (performance.now() - t0).toFixed(3) })
}`

function startWorker(code, onMessage) {
  const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }))
  const worker = new Worker(url)
  URL.revokeObjectURL(url)
  worker.onmessage = e => onMessage(e.data)
  worker.postMessage(code)
  return worker
}

function colorLine(text, type) {
  if (type === 'error') return <span className="text-red-400">{text}</span>
  if (type === 'warn')  return <span className="text-yellow-400">{text}</span>
  // colorize numbers and strings
  const parts = []
  const regex = /("(?:[^"\\]|\\.)*")|('(?:[^'\\]|\\.)*')|(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)|(\btrue\b|\bfalse\b|\bnull\b|\bundefined\b)/g
  let last = 0
  let m
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(<span key={last} className="text-ink-2">{text.slice(last, m.index)}</span>)
    if (m[1] || m[2]) parts.push(<span key={m.index} className="text-green-400">{m[0]}</span>)
    else if (m[3])    parts.push(<span key={m.index} className="text-cyan-400">{m[0]}</span>)
    else if (m[4])    parts.push(<span key={m.index} className="text-purple-400">{m[0]}</span>)
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(<span key={last} className="text-ink-2">{text.slice(last)}</span>)
  return parts.length > 0 ? parts : <span className="text-ink-2">{text}</span>
}

export default function CodeRunner() {
  const [code, setCode] = useState(EXAMPLES[0].code)
  const [output, setOutput] = useState(null)
  const [running, setRunning] = useState(false)
  const textareaRef = useRef(null)
  const jobRef = useRef(null) // { worker, timer } of the current run

  const stop = useCallback(() => {
    clearTimeout(jobRef.current?.timer)
    jobRef.current?.worker.terminate()
    jobRef.current = null
    setRunning(false)
  }, [])
  useEffect(() => stop, [stop])

  const execute = useCallback(() => {
    if (!code.trim()) return
    stop()
    setOutput({ logs: [], time: null })
    setRunning(true)
    let finished = false
    const addLine = line => setOutput(o => ({ ...o, logs: [...o.logs, line] }))
    const worker = startWorker(code, msg => {
      if (msg.time === undefined) return addLine(msg)
      finished = true
      setRunning(false)
      setOutput(o => ({ ...o, time: msg.time }))
    })
    // The worker stays up until the limit so timers and promises can still log
    const timer = setTimeout(() => {
      if (!finished) addLine({ type: 'error', text: `Stopped after ${TIME_LIMIT / 1000} seconds` })
      stop()
    }, TIME_LIMIT)
    jobRef.current = { worker, timer }
  }, [code, stop])

  const onKeyDown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); execute() }
    if (e.key === 'Tab') {
      e.preventDefault()
      const start = e.target.selectionStart
      const newVal = code.substring(0, start) + '  ' + code.substring(e.target.selectionEnd)
      setCode(newVal)
      requestAnimationFrame(() => { if (textareaRef.current) { textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2 } })
    }
  }

  const lines = code.split('\n')

  return (
    <div className="bg-surface-1 rounded-xl p-5 text-ink-1">
      <div className="flex flex-wrap gap-2 mb-3 items-center">
        <select
          onChange={e => { const ex = EXAMPLES.find(x => x.label === e.target.value); if (ex) setCode(ex.code) }}
          className="bg-surface-2 border border-gray-700 text-ink-2 text-xs rounded px-2 py-1.5 focus:outline-none focus:border-cyan-600 font-mono"
          value="">
          <option value="" disabled>Load example…</option>
          {EXAMPLES.map(ex => <option key={ex.label} value={ex.label}>{ex.label}</option>)}
        </select>
        <div className="ml-auto flex gap-2">
          <button onClick={() => { stop(); setCode(''); setOutput(null) }}
            className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-ink-2 text-sm rounded-lg font-semibold transition-colors">Clear</button>
          <button onClick={running ? stop : execute}
            className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-ink-1 text-sm rounded-lg font-semibold transition-colors">{running ? 'Stop' : 'Run'}</button>
          <span className="text-ink-3 text-xs font-mono self-center">Ctrl+Enter</span>
        </div>
      </div>

      <div className="flex rounded-xl overflow-hidden border border-gray-700 bg-bg mb-4">
        <div className="py-3 px-2 bg-surface-1/80 border-r border-line select-none min-w-[2.5rem] text-right">
          {lines.map((_, i) => (
            <div key={i} className="text-ink-3 font-mono text-xs leading-5 px-1">{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          value={code}
          onChange={e => setCode(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          wrap="off"
          rows={Math.max(lines.length, 8)}
          className="flex-1 min-w-0 bg-transparent px-4 py-3 font-mono text-sm text-cyan-100 focus:outline-none resize-y leading-5"
          style={{ minHeight: 200 }}
        />
      </div>

      {output && (
        <div className="bg-bg rounded-xl border border-line overflow-hidden">
          <div className="bg-surface-2/60 px-4 py-2 flex items-center justify-between border-b border-gray-700">
            <span className="text-ink-2 text-xs font-mono uppercase tracking-wide">Output</span>
            <span className="text-ink-3 text-xs font-mono">{output.time ? `${output.time}ms` : running ? 'running…' : 'stopped'} · {output.logs.length} line{output.logs.length !== 1 ? 's' : ''}</span>
          </div>
          <div data-lenis-prevent className="p-4 font-mono text-sm leading-6 max-h-72 overflow-y-auto">
            {output.logs.length === 0 && !running && <span className="text-ink-3">No output</span>}
            {output.logs.map((log, i) => (
              <div key={i} className="whitespace-pre-wrap break-all">
                {colorLine(log.text, log.type)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
