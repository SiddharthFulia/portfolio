// The parts of this topic, see README.md.
export default [
  { id: 'fixed-size', title: 'Fixed window size', about: 'The window keeps its length: with each step one comes in and one goes out.', problems: ['largest-sum-of-k-neighbours', 'first-negative-in-every-window', 'different-values-in-every-window', 'where-the-shuffled-word-hides', 'best-k-cards-from-both-ends', 'bring-all-ones-together-in-a-ring', 'fewest-flips-of-k-neighbours', 'pieces-made-of-all-given-words'] },
  { id: 'longest-window', title: 'Longest window', about: 'Grow on the right, and shrink on the left when a rule is broken.', problems: ['longest-stretch-without-repeats', 'longest-run-of-ones-with-k-flips', 'longest-stretch-with-at-most-k-kinds', 'longest-stretch-of-one-letter-after-k-changes', 'most-frequent-value-after-k-steps'] },
  { id: 'shortest-window', title: 'Shortest window', about: 'Shrink on the left for as long as the window still holds enough.', problems: ['shortest-stretch-with-enough-sum', 'smallest-window-with-all-letters'] },
  { id: 'count-subarrays', title: 'Count subarrays', about: 'Count all stretches that fit, many at once and not one by one.', problems: ['count-stretches-with-small-product', 'stretches-with-all-three-letters', 'count-stretches-with-k-odd-numbers', 'count-stretches-with-exactly-k-kinds', 'stretches-with-fixed-smallest-and-largest'] },
  { id: 'monotonic-queue', title: 'Monotonic queue', about: 'A queue kept in order has the largest or smallest value at its front.', problems: ['largest-value-in-every-window', 'longest-stretch-with-bounded-spread'] },
  { id: 'counts-in-a-window', title: 'Counts inside the window', about: 'The window keeps how often each value occurs, and an answer on top of it.', problems: [] },
  { id: 'window-with-a-table', title: 'A window that decides', about: 'The window helps to fill a table, or keeps one for what is inside.', problems: [] },
]
