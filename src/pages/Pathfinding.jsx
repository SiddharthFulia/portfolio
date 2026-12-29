// Pathfinding Lab — City Road Graphs.
//
// Browser-only pathfinding visualizer over real OpenStreetMap road
// graphs. The graph itself lives in the backend SQLite cache and is
// fetched on demand — no IndexedDB, no Overpass hits from the browser.
// We keep an in-memory Map<slug, graph> so switching cities within a
// session doesn't re-hit the network for one you've already loaded.
//
// TWELVE algorithms implemented as JS generators so we can consume N pops
// per frame (slider controlled) inside a requestAnimationFrame loop:
//   Dijkstra, A*, BFS, DFS, Bidirectional Dijkstra, Bidirectional A*,
//   IDA*, Greedy Best-First, Uniform Cost, Fringe, Beam, JPS-highway.
//
// Rendering: plate carrée projection (safe at metro-city latitudes for
// a ~15-30 km viewport). The base road network is batched into a single
// Path2D so we can stroke ALL edges in one canvas call per frame —
// 10-20x faster than per-edge beginPath+stroke.
//
// Runs on a zoomable + pannable canvas (mouse drag, wheel zoom, pinch
// zoom on mobile). All draw ops go through a {tx, ty, scale} transform.

import { useEffect, useMemo, useRef, useState, useCallback, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { InputNumber, Input, Progress, Segmented, Select } from 'antd'
import { motion, AnimatePresence } from 'framer-motion'
import { Slider, Button } from '../components/ui'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import GestureHint from '../components/ui/GestureHint'
import PlaceIcon from '../components/pathfinding/PlaceIcon'
import SearchPicture from '../components/pathfinding/SearchPicture'
import {
  CaretRightFilled, PauseOutlined, ThunderboltFilled, AimOutlined, SwapOutlined, ExpandOutlined,
  EyeOutlined, EyeInvisibleOutlined, ClearOutlined, HistoryOutlined, StopFilled, GlobalOutlined,
  FullscreenOutlined, FullscreenExitOutlined, SearchOutlined, CheckCircleFilled, LoadingOutlined,
  CompassOutlined, BulbOutlined, DownloadOutlined, CloseOutlined, RetweetOutlined, StarFilled,
  SortAscendingOutlined, SortDescendingOutlined, ExportOutlined, TagOutlined, TagFilled,
} from '@ant-design/icons'
import { get as apiGet, post as apiPost } from '../api/request'
import { ENDPOINTS } from '../api/endpoints'
import { inWords } from '../lib/inWords'
import { notify } from '../utils/notify'
import { LuxeLoader } from '../components/loaders'
import { useSiteTheme, cssVar, cssRgb, currentTheme } from '../components/redesign/theme'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { Arrive, Roll } from '../components/redesign/motion'
import '../styles/bench.css'

// Reduced-motion — evaluated once at module load. Every fancy animation
// gates on this so we never fire vestibular/seizure-risky motion on
// users who've opted out at the OS level.
const REDUCE_MOTION = typeof window !== 'undefined'
  && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// A found route draws itself for this long; heavier work waits until then.
const DRAW_MS = 650

// ─── Map palette — resolved from design tokens so the canvas renders a
//     night map in dark mode and a paper map in light mode, and repaints
//     on theme flips (rebuilt by a useSiteTheme effect in the component).
function pfRgbChannels(color, fallback = '246,178,60') {
  if (!color) return fallback
  if (color.startsWith('#')) {
    const n = parseInt(color.slice(1), 16)
    return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
  }
  // also inside "oklch(from rgb(R G B) l c h)", which is how --accent is written
  const m = color.match(/rgba?\((\s*[\d.][^)]*)\)/)
  if (m) return m[1].split('/')[0].trim().replace(/,/g, ' ').split(/\s+/).slice(0, 3).join(',')
  return fallback
}
const pfAlpha = (color, a) => `rgba(${pfRgbChannels(color)},${a})`

function buildMapPalette() {
  const light = currentTheme() === 'light'
  const accent = cssVar('--accent') || 'rgb(246 178 60)'
  const cool   = cssVar('--cat-eng') || '#22d3ee'
  const warm   = cssVar('--cat-tool') || '#f472b6'
  return {
    bg: cssRgb('--bg-c'),
    road: cssRgb('--ink-1-c', light ? 0.2 : 0.15),
    // Roads the search has reached, from the first to the latest.
    litF: ['--cat-eng', '--cat-ai', '--fuchsia', '--rose', '--accent'].map((k) => cssVar(k) || cool),
    litB: ['--rose', '--fuchsia', '--cat-ai', '--cat-eng', '--cat-game'].map((k) => cssVar(k) || warm),
    frontierHot: pfAlpha(cool, 0.9),
    frontierGlow: pfAlpha(cool, 0.8),
    alt: [cssRgb('--ink-3-c', 0.55), cssRgb('--ink-3-c', 0.35)],
    pathGlow: pfAlpha(accent, 0.55),
    path: pfAlpha(accent, 0.95),
    traceCore: light ? cssRgb('--accent-ink-c', 0.95) : cssRgb('--ink-1-c', 0.95),
    traceGlow: pfAlpha(accent, 0.9),
    srcPin: cssVar('--cat-game') || '#34d399',
    srcRing: pfAlpha(cssVar('--cat-game') || '#34d399', 0.5),
    dstPin: cssVar('--rose') || '#f43f5e',
    dstRing: pfAlpha(cssVar('--rose') || '#f43f5e', 0.5),
    labelHalo: cssRgb('--bg-c', 0.92),
    labelMajor: cssRgb('--ink-1-c', 0.95),
    labelMinor: cssRgb('--ink-2-c', 0.95),
    dotStroke: cssRgb('--bg-c', 0.85),
    inkFull: cssRgb('--ink-1-c'),
  }
}
let MAP_PALETTE = null
function mapPalette() {
  if (!MAP_PALETTE) MAP_PALETTE = buildMapPalette()
  return MAP_PALETTE
}

// Rough drive-time estimate for the "N km · X min drive" ambient detail.
// Uses a blanket 28 km/h average city speed — the number is on-purpose a
// ballpark, not a routing engine, so we don't mislead anyone.
function estimateDriveMinutes(km) {
  if (!km || km <= 0) return 0
  const AVG_SPEED_KMH = 28
  return Math.max(1, Math.round((km / AVG_SPEED_KMH) * 60))
}

// Sharp direction changes along the path. Each interior node's bearing
// delta is compared against a threshold (30°) — anything above counts as
// a turn. Straight-through nodes don't inflate the number.
function countTurns(path, nodes) {
  if (!path || path.length < 3) return 0
  const bearing = (a, b) => {
    const φ1 = a.lat * Math.PI / 180, φ2 = b.lat * Math.PI / 180
    const λ1 = a.lng * Math.PI / 180, λ2 = b.lng * Math.PI / 180
    const y = Math.sin(λ2 - λ1) * Math.cos(φ2)
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(λ2 - λ1)
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
  }
  let turns = 0
  const TURN_THRESHOLD_DEG = 30
  for (let i = 1; i < path.length - 1; i++) {
    const a = nodes.get(path[i - 1])
    const b = nodes.get(path[i])
    const c = nodes.get(path[i + 1])
    if (!a || !b || !c) continue
    const b1 = bearing(a, b), b2 = bearing(b, c)
    let d = Math.abs(b2 - b1)
    if (d > 180) d = 360 - d
    if (d >= TURN_THRESHOLD_DEG) turns++
  }
  return turns
}

// ─── Haversine — meters between two lat/lng ────────────────────
function haversine(a, b) {
  const R = 6371000
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const la1 = toRad(a.lat), la2 = toRad(b.lat)
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

// ─── Parse the BE payload into { nodes: Map, adj: Map } ─────────
// BE returns compact triplets: nodes = [[id, lat, lng], …]  edges =
// [[from, to, weightMeters], …]. Directional — the BE already emitted
// both directions for non-oneway ways. We fan them into an adjacency
// map so the algorithms can iterate outgoing edges in O(1).
function inflateGraph(payload) {
  const nodes = new Map()
  const adj = new Map()
  for (const [id, lat, lng] of payload.nodes) {
    nodes.set(id, { lat, lng })
  }
  for (const [u, v, w] of payload.edges) {
    if (!adj.has(u)) adj.set(u, [])
    adj.get(u).push({ to: v, w })
  }
  return { nodes, adj }
}

// ─── Bbox helpers ──────────────────────────────────────────────
// The BE sends bbox as 'south,west,north,east'. Parse once per city
// and hand back the shape the projection code wants.
function parseBbox(bboxStr) {
  const [south, west, north, east] = bboxStr.split(',').map(Number)
  return { south, west, north, east }
}

// ─── MinHeap (binary heap on {id, key}) ────────────────────────
class MinHeap {
  constructor() { this.a = [] }
  get size() { return this.a.length }
  push(item) {
    const a = this.a
    a.push(item)
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p].key <= a[i].key) break
      ;[a[p], a[i]] = [a[i], a[p]]
      i = p
    }
  }
  pop() {
    const a = this.a
    if (!a.length) return undefined
    const top = a[0]
    const last = a.pop()
    if (a.length) {
      a[0] = last
      let i = 0
      const n = a.length
      while (true) {
        const l = 2 * i + 1, r = 2 * i + 2
        let s = i
        if (l < n && a[l].key < a[s].key) s = l
        if (r < n && a[r].key < a[s].key) s = r
        if (s === i) break
        ;[a[s], a[i]] = [a[i], a[s]]
        i = s
      }
    }
    return top
  }
}

// ─── Algorithm generators ─────────────────────────────────────
// Each yields a plain object per iteration describing the frontier
// event, so the renderer can colour the map. Every yield is ONE pop
// (or one iteration of the inner loop for IDA* / Fringe / Beam).
//
// Standard event shape:  { u, side?, dist?, skipped?, edgesRelaxed? }
// - u: the node id being expanded this step
// - side: 'F' | 'B' for bidirectional variants (colour hint)
// - skipped: heap re-pop of an already-visited node
// - edgesRelaxed: optional counter that flows into the comparison table

function* dijkstra(adj, src, dst) {
  const dist = new Map([[src, 0]])
  const prev = new Map()
  const visited = new Set()
  const heap = new MinHeap()
  let edgesRelaxed = 0
  heap.push({ id: src, key: 0 })
  while (heap.size) {
    const { id: u, key: d } = heap.pop()
    if (visited.has(u)) { yield { u, skipped: true }; continue }
    visited.add(u)
    yield { u, dist: d, edgesRelaxed }
    if (u === dst) return { found: true, prev, dist, edgesRelaxed }
    const edges = adj.get(u) || []
    for (const { to: v, w } of edges) {
      edgesRelaxed++
      if (visited.has(v)) continue
      const nd = d + w
      const cur = dist.get(v)
      if (cur === undefined || nd < cur) {
        dist.set(v, nd)
        prev.set(v, u)
        heap.push({ id: v, key: nd })
      }
    }
  }
  return { found: false, prev, dist, edgesRelaxed }
}

function* astar(adj, nodes, src, dst) {
  const goal = nodes.get(dst)
  const h = (id) => {
    const n = nodes.get(id)
    return haversine(n, goal)
  }
  const g = new Map([[src, 0]])
  const prev = new Map()
  const visited = new Set()
  const heap = new MinHeap()
  let edgesRelaxed = 0
  heap.push({ id: src, key: h(src) })
  while (heap.size) {
    const { id: u } = heap.pop()
    if (visited.has(u)) { yield { u, skipped: true }; continue }
    visited.add(u)
    yield { u, dist: g.get(u), edgesRelaxed }
    if (u === dst) return { found: true, prev, dist: g, edgesRelaxed }
    const edges = adj.get(u) || []
    const gu = g.get(u)
    for (const { to: v, w } of edges) {
      edgesRelaxed++
      if (visited.has(v)) continue
      const ng = gu + w
      const cur = g.get(v)
      if (cur === undefined || ng < cur) {
        g.set(v, ng)
        prev.set(v, u)
        heap.push({ id: v, key: ng + h(v) })
      }
    }
  }
  return { found: false, prev, dist: g, edgesRelaxed }
}

function* bfs(adj, src, dst) {
  const prev = new Map()
  const visited = new Set([src])
  const queue = [src]
  let head = 0
  let edgesRelaxed = 0
  while (head < queue.length) {
    const u = queue[head++]
    yield { u, edgesRelaxed }
    if (u === dst) return { found: true, prev, edgesRelaxed }
    const edges = adj.get(u) || []
    for (const { to: v } of edges) {
      edgesRelaxed++
      if (visited.has(v)) continue
      visited.add(v)
      prev.set(v, u)
      queue.push(v)
    }
  }
  return { found: false, prev, edgesRelaxed }
}

function* dfs(adj, src, dst) {
  const prev = new Map()
  const visited = new Set()
  const stack = [src]
  let edgesRelaxed = 0
  while (stack.length) {
    const u = stack.pop()
    if (visited.has(u)) { yield { u, skipped: true }; continue }
    visited.add(u)
    yield { u, edgesRelaxed }
    if (u === dst) return { found: true, prev, edgesRelaxed }
    const edges = adj.get(u) || []
    for (const { to: v } of edges) {
      edgesRelaxed++
      if (visited.has(v)) continue
      if (!prev.has(v)) prev.set(v, u)
      stack.push(v)
    }
  }
  return { found: false, prev, edgesRelaxed }
}

// Bidirectional Dijkstra — grow two frontiers, one from src, one toward
// dst on the REVERSED graph. Meet in the middle. We compute the reverse
// adjacency once at the top and pass both maps in.
function* bidirectional(adj, revAdj, src, dst) {
  const distF = new Map([[src, 0]]), distB = new Map([[dst, 0]])
  const prevF = new Map(), prevB = new Map()
  const visitedF = new Set(), visitedB = new Set()
  const heapF = new MinHeap(), heapB = new MinHeap()
  heapF.push({ id: src, key: 0 }); heapB.push({ id: dst, key: 0 })
  let best = Infinity, meet = null
  let edgesRelaxed = 0

  while (heapF.size && heapB.size) {
    const forward = heapF.size <= heapB.size
    const heap = forward ? heapF : heapB
    const dist = forward ? distF : distB
    const prev = forward ? prevF : prevB
    const visited = forward ? visitedF : visitedB
    const otherVisited = forward ? visitedB : visitedF
    const otherDist = forward ? distB : distF
    const edges = forward ? adj : revAdj

    const { id: u, key: d } = heap.pop()
    if (visited.has(u)) { yield { u, side: forward ? 'F' : 'B', skipped: true }; continue }
    visited.add(u)
    yield { u, side: forward ? 'F' : 'B', dist: d, edgesRelaxed }

    if (otherVisited.has(u)) {
      const total = distF.get(u) + distB.get(u)
      if (total < best) { best = total; meet = u }
    }
    if (heapF.size && heapB.size && (heapF.a[0].key + heapB.a[0].key) >= best) {
      return { found: meet !== null, meet, prevF, prevB, distF, distB, edgesRelaxed }
    }

    const list = edges.get(u) || []
    for (const { to: v, w } of list) {
      edgesRelaxed++
      if (visited.has(v)) continue
      const nd = d + w
      const cur = dist.get(v)
      if (cur === undefined || nd < cur) {
        dist.set(v, nd)
        prev.set(v, u)
        heap.push({ id: v, key: nd })
      }
      if (otherDist.has(v)) {
        const total = nd + otherDist.get(v)
        if (total < best) { best = total; meet = v }
      }
    }
  }
  return { found: meet !== null, meet, prevF, prevB, distF, distB, edgesRelaxed }
}

// Bidirectional A* — same shape, but the heap key is f = g + h and the
// heuristic on each side aims at the opposite endpoint. Termination
// follows Pohl's condition: every f is a lower bound on a whole src → dst
// route, so stop once either side's lowest f is ≥ the best meet cost.
// (Summing the two, as plain bidirectional Dijkstra does, stops too early.)
function* bidirectionalAstar(adj, revAdj, nodes, src, dst) {
  const nSrc = nodes.get(src), nDst = nodes.get(dst)
  const hF = (id) => haversine(nodes.get(id), nDst)
  const hB = (id) => haversine(nodes.get(id), nSrc)

  const gF = new Map([[src, 0]]), gB = new Map([[dst, 0]])
  const prevF = new Map(), prevB = new Map()
  const visitedF = new Set(), visitedB = new Set()
  const heapF = new MinHeap(), heapB = new MinHeap()
  heapF.push({ id: src, key: hF(src) }); heapB.push({ id: dst, key: hB(dst) })
  let best = Infinity, meet = null
  let edgesRelaxed = 0

  while (heapF.size && heapB.size) {
    const forward = heapF.size <= heapB.size
    const heap = forward ? heapF : heapB
    const g    = forward ? gF : gB
    const prev = forward ? prevF : prevB
    const visited = forward ? visitedF : visitedB
    const otherVisited = forward ? visitedB : visitedF
    const otherG  = forward ? gB : gF
    const edges = forward ? adj : revAdj
    const h     = forward ? hF : hB

    const { id: u } = heap.pop()
    if (visited.has(u)) { yield { u, side: forward ? 'F' : 'B', skipped: true }; continue }
    visited.add(u)
    yield { u, side: forward ? 'F' : 'B', dist: g.get(u), edgesRelaxed }

    if (otherVisited.has(u)) {
      const total = gF.get(u) + gB.get(u)
      if (total < best) { best = total; meet = u }
    }
    // Pohl termination on f-values.
    if (heapF.size && heapB.size && Math.max(heapF.a[0].key, heapB.a[0].key) >= best) {
      return { found: meet !== null, meet, prevF, prevB, distF: gF, distB: gB, edgesRelaxed }
    }

    const list = edges.get(u) || []
    const gu = g.get(u)
    for (const { to: v, w } of list) {
      edgesRelaxed++
      if (visited.has(v)) continue
      const ng = gu + w
      const cur = g.get(v)
      if (cur === undefined || ng < cur) {
        g.set(v, ng)
        prev.set(v, u)
        heap.push({ id: v, key: ng + h(v) })
      }
      if (otherG.has(v)) {
        const total = ng + otherG.get(v)
        if (total < best) { best = total; meet = v }
      }
    }
  }
  return { found: meet !== null, meet, prevF, prevB, distF: gF, distB: gB, edgesRelaxed }
}

// IDA* — iterative deepening on the f = g + h cutoff. Depth-first search
// per pass, never following a node whose f is over the bound; the bound
// then rises and the search starts again from src.
//
// Textbook IDA* raises the bound to the lowest f it had to cut. On a road
// graph every f is different, so that means thousands of passes. Instead:
//   1. The bound grows by at least STEP metres per pass.
//   2. A table of the best g seen at each node cuts any longer way to it.
//      It carries over between passes: the shorter way was under the old
//      bound, so this pass is sure to find it again.
//   3. Once dst is reached, its cost becomes the bound and the pass runs
//      to the end, so the STEP overshoot can't cost optimality.
function* idaStar(adj, nodes, src, dst) {
  const nDst = nodes.get(dst)
  const hCache = new Map()
  const h = (id) => {
    let v = hCache.get(id)
    if (v === undefined) { v = haversine(nodes.get(id), nDst); hCache.set(id, v) }
    return v
  }
  const STEP = Math.max(250, h(src) * 0.05)   // metres
  let edgesRelaxed = 0
  let threshold = h(src)
  const bestG = new Map([[src, 0]])
  const seenIn = new Map()            // last pass that reached the node with bestG
  const prev = new Map()

  for (let pass = 1; ; pass++) {
    let nextThreshold = Infinity
    let best = Infinity               // cost of the best route found this pass
    const stack = [{ id: src, g: 0 }]

    while (stack.length) {
      const { id: u, g } = stack.pop()
      if (g > bestG.get(u) || g + h(u) >= best) continue   // superseded since it was pushed
      yield { u, dist: g, edgesRelaxed }
      if (u === dst) { best = g; continue }
      const next = []
      for (const { to: v, w } of adj.get(u) || []) {
        edgesRelaxed++
        const ng = g + w
        const seen = bestG.get(v)
        if (seen !== undefined && (seen < ng || (seen === ng && seenIn.get(v) === pass))) continue
        const f = ng + h(v)
        if (f > threshold) {
          if (f < nextThreshold) nextThreshold = f
          continue
        }
        if (f >= best) continue
        bestG.set(v, ng)
        seenIn.set(v, pass)
        prev.set(v, u)
        next.push({ id: v, g: ng, f })
      }
      // Lowest f on top of the stack, so the dive heads for the goal.
      next.sort((x, y) => y.f - x.f)
      for (const n of next) stack.push(n)
    }

    if (best < Infinity) return { found: true, prev, edgesRelaxed }
    if (nextThreshold === Infinity) return { found: false, prev, edgesRelaxed }
    threshold = Math.max(nextThreshold, threshold + STEP)
  }
}

// Greedy Best-First — pop by heuristic only, no path cost. Fast but
// wildly suboptimal; useful as the "greedy but dumb" contrast to A*.
function* greedyBest(adj, nodes, src, dst) {
  const nDst = nodes.get(dst)
  const h = (id) => haversine(nodes.get(id), nDst)
  const prev = new Map()
  const visited = new Set()
  const heap = new MinHeap()
  let edgesRelaxed = 0
  heap.push({ id: src, key: h(src) })
  while (heap.size) {
    const { id: u } = heap.pop()
    if (visited.has(u)) { yield { u, skipped: true }; continue }
    visited.add(u)
    yield { u, edgesRelaxed }
    if (u === dst) return { found: true, prev, edgesRelaxed }
    const edges = adj.get(u) || []
    for (const { to: v } of edges) {
      edgesRelaxed++
      if (visited.has(v)) continue
      if (!prev.has(v)) prev.set(v, u)
      heap.push({ id: v, key: h(v) })
    }
  }
  return { found: false, prev, edgesRelaxed }
}

// Uniform Cost Search — Dijkstra without the visited set. For teaching
// purposes we let re-pops through so students can see how allowing
// duplicates in the frontier still converges (just slower and more
// heap traffic).
function* uniformCost(adj, src, dst) {
  const dist = new Map([[src, 0]])
  const prev = new Map()
  const heap = new MinHeap()
  const seen = new Set()      // "already popped once" tracker (not a hard skip)
  let edgesRelaxed = 0
  heap.push({ id: src, key: 0 })
  while (heap.size) {
    const { id: u, key: d } = heap.pop()
    // Note: we don't hard-skip on visited; instead we skip only if this
    // popped key is worse than the recorded dist (lazy deletion).
    if (d > (dist.get(u) ?? Infinity)) { yield { u, skipped: true }; continue }
    seen.add(u)
    yield { u, dist: d, edgesRelaxed }
    if (u === dst) return { found: true, prev, dist, edgesRelaxed }
    const edges = adj.get(u) || []
    for (const { to: v, w } of edges) {
      edgesRelaxed++
      const nd = d + w
      const cur = dist.get(v)
      if (cur === undefined || nd < cur) {
        dist.set(v, nd)
        prev.set(v, u)
        heap.push({ id: v, key: nd })
      }
    }
  }
  return { found: false, prev, dist, edgesRelaxed }
}

// Fringe Search — a cache-friendlier IDA* variant. We keep two lists:
// `now` (current threshold) and `later` (nodes that missed by a bit).
// Between passes we swap and raise the threshold to the minimum f in
// `later`, by at least STEP metres so that a road graph, where every f is
// different, doesn't need a pass per node.
//
// A node is expanded again whenever a shorter way to it turns up, and the
// search ends only when nothing under the threshold can beat the route in
// hand. Both are needed for the result to be the shortest route.
function* fringe(adj, nodes, src, dst) {
  const nDst = nodes.get(dst)
  const h = (id) => haversine(nodes.get(id), nDst)
  const STEP = 100   // metres
  const g = new Map([[src, 0]])
  const prev = new Map()
  const doneG = new Map()   // g each node was last expanded with
  let threshold = h(src)
  let now = [src]
  let later = []
  let edgesRelaxed = 0

  while (now.length) {
    let nextThreshold = Infinity
    for (let head = 0; head < now.length; head++) {
      const u = now[head]
      const gu = g.get(u)
      if (doneG.has(u) && doneG.get(u) <= gu) continue
      const fu = gu + h(u)
      if (fu >= (g.get(dst) ?? Infinity) && u !== dst) continue
      if (fu > threshold) {
        if (fu < nextThreshold) nextThreshold = fu
        later.push(u)
        continue
      }
      doneG.set(u, gu)
      yield { u, dist: gu, edgesRelaxed }
      if (u === dst) continue
      for (const { to: v, w } of adj.get(u) || []) {
        edgesRelaxed++
        const ng = gu + w
        const cur = g.get(v)
        if (cur === undefined || ng < cur) {
          g.set(v, ng)
          prev.set(v, u)
          now.push(v)
        }
      }
    }
    if (doneG.has(dst)) return { found: true, prev, edgesRelaxed }
    now = later
    later = []
    threshold = Math.max(nextThreshold, threshold + STEP)
  }
  return { found: false, prev, edgesRelaxed }
}

// Beam Search — best-first with a hard width cap. Sort the frontier by
// f = g + h each round and drop everything past index `beamWidth`. Very
// fast, memory-bounded, but frequently suboptimal (misses the true
// shortest path when it's outside the beam).
function* beamSearch(adj, nodes, src, dst, beamWidth = 32) {
  const nDst = nodes.get(dst)
  const h = (id) => haversine(nodes.get(id), nDst)
  const g = new Map([[src, 0]])
  const prev = new Map()
  const visited = new Set()
  let frontier = [src]
  let edgesRelaxed = 0

  while (frontier.length) {
    // Expand every node in the beam.
    const next = []
    for (const u of frontier) {
      if (visited.has(u)) continue
      visited.add(u)
      yield { u, dist: g.get(u), edgesRelaxed }
      if (u === dst) return { found: true, prev, edgesRelaxed }
      const edges = adj.get(u) || []
      const gu = g.get(u)
      for (const { to: v, w } of edges) {
        edgesRelaxed++
        if (visited.has(v)) continue
        const ng = gu + w
        const cur = g.get(v)
        if (cur === undefined || ng < cur) {
          g.set(v, ng)
          prev.set(v, u)
        }
        next.push(v)
      }
    }
    // Rank + trim.
    const unique = Array.from(new Set(next)).filter((id) => !visited.has(id))
    unique.sort((a, b) => (g.get(a) + h(a)) - (g.get(b) + h(b)))
    frontier = unique.slice(0, beamWidth)
  }
  return { found: false, prev, edgesRelaxed }
}

// JPS-highway — a road-graph flavour of Jump Point Search. Full JPS
// needs a regular grid; on a road network the equivalent trick is to
// skip over long chains of degree-2 nodes (fully constrained hallways).
// We precompute a "contracted" graph in which every degree-2 chain
// collapses to a single edge whose weight is the sum. Then we run A*
// on that graph. The path is expanded back to the original nodes for
// display.
function buildContractedGraph(adj) {
  // TRUE undirected degree — count each unordered pair {u,v} once.
  // The previous impl added `edges.length` at u AND `+1` per outgoing
  // to v; on a fully two-way graph this made every degree-2 node look
  // like degree ≥ 3, so NOTHING got contracted and JPS-highway
  // degenerated into plain A*.
  const degree = new Map()
  const seenEdge = new Set()
  const bump = (id) => degree.set(id, (degree.get(id) || 0) + 1)
  for (const [u, edges] of adj) {
    for (const { to: v } of edges) {
      const lo = u < v ? u : v
      const hi = u < v ? v : u
      const key = `${lo}|${hi}`
      if (seenEdge.has(key)) continue
      seenEdge.add(key)
      bump(u); bump(v)
    }
  }
  // Junctions = intersections. Degree-2 nodes are mid-chain hallway
  // points that can be safely contracted away.
  const isJunction = (id) => (degree.get(id) || 0) !== 2

  // For each junction u, walk each outgoing edge, following degree-2
  // chains until we land on another junction. Emit ONE super-edge
  // (u → j, sumWeight, waypoints[]). The waypoints live on the edge: two
  // streets often join the same pair of junctions, so "u_v" isn't unique.
  const superAdj = new Map()
  for (const [u, edges] of adj) {
    if (!isJunction(u)) continue
    for (const { to: firstV, w: firstW } of edges) {
      let prev = u
      let cur = firstV
      let sum = firstW
      const way = [firstV]
      const guard = new Set([u, cur])
      while (!isJunction(cur)) {
        const nextEdges = adj.get(cur) || []
        // Pick the neighbour that isn't where we came from.
        let picked = null
        for (const { to: v2, w: w2 } of nextEdges) {
          if (v2 === prev) continue
          picked = { to: v2, w: w2 }
          break
        }
        if (!picked) break
        if (guard.has(picked.to)) break
        prev = cur
        cur = picked.to
        sum += picked.w
        way.push(cur)
        guard.add(cur)
      }
      if (!superAdj.has(u)) superAdj.set(u, [])
      superAdj.get(u).push({ to: cur, w: sum, way })
    }
  }
  return { superAdj, isJunction }
}

function* jpsHighway(adj, nodes, src, dst) {
  const { superAdj, isJunction } = buildContractedGraph(adj)
  const goal = nodes.get(dst)
  const h = (id) => haversine(nodes.get(id), goal)
  const g = new Map([[src, 0]])
  const prev = new Map()
  const meta = new Map()   // v -> waypoints from prev to v
  const visited = new Set()
  const heap = new MinHeap()
  let edgesRelaxed = 0
  heap.push({ id: src, key: h(src) })

  // For a junction u we use the pre-baked super-graph. For a
  // non-junction (src/dst commonly), we walk each of its (up to 2)
  // chain directions to the nearest junction and emit an ad-hoc
  // super-edge — otherwise we'd fall back to raw edges and lose the
  // "highway" advantage entirely (and reconstruction would break at
  // the endpoint that was hopped over).
  const outEdges = (u) => {
    if (isJunction(u) && superAdj.has(u)) return superAdj.get(u)
    const edges = adj.get(u) || []
    const out = []
    for (const { to: firstV, w: firstW } of edges) {
      let prev2 = u
      let cur = firstV
      let sum = firstW
      const way = [firstV]
      const guard = new Set([u, cur])
      while (!isJunction(cur)) {
        const nextEdges = adj.get(cur) || []
        let picked = null
        for (const { to: v2, w: w2 } of nextEdges) {
          if (v2 === prev2) continue
          picked = { to: v2, w: w2 }
          break
        }
        if (!picked || guard.has(picked.to)) break
        prev2 = cur
        cur = picked.to
        sum += picked.w
        way.push(cur)
        guard.add(cur)
      }
      out.push({ to: cur, w: sum, way })
    }
    return out
  }

  // If a super-edge's waypoints pass through dst, snap the edge to
  // terminate at dst with the truncated weight. Prevents the algo from
  // hopping OVER dst without ever landing on it — a real failure mode
  // when dst is a mid-chain node.
  const containsDst = (way) => {
    for (const w of way) if (w === dst) return true
    return false
  }

  while (heap.size) {
    const { id: u } = heap.pop()
    if (visited.has(u)) { yield { u, skipped: true }; continue }
    visited.add(u)
    yield { u, dist: g.get(u), edgesRelaxed }
    if (u === dst) return { found: true, prev, meta, edgesRelaxed }
    const gu = g.get(u)
    for (const { to: v, w, way: fullWay } of outEdges(u)) {
      edgesRelaxed++
      let target = v
      let ew = w
      let way = fullWay
      if (v !== dst && way && containsDst(way)) {
        // Rewrite the super-edge to terminate at dst.
        let acc = 0
        let node = u
        const truncated = []
        let ok = true
        for (const wp of way) {
          const raw = (adj.get(node) || []).find(e => e.to === wp)
          if (!raw) { ok = false; break }
          acc += raw.w
          truncated.push(wp)
          node = wp
          if (wp === dst) break
        }
        if (ok) {
          target = dst
          ew = acc
          way = truncated
        }
      }
      if (visited.has(target)) continue
      const ng = gu + ew
      const cur = g.get(target)
      if (cur === undefined || ng < cur) {
        g.set(target, ng)
        prev.set(target, u)
        meta.set(target, way)
        heap.push({ id: target, key: ng + h(target) })
      }
    }
  }
  return { found: false, prev, meta, edgesRelaxed }
}

// Expand JPS-highway meta waypoints into a full node-by-node path.
function expandContractedPath(path, meta) {
  if (!path) return null
  const out = [path[0]]
  for (let i = 1; i < path.length; i++) {
    const way = meta.get(path[i])
    if (way && way.length) {
      for (const w of way) out.push(w)
    } else {
      out.push(path[i])
    }
  }
  return out
}

// ─── Reverse graph builder for bidirectional variants ────────
function buildReverseAdj(adj) {
  const rev = new Map()
  for (const [u, edges] of adj) {
    for (const { to: v, w } of edges) {
      if (!rev.has(v)) rev.set(v, [])
      rev.get(v).push({ to: u, w })
    }
  }
  return rev
}

// ─── Path reconstruction ──────────────────────────────────────
function reconstruct(prev, src, dst) {
  const path = []
  let cur = dst
  const guard = new Set()
  while (cur !== undefined && cur !== null) {
    if (guard.has(cur)) return null
    guard.add(cur)
    path.push(cur)
    if (cur === src) break
    cur = prev.get(cur)
  }
  if (path[path.length - 1] !== src) return null
  path.reverse()
  return path
}

function reconstructBidi(prevF, prevB, src, dst, meet) {
  if (meet === null || meet === undefined) return null
  const left = reconstruct(prevF, src, meet)
  if (!left) return null
  const right = []
  let cur = prevB.get(meet)
  const guard = new Set([meet])
  while (cur !== undefined && cur !== null) {
    if (guard.has(cur)) break
    guard.add(cur)
    right.push(cur)
    if (cur === dst) break
    cur = prevB.get(cur)
  }
  return left.concat(right)
}

// ─── Path length in km ─────────────────────────────────────────
function pathKm(path, nodes) {
  let m = 0
  for (let i = 0; i < path.length - 1; i++) {
    const a = nodes.get(path[i]), b = nodes.get(path[i + 1])
    if (!a || !b) continue
    m += haversine(a, b)
  }
  return m / 1000
}

// ─── Alternate routes via edge-blocking Dijkstra ─────────────
// Cheap K-shortest — for each edge in the primary path we remove that
// edge, re-run Dijkstra, and keep the K best distinct paths. This is
// nowhere near a true Yen's algorithm, but it produces visibly-distinct
// ghost routes fast enough to run inside a setTimeout(0) tick.
//
// Caps at O(P * V log V) where P = path length. On the 6k-node metro
// graphs that's typically well under 200 ms even for long routes.
function computeAlternateRoutes(graph, revAdj, src, dst, mainPath, k = 2) {
  if (!graph || !mainPath || mainPath.length < 3) return []
  const { adj, nodes } = graph
  const seen = new Set([mainPath.join(',')])
  const results = []
  // Cap the number of blocking probes so an enormous path doesn't stall
  // the browser — sample edges at even intervals.
  const probes = Math.min(mainPath.length - 1, 24)
  const stride = Math.max(1, Math.floor((mainPath.length - 1) / probes))
  for (let i = 0; i < mainPath.length - 1; i += stride) {
    const u = mainPath[i], v = mainPath[i + 1]
    const originalEdges = adj.get(u) || []
    const filtered = originalEdges.filter((e) => e.to !== v)
    if (filtered.length === originalEdges.length) continue
    adj.set(u, filtered)
    try {
      const alt = dijkstraShortest(adj, src, dst)
      if (alt) {
        const sig = alt.join(',')
        if (!seen.has(sig)) {
          seen.add(sig)
          const km = pathKm(alt, nodes)
          results.push({ path: alt, km })
        }
      }
    } finally {
      adj.set(u, originalEdges)
    }
    if (results.length >= k * 2) break   // over-collect so we can filter
  }
  // Rank by length, prefer routes that don't share too many nodes with
  // the primary — otherwise the ghost lines look identical.
  const mainSet = new Set(mainPath)
  results.sort((a, b) => {
    const overlapA = a.path.filter((n) => mainSet.has(n)).length / a.path.length
    const overlapB = b.path.filter((n) => mainSet.has(n)).length / b.path.length
    if (Math.abs(overlapA - overlapB) > 0.15) return overlapA - overlapB
    return a.km - b.km
  })
  return results.slice(0, k)
}

// Sync Dijkstra returning just the path (or null). Used by
// computeAlternateRoutes — the animated generator variant is overkill
// when we just want the shortest edge-removed result.
function dijkstraShortest(adj, src, dst) {
  const dist = new Map([[src, 0]])
  const prev = new Map()
  const visited = new Set()
  const heap = new MinHeap()
  heap.push({ id: src, key: 0 })
  while (heap.size) {
    const { id: u, key: d } = heap.pop()
    if (visited.has(u)) continue
    visited.add(u)
    if (u === dst) {
      const path = [u]
      let cur = u
      while (prev.has(cur)) { cur = prev.get(cur); path.push(cur) }
      return path.reverse()
    }
    const edges = adj.get(u) || []
    for (const { to: v, w } of edges) {
      if (visited.has(v)) continue
      const nd = d + w
      const cur = dist.get(v)
      if (cur === undefined || nd < cur) {
        dist.set(v, nd)
        prev.set(v, u)
        heap.push({ id: v, key: nd })
      }
    }
  }
  return null
}

// ─── Nearest node to a lat/lng click ───────────────────────────
function nearestNode(nodes, lat, lng) {
  let bestId = null, best = Infinity
  for (const [id, n] of nodes) {
    const dLat = n.lat - lat, dLng = n.lng - lng
    const d2 = dLat * dLat + dLng * dLng
    if (d2 < best) { best = d2; bestId = id }
  }
  return bestId
}

// Same, but null when even the nearest node is far away: a GPS fix or a
// geocoder hit in another city must not be pinned to this city's edge.
const OFF_GRAPH_M = 5000
function nearestNodeInCity(nodes, lat, lng) {
  const id = nearestNode(nodes, lat, lng)
  if (id == null || haversine(nodes.get(id), { lat, lng }) > OFF_GRAPH_M) return null
  return id
}

// ─── Algorithm metadata + palette ─────────────────────────────
// `optimal: true` marks algorithms that guarantee the shortest weighted
// path on a non-negative-weight graph. Used by the comparison table
// verdict badge.
const ALGOS = [
  { key: 'dijkstra',       name: 'Dijkstra',              tc: 'O((V+E) log V)', color: '#22d3ee', optimal: true,  desc: 'Uniform-cost search — expands radially by distance.' },
  { key: 'astar',          name: 'A*',                    tc: 'O((V+E) log V)', color: '#fbbf24', optimal: true,  desc: 'Heuristic-guided — pulls toward the goal.' },
  { key: 'bidirectional',  name: 'Bidi Dijkstra',         tc: 'O((V+E) log V)', color: '#f472b6', optimal: true,  desc: 'Two Dijkstra frontiers race — typically ~½ the work.' },
  { key: 'bidiAstar',      name: 'Bidi A*',               tc: 'O((V+E) log V)', color: '#a78bfa', optimal: true,  desc: 'Two heuristic frontiers meet in the middle (Pohl).' },
  { key: 'idaStar',        name: 'IDA*',                  tc: 'O(b^d) time',    color: '#fb923c', optimal: true,  desc: 'Iterative deepening A* — depth-limited DFS on f-bound.' },
  { key: 'greedy',         name: 'Greedy Best-First',     tc: 'O((V+E) log V)', color: '#f87171', optimal: false, desc: 'Pure heuristic — fast but usually suboptimal.' },
  { key: 'uniform',        name: 'Uniform Cost',          tc: 'O((V+E) log V)', color: '#34d399', optimal: true,  desc: 'Dijkstra without visited-set — lazy deletion.' },
  { key: 'fringe',         name: 'Fringe Search',         tc: 'O((V+E))',       color: '#c084fc', optimal: true,  desc: 'IDA*-alike with two-list threshold sweep.' },
  { key: 'beam',           name: 'Beam Search (w=32)',    tc: 'O(w·d)',         color: '#facc15', optimal: false, desc: 'Best-first with fixed beam width — fast, suboptimal.' },
  { key: 'jps',            name: 'JPS-highway',           tc: 'O((V′+E′) log)', color: '#38bdf8', optimal: true,  desc: 'A* on a graph with degree-2 chains contracted.' },
  { key: 'bfs',            name: 'BFS',                   tc: 'O(V+E)',         color: '#94a3b8', optimal: false, desc: 'Level-by-level — hop-count, not distance.' },
  { key: 'dfs',            name: 'DFS',                   tc: 'O(V+E)',         color: '#64748b', optimal: false, desc: 'Depth-first probe — rarely optimal.' },
]

const ALGO_MAP = new Map(ALGOS.map((a) => [a.key, a]))

// ─── Algorithm categorization ─────────────────────────────────
// Each algo is tagged with 1+ categories so users can filter by intent
// ("give me the fastest one") instead of theory. Categories are OR-filters
// — an algo appears in the picker if ANY of its categories match the
// active chip. `tagline` is the one-line explanation shown under the
// picker when the algo is selected.
const ALGO_META = {
  dijkstra: {
    categories: ['optimal', 'exploratory', 'classic'],
    tagline: 'Spreads evenly in every direction, like a ripple. Always the shortest way, but it looks at almost everything.',
  },
  astar: {
    categories: ['fastest', 'optimal', 'classic'],
    tagline: 'Dijkstra with a sense of direction: it prefers streets that lead towards the goal. Still always the shortest way.',
  },
  bidirectional: {
    categories: ['optimal'],
    tagline: 'Two ripples, one from each end. They meet in the middle after about half the work.',
  },
  bidiAstar: {
    categories: ['fastest', 'optimal'],
    tagline: 'Two searches that lean towards each other. The quickest way to a shortest route across a whole city.',
  },
  idaStar: {
    categories: ['optimal', 'memory'],
    tagline: 'Goes deep, gives up at a limit, then starts again with a higher one. Needs almost no memory and a lot of patience.',
  },
  greedy: {
    categories: ['suboptimal'],
    tagline: 'Always takes the street that points at the goal. Very fast, and often a detour.',
  },
  uniform: {
    categories: ['optimal', 'exploratory'],
    tagline: 'Dijkstra without a list of finished crossings. It throws away old entries when they come up again.',
  },
  fringe: {
    categories: ['optimal'],
    tagline: 'Like IDA*, but it remembers its edge between rounds, so it does not start over.',
  },
  beam: {
    categories: ['memory', 'suboptimal'],
    tagline: 'Keeps only the 32 most promising crossings at each step. Fast and small, and it can miss the best way.',
  },
  jps: {
    categories: ['fastest', 'optimal'],
    tagline: 'A* on a map where long roads without side streets count as one step. Made for highways.',
  },
  bfs: {
    categories: ['exploratory', 'classic'],
    tagline: 'Goes crossing by crossing. The way with the fewest crossings, not the fewest kilometres.',
  },
  dfs: {
    categories: ['memory', 'exploratory'],
    tagline: 'Follows one road to its end before it tries another. Almost never the shortest way.',
  },
}

// Category definitions — order + priority for auto-select. Within each
// category, the FIRST key in `priority` is the "recommended" pick when
// that category chip is clicked (or when only that category is active).
const CATEGORIES = [
  {
    key: 'fastest',
    label: 'Fastest',
    hint: 'Fast on real road graphs',
    priority: ['astar', 'bidiAstar', 'jps'],
  },
  {
    key: 'optimal',
    label: 'Optimal',
    hint: 'Always returns the shortest path',
    priority: ['dijkstra', 'astar', 'bidiAstar', 'bidirectional', 'uniform', 'fringe', 'idaStar'],
  },
  {
    key: 'memory',
    label: 'Memory',
    hint: 'Low RAM footprint',
    priority: ['idaStar', 'dfs', 'beam'],
  },
  {
    key: 'suboptimal',
    label: 'Suboptimal, fast',
    hint: 'Very fast, but not always shortest',
    priority: ['greedy', 'beam'],
  },
  {
    key: 'exploratory',
    label: 'Exploratory',
    hint: 'Visits every node — great for teaching',
    priority: ['bfs', 'dfs', 'uniform', 'dijkstra'],
  },
  {
    key: 'classic',
    label: 'Classic',
    hint: 'Textbook algorithms every CS student learns',
    priority: ['dijkstra', 'bfs', 'astar'],
  },
]

// Precompute category → algo keys for the chip counts.
const CATEGORY_MEMBERS = (() => {
  const out = {}
  for (const cat of CATEGORIES) {
    out[cat.key] = ALGOS
      .filter((a) => ALGO_META[a.key]?.categories?.includes(cat.key))
      .map((a) => a.key)
  }
  return out
})()

// Auto-pick heuristic — reads straight-line distance between src/dst
// (km) and returns { key, reason }. Bands are tuned for real city
// road graphs (5-30km viewport). Never returns null; falls back to A*.
function autoPickAlgo(straightKm) {
  if (!Number.isFinite(straightKm) || straightKm <= 0) {
    return { key: 'astar', reason: 'A* is a safe choice while the distance is unknown.' }
  }
  if (straightKm < 5) {
    return {
      key: 'bfs',
      reason: `BFS, because ${straightKm.toFixed(1)} km is short: counting crossings is quick here.`,
    }
  }
  if (straightKm <= 30) {
    return {
      key: 'astar',
      reason: `A*, because at ${straightKm.toFixed(1)} km a sense of direction saves the most work.`,
    }
  }
  return {
    key: 'bidiAstar',
    reason: `Bidi A*, because ${straightKm.toFixed(1)} km is far: two searches meet halfway.`,
  }
}

// Factory — builds a fresh generator for an algo key.
function makeGenerator(key, graph, revAdj, src, dst) {
  switch (key) {
    case 'dijkstra':      return dijkstra(graph.adj, src, dst)
    case 'astar':         return astar(graph.adj, graph.nodes, src, dst)
    case 'bfs':           return bfs(graph.adj, src, dst)
    case 'dfs':           return dfs(graph.adj, src, dst)
    case 'bidirectional': return bidirectional(graph.adj, revAdj, src, dst)
    case 'bidiAstar':     return bidirectionalAstar(graph.adj, revAdj, graph.nodes, src, dst)
    case 'idaStar':       return idaStar(graph.adj, graph.nodes, src, dst)
    case 'greedy':        return greedyBest(graph.adj, graph.nodes, src, dst)
    case 'uniform':       return uniformCost(graph.adj, src, dst)
    case 'fringe':        return fringe(graph.adj, graph.nodes, src, dst)
    case 'beam':          return beamSearch(graph.adj, graph.nodes, src, dst, 32)
    case 'jps':           return jpsHighway(graph.adj, graph.nodes, src, dst)
    default: return null
  }
}

// Every crossing that can be reached from the middle of the city. Road data has
// loose ends (islands, private roads); pins chosen for the visitor stay off them.
function reachable(entry) {
  if (entry.reach) return entry.reach
  const { nodes, adj, bbox } = entry
  let best = []
  const mid = nearestNode(nodes, (bbox.south + bbox.north) / 2, (bbox.west + bbox.east) / 2)
  const ids = [...nodes.keys()]
  for (const from of [mid, ids[ids.length >> 2], ids[ids.length >> 1], ids[(ids.length * 3) >> 2]]) {
    if (from == null) continue
    const seen = new Set([from]), list = [from]
    for (let i = 0; i < list.length; i++) for (const { to } of adj.get(list[i]) || []) if (!seen.has(to) && nodes.has(to)) { seen.add(to); list.push(to) }
    if (list.length > best.length) best = list
    if (best.length > nodes.size * 0.4) break
  }
  return (entry.reach = best)
}

// The way an algorithm found, from what its generator returned.
function routeOf(key, result, src, dst) {
  if (key === 'bidirectional' || key === 'bidiAstar') return reconstructBidi(result.prevF, result.prevB, src, dst, result.meet)
  const way = reconstruct(result.prev, src, dst)
  return key === 'jps' ? expandContractedPath(way, result.meta) : way
}

// Sync runner — spins the generator to completion off the animation
// loop. Used by Run-All. Returns {name, path, visited, edgesRelaxed, ms,
// pathKm, found, iterations}.
function runAlgoSync(key, graph, revAdj, src, dst, timeBudgetMs = 6000) {
  const meta = ALGO_MAP.get(key)
  const t0 = performance.now()
  const gen = makeGenerator(key, graph, revAdj, src, dst)
  if (!gen) return null
  let visited = 0, iterations = 0, edgesRelaxed = 0
  let last = null
  const cadence = 5000    // clock-check every N iterations
  while (true) {
    const r = gen.next()
    iterations++
    if (r.done) { last = r.value; break }
    if (r.value && r.value.u !== undefined && !r.value.skipped) visited++
    if (r.value && typeof r.value.edgesRelaxed === 'number') edgesRelaxed = r.value.edgesRelaxed
    // Budget check — skip the perf.now() cost on most iters.
    if ((iterations % cadence) === 0 && (performance.now() - t0) > timeBudgetMs) {
      return {
        key, name: meta.name, path: null, visited, iterations, edgesRelaxed,
        ms: performance.now() - t0, pathKm: 0, found: false, timedOut: true,
      }
    }
  }
  let path = null
  if (last?.found) {
    if (key === 'bidirectional' || key === 'bidiAstar') {
      path = reconstructBidi(last.prevF, last.prevB, src, dst, last.meet)
    } else if (key === 'jps') {
      const raw = reconstruct(last.prev, src, dst)
      path = expandContractedPath(raw, last.meta)
    } else {
      path = reconstruct(last.prev, src, dst)
    }
  }
  const ms = performance.now() - t0
  return {
    key,
    name: meta.name,
    path,
    visited,
    iterations,
    edgesRelaxed: last?.edgesRelaxed ?? edgesRelaxed,
    ms,
    pathKm: path ? pathKm(path, graph.nodes) : 0,
    found: !!path,
  }
}

// Async runner — same shape as runAlgoSync but chunks work across
// microtasks so it can be raced against Promise.race([...timeout]).
// Yields every `chunk` iterations via setTimeout(0) so the UI stays
// responsive and a wall-clock cap can win the race even for an algorithm
// that would otherwise burn a whole thread.
//
// timeBudgetMs = 0 (or Infinity) means "no timeout" — only the abort
// signal or algorithm completion breaks the loop.
//
// signal is an optional AbortSignal — when aborted, the runner resolves
// with { stopped: true, ... } on the next chunk boundary instead of
// continuing to burn CPU. Cheaper than tearing the microtask loop down.
function runAlgoAsync(key, graph, revAdj, src, dst, timeBudgetMs = 30000, signal = null) {
  return new Promise((resolve) => {
    const meta = ALGO_MAP.get(key)
    const t0 = performance.now()
    const gen = makeGenerator(key, graph, revAdj, src, dst)
    if (!gen) { resolve(null); return }
    let visited = 0, iterations = 0, edgesRelaxed = 0
    let last = null
    const chunk = 20_000    // iters per macrotask
    const noLimit = !timeBudgetMs || timeBudgetMs === Infinity
    const step = () => {
      // Abort-first — cheaper than doing chunk work then discarding it.
      if (signal && signal.aborted) {
        resolve({
          key, name: meta.name, path: null, visited, iterations, edgesRelaxed,
          ms: performance.now() - t0, pathKm: 0, found: false, stopped: true,
        })
        return
      }
      let n = chunk
      while (n-- > 0) {
        const r = gen.next()
        iterations++
        if (r.done) { last = r.value; break }
        if (r.value && r.value.u !== undefined && !r.value.skipped) visited++
        if (r.value && typeof r.value.edgesRelaxed === 'number') edgesRelaxed = r.value.edgesRelaxed
      }
      const elapsed = performance.now() - t0
      if (last === null && !noLimit && elapsed > timeBudgetMs) {
        resolve({
          key, name: meta.name, path: null, visited, iterations, edgesRelaxed,
          ms: elapsed, pathKm: 0, found: false, timedOut: true,
        })
        return
      }
      if (last !== null) {
        let path = null
        if (last?.found) {
          if (key === 'bidirectional' || key === 'bidiAstar') {
            path = reconstructBidi(last.prevF, last.prevB, src, dst, last.meet)
          } else if (key === 'jps') {
            const raw = reconstruct(last.prev, src, dst)
            path = expandContractedPath(raw, last.meta)
          } else {
            path = reconstruct(last.prev, src, dst)
          }
        }
        resolve({
          key,
          name: meta.name,
          path,
          visited,
          iterations,
          edgesRelaxed: last?.edgesRelaxed ?? edgesRelaxed,
          ms: elapsed,
          pathKm: path ? pathKm(path, graph.nodes) : 0,
          found: !!path,
        })
        return
      }
      setTimeout(step, 0)
    }
    setTimeout(step, 0)
  })
}

// Default city — first metro in the catalogue.
const DEFAULT_CITY = 'mumbai'

// Trending cities — surfaced at the top of the command palette when the
// user hasn't typed anything yet. These are the 5 metros with the
// heaviest road graphs; picked because they're what most first-time
// visitors want to explore.
const TRENDING_SLUGS = ['mumbai', 'delhi', 'bangalore', 'chennai', 'kolkata']

// Progressive loader stages. Each entry maps a stage index to a label +
// icon shown in the on-canvas skeleton overlay. The last stage ('ready')
// is decorative — the overlay unmounts once it's reached.
const LOAD_STAGES = [
  { key: 'fetch',     label: 'Fetching roads' },
  { key: 'decode',    label: 'Unpacking' },
  { key: 'project',   label: 'Drawing' },
  { key: 'ready',     label: 'Ready' },
]

// ─── Main component ──────────────────────────────────────────
export default function Pathfinding() {
  const [status, setStatus] = useState('boot') // boot | catalog | fetching | ready | error
  const [errMsg, setErrMsg] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [algo, setAlgo] = useState('dijkstra')
  // Category filter — null = show all. Clicking a chip filters the algo
  // picker to that category's members. Auto-select is applied inside the
  // handler so the value here is purely for UI filtering.
  const [selectedCategory, setSelectedCategory] = useState(null)
  // Auto-pick banner — populated by the "Auto pick" button. Cleared when
  // the user manually picks an algo or changes src/dst.
  const [autoPickReason, setAutoPickReason] = useState('')
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(120)  // steps per frame
  const [src, setSrc] = useState(null)
  const [dst, setDst] = useState(null)
  // Clear the Auto-pick reason whenever src or dst change — the pick is
  // route-specific so stale reasoning shouldn't linger on a fresh route.
  // (Placed AFTER src/dst declarations to avoid TDZ on module init.)
  useEffect(() => { setAutoPickReason('') }, [src, dst])
  const [tele, setTele] = useState({ visited: 0, ms: 0, pathKm: 0, pathN: 0, done: false, found: false })

  // Multi-city state
  const [cities, setCities] = useState([])
  const [citySlug, setCitySlug] = useState(DEFAULT_CITY)
  const [cityMeta, setCityMeta] = useState(null)
  const cityCacheRef = useRef(new Map())

  // Progressive load stages — each ticks on as the pipeline advances so
  // the loader panel reads like a Google-Maps hand-off: fetch → decode
  // → project → ready. `loadStage` is a numeric index into LOAD_STAGES.
  const [loadStage, setLoadStage] = useState(0)

  // The list of cities, opened by its button or P.
  const [paletteOpen, setPaletteOpen] = useState(false)

  // Recent cities — persisted in localStorage. Trims to last 5, dedups by
  // slug, and never overwrites without the currently loaded city being
  // added at the head.
  const [recentCities, setRecentCities] = useState(() => {
    if (typeof window === 'undefined') return []
    try {
      const raw = localStorage.getItem('pathfinding.recentCities')
      return raw ? JSON.parse(raw).slice(0, 5) : []
    } catch { return [] }
  })

  // Alternate routes — 2nd + 3rd best paths shown as dashed ghost lines
  // underneath the primary amber path. Computed alongside the main route
  // whenever a Run finishes (see the tick() done branch below).
  const [altPaths, setAltPaths] = useState([])   // [{ path, km }, …]

  // Path trace animation — once a route is found we animate a bright
  // amber "trace" along the path from src → dst. `traceStart` = ts when
  // the animation began; the canvas draw loop reads it to render a
  // moving highlighted segment on top of the static path.
  const traceStartRef = useRef(0)
  const traceRafRef = useRef(null)
  // Alt-route generation is async and can race — this ID is bumped every
  // time we start a new alt-route job so a slow prior job won't
  // clobber the current one when it finishes.
  const altRunIdRef = useRef(0)

  // Zoom + pan
  const [transform, setTransform] = useState({ tx: 0, ty: 0, scale: 1 })
  const transformRef = useRef(transform)
  transformRef.current = transform

  // Fullscreen state — reflects document.fullscreenElement so browser-side
  // Escape / F11 always keeps the UI in sync with the actual state.
  const [isFullscreen, setIsFullscreen] = useState(false)
  const canvasWrapRef = useRef(null)
  // rAF handle for the fit-to-pins tween — cancelled if a new fit fires
  // mid-animation so we never have two easings fighting for setTransform.
  const fitRafRef = useRef(null)

  // Run-all state
  const [comparisonRows, setComparisonRows] = useState([])
  const [runAllBusy, setRunAllBusy] = useState(false)
  const [hidden, setHidden] = useState({})   // key -> bool (hidden path overlay)
  const [sortKey, setSortKey] = useState('ms')
  const [sortDir, setSortDir] = useState('asc')
  // Progress state for the batched Run-all. Displayed as an antd Progress
  // bar while the batch is in flight. Table stays hidden until batch ends.
  const [batchProgress, setBatchProgress] = useState(null) // null | { current, total, elapsedSec, currentName, capMs }
  // Per-algorithm timeout budget for Run-all. 0 = no limit. Persisted in
  // localStorage so returning users keep their preference.
  const [algoTimeoutMs, setAlgoTimeoutMs] = useState(() => {
    if (typeof window === 'undefined') return 10000
    const raw = Number(window.localStorage?.getItem('pathfinding.algoTimeoutMs'))
    if (Number.isFinite(raw) && raw >= 0) return raw
    return 10000
  })
  useEffect(() => {
    try { window.localStorage?.setItem('pathfinding.algoTimeoutMs', String(algoTimeoutMs)) } catch (_) {}
  }, [algoTimeoutMs])
  // Abort plumbing for the Stop button. `abortRef` holds the current
  // algorithm's AbortController (rotated per-algo). `cancelledRef` is a
  // one-shot flag flipped by the Stop button — the runAll loop reads it
  // between algorithms and breaks out entirely.
  const abortRef = useRef(null)
  const cancelledRef = useRef(false)

  // Google-Maps-style dual composer — one autocomplete per pin. Each has
  // its own debounce timer, suggestion list, highlight cursor, and open
  // state. Recent-selection lists are persisted per key in localStorage.
  const [fromQuery, setFromQuery]           = useState('')
  const [toQuery,   setToQuery]             = useState('')
  const [fromSuggestions, setFromSuggestions] = useState([])
  const [toSuggestions,   setToSuggestions]   = useState([])
  const [fromOpen,  setFromOpen]            = useState(false)
  const [toOpen,    setToOpen]              = useState(false)
  const [fromHighlight, setFromHighlight]   = useState(0)
  const [toHighlight,   setToHighlight]     = useState(0)
  const [fromRecents, setFromRecents]       = useState([])
  const [toRecents,   setToRecents]         = useState([])
  // Google-Maps-style POI labels — default ON. FE debounces the fetch on
  // every pan/zoom (200 ms) and greedy-places labels with spatial-hash
  // collision avoidance in the draw loop.
  const [showLabels, setShowLabels]         = useState(() => {
    try {
      const v = localStorage.getItem('pathfinding.showLabels')
      return v == null ? true : v === '1'
    } catch { return true }
  })
  const [labels, setLabels]                 = useState([])          // [{name, kind, lat, lng, weight}]
  const labelsFetchRef = useRef({ token: 0, key: '', slug: '', abort: null })
  const labelsDebounceRef = useRef(null)
  const fromDebounceRef = useRef(null)
  const toDebounceRef   = useRef(null)

  // ── AI recommendation popup ──
  // User types a natural-language brief ("italian near bandra") →
  // BE calls Groq → we render 3-5 cards, each with a "Set as From" /
  // "Set as To" pair. Clicking a card resolves the recommended name
  // against the city's places table via the existing fuzzy search.
  const [aiOpen, setAiOpen]             = useState(false)
  const [aiQuery, setAiQuery]           = useState('')
  const [aiLoading, setAiLoading]       = useState(false)
  const [aiRecs, setAiRecs]             = useState([])          // [{name, kind, reason, area, rating?, price?, url?, walking_minutes?}]
  const [aiSources, setAiSources]       = useState([])          // [url, …] — cited by the AI's web search (empty if the fallback LLM path was used)
  const [aiWebSearchUsed, setAiWebSearchUsed] = useState(false) // true when compound actually invoked its search tool — says where the tips come from
  const [aiPickBusy, setAiPickBusy]     = useState({})          // { [idx_which]: true }

  // ── Live location (browser geolocation) ──
  // Cached in sessionStorage so a second click doesn't re-prompt.
  const [geoBusy, setGeoBusy]           = useState({ from: false, to: false })

  const graphRef        = useRef(null)
  const revAdjRef       = useRef(null)
  const bboxRef         = useRef(null)
  const canvasRef       = useRef(null)
  const projRef         = useRef(null)
  const basePathRef     = useRef(null)
  const genRef          = useRef(null)
  const visitedSetRef   = useRef(new Set())
  const visitedListRef  = useRef([])
  const frontierRef     = useRef(new Set())
  const pathRef         = useRef(null)
  const startTsRef      = useRef(0)
  const rafRef          = useRef(null)
  const tickRef         = useRef(null)
  const drawRef         = useRef(null)
  const baseLayerRef    = useRef(null)
  const litLayerRef     = useRef(null)
  const litRef          = useRef({})
  const settleRef       = useRef(null)
  const fitToPinsRef    = useRef(null)
  const bidiSideRef     = useRef(new Map())
  // Mirror `running` into a ref so the RAF closure sees the LATEST
  // value on every tick, not the one captured when the frame was
  // scheduled. Without this, hitting Pause left the algorithm running
  // for one final generator burst before the state re-render landed.
  const runningRef      = useRef(false)

  // ── Boot: fetch the catalogue, then the default city's graph. ─
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        setStatus('catalog')
        const list = await apiGet(ENDPOINTS.CITY_GRAPHS)
        if (cancelled) return
        const items = list?.data?.items || []
        if (!items.length) throw new Error('No cities available')
        setCities(items)
        const startSlug = items.find((c) => c.slug === DEFAULT_CITY) ? DEFAULT_CITY : items[0].slug
        await loadCity(startSlug, { cancelled: () => cancelled })
      } catch (e) {
        console.error(e)
        if (!cancelled) {
          setErrMsg(e.message || String(e))
          setStatus('error')
        }
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  // ── Load a city's graph, from in-memory cache if we've seen it ──
  //
  // Fires TWO parallel requests instead of one big /:slug envelope:
  //   • /meta            — tiny JSON with {name, bbox, node_count, kb, ...}
  //   • /graph.json.gz   — the raw gzipped SQLite BLOB, Content-Encoding:
  //                        gzip, browser inflates natively. ~6 MB JSON
  //                        rides the wire as ~1.2 MB.
  //
  // Old /:slug endpoint still works and is kept as a fallback for anyone
  // hitting an older BE — but the split path is 3-5× faster in practice
  // and avoids a redundant gunzip+re-serialize on the server.
  async function loadCity(slug, opts = {}) {
    const isCancelled = () => opts.cancelled?.() === true
    const cached = cityCacheRef.current.get(slug)
    if (cached) {
      // Cache hit — skip the overlay entirely; installCity sets stage=3.
      installCity(slug, cached)
      return
    }
    try {
      setStatus('fetching')
      setLoadStage(0)   // fetch
      const t0 = Date.now()
      const BE = import.meta.env.VITE_BE_URL || 'http://localhost:4001'
      const [metaRes, graph] = await Promise.all([
        apiGet(`${ENDPOINTS.CITY_GRAPHS}/${slug}/meta`),
        // Raw gzipped blob route — browser transparently decodes because
        // the BE sets Content-Encoding: gzip. No manual gunzip on our end.
        fetch(`${BE}${ENDPOINTS.CITY_GRAPHS}/${slug}/graph.json.gz`, {
          headers: { 'Accept': 'application/json' },
        }).then((r) => {
          if (!r.ok) throw new Error(`graph fetch failed: ${r.status}`)
          return r.json()
        }),
      ])
      if (isCancelled()) return
      // Stage advance: fetch → decode. Both requests are back so we've
      // moved past the network wait and are now inflating the payload.
      setLoadStage(1)   // decode
      const meta = metaRes?.data
      if (!meta) throw new Error('Empty meta payload')
      if (!graph || !graph.nodes || !graph.edges) throw new Error('Empty graph payload')
      const { nodes, adj } = inflateGraph(graph)
      const revAdj = buildReverseAdj(adj)
      const bbox = parseBbox(meta.bbox)
      // Stage advance: decode → project. From here the resizeAndProject
      // effect will build the base Path2D and repaint the canvas.
      setLoadStage(2)   // project
      const entry = {
        nodes, adj, revAdj, bbox,
        meta: {
          slug: meta.slug,
          name: meta.name,
          node_count: meta.node_count,
          edge_count: meta.edge_count,
          fetched_at: meta.fetched_at,
          kb: meta.kb,
          center: meta.center,
        },
      }
      cityCacheRef.current.set(slug, entry)
      // Timing so the speedup is easy to eyeball in devtools. Should be
      // ~500-800 ms warm-cache (was ~1.9 s pre-compression on Bangalore).
      // eslint-disable-next-line no-console
      console.debug('[city-graphs]', slug, 'meta+graph in', (Date.now() - t0) + 'ms')
      installCity(slug, entry)
    } catch (e) {
      console.error(e)
      setErrMsg(e.message || String(e))
      setStatus('error')
    }
  }

  // ── Swap the live graph refs to point at a loaded city's data. ──
  function installCity(slug, entry) {
    graphRef.current = { nodes: entry.nodes, adj: entry.adj }
    revAdjRef.current = entry.revAdj
    bboxRef.current = entry.bbox
    setCitySlug(slug)
    setCityMeta(entry.meta)
    const ids = reachable(entry)
    if (ids.length > 1) {
      // The first pin is in the middle, the second a good ride away from it.
      const a = entry.nodes.get(ids[0]), far = haversine({ lat: entry.bbox.south, lng: a.lng }, { lat: entry.bbox.north, lng: a.lng }) * 0.2
      const goal = ids.find((id) => haversine(a, entry.nodes.get(id)) > far)
      setSrc(ids[0]); setDst(goal ?? ids[ids.length - 1])
    } else {
      setSrc(null); setDst(null)
    }
    basePathRef.current = null
    setComparisonRows([])
    setAltPaths([])
    setTransform({ tx: 0, ty: 0, scale: 1 })
    setLabels([])
    setFromSuggestions([])
    setToSuggestions([])
    setFromQuery('')
    setToQuery('')
    setFromOpen(false)
    setToOpen(false)
    setStatus('ready')
    setLoadStage(3)   // ready — overlay unmounts

    // Persist this pick to the recents list. Trim to 5, dedup by slug, put
    // the freshly loaded city at the head so returning users see it first
    // in the palette.
    setRecentCities((prev) => {
      // Prefer the catalogue row (has state); fall back to the graph meta
      // which always has a name.
      const fromCatalog = (cities || []).find((c) => c.slug === slug)
      const name = fromCatalog?.name || entry?.meta?.name || slug
      const state = fromCatalog?.state || ''
      const next = [{ slug, name, state }, ...prev.filter((r) => r.slug !== slug)].slice(0, 5)
      try { localStorage.setItem('pathfinding.recentCities', JSON.stringify(next)) } catch {}
      return next
    })
  }

  // ── Build the projection + base Path2D once a city is ready ──
  useEffect(() => {
    if (status !== 'ready') return
    resizeAndProject()
    const onResize = () => { resizeAndProject(); requestFrame() }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, citySlug])

  function resizeAndProject() {
    const canvas = canvasRef.current
    const g = graphRef.current
    const BBOX = bboxRef.current
    if (!canvas || !g || !BBOX) return
    const parent = canvas.parentElement
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = parent.clientWidth, h = parent.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
    const ctx = canvas.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const cosLat = Math.cos(((BBOX.south + BBOX.north) / 2) * Math.PI / 180)
    const bbW = (BBOX.east - BBOX.west) * cosLat
    const bbH = BBOX.north - BBOX.south
    const scale = Math.min(w / bbW, h / bbH) * 0.98
    const offX = (w - bbW * scale) / 2
    const offY = (h - bbH * scale) / 2

    // Base (unzoomed) projection. All draw ops multiply by the zoom
    // transform on top of this.
    const baseXOf = (lng) => offX + (lng - BBOX.west) * cosLat * scale
    const baseYOf = (lat) => offY + (BBOX.north - lat) * scale
    // Composited projection that respects the current zoom/pan.
    const xOf = (lng) => {
      const { tx, scale: s } = transformRef.current
      return baseXOf(lng) * s + tx
    }
    const yOf = (lat) => {
      const { ty, scale: s } = transformRef.current
      return baseYOf(lat) * s + ty
    }
    projRef.current = { xOf, yOf, baseXOf, baseYOf, dpr, w, h, scale, cosLat, offX, offY, bbW, bbH }

    // The streets, each once, in 24 × 24 tiles of base coordinates: zoomed in,
    // only the tiles on screen are drawn.
    const base = { tiles: new Map(), big: g.adj.size > 60000 }
    for (const [u, edges] of g.adj) {
      const nu = g.nodes.get(u)
      if (!nu) continue
      const ux = baseXOf(nu.lng), uy = baseYOf(nu.lat)
      const key = Math.floor((ux / w) * 24) + ' ' + Math.floor((uy / h) * 24)
      let tile = base.tiles.get(key)
      if (!tile) base.tiles.set(key, tile = { path: new Path2D(), x0: ux, y0: uy, x1: ux, y1: uy })
      for (const { to: v } of edges) {
        const nv = g.nodes.get(v)
        if (!nv || (u > v && g.adj.get(v)?.some((e) => e.to === u))) continue
        const vx = baseXOf(nv.lng), vy = baseYOf(nv.lat)
        tile.path.moveTo(ux, uy)
        tile.path.lineTo(vx, vy)
        tile.x0 = Math.min(tile.x0, ux, vx); tile.x1 = Math.max(tile.x1, ux, vx)
        tile.y0 = Math.min(tile.y0, uy, vy); tile.y1 = Math.max(tile.y1, uy, vy)
      }
    }
    basePathRef.current = base
    draw()
  }

  // ── Rebuild generator whenever algo / src / dst / city changes ──
  useEffect(() => {
    if (status !== 'ready' || src == null || dst == null) return
    const again = tele.done && !REDUCE_MOTION
    resetRun()
    if (again) setRunning(true)   // a new pin or algorithm answers at once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, citySlug, algo, src, dst])

  // A city opens with a search already spreading through it.
  useEffect(() => {
    if (status !== 'ready') return
    const t = setTimeout(() => { fitToPinsRef.current(900); if (!REDUCE_MOTION) setRunning(true) }, 500)
    return () => clearTimeout(t)
  }, [status, citySlug])

  function resetRun() {
    const g = graphRef.current
    if (!g) return
    visitedSetRef.current = new Set()
    visitedListRef.current = []
    frontierRef.current = new Set([src])
    pathRef.current = null
    bidiSideRef.current = new Map()
    startTsRef.current = 0
    traceStartRef.current = 0
    setAltPaths([])
    setTele({ visited: 0, ms: 0, pathKm: 0, pathN: 0, done: false, found: false })

    genRef.current = makeGenerator(algo, g, revAdjRef.current, src, dst)
    requestFrame()
  }

  function requestFrame() {
    if (rafRef.current) return
    // through a ref: a running search must see a new speed, algorithm or pin at once
    rafRef.current = requestAnimationFrame((ts) => tickRef.current(ts))
  }

  // ── Main tick — advance the generator N steps then repaint. ──
  // Reads runningRef (not the closured `running`) so Pause flipping
  // state immediately halts the generator on the next frame, without
  // waiting for the closure to be recreated by a re-render.
  tickRef.current = tick
  function tick(ts) {
    rafRef.current = null
    const isRunning = runningRef.current
    if (!startTsRef.current && isRunning) startTsRef.current = ts

    // Paused: repaint (so the marker/last-visited cells stay visible)
    // but DO NOT advance the generator. Also don't reschedule — the
    // useEffect below re-arms a frame when running flips back to true.
    if (!isRunning) {
      draw()
      return
    }

    const gen = genRef.current
    let doneNow = false, resultNow = null

    if (gen) {
      let steps = Math.max(1, speed)
      while (steps-- > 0) {
        const r = gen.next()
        if (r.done) {
          doneNow = true
          resultNow = r.value
          break
        }
        const ev = r.value
        if (ev && ev.u !== undefined) {
          const id = ev.u
          if (!visitedSetRef.current.has(id) && !ev.skipped) {
            visitedSetRef.current.add(id)
            visitedListRef.current.push(id)
            if (ev.side) bidiSideRef.current.set(id, ev.side)
          }
        }
      }
    }

    draw()

    if (doneNow) {
      const path = resultNow?.found ? routeOf(algo, resultNow, src, dst) : null
      pathRef.current = path
      runningRef.current = false
      setRunning(false)
      const ms = ts - startTsRef.current
      const km = path ? pathKm(path, graphRef.current.nodes) : 0
      const turns = path ? countTurns(path, graphRef.current.nodes) : 0
      setTele({
        visited: visitedListRef.current.length,
        ms: Math.round(ms),
        pathKm: km,
        pathN: path ? path.length : 0,
        turns,
        minutes: estimateDriveMinutes(km),
        done: true,
        found: !!path,
      })
      // Kick off the trace animation clock so the moving highlight begins
      // sliding immediately once the route resolves.
      traceStartRef.current = 0
      // Fire alt-route computation as a low-priority async task so it
      // doesn't block the primary route reveal. Wrapped in a check so
      // rapid re-runs don't overwrite each other.
      if (path && !REDUCE_MOTION) {
        const g = graphRef.current
        const revAdj = revAdjRef.current
        const runId = ++altRunIdRef.current
        setAltPaths([])
        setTimeout(() => {
          // cleared, run again or left in the meantime
          if (runId !== altRunIdRef.current || pathRef.current !== path) return
          const alts = computeAlternateRoutes(g, revAdj, src, dst, path, 2)
          if (runId !== altRunIdRef.current) return
          // This held up the page for a moment: the light starts after it.
          traceStartRef.current = performance.now() - DRAW_MS
          setAltPaths(alts)
        }, DRAW_MS + 20)
      } else {
        setAltPaths([])
      }
      draw()
      return
    }

    setTele((t) => ({
      ...t,
      visited: visitedListRef.current.length,
      ms: Math.round(ts - startTsRef.current),
    }))
    requestFrame()
  }

  // Mirror `running` into the ref + arm/cancel the RAF loop as needed.
  // On unmount we cancel any pending frame so a stale tick doesn't fire
  // after the component tears down.
  useEffect(() => {
    runningRef.current = running
    if (running) {
      requestFrame()
    } else if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  // The route draws itself after the search has stopped, so only leaving the
  // page ends it.
  useEffect(() => () => {
    pathRef.current = null
    clearTimeout(settleRef.current)
    if (traceRafRef.current) cancelAnimationFrame(traceRafRef.current)
    traceRafRef.current = null
  }, [])

  useEffect(() => {
    if (status === 'ready') draw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, src, dst, algo, citySlug, transform, comparisonRows, hidden, showLabels, labels])

  // Theme flip → rebuild the token palette and repaint immediately so the
  // map swaps night ↔ paper without waiting for the next interaction.
  const siteTheme = useSiteTheme()
  useEffect(() => {
    MAP_PALETTE = buildMapPalette()
    draw()  // no-ops safely until canvas + projection + graph exist
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteTheme])

  // ── Rendering ──
  // A canvas as large as the map, kept until the view or the theme changes.
  // While a large city is being moved the old picture moves along; it is drawn
  // sharp again once the hand rests.
  function layer(ref, { tx, ty, zoom, dpr }, like, palette, content, paint) {
    const l = ref.current ||= { canvas: document.createElement('canvas') }
    const moved = l.tx !== tx || l.ty !== ty || l.zoom !== zoom
    const same = l.palette === palette && l.content === content && l.canvas.width === like.width && l.canvas.height === like.height
    const now = performance.now()
    if (moved && (l.toX !== tx || l.toY !== ty || l.toZoom !== zoom)) { Object.assign(l, { toX: tx, toY: ty, toZoom: zoom, since: now }) }
    const ctx = canvasRef.current.getContext('2d')
    if (moved && same && basePathRef.current?.big && now - l.since < 130) {
      const k = zoom / l.zoom
      ctx.setTransform(k, 0, 0, k, dpr * (tx - l.tx * k), dpr * (ty - l.ty * k))
      clearTimeout(settleRef.current)
      settleRef.current = setTimeout(() => drawRef.current?.(), 140)
    } else {
      if (moved || !same) { l.canvas.width = like.width; l.canvas.height = like.height; l.ctx = l.canvas.getContext('2d') }   // also clears it
      l.ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * tx, dpr * ty)
      paint(l.ctx, moved || !same)
      Object.assign(l, { tx, ty, zoom, palette, content })
      ctx.setTransform(1, 0, 0, 1, 0, 0)
    }
    ctx.drawImage(l.canvas, 0, 0)
  }
  drawRef.current = draw
  function draw() {
    const canvas = canvasRef.current
    const proj = projRef.current
    const g = graphRef.current
    if (!canvas || !proj || !g) return
    const ctx = canvas.getContext('2d')
    const { w, h, dpr, baseXOf, baseYOf } = proj
    const { tx, ty, scale: zoom } = transformRef.current

    // Reset transform then apply DPR + zoom + pan combined so the base
    // Path2D (built in base coords) renders once with the right scale.
    const P = mapPalette()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = P.bg
    ctx.fillRect(0, 0, w, h)

    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * tx, dpr * ty)

    // The road network and the lit roads each keep a layer of their own, so a
    // frame of the search only adds the roads that are new.
    const view = { tx, ty, zoom, dpr }
    layer(baseLayerRef, view, canvas, P, basePathRef.current, (to, all) => {
      if (!all || !basePathRef.current) return
      to.lineWidth = 0.7 / zoom
      to.strokeStyle = P.road
      const x0 = -tx / zoom, y0 = -ty / zoom, x1 = x0 + w / zoom, y1 = y0 + h / zoom
      for (const t of basePathRef.current.tiles.values()) if (t.x1 >= x0 && t.x0 <= x1 && t.y1 >= y0 && t.y0 <= y1) to.stroke(t.path)
    })

    const visited = visitedListRef.current
    if (visited.length) {
      const lit = litRef.current
      if (lit.list !== visited || lit.base !== basePathRef.current) Object.assign(lit, { list: visited, base: basePathRef.current, upto: 0, all: null })
      const fresh = {}
      lit.all ||= {}
      for (; lit.upto < visited.length; lit.upto++) {
        const id = visited[lit.upto], n = g.nodes.get(id)
        if (!n) continue
        const side = bidiSideRef.current.get(id) === 'B' ? 'litB' : 'litF'
        const key = side + Math.min(4, Math.floor(5 * Math.sqrt(lit.upto / g.nodes.size)))
        const paths = [fresh[key] ||= new Path2D(), lit.all[key] ||= new Path2D()]
        const x = baseXOf(n.lng), y = baseYOf(n.lat)
        for (const { to } of g.adj.get(id) || []) {
          const m = g.nodes.get(to)
          if (m) for (const p of paths) { p.moveTo(x, y); p.lineTo(baseXOf(m.lng), baseYOf(m.lat)) }
        }
      }
      ctx.globalAlpha = pathRef.current ? 0.42 : 0.85
      layer(litLayerRef, view, canvas, P, lit.all, (to, all) => {
        const paths = all ? lit.all : fresh
        to.lineWidth = 1.1 / zoom
        for (const key in paths) { to.strokeStyle = P[key.slice(0, 4)][key[4]]; to.stroke(paths[key]) }
      })
      ctx.globalAlpha = 1
    }
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * tx, dpr * ty)

    if (visited.length) {
      // Animated search frontier — the most recent settles glow in the
      // cool hue so the expanding wavefront reads as a living edge.
      // Presentation only: reads the same visited list the algorithms
      // already emit. Skipped for reduced-motion users.
      if (!REDUCE_MOTION && runningRef.current) {
        const K = 260
        const start = Math.max(0, visited.length - K)
        const hot = new Path2D()
        const hotR = 2 / zoom
        for (let i = start; i < visited.length; i++) {
          const n = g.nodes.get(visited[i])
          if (!n) continue
          const x = baseXOf(n.lng), y = baseYOf(n.lat)
          hot.moveTo(x + hotR, y)
          hot.arc(x, y, hotR, 0, Math.PI * 2)
        }
        ctx.save()
        ctx.shadowColor = P.frontierGlow
        ctx.shadowBlur = 10
        ctx.fillStyle = P.frontierHot
        ctx.fill(hot)
        ctx.restore()
      }
    }

    // Comparison paths — overlay each algo's path in its palette colour.
    if (comparisonRows.length) {
      for (const row of comparisonRows) {
        if (!row.path || hidden[row.key]) continue
        const meta = ALGO_MAP.get(row.key)
        ctx.strokeStyle = meta?.color || P.inkFull
        ctx.lineWidth = 1.6 / zoom
        ctx.globalAlpha = 0.7
        ctx.beginPath()
        for (let i = 0; i < row.path.length; i++) {
          const n = g.nodes.get(row.path[i])
          if (!n) continue
          const x = baseXOf(n.lng), y = baseYOf(n.lat)
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    // Alternate routes (2nd + 3rd best) — dashed muted ghost lines under
    // the primary path so users can see there's more than one way home.
    // Only drawn once the primary route has resolved.
    if (pathRef.current && altPaths.length) {
      ctx.save()
      ctx.setLineDash([6 / zoom, 6 / zoom])
      for (let idx = 0; idx < altPaths.length; idx++) {
        const alt = altPaths[idx]
        if (!alt?.path?.length) continue
        ctx.strokeStyle = P.alt[idx] || P.alt[1]
        ctx.lineWidth = 1.6 / zoom
        ctx.beginPath()
        for (let i = 0; i < alt.path.length; i++) {
          const n = g.nodes.get(alt.path[i])
          if (!n) continue
          const x = baseXOf(n.lng), y = baseYOf(n.lat)
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.restore()
    }

    // Final path — amber, thick, drawn on top of comparisons. Once the
    // route resolves we add a soft glow and animate a bright trace along
    // it (unless reduced-motion). The trace is a subset of the path
    // between two moving parametric endpoints.
    if (pathRef.current) {
      const p = pathRef.current
      // A route that was just found draws itself from the start to the goal,
      // is run through once by a light, and then rests: no frames after that.
      const now = performance.now()
      if (!traceStartRef.current) traceStartRef.current = now
      const age = REDUCE_MOTION ? Infinity : now - traceStartRef.current
      const TRACE_MS = 1500
      const drawn = age >= DRAW_MS ? 1 : 1 - (1 - age / DRAW_MS) ** 3
      const last = Math.max(1, Math.round(drawn * (p.length - 1)))
      // Base line — amber with a soft glow underneath for depth.
      ctx.save()
      ctx.shadowColor = P.pathGlow
      ctx.shadowBlur = 8
      ctx.strokeStyle = P.path
      ctx.lineWidth = 2.8 / zoom
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      let tip = null
      for (let i = 0; i <= last && i < p.length; i++) {
        const n = g.nodes.get(p[i])
        if (!n) continue
        const x = baseXOf(n.lng), y = baseYOf(n.lat)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
        tip = [x, y]
      }
      ctx.stroke()
      if (drawn < 1 && tip) {
        ctx.fillStyle = P.traceCore
        ctx.beginPath(); ctx.arc(tip[0], tip[1], 4.5 / zoom, 0, Math.PI * 2); ctx.fill()
      }
      ctx.restore()

      // A bright segment races src → dst, once.
      if (age < DRAW_MS + TRACE_MS) {
        const t = Math.max(0, age - DRAW_MS) / TRACE_MS
        const segFrac = 0.18   // 18% of the path is bright at any time
        const head = t
        const tail = Math.max(0, t - segFrac)
        const n = p.length
        const startIdx = Math.floor(tail * (n - 1))
        const endIdx   = Math.min(n - 1, Math.ceil(head * (n - 1)))
        if (endIdx > startIdx) {
          ctx.save()
          ctx.shadowColor = P.traceGlow
          ctx.shadowBlur = 14
          ctx.strokeStyle = P.traceCore
          ctx.lineWidth = 3.4 / zoom
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          ctx.beginPath()
          for (let i = startIdx; i <= endIdx; i++) {
            const node = g.nodes.get(p[i])
            if (!node) continue
            const x = baseXOf(node.lng), y = baseYOf(node.lat)
            if (i === startIdx) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.stroke()
          ctx.restore()
        }
        // Schedule the next trace frame directly — bypasses the tick()
        // loop (which only runs while `running` is true) so the trace can
        // keep sliding after the algorithm has finished.
        if (traceRafRef.current) cancelAnimationFrame(traceRafRef.current)
        traceRafRef.current = requestAnimationFrame(() => {
          traceRafRef.current = null
          drawRef.current()
        })
      }
    }

    // Source + destination markers — screen-fixed size, so scale down.
    const drawMarker = (id, color, ring) => {
      if (id == null) return
      const n = g.nodes.get(id)
      if (!n) return
      const x = baseXOf(n.lng), y = baseYOf(n.lat)
      ctx.fillStyle = color
      ctx.beginPath(); ctx.arc(x, y, 6 / zoom, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = ring
      ctx.lineWidth = 2 / zoom
      ctx.beginPath(); ctx.arc(x, y, 10 / zoom, 0, Math.PI * 2); ctx.stroke()
    }
    drawMarker(src, P.srcPin, P.srcRing)
    drawMarker(dst, P.dstPin, P.dstRing)

    // ── POI labels — Google-Maps-style overlay ──
    // Reset to screen-space so text size doesn't scale with zoom. We
    // greedy-place the sorted-by-weight list; anything that overlaps an
    // already-placed label's bbox is skipped this frame. Collision uses
    // a spatial hash over 64px screen cells so 200 labels resolve in
    // well under 10 ms even on mobile.
    if (showLabels && labels.length) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // LOD gate — hide low-weight labels below the zoom threshold. Matches
      // the BE tier gate: top-only at scale ≤ 2, +mall/hospital/museum at
      // scale ≤ 5, +restaurants/cafes at scale ≤ 10, everything above.
      let weightFloor
      if (zoom <= 2) weightFloor = 0.95
      else if (zoom <= 5) weightFloor = 0.85
      else if (zoom <= 10) weightFloor = 0.65
      else weightFloor = 0

      // Cap the working set — mobile stays quiet even in dense metros.
      const isMobile = w < 640
      const workingCap = isMobile ? 40 : labels.length
      const list = labels
      const listLen = Math.min(list.length, workingCap)

      // Fade-in based on the time since labels were last swapped in.
      // Kept simple: 200 ms ramp from 0.4 → 1.0. The alpha applies to
      // both the halo stroke and the fill so the whole label eases in.
      // (Skipped for reduced-motion.)
      const fadeAlpha = 1.0

      // Spatial hash — floor(px/64), floor(py/64) buckets. Each entry
      // is an array of placed label bboxes {x0, y0, x1, y1}. A candidate
      // checks its own bucket + the 8 neighbours (labels can span cells).
      const CELL = 64
      const grid = new Map()
      const bucketKey = (cx, cy) => cx * 100000 + cy

      const overlaps = (a, b) => !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1)

      const bboxCollides = (bb) => {
        const cx0 = Math.floor(bb.x0 / CELL)
        const cy0 = Math.floor(bb.y0 / CELL)
        const cx1 = Math.floor(bb.x1 / CELL)
        const cy1 = Math.floor(bb.y1 / CELL)
        for (let cx = cx0; cx <= cx1; cx++) {
          for (let cy = cy0; cy <= cy1; cy++) {
            const arr = grid.get(bucketKey(cx, cy))
            if (!arr) continue
            for (let k = 0; k < arr.length; k++) {
              if (overlaps(bb, arr[k])) return true
            }
          }
        }
        return false
      }
      const bboxInsert = (bb) => {
        const cx0 = Math.floor(bb.x0 / CELL)
        const cy0 = Math.floor(bb.y0 / CELL)
        const cx1 = Math.floor(bb.x1 / CELL)
        const cy1 = Math.floor(bb.y1 / CELL)
        for (let cx = cx0; cx <= cx1; cx++) {
          for (let cy = cy0; cy <= cy1; cy++) {
            const key = bucketKey(cx, cy)
            let arr = grid.get(key)
            if (!arr) { arr = []; grid.set(key, arr) }
            arr.push(bb)
          }
        }
      }

      const FONT_PX = 12
      const FONT_PX_MINOR = 11
      const PAD_X = 4
      const PAD_Y = 3
      const DOT_R = 3
      const DOT_GAP = 6

      // Two passes so top-tier labels always win the collision. Pass 1:
      // weight ≥ 0.95 (landmarks/airports/etc). Pass 2: everything else
      // within the working set. Inside each pass the input is already
      // BE-sorted by weight desc.
      const drawOne = (l) => {
        if (!l || l.weight == null) return
        if (l.weight < weightFloor) return
        const sx = baseXOf(l.lng) * zoom + tx
        const sy = baseYOf(l.lat) * zoom + ty
        // Viewport cull — with a small halo margin so text near the edge
        // still gets drawn when its anchor is on-screen.
        if (sx < -32 || sy < -20 || sx > w + 32 || sy > h + 20) return

        const isMajor = l.weight >= 0.9
        const font = isMajor
          ? `700 ${FONT_PX}px ui-sans-serif, -apple-system, "Segoe UI", Roboto, system-ui, sans-serif`
          : `600 ${FONT_PX_MINOR}px ui-sans-serif, -apple-system, "Segoe UI", Roboto, system-ui, sans-serif`
        ctx.font = font
        const metrics = ctx.measureText(l.name)
        const textW = metrics.width
        const textH = isMajor ? FONT_PX : FONT_PX_MINOR

        // Label anchor sits to the right of a small dot, vertically centred.
        const tx0 = sx + DOT_GAP
        const ty0 = sy - textH / 2
        const bb = {
          x0: sx - DOT_R - 2 - PAD_X,
          y0: sy - textH / 2 - PAD_Y,
          x1: tx0 + textW + PAD_X,
          y1: sy + textH / 2 + PAD_Y,
        }
        if (bboxCollides(bb)) return
        bboxInsert(bb)

        // POI dot — kind-tinted, tiny.
        const dotColor = kindColor(l.kind)
        ctx.globalAlpha = fadeAlpha
        ctx.fillStyle = dotColor
        ctx.beginPath()
        ctx.arc(sx, sy, DOT_R, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = P.dotStroke
        ctx.lineWidth = 1
        ctx.stroke()

        // Text — 3px background-coloured halo then ink fill (classic
        // Google Maps, inverted automatically per theme).
        ctx.lineWidth = 3
        ctx.strokeStyle = P.labelHalo
        ctx.lineJoin = 'round'
        ctx.miterLimit = 2
        ctx.strokeText(l.name, tx0, sy + textH * 0.35)
        ctx.fillStyle = isMajor ? P.labelMajor : P.labelMinor
        ctx.fillText(l.name, tx0, sy + textH * 0.35)
        ctx.globalAlpha = 1
      }

      // Pass 1 — top-tier only. Guarantees landmarks / airports / hospitals
      // / universities land before their kind_weight peers.
      for (let i = 0; i < listLen; i++) {
        const l = list[i]
        if (!l || l.weight < 0.95) continue
        drawOne(l)
      }
      // Pass 2 — everything else in weight order.
      for (let i = 0; i < listLen; i++) {
        const l = list[i]
        if (!l || l.weight >= 0.95) continue
        drawOne(l)
      }
    }
  }

  // ── Screen-to-world helpers ──
  function screenToLatLng(px, py) {
    const proj = projRef.current
    const BBOX = bboxRef.current
    if (!proj || !BBOX) return null
    const { cosLat, offX, offY, scale: base } = proj
    const { tx, ty, scale: zoom } = transformRef.current
    // Reverse the composited transform: baseX * zoom + tx = px
    const baseX = (px - tx) / zoom
    const baseY = (py - ty) / zoom
    const lng = ((baseX - offX) / base) / cosLat + BBOX.west
    const lat = BBOX.north - (baseY - offY) / base
    return { lat, lng }
  }

  // ── Canvas mouse + touch interactions ──
  const [placeMode, setPlaceMode] = useState('src')
  const dragRef = useRef({ active: false, sx: 0, sy: 0, tx0: 0, ty0: 0, moved: false })
  const pinchRef = useRef({ active: false, d0: 0, mid: null, scale0: 1, tx0: 0, ty0: 0 })

  // The hint moves the map a little and brings it back.
  const nudgeRef = useRef({ x: 0, y: 0, k: 1 })
  function mapNudge(step, x, y) {
    if (step === 'tap') return
    const was = nudgeRef.current
    const now = step === 'zoom' ? { x: 0, y: 0, k: 1 + y * 0.18 } : { x: x * 60, y: y * 60, k: 1 }
    nudgeRef.current = now
    const cx = canvasRef.current.clientWidth / 2, cy = canvasRef.current.clientHeight / 2, f = now.k / was.k
    setTransform((t) => ({
      scale: t.scale * f,
      tx: cx - (cx - t.tx) * f + now.x - was.x,
      ty: cy - (cy - t.ty) * f + now.y - was.y,
    }))
  }

  function onCanvasMouseDown(e) {
    if (e.button !== 0) return
    const rect = canvasRef.current.getBoundingClientRect()
    dragRef.current = {
      active: true,
      sx: e.clientX - rect.left,
      sy: e.clientY - rect.top,
      tx0: transformRef.current.tx,
      ty0: transformRef.current.ty,
      moved: false,
    }
  }
  function onCanvasMouseMove(e) {
    const d = dragRef.current
    if (!d.active) return
    const rect = canvasRef.current.getBoundingClientRect()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    const dx = px - d.sx, dy = py - d.sy
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true
    setTransform((t) => ({ ...t, tx: d.tx0 + dx, ty: d.ty0 + dy }))
  }
  function onCanvasMouseUp(e) {
    const d = dragRef.current
    const wasDrag = d.active && d.moved
    d.active = false
    if (wasDrag) return
    // Treated as click — place src / dst
    const g = graphRef.current
    if (!g) return
    const rect = canvasRef.current.getBoundingClientRect()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    const ll = screenToLatLng(px, py)
    if (!ll) return
    const id = nearestNode(g.nodes, ll.lat, ll.lng)
    if (id == null) return
    if (placeMode === 'src') { setSrc(id); setPlaceMode('dst') }
    else { setDst(id); setPlaceMode('src') }
  }
  function onCanvasWheel(e) {
    e.preventDefault()
    const rect = canvasRef.current.getBoundingClientRect()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    const zoomFactor = e.deltaY < 0 ? 1.15 : 1 / 1.15
    setTransform((t) => {
      const newScale = Math.max(0.5, Math.min(40, t.scale * zoomFactor))
      // Zoom around the cursor: keep the world point under the cursor fixed.
      const k = newScale / t.scale
      const tx = px - (px - t.tx) * k
      const ty = py - (py - t.ty) * k
      return { tx, ty, scale: newScale }
    })
  }
  // React registers onWheel as passive, so preventDefault is ignored there
  // and the page scrolled away while zooming. Bind it natively instead.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.addEventListener('wheel', onCanvasWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onCanvasWheel)
    // onCanvasWheel only touches refs and setTransform, so once is enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Touch — two-finger pinch (zoom) + single-finger pan.
  function distance(t1, t2) {
    const dx = t1.clientX - t2.clientX
    const dy = t1.clientY - t2.clientY
    return Math.hypot(dx, dy)
  }
  function midpoint(t1, t2, rect) {
    return {
      x: (t1.clientX + t2.clientX) / 2 - rect.left,
      y: (t1.clientY + t2.clientY) / 2 - rect.top,
    }
  }
  function onTouchStart(e) {
    const rect = canvasRef.current.getBoundingClientRect()
    if (e.touches.length === 2) {
      pinchRef.current = {
        active: true,
        d0: distance(e.touches[0], e.touches[1]),
        mid: midpoint(e.touches[0], e.touches[1], rect),
        scale0: transformRef.current.scale,
        tx0: transformRef.current.tx,
        ty0: transformRef.current.ty,
      }
      dragRef.current.active = false
    } else if (e.touches.length === 1) {
      dragRef.current = {
        active: true,
        sx: e.touches[0].clientX - rect.left,
        sy: e.touches[0].clientY - rect.top,
        tx0: transformRef.current.tx,
        ty0: transformRef.current.ty,
        moved: false,
      }
    }
  }
  function onTouchMove(e) {   // touch-action: none already stops page scroll
    const rect = canvasRef.current.getBoundingClientRect()
    if (e.touches.length === 2 && pinchRef.current.active) {
      const d = distance(e.touches[0], e.touches[1])
      const factor = d / (pinchRef.current.d0 || 1)
      const newScale = Math.max(0.5, Math.min(40, pinchRef.current.scale0 * factor))
      const k = newScale / pinchRef.current.scale0
      const mid = pinchRef.current.mid
      const tx = mid.x - (mid.x - pinchRef.current.tx0) * k
      const ty = mid.y - (mid.y - pinchRef.current.ty0) * k
      setTransform({ tx, ty, scale: newScale })
    } else if (e.touches.length === 1 && dragRef.current.active) {
      const px = e.touches[0].clientX - rect.left
      const py = e.touches[0].clientY - rect.top
      const dx = px - dragRef.current.sx, dy = py - dragRef.current.sy
      if (Math.abs(dx) + Math.abs(dy) > 4) dragRef.current.moved = true
      setTransform((t) => ({ ...t, tx: dragRef.current.tx0 + dx, ty: dragRef.current.ty0 + dy }))
    }
  }
  function onTouchEnd() {
    pinchRef.current.active = false
    dragRef.current.active = false
  }

  function resetView() {
    if (fitRafRef.current) { cancelAnimationFrame(fitRafRef.current); fitRafRef.current = null }
    setTransform({ tx: 0, ty: 0, scale: 1 })
  }

  // ── Fit-to-pins ──
  // Compute a {tx, ty, scale} that fits BOTH pins (or a single one if only
  // one is set) inside the canvas viewport with ~10% padding on each side.
  // Then animate the current transform toward it with an easeOutCubic
  // tween over 300 ms. Reduced-motion users get an instant snap.
  //
  // Skips the fit if BOTH pins are already comfortably in view (avoids
  // annoying auto-focus if the user has manually panned to inspect a
  // region).
  const isPinVisible = useCallback((nodeId) => {
    const proj = projRef.current
    const g = graphRef.current
    if (!proj || !g) return true
    const n = g.nodes.get(nodeId)
    if (!n) return true
    const { baseXOf, baseYOf, w, h } = proj
    const { tx, ty, scale } = transformRef.current
    const sx = baseXOf(n.lng) * scale + tx
    const sy = baseYOf(n.lat) * scale + ty
    // Require some margin so a pin right at the edge is still "off".
    const M = 24
    return sx >= M && sy >= M && sx <= (w - M) && sy <= (h - M)
  }, [])

  const fitToPins = useCallback((dur = 300) => {
    const proj = projRef.current
    const g = graphRef.current
    if (!proj || !g) return
    const { baseXOf, baseYOf, w, h } = proj

    // Collect pin positions in BASE (unzoomed) coordinates.
    const pts = []
    if (src != null) {
      const n = g.nodes.get(src)
      if (n) pts.push({ x: baseXOf(n.lng), y: baseYOf(n.lat) })
    }
    if (dst != null) {
      const n = g.nodes.get(dst)
      if (n) pts.push({ x: baseXOf(n.lng), y: baseYOf(n.lat) })
    }
    if (!pts.length) return

    // Cancel any in-flight tween so we don't fight ourselves.
    if (fitRafRef.current) { cancelAnimationFrame(fitRafRef.current); fitRafRef.current = null }

    // Compute target transform.
    let target
    if (pts.length === 1) {
      // Single pin — centre on it at a reasonable zoom (~3× base).
      const targetScale = 3
      const p = pts[0]
      const tx = w / 2 - p.x * targetScale
      const ty = (h - 60) / 2 - p.y * targetScale
      target = { tx, ty, scale: targetScale }
    } else {
      // Both pins — bbox around them with 10% padding on each side.
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
      for (const p of pts) {
        if (p.x < minX) minX = p.x
        if (p.y < minY) minY = p.y
        if (p.x > maxX) maxX = p.x
        if (p.y > maxY) maxY = p.y
      }
      // Ensure a minimum bbox size so two very-close pins don't scale to ∞.
      const rawW = Math.max(1, maxX - minX)
      const rawH = Math.max(1, maxY - minY)
      const bboxW = Math.max(rawW, 40)   // 40 px minimum span
      const bboxH = Math.max(rawH, 40)
      // Keep both pins clear of the controls: 90 px above, 170 px below.
      const scaleX = (w * 0.76) / bboxW
      const scaleY = Math.max(120, h - 260) / bboxH
      const targetScale = Math.min(scaleX, scaleY, 20)  // cap at 20× so we don't over-zoom on two nearby suburbs
      const clampedScale = Math.max(0.5, targetScale)
      // Bbox centre in base coords.
      const cx = (minX + maxX) / 2
      const cy = (minY + maxY) / 2
      const tx = w / 2 - cx * clampedScale
      const ty = 90 + Math.max(120, h - 260) / 2 - cy * clampedScale
      target = { tx, ty, scale: clampedScale }
    }

    // Skip if the delta is tiny — avoid a needless jiggle.
    const cur = transformRef.current
    const dTx = Math.abs(target.tx - cur.tx)
    const dTy = Math.abs(target.ty - cur.ty)
    const dScale = Math.abs(target.scale - cur.scale) / Math.max(0.001, cur.scale)
    if (dTx < 1 && dTy < 1 && dScale < 0.01) return

    // Reduced-motion or micro-delta → snap. Otherwise easeOutCubic 300 ms.
    const reduce = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce || (dTx + dTy < 4 && dScale < 0.02)) {
      setTransform(target)
      return
    }

    const from = { ...cur }
    const t0 = performance.now()
    const ease = (t) => 1 - Math.pow(1 - t, 3)   // easeOutCubic
    const step = (now) => {
      // On a busy page a frame can carry a time from before the start; below 0
      // the zoom would turn negative and the map could not be drawn.
      const raw = Math.max(0, Math.min(1, (now - t0) / dur))
      const k = ease(raw)
      setTransform({
        tx: from.tx + (target.tx - from.tx) * k,
        ty: from.ty + (target.ty - from.ty) * k,
        scale: from.scale + (target.scale - from.scale) * k,
      })
      if (raw < 1) {
        fitRafRef.current = requestAnimationFrame(step)
      } else {
        fitRafRef.current = null
      }
    }
    fitRafRef.current = requestAnimationFrame(step)
  }, [src, dst])

  fitToPinsRef.current = fitToPins

  // Auto-fit whenever src / dst change AND at least one pin is off-screen.
  // Guarded by status === 'ready' + projection existing so the very first
  // ready-render (which sets initial src/dst) fits after resizeAndProject
  // has installed the projection.
  useEffect(() => {
    if (status !== 'ready') return
    if (!projRef.current) return
    if (src == null && dst == null) return
    // If both pins are in view, don't auto-focus — user may have panned
    // manually and we don't want to yank the map out from under them.
    const srcVis = src == null ? true : isPinVisible(src)
    const dstVis = dst == null ? true : isPinVisible(dst)
    if (srcVis && dstVis) return
    fitToPins()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, dst, status, citySlug])

  // Tear down any in-flight fit tween on unmount.
  useEffect(() => {
    return () => {
      if (fitRafRef.current) { cancelAnimationFrame(fitRafRef.current); fitRafRef.current = null }
    }
  }, [])

  // ── Fullscreen ──
  // Uses the real browser Fullscreen API on the canvas wrapper. We listen
  // for fullscreenchange so ESC / F11 keep our isFullscreen state honest.
  // On enter, the wrapper's inline styles are overridden to 100vw × 100vh
  // via the :fullscreen selector below (see the injected <style>).
  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.()
      } else {
        const el = canvasWrapRef.current
        if (!el) return
        await el.requestFullscreen?.()
      }
    } catch (e) {
      console.warn('fullscreen toggle failed', e?.message || e)
    }
  }, [])

  useEffect(() => {
    const onFsChange = () => {
      const now = !!document.fullscreenElement
      setIsFullscreen(now)
      // Re-project + repaint on the next tick — canvas size changed.
      setTimeout(() => { resizeAndProject(); draw() }, 0)
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keyboard shortcut: `F` toggles fullscreen. Ignored while typing.
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        toggleFullscreen()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleFullscreen])

  // Keyboard shortcut: `P` opens the list of cities. Ctrl+K belongs to the
  // site's own search, which opened at the same time.
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function randomize() {
    const g = graphRef.current
    if (!g) return
    const ids = reachable(cityCacheRef.current.get(citySlug) || { ...g, bbox: bboxRef.current })
    if (ids.length < 2) return
    const s = ids[Math.floor(Math.random() * ids.length)]
    let d = ids[Math.floor(Math.random() * ids.length)]
    if (d === s) d = ids[(ids.indexOf(s) + Math.floor(ids.length / 2)) % ids.length]
    setSrc(s); setDst(d)
  }

  function onPickCity(slug) {
    if (slug === citySlug) return
    setRunning(false)
    pathRef.current = null
    visitedSetRef.current = new Set()
    visitedListRef.current = []
    loadCity(slug)
  }

  // ── Run All ──
  // Race each algorithm against a configurable per-algo wall-clock cap
  // (0 = no limit); collect results into a local array and only publish
  // to the comparison table AFTER every algorithm has settled — or the
  // user hits Stop, in which case remaining rows are marked `stopped`.
  //
  // Stop mechanics:
  //   • cancelledRef.current — flipped by the Stop button. Read at the
  //     top of every loop iteration to break out entirely.
  //   • abortRef.current      — the current algo's AbortController.
  //     Stop calls .abort() so runAlgoAsync exits at the next chunk
  //     boundary with { stopped: true, ... } — no CPU is wasted
  //     completing an algorithm the user already abandoned.
  //
  // The setTimeout race is preserved as a safety net — if the algorithm
  // stops yielding for any reason, the outer timer still wins the race.
  // We pass Infinity into that timer when the user picks "no limit" so
  // only the abort signal or the algorithm's own completion can end it.
  async function runAll() {
    const g = graphRef.current
    if (!g || src == null || dst == null) return
    setRunAllBusy(true)
    setComparisonRows([])   // hide table until batch completes
    setHidden({})
    cancelledRef.current = false
    const rows = []
    const total = ALGOS.length
    const batchT0 = performance.now()
    const capMs = algoTimeoutMs || 0
    setBatchProgress({ current: 0, total, elapsedSec: 0, currentName: '', capMs })

    // Tick a per-second elapsed counter so the Progress bar keeps
    // ticking even while a single algorithm is grinding.
    const tickTimer = setInterval(() => {
      setBatchProgress((p) => p
        ? { ...p, elapsedSec: Math.round((performance.now() - batchT0) / 1000) }
        : p)
    }, 250)

    for (let i = 0; i < total; i++) {
      const meta = ALGOS[i]
      if (cancelledRef.current) {
        // User pressed Stop before this algo started — record every
        // remaining algorithm as stopped so the table still reflects
        // the aborted set instead of dropping the tail entirely.
        for (let j = i; j < total; j++) {
          const m = ALGOS[j]
          rows.push({
            key: m.key, name: m.name, path: null,
            visited: 0, iterations: 0, edgesRelaxed: 0,
            ms: 0, pathKm: 0, found: false, stopped: true,
          })
        }
        break
      }
      setBatchProgress({
        current: i,
        total,
        elapsedSec: Math.round((performance.now() - batchT0) / 1000),
        currentName: meta.name,
        capMs,
      })
      // Yield to the event loop so the Progress bar can paint.
      await new Promise((r) => setTimeout(r, 0))
      let result
      const controller = new AbortController()
      abortRef.current = controller
      try {
        const t0 = performance.now()
        const budget = capMs || Infinity
        // Race the async runner against a hard per-algo timeout (or an
        // infinite timer if the user picked "no limit"). On timeout the
        // runner's own budget will also fire — whichever wins, verdict
        // = 'timeout' at that row.
        const timeoutPromise = capMs > 0
          ? new Promise((resolve) => setTimeout(() => resolve({
              key: meta.key, name: meta.name, path: null,
              visited: 0, iterations: 0, edgesRelaxed: 0,
              ms: performance.now() - t0, pathKm: 0,
              found: false, timedOut: true,
            }), capMs))
          : new Promise(() => {}) // never resolves — only abort or completion wins
        result = await Promise.race([
          runAlgoAsync(meta.key, g, revAdjRef.current, src, dst, budget, controller.signal),
          timeoutPromise,
        ])
      } catch (err) {
        result = { key: meta.key, name: meta.name, path: null, visited: 0, iterations: 0, edgesRelaxed: 0, ms: 0, pathKm: 0, found: false, error: err.message }
      } finally {
        abortRef.current = null
      }
      rows.push(result)
    }

    clearInterval(tickTimer)
    setBatchProgress(null)
    // Batched publish — one setState at the end, not per-algo.
    setComparisonRows(rows)
    setRunAllBusy(false)
    cancelledRef.current = false
  }

  // Stop the Run-all batch. Aborts the currently-executing algorithm at
  // its next chunk boundary and flips cancelledRef so the outer loop
  // marks every remaining algorithm as `stopped` and exits.
  function stopRunAll() {
    cancelledRef.current = true
    try { abortRef.current?.abort() } catch (_) {}
  }

  // ── Enrich comparison rows with vs-Optimal ratio ──
  const enrichedRows = useMemo(() => {
    if (!comparisonRows.length) return []
    const dij = comparisonRows.find((r) => r.key === 'dijkstra' && r.found)
    const opt = dij?.pathKm || 0
    return comparisonRows.map((r) => {
      const ratio = r.found && opt > 0 ? opt / r.pathKm : null
      const info = ALGO_MAP.get(r.key)
      // Stop wins over timeout wins over generic failure — the row's
      // verdict tag downstream reads this string directly.
      let verdict = r.stopped ? 'stopped' : (r.timedOut ? 'timeout' : 'failed')
      if (r.found) {
        // Judge the route that came back; the algorithm's own promise only
        // counts when there is no Dijkstra row to measure against.
        if (ratio !== null ? Math.abs(1 - ratio) < 0.001 : info?.optimal) verdict = 'optimal'
        else if (ratio !== null && ratio >= 0.95) verdict = 'near-optimal'
        else verdict = 'suboptimal'
      }
      return { ...r, ratio, verdict, color: info?.color }
    })
  }, [comparisonRows])

  const sortedRows = useMemo(() => {
    const arr = [...enrichedRows]
    // Rows with nothing to rank (no route found) stay at the bottom.
    const val = (r) => (sortKey === 'pathKm' && !r.found ? null : r[sortKey])
    arr.sort((a, b) => {
      const va = val(a), vb = val(b)
      if (va == null || vb == null) return (va == null) - (vb == null)
      return sortDir === 'asc' ? va - vb : vb - va
    })
    return arr
  }, [enrichedRows, sortKey, sortDir])

  function toggleSort(k) {
    if (sortKey === k) setSortDir((d) => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(k); setSortDir('asc') }
  }

  // ── Google-Maps-style dual autocomplete ──
  // Per-input debounced query. When a city is picked we hit the per-city
  // endpoint (Trie + trigram + substring, already ranked BE-side). When no
  // city is picked we fall back to the cross-city endpoint that returns
  // {city_slug, city_name} alongside the place so we can auto-switch.
  const runPlaceQuery = useCallback((which, q) => {
    const ref = which === 'from' ? fromDebounceRef : toDebounceRef
    const setSug = which === 'from' ? setFromSuggestions : setToSuggestions
    const setHi  = which === 'from' ? setFromHighlight  : setToHighlight
    if (ref.current) clearTimeout(ref.current)
    ref.current = setTimeout(async () => {
      try {
        // Cross-city fallback vs per-city — driven by citySlug alone. The
        // FE always has a city selected today (default = bangalore), but
        // we keep the branch open so the "search all cities" mode can be
        // toggled in without a rewrite.
        const url = citySlug
          ? `${ENDPOINTS.CITY_GRAPHS_PLACES}/${citySlug}/places`
          : ENDPOINTS.CITY_GRAPHS_PLACES_ALL
        const res = await apiGet(url, { q, limit: 8 })
        setSug(res?.data?.items || [])
        setHi(0)
      } catch (e) {
        console.warn('places lookup failed', e.message)
        setSug([])
      }
    }, 200)
  }, [citySlug])

  function onPlaceInput(which, v) {
    if (which === 'from') { setFromQuery(v); setFromOpen(true) }
    else                  { setToQuery(v);   setToOpen(true) }
    if (!v || v.trim().length < 2) {
      if (which === 'from') setFromSuggestions([])
      else                  setToSuggestions([])
      return
    }
    runPlaceQuery(which, v.trim())
  }

  // Persist last 5 selections per input in localStorage. Keyed per city
  // so switching to Mumbai doesn't surface Bangalore locality suggestions.
  const recentsKey = (which) => `pathfinding.recents.${citySlug || 'all'}.${which}`

  const loadRecents = useCallback((which) => {
    try {
      const raw = localStorage.getItem(recentsKey(which))
      return raw ? JSON.parse(raw).slice(0, 5) : []
    } catch { return [] }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [citySlug])

  const persistRecent = (which, p) => {
    try {
      const key = recentsKey(which)
      const prev = loadRecents(which).filter(r => r.name !== p.name || r.lat !== p.lat)
      const next = [p, ...prev].slice(0, 5)
      localStorage.setItem(key, JSON.stringify(next))
      if (which === 'from') setFromRecents(next)
      else                  setToRecents(next)
    } catch { /* private mode etc. — silent */ }
  }

  // Hydrate the recents lists whenever the city changes.
  useEffect(() => {
    setFromRecents(loadRecents('from'))
    setToRecents(loadRecents('to'))
  }, [loadRecents])

  // Assign a suggestion → nearest graph node → source or destination pin.
  // If the suggestion carries a different `city_slug` (cross-city mode),
  // auto-switch cities first and defer the pin assignment until the new
  // graph is loaded.
  function onPickSuggestion(which, p) {
    // Auto-switch city if the suggestion belongs to a different metro.
    if (p.city_slug && p.city_slug !== citySlug) {
      const cityName = p.city_name || p.city_slug
      pendingPickRef.current = { which, p }
      notify.success(`Switched to ${cityName}`, { title: 'City auto-switch', key: 'city-auto-switch' })
      onPickCity(p.city_slug)
      // The pending pick fires from the effect below once the new graph
      // is installed. Keep the input filled so the user sees what they
      // picked; close the dropdown.
      if (which === 'from') { setFromQuery(p.name); setFromOpen(false) }
      else                  { setToQuery(p.name);   setToOpen(false) }
      persistRecent(which, p)
      return
    }
    const g = graphRef.current
    if (!g) return
    const id = nearestNode(g.nodes, p.lat, p.lng)
    if (id == null) return
    if (which === 'from') { setSrc(id); setFromQuery(p.name); setFromOpen(false); setFromSuggestions([]) }
    else                  { setDst(id); setToQuery(p.name);   setToOpen(false);   setToSuggestions([]) }
    persistRecent(which, p)
  }

  // Deferred pick — waits for the target city's graph to install, then
  // resolves the nearest node in the new graph and drops the pin.
  const pendingPickRef = useRef(null)
  useEffect(() => {
    if (status !== 'ready' || !pendingPickRef.current) return
    const { which, p } = pendingPickRef.current
    pendingPickRef.current = null
    const g = graphRef.current
    if (!g) return
    const id = nearestNode(g.nodes, p.lat, p.lng)
    if (id == null) return
    if (which === 'from') setSrc(id)
    else                  setDst(id)
  }, [status, citySlug])

  function swapFromTo() {
    setFromQuery(toQuery); setToQuery(fromQuery)
    const s = src, d = dst
    setSrc(d); setDst(s)
  }

  // ─── AI recommendations ─────────────────────────────────────────
  // Send the user's brief to the BE recommender, render the returned
  // cards. Each card's "Set as From" / "Set as To" then re-runs the
  // existing fuzzy places search against the AI-suggested name — that
  // way we still snap to a real graph node with real coordinates
  // instead of trusting a hallucinated lat/lng.
  async function runAiSuggest() {
    const q = aiQuery.trim()
    if (!q) {
      notify.info('Type a brief first — try "italian near Bandra"', { title: 'Empty', key: 'pf-ai-empty' })
      return
    }
    if (q.length < 3) {
      notify.info('A little more detail helps — try a full phrase', { title: 'Too short', key: 'pf-ai-short' })
      return
    }
    setAiLoading(true)
    setAiRecs([])
    setAiSources([])
    setAiWebSearchUsed(false)
    try {
      const cityName = currentCityLabel || citySlug || 'city'
      const res = await apiPost(ENDPOINTS.PATHFINDING_RECOMMEND, { city: cityName, query: q })
      const list    = res?.data?.recommendations || []
      const sources = Array.isArray(res?.data?.sources) ? res.data.sources : []
      const webUsed = !!res?.data?.used_web_search
      const backendMsg = res?.data?.message
      if (!list.length) {
        // BE now degrades to 200 + empty list with a helpful `message`
        // instead of 502'ing. Surface the BE's coaching text verbatim.
        notify.info(backendMsg || 'The recommender came back empty — try rephrasing.', { title: 'No matches', key: 'pf-ai-empty2' })
      }
      setAiRecs(list)
      setAiSources(sources)
      setAiWebSearchUsed(webUsed)
    } catch (e) {
      if (e?.status === 429) {
        notify.error('Too many requests — try again in a minute.', { title: 'Rate limited', key: 'pf-ai-429' })
      } else {
        notify.error(e?.message || 'AI recommender is unavailable right now.', { title: 'AI offline', key: 'pf-ai-err' })
      }
    } finally {
      setAiLoading(false)
    }
  }

  // Take a recommended place name, hit the per-city fuzzy /places
  // search, and pick the top match. Falls back to Nominatim geocoding
  // if nothing above a minimum score. Once a lat/lng is chosen, snap
  // to the nearest graph node and set src/dst.
  async function pickAiRec(rec, which) {
    if (!rec || !rec.name) return
    if (status !== 'ready') {
      notify.info('Graph still loading — try again in a moment.', { title: 'Not ready', key: 'pf-ai-notready' })
      return
    }
    const key = `${rec.name}_${which}`
    setAiPickBusy((s) => ({ ...s, [key]: true }))
    try {
      // 1) Try the per-city fuzzy match first.
      let picked = null
      try {
        const searchTerm = rec.area ? `${rec.name} ${rec.area}` : rec.name
        const url = `${ENDPOINTS.CITY_GRAPHS_PLACES}/${citySlug}/places`
        const r = await apiGet(url, { q: searchTerm, limit: 5 })
        const items = r?.data?.items || []
        // Prefer results whose area matches the recommendation's area.
        if (items.length) {
          const areaLc = (rec.area || '').toLowerCase()
          picked = items.find((it) => areaLc && (it.name || '').toLowerCase().includes(areaLc)) || items[0]
        }
      } catch { /* fall through to geocoder */ }

      // 2) Fallback — Nominatim geocode with the city name pinned so the
      //    result stays in-city. Uses the public endpoint at 1 rps.
      if (!picked) {
        try {
          const cityName = currentCityLabel || citySlug || ''
          const q = `${rec.name}${rec.area ? ', ' + rec.area : ''}${cityName ? ', ' + cityName : ''}, India`
          const nomUrl = new URL('https://nominatim.openstreetmap.org/search')
          nomUrl.searchParams.set('q', q)
          nomUrl.searchParams.set('format', 'json')
          nomUrl.searchParams.set('limit', '1')
          const nomRes = await fetch(nomUrl.toString(), {
            headers: { 'Accept-Language': 'en' },
          })
          if (nomRes.ok) {
            const arr = await nomRes.json()
            if (Array.isArray(arr) && arr.length) {
              const hit = arr[0]
              picked = {
                name: hit.display_name?.split(',')[0] || rec.name,
                lat: parseFloat(hit.lat),
                lng: parseFloat(hit.lon),
                kind: rec.kind || 'place',
              }
            }
          }
        } catch { /* silent — handled below */ }
      }

      if (!picked || picked.lat == null || picked.lng == null) {
        notify.error(`Couldn't find "${rec.name}" on the map — try the manual search.`,
          { title: 'Not found', key: 'pf-ai-miss' })
        return
      }

      const g = graphRef.current
      if (!g) return
      const id = nearestNodeInCity(g.nodes, picked.lat, picked.lng)
      if (id == null) {
        notify.error('No nearby graph node — try another pick.', { title: 'Off-graph', key: 'pf-ai-offgraph' })
        return
      }
      if (which === 'from') { setSrc(id); setFromQuery(rec.name); setFromOpen(false) }
      else                  { setDst(id); setToQuery(rec.name);   setToOpen(false)   }
      persistRecent(which, { name: rec.name, kind: picked.kind || rec.kind || 'place', lat: picked.lat, lng: picked.lng })
      notify.success(`${rec.name} pinned as ${which === 'from' ? 'start' : 'end'}.`,
        { title: 'Pinned', key: 'pf-ai-pinned' })
    } finally {
      setAiPickBusy((s) => {
        const next = { ...s }; delete next[key]; return next
      })
    }
  }

  // ─── Live location (browser geolocation) ────────────────────────
  // Cache the last-known position in sessionStorage so a second click
  // in the same tab session skips the permission prompt latency.
  const SESSION_GEO_KEY = 'pathfinding.geoloc'
  function cachedGeo() {
    try {
      const raw = sessionStorage.getItem(SESSION_GEO_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      // 10-minute freshness cap — a moving user shouldn't see stale coords.
      if (!parsed?.ts || Date.now() - parsed.ts > 10 * 60 * 1000) return null
      return parsed
    } catch { return null }
  }
  function persistGeo(latitude, longitude) {
    try {
      sessionStorage.setItem(SESSION_GEO_KEY, JSON.stringify({ latitude, longitude, ts: Date.now() }))
    } catch { /* private mode */ }
  }

  async function pinMyLocation(which) {
    if (status !== 'ready') {
      notify.info('Graph still loading — try again in a moment.', { title: 'Not ready', key: 'pf-geo-notready' })
      return
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      notify.error('Geolocation not supported in this browser.', { title: 'Unavailable', key: 'pf-geo-nosupp' })
      return
    }
    setGeoBusy((s) => ({ ...s, [which]: true }))

    // Try the session cache first — same-session repeats skip the prompt.
    const cached = cachedGeo()
    const apply = (latitude, longitude) => {
      const g = graphRef.current
      if (!g) { setGeoBusy((s) => ({ ...s, [which]: false })); return }
      const id = nearestNodeInCity(g.nodes, latitude, longitude)
      if (id == null) {
        notify.error(`You're outside the ${currentCityLabel || 'loaded'} road graph. Switch to your city first.`, { title: 'Off-graph', key: 'pf-geo-off' })
        setGeoBusy((s) => ({ ...s, [which]: false }))
        return
      }
      const label = 'My location'
      if (which === 'from') { setSrc(id); setFromQuery(label); setFromOpen(false) }
      else                  { setDst(id); setToQuery(label);   setToOpen(false)   }
      // Fit into view so the user sees where they landed.
      requestAnimationFrame(() => { try { fitToPins() } catch {} })
      setGeoBusy((s) => ({ ...s, [which]: false }))
      notify.success(`Location set as ${which === 'from' ? 'start' : 'end'}.`,
        { title: 'Pinned', key: 'pf-geo-ok' })
    }

    if (cached) {
      apply(cached.latitude, cached.longitude)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        persistGeo(latitude, longitude)
        apply(latitude, longitude)
      },
      (err) => {
        setGeoBusy((s) => ({ ...s, [which]: false }))
        if (err.code === err.PERMISSION_DENIED) {
          notify.error('Location permission required.', { title: 'Blocked', key: 'pf-geo-deny' })
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          notify.error('Position unavailable — try again outdoors.', { title: 'Unavailable', key: 'pf-geo-una' })
        } else if (err.code === err.TIMEOUT) {
          notify.error('Location timed out — try again.', { title: 'Timeout', key: 'pf-geo-to' })
        } else {
          notify.error('Location permission required.', { title: 'Blocked', key: 'pf-geo-deny2' })
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    )
  }

  // ─── Export helpers ─────────────────────────────────────────────
  // Open the computed src → dst in Google Maps' turn-by-turn directions
  // in a new tab. `?api=1` is the stable directions deep-link contract.
  function openInGoogleMaps() {
    const g = graphRef.current
    if (!g || src == null || dst == null) {
      notify.info('Set From and To first.', { title: 'Nothing to open', key: 'pf-gm-nopin' })
      return
    }
    const s = g.nodes.get(src), d = g.nodes.get(dst)
    if (!s || !d) return
    const url = `https://www.google.com/maps/dir/?api=1&origin=${s.lat},${s.lng}&destination=${d.lat},${d.lng}&travelmode=driving`
    try { window.open(url, '_blank', 'noopener,noreferrer') } catch {
      notify.error('Could not open a new tab — check your pop-up blocker.',
        { title: 'Blocked', key: 'pf-gm-blk' })
    }
  }

  // Download the current computed path as JSON — useful for testing,
  // for feeding into another routing tool, or for showing off on a blog.
  function exportPathAsJson() {
    const g = graphRef.current
    const path = pathRef.current
    if (!g || !path || !path.length) {
      notify.info('Run an algorithm first — no path to export.', { title: 'Nothing to export', key: 'pf-json-noop' })
      return
    }
    const s = g.nodes.get(src), d = g.nodes.get(dst)
    const coords = path
      .map((id) => g.nodes.get(id))
      .filter(Boolean)
      .map((n) => ({ lat: n.lat, lng: n.lng }))
    const doc = {
      start:      s ? { lat: s.lat, lng: s.lng } : null,
      end:        d ? { lat: d.lat, lng: d.lng } : null,
      path:       coords,
      distanceKm: Number(tele.pathKm?.toFixed?.(3) || 0),
      algorithm:  algo,
      city:       currentCityLabel || citySlug || null,
      exportedAt: new Date().toISOString(),
    }
    try {
      const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pathfinding_${citySlug || 'city'}_${algo}_${Date.now()}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
      notify.success('Path JSON downloaded.', { title: 'Exported', key: 'pf-json-ok' })
    } catch (e) {
      notify.error(e?.message || 'Export failed.', { title: 'Export failed', key: 'pf-json-err' })
    }
  }

  // Keyboard: ↑/↓ on the highlighted composer.
  function onComposerKeyDown(which, e) {
    const sug = which === 'from' ? fromSuggestions : toSuggestions
    const rec = which === 'from' ? fromRecents    : toRecents
    const list = sug.length ? sug : rec
    const hi   = which === 'from' ? fromHighlight  : toHighlight
    const setHi = which === 'from' ? setFromHighlight : setToHighlight
    const setOpen = which === 'from' ? setFromOpen : setToOpen

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      if (list.length) setHi((hi + 1) % list.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
      if (list.length) setHi((hi - 1 + list.length) % list.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (list.length) onPickSuggestion(which, list[hi] || list[0])
      else if (which === 'to' && src != null && dst != null) {
        // Enter on To with both pins set → kick off Run.
        setRunning(true)
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    } else if (e.key === 'Tab' && !e.shiftKey && which === 'from') {
      // From → To in one step. From there Tab goes on as usual, so the
      // keyboard is never caught between the two fields.
      e.preventDefault()
      document.getElementById('pf-composer-to')?.focus()
    }
  }

  // ── Clear paths ──
  // Wipes every algorithm overlay from the canvas + clears the results
  // table + resets the per-algo eye toggles. Keeps src/dst pins intact —
  // clearing paths only. Also fires on the `C` keyboard shortcut.
  const clearPaths = useCallback(() => {
    pathRef.current = null
    visitedSetRef.current = new Set()
    visitedListRef.current = []
    bidiSideRef.current = new Map()
    setComparisonRows([])
    setHidden({})
    setTele({ visited: 0, ms: 0, pathKm: 0, pathN: 0, done: false, found: false })
    setRunning(false)
    // Rebuild the generator so the next Play starts clean without erasing
    // the current start/end pins.
    const g = graphRef.current
    if (g && src != null && dst != null) {
      genRef.current = makeGenerator(algo, g, revAdjRef.current, src, dst)
    }
    requestFrame()
    notify.success('Paths cleared', { title: 'Cleared', key: 'pf-clear-paths' })
  }, [algo, src, dst])

  // Global keyboard shortcut: `C` fires clearPaths. Ignored while the
  // user is typing in an input / textarea / contenteditable.
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault()
        clearPaths()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [clearPaths])

  // Persist the Labels toggle across sessions.
  useEffect(() => {
    try { localStorage.setItem('pathfinding.showLabels', showLabels ? '1' : '0') } catch {}
  }, [showLabels])

  // Compute the current viewport bounds in lat/lng — reads from the
  // projection + transform, so a fresh call always reflects the latest
  // pan/zoom state. Returns null if the projection isn't ready yet.
  const computeViewportBounds = useCallback(() => {
    const proj = projRef.current
    const canvas = canvasRef.current
    if (!proj || !canvas) return null
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return null
    const tl = screenToLatLng(0, 0)
    const br = screenToLatLng(w, h)
    if (!tl || !br) return null
    return { south: br.lat, west: tl.lng, north: tl.lat, east: br.lng }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Fetch labels for the current viewport + zoom. Debounces internally
  // (200 ms) so pan/zoom bursts collapse into a single BE hit. Cancels
  // any prior in-flight request via AbortController so we never race
  // an older viewport onto the canvas.
  const requestLabels = useCallback((opts = {}) => {
    if (!showLabels) return
    if (status !== 'ready') return
    if (!citySlug) return

    const doFetch = async () => {
      const bounds = computeViewportBounds()
      const scale = transformRef.current.scale || 1
      // Density gate for mobile — dense POI clusters get illegible fast
      // on a 360px viewport, so we cap the fetch payload harder.
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 640
      const limit = isMobile ? 60 : 200
      const params = { zoom: Math.max(0.5, scale).toFixed(2), limit }
      if (bounds) {
        params.bounds = [
          bounds.south.toFixed(5),
          bounds.west.toFixed(5),
          bounds.north.toFixed(5),
          bounds.east.toFixed(5),
        ].join(',')
      }
      // Dedup — identical (slug + zoom-bucket + bounds-bucket) doesn't
      // re-hit the BE. Buckets are wide enough that tiny sub-pixel jitter
      // during idle animations doesn't churn.
      const key = `${citySlug}|${params.bounds || 'city'}|${Math.round(scale * 4)}`
      if (key === labelsFetchRef.current.key) return

      labelsFetchRef.current.token += 1
      const myToken = labelsFetchRef.current.token
      labelsFetchRef.current.key = key
      labelsFetchRef.current.slug = citySlug

      try {
        const url = `${ENDPOINTS.CITY_GRAPHS_LABELS}/${citySlug}/labels`
        const res = await apiGet(url, params)
        // Stale — user has since panned/zoomed further. Drop the response.
        if (myToken !== labelsFetchRef.current.token) return
        if (labelsFetchRef.current.slug !== citySlug) return
        setLabels(res?.data?.items || [])
      } catch (e) {
        if (myToken !== labelsFetchRef.current.token) return
        console.warn('labels fetch failed', e.message)
      }
    }

    if (opts.immediate) {
      if (labelsDebounceRef.current) clearTimeout(labelsDebounceRef.current)
      labelsDebounceRef.current = null
      doFetch()
      return
    }
    if (labelsDebounceRef.current) clearTimeout(labelsDebounceRef.current)
    labelsDebounceRef.current = setTimeout(() => {
      labelsDebounceRef.current = null
      doFetch()
    }, 200)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showLabels, status, citySlug, computeViewportBounds])

  // Warm-up: kick off a whole-city label bundle the moment the graph is
  // ready (bounds omitted → BE falls back to the catalog bbox). This lets
  // the very first paint after "ready" already carry labels without
  // waiting for the user to pan.
  useEffect(() => {
    if (!showLabels) {
      setLabels([])
      labelsFetchRef.current.key = ''   // else turning them back on is skipped as a repeat
      return
    }
    if (status !== 'ready') return
    requestLabels({ immediate: true })
  }, [showLabels, status, citySlug, requestLabels])

  // Debounced re-fetch on any pan/zoom transform change. `transform` is
  // a React state update, so this fires once per user gesture instead of
  // once per canvas frame.
  useEffect(() => {
    if (!showLabels) return
    if (status !== 'ready') return
    requestLabels()
    return () => {
      if (labelsDebounceRef.current) {
        clearTimeout(labelsDebounceRef.current)
        labelsDebounceRef.current = null
      }
    }
  }, [showLabels, status, transform, requestLabels])

  const info = ALGO_MAP.get(algo) || ALGOS[0]
  const infoMeta = ALGO_META[algo] || null

  // Filtered algo list — respects the active category chip. When the chip
  // is null (All), we show every algo. Memoized so the render loop stays
  // cheap.
  const filteredAlgos = useMemo(() => {
    if (!selectedCategory) return ALGOS
    const set = new Set(CATEGORY_MEMBERS[selectedCategory] || [])
    return ALGOS.filter((a) => set.has(a.key))
  }, [selectedCategory])

  // Handler: clicking a category chip.
  //   • If the chip is already active, deactivate (show All).
  //   • Else, filter + auto-select the top-priority algo in that category.
  //   • Clears any "Auto pick" reason since the user explicitly picked.
  const handleCategoryClick = useCallback((catKey) => {
    if (selectedCategory === catKey) {
      setSelectedCategory(null)
      setAutoPickReason('')
      return
    }
    setSelectedCategory(catKey)
    setAutoPickReason('')
    const cat = CATEGORIES.find((c) => c.key === catKey)
    if (!cat) return
    const members = CATEGORY_MEMBERS[catKey] || []
    if (members.length === 0) return
    // Pick the highest-priority algo that IS a member.
    const pick = cat.priority.find((k) => members.includes(k)) || members[0]
    setAlgo(pick)
  }, [selectedCategory])

  // Handler: "Auto pick" button — reads straight-line distance from
  // src/dst, calls the heuristic, sets the algo + a visible reason chip.
  const handleAutoPick = useCallback(() => {
    const g = graphRef.current
    if (!g || src == null || dst == null) {
      notify.info('Place a start + end first.', { title: 'Auto pick needs both pins', key: 'pf-autopick-noop' })
      return
    }
    const s = g.nodes.get(src), d = g.nodes.get(dst)
    if (!s || !d) return
    const straightKm = haversine(s, d) / 1000
    const { key, reason } = autoPickAlgo(straightKm)
    setAlgo(key)
    setAutoPickReason(reason)
    // Reset the category filter so the picked algo is visible in the
    // segmented row (avoids a hidden-selection footgun).
    setSelectedCategory(null)
  }, [src, dst])

  // antd <Select> grouped options: [{ label: state, options: [{label, value}] }, …].
  // Sorted alphabetically by state name; cities within a state also
  // sorted alphabetically so the picker is predictable regardless of
  // BE catalogue order. The whole memo also produces a flat lookup for
  // the currently-loaded city so the "loaded" pill above the map can
  // render the state name without a second Map lookup.
  const { cityOptions, currentCityLabel, currentCityState, citiesCount } = useMemo(() => {
    const list = cities || []
    const byState = new Map()
    for (const c of list) {
      const st = c.state || 'Other'
      if (!byState.has(st)) byState.set(st, [])
      byState.get(st).push(c)
    }
    const groups = [...byState.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([state, items]) => ({
        label: state,
        options: items
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((c) => ({ label: c.name, value: c.slug, state })),
      }))
    const current = list.find((c) => c.slug === citySlug)
    return {
      cityOptions: groups,
      currentCityLabel: current?.name || null,
      currentCityState: current?.state || null,
      citiesCount: list.length,
    }
  }, [cities, citySlug])

  // ─── Render ────────────────────────────────────────────────
  const ready = status === 'ready'
  const noPins = src == null || dst == null
  const cityName = cityMeta?.name || currentCityLabel || 'the city'
  const start = () => { if (tele.done) resetRun(); setRunning(true) }
  const closeAi = () => { setAiOpen(false); setAiRecs([]); setAiSources([]); setAiWebSearchUsed(false) }
  const clampSpeed = (v) => setSpeed(Math.max(1, Math.min(500, Math.round(Number(v) || 1))))
  const hasRoute = tele.done && tele.found && tele.pathKm > 0
  const locate = (which) => (
    <Button
      variant='subtle'
      onClick={() => pinMyLocation(which)}
      disabled={!ready || geoBusy[which]}
      loading={geoBusy[which]}
      icon={<AimOutlined />}
      className='!h-[48px] !w-[48px] shrink-0'
      title='Use where I am'
      aria-label={which === 'from' ? 'Start where I am' : 'End where I am'}
    />
  )

  return (
    <div className='bench relative min-h-screen overflow-x-clip bg-bg pb-24 text-ink-1 page-top' style={{ fontVariantNumeric: 'tabular-nums' }}>
      <div className='mx-auto grid max-w-[1520px] grid-cols-1 gap-x-8 gap-y-6 px-4 sm:px-6 lg:grid-cols-[minmax(340px,430px)_minmax(0,1fr)]'>
        <header>
          <SplitHeading as='h1' className='text-4xl font-semibold leading-[1.02] tracking-tight text-ink-1 xl:text-[2.75rem]'>
            {`${inWords(ALGOS.length)} algorithms, *one city map*`}
          </SplitHeading>
          <p className='mt-4 max-w-md text-body text-ink-2'>
            Real streets of {citiesCount || 150} cities. Every street that lights up is one the search had to look at.
          </p>
          <Button
            variant='bare'
            onClick={() => setPaletteOpen(true)}
            disabled={status === 'catalog' || !cityOptions.length}
            title='Change the city (P)'
            className='group mt-6 flex min-h-[64px] w-full items-center gap-4 rounded-2xl bg-surface-1 px-4 text-left shadow-[inset_0_0_0_1px_var(--line)] transition-shadow hover:shadow-[inset_0_0_0_1px_var(--accent)] disabled:opacity-50'
          >
            <GlobalOutlined className='text-xl text-accent' />
            <span className='min-w-0 flex-1'>
              <span key={citySlug} className='mo-rise block truncate text-h3 font-semibold'>{currentCityLabel || 'Pick a city'}</span>
              {currentCityState && <span className='block truncate text-sm text-ink-2'>{currentCityState}</span>}
            </span>
            <span className='text-sm font-medium text-ink-2 transition-colors group-hover:text-ink-1'>Change</span>
          </Button>
        </header>

        {/* ── The map ── */}
        <div className='lg:col-start-2 lg:row-span-2 lg:row-start-1'>
          <div
            ref={canvasWrapRef}
            className={`pf-canvas-wrap relative -mx-4 h-[72svh] min-h-[460px] overflow-hidden bg-bg sm:mx-0 sm:rounded-3xl sm:shadow-[inset_0_0_0_1px_var(--line),0_40px_90px_-50px_rgb(0_0_0/0.8)] lg:sticky lg:top-24 lg:h-[calc(100svh-7.5rem)] ${isFullscreen ? 'pf-canvas-fs' : ''}`}
          >
            <AnimatePresence>
              {!ready && (
                <motion.div
                  key='pf-load-overlay'
                  initial={REDUCE_MOTION ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={REDUCE_MOTION ? { opacity: 0 } : { opacity: 0, transition: { duration: 0.4 } }}
                  className='absolute inset-0 z-30 flex flex-col items-center justify-center gap-5 bg-bg/70 px-6 text-center'
                >
                  {status === 'error' ? (
                    <>
                      <p className='text-h3 font-semibold'>The map of {cityName} did not load</p>
                      <p className='max-w-sm text-sm text-ink-2'>{errMsg}</p>
                      <Button className='!min-h-[48px]' onClick={() => (cities.length ? loadCity(citySlug) : setAttempt((n) => n + 1))}>Try again</Button>
                    </>
                  ) : (
                    <>
                      <LuxeLoader variant='city' size='md' label={status === 'fetching' ? `Loading the streets of ${currentCityLabel || cityName}` : 'Loading the list of cities'} />
                      {status === 'fetching' && <ProgressStages stage={loadStage} />}
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            <canvas
              ref={canvasRef}
              role='img'
              aria-label={`Road map of ${cityName}`}
              onMouseDown={onCanvasMouseDown}
              onMouseMove={onCanvasMouseMove}
              onMouseUp={onCanvasMouseUp}
              onMouseLeave={() => (dragRef.current.active = false)}
              data-lenis-prevent
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              style={{
                display: 'block', width: '100%', height: '100%',
                cursor: dragRef.current.active ? 'grabbing' : 'crosshair',
                touchAction: 'none',
              }}
            />
            <GestureHint
              id='city-map' of={canvasRef} steps={['tap', 'drag', 'zoom']} over
              className='!bottom-[190px] sm:!bottom-[150px]'
              say='Click the map to place the start and the end. Drag to move it, scroll to zoom.'
              sayTouch='Tap the map to place the start and the end. Drag to move it, pinch to zoom.'
              ready={ready}
              act={mapNudge}
            />
            {/* Rings around both pins while the search runs, placed over the
                canvas so the map isn't drawn again for them. */}
            {running && !tele.done && !REDUCE_MOTION && (() => {
              const g = graphRef.current
              const proj = projRef.current
              if (!g || !proj) return null
              const { baseXOf, baseYOf } = proj
              const { tx, ty, scale } = transform
              const pinPos = (id) => {
                if (id == null) return null
                const n = g.nodes.get(id)
                if (!n) return null
                return { x: baseXOf(n.lng) * scale + tx, y: baseYOf(n.lat) * scale + ty }
              }
              const srcP = pinPos(src)
              const dstP = pinPos(dst)
              return (
                <div className='absolute inset-0 pointer-events-none overflow-hidden'>
                  {srcP && <PulseRing x={srcP.x} y={srcP.y} color='var(--cat-game)' />}
                  {dstP && <PulseRing x={dstP.x} y={dstP.y} color='var(--rose)' />}
                </div>
              )
            })()}

            {/* What the next tap on the map places */}
            <div role='group' aria-label='The next tap places' className='glass-surface absolute left-3 top-3 z-20 flex rounded-2xl p-1'>
              {[['src', 'Start', 'var(--cat-game)'], ['dst', 'End', 'var(--rose)']].map(([key, name, hue]) => (
                <Button
                  key={key}
                  variant='bare'
                  aria-pressed={placeMode === key}
                  onClick={() => setPlaceMode(key)}
                  title={`The next tap on the map places the ${name.toLowerCase()}`}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors ${placeMode === key ? 'bg-ink-1/10 text-ink-1' : 'text-ink-2 hover:text-ink-1'}`}
                >
                  <span className='h-2.5 w-2.5 rounded-full' style={{ background: hue }} />{name}
                </Button>
              ))}
            </div>

            <div role='group' aria-label='Map view' className='glass-surface absolute right-3 top-3 z-20 flex rounded-2xl p-1'>
              <MapButton label={showLabels ? 'Hide place names' : 'Show place names'} aria-pressed={showLabels} on={showLabels} onClick={() => setShowLabels((v) => !v)}>
                {showLabels ? <TagFilled /> : <TagOutlined />}
              </MapButton>
              <MapButton label='Show both pins' disabled={src == null && dst == null} onClick={() => fitToPins()}><AimOutlined /></MapButton>
              <MapButton label={`Whole city, now at ${transform.scale.toFixed(1)} times`} onClick={resetView}><ExpandOutlined /></MapButton>
              <MapButton label={isFullscreen ? 'Leave full screen (F)' : 'Full screen (F)'} onClick={toggleFullscreen}>
                {isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
              </MapButton>
            </div>

            {/* Everything that drives the search, in one place */}
            <div className='absolute inset-x-3 bottom-3 z-20 mx-auto max-w-[820px]'>
              {tele.visited > 0 && (
                <p className='glass-surface mb-2 flex w-fit flex-wrap items-baseline gap-x-4 rounded-2xl px-4 py-2 text-sm text-ink-2' aria-live='off'>
                  {hasRoute && <span className='text-base font-semibold text-ink-1'>{tele.pathKm.toFixed(2)} km</span>}
                  <span><span className='font-semibold text-ink-1'>{tele.visited.toLocaleString()}</span> crossings searched</span>
                  <span>{(tele.ms / 1000).toFixed(1)} s</span>
                </p>
              )}
              <div className='glass-surface flex flex-wrap items-center gap-2 rounded-2xl p-2'>
                {running ? (
                  <Button className='!min-h-[48px] !min-w-[116px]' icon={<PauseOutlined />} onClick={() => setRunning(false)}>Pause</Button>
                ) : (
                  <Button
                    variant='primary'
                    className='!min-h-[48px] !min-w-[116px]'
                    icon={<CaretRightFilled />}
                    onClick={start}
                    disabled={!ready || noPins}
                    title={noPins ? 'Place a start and an end first' : undefined}
                  >
                    {tele.done ? 'Run again' : tele.visited ? 'Go on' : 'Run'}
                  </Button>
                )}
                <Select
                  value={algo}
                  onChange={(key) => { setAlgo(key); setAutoPickReason('') }}
                  aria-label='Algorithm'
                  className='!h-[48px] min-w-[150px] flex-1 sm:flex-none sm:basis-[180px]'
                  placement='topLeft'
                  listHeight={300}
                  getPopupContainer={() => canvasWrapRef.current || document.body}
                  popupRender={(menu) => <div data-lenis-prevent>{menu}</div>}
                  options={ALGOS.map((a) => ({
                    value: a.key,
                    label: <span className='flex items-center gap-2'><span className='h-2.5 w-2.5 shrink-0 rounded-full' style={{ background: a.color }} />{a.name}</span>,
                  }))}
                />
                <div className='flex min-w-[210px] flex-1 items-center gap-1 pl-2'>
                  <span className='text-sm text-ink-2'>Speed</span>
                  <Slider className='flex-1' min={1} max={500} value={speed} onChange={setSpeed} tooltip={{ open: false }} ariaLabelForHandle='Crossings per frame' />
                  <InputNumber min={1} max={500} value={speed} controls={false} onChange={(v) => v != null && clampSpeed(v)} aria-label='Crossings per frame, as a number' className='!w-[58px]' />
                </div>
                <div className='flex'>
                  <MapButton label='Two new places' disabled={!ready} onClick={randomize}><RetweetOutlined /></MapButton>
                  <MapButton label='Clear the map (C)' disabled={!ready} onClick={clearPaths}><ClearOutlined /></MapButton>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── The column beside it ── */}
        <div className='min-w-0 space-y-12'>
          <section aria-label='Route'>
            <div className='flex items-stretch gap-1'>
              <div className='min-w-0 flex-1 space-y-2'>
                <div className='flex gap-1'>
                  <ComposerRow
                    id='pf-composer-from'
                    which='from'
                    hue='var(--cat-game)'
                    placeholder='From a place or area'
                    value={fromQuery}
                    onChange={(v) => onPlaceInput('from', v)}
                    onFocus={() => setFromOpen(true)}
                    onBlur={() => setTimeout(() => setFromOpen(false), 120)}
                    onKeyDown={(e) => onComposerKeyDown('from', e)}
                    open={fromOpen}
                    suggestions={fromSuggestions}
                    recents={fromRecents}
                    highlight={fromHighlight}
                    setHighlight={setFromHighlight}
                    onPick={(p) => onPickSuggestion('from', p)}
                    query={fromQuery}
                    srcNodeLatLng={null}
                    disabled={!ready}
                  />
                  {locate('from')}
                </div>
                <div className='flex gap-1'>
                  <ComposerRow
                    id='pf-composer-to'
                    which='to'
                    hue='var(--rose)'
                    placeholder='To a place or area'
                    value={toQuery}
                    onChange={(v) => onPlaceInput('to', v)}
                    onFocus={() => setToOpen(true)}
                    onBlur={() => setTimeout(() => setToOpen(false), 120)}
                    onKeyDown={(e) => onComposerKeyDown('to', e)}
                    open={toOpen}
                    suggestions={toSuggestions}
                    recents={toRecents}
                    highlight={toHighlight}
                    setHighlight={setToHighlight}
                    onPick={(p) => onPickSuggestion('to', p)}
                    query={toQuery}
                    srcNodeLatLng={(src != null && graphRef.current?.nodes.get(src)) || null}
                    disabled={!ready}
                  />
                  {locate('to')}
                </div>
              </div>
              <Button
                variant='subtle'
                icon={<SwapOutlined rotate={90} />}
                onClick={swapFromTo}
                disabled={!ready || (src == null && dst == null)}
                className='!h-auto !w-[44px] shrink-0'
                title='Swap start and end'
                aria-label='Swap start and end'
              />
            </div>

            <Button className='mt-3 !min-h-[44px]' icon={<BulbOutlined />} onClick={() => (aiOpen ? closeAi() : setAiOpen(true))} disabled={!ready} aria-expanded={aiOpen}>
              Ask AI where to go
            </Button>

            <AnimatePresence>
              {aiOpen && (
                <motion.div
                  key='pf-ai'
                  initial={REDUCE_MOTION ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={REDUCE_MOTION ? { opacity: 0 } : { opacity: 0, y: -6, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.24 }}
                  className='mt-3 rounded-3xl bg-surface-1 p-4'
                >
                  <div className='mb-2 flex items-center justify-between gap-2'>
                    <label htmlFor='pf-ai-query' className='text-sm font-medium'>What are you looking for?</label>
                    <MapButton label='Close' onClick={closeAi}><CloseOutlined /></MapButton>
                  </div>
                  <Input.TextArea
                    id='pf-ai-query'
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' && (e.metaKey || e.ctrlKey))
                          || (e.key === 'Enter' && !e.shiftKey)) {
                        e.preventDefault()
                        if (!aiLoading) runAiSuggest()
                      }
                    }}
                    autoSize={{ minRows: 2, maxRows: 4 }}
                    placeholder={`Good Italian food near ${currentCityLabel || 'Bandra'}`}
                    disabled={aiLoading}
                    maxLength={300}
                  />
                  <Button variant='secondary' className='mt-2 !min-h-[44px]' onClick={runAiSuggest} loading={aiLoading} icon={<ThunderboltFilled />}>
                    {aiLoading ? 'Searching the web' : 'Suggest places'}
                  </Button>

                  {aiRecs.length > 0 && (
                    <>
                      <p className='mt-5 flex items-center gap-2 text-sm text-ink-2'>
                        {aiWebSearchUsed ? <GlobalOutlined /> : <HistoryOutlined />}
                        {aiWebSearchUsed ? 'Checked against a web search' : 'From the model’s memory, so it may be out of date'}
                      </p>
                      <ul className='mt-1 divide-y divide-line'>
                        {aiRecs.map((r, i) => (
                          <li key={`${r.name}-${i}`} className='py-4'>
                            <div className='flex items-start gap-3'>
                              <PlaceIcon kind={r.kind} className='mt-1 text-lg' style={{ color: kindColor(r.kind) }} />
                              <div className='min-w-0 flex-1'>
                                <p className='font-semibold'>
                                  {r.url
                                    ? <a href={r.url} target='_blank' rel='noopener noreferrer' className='underline decoration-line-strong underline-offset-4 hover:decoration-accent'>{r.name} <ExportOutlined className='text-xs' /></a>
                                    : r.name}
                                </p>
                                <p className='text-sm text-ink-2'>
                                  {[String(r.kind || 'place').replace(/_/g, ' '), r.area, typeof r.walking_minutes === 'number' && `${r.walking_minutes} min walk`, r.price].filter(Boolean).join(', ')}
                                  {typeof r.rating === 'number' && <span title={`${r.rating.toFixed(1)} out of 5`}> <StarFilled className='text-accent' /> {r.rating.toFixed(1)}</span>}
                                </p>
                                {r.reason && <p className='mt-1 text-sm text-ink-2'>{r.reason}</p>}
                                <div className='mt-2 flex gap-2'>
                                  <Button className='!min-h-[44px]' onClick={() => pickAiRec(r, 'from')} loading={!!aiPickBusy[`${r.name}_from`]}>Start here</Button>
                                  <Button className='!min-h-[44px]' onClick={() => pickAiRec(r, 'to')} loading={!!aiPickBusy[`${r.name}_to`]}>Go here</Button>
                                </div>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}

                  {aiSources.length > 0 && (
                    <div className='border-t border-line pt-3'>
                      <p className='text-sm font-medium'>Read for this</p>
                      <div className='mt-1 flex flex-wrap gap-x-4'>
                        {aiSources.map((url, i) => {
                          let host = ''
                          try { host = new URL(url).hostname.replace(/^www\./, '') } catch { host = url }
                          return (
                            <a key={`${url}-${i}`} href={url} target='_blank' rel='noopener noreferrer' title={url} className='inline-flex min-h-[36px] max-w-full items-center gap-2 text-sm text-ink-2 hover:text-ink-1'>
                              <img
                                src={`https://www.google.com/s2/favicons?domain=${host}&sz=32`}
                                alt='' width={14} height={14} loading='lazy' className='shrink-0 rounded-sm'
                                onError={(e) => { e.currentTarget.style.display = 'none' }}
                              />
                              <span className='truncate'>{host}</span>
                            </a>
                          )
                        })}
                      </div>
                    </div>
                  )}
                  <p className='mt-3 text-sm text-ink-2'>Each name is looked up on the map before a pin is set.</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* What came out */}
            <div className='mt-8 min-h-[148px]'>
              {hasRoute ? (
                <div className='mo-rise'>
                  <p className='text-5xl font-semibold tracking-tight'><Roll value={tele.pathKm.toFixed(2)} /> <span className='text-h3 text-ink-2'>km</span></p>
                  <p className='mt-2 text-body text-ink-2'>
                    About <Roll value={tele.minutes || estimateDriveMinutes(tele.pathKm)} /> minutes by car, with <Roll value={tele.turns || 0} /> turns over <Roll value={tele.pathN.toLocaleString()} /> crossings.
                    {altPaths.length > 0 && <> The dashed {altPaths.length === 1 ? 'line is another way' : `lines are ${altPaths.length} other ways`}.</>}
                  </p>
                  <div className='mt-4 flex flex-wrap gap-2'>
                    <Button className='!min-h-[44px]' icon={<CompassOutlined />} onClick={openInGoogleMaps}>Open in Google Maps</Button>
                    <Button className='!min-h-[44px]' icon={<DownloadOutlined />} onClick={exportPathAsJson} title='Every coordinate along the way'>JSON</Button>
                  </div>
                </div>
              ) : tele.done ? (
                <div className='mo-rise'>
                  <p className='text-h3 font-semibold'>{info.name} found no way between the two pins.</p>
                  <p className='mt-2 text-body text-ink-2'>One of them may stand on a road that is cut off from the rest.</p>
                  <Button className='mt-4 !min-h-[44px]' icon={<RetweetOutlined />} onClick={randomize}>Two new places</Button>
                </div>
              ) : (
                <>
                  <p className='text-5xl font-semibold tracking-tight'>{tele.visited.toLocaleString()}</p>
                  <p className='mt-2 text-body text-ink-2'>{running ? 'crossings searched so far, and counting.' : tele.visited ? 'crossings searched before the pause.' : 'crossings searched. Press Run on the map.'}</p>
                </>
              )}
            </div>
          </section>

          {/* ── Which search ── */}
          <section aria-labelledby='pf-ways'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <h2 id='pf-ways' className='text-h2 font-semibold'>Ways to <span className='serif-accent text-grad'>search</span></h2>
              <Button variant='subtle' className='!min-h-[44px]' icon={<BulbOutlined />} onClick={handleAutoPick} disabled={!ready || noPins} title='Chosen by the distance between the pins'>Pick for me</Button>
            </div>
            <CategoryRail
              small
              marks={false}
              label='Kind of algorithm'
              unit={['algorithm', 'algorithms']}
              value={selectedCategory || 'all'}
              onChange={(key) => {
                if (key !== 'all') { handleCategoryClick(key); return }
                setSelectedCategory(null)
                setAutoPickReason('')
              }}
              options={[
                { key: 'all', label: 'All', count: ALGOS.length },
                ...CATEGORIES.map((cat) => ({ key: cat.key, label: cat.label, title: cat.hint, count: CATEGORY_MEMBERS[cat.key]?.length || 0 })),
              ]}
              className='mt-3'
            />
            {autoPickReason && (
              <div className='mo-rise mt-3 flex items-center gap-2 text-sm'>
                <BulbOutlined className='text-accent' />
                <span className='flex-1'>{autoPickReason}</span>
                <MapButton label='Close' onClick={() => setAutoPickReason('')}><CloseOutlined /></MapButton>
              </div>
            )}
            <Arrive watch={filteredAlgos.map((a) => a.key).join()}>
              <div data-mo-tabs className='mt-3 grid grid-cols-2 gap-2 min-[420px]:grid-cols-3'>
                {filteredAlgos.map((a) => (
                  <Button
                    key={a.key}
                    variant='bare'
                    aria-pressed={algo === a.key}
                    onClick={() => { setAlgo(a.key); setAutoPickReason('') }}
                    className={`overflow-hidden rounded-2xl bg-surface-1 text-left transition-shadow ${algo === a.key ? 'shadow-[inset_0_0_0_2px_var(--accent)]' : 'shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--ink-3)]'}`}
                  >
                    <SearchPicture algo={a.key} makeGenerator={makeGenerator} routeOf={routeOf} replay={algo === a.key} className='aspect-[16/10] p-1' />
                    <span className='flex min-h-[40px] items-center px-3 pb-2 text-sm font-medium leading-tight'>{a.name}</span>
                  </Button>
                ))}
              </div>
            </Arrive>
            <p key={algo} className='mo-rise mt-4 min-h-[72px] text-body text-ink-2'>
              <span className='font-semibold text-ink-1'>{info.name}.</span> {infoMeta?.tagline} <span className='whitespace-nowrap font-mono text-sm'>{info.tc}</span>
            </p>
          </section>

          {/* ── All of them ── */}
          <section aria-labelledby='pf-race'>
            <h2 id='pf-race' className='text-h2 font-semibold'>Race all <span className='serif-accent text-grad'>twelve</span></h2>
            <p className='mt-2 text-body text-ink-2'>Same pins, at full speed, one after the other. Each way found is drawn in its own colour.</p>
            <p id='pf-limit' className='mt-4 text-sm font-medium'>Give up on one after</p>
            <Segmented
              block
              size='large'
              aria-labelledby='pf-limit'
              className='mt-2'
              value={algoTimeoutMs}
              onChange={setAlgoTimeoutMs}
              disabled={runAllBusy}
              options={[{ value: 5000, label: '5 s' }, { value: 10000, label: '10 s' }, { value: 30000, label: '30 s' }, { value: 60000, label: '60 s' }, { value: 0, label: 'Never' }]}
            />
            {runAllBusy ? (
              <Button variant='danger' className='mt-3 !min-h-[48px]' block onClick={stopRunAll} icon={<StopFilled />}>Stop the race</Button>
            ) : (
              <Button className='mt-3 !min-h-[48px]' block onClick={runAll} disabled={!ready || noPins} icon={<ThunderboltFilled />}>Start the race</Button>
            )}
            {batchProgress && (
              <div className='mo-unfold mt-3'>
                <div className='flex justify-between gap-3 text-sm text-ink-2'>
                  <span><span className='font-medium text-ink-1'>{batchProgress.currentName || 'Starting'}</span>, {batchProgress.current + 1} of {batchProgress.total}</span>
                  <span>{batchProgress.elapsedSec} s</span>
                </div>
                <Progress
                  percent={Math.round((batchProgress.current / batchProgress.total) * 100)}
                  showInfo={false}
                  strokeColor={{ '0%': 'var(--accent)', '100%': 'var(--rose)' }}
                  railColor='rgb(var(--ink-1-c) / 0.1)'
                />
              </div>
            )}

            {sortedRows.length > 0 && (
              <div className='mt-6'>
                <div className='flex items-center gap-1'>
                  <span className='text-sm text-ink-2'>Sorted by</span>
                  <Select
                    variant='borderless'
                    className='!h-[44px] min-w-[150px]'
                    aria-label='Sort by'
                    value={sortKey}
                    onChange={toggleSort}
                    options={[['ms', 'time'], ['pathKm', 'length'], ['visited', 'crossings searched'], ['edgesRelaxed', 'streets compared'], ['iterations', 'steps'], ['ratio', 'how close to the best']].map(([value, label]) => ({ value, label }))}
                  />
                  <MapButton label={sortDir === 'asc' ? 'Smallest first' : 'Largest first'} onClick={() => toggleSort(sortKey)}>
                    {sortDir === 'asc' ? <SortAscendingOutlined /> : <SortDescendingOutlined />}
                  </MapButton>
                </div>
                <Arrive how='row' watch={sortedRows.map((r) => r.key).join()}>
                  <ul className='divide-y divide-line'>
                    {sortedRows.map((r) => {
                      const off = !!hidden[r.key]
                      return (
                        <li key={r.key} className='flex items-center gap-2 py-2'>
                          <MapButton label={off ? `Show the way ${r.name} found` : `Hide the way ${r.name} found`} aria-pressed={!off} onClick={() => setHidden((h) => ({ ...h, [r.key]: !h[r.key] }))}>
                            {off ? <EyeInvisibleOutlined /> : <EyeOutlined style={{ color: r.color }} />}
                          </MapButton>
                          <div className={`min-w-0 flex-1 ${off ? 'opacity-60' : ''}`}>
                            <div className='flex items-baseline justify-between gap-2'>
                              <span className='font-medium'>{r.name}</span>
                              <span className='shrink-0 text-sm'><Verdict row={r} /></span>
                            </div>
                            <p className='text-sm text-ink-2'>
                              {r.found && <><span className='text-ink-1'>{r.pathKm.toFixed(2)} km</span> in </>}<span className='text-ink-1'>{r.ms.toFixed(0)} ms</span>, {r.visited.toLocaleString()} crossings, {r.edgesRelaxed?.toLocaleString?.() ?? 'no'} streets, {r.iterations.toLocaleString()} steps
                            </p>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </Arrive>
              </div>
            )}
          </section>

          {cityMeta && (
            <p className='border-t border-line pt-5 text-sm text-ink-2'>
              {cityMeta.name} has <Roll quiet value={cityMeta.node_count?.toLocaleString?.() ?? '0'} /> crossings and <Roll quiet value={cityMeta.edge_count?.toLocaleString?.() ?? '0'} /> street pieces
              {cityMeta.kb ? ` in ${cityMeta.kb.toLocaleString()} KB` : ''}{cityMeta.center ? `, centred on ${cityMeta.center.lat.toFixed(4)}° N, ${cityMeta.center.lng.toFixed(4)}° E` : ''}.
              {cityMeta.fetched_at ? ` Taken from OpenStreetMap on ${new Date(cityMeta.fetched_at).toLocaleDateString()}.` : ' Data from OpenStreetMap.'}
            </p>
          )}
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        cities={cities}
        recentCities={recentCities}
        currentSlug={citySlug}
        onPick={(slug) => {
          onPickCity(slug)
          setPaletteOpen(false)
        }}
      />

      {/* The map fills the screen when the browser makes it full screen. */}
      <style>{`
        .pf-canvas-wrap:fullscreen,
        .pf-canvas-wrap:-webkit-full-screen {
          width: 100vw !important;
          height: 100vh !important;
          max-width: none !important;
          max-height: none !important;
          margin: 0 !important;
          background: var(--bg) !important;
          border-radius: 0 !important;
        }
        .pf-canvas-wrap:fullscreen canvas,
        .pf-canvas-wrap:-webkit-full-screen canvas {
          width: 100vw !important;
          height: 100vh !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .pf-canvas-wrap * { transition: none !important; animation: none !important; }
        }
      `}</style>
    </div>
  )
}

// A square icon button on the map and in the lists.
function MapButton({ label, on, children, ...rest }) {
  return (
    <Button
      variant='bare'
      title={label}
      aria-label={label}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-base transition-colors hover:bg-ink-1/10 hover:text-ink-1 disabled:opacity-40 ${on ? 'text-accent' : 'text-ink-2'}`}
      {...rest}
    >
      {children}
    </Button>
  )
}

// Absolute-positioned pulsing ring — sits over the canvas at (x, y) and
// emits an outward wave every ~1.4s. Uses framer-motion for the
// keyframe animation; the two nested rings phase-offset so there's
// always one starting as the other fades.
function PulseRing({ x, y, color }) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)' }}>
      {[0, 0.7].map((delay, i) => (
        <motion.span
          key={i}
          initial={{ scale: 0.4, opacity: 0.6 }}
          animate={{ scale: 3, opacity: 0 }}
          transition={{ duration: 1.4, ease: 'easeOut', repeat: Infinity, delay }}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 24,
            height: 24,
            marginLeft: -12,
            marginTop: -12,
            borderRadius: '50%',
            border: `2px solid ${color}`,
            pointerEvents: 'none',
          }}
        />
      ))}
    </div>
  )
}

// How a finished racer did, in words and in one colour.
function Verdict({ row: r }) {
  const [text, hue] = r.stopped || r.verdict === 'stopped' ? ['stopped', 'var(--ink-3)']
    : r.timedOut ? ['ran out of time', 'var(--ink-3)']
      : r.verdict === 'optimal' ? ['shortest way', 'var(--cat-game)']
        : r.verdict === 'failed' ? ['no way found', 'var(--rose)']
          : [r.ratio ? `${((1 / r.ratio - 1) * 100).toFixed(1)}% longer` : 'longer', r.verdict === 'near-optimal' ? 'var(--accent)' : 'var(--rose)']
  return <span className='inline-flex items-center gap-1.5'><span className='h-2 w-2 rounded-full' style={{ background: hue }} />{text}</span>
}

// ─── One end of the route ──────────────────────────────────────
// A text field with a list of places under it. The list is portalled to the
// body, because the map's stacking context would cover it otherwise, and it
// follows its field on scroll and resize.
function ComposerRow({
  id, which, hue, placeholder, value, onChange, onFocus, onBlur,
  onKeyDown, open, suggestions, recents, highlight, setHighlight,
  onPick, query, srcNodeLatLng, disabled,
}) {
  const showRecents = !value && open && recents.length > 0
  const list = showRecents ? recents : suggestions
  const showList = open && list.length > 0

  const inputWrapRef = useRef(null)
  const [rect, setRect] = useState(null)

  useLayoutEffect(() => {
    if (!showList) return
    const measure = () => {
      const el = inputWrapRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      setRect({ left: r.left, top: r.bottom + 6, width: r.width })
    }
    measure()
    window.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', measure, true)
      window.removeEventListener('resize', measure)
    }
  }, [showList, list.length])

  return (
    <div className='relative min-w-0 flex-1' ref={inputWrapRef}>
      <Input
        id={id}
        allowClear
        aria-label={placeholder}
        placeholder={placeholder}
        prefix={<span className='mr-2 h-3 w-3 rounded-full' style={{ background: hue, boxShadow: `0 0 0 4px color-mix(in srgb, ${hue} 25%, transparent)` }} />}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        disabled={disabled}
        className='!h-[48px] !rounded-xl !px-4 !text-base'
      />
      {showList && rect && typeof document !== 'undefined' && createPortal(
        <div
          data-lenis-prevent
          className='mo-unfold max-h-80 overflow-y-auto rounded-2xl border border-line-strong bg-bg p-1 shadow-2xl'
          style={{ position: 'fixed', left: rect.left, top: rect.top, width: rect.width, zIndex: 2000 }}
        >
          {showRecents && <p className='flex items-center gap-2 px-3 py-2 text-sm text-ink-2'><HistoryOutlined /> Used before</p>}
          {list.map((p, i) => (
            <SuggestionRow
              key={`${which}-${p.name}-${i}`}
              p={p}
              q={query}
              active={i === highlight}
              onMouseEnter={() => setHighlight(i)}
              onMouseDown={(e) => { e.preventDefault(); onPick(p) }}
              srcNodeLatLng={srcNodeLatLng}
            />
          ))}
        </div>,
        document.body,
      )}
    </div>
  )
}

// Fill colour for the tiny POI dot next to each label. Grouped by
// category so users can at-a-glance tell transit from hospitality from
// shopping without reading the text. Matches Google Maps' palette hints
// (blue-ish transit, red medical, green nature, purple culture).
const KIND_COLOR = {
  // Landmarks / civic (amber-ish anchor colour)
  landmark: '#f59e0b', suburb: '#f59e0b', neighbourhood: '#f59e0b',
  quarter: '#f59e0b', town: '#f59e0b', village: '#f59e0b',
  monument: '#f59e0b', castle: '#f59e0b', townhall: '#f59e0b',
  // Transit (sky blue)
  airport: '#38bdf8', heliport: '#38bdf8', train_station: '#38bdf8',
  bus_station: '#38bdf8', metro: '#38bdf8', tram_stop: '#38bdf8',
  ferry_terminal: '#38bdf8',
  // Medical (rose)
  hospital: '#f43f5e', pharmacy: '#f43f5e', veterinary: '#f43f5e',
  // Education (violet)
  university: '#a78bfa', school: '#a78bfa', library: '#a78bfa',
  // Culture (fuchsia)
  museum: '#e879f9', gallery: '#e879f9', theatre: '#e879f9',
  cinema: '#e879f9', arts_centre: '#e879f9', place_of_worship: '#e879f9',
  // Shopping (orange)
  mall: '#fb923c', supermarket: '#fb923c', shop: '#fb923c',
  marketplace: '#fb923c', clothing: '#fb923c', electronics: '#fb923c',
  // Hospitality / food (yellow)
  hotel: '#fbbf24', restaurant: '#fbbf24', cafe: '#fbbf24',
  bar: '#fbbf24', fast_food: '#fbbf24',
  // Nature / leisure (emerald)
  park: '#34d399', stadium: '#34d399', zoo: '#34d399',
  theme_park: '#34d399', playground: '#34d399', beach: '#34d399',
  // Services (slate)
  bank: '#94a3b8', office: '#94a3b8', post_office: '#94a3b8',
  courthouse: '#94a3b8', police: '#94a3b8', fire_station: '#94a3b8',
  building: '#94a3b8',
}
function kindColor(k) { return KIND_COLOR[k] || '#f59e0b' }

// Highlight the matched substring in a name using <mark>. Case-insensitive,
// only the FIRST occurrence is bolded — multiple matches get noisy fast.
function HighlightedName({ name, q }) {
  const s = String(name || '')
  const query = String(q || '').trim()
  if (!query) return <>{s}</>
  const idx = s.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return <>{s}</>
  const before = s.slice(0, idx)
  const mid = s.slice(idx, idx + query.length)
  const after = s.slice(idx + query.length)
  return (
    <>
      {before}
      <mark className='bg-amber-400/30 text-accent rounded-sm px-0.5'>{mid}</mark>
      {after}
    </>
  )
}

// Very approximate great-circle km — reused from the main file's helper
// pattern; kept local so this component has no external dep.
function kmBetween(a, b) {
  const R = 6371
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const la1 = toRad(a.lat), la2 = toRad(b.lat)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

function SuggestionRow({ p, q, active, onMouseEnter, onMouseDown, srcNodeLatLng }) {
  const km = srcNodeLatLng ? kmBetween(srcNodeLatLng, { lat: p.lat, lng: p.lng }) : null
  return (
    <Button
      variant='bare'
      onMouseEnter={onMouseEnter}
      onMouseDown={onMouseDown}
      className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left ${active ? 'bg-ink-1/10' : ''}`}
    >
      <PlaceIcon kind={p.kind} className='text-lg' style={{ color: kindColor(p.kind) }} />
      <span className='min-w-0 flex-1'>
        <span className='block break-words text-base text-ink-1'><HighlightedName name={p.name} q={q} /></span>
        <span className='block truncate text-sm text-ink-2'>{[String(p.kind || 'place').replace(/_/g, ' '), p.city_name].filter(Boolean).join(', ')}</span>
      </span>
      {km != null && <span className='shrink-0 text-sm text-ink-2'>{km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`}</span>}
    </Button>
  )
}

// The three steps between choosing a city and seeing it.
function ProgressStages({ stage }) {
  return (
    <ol className='flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm'>
      {LOAD_STAGES.slice(0, 3).map((s, i) => (
        <li key={s.key} className={`flex items-center gap-2 ${stage >= i ? 'text-ink-1' : 'text-ink-3'}`}>
          {stage > i ? <CheckCircleFilled style={{ color: 'var(--cat-game)' }} /> : stage === i ? <LoadingOutlined className='text-accent' /> : <span className='h-2 w-2 rounded-full bg-ink-1/25' />}
          {s.label}
        </li>
      ))}
    </ol>
  )
}

// ─── CommandPalette ─────────────────────────────────────────────
// The list of cities (also on P): recent and large ones first, everything
// by state below, found by city or state name, with arrow keys and Enter.
function CommandPalette({ open, onClose, cities, recentCities, currentSlug, onPick }) {
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(0)
  const inputRef = useRef(null)

  // Reset the input + highlight every time the palette opens so a stale
  // query from a prior session doesn't leak in.
  useEffect(() => {
    if (open) {
      setQ('')
      setHi(0)
      // Focus after paint so the input actually accepts keystrokes.
      setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  // Build the sectioned result list. Three sections when empty (recent,
  // trending, all-cities); a single flat "results" section when the
  // user starts typing. Sections are only visible for display — the
  // flat `items` array underneath is what we index with ↑/↓ + Enter.
  const { sections, items } = useMemo(() => {
    const trimmed = (q || '').toLowerCase().trim()
    const all = cities || []
    if (!trimmed) {
      const recentSlugs = new Set(recentCities.map((r) => r.slug))
      const recentList = recentCities
        .map((r) => all.find((c) => c.slug === r.slug))
        .filter(Boolean)
      const trending = TRENDING_SLUGS
        .map((s) => all.find((c) => c.slug === s))
        .filter((c) => c && !recentSlugs.has(c.slug))
      // Group everything else by state so scrolling still feels
      // structured even without a query.
      const remainderSlugs = new Set([
        ...recentList.map((c) => c.slug),
        ...trending.map((c) => c.slug),
      ])
      const byState = new Map()
      for (const c of all) {
        if (remainderSlugs.has(c.slug)) continue
        const st = c.state || 'Other'
        if (!byState.has(st)) byState.set(st, [])
        byState.get(st).push(c)
      }
      const groupedSections = [...byState.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([state, cs]) => ({
          label: state,
          items: cs.slice().sort((a, b) => a.name.localeCompare(b.name)),
        }))
      const outSections = []
      if (recentList.length) outSections.push({ label: 'Recent', icon: <HistoryOutlined />, items: recentList })
      if (trending.length)   outSections.push({ label: 'Biggest road maps', icon: <ThunderboltFilled />, items: trending })
      for (const g of groupedSections) outSections.push(g)
      const flat = outSections.flatMap((s) => s.items)
      return { sections: outSections, items: flat }
    }
    // Query mode — match on city name + state. State-name matches
    // surface every city under that state as suggestions. Otherwise
    // simple case-insensitive substring on the city name.
    const cityMatches = []
    const stateMatches = new Map()   // state → cities in that state
    for (const c of all) {
      const cName = (c.name || '').toLowerCase()
      const sName = (c.state || '').toLowerCase()
      if (cName.includes(trimmed)) cityMatches.push(c)
      else if (sName.includes(trimmed)) {
        if (!stateMatches.has(c.state)) stateMatches.set(c.state, [])
        stateMatches.get(c.state).push(c)
      }
    }
    const outSections = []
    if (cityMatches.length) {
      outSections.push({
        label: 'Cities',
        items: cityMatches.slice(0, 20),
      })
    }
    for (const [state, cs] of stateMatches.entries()) {
      outSections.push({
        label: state,
        icon: <CompassOutlined />,
        items: cs.slice().sort((a, b) => a.name.localeCompare(b.name)),
      })
    }
    const flat = outSections.flatMap((s) => s.items)
    return { sections: outSections, items: flat }
  }, [q, cities, recentCities])

  // Clamp the highlight cursor whenever the item list changes so
  // deleting characters can't leave hi pointing past the end.
  useEffect(() => {
    if (hi >= items.length) setHi(Math.max(0, items.length - 1))
  }, [items, hi])

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(items.length - 1, h + 1)); return }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); return }
    if (e.key === 'Enter') {
      e.preventDefault()
      const pick = items[hi]
      if (pick) onPick(pick.slug)
    }
  }

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      <motion.div
        key='pf-palette-backdrop'
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        className='fixed inset-0 z-[3000] flex items-start sm:items-center justify-center px-3 pt-20 sm:pt-0 bg-black/70 backdrop-blur-md'
        onClick={onClose}
      >
        <motion.div
          initial={REDUCE_MOTION ? false : { opacity: 0, y: -12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={REDUCE_MOTION ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          onClick={(e) => e.stopPropagation()}
          role='dialog'
          aria-modal='true'
          aria-label='Choose a city'
          className='w-full max-w-xl overflow-hidden rounded-3xl border border-line-strong bg-bg shadow-2xl'
        >
          <div className='flex items-center gap-3 border-b border-line px-5 transition-colors focus-within:border-accent'>
            <SearchOutlined className='text-lg text-accent' />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => { setQ(e.target.value); setHi(0) }}
              onKeyDown={onKeyDown}
              aria-label='City or state'
              placeholder='City or state'
              className='h-16 min-w-0 flex-1 border-none bg-transparent text-lg text-ink-1 !shadow-none !outline-none placeholder:text-ink-3'
            />
            <MapButton label='Close (Esc)' onClick={onClose}><CloseOutlined /></MapButton>
          </div>
          <div data-lenis-prevent className='max-h-[60vh] overflow-y-auto p-2'>
            {items.length === 0 ? (
              <p className='px-4 py-10 text-center text-body text-ink-2'>No city or state is called “{q}”.</p>
            ) : (
              <PaletteSections
                sections={sections}
                hi={hi}
                setHi={setHi}
                onPick={onPick}
                currentSlug={currentSlug}
              />
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body,
  )
}

// Sub-component so we can walk sections while maintaining a single flat
// `hi` index across every visible item.
function PaletteSections({ sections, hi, setHi, onPick, currentSlug }) {
  const listRef = useRef(null)

  // Scroll the highlighted row into view when the cursor moves.
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx='${hi}']`)
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' })
  }, [hi])

  let flatIndex = 0
  return (
    <div ref={listRef}>
      {sections.map((sec, si) => (
        <div key={`${sec.label}-${si}`} className='pb-2'>
          <p className='flex items-center gap-2 px-3 pb-1 pt-3 text-sm font-medium text-ink-2'>{sec.icon}{sec.label}</p>
          {sec.items.map((c) => {
            const idx = flatIndex++
            const current = c.slug === currentSlug
            return (
              <Button
                key={c.slug}
                variant='bare'
                data-idx={idx}
                onMouseEnter={() => setHi(idx)}
                onMouseDown={(e) => { e.preventDefault(); onPick(c.slug) }}
                onClick={(e) => { if (e.detail === 0) onPick(c.slug) }}
                className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-left ${idx === hi ? 'bg-ink-1/10' : ''}`}
              >
                <span className='min-w-0 flex-1 truncate text-base'>{c.name}{sec.label !== c.state && c.state && <span className='text-ink-2'>, {c.state}</span>}</span>
                {current && <span className='text-sm text-accent'>on the map</span>}
              </Button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
