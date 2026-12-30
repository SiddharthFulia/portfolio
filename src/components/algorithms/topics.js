// Single source of truth for every algorithms topic.
//
// The hub page (`/algorithms`), the shell sidebar, mobile chip-bar,
// and the search bar all read from this list. To add a topic:
//   1. Push a row here
//   2. Create `src/pages/algorithms/<PageName>.jsx`
//   3. Register the route in `src/App.jsx`
//
// Fields:
//   slug        — URL segment under `/algorithms/<slug>`
//   title       — Display name (bold-cased, no leading em-dash)
//   category    — 'Data Structures' | 'Algorithms'
//   tags        — free-form tags used by the filter chip row
//   complexity  — 1-liner Big-O for card chip (average case)
//   summary     — one sentence, plain English, no jargon dump
//   featured    — surface on the hub's Featured Picks row
//   head        — title in the browser tab and in search results: the words people
//                 type for it, under 60 characters
//   about       — the sentence below it there: what the page has, under 155 characters
//
// Ordering follows the user's spec exactly — do not re-sort.

export const TOPICS = [
  // ─────────── I. Data Structures ───────────
  { slug: 'arrays',          title: 'Arrays',                       category: 'Data Structures', tags: ['DS'],                 complexity: 'O(1) index',    summary: 'Contiguous, index-addressable memory — the foundation every other structure builds on.',
    head: 'Arrays: insert, delete and access, step by step with code',
    about: 'See why reading an array by index is O(1) and inserting is O(n): watch every shift, then run the code in C, C++, Python, Java or Rust.' },
  { slug: 'linked-lists',    title: 'Linked Lists',                 category: 'Data Structures', tags: ['DS'],                 complexity: 'O(n) search',   summary: 'Pointer-chained nodes — cheap head insert, no random access.',
    head: 'Linked List: insert, delete and reverse, step by step',
    about: 'Watch each pointer move as a singly or doubly linked list inserts, deletes and reverses. Code to run in C, C++, Python, Java and Rust.' },
  { slug: 'stacks',          title: 'Stacks',                       category: 'Data Structures', tags: ['DS'],                 complexity: 'O(1) push/pop', summary: 'LIFO discipline — the runtime that makes function calls, undo, and parsing work.',
    head: 'Stack data structure: push, pop and bracket matching',
    about: 'Push and pop step by step, then follow a stack as it checks matching brackets in your own text. Code to run in five languages.' },
  { slug: 'queues',          title: 'Queues',                       category: 'Data Structures', tags: ['DS'],                 complexity: 'O(1) enq/deq',  summary: 'FIFO discipline — task schedulers, BFS frontiers, buffered streams.',
    head: 'Queue and circular buffer: enqueue, dequeue, step by step',
    about: 'See a queue twice, as a line and as the ring buffer behind it, with head and tail wrapping around. Code to run in five languages.' },
  { slug: 'hash-tables',     title: 'Maps & Hash Tables',           category: 'Data Structures', tags: ['DS'],                 complexity: 'O(1) avg',      summary: 'Constant-time key lookups via a hash function plus a collision strategy.',
    head: 'Hash Table: chaining and linear probing, step by step',
    about: 'Insert, find and delete keys, watch collisions and the rehash. Chaining beside open addressing, with code to run in five languages.' },
  { slug: 'graphs',          title: 'Graphs',                       category: 'Data Structures', tags: ['DS', 'Graphs'],       complexity: 'O(V + E)',      summary: 'Nodes wired by edges — cities, followers, molecules, control flow, everything.',
    head: 'Graph representation: adjacency list and matrix compared',
    about: 'Add nodes and edges, directed or weighted, and see the adjacency list and the matrix change together. Code to run in five languages.' },
  { slug: 'trees',           title: 'Trees',                        category: 'Data Structures', tags: ['DS', 'Trees'],        complexity: 'O(log n)',      summary: 'Acyclic hierarchies — filesystems, DOM, syntax trees, decision structures.',
    head: 'Tree traversal: preorder, inorder, postorder, level order',
    about: 'Build a tree and watch the four traversals visit it node by node, with the order written out below. Code to run in five languages.' },
  { slug: 'bst',             title: 'Binary Trees & BSTs',          category: 'Data Structures', tags: ['DS', 'Trees'],        complexity: 'O(log n) avg',  summary: 'Ordered binary trees with left < node < right — search, insert, delete in log time.', featured: true,
    head: 'Binary Search Tree: insert, search and delete, step by step',
    about: 'Insert, search and delete, all three delete cases included, beside a tree that has gone lopsided. Code to run in five languages.' },
  { slug: 'balanced-trees',  title: 'Self-balancing Trees',         category: 'Data Structures', tags: ['DS', 'Trees'],        complexity: 'O(log n)',      summary: 'AVL, Red-Black, Splay — invariants that keep height bounded through rotations.',
    head: 'AVL, Red-Black and Splay trees compared, step by step',
    about: 'One insertion, three self-balancing trees side by side: AVL rotations, red-black colours and the splay. AVL code to run in five languages.' },
  { slug: 'heaps',           title: 'Heaps',                        category: 'Data Structures', tags: ['DS', 'Trees'],        complexity: 'O(log n) push', summary: 'Priority queues via a partial-order tree — top-k, scheduling, Dijkstra.', featured: true,
    head: 'Binary Heap: insert and extract, as a tree and an array',
    about: 'Sift-up and sift-down step by step in a min-heap or max-heap, drawn as a tree and as the array behind it. Code to run in five languages.' },
  { slug: 'tries',           title: 'Tries',                        category: 'Data Structures', tags: ['DS', 'Strings'],      complexity: 'O(k) lookup',   summary: 'Prefix trees for strings — autocomplete, spell-check, IP routing.',
    head: 'Trie (prefix tree): insert, remove and prefix search',
    about: 'Type a prefix and see the path through the trie light up, with every word below it, as autocomplete does. Code to run in five languages.' },
  { slug: 'segment-trees',   title: 'Segment Trees',                category: 'Data Structures', tags: ['DS', 'Trees'],        complexity: 'O(log n)',      summary: 'Range queries with point updates — sum, min, max on a moving window.',
    head: 'Segment Tree: range sum, range min and point update',
    about: 'See which nodes answer a range query and which ones an update touches, in O(log n), step by step. Code to run in five languages.' },
  { slug: 'fenwick-trees',   title: 'Fenwick Trees',                category: 'Data Structures', tags: ['DS', 'Trees'],        complexity: 'O(log n)',      summary: 'Binary-indexed prefix sums — cheaper cousin of the segment tree.',
    head: 'Fenwick Tree (Binary Indexed Tree), step by step',
    about: 'Prefix sums and point updates in O(log n): see how the lowest set bit picks every jump. Code to run in C, C++, Python, Java and Rust.' },
  { slug: 'dsu',             title: 'Disjoint Set Union',           category: 'Data Structures', tags: ['DS', 'Graphs'],       complexity: 'O(α(n))',       summary: 'Union-find with path compression — near-constant merge and lookup.',
    head: 'Union-Find (Disjoint Set Union), step by step with code',
    about: 'Click union and find and watch path compression and union by rank flatten the trees. Code to run in C, C++, Python, Java and Rust.' },
  { slug: 'mst',             title: 'Minimum Spanning Trees',       category: 'Data Structures', tags: ['DS', 'Graphs'],       complexity: 'O(E log V)',    summary: 'Kruskal + Prim — cheapest edge set that connects every node.',
    head: 'Minimum Spanning Tree: Kruskal and Prim, step by step',
    about: 'Kruskal and Prim each build a spanning tree on the same graph, side by side, edge by edge. Costs compared, code to run in five languages.' },

  // ─────────── II. Algorithms ───────────
  { slug: 'divide-conquer',   title: 'Divide and Conquer',                 category: 'Algorithms',      tags: ['ALGO'],                complexity: 'O(n log n)',    summary: 'Split, solve, combine — the mental model behind mergesort, FFT, Karatsuba.',
    head: 'Divide and Conquer: closest pair of points, step by step',
    about: 'Follow the recursion tree as it splits the points, solves the halves and checks the strip between them. Code to run in five languages.' },
  { slug: 'sorting',          title: 'Sorting',                            category: 'Algorithms',      tags: ['ALGO', 'Sorting'],     complexity: 'O(n log n)',    summary: 'Bubble, Counting, Quick, Merge, Radix — five sorts, five different tradeoffs.', featured: true,
    head: 'Sorting algorithms compared: bubble, quick, merge, radix',
    about: 'Race bubble, counting, quick, merge and radix sort on one array, or step through each with its pseudocode. Code to run in five languages.' },
  { slug: 'searching',        title: 'Searching',                          category: 'Algorithms',      tags: ['ALGO', 'Sorting'],     complexity: 'O(log n)',      summary: 'Linear vs binary — the moment sorted data starts paying dividends.',
    head: 'Binary Search and linear search, step by step with code',
    about: 'Both searches look for the same number in one sorted array, so you can count the steps. Code to run in C, C++, Python, Java and Rust.' },
  { slug: 'sieve',            title: 'Sieve of Eratosthenes',              category: 'Algorithms',      tags: ['ALGO', 'Math'],        complexity: 'O(n log log n)', summary: 'Cross out multiples, keep the primes — the fastest way to enumerate them under n.',
    head: 'Sieve of Eratosthenes: finding primes, step by step',
    about: 'Pick a limit and watch the multiples get crossed out until only primes are left. Why it is O(n log log n), and code to run in five languages.' },
  { slug: 'kmp',              title: 'Knuth–Morris–Pratt',                 category: 'Algorithms',      tags: ['ALGO', 'Strings'],     complexity: 'O(n + m)',      summary: 'Substring search with a prefix table so we never re-scan matched characters.', featured: true,
    head: 'KMP string matching: the prefix table, step by step',
    about: 'See how Knuth-Morris-Pratt uses the prefix table to slide the pattern without reading the text twice. Code to run in five languages.' },
  { slug: 'greedy-intervals', title: 'Greedy I — Non-overlapping Intervals', category: 'Algorithms',   tags: ['ALGO', 'Greedy'],      complexity: 'O(n log n)',    summary: 'Sort by end-time, pick greedily — provably optimal for max schedule.',
    head: 'Interval Scheduling: the greedy solution, step by step',
    about: 'Keep as many non-overlapping intervals as possible: sort by end time, then take or skip. With the proof and code to run in five languages.' },
  { slug: 'greedy-knapsack',  title: 'Greedy II — Fractional Knapsack',    category: 'Algorithms',      tags: ['ALGO', 'Greedy'],      complexity: 'O(n log n)',    summary: 'Highest value/weight ratio wins — greedy is optimal when items are divisible.',
    head: 'Fractional Knapsack: the greedy solution, step by step',
    about: 'Take the best value per weight first and cut the last item. Why greedy works here and not for 0/1 knapsack. Code to run in five languages.' },
  { slug: 'dp-knapsack',      title: 'DP I — 0/1 Knapsack',                category: 'Algorithms',      tags: ['ALGO', 'DP'],          complexity: 'O(nW)',         summary: 'Fill a knapsack of capacity W with items you must take whole — classic 2D DP.', featured: true,
    head: '0/1 Knapsack problem: the DP table, step by step',
    about: 'Watch the table fill cell by cell, then walk back through it to find the items you took. Code to run in C, C++, Python, Java and Rust.' },
  { slug: 'dp-lcs',           title: 'DP II — Longest Common Subsequence', category: 'Algorithms',      tags: ['ALGO', 'DP'],          complexity: 'O(nm)',         summary: 'Diff, spell-check, DNA alignment — LCS is the shape they all reduce to.',
    head: 'Longest Common Subsequence (LCS): the DP table, explained',
    about: 'Fill the LCS table for two words of your own, then trace the path back to the answer. Step by step, with code to run in five languages.' },
  { slug: 'dp-lis',           title: 'DP III — Longest Increasing Subsequence', category: 'Algorithms', tags: ['ALGO', 'DP'],         complexity: 'O(n log n)',    summary: 'Patience sort trick lifts the naive n² down to n log n via binary search.',
    head: 'Longest Increasing Subsequence: O(n²) and O(n log n)',
    about: 'The DP table and patience sorting side by side on one sequence, step by step. Code for both to run in C, C++, Python, Java and Rust.' },
  { slug: 'convex-hull',      title: 'Convex Hull',                        category: 'Algorithms',      tags: ['ALGO', 'Geometry'],    complexity: 'O(n log n)',    summary: 'Wrap a point cloud in the tightest polygon — Graham scan, Andrew monotone chain.',
    head: 'Convex Hull: the monotone chain algorithm, step by step',
    about: "Click to place points, then watch Andrew's monotone chain wrap them, one cross product at a time. Code to run in five languages." },
  { slug: 'graph-traversal',  title: 'Graph Traversals — BFS & DFS',       category: 'Algorithms',      tags: ['ALGO', 'Graphs'],      complexity: 'O(V + E)',      summary: 'Level-by-level vs deep-first — the two lenses through which every graph is explored.',
    head: 'BFS and DFS: graph traversal, step by step',
    about: 'Breadth-first and depth-first search walk the same graph side by side, with the queue and the stack in view. Code to run in five languages.' },
  { slug: 'floyd-warshall',   title: 'Floyd–Warshall',                     category: 'Algorithms',      tags: ['ALGO', 'Graphs'],      complexity: 'O(V^3)',        summary: 'All-pairs shortest paths through a DP over intermediate vertices.',
    head: 'Floyd-Warshall: all-pairs shortest paths, step by step',
    about: 'Watch the distance matrix improve as each vertex is allowed as a stop on the way. Why it is O(V³), with code to run in five languages.' },
  { slug: 'dijkstra-bellman', title: 'Dijkstra & Bellman–Ford',            category: 'Algorithms',      tags: ['ALGO', 'Graphs'],      complexity: 'O(E log V)',    summary: 'Single-source shortest paths — greedy vs relaxation, positive vs negative weights.', featured: true,
    head: 'Dijkstra and Bellman-Ford shortest paths, step by step',
    about: 'Both on the same graph. Allow negative edges and see Dijkstra go wrong where Bellman-Ford does not. Code to run in five languages.' },
  { slug: 'topological-sort', title: 'Topological Sort',                   category: 'Algorithms',      tags: ['ALGO', 'Graphs'],      complexity: 'O(V + E)',      summary: 'Linear ordering of a DAG — build systems, course prerequisites, task graphs.',
    head: "Topological Sort: Kahn's algorithm and DFS, step by step",
    about: 'Order a graph of dependencies in two ways, side by side, and see how each one finds a cycle. Code to run in C, C++, Python, Java and Rust.' },
]

export const TOPICS_BY_SLUG = Object.fromEntries(TOPICS.map(t => [t.slug, t]))

// Curated featured strip on the hub — 6 topics the user learns most from.
// Falls back to the `.featured` flags on TOPICS in the same order they appear.
export const FEATURED_SLUGS = TOPICS.filter(t => t.featured).map(t => t.slug)

export const CATEGORIES = ['Data Structures', 'Algorithms']

// Filter chips on the hub. Kept short — one word each so the chip row
// stays on a single line at desktop widths.
export const FILTERS = [
  { key: 'all',        label: 'All' },
  { key: 'ds',         label: 'Data Structures', match: t => t.category === 'Data Structures' },
  { key: 'algos',      label: 'Algorithms',      match: t => t.category === 'Algorithms' },
  { key: 'sorting',    label: 'Sorting',         match: t => t.tags.includes('Sorting') },
  { key: 'graphs',     label: 'Graphs',          match: t => t.tags.includes('Graphs') },
  { key: 'dp',         label: 'DP',              match: t => t.tags.includes('DP') },
  { key: 'trees',      label: 'Trees',           match: t => t.tags.includes('Trees') },
  { key: 'greedy',     label: 'Greedy',          match: t => t.tags.includes('Greedy') },
  { key: 'strings',    label: 'Strings',         match: t => t.tags.includes('Strings') },
  { key: 'geometry',   label: 'Geometry',        match: t => t.tags.includes('Geometry') },
  { key: 'math',       label: 'Math',            match: t => t.tags.includes('Math') },
]
