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
  backtracking: 'permutations subsets combinations n queens sudoku', 'dp-sequences': 'dynamic programming lis longest increasing subsequence memoization', 'dp-grids': 'dynamic programming knapsack lcs edit distance', 'dp-advanced': 'dynamic programming bitmask digit dp tree dp', games: 'nim grundy minimax',
  numbers: 'math mathematics prime gcd', 'number-theory': 'modulo modular inverse math mathematics combinatorics', bits: 'bit manipulation xor bitmask binary', geometry: 'convex hull points lines',
}

export const partsOf = (id) => (PARTS[id] ?? []).map(([part, title, count]) => ({ id: part, title, count }))
/** The parts that say something: not the one that holds everything. */
export const namedParts = (id) => { const all = partsOf(id); return all.length > 1 ? all : [] }
export const partPath = (id, part) => `${sectionPath(id)}?part=${part}`

const PLACES = FAMILIES.flatMap((f) => f.topics.map((id) => {
  const s = SECTION_BY_ID[id]
  return { s, name: `${s.name} ${s.title}`.toLowerCase(), all: `${s.name} ${s.title} ${s.about} ${ALSO[id] ?? ''} ${f.name}`.toLowerCase(), parts: namedParts(id).filter((p) => p.id !== 'more').map((p) => ({ ...p, name: p.title.toLowerCase() })) }
}))
const LESSONS = TOPICS.map((t) => ({ t, name: t.title.toLowerCase(), all: `${t.title} ${t.head} ${t.tags.join(' ')}`.toLowerCase() }))

// "graphs" finds "graph", and "arrays" is found by "array".
const has = (text, word) => text.includes(word) || (word.length > 3 && word.endsWith('s') && text.includes(word.slice(0, -1)))
const starts = (text, word) => text.startsWith(word) || text.includes(` ${word}`)
const best = (hits) => hits.sort((a, b) => a.at - b.at).map((h) => h.hit)

export function findPlaces(query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean), hits = []
  if (!words.length) return hits
  for (const { s, name, all, parts } of PLACES) {
    if (words.every((w) => has(all, w))) hits.push({ at: words.every((w) => has(name, w)) ? (starts(name, words[0]) ? 0 : 1) : 4, hit: { key: s.id, s } })
    for (const p of parts) {
      if (words.every((w) => has(p.name, w))) hits.push({ at: starts(p.name, words[0]) ? 2 : 3, hit: { key: `${s.id}/${p.id}`, s, part: p } })
      else if (words.some((w) => has(p.name, w)) && words.every((w) => has(p.name, w) || has(name, w))) hits.push({ at: 3, hit: { key: `${s.id}/${p.id}`, s, part: p } })
    }
  }
  return best(hits)
}

export function findLessons(query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return words.length ? best(LESSONS.filter((l) => words.every((w) => has(l.all, w))).map((l) => ({ at: words.every((w) => has(l.name, w)) ? 0 : 1, hit: l.t }))) : []
}
