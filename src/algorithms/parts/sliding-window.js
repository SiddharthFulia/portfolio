// The parts of this topic, see README.md.
export default [
  { id: 'fixed-size', title: 'Fixed window size', about: 'The window keeps its length: with each step one comes in and one goes out.', problems: ['largest-sum-of-k-neighbours', 'different-values-in-every-window', 'where-the-shuffled-word-hides', 'best-k-cards-from-both-ends'] },
  { id: 'longest-window', title: 'Longest window', about: 'Grow on the right, and shrink on the left when a rule is broken.', problems: ['longest-stretch-without-repeats', 'longest-run-of-ones-with-k-flips', 'longest-stretch-with-at-most-k-kinds', 'longest-stretch-of-one-letter-after-k-changes'] },
  { id: 'shortest-window', title: 'Shortest window', about: 'Shrink on the left for as long as the window still holds enough.', problems: ['shortest-stretch-with-enough-sum', 'smallest-window-with-all-letters'] },
  { id: 'count-subarrays', title: 'Count subarrays', about: 'Count all stretches that fit, many at once and not one by one.', problems: ['count-stretches-with-small-product', 'count-stretches-with-exactly-k-kinds'] },
  { id: 'monotonic-queue', title: 'Monotonic queue', about: 'A queue kept in order has the largest or smallest value at its front.', problems: ['largest-value-in-every-window', 'longest-stretch-with-bounded-spread'] },
]
