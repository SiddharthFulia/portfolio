import { useState, useRef, useEffect } from 'react'
import TreeStage, { useNarrow } from './TreeStage'
import { Act, Choice, Deck, Facts, Label, Say, Words } from './kit'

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
    let fill = '#17455a'
    let stroke = '#22d3ee'
    let textColor = '#e2e8f0'
    if (searchPath.includes(node.val)) {
      fill = '#a16207'
      stroke = '#facc15'
      textColor = '#fef08a'
    }
    if (highlighted === node.val) {
      fill = found ? '#15803d' : '#9f1239'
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
  const narrow = useNarrow()
  const svgW = Math.max(narrow ? 330 : 700, (bst.count() + 1) * (narrow ? 36 : 48))
  const svgH = Math.max(300, bst.height() * 70 + 10)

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
    <Deck
      side={
        <>
          <div>
            <Words label="Number" say="1 to 999" inputMode="numeric" value={input} onChange={setInput} onKeyDown={onKey} placeholder="42" />
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Act variant="primary" className="!px-2" onClick={handleInsert}>Insert</Act>
              <Act className="!px-2" onClick={handleSearch}>Find</Act>
              <Act className="!px-2" onClick={handleDelete}>Delete</Act>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Act onClick={handleRandom}>Add any</Act>
              <Act variant="ghost" onClick={handleClear}>Clear</Act>
            </div>
          </div>
          <Say tone={!notice ? 'plain' : notice.ok ? 'good' : 'bad'}>{notice?.text}</Say>
          <Facts items={[['Numbers', bst.count()], ['Levels', bst.height()]]} />
          <p className="text-[15px] leading-relaxed text-ink-2">
            Smaller numbers go left, larger ones right. So every step down skips half of what is left, as long as the tree
            stays bushy.
          </p>
        </>
      }
    >
      <TreeStage
        label="Binary search tree" w={svgW} h={svgH} minWidth={svgW > 700 ? svgW * 0.8 : 0}
        nodes={nodes.map((n) => ({ key: n.val, x: n.cx, y: n.cy, text: n.val, fill: n.fill, stroke: n.stroke, lit: searchPath.includes(n.val) || highlighted === n.val }))}
        edges={edges}
      />
      <div className="mt-5 grid items-end gap-x-8 gap-y-4 sm:grid-cols-[310px_minmax(0,1fr)]">
        <Choice label="Read it out" value={traversalMode} onChange={setTraversalMode} options={[{ key: 'inorder', label: 'In order' }, { key: 'preorder', label: 'Top first' }, { key: 'postorder', label: 'Top last' }]} cell={92} />
        <div className="min-w-0">
          <Label>{{ inorder: 'Left, node, right', preorder: 'Node, left, right', postorder: 'Left, right, node' }[traversalMode]}</Label>
          <p className="min-h-[28px] break-words text-lg tabular-nums text-ink-1">{traversalOutput().join(', ')}</p>
        </div>
      </div>
    </Deck>
  )
}
