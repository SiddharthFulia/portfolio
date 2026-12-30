// The parts of the library, in reading order. The id is the folder in problems/
// and the address: /algorithms/problems/<id>. `topics` are the hand-made pages of
// components/algorithms/topics.js that explain what the section is built on.
export const SECTIONS = [
  { id: 'arrays', title: 'Arrays and prefix sums', hue: '#22b8cf', topics: ['arrays'], about: 'Lists of numbers: running totals, best stretches, moving things in place.', intro: 'Most questions about a list come down to what you carry along while you walk through it once: a running total, the best stretch so far, the place where the next value belongs.' },
  { id: 'hashing', title: 'Hash maps and sets', hue: '#f6b23c', topics: ['hash-tables'], about: 'Remember what was seen, and look it up in one step.', intro: 'A hash map answers “have I seen this before, and where?” in one step. That single question turns many double loops into one walk.' },
  { id: 'two-pointers', title: 'Two pointers', hue: '#f472b6', topics: ['arrays', 'searching'], about: 'Two places in a list that move towards or behind each other.', intro: 'Two places in the same list move by a rule, and each move rules out many pairs at once. Works on sorted lists, on palindromes and for clearing a list in place.' },
  { id: 'sliding-window', title: 'Sliding window', hue: '#34d399', topics: ['arrays', 'hash-tables'], about: 'A stretch that grows at one end and shrinks at the other.', intro: 'The best stretch of a list or text is found by letting its right end run ahead and pulling the left end after it. Each element enters once and leaves once.' },
  { id: 'strings', title: 'Strings and pattern search', hue: '#6ea8fe', topics: ['kmp', 'tries'], about: 'Searching, comparing and rebuilding text.', intro: 'Text is a list of letters with habits: it repeats, it mirrors itself, it has borders. The fast methods use what they already know about a text instead of reading it again.' },
  { id: 'sorting', title: 'Sorting and selection', hue: '#fb8a5c', topics: ['sorting', 'divide-conquer'], about: 'Bring things into order, or find the k-th without sorting all.', intro: 'How a list gets into order, what each method costs, and what becomes easy once it is sorted.' },
  { id: 'binary-search', title: 'Binary search', hue: '#a78bfa', topics: ['searching'], about: 'Halve what is left until one place remains.', intro: 'As soon as a question has the answer no up to some point and yes from there on, the point is found by halving. The list may be sorted, turned, or not a list at all.' },
  { id: 'linked-lists', title: 'Linked lists', hue: '#5ed6c1', topics: ['linked-lists'], about: 'Nodes that only know the next one.', intro: 'There is no index here, only the way to the next node. Everything is done by bending arrows in the right order, or by two walkers of different speed.' },
  { id: 'stacks-and-queues', title: 'Stacks and queues', hue: '#d97bf0', topics: ['stacks', 'queues'], about: 'Last in, first out, and the other way round.', intro: 'A stack remembers what is still open, a queue what is still to come. Kept in rising or falling order they also find the next larger value for everything in one walk.' },
  { id: 'heaps', title: 'Heaps and priority queues', hue: '#f59f00', topics: ['heaps'], about: 'The smallest or largest is always on top.', intro: 'A heap hands out the smallest thing it holds, again and again, without keeping the rest in order. That is all it takes for the best k, for merging and for planning.' },
  { id: 'binary-trees', title: 'Binary trees', hue: '#74c365', topics: ['trees'], about: 'Walk a tree, measure it, rebuild it.', intro: 'Nearly every task on a tree is one of two walks: down each branch to the end, or level by level. What changes is what a node passes up or down.' },
  { id: 'search-trees', title: 'Search trees and tries', hue: '#20c997', topics: ['bst', 'balanced-trees', 'tries'], about: 'Trees that keep their values in order.', intro: 'In a search tree smaller values hang on the left and larger ones on the right. A trie does the same with letters.' },
  { id: 'graph-search', title: 'Graph search and groups', hue: '#22d3ee', topics: ['graphs', 'graph-traversal', 'dsu', 'topological-sort'], about: 'What is connected, what comes first, where are the cycles.', intro: 'Points and the lines between them: who can reach whom, how many groups there are, and in which order things that depend on each other can happen.' },
  { id: 'shortest-paths', title: 'Shortest paths and spanning trees', hue: '#8b9cff', topics: ['dijkstra-bellman', 'floyd-warshall', 'mst'], about: 'The cheapest way from here to there, or to connect everything.', intro: 'When lines have a length or a price, the first way found is not always the cheapest. These methods know when a way is final.' },
  { id: 'backtracking', title: 'Recursion and backtracking', hue: '#ff8787', topics: ['stacks', 'divide-conquer'], about: 'Try, go deeper, take it back.', intro: 'Build an answer piece by piece, and take the last piece back as soon as it cannot lead anywhere. The art is to see early that it cannot.' },
  { id: 'dp-sequences', title: 'Dynamic programming on sequences', hue: '#e599f7', topics: ['dp-lis', 'dp-lcs'], about: 'Answers for short beginnings lead to the whole.', intro: 'The best answer for a long list is built from the best answers for its beginnings. Write those down once and never work them out again.' },
  { id: 'dp-grids', title: 'Dynamic programming on tables', hue: '#cc5de8', topics: ['dp-knapsack', 'dp-lcs'], about: 'Choices with a budget, ways through a grid, two texts side by side.', intro: 'Two things change at once: the item and the space left, the row and the column. Each cell of the table is one small question, answered from its neighbours.' },
  { id: 'greedy', title: 'Greedy choices and intervals', hue: '#fcc419', topics: ['greedy-intervals', 'greedy-knapsack'], about: 'Take the best next step, when it can be proved right.', intro: 'Sort by the right thing and never look back. The interesting part is the reason why no other choice could have been better.' },
  { id: 'matrices', title: 'Grids and matrices', hue: '#4dabf7', topics: ['arrays', 'graph-traversal'], about: 'Rows and columns: turn, walk, flood, search.', intro: 'A grid is a list of lists, and also a graph in which every cell knows its neighbours. Which of the two you see decides the solution.' },
  { id: 'numbers', title: 'Numbers and counting', hue: '#ffa94d', topics: ['sieve'], about: 'Primes, divisors, powers and how many ways there are.', intro: 'A little arithmetic saves a lot of work: remainders repeat, divisors come in pairs, powers can be squared.' },
  { id: 'bits', title: 'Bits', hue: '#69db7c', topics: ['fenwick-trees'], about: 'Numbers as rows of switches.', intro: 'Seen in base two a number is a row of switches, and the processor can compare all of them at once.' },
  { id: 'range-queries', title: 'Range queries', hue: '#38d9a9', topics: ['segment-trees', 'fenwick-trees'], about: 'Many questions about stretches of a list that keeps changing.', intro: 'One sum over a stretch is a loop. A million of them, with changes in between, need a tree that has the answers for the larger pieces ready.' },
  { id: 'geometry', title: 'Geometry', hue: '#da77f2', topics: ['convex-hull'], about: 'Points, lines and shapes, mostly with whole numbers.', intro: 'Nearly everything here rests on one small formula that says whether a turn goes left or right, and on sweeping a line over the picture.' },
  { id: 'design', title: 'Data structures to build', hue: '#66d9e8', topics: ['hash-tables', 'linked-lists', 'heaps'], about: 'A few operations, each of which must be fast.', intro: 'You get a list of operations and the time each may take, and combine known structures until all of them fit.' },
]
export const SECTION_BY_ID = Object.fromEntries(SECTIONS.map((s) => [s.id, s]))
export const LEVELS = [
  { id: 'easy', name: 'Easy', hue: 'var(--cat-game)' },
  { id: 'medium', name: 'Medium', hue: 'var(--cat-ai)' },
  { id: 'hard', name: 'Hard', hue: 'var(--rose)' },
]
export const levelOf = (id) => LEVELS.find((l) => l.id === id)

// What a solution is built on. Problems choose from these, so that the filter
// does not end up with three spellings of the same thing.
export const TECHNIQUES = [
  'backtracking', 'binary search', 'bit tricks', 'breadth-first search', 'counting', 'cycle finding', 'depth-first search', 'design', 'divide and conquer',
  'dynamic programming', 'fast and slow pointers', 'fenwick tree', 'game theory', 'geometry', 'graph', 'greedy', 'hash map', 'hash set', 'heap', 'intervals', 'linked list',
  'maths', 'matrix', 'memoization', 'monotonic stack', 'prefix sums', 'queue', 'randomness', 'recursion', 'rolling hash', 'segment tree', 'shortest path', 'simulation',
  'sliding window', 'sorting', 'spanning tree', 'stack', 'string matching', 'sweep line', 'topological order', 'tree', 'trie', 'two heaps', 'two pointers', 'union-find',
]
