import { useState, useRef, useCallback, useEffect } from 'react'
import TreeStage, { useNarrow } from './TreeStage'
import { Act, Deck, Facts, Legend, Say, Words } from './kit'

const RED = 'RED'
const BLACK = 'BLACK'

class RBNode {
  constructor(val) {
    this.val = val
    this.color = RED
    this.left = null
    this.right = null
    this.parent = null
  }
}

class RedBlackTreeDS {
  constructor() {
    this.NIL = new RBNode(null)
    this.NIL.color = BLACK
    this.root = this.NIL
  }

  _rotateLeft(x) {
    const y = x.right
    x.right = y.left
    if (y.left !== this.NIL) y.left.parent = x
    y.parent = x.parent
    if (x.parent === null) this.root = y
    else if (x === x.parent.left) x.parent.left = y
    else x.parent.right = y
    y.left = x
    x.parent = y
    return y
  }

  _rotateRight(x) {
    const y = x.left
    x.left = y.right
    if (y.right !== this.NIL) y.right.parent = x
    y.parent = x.parent
    if (x.parent === null) this.root = y
    else if (x === x.parent.right) x.parent.right = y
    else x.parent.left = y
    y.right = x
    x.parent = y
    return y
  }

  insert(val) {
    const steps = []
    const node = new RBNode(val)
    node.left = this.NIL
    node.right = this.NIL

    let parent = null
    let current = this.root

    while (current !== this.NIL) {
      parent = current
      if (val === current.val) return steps
      if (val < current.val) current = current.left
      else current = current.right
    }

    node.parent = parent
    if (parent === null) this.root = node
    else if (val < parent.val) parent.left = node
    else parent.right = node

    steps.push({ type: 'insert', val, snapshot: this._snapshot() })

    if (node.parent === null) {
      node.color = BLACK
      steps.push({ type: 'recolor', val, from: RED, to: BLACK, reason: 'The top one turns black', snapshot: this._snapshot() })
      return steps
    }

    if (node.parent.parent === null) return steps

    this._fixInsert(node, steps)
    return steps
  }

  _fixInsert(z, steps) {
    while (z.parent && z.parent.color === RED) {
      const parent = z.parent
      const grandparent = parent.parent
      if (!grandparent) break

      if (parent === grandparent.left) {
        const uncle = grandparent.right
        if (uncle && uncle.color === RED) {
          // Case 1: Uncle is red — recolor
          parent.color = BLACK
          uncle.color = BLACK
          grandparent.color = RED
          steps.push({
            type: 'recolor',
            nodes: [parent.val, uncle.val, grandparent.val],
            reason: 'Its uncle is red, so parent and uncle turn black',
            snapshot: this._snapshot(),
            highlight: [z.val, parent.val, uncle.val, grandparent.val],
          })
          z = grandparent
        } else {
          if (z === parent.right) {
            // Case 2: Uncle is black, z is right child — left rotation on parent
            z = parent
            steps.push({
              type: 'rotation',
              direction: 'left',
              pivot: z.val,
              reason: `Turn left at ${z.val}`,
              snapshot: null,
              highlight: [z.val],
            })
            this._rotateLeft(z)
            steps[steps.length - 1].snapshot = this._snapshot()
          }
          // Case 3: Uncle is black, z is left child — right rotation on grandparent
          z.parent.color = BLACK
          grandparent.color = RED
          steps.push({
            type: 'recolor',
            nodes: [z.parent.val, grandparent.val],
            reason: `Turn right at ${grandparent.val} and swap the two colours`,
            snapshot: null,
            highlight: [z.val, z.parent ? z.parent.val : null, grandparent.val],
          })
          this._rotateRight(grandparent)
          steps[steps.length - 1].snapshot = this._snapshot()
        }
      } else {
        const uncle = grandparent.left
        if (uncle && uncle.color === RED) {
          parent.color = BLACK
          uncle.color = BLACK
          grandparent.color = RED
          steps.push({
            type: 'recolor',
            nodes: [parent.val, uncle.val, grandparent.val],
            reason: 'Its uncle is red, so parent and uncle turn black',
            snapshot: this._snapshot(),
            highlight: [z.val, parent.val, uncle.val, grandparent.val],
          })
          z = grandparent
        } else {
          if (z === parent.left) {
            z = parent
            steps.push({
              type: 'rotation',
              direction: 'right',
              pivot: z.val,
              reason: `Turn right at ${z.val}`,
              snapshot: null,
              highlight: [z.val],
            })
            this._rotateRight(z)
            steps[steps.length - 1].snapshot = this._snapshot()
          }
          z.parent.color = BLACK
          grandparent.color = RED
          steps.push({
            type: 'recolor',
            nodes: [z.parent.val, grandparent.val],
            reason: `Turn left at ${grandparent.val} and swap the two colours`,
            snapshot: null,
            highlight: [z.val, z.parent ? z.parent.val : null, grandparent.val],
          })
          this._rotateLeft(grandparent)
          steps[steps.length - 1].snapshot = this._snapshot()
        }
      }

      if (z === this.root) break
    }
    this.root.color = BLACK
  }

  _snapshot() {
    const nodes = []
    const traverse = (node, depth) => {
      if (!node || node === this.NIL || node.val === null) return
      nodes.push({ val: node.val, color: node.color, depth })
      traverse(node.left, depth + 1)
      traverse(node.right, depth + 1)
    }
    traverse(this.root, 0)
    return { root: this._cloneTree(this.root), nodes }
  }

  _cloneTree(node) {
    if (!node || node === this.NIL || node.val === null) return null
    return {
      val: node.val,
      color: node.color,
      left: this._cloneTree(node.left),
      right: this._cloneTree(node.right),
    }
  }

  getTree() {
    return this._cloneTree(this.root)
  }

  height() {
    const h = (n) => {
      if (!n || n === this.NIL || n.val === null) return 0
      return 1 + Math.max(h(n.left), h(n.right))
    }
    return h(this.root)
  }

  blackHeight() {
    const bh = (n) => {
      if (!n || n === this.NIL || n.val === null) return 1
      const left = bh(n.left)
      return left + (n.color === BLACK ? 1 : 0)
    }
    return bh(this.root) - 1
  }

  count() {
    const c = (n) => {
      if (!n || n === this.NIL || n.val === null) return 0
      return 1 + c(n.left) + c(n.right)
    }
    return c(this.root)
  }

  has(val) {
    let n = this.root
    while (n !== this.NIL && n.val !== val) n = val < n.val ? n.left : n.right
    return n !== this.NIL
  }

  clear() {
    this.NIL = new RBNode(null)
    this.NIL.color = BLACK
    this.root = this.NIL
  }
}

function computeLayout(root) {
  const positions = {}
  let idx = 0
  const inOrder = (node, depth) => {
    if (!node) return
    inOrder(node.left, depth + 1)
    positions[node.val] = { x: idx, y: depth }
    idx++
    inOrder(node.right, depth + 1)
  }
  inOrder(root, 0)
  return positions
}

function renderRBTree(root, positions, highlight, svgW, svgH) {
  if (!root) return { nodes: [], edges: [] }
  const nodeR = 22
  const count = Object.keys(positions).length
  const xScale = svgW / (count + 1)
  const yScale = 70
  const yOff = 40

  const getPos = (val) => ({
    cx: (positions[val].x + 1) * xScale,
    cy: positions[val].y * yScale + yOff,
  })

  const edges = []
  const nodes = []

  const traverse = (node) => {
    if (!node) return
    const { cx, cy } = getPos(node.val)
    if (node.left) {
      const { cx: lx, cy: ly } = getPos(node.left.val)
      edges.push({ x1: cx, y1: cy, x2: lx, y2: ly, key: `${node.val}-${node.left.val}` })
    }
    if (node.right) {
      const { cx: rx, cy: ry } = getPos(node.right.val)
      edges.push({ x1: cx, y1: cy, x2: rx, y2: ry, key: `${node.val}-${node.right.val}` })
    }

    const isHighlighted = highlight.includes(node.val)
    const fill = node.color === RED ? '#dc2626' : '#262b36'
    const strokeColor = isHighlighted ? '#fbbf24' : node.color === RED ? '#fca5a5' : '#9aa3b2'
    const strokeW = isHighlighted ? 3 : 2

    nodes.push({ val: node.val, cx, cy, fill, strokeColor, strokeW, color: node.color, r: nodeR, isHighlighted })
    traverse(node.left)
    traverse(node.right)
  }
  traverse(root)
  return { nodes, edges }
}

export default function RedBlackTree() {
  // A few numbers are in from the start, so there is a tree to look at
  const [tree] = useState(() => {
    const t = new RedBlackTreeDS()
    ;[40, 20, 60, 10, 30, 50, 70, 25].forEach((v) => t.insert(v))
    return t
  })
  const [treeRoot, setTreeRoot] = useState(() => tree.getTree())
  const [input, setInput] = useState('')
  const [status, setStatus] = useState('')
  const [highlight, setHighlight] = useState([])
  const [animating, setAnimating] = useState(false)
  const [stats, setStats] = useState(() => ({ height: tree.height(), blackHeight: tree.blackHeight(), count: tree.count() }))
  const timersRef = useRef([])
  useEffect(() => () => timersRef.current.forEach(clearTimeout), [])

  // Grows with the tree so deep or wide ones are not cut off
  const narrow = useNarrow()
  const svgW = Math.max(narrow ? 330 : 720, (tree.count() + 1) * (narrow ? 36 : 48))
  const svgH = Math.max(300, tree.height() * 70 + 10)

  const clearTimers = () => {
    timersRef.current.forEach(t => clearTimeout(t))
    timersRef.current = []
  }

  const runInsert = useCallback((val) => {
    if (animating) return
    clearTimers()
    const steps = tree.insert(val)
    if (!steps.length) return setStatus(`${val} is already in the tree`)

    setAnimating(true)
    let delay = 0

    steps.forEach((step, i) => {
      const t = setTimeout(() => {
        if (step.snapshot) {
          setTreeRoot(step.snapshot.root)
        }
        setHighlight(step.highlight || (step.val != null ? [step.val] : []))
        if (step.type === 'insert') setStatus(`${step.val} goes in as a red node`)
        else if (step.type === 'recolor') setStatus(step.reason)
        else if (step.type === 'rotation') setStatus(step.reason)

        if (i === steps.length - 1) {
          const final = setTimeout(() => {
            setHighlight([])
            setAnimating(false)
            setStatus(`${val} is in place`)
            setTreeRoot(tree.getTree())
            setStats({ height: tree.height(), blackHeight: tree.blackHeight(), count: tree.count() })
          }, 400)
          timersRef.current.push(final)
        }
      }, delay)
      timersRef.current.push(t)
      delay += 500
    })
  }, [animating, tree])

  const handleInsert = () => {
    const v = Number(input)
    if (!input.trim() || !Number.isInteger(v) || v < 1 || v > 999) return setStatus('Enter a whole number from 1 to 999')
    setInput('')
    runInsert(v)
  }

  const handleRandom = () => {
    const free = Array.from({ length: 99 }, (_, i) => i + 1).filter(v => !tree.has(v))
    if (!free.length) return setStatus('Every value from 1 to 99 is already in the tree')
    runInsert(free[Math.floor(Math.random() * free.length)])
  }

  const handleClear = () => {
    clearTimers()
    setAnimating(false)
    tree.clear()
    setTreeRoot(null)
    setHighlight([])
    setStatus('The tree is empty')
    setStats({ height: 0, blackHeight: 0, count: 0 })
  }

  const positions = treeRoot ? computeLayout(treeRoot) : {}
  const { nodes, edges } = treeRoot ? renderRBTree(treeRoot, positions, highlight, svgW, svgH) : { nodes: [], edges: [] }

  return (
    <Deck
      side={
        <>
          <div>
            <Words label="Number" say="1 to 999" inputMode="numeric" value={input} onChange={setInput} onKeyDown={e => e.key === 'Enter' && handleInsert()} placeholder="42" disabled={animating} />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Act variant="primary" onClick={handleInsert} disabled={animating}>Insert</Act>
              <Act onClick={handleRandom} disabled={animating}>Add any</Act>
            </div>
            <Act variant="ghost" className="mt-2 w-full" onClick={handleClear}>Clear</Act>
          </div>
          <Facts items={[['Numbers', stats.count], ['Levels', stats.height], ['Black levels', stats.blackHeight]]} />
          <div className="text-[15px] leading-relaxed text-ink-2">
            <p className="mb-2 font-medium text-ink-1">The rules that keep it flat</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Every node is red or black.</li>
              <li>The top one is black.</li>
              <li>So are the empty ends.</li>
              <li>A red node has only black children.</li>
              <li>Every way down passes the same number of black nodes.</li>
            </ol>
          </div>
        </>
      }
    >
      <TreeStage
        label="Red-black tree" w={svgW} h={svgH} minWidth={svgW > 720 ? svgW * 0.8 : 0}
        nodes={nodes.map((n) => ({ key: n.val, x: n.cx, y: n.cy, text: n.val, fill: n.fill, stroke: n.strokeColor, lit: n.isHighlighted }))}
        edges={edges}
      />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
        <Say tone={animating ? 'busy' : 'plain'}>{status}</Say>
        <Legend items={[['#dc2626', 'Red'], ['#5b6372', 'Black'], ['#fbbf24', 'Changing now']]} />
      </div>
    </Deck>
  )
}
