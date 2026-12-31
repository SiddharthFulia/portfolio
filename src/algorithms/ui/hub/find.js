// Searching topics, their parts and the lessons. Every word has to be there; what is
// named like the search comes first, then the parts, then what only speaks of it.
import PARTS from 'virtual:algorithms/parts'
import { TOPICS } from '../../../components/algorithms/topics'
import { FAMILIES, SECTION_BY_ID } from '../../sections.js'
import { sectionPath } from '../../entry.js'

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

export const partsOf = (id) => (PARTS[id] ?? []).map(([part, title, count]) => ({ id: part, title, count }))
/** The parts that say something: not the one that holds everything. */
export const namedParts = (id) => { const all = partsOf(id); return all.length > 1 ? all : [] }
export const partPath = (id, part) => `${sectionPath(id)}?part=${part}`

// Signs that people leave out or type another way: Dijkstra's, Floyd–Warshall, k-th, 0/1.
const plain = (text) => text.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}+#*]+/gu, ' ').trim()
// "graphs" finds "graph", and "arrays" is found by "array". One or two letters have to begin a word.
const has = (text, word) => (word.length < 3 ? ` ${text}`.includes(` ${word}`) : text.includes(word)) || (word.length > 3 && word.endsWith('s') && text.includes(word.slice(0, -1)))
const PLACES = FAMILIES.flatMap((f) => f.topics).map((id) => {
  const s = SECTION_BY_ID[id]
  return { s, name: plain(s.name), title: plain(`${s.name} ${s.title}`), all: plain(`${s.name} ${s.title} ${s.about} ${ALSO[id] ?? ''}`), parts: namedParts(id).filter((p) => p.id !== 'more').map((p) => ({ ...p, name: plain(p.title) })) }
})
const LESSONS = TOPICS.map((t) => ({ t, name: plain(t.title), all: plain(`${t.title} ${t.head} ${t.tags.join(' ')}`) }))

const best = (hits) => hits.sort((a, b) => a.at - b.at).map((h) => h.hit)
export const wordsOf = (query) => plain(query).split(' ').filter(Boolean)

export function findPlaces(query) {
  const words = wordsOf(query), hits = []
  if (!words.length) return hits
  const every = (text) => words.every((w) => has(text, w)), first = (text) => ` ${text}`.includes(` ${words[0]}`)
  for (const { s, name, title, all, parts } of PLACES) {
    if (every(all)) hits.push({ at: every(name) ? (first(name) ? 0 : 2) : every(title) ? 3 : 5, hit: { key: s.id, s } })
    for (const p of parts) {
      if (every(p.name)) hits.push({ at: first(p.name) ? 1 : 4, hit: { key: `${s.id}/${p.id}`, s, part: p } })
      else if (words.some((w) => has(p.name, w)) && every(`${p.name} ${all}`)) hits.push({ at: 4, hit: { key: `${s.id}/${p.id}`, s, part: p } })
    }
  }
  return best(hits)
}

export function findLessons(query) {
  const words = wordsOf(query)
  return words.length ? best(LESSONS.filter((l) => words.every((w) => has(l.all, w))).map((l) => ({ at: words.every((w) => has(l.name, w)) ? 0 : 1, hit: l.t }))) : []
}
