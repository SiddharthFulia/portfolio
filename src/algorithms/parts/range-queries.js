// The parts of this topic, see README.md.
export default [
  { id: 'basics', title: 'Segment and Fenwick basics', about: 'What the two trees store, and which of their cells make up an answer.', problems: ['build-a-segment-tree', 'parts-of-a-segment-tree-for-a-range', 'build-a-fenwick-tree', 'cells-of-a-fenwick-tree-for-a-sum'] },
  { id: 'sum-minimum-gcd', title: 'Range sum, minimum, GCD', about: 'The sum, minimum, best stretch or common divisor, put together from ready pieces.', problems: ['winner-after-one-change', 'is-the-product-of-a-range-negative', 'range-sums-while-values-change', 'smallest-value-in-a-fixed-range', 'smallest-value-in-a-range-with-changes', 'common-divisor-of-a-range', 'smallest-value-and-how-often', 'first-place-with-a-large-enough-value', 'sums-of-rectangles-while-cells-change', 'best-stretch-inside-a-range'] },
  { id: 'range-updates', title: 'Range updates', about: 'Add to, flip or overwrite a whole stretch at once, without touching every number in it.', problems: ['add-to-a-range-ask-for-one-place', 'flip-lamps-and-count-them', 'fill-a-range-with-one-value', 'add-to-a-range-ask-for-a-range'] },
  { id: 'count-and-rank', title: 'Count, rank and k-th', about: 'The tree keeps counts: how many are smaller or larger, and which is the k-th.', problems: ['how-many-scored-better', 'count-rising-triples', 'move-to-the-front-of-a-pile', 'order-from-counts-of-larger-ones', 'the-k-th-number-still-in-the-row', 'numbers-above-x-in-a-range'] },
  { id: 'first-steps', title: 'First steps', about: 'One move of a segment tree, a Fenwick tree or a sparse table.', problems: [] },
  { id: 'several-facts', title: 'Several facts at once', about: 'Each part of the range hands up more than one number.', problems: [] },
]
