import { useState, useRef, useCallback, useEffect } from 'react'
import TreeStage, { useNarrow } from './TreeStage'
import { Act, Choice, Deck, Facts, Say, Words, useSettings } from './kit'

function computeTreeLayout(arr, svgW) {
  const positions = {}
  if (!arr.length) return positions

  const place = (i, depth, left, right) => {
    if (i >= arr.length) return
    const cx = (left + right) / 2
    const cy = depth * 72 + 45
    positions[i] = { cx, cy }
    place(2 * i + 1, depth + 1, left, (left + right) / 2)
    place(2 * i + 2, depth + 1, (left + right) / 2, right)
  }
  place(0, 0, 0, svgW)
  return positions
}

const MAX_SIZE = 31 // five full levels, the most that stays readable

export default function HeapVisualizer() {
  const [mode, setMode] = useState('min') // 'min' | 'max'
  const [heap, setHeap] = useState([10, 20, 15, 40, 30, 50, 25])
  const [input, setInput] = useState('')
  const [highlight, setHighlight] = useState([])
  const [swapPair, setSwapPair] = useState([])
  const [status, setStatus] = useState('The smallest number sits on top')
  const [animating, setAnimating] = useState(false)
  useSettings({ largestFirst: mode === 'max' })
  const timersRef = useRef([])
  useEffect(() => () => timersRef.current.forEach(clearTimeout), [])

  const levels = heap.length ? Math.floor(Math.log2(heap.length)) + 1 : 0
  const narrow = useNarrow()
  const svgW = narrow ? (levels > 4 ? 680 : levels > 3 ? 380 : 330) : levels > 4 ? 800 : 680
  const svgH = Math.max(270, levels * 72 + 10)
  const nodeR = narrow && levels > 3 ? 19 : 22

  const cmp = useCallback((a, b) => mode === 'min' ? a < b : a > b, [mode])

  const clearTimers = () => {
    timersRef.current.forEach(t => clearTimeout(t))
    timersRef.current = []
  }

  const animateSteps = (steps, finalHeap, finalStatus) => {
    setAnimating(true)
    let delay = 0
    steps.forEach((step, i) => {
      const t = setTimeout(() => {
        setHighlight(step.highlight || [])
        setSwapPair(step.swap || [])
        setStatus(step.msg)
        if (step.heap) setHeap([...step.heap])
        if (i === steps.length - 1) {
          const last = setTimeout(() => {
            setHighlight([])
            setSwapPair([])
            setHeap([...finalHeap])
            setStatus(finalStatus)
            setAnimating(false)
          }, 450)
          timersRef.current.push(last)
        }
      }, delay)
      timersRef.current.push(t)
      delay += 500
    })
  }

  const handleInsert = useCallback(() => {
    if (animating) return
    const v = Number(input)
    if (!input.trim() || !Number.isInteger(v) || Math.abs(v) > 999) return setStatus('Enter a whole number from -999 to 999')
    if (heap.length >= MAX_SIZE) return setStatus(`The heap is full at ${MAX_SIZE}. Take one out first.`)
    setInput('')

    const arr = [...heap, v]
    const steps = []
    let i = arr.length - 1

    steps.push({ heap: [...arr], highlight: [i], msg: `${v} joins at the end, place ${i}` })

    while (i > 0) {
      const parent = Math.floor((i - 1) / 2)
      if (cmp(arr[i], arr[parent])) {
        steps.push({ heap: [...arr], highlight: [i, parent], swap: [i, parent], msg: `${arr[i]} and ${arr[parent]} swap places` });
        [arr[i], arr[parent]] = [arr[parent], arr[i]]
        steps.push({ heap: [...arr], highlight: [parent], msg: `${arr[parent]} moves up to place ${parent}` })
        i = parent
      } else {
        steps.push({ heap: [...arr], highlight: [i], msg: `${arr[i]} can stay below its parent` })
        break
      }
    }

    animateSteps(steps, arr, `${v} is in place`)
  }, [heap, input, animating, cmp, mode])

  const handleExtract = useCallback(() => {
    if (!heap.length || animating) return

    const arr = [...heap]
    const extracted = arr[0]
    const steps = []

    steps.push({ heap: [...arr], highlight: [0], msg: `${extracted} leaves from the top` })

    if (arr.length === 1) {
      animateSteps(steps, [], `Took out ${extracted}. Nothing is left.`)
      return
    }

    arr[0] = arr[arr.length - 1]
    arr.pop()
    steps.push({ heap: [...arr], highlight: [0], msg: `The last one, ${arr[0]}, moves to the top` })

    let i = 0
    while (true) {
      const left = 2 * i + 1
      const right = 2 * i + 2
      let target = i

      if (left < arr.length && cmp(arr[left], arr[target])) target = left
      if (right < arr.length && cmp(arr[right], arr[target])) target = right

      if (target !== i) {
        steps.push({ heap: [...arr], highlight: [i, target], swap: [i, target], msg: `${arr[i]} and ${arr[target]} swap places` });
        [arr[i], arr[target]] = [arr[target], arr[i]]
        steps.push({ heap: [...arr], highlight: [target], msg: `${arr[target]} sinks to place ${target}` })
        i = target
      } else {
        steps.push({ heap: [...arr], highlight: [i], msg: `${arr[i]} has found its place` })
        break
      }
    }

    animateSteps(steps, arr, `Took out ${extracted}`)
  }, [heap, animating, cmp, mode])

  const handleHeapify = useCallback(() => {
    if (animating) return
    const vals = Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 10)
    const arr = [...vals]
    const steps = []
    steps.push({ heap: [...arr], highlight: [], msg: `Eight random numbers, in no order yet` })

    for (let i = Math.floor(arr.length / 2) - 1; i >= 0; i--) {
      let j = i
      steps.push({ heap: [...arr], highlight: [j], msg: `Look at ${arr[j]}` })
      while (true) {
        const left = 2 * j + 1
        const right = 2 * j + 2
        let target = j
        if (left < arr.length && cmp(arr[left], arr[target])) target = left
        if (right < arr.length && cmp(arr[right], arr[target])) target = right
        if (target !== j) {
          steps.push({ heap: [...arr], highlight: [j, target], swap: [j, target], msg: `${arr[j]} and ${arr[target]} swap places` });
          [arr[j], arr[target]] = [arr[target], arr[j]]
          steps.push({ heap: [...arr], highlight: [target], msg: `${arr[target]} sinks to place ${target}` })
          j = target
        } else break
      }
    }

    animateSteps(steps, arr, `Done: the ${mode === 'min' ? 'smallest' : 'largest'} is on top`)
  }, [animating, cmp, mode])

  const handleModeToggle = (newMode) => {
    if (animating) return
    clearTimers()
    setMode(newMode)
    setHighlight([])
    setSwapPair([])
    // Re-heapify current array for new mode
    const arr = [...heap]
    const newCmp = newMode === 'min' ? (a, b) => a < b : (a, b) => a > b
    for (let i = Math.floor(arr.length / 2) - 1; i >= 0; i--) {
      let j = i
      while (true) {
        const left = 2 * j + 1
        const right = 2 * j + 2
        let target = j
        if (left < arr.length && newCmp(arr[left], arr[target])) target = left
        if (right < arr.length && newCmp(arr[right], arr[target])) target = right
        if (target !== j) {
          ;[arr[j], arr[target]] = [arr[target], arr[j]]
          j = target
        } else break
      }
    }
    setHeap(arr)
    setStatus(`Now the ${newMode === 'min' ? 'smallest' : 'largest'} number sits on top`)
  }

  const positions = computeTreeLayout(heap, svgW)

  const look = (i) => {
    if (swapPair.includes(i)) return ['#b45309', '#fbbf24']
    if (highlight.includes(i)) return ['#6d28d9', '#c4b5fd']
    if (i === 0) return ['#9f1239', '#fb7185']
    return ['#17455a', '#22d3ee']
  }
  const lit = (i) => highlight.includes(i) || swapPair.includes(i)
  // Two equal numbers in a heap are common, so a node is known by its number and
  // how often that number came before; that lets it glide when two swap places.
  const seen = {}
  const keys = heap.map((v) => { seen[v] = (seen[v] ?? 0) + 1; return `${v}.${seen[v]}` })

  return (
    <Deck
      side={
        <>
          <Choice label="On top" value={mode} onChange={handleModeToggle} options={[{ key: 'min', label: 'Smallest' }, { key: 'max', label: 'Largest' }]} cell={110} />
          <div>
            <Words label="Number" say="-999 to 999" value={input} onChange={setInput} onKeyDown={e => e.key === 'Enter' && handleInsert()} placeholder="7" disabled={animating} />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Act variant="primary" onClick={handleInsert} disabled={animating}>Insert</Act>
              <Act onClick={handleExtract} disabled={animating || !heap.length}>Take the top</Act>
            </div>
            <Act variant="ghost" className="mt-2 w-full" onClick={handleHeapify} disabled={animating}>Build one from random numbers</Act>
          </div>
          <Facts items={[['Numbers', heap.length], ['Levels', levels]]} />
          <p className="text-[15px] leading-relaxed text-ink-2">
            The tree needs no links: the parent of place i is at (i - 1) / 2, rounded down, and its children are at 2i + 1
            and 2i + 2. That is why the whole heap fits in the plain list below it.
          </p>
        </>
      }
    >
      <TreeStage
        label={`${mode === 'min' ? 'Min' : 'Max'} heap`} empty="The heap is empty" w={svgW} h={svgH} r={nodeR} minWidth={levels > 4 ? 640 : 0}
        nodes={heap.map((val, i) => ({ key: keys[i], x: positions[i].cx, y: positions[i].cy, text: val, note: i, fill: look(i)[0], stroke: look(i)[1], lit: lit(i) }))}
        edges={heap.slice(1).map((_, k) => {
          const i = k + 1, p = Math.floor(k / 2)
          return { key: `e-${i}`, x1: positions[p].cx, y1: positions[p].cy, x2: positions[i].cx, y2: positions[i].cy }
        })}
      />
      <Say className="mt-4" tone={animating ? 'busy' : 'plain'}>{status}</Say>
      <ol aria-label="The same heap as a list" className="mt-4 flex flex-wrap gap-1.5">
        {heap.map((val, i) => (
          <li key={i} className="min-w-[52px] rounded-xl px-3 pb-1 pt-2 text-center transition-colors duration-300" style={{ background: lit(i) || i === 0 ? look(i)[0] : 'rgb(var(--bg-c))' }}>
            <span className="block text-lg font-semibold tabular-nums text-white">{val}</span>
            <span className="block text-sm tabular-nums text-white/75">{i}</span>
          </li>
        ))}
      </ol>
    </Deck>
  )
}
