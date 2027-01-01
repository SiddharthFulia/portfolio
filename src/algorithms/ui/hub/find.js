// Searching topics, their parts, the lessons and the problems, with the search of
// algorithms/find/engine.js. What is named like the search comes first, then what only
// speaks of it.
import PARTS from 'virtual:algorithms/parts'
import { TOPICS } from '../../../components/algorithms/topics'
import { FAMILIES, SECTION_BY_ID } from '../../sections.js'
import { sectionPath } from '../../entry.js'
import { loadList, loadNames } from '../../data.js'
import { makeIndex, plain } from '../../find/engine.js'
import { entryOf } from '../../find/entries.js'

// Other words that people type for a topic.
const ALSO = {
  arrays: 'subarray list vector kadane', strings: 'text substring palindrome anagram', hashing: 'hashmap hashset dictionary hash table lookup', matrices: 'matrix 2d array grid',
  'two-pointers': '2 pointers fast slow', 'sliding-window': 'subarray substring', 'advanced-strings': 'suffix array automaton rolling hash aho corasick',
  sorting: 'sort quicksort mergesort quickselect', 'binary-search': 'bisect lower bound', greedy: 'interval scheduling', 'range-queries': 'segment tree fenwick tree binary indexed tree sparse table rmq', 'offline-methods': 'sqrt decomposition mo coordinate compression meet in the middle',
  'linked-lists': 'linkedlist pointers', 'stacks-and-queues': 'monotonic stack deque brackets parentheses', heaps: 'heap top k median', design: 'lru cache iterator class',
  'binary-trees': 'traversal inorder preorder postorder level order', 'search-trees': 'bst binary search tree trie prefix tree', 'tree-techniques': 'lca lowest common ancestor binary lifting centroid rerooting',
  'graph-search': 'bfs dfs breadth depth first search union find dsu topological sort connected components', 'shortest-paths': 'dijkstra bellman ford floyd warshall mst kruskal prim', 'advanced-graphs': 'max flow min cut bipartite matching bridges articulation points scc tarjan 2-sat euler',
  backtracking: 'permutations subsets combinations n queens sudoku', 'dp-sequences': 'dynamic programming lis longest increasing subsequence memoization', 'dp-grids': 'dynamic programming 0 1 knapsack lcs edit distance', 'dp-advanced': 'dynamic programming bitmask digit dp tree dp', games: 'nim grundy minimax',
  numbers: 'math mathematics prime gcd', 'number-theory': 'modulo modular inverse math mathematics combinatorics', bits: 'bit manipulation xor bitmask binary', geometry: 'convex hull points lines',
}

export const partsOf = (id) => (PARTS[id] ?? []).map(([part, title, count, own = count]) => ({ id: part, title, count, own }))
/** The parts that say something: not the one that holds everything. */
export const namedParts = (id) => { const all = partsOf(id); return all.length > 1 ? all : [] }
export const partPath = (id, part) => `${sectionPath(id)}?part=${part}`

// Made when somebody searches for the first time.
let places, lessonsIndex
const allPlaces = () => (places ??= makeIndex(FAMILIES.flatMap((f) => f.topics).filter((id) => PARTS[id]).flatMap((id) => {
  const s = SECTION_BY_ID[id], about = `${s.about} ${ALSO[id] ?? ''}`
  return [
    { item: { key: s.id, s }, names: [s.name, s.title], fields: [[about, 3]] },
    ...namedParts(id).filter((p) => p.id !== 'more' && p.id !== 'also').map((part) => ({ item: { key: `${s.id}/${part.id}`, s, part, name: plain(part.title) }, names: [part.title], fields: [[`${s.name} ${s.title} ${ALSO[id] ?? ''}`, 2]] })),
  ]
})))
const allLessons = () => (lessonsIndex ??= makeIndex(TOPICS.map((t) => ({ item: t, names: [t.title], fields: [[`${t.head} ${t.tags.join(' ')}`, 3]] }))))

/** Topics and their parts. A part has to be named like the search at least in one word, or every part of a topic would come with it. */
export function findPlaces(query) {
  const { hits, near, meant } = allPlaces().find(query)
  return near ? [] : hits.filter(({ part, name }) => !part || meant.some((w) => name.includes(w.length > 3 ? w.replace(/s$/, '') : w)))
}
export function findLessons(query) { const { hits, near } = allLessons().find(query); return near ? [] : hits }

// The names of all problems come in the order of the parts (scripts/algorithms/plugin.mjs),
// so the numbers of the parts say which one a problem is in (`own`: without the guests).
function inParts(list) {
  const nth = {}
  return list.map((p) => {
    let end = 0
    const n = nth[p.section] = (nth[p.section] ?? 0) + 1, part = namedParts(p.section).find((x) => (end += x.own) >= n)
    return part && part.id !== 'more' ? { ...p, part } : p
  })
}
let problems, searched
/** Every problem with title, topic, part, level and techniques. */
export const loadProblems = () => (problems ??= loadList().then(inParts).catch((e) => { problems = null; throw e }))
/** The same with the other names, which are more to download than all the rest: only for a search. A list of its own,
    so that no index is made from one that doesn't have them yet. */
export const loadToSearch = () => (searched ??= Promise.all([loadProblems(), loadNames()]).then(([list, names]) => list.map((p, i) => ({ ...p, also: names[i].also }))).catch((e) => { searched = null; throw e }))

// "One pass" is "one pass" inside a line, but BFS, N queens and Nim stay as they are.
const inLine = (title) => (/^([A-Z][A-Z ]|Dijkstra|Euler|Nim)/.test(title) ? title : title[0].toLowerCase() + title.slice(1))
/** Where a problem belongs, for the line under its name: "Arrays, one pass". */
export const homeOf = (p) => `${SECTION_BY_ID[p.section].name}${p.part ? `, ${inLine(p.part.title)}` : ''}`

const indexes = new WeakMap()
function indexOf(list) {
  let index = indexes.get(list)
  if (!index) indexes.set(list, index = makeIndex(list.map(entryOf)))
  return index
}
/** { hits, near } in a list of loadToSearch(): the nearest first. `near`: nothing has all of the words, these have all but one. */
export const findProblems = (list, query) => indexOf(list).find(query)
/** The other name that was typed, when the title has nothing of it: "Two Sum" for "two sum". */
export const calledAs = (p, query) => { const typed = plain(query); return typed.length > 2 && !plain(p.title).includes(typed) && p.also ? p.also.split(', ').find((name) => plain(name).includes(typed)) ?? null : null }

const idle = (f) => (window.requestIdleCallback ? window.requestIdleCallback(f, { timeout: 800 }) : setTimeout(f, 30))
let warmed = false
/** Gets everything ready in small pieces while somebody is on the way to a search. */
export function warm() {
  if (warmed) return
  warmed = true
  const grow = (index) => { const step = () => { if (!index.grow(150)) idle(step) }; idle(step) }
  idle(() => { grow(allPlaces()); grow(allLessons()) })
  loadToSearch().then((list) => grow(indexOf(list)), () => { warmed = false })
}
