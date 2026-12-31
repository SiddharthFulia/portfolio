// Steps that do not go exactly with their Python code, and why that is right.
// scripts/check-lit-lines.mjs reads this and says when an entry is not needed any more.
//   way: the number of the approach   kind: never, both, early or apart   name: the mark or the value
const HALVING = 'One step tells of a whole search by halving, and that goes both ways'

export const ON_PURPOSE = {
  'build-a-min-heap': [{ way: 2, kind: 'both', name: 'add', why: HALVING }],
  'how-many-longest-rising-selections': [{ way: 3, kind: 'both', name: 'row', why: HALVING }, { way: 3, kind: 'both', name: 'shorter', why: HALVING }],
  'how-many-scored-better': [{ way: 2, kind: 'both', name: 'find', why: HALVING }],
  'longest-stretch-of-one-letter-after-k-changes': [
    { way: 2, kind: 'early', name: 'right', why: 'Python takes the colours out of a set in any order, the steps take them as they hang' },
    { way: 2, kind: 'early', name: 'best', why: 'The same: another colour may come first' },
  ],
  'middle-value-of-a-stream': [{ way: 1, kind: 'both', name: 'insert', why: HALVING }],
  'sort-all-endings-of-a-text': [{ way: 1, kind: 'both', name: 'compare', why: 'One step tells of one place in the row, and several pairs were compared for it' }],
}
