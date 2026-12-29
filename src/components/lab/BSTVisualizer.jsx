import { useState, useRef, useEffect } from 'react'

class BSTNode {
  constructor(val) {
    this.val = val
    this.left = null
    this.right = null
  }
}

class BST {
  constructor() {
    this.root = null
  }

  insert(val) {
    const node = new BSTNode(val)
    if (!this.root) { this.root = node; return }
    let cur = this.root
    while (true) {
      if (val === cur.val) return
      if (val < cur.val) {
        if (!cur.left) { cur.left = node; return }
        cur = cur.left
      } else {
        if (!cur.right) { cur.right = node; return }
        cur = cur.right
      }
    }
  }

  search(val) {
    const path = []
    let cur = this.root
    while (cur) {
      path.push(cur.val)
      if (val === cur.val) return { found: true, path }
      cur = val < cur.val ? cur.left : cur.right
    }
    return { found: false, path }
  }

  delete(val) {
    this.root = this._deleteNode(this.root, val)
  }

  _deleteNode(node, val) {
    if (!node) return null
    if (val < node.val) { node.left = this._deleteNode(node.left, val); return node }
    if (val > node.val) { node.right = this._deleteNode(node.right, val); return node }
    if (!node.left) return node.right
    if (!node.right) return node.left
    let minNode = node.right
    while (minNode.left) minNode = minNode.left
    node.val = minNode.val
    node.right = this._deleteNode(node.right, minNode.val)
    return node
  }

  inOrder() {
    const res = []
    const traverse = (n) => { if (!n) return; traverse(n.left); res.push(n.val); traverse(n.right) }
    traverse(this.root)
    return res
  }

  preOrder() {
    const res = []
    const traverse = (n) => { if (!n) return; res.push(n.val); traverse(n.left); traverse(n.right) }
    traverse(this.root)
    return res
  }

  postOrder() {
    const res = []
    const traverse = (n) => { if (!n) return; traverse(n.left); traverse(n.right); res.push(n.val) }
    traverse(this.root)
    return res
  }

  height() {
    const h = (n) => { if (!n) return 0; return 1 + Math.max(h(n.left), h(n.right)) }
    return h(this.root)
  }

  count() {
    const c = (n) => { if (!n) return 0; return 1 + c(n.left) + c(n.right) }
    return c(this.root)
  }

  clone() {
    const cloneNode = (n) => {
      if (!n) return null
      const node = new BSTNode(n.val)
      node.left = cloneNode(n.left)
      node.right = cloneNode(n.right)
      return node
    }
    const t = new BST()
    t.root = cloneNode(this.root)
    return t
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

function renderTree(root, positions, highlighted, searchPath, found, svgW, svgH) {
  if (!root) return { nodes: [], edges: [] }
  const nodeR = 22
  const xScale = svgW / (Object.keys(positions).length + 1)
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
    let fill = '#1e3a4a'
    let stroke = '#22d3ee'
    let textColor = '#e2e8f0'
    if (searchPath.includes(node.val)) {
      fill = '#713f12'
      stroke = '#facc15'
      textColor = '#fef08a'
    }
    if (highlighted === node.val) {
      fill = found ? '#14532d' : '#7f1d1d'
      stroke = found ? '#4ade80' : '#f87171'
      textColor = found ? '#bbf7d0' : '#fecaca'
    }
    nodes.push({ val: node.val, cx, cy, fill, stroke, textColor, r: nodeR })
    traverse(node.left)
    traverse(node.right)
  }
  traverse(root)
  return { nodes, edges }
}

export default function BSTVisualizer() {
  const [bst, setBst] = useState(() => {
    const t = new BST()
    ;[50, 30, 70, 20, 40, 60, 80, 10, 25].forEach(v => t.insert(v))
    return t
  })
  const [input, setInput] = useState('')
  const [searchPath, setSearchPath] = useState([])
  const [highlighted, setHighlighted] = useState(null)
  const [foundStatus, setFoundStatus] = useState(null)
  const [animating, setAnimating] = useState(false)
  const [traversalMode, setTraversalMode] = useState('inorder')
  const [notice, setNotice] = useState(null) // { ok, text }
  const timersRef = useRef([])

  useEffect(() => () => timersRef.current.forEach(clearTimeout), [])

  // Grows with the tree so deep or wide ones are not cut off
  const svgW = Math.max(700, (bst.count() + 1) * 48)
  const svgH = Math.max(380, bst.height() * 70 + 40)

  const positions = bst.root ? computeLayout(bst.root) : {}
  const { nodes, edges } = renderTree(bst.root, positions, highlighted, searchPath, foundStatus === true, svgW, svgH)

  // Drops the last search, including one that is still animating
  const resetSearch = () => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
    setAnimating(false)
    setSearchPath([])
    setHighlighted(null)
    setFoundStatus(null)
    setNotice(null)
  }

  const readValue = () => {
    const v = Number(input)
    if (input.trim() && Number.isInteger(v) && v >= 1 && v <= 999) return v
    setNotice({ ok: false, text: 'Enter a whole number from 1 to 999' })
    return null
  }

  const insertValue = (v) => {
    const t = bst.clone()
    t.insert(v)
    setBst(t)
    setNotice({ ok: true, text: `Inserted ${v}` })
  }

  const handleInsert = () => {
    resetSearch()
    const v = readValue()
    if (v === null) return
    if (bst.search(v).found) return setNotice({ ok: false, text: `${v} is already in the tree` })
    insertValue(v)
    setInput('')
  }

  const handleDelete = () => {
    resetSearch()
    const v = readValue()
    if (v === null) return
    if (!bst.search(v).found) return setNotice({ ok: false, text: `${v} is not in the tree` })
    const t = bst.clone()
    t.delete(v)
    setBst(t)
    setInput('')
    setNotice({ ok: true, text: `Deleted ${v}` })
  }

  const handleSearch = () => {
    if (animating) return
    resetSearch()
    const v = readValue()
    if (v === null) return
    const { found, path } = bst.search(v)
    setAnimating(true)
    timersRef.current = path.map((_, i) => setTimeout(() => setSearchPath(path.slice(0, i + 1)), i * 350))
    timersRef.current.push(setTimeout(() => {
      setHighlighted(found ? v : path[path.length - 1])
      setFoundStatus(found)
      setNotice({ ok: found, text: found ? `Found ${v} in ${path.length} step${path.length === 1 ? '' : 's'}` : `${v} not found in tree` })
      setAnimating(false)
    }, path.length * 350 + 100))
  }

  const handleRandom = () => {
    resetSearch()
    const free = Array.from({ length: 99 }, (_, i) => i + 1).filter(v => !bst.search(v).found)
    if (!free.length) return setNotice({ ok: false, text: 'Every value from 1 to 99 is already in the tree' })
    insertValue(free[Math.floor(Math.random() * free.length)])
  }

  const handleClear = () => {
    resetSearch()
    setBst(new BST())
    setInput('')
  }

  const traversalOutput = () => {
    if (!bst.root) return []
    if (traversalMode === 'inorder') return bst.inOrder()
    if (traversalMode === 'preorder') return bst.preOrder()
    return bst.postOrder()
  }

  const onKey = (e) => { if (e.key === 'Enter') handleInsert() }

  return (
    <div className="bg-surface-1 rounded-xl p-5 text-ink-1 select-none">
      <div className="flex flex-wrap gap-3 mb-4 items-center">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Value (1–999)"
          className="bg-surface-2 border border-gray-700 text-cyan-300 placeholder-gray-600 px-3 py-1.5 rounded-lg font-mono text-sm w-36 focus:outline-none focus:border-cyan-500"
        />
        <button onClick={handleInsert} className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-ink-1 text-sm rounded-lg font-semibold transition-colors">Insert</button>
        <button onClick={handleSearch} className="px-3 py-1.5 bg-yellow-600 hover:bg-yellow-500 text-ink-1 text-sm rounded-lg font-semibold transition-colors">Search</button>
        <button onClick={handleDelete} className="px-3 py-1.5 bg-red-700 hover:bg-red-600 text-ink-1 text-sm rounded-lg font-semibold transition-colors">Delete</button>
        <button onClick={handleRandom} className="px-3 py-1.5 bg-purple-700 hover:bg-purple-600 text-ink-1 text-sm rounded-lg font-semibold transition-colors">Random</button>
        <button onClick={handleClear} className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-ink-1 text-sm rounded-lg font-semibold transition-colors">Clear</button>
        <div className="ml-auto flex gap-3 text-xs text-ink-2">
          <span>Height: <span className="text-cyan-400 font-bold">{bst.height()}</span></span>
          <span>Nodes: <span className="text-cyan-400 font-bold">{bst.count()}</span></span>
        </div>
      </div>

      {notice && (
        <div role="status" className={`mb-3 px-3 py-1.5 rounded-lg text-sm font-semibold ${notice.ok ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
          {notice.text}
        </div>
      )}

      <div className="bg-bg rounded-xl overflow-x-auto mb-4">
        <svg width="100%" viewBox={`0 0 ${svgW} ${svgH}`} style={{ minWidth: svgW > 700 ? svgW * 0.8 : 480 }}>
          <defs>
            <filter id="glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur" />
              <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {edges.map(e => (
            <line key={e.key} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="#374151" strokeWidth="2" />
          ))}
          {nodes.map(n => (
            <g key={n.val}>
              <circle cx={n.cx} cy={n.cy} r={n.r} fill={n.fill} stroke={n.stroke} strokeWidth="2"
                style={{ filter: (searchPath.includes(n.val) || highlighted === n.val) ? 'url(#glow)' : 'none', transition: 'fill 0.3s, stroke 0.3s' }} />
              <text x={n.cx} y={n.cy + 5} textAnchor="middle" fill={n.textColor} fontSize="13" fontWeight="700" fontFamily="monospace">{n.val}</text>
            </g>
          ))}
          {nodes.length === 0 && (
            <text x={svgW / 2} y={svgH / 2} textAnchor="middle" fill="#4b5563" fontSize="16">Tree is empty — insert values above</text>
          )}
        </svg>
      </div>

      <div className="flex flex-wrap gap-3 items-start">
        <div className="flex gap-1.5">
          {['inorder', 'preorder', 'postorder'].map(m => (
            <button key={m} onClick={() => setTraversalMode(m)}
              className={`px-2.5 py-1 rounded text-xs font-mono font-semibold transition-colors ${traversalMode === m ? 'bg-cyan-700 text-ink-1' : 'bg-surface-2 text-ink-2 hover:bg-gray-700'}`}>
              {m}
            </button>
          ))}
        </div>
        <div className="bg-surface-2 rounded-lg px-3 py-2 flex-1 min-w-0">
          <span className="text-ink-3 text-xs font-mono mr-2">{traversalMode}:</span>
          <span className="text-cyan-300 font-mono text-xs break-all">{traversalOutput().join(' → ')}</span>
        </div>
      </div>
    </div>
  )
}
