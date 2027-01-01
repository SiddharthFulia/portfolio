// The parts of this topic, see README.md.
export default [
  { id: 'build-a-heap', title: 'Build a heap', about: 'The tree behind the heap: check it, fill it, let values rise and sink.', problems: ['is-this-list-a-heap', 'put-a-value-into-a-heap', 'build-a-min-heap', 'turn-a-list-into-a-heap', 'queue-with-changing-priorities'] },
  { id: 'top-k', title: 'K-th largest and top k', about: 'Keep only the best k in a heap, with the weakest of them on top.', problems: ['k-th-largest-in-a-stream', 'k-most-frequent-values', 'k-points-closest-to-the-origin'] },
  { id: 'sort-and-merge', title: 'Sort and merge', about: 'Take the top of a heap again and again, and the values come in order.', problems: ['sort-a-nearly-sorted-list', 'sort-with-a-heap', 'k-smallest-pair-sums', 'many-sorted-lists-into-one', 'smallest-range-with-one-of-each-list'] },
  { id: 'greedy', title: 'Greedy with a heap', about: 'Each step takes the largest or smallest thing there is at that moment.', problems: ['smash-the-two-heaviest', 'join-ropes-at-the-lowest-cost', 'no-equal-letters-side-by-side', 'grow-the-budget-with-the-best-projects', 'fewest-stops-for-fuel', 'courses-before-their-deadline'] },
  { id: 'scheduling-and-sweep-line', title: 'Scheduling and sweep line', about: 'Go from event to event; the heap holds what waits or is still going on.', problems: ['shortest-task-first', 'which-server-takes-the-task', 'tasks-with-a-pause-between-equal-ones', 'outline-of-a-skyline'] },
  { id: 'median', title: 'Median with two heaps', about: 'One heap for the lower half, one for the upper half, the middle on top.', problems: ['middle-value-of-a-stream', 'middle-of-every-window'] },
  { id: 'undo-and-combine', title: 'Change your mind', about: 'Heaps that take back a choice, or hold the next best combination.', problems: [] },
]
