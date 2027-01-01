// The parts of this topic, see README.md.
export default [
  { id: 'sorted-list', title: 'Search a sorted list', about: 'Once the list is sorted, look in the middle and drop one half.', problems: ['find-a-number-in-a-sorted-list', 'where-would-it-be-inserted', 'how-many-are-smaller-many-questions', 'k-th-missing-number', 'first-and-last-place-of-a-value', 'single-value-among-pairs', 'find-in-a-list-of-unknown-length', 'k-numbers-closest-to-x'] },
  { id: 'rotated-and-peaks', title: 'Rotated arrays and peaks', about: 'The list need not be sorted as a whole: the middle still says which half to keep.', problems: ['find-a-peak', 'smallest-number-of-a-turned-list', 'find-a-number-in-a-turned-list'] },
  { id: 'on-the-answer', title: 'Binary search on answer', about: 'Test a value: the answer flips only once, and halving finds where.', problems: ['first-yes-after-all-the-nos', 'whole-square-root', 'slowest-rate-that-finishes-in-time', 'largest-distance-between-k-places', 'split-a-list-so-the-largest-part-is-small', 'machines-that-make-k-pieces', 'k-th-smallest-pair-difference'] },
  { id: 'sorted-matrix', title: 'Sorted matrix, two lists', about: 'Several sorted rows at once, searched without merging them.', problems: ['grid-with-sorted-rows-and-columns', 'k-th-smallest-in-a-sorted-grid', 'find-a-number-in-a-sorted-grid', 'middle-of-two-sorted-lists'] },
  { id: 'with-decimals', title: 'Numbers with decimals', about: 'The search ends when it is exact enough, not when two ends meet.', problems: [] },
  { id: 'smallest-and-largest', title: 'Best of the worst', about: 'Halve over the answer and check greedily whether it can be reached.', problems: [] },
  { id: 'k-th-of-many', title: 'The k-th of very many', about: 'Count how many are below a value instead of listing them.', problems: [] },
]
