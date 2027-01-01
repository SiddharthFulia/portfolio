const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const pairsOf = (n) => (n === 1 ? '1 pair' : `${n} pairs`)
const lengthsOf = (pipes) => [...new Set(pipes)].sort((a, b) => b - a)
const wrongIn = (pipes) => pipes.reduce((sum, p, i) => sum + pipes.slice(i + 1).filter((q) => q < p).length, 0)
// Places to the right, lengths upwards: one line for each length, the longest at the top
const rackOf = (pipes) => ({ rows: lengthsOf(pipes).map((h) => pipes.map((p) => (p === h ? h : ''))), left: lengthsOf(pipes).map(String) })
const dot = (pipes, k) => [lengthsOf(pipes).indexOf(pipes[k]), k]
// The pipes in the box of a longer pipe at i and a shorter one at j: those of a length between count 2, those of an equal length 1
const insideOf = (pipes, i, j) => range(i + 1, j).filter((k) => pipes[j] <= pipes[k] && pipes[k] <= pipes[i])
const countsFor = (pipes, i, j, k) => (pipes[k] === pipes[i] || pipes[k] === pipes[j] ? 1 : 2)
const sumOf = (pipes, i, j) => insideOf(pipes, i, j).reduce((sum, k) => sum + countsFor(pipes, i, j, k), 0)
const boxTone = (pipes, i, j, corner = 'now') => {
  const inside = insideOf(pipes, i, j), [top] = dot(pipes, i), [low] = dot(pipes, j)
  const area = range(top, low + 1).flatMap((y) => range(i, j + 1).map((x) => [y, x])).filter(([y, x]) => lengthsOf(pipes)[y] !== pipes[x])
  return { [corner]: [dot(pipes, i), dot(pipes, j)], good: inside.map((k) => dot(pipes, k)), pair: area }
}
const boxSaid = (pipes, i, j) => {
  const inside = insideOf(pipes, i, j), part = (times) => inside.filter((k) => countsFor(pipes, i, j, k) === times).map((k) => pipes[k])
  const said = [2, 1].filter((t) => part(t).length).map((t) => `${listed(part(t))} ${part(t).length > 1 ? 'count' : 'counts'} ${t}${part(t).length > 1 ? ' each' : ''}`)
  return said.length ? `in the box ${said.join(', ')}` : 'nothing lies in the box'
}
const leftsOf = (pipes) => range(0, pipes.length).filter((i) => pipes.slice(0, i).every((p) => p < pipes[i]))
const rightsOf = (pipes) => range(0, pipes.length).filter((j) => pipes.slice(j + 1).every((p) => p > pipes[j]))

export default {
  rank: 7006,
  title: 'Best single swap',
  also: ['minimum inversions after one swap', 'swap two elements to reduce inversions the most', 'one swap, fewest wrong pairs'],
  level: 'very hard',
  sections: ['range-queries', 'offline-methods'],
  parts: { sorting: 'inversions' },
  tags: ['fenwick tree', 'segment tree', 'sweep line', 'sorting'],
  topics: ['segment-trees', 'fenwick-trees', 'sorting'],
  about: 'Organ pipes should rise from left to right, and you may swap two of them, once. How few pairs in the wrong order can be left?',

  task: [
    'Organ pipes stand in a row and should rise from left to right. `pipes` holds their lengths. Two pipes are a **wrong pair** if the longer one stands anywhere to the left of the shorter one. Pipes of equal length are never wrong.',
    'You may swap any two pipes, but only once. All the others stay in their places.',
    'Return the smallest number of wrong pairs that can be left. You do not have to swap, so a row without a wrong pair gives 0.',
  ],
  call: {
    name: 'fewestWrongPairs',
    takes: { pipes: { type: 'int[]', label: 'Lengths from left to right', min: 1, max: 1000000000, least: 2, upTo: 100000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { pipes: [15, 34, 52, 34, 67, 52, 21, 67] }, out: 3, why: 'At first 7 pairs are wrong. Swap the 52 at the third place with the 21. Then 34 still stands before 21, and 67 before two pipes of 52.' },
    { in: { pipes: [12, 25, 33, 40] }, out: 0, why: 'No pair is wrong. Every swap would do harm, so leave the row as it is.' },
    { in: { pipes: [83, 61, 47, 30, 9] }, out: 3, why: 'All 10 pairs are wrong. Swap the two at the ends, and only 61, 47 and 30 still stand backwards to each other.' },
  ],
  limits: [
    { is: '2 to 100,000 pipes', so: 'There can be 5 billion pairs to swap. You cannot even look at each of them once.' },
    { is: 'Each length between 1 and 1,000,000,000', so: 'Only the order of the lengths counts, so their ranks from 1 up to 100,000 do as well.' },
    { is: 'The answer can be too large for an `int`', so: 'A row of 100,000 pipes that stands backwards keeps 4,999,750,003 wrong pairs. Count with `long` in Java and with `long long` in C++.' },
  ],
  hints: [
    'Swap one wrong pair in your head. For which other pipes does something change, and by how many pairs?',
    'Draw the places to the right and the lengths upwards. The two pipes are the corners of a box, and what lies inside is mended. Which pipes are never worth being the upper left corner?',
    'Ask the other way round: in which boxes does one pipe in the middle lie? Its possible partners stand side by side in the list of useful left pipes, and the same holds on the right.',
  ],
  asks: {
    views: { pipes: { type: 'row', label: 'pipes', bars: true, index: false } },
    *steps({ pipes }) {
      const draw = (say, cells, tone = {}) => ({ say, pipes: { cells, tone } }), after = pipes.with(2, pipes[6]).with(6, pipes[2])
      yield draw('Eight pipes in a row. From left to right they should never get shorter.', pipes)
      yield draw('52 and 21 are a wrong pair: the longer one stands further left. In this row 7 pairs are wrong.', pipes, { bad: [2, 6] })
      yield draw('You may swap two pipes once. Here these two change places, and nobody else moves.', after, { now: [2, 6] })
      yield draw('34 before 21 is wrong now, and so is 67 before each of the two 52. That makes 3.', after, { bad: [1, 2, 4, 5, 6] })
      yield draw('Every other swap leaves more than that, so the answer is 3.', after, { good: range(0, 8) })
    },
  },
  hidden: [
    { name: 'Two pipes in order', in: { pipes: [4, 9] }, breaks: 'Swapping although nothing is wrong. That would make one wrong pair out of none.', catches: ['Swaps even when nothing is wrong'] },
    { name: 'Two pipes in the wrong order', in: { pipes: [9, 4] }, breaks: 'Counting only what lies between the two. The pair itself is mended as well.' },
    { name: 'All of one length', in: { pipes: [6, 6, 6, 6] }, breaks: 'Counting equal lengths as wrong. Here every swap changes nothing, and nothing has to change.' },
    { name: 'A longer row in order', in: { pipes: [3, 8, 14, 20, 27] }, breaks: 'Taking the best of all swaps even if each one does harm. Leaving the row alone is allowed.', catches: ['Swaps even when nothing is wrong'] },
    { name: 'Backwards', in: { pipes: [60, 50, 40, 30, 20, 10] }, breaks: 'Forgetting that a pipe between the two was wrong with both of them. The swap of the two ends mends 9 pairs.', catches: ['Swaps only two neighbours', 'Counts every pipe in the box once'] },
    { name: 'As long as the longer one', in: { pipes: [7, 7, 7, 2] }, breaks: 'Counting the two pipes of 7 in the middle twice or not at all. Each of them was wrong only with the 2.', catches: ['Leaves out pipes as long as one of the two', 'Counts pipes of equal length twice'] },
    { name: 'As long as the shorter one', in: { pipes: [9, 4, 4, 4] }, breaks: 'Looking for equal lengths only at the upper edge of the box. Here they lie on the lower one.', catches: ['Leaves out pipes as long as one of the two', 'Counts pipes of equal length twice'] },
    { name: 'The largest difference side by side', in: { pipes: [11, 66, 24, 57, 45, 38] }, breaks: 'Swapping 66 with 24 because they differ most. Nothing stands between them, while 66 with 38 has two pipes in the box.', catches: ['Swaps the two that differ most'] },
    { name: 'Far apart, but nothing in the box', in: { pipes: [14, 23, 67, 41, 32, 55] }, breaks: 'Swapping 67 with 55 because they stand farthest apart. The two pipes between them are shorter than both, so nothing is won there.', catches: ['Swaps the two that stand farthest apart'] },
    { name: 'Smallest and largest lengths', in: { pipes: [1000000000, 2, 999999999, 1] }, breaks: 'Starting the search for the longest or the shortest pipe with a number that is itself a length.' },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ pipes: r.ints(n, 1, 2000) }), breaks: 'Walking through the row again for each wrong pair. There are about 2.5 billion of them.', catches: ['every-pair'] },
    { name: 'Largest size, backwards', size: 100000, make: (r, n) => ({ pipes: r.list(n, (i) => 5 * (n - i) + r.int(1, 5)) }), want: ({ pipes: { length: n } }) => (n * (n - 1)) / 2 - 2 * n + 3, breaks: 'Keeping the number of wrong pairs in 32 bits. Nearly 5 billion are left.', catches: ['every-pair'] },
    { name: 'Largest size, two halves exchanged', size: 100000, make: (r, n) => ({ pipes: r.list(n, (i) => 5 * ((i + (n >> 1)) % n) + r.int(1, 5)) }), want: ({ pipes: { length: n } }) => (n - (n >> 1)) * (n >> 1) - 1, breaks: 'Trying every useful left pipe with every useful right one. Each half has 50,000 of them.', catches: ['every-pair', 'only-useful-partners'] },
    { name: 'Largest size, one length in the middle', size: 100000, make: (r, n) => { const part = Math.floor(n / 3); return { pipes: r.list(n, (i) => (i < part ? n + 3 * i + r.int(2, 4) : i < n - part ? n + 1 : 3 * (i - n + part) + r.int(1, 3))) } }, want: ({ pipes: { length: n } }) => { const part = Math.floor(n / 3), middle = n - 2 * part; return part * part + 2 * part * middle - 1 - 2 * middle }, breaks: 'Walking anew from each useful left pipe. All of them have the same 33,334 pipes in every box.', catches: ['every-pair', 'only-useful-partners'] },
    { name: 'Largest size, useful pipes everywhere', size: 100000, make: (r, n) => { const wide = Math.max(1, n >> 4); return { pipes: r.list(n, (i) => { const at = Math.floor(i / 5); return i % 5 === 0 ? 4 * (at + wide) + 3 : i % 5 === 4 ? 4 * at + 1 : 4 * (at + r.int(0, wide)) + r.pick([1, 3]) }) } }, breaks: 'Changing the count of every right pipe one by one. A pipe in the middle lies in the boxes of thousands of them, and many are as long as a corner.', catches: ['every-pair', 'only-useful-partners'] },
  ],
  // Few different lengths, so that pipes of equal length lie on the edge of the box often
  random: (r, n = r.int(2, 8)) => ({ pipes: n > 8 ? r.ints(n, 1, 1000000000) : r.ints(n, 1, r.pick([4, 6, 20])) }),
  // A rising part of long pipes, a falling part in the middle, and a rising part of short ones
  worst: (n) => { const part = Math.floor(n / 3); return { pipes: range(0, n).map((i) => (i < part ? 2 * n + i : i < n - part ? 2 * n - i : i - n + part + 1)) } },

  approaches: [
    {
      id: 'every-pair',
      name: 'Swap every wrong pair and count',
      time: 'O(n³)', space: 'O(1)',
      cost: 'A row that stands backwards has n²/2 wrong pairs, and between two of them stand n/3 pipes on average. With 100,000 pipes that makes about 170 trillion looks.',
      idea: [
        'Swapping two pipes that stand rightly never helps. So try only the wrong pairs: a longer pipe on the left, a shorter one on the right.',
        'What does such a swap change? Pipes to the left or to the right of both places see the same two lengths as before. Only the pipes between the two places count.',
        'If the length of such a pipe lies between the two, it was wrong with both, and now it is right with both: 2 pairs are mended. If it is as long as one of the two, 1 pair is mended. If it is longer or shorter than both, nothing is won. And the two themselves are 1 more.',
      ],
      right: 'A swap only touches pairs in which one of the two pipes takes part. For the pipes outside nothing changes, and for a pipe between them the three cases cover every length. So the count is exact for each swap. Swapping two equal pipes changes nothing, swapping a right pair does the same backwards and makes the row worse, and all the others are tried.',
      use: 'For a few hundred pipes, and for checking the quicker ways on small rows.',
      views: { rack: { type: 'grid', label: 'places to the right, lengths upwards', look: 'table' } },
      *steps({ pipes }) {
        const n = pipes.length, rack = rackOf(pipes)
        let wrong = 0, best = 0, winner
        yield { at: 'begin', say: 'Each pipe is a dot: its place to the right, its length upwards. In a wrong pair the left dot is the higher one.', vars: { wrong, best }, rack }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          if (pipes[i] <= pipes[j]) continue
          const mended = 1 + sumOf(pipes, i, j), better = mended > best, inside = insideOf(pipes, i, j)
          wrong++
          if (better) { best = mended; winner = [i, j] }
          yield { at: ['pair', ...(j > i + 1 ? ['look'] : []), ...(inside.length ? ['add'] : []), 'keep'], say: `${pipes[i]} and ${pipes[j]}: ${boxSaid(pipes, i, j)}. With the two themselves the swap mends ${pairsOf(mended)}.`, vars: { wrong, mended, best }, rack: { ...rack, tone: boxTone(pipes, i, j) } }
        }
        yield { at: 'end', say: wrong ? `${pairsOf(wrong)} ${wrong === 1 ? 'is' : 'are'} wrong, and the best swap is ${pipes[winner[0]]} with ${pipes[winner[1]]}: ${wrong} − ${best} = ${wrong - best}.` : 'No pair is wrong, so nothing has to be swapped and the answer is 0.', vars: { wrong, best }, rack: { ...rack, tone: winner ? boxTone(pipes, ...winner, 'kept') : {} } }
        return wrong - best
      },
      code: {
        python: `
def fewest_wrong_pairs(pipes):
    wrong = best = 0                                     #@ begin
    for i, left in enumerate(pipes):
        for j in range(i + 1, len(pipes)):
            right = pipes[j]
            if left <= right:
                continue
            wrong += 1                                   #@ pair
            mended = 1                                   #@ pair
            for k in range(i + 1, j):                    #@ pair
                if right <= pipes[k] <= left:            #@ look
                    edge = pipes[k] == left or pipes[k] == right   #@ add
                    mended += 1 if edge else 2           #@ add
            best = max(best, mended)                     #@ keep
    return wrong - best                                  #@ end
`,
        js: `
function fewestWrongPairs(pipes) {
  let wrong = 0, best = 0;                               //@ begin
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) {
      const left = pipes[i], right = pipes[j];
      if (left <= right) continue;
      wrong++;                                           //@ pair
      let mended = 1;                                    //@ pair
      for (let k = i + 1; k < j; k++) {                  //@ pair
        if (right <= pipes[k] && pipes[k] <= left) {     //@ look
          const edge = pipes[k] === left || pipes[k] === right;   //@ add
          mended += edge ? 1 : 2;                        //@ add
        }
      }
      best = Math.max(best, mended);                     //@ keep
    }
  }
  return wrong - best;                                   //@ end
}
`,
        java: `
class Solution {
  static long fewestWrongPairs(int[] pipes) {
    long wrong = 0, best = 0;                            //@ begin
    for (int i = 0; i < pipes.length; i++) {
      for (int j = i + 1; j < pipes.length; j++) {
        int left = pipes[i], right = pipes[j];
        if (left <= right) continue;
        wrong++;                                         //@ pair
        long mended = 1;                                 //@ pair
        for (int k = i + 1; k < j; k++) {                //@ pair
          if (right <= pipes[k] && pipes[k] <= left) {   //@ look
            boolean edge = pipes[k] == left || pipes[k] == right;   //@ add
            mended += edge ? 1 : 2;                      //@ add
          }
        }
        best = Math.max(best, mended);                   //@ keep
      }
    }
    return wrong - best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long fewestWrongPairs(const vector<int>& pipes) {
  long long wrong = 0, best = 0;                         //@ begin
  int n = pipes.size();
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      int left = pipes[i], right = pipes[j];
      if (left <= right) continue;
      wrong++;                                           //@ pair
      long long mended = 1;                              //@ pair
      for (int k = i + 1; k < j; k++) {                  //@ pair
        if (right <= pipes[k] && pipes[k] <= left) {     //@ look
          bool edge = pipes[k] == left || pipes[k] == right;   //@ add
          mended += edge ? 1 : 2;                        //@ add
        }
      }
      best = max(best, mended);                          //@ keep
    }
  }
  return wrong - best;                                   //@ end
}
`,
      },
    },
    {
      id: 'only-useful-partners',
      name: 'Try only the partners that can win',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'Half of the pipes can be useful on the left, and from each of them you walk over all the others behind it. Every pipe that goes into the tree takes up to 17 steps, so 100,000 pipes need billions of steps.',
      idea: [
        'Suppose a pipe that is at least as long stands to the left of your left pipe. Then take that one instead: the box only grows, and nothing falls out of it. So on the left only those pipes are useful that are longer than all before them. On the right only those that are shorter than all behind them.',
        'From each useful left pipe walk to the right and put every pipe you pass into a Fenwick tree, by its rank. At a useful right pipe the tree knows how many of them have a length between the two.',
        'Ask twice, once without the lengths of the two corners and once with them. In the sum a pipe inside the box counts 2, and one on its upper or lower edge counts 1, just as it has to be.',
      ],
      right: 'Let the left pipe of the best swap have a pipe before it that is at least as long. With that one as the corner every pipe in the box still counts at least as much, and the old corner lies in the box now and counts too. So the swap would be better than the best one, which cannot be. On the right side it is the same. Hence the best swap is among those tried. Pipes longer than the left corner never count, and so they stay out of the tree.',
      use: 'When few pipes are useful. In a row by chance only about a dozen of 100,000 are longer than all before them.',
      views: { rack: { type: 'grid', label: 'places to the right, lengths upwards', look: 'table' }, passed: { type: 'grid', label: 'passed since the left pipe, by length', look: 'table' } },
      *steps({ pipes }) {
        const n = pipes.length, rack = rackOf(pipes), lengths = lengthsOf(pipes).reverse(), rank = (k) => lengths.indexOf(pipes[k]) + 1, wrong = wrongIn(pipes), rights = rightsOf(pipes)
        const table = (seen) => ({ rows: [lengths.map((h) => seen.filter((k) => pipes[k] === h).length)], top: lengths.map(String), left: ['passed'] })
        let best = 0, winner
        yield { at: 'start', say: `Count the wrong pairs first, with the same kind of tree: ${wrong}.`, vars: { wrong }, rack, passed: table([]) }
        yield { at: 'useful', say: `Shorter than all behind ${rights.length > 1 ? 'them' : 'it'}: ${listed(rights.map((k) => pipes[k]))}. Only ${rights.length > 1 ? 'these are' : 'this one is'} useful on the right.`, vars: { wrong, best }, rack: { ...rack, tone: { pair: rights.map((k) => dot(pipes, k)) } }, passed: table([]) }
        for (const i of leftsOf(pipes)) {
          yield { at: 'left', say: rights.some((k) => k > i && pipes[k] < pipes[i]) ? `${pipes[i]} is longer than all before it, so it is useful on the left. Empty the tree and walk to the right.` : `${pipes[i]} is longer than all before it, but nothing shorter stands behind it. No swap for this one.`, vars: { left: rank(i), longest: rank(i), best }, rack: { ...rack, tone: { now: [dot(pipes, i)], gone: range(0, i).map((k) => dot(pipes, k)) } }, passed: table([]) }
          for (const j of rights.filter((k) => k > i && pipes[k] < pipes[i])) {
            const inside = sumOf(pipes, i, j), better = 1 + inside > best
            if (better) { best = 1 + inside; winner = [i, j] }
            yield { at: 'ask', say: `${pipes[i]} with ${pipes[j]}: ${boxSaid(pipes, i, j)}. The swap mends ${1 + inside}${better ? '' : ', no more than before'}.`, vars: { left: rank(i), right: rank(j), inside, best }, rack: { ...rack, tone: boxTone(pipes, i, j) }, passed: table(range(i + 1, j).filter((k) => pipes[k] <= pipes[i])) }
          }
        }
        yield { at: 'end', say: best ? `The best swap is ${pipes[winner[0]]} with ${pipes[winner[1]]}, and ${wrong} − ${best} = ${wrong - best} wrong ${wrong - best === 1 ? 'pair is' : 'pairs are'} left.` : 'No useful left pipe has a shorter one behind it. Nothing is wrong, and the answer is 0.', vars: { wrong, best }, rack: { ...rack, tone: winner ? boxTone(pipes, ...winner, 'kept') : {} }, passed: table([]) }
        return wrong - best
      },
      code: {
        python: `
def add(tree, i):
    while i < len(tree):
        tree[i] += 1
        i += i & -i

def up_to(tree, i):
    count = 0
    while i > 0:
        count += tree[i]
        i -= i & -i
    return count

def fewest_wrong_pairs(pipes):
    ranks = {length: r + 1 for r, length in enumerate(sorted(set(pipes)))}   #@ start
    row, size = [ranks[length] for length in pipes], len(ranks) + 1   #@ start
    tree, wrong = [0] * size, 0                          #@ start
    for k, rank in enumerate(row):                       #@ start
        wrong += k - up_to(tree, rank)                   #@ start
        add(tree, rank)                                  #@ start
    useful, shortest = [False] * len(row), size          #@ useful
    for k in range(len(row) - 1, -1, -1):                #@ useful
        if row[k] < shortest:                            #@ useful
            useful[k], shortest = True, row[k]           #@ useful
    best = longest = 0                                   #@ useful
    for i, left in enumerate(row):
        if left <= longest:                              #@ left
            continue
        longest, tree = left, [0] * size                 #@ left
        for j in range(i + 1, len(row)):
            right = row[j]                               #@ ask
            if right > left:                             #@ ask
                continue
            if useful[j] and right < left:               #@ ask
                inside = up_to(tree, left - 1) - up_to(tree, right)    #@ ask
                inside += up_to(tree, left) - up_to(tree, right - 1)   #@ ask
                best = max(best, 1 + inside)             #@ ask
            add(tree, right)
    return wrong - best                                  #@ end
`,
        js: `
function add(tree, i) {
  for (; i < tree.length; i += i & -i) tree[i]++;
}

function upTo(tree, i) {
  let count = 0;
  for (; i > 0; i -= i & -i) count += tree[i];
  return count;
}

function fewestWrongPairs(pipes) {
  const lengths = [...new Set(pipes)].sort((a, b) => a - b);   //@ start
  const ranks = new Map(lengths.map((length, r) => [length, r + 1]));   //@ start
  const row = pipes.map((length) => ranks.get(length)), size = lengths.length + 1;   //@ start
  let tree = new Int32Array(size), wrong = 0;            //@ start
  row.forEach((rank, k) => {                             //@ start
    wrong += k - upTo(tree, rank);                       //@ start
    add(tree, rank);                                     //@ start
  });
  const useful = row.map(() => false);                   //@ useful
  let shortest = size, longest = 0, best = 0;            //@ useful
  for (let k = row.length - 1; k >= 0; k--) {            //@ useful
    if (row[k] < shortest) {                             //@ useful
      useful[k] = true;                                  //@ useful
      shortest = row[k];                                 //@ useful
    }
  }
  for (let i = 0; i < row.length; i++) {
    const left = row[i];                                 //@ left
    if (left <= longest) continue;                       //@ left
    longest = left;                                      //@ left
    tree = new Int32Array(size);                         //@ left
    for (let j = i + 1; j < row.length; j++) {
      const right = row[j];                              //@ ask
      if (right > left) continue;                        //@ ask
      if (useful[j] && right < left) {                   //@ ask
        let inside = upTo(tree, left - 1) - upTo(tree, right);   //@ ask
        inside += upTo(tree, left) - upTo(tree, right - 1);   //@ ask
        best = Math.max(best, 1 + inside);               //@ ask
      }
      add(tree, right);
    }
  }
  return wrong - best;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static void add(int[] tree, int i) {
    for (; i < tree.length; i += i & -i) tree[i]++;
  }

  static int upTo(int[] tree, int i) {
    int count = 0;
    for (; i > 0; i -= i & -i) count += tree[i];
    return count;
  }

  static long fewestWrongPairs(int[] pipes) {
    int[] lengths = Arrays.stream(pipes).sorted().distinct().toArray();   //@ start
    int n = pipes.length, size = lengths.length + 1;     //@ start
    int[] row = new int[n], tree = new int[size];        //@ start
    long wrong = 0, best = 0;                            //@ start
    for (int k = 0; k < n; k++) {                        //@ start
      row[k] = Arrays.binarySearch(lengths, pipes[k]) + 1;   //@ start
      wrong += k - upTo(tree, row[k]);                   //@ start
      add(tree, row[k]);                                 //@ start
    }
    boolean[] useful = new boolean[n];                   //@ useful
    int shortest = size, longest = 0;                    //@ useful
    for (int k = n - 1; k >= 0; k--) {                   //@ useful
      if (row[k] < shortest) {                           //@ useful
        useful[k] = true;                                //@ useful
        shortest = row[k];                               //@ useful
      }
    }
    for (int i = 0; i < n; i++) {
      int left = row[i];                                 //@ left
      if (left <= longest) continue;                     //@ left
      longest = left;                                    //@ left
      Arrays.fill(tree, 0);                              //@ left
      for (int j = i + 1; j < n; j++) {
        int right = row[j];                              //@ ask
        if (right > left) continue;                      //@ ask
        if (useful[j] && right < left) {                 //@ ask
          long inside = upTo(tree, left - 1) - upTo(tree, right);   //@ ask
          inside += upTo(tree, left) - upTo(tree, right - 1);   //@ ask
          best = Math.max(best, 1 + inside);             //@ ask
        }
        add(tree, right);
      }
    }
    return wrong - best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void add(vector<int>& tree, int i) {
  for (; i < (int)tree.size(); i += i & -i) tree[i]++;
}

int upTo(const vector<int>& tree, int i) {
  int count = 0;
  for (; i > 0; i -= i & -i) count += tree[i];
  return count;
}

long long fewestWrongPairs(const vector<int>& pipes) {
  vector<int> lengths = pipes, row;                      //@ start
  sort(lengths.begin(), lengths.end());                  //@ start
  lengths.erase(unique(lengths.begin(), lengths.end()), lengths.end());   //@ start
  int n = pipes.size(), size = lengths.size() + 1;       //@ start
  vector<int> tree(size, 0);                             //@ start
  long long wrong = 0, best = 0;                         //@ start
  for (int k = 0; k < n; k++) {                          //@ start
    row.push_back(upper_bound(lengths.begin(), lengths.end(), pipes[k]) - lengths.begin());   //@ start
    wrong += k - upTo(tree, row[k]);                     //@ start
    add(tree, row[k]);                                   //@ start
  }
  vector<bool> useful(n, false);                         //@ useful
  int shortest = size, longest = 0;                      //@ useful
  for (int k = n - 1; k >= 0; k--) {                     //@ useful
    if (row[k] < shortest) {                             //@ useful
      useful[k] = true;                                  //@ useful
      shortest = row[k];                                 //@ useful
    }
  }
  for (int i = 0; i < n; i++) {
    int left = row[i];                                   //@ left
    if (left <= longest) continue;                       //@ left
    longest = left;                                      //@ left
    fill(tree.begin(), tree.end(), 0);                   //@ left
    for (int j = i + 1; j < n; j++) {
      int right = row[j];                                //@ ask
      if (right > left) continue;                        //@ ask
      if (useful[j] && right < left) {                   //@ ask
        long long inside = upTo(tree, left - 1) - upTo(tree, right);   //@ ask
        inside += upTo(tree, left) - upTo(tree, right - 1);   //@ ask
        best = max(best, 1 + inside);                    //@ ask
      }
      add(tree, right);
    }
  }
  return wrong - best;                                   //@ end
}
`,
      },
    },
    {
      id: 'sweep-over-the-left-pipes',
      name: 'Sweep over the left pipes with a segment tree',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each pipe makes at most 8 changes in the segment tree, and a change goes up 17 levels. For 100,000 pipes these are fewer than 14 million steps. Sorting and counting the wrong pairs add little.',
      idea: [
        'Turn the question round: take one pipe from the middle and ask in which boxes it lies. Its left partner stands before it and is longer. In the list of useful left pipes those are neighbours, because that list rises. On the right it is the same with the shorter ones behind it.',
        'So each pipe gives something to one stretch of right pipes, for as long as the left pipe is in its stretch. Do that in two rounds of 1 each: in the first the left pipe may be as long as this one, in the second the right one. Inside the box that makes 2, on the edge 1.',
        'Now go through the useful left pipes in order. A segment tree over the useful right pipes holds +1 where a stretch begins and −1 behind its end. The sum from the left end up to a right pipe is what lies in its box, and each node keeps the largest such sum of its part. The top node then has the fullest box.',
      ],
      right: 'The best swap has two useful corners, as shown before. For such a pair the pipes in the box are exactly those whose two stretches hold the left and the right corner: before the pipe and longer, behind it and shorter. Each one is noted where the left pipe enters its stretch and taken back where it leaves it. So whenever all changes of a left pipe are made, the sums are the contents of its boxes, and the largest over all left pipes is the fullest box of all.',
      use: 'For every size. The same turn helps whenever many pairs are asked and one element counts for a whole rectangle of them.',
      views: { rack: { type: 'grid', label: 'places to the right, lengths upwards', look: 'table' }, boxes: { type: 'grid', label: 'in the box of a left and a right pipe', look: 'table' } },
      *steps({ pipes }) {
        const n = pipes.length, rack = rackOf(pipes), wrong = wrongIn(pipes), lefts = leftsOf(pipes), rights = rightsOf(pipes), name = (k) => String(pipes[k])
        const table = (cell, tone = {}) => ({ rows: lefts.map((i, y) => rights.map((j, x) => cell(i, j, y, x))), left: lefts.map(name), top: rights.map(name), tone }), fits = (i, j) => i < j && pipes[i] > pipes[j]
        const gives = (i, j, k) => (fits(i, j) && insideOf(pipes, i, j).includes(k) ? countsFor(pipes, i, j, k) : 0)
        yield { at: ['start', ...(wrong ? [] : ['sorted'])], say: wrong ? `Replace the lengths by their ranks and count the wrong pairs: ${wrong}.` : 'Count the wrong pairs: there is none. So nothing has to be swapped, and the answer is 0.', vars: { wrong }, rack, boxes: table(() => '') }
        if (!wrong) return 0
        yield { at: 'partners', say: `Useful on the left: ${listed(lefts.map(name))}, longer than all before. Useful on the right: ${listed(rights.map(name))}, shorter than all behind.`, vars: { wrong }, rack: { ...rack, tone: { now: lefts.filter((k) => !rights.includes(k)).map((k) => dot(pipes, k)), pair: rights.filter((k) => !lefts.includes(k)).map((k) => dot(pipes, k)), kept: lefts.filter((k) => rights.includes(k)).map((k) => dot(pipes, k)) } }, boxes: table(() => '') }
        for (const k of range(0, n).filter((p) => !lefts.includes(p))) {
          const cells = lefts.flatMap((i, y) => rights.flatMap((j, x) => (gives(i, j, k) ? [[y, x]] : [])))
          if (!cells.length) continue
          const from = [...new Set(cells.map(([y]) => pipes[lefts[y]]))], to = [...new Set(cells.map(([, x]) => pipes[rights[x]]))]
          yield { at: 'note', say: `${pipes[k]} at place ${k + 1}, counted from 1, lies in the boxes from ${listed(from)} to ${listed(to)}. Note where its stretches begin and end.`, vars: { wrong }, rack: { ...rack, tone: { now: [dot(pipes, k)], kept: [...new Set(cells.flatMap(([y, x]) => [lefts[y], rights[x]]))].map((p) => dot(pipes, p)) } }, boxes: table((i, j) => (gives(i, j, k) ? `+${gives(i, j, k)}` : ''), { pair: cells }) }
        }
        let fullest = 0, winner
        for (const [y, i] of lefts.entries()) {
          const sums = rights.map((j) => (fits(i, j) ? sumOf(pipes, i, j) : 0)), most = Math.max(...sums), x = sums.indexOf(most), better = most > fullest
          const before = y ? rights.map((j) => (fits(lefts[y - 1], j) ? sumOf(pipes, lefts[y - 1], j) : 0)) : [], moved = rights.some((_, c) => sums[c] !== (before[c] ?? 0))
          if (better || !winner) if (fits(i, rights[x])) winner = [i, rights[x], y, x]
          fullest = Math.max(fullest, most)
          yield { at: [...(moved ? ['change'] : []), 'sweep'], say: most ? `Left pipe ${pipes[i]}: the fullest box goes to ${pipes[rights[x]]} and holds ${most}${better ? '' : ', no more than before'}.` : `Left pipe ${pipes[i]}: none of its boxes holds anything.`, vars: { wrong, fullest }, rack: { ...rack, tone: most ? boxTone(pipes, i, rights[x]) : { now: [dot(pipes, i)] } }, boxes: table((_, j, row) => (row > y ? '' : fits(lefts[row], j) ? sumOf(pipes, lefts[row], j) : 0), { now: [[y, x]], kept: range(0, y).flatMap((row) => rights.map((_, c) => [row, c])) }) }
        }
        yield { at: 'end', say: `The fullest box holds ${fullest}, and the two corners are 1 more: ${wrong} − 1 − ${fullest} = ${wrong - 1 - fullest}.`, vars: { wrong, fullest }, rack: { ...rack, tone: winner ? boxTone(pipes, winner[0], winner[1], 'kept') : {} }, boxes: table((i, j) => (fits(i, j) ? sumOf(pipes, i, j) : 0), winner && fullest ? { good: [[winner[2], winner[3]]] } : {}) }
        return wrong - 1 - fullest
      },
      code: {
        python: `
from itertools import accumulate

def count_wrong(row, size):
    tree, wrong = [0] * (size + 1), 0
    for k, rank in enumerate(row):
        i, wrong = rank, wrong + k
        while i > 0:
            wrong -= tree[i]
            i -= i & -i
        while rank <= size:
            tree[rank] += 1
            rank += rank & -rank
    return wrong

def fewest_wrong_pairs(pipes):
    ranks = {length: r + 1 for r, length in enumerate(sorted(set(pipes)))}   #@ start
    row, n, size = [ranks[length] for length in pipes], len(pipes), len(ranks)   #@ start
    wrong = count_wrong(row, size)                       #@ start
    if wrong == 0:                                       #@ start
        return 0                                         #@ sorted
    is_left, is_right = [False] * n, [False] * n         #@ partners
    lefts, rights = [0] * (size + 2), [0] * (size + 2)   #@ partners
    longest, shortest = 0, size + 1                      #@ partners
    for k in range(n):                                   #@ partners
        if row[k] > longest:                             #@ partners
            longest, is_left[k], lefts[row[k] + 1] = row[k], True, 1   #@ partners
    for k in range(n - 1, -1, -1):                       #@ partners
        if row[k] < shortest:                            #@ partners
            shortest, is_right[k], rights[row[k] + 1] = row[k], True, 1   #@ partners
    # From here on lefts[r] is the number of useful left pipes with a rank below r
    lefts, rights = list(accumulate(lefts)), list(accumulate(rights))   #@ partners
    changes = [{} for _ in range(lefts[-1] + 1)]         #@ partners
    ahead = behind = 0                                   #@ partners
    for k, rank in enumerate(row):
        ahead += is_left[k]                              #@ note
        behind += is_right[k]                            #@ note
        for edge in range(0 if not is_left[k] else 2, 2):   #@ note
            first, stop = lefts[rank + edge], rights[rank + edge]   #@ note
            if first < ahead and behind < stop:          #@ note
                for at, sign in (changes[first], 1), (changes[ahead], -1):   #@ note
                    at[behind] = at.get(behind, 0) + sign   #@ note
                    at[stop] = at.get(stop, 0) - sign    #@ note
    leaves, fullest = 1, 0
    while leaves <= rights[-1]:
        leaves *= 2
    total, most = [0] * (2 * leaves), [0] * (2 * leaves)
    for now in changes:
        for column, change in now.items():
            if change:
                node = column + leaves                   #@ change
                total[node] += change                    #@ change
                most[node] += change                     #@ change
                while node > 1:                          #@ change
                    node //= 2                           #@ change
                    total[node] += change                #@ change
                    low, high = most[2 * node], total[2 * node] + most[2 * node + 1]   #@ change
                    most[node] = low if low > high else high   #@ change
        fullest = max(fullest, most[1])                  #@ sweep
    return wrong - 1 - fullest                           #@ end
`,
        js: `
function countWrong(row, size) {
  const tree = new Int32Array(size + 1);
  let wrong = 0;
  row.forEach((rank, k) => {
    wrong += k;
    for (let i = rank; i > 0; i -= i & -i) wrong -= tree[i];
    for (let i = rank; i <= size; i += i & -i) tree[i]++;
  });
  return wrong;
}

function fewestWrongPairs(pipes) {
  const lengths = [...new Set(pipes)].sort((a, b) => a - b);   //@ start
  const ranks = new Map(lengths.map((length, r) => [length, r + 1]));   //@ start
  const row = pipes.map((length) => ranks.get(length));  //@ start
  const n = row.length, size = lengths.length;           //@ start
  const wrong = countWrong(row, size);                   //@ start
  if (wrong === 0) {                                     //@ start
    return 0;                                            //@ sorted
  }
  const isLeft = new Uint8Array(n), isRight = new Uint8Array(n);   //@ partners
  const lefts = new Int32Array(size + 2), rights = new Int32Array(size + 2);   //@ partners
  let longest = 0, shortest = size + 1;                  //@ partners
  for (let k = 0; k < n; k++) {                          //@ partners
    if (row[k] > longest) {                              //@ partners
      longest = row[k];                                  //@ partners
      isLeft[k] = lefts[longest + 1] = 1;                //@ partners
    }
  }
  for (let k = n - 1; k >= 0; k--) {                     //@ partners
    if (row[k] < shortest) {                             //@ partners
      shortest = row[k];                                 //@ partners
      isRight[k] = rights[shortest + 1] = 1;             //@ partners
    }
  }
  // From here on lefts[r] is the number of useful left pipes with a rank below r
  for (let r = 1; r < size + 2; r++) {                   //@ partners
    lefts[r] += lefts[r - 1];                            //@ partners
    rights[r] += rights[r - 1];                          //@ partners
  }
  const changes = Array.from({ length: lefts[size + 1] + 1 }, () => []);   //@ partners
  let ahead = 0, behind = 0;                             //@ partners
  for (let k = 0; k < n; k++) {
    ahead += isLeft[k];                                  //@ note
    behind += isRight[k];                                //@ note
    for (let edge = 0; edge < 2 && !isLeft[k]; edge++) { //@ note
      const first = lefts[row[k] + edge], stop = rights[row[k] + edge];   //@ note
      if (first < ahead && behind < stop) {              //@ note
        changes[first].push([behind, 1], [stop, -1]);    //@ note
        changes[ahead].push([behind, -1], [stop, 1]);    //@ note
      }
    }
  }
  let leaves = 1, fullest = 0;
  while (leaves <= rights[size + 1]) leaves *= 2;
  const total = new Int32Array(2 * leaves), most = new Int32Array(2 * leaves);
  for (const now of changes) {
    for (const [column, change] of now) {
      let node = column + leaves;                        //@ change
      total[node] += change;                             //@ change
      most[node] += change;                              //@ change
      while (node > 1) {                                 //@ change
        node >>= 1;                                      //@ change
        total[node] += change;                           //@ change
        most[node] = Math.max(most[2 * node], total[2 * node] + most[2 * node + 1]);   //@ change
      }
    }
    fullest = Math.max(fullest, most[1]);                //@ sweep
  }
  return wrong - 1 - fullest;                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countWrong(int[] row, int size) {
    int[] tree = new int[size + 1];
    long wrong = 0;
    for (int k = 0; k < row.length; k++) {
      wrong += k;
      for (int i = row[k]; i > 0; i -= i & -i) wrong -= tree[i];
      for (int i = row[k]; i <= size; i += i & -i) tree[i]++;
    }
    return wrong;
  }

  static long fewestWrongPairs(int[] pipes) {
    int[] lengths = Arrays.stream(pipes).sorted().distinct().toArray();   //@ start
    int n = pipes.length, size = lengths.length;         //@ start
    int[] row = new int[n];                              //@ start
    for (int k = 0; k < n; k++) row[k] = Arrays.binarySearch(lengths, pipes[k]) + 1;   //@ start
    long wrong = countWrong(row, size);                  //@ start
    if (wrong == 0) {                                    //@ start
      return 0;                                          //@ sorted
    }
    boolean[] isLeft = new boolean[n], isRight = new boolean[n];   //@ partners
    int[] lefts = new int[size + 2], rights = new int[size + 2];   //@ partners
    int longest = 0, shortest = size + 1;                //@ partners
    for (int k = 0; k < n; k++) {                        //@ partners
      if (row[k] > longest) {                            //@ partners
        longest = row[k];                                //@ partners
        isLeft[k] = true;                                //@ partners
        lefts[longest + 1] = 1;                          //@ partners
      }
    }
    for (int k = n - 1; k >= 0; k--) {                   //@ partners
      if (row[k] < shortest) {                           //@ partners
        shortest = row[k];                               //@ partners
        isRight[k] = true;                               //@ partners
        rights[shortest + 1] = 1;                        //@ partners
      }
    }
    // From here on lefts[r] is the number of useful left pipes with a rank below r
    for (int r = 1; r < size + 2; r++) {                 //@ partners
      lefts[r] += lefts[r - 1];                          //@ partners
      rights[r] += rights[r - 1];                        //@ partners
    }
    List<List<int[]>> changes = new ArrayList<>();       //@ partners
    for (int i = 0; i <= lefts[size + 1]; i++) changes.add(new ArrayList<>());   //@ partners
    int ahead = 0, behind = 0;                           //@ partners
    for (int k = 0; k < n; k++) {
      if (isLeft[k]) ahead++;                            //@ note
      if (isRight[k]) behind++;                          //@ note
      for (int edge = 0; edge < 2 && !isLeft[k]; edge++) {   //@ note
        int first = lefts[row[k] + edge], stop = rights[row[k] + edge];   //@ note
        if (first < ahead && behind < stop) {            //@ note
          changes.get(first).add(new int[] {behind, 1}); //@ note
          changes.get(first).add(new int[] {stop, -1});  //@ note
          changes.get(ahead).add(new int[] {behind, -1});   //@ note
          changes.get(ahead).add(new int[] {stop, 1});   //@ note
        }
      }
    }
    int leaves = 1, fullest = 0;
    while (leaves <= rights[size + 1]) leaves *= 2;
    int[] total = new int[2 * leaves], most = new int[2 * leaves];
    for (List<int[]> now : changes) {
      for (int[] pair : now) {
        int node = pair[0] + leaves, change = pair[1];   //@ change
        total[node] += change;                           //@ change
        most[node] += change;                            //@ change
        while (node > 1) {                               //@ change
          node /= 2;                                     //@ change
          total[node] += change;                         //@ change
          most[node] = Math.max(most[2 * node], total[2 * node] + most[2 * node + 1]);   //@ change
        }
      }
      fullest = Math.max(fullest, most[1]);              //@ sweep
    }
    return wrong - 1 - fullest;                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

long long countWrong(const vector<int>& row, int size) {
  vector<int> tree(size + 1, 0);
  long long wrong = 0;
  for (int k = 0; k < (int)row.size(); k++) {
    wrong += k;
    for (int i = row[k]; i > 0; i -= i & -i) wrong -= tree[i];
    for (int i = row[k]; i <= size; i += i & -i) tree[i]++;
  }
  return wrong;
}

long long fewestWrongPairs(const vector<int>& pipes) {
  vector<int> lengths = pipes, row;                      //@ start
  sort(lengths.begin(), lengths.end());                  //@ start
  lengths.erase(unique(lengths.begin(), lengths.end()), lengths.end());   //@ start
  for (int length : pipes) {                             //@ start
    row.push_back(upper_bound(lengths.begin(), lengths.end(), length) - lengths.begin());   //@ start
  }
  int n = pipes.size(), size = lengths.size();           //@ start
  long long wrong = countWrong(row, size);               //@ start
  if (wrong == 0) {                                      //@ start
    return 0;                                            //@ sorted
  }
  vector<int> isLeft(n, 0), isRight(n, 0);               //@ partners
  vector<int> lefts(size + 2, 0), rights(size + 2, 0);   //@ partners
  int longest = 0, shortest = size + 1;                  //@ partners
  for (int k = 0; k < n; k++) {                          //@ partners
    if (row[k] > longest) {                              //@ partners
      longest = row[k];                                  //@ partners
      isLeft[k] = lefts[longest + 1] = 1;                //@ partners
    }
  }
  for (int k = n - 1; k >= 0; k--) {                     //@ partners
    if (row[k] < shortest) {                             //@ partners
      shortest = row[k];                                 //@ partners
      isRight[k] = rights[shortest + 1] = 1;             //@ partners
    }
  }
  // From here on lefts[r] is the number of useful left pipes with a rank below r
  for (int r = 1; r < size + 2; r++) {                   //@ partners
    lefts[r] += lefts[r - 1];                            //@ partners
    rights[r] += rights[r - 1];                          //@ partners
  }
  vector<vector<pair<int, int>>> changes(lefts[size + 1] + 1);   //@ partners
  int ahead = 0, behind = 0;                             //@ partners
  for (int k = 0; k < n; k++) {
    ahead += isLeft[k];                                  //@ note
    behind += isRight[k];                                //@ note
    for (int edge = 0; edge < 2 && !isLeft[k]; edge++) { //@ note
      int first = lefts[row[k] + edge], stop = rights[row[k] + edge];   //@ note
      if (first < ahead && behind < stop) {              //@ note
        changes[first].push_back({behind, 1});           //@ note
        changes[first].push_back({stop, -1});            //@ note
        changes[ahead].push_back({behind, -1});          //@ note
        changes[ahead].push_back({stop, 1});             //@ note
      }
    }
  }
  int leaves = 1, fullest = 0;
  while (leaves <= rights[size + 1]) leaves *= 2;
  vector<int> total(2 * leaves, 0), most(2 * leaves, 0);
  for (auto& now : changes) {
    for (auto& [column, change] : now) {
      int node = column + leaves;                        //@ change
      total[node] += change;                             //@ change
      most[node] += change;                              //@ change
      while (node > 1) {                                 //@ change
        node /= 2;                                       //@ change
        total[node] += change;                           //@ change
        most[node] = max(most[2 * node], total[2 * node] + most[2 * node + 1]);   //@ change
      }
    }
    fullest = max(fullest, most[1]);                     //@ sweep
  }
  return wrong - 1 - fullest;                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Swaps only two neighbours',
      js: `
function fewestWrongPairs(pipes) {
  let wrong = 0;
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) if (pipes[i] > pipes[j]) wrong++;
  }
  return Math.max(0, wrong - 1);
}
`,
    },
    {
      name: 'Swaps the two that differ most',
      js: `
function wrongPairs(pipes) {
  let wrong = 0;
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) if (pipes[i] > pipes[j]) wrong++;
  }
  return wrong;
}

function fewestWrongPairs(pipes) {
  let most = 0, apart = 0, from = 0, to = 0;
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) {
      const differs = pipes[i] - pipes[j];
      if (differs > most || (differs === most && differs > 0 && j - i > apart)) {
        [most, apart, from, to] = [differs, j - i, i, j];
      }
    }
  }
  const after = [...pipes];
  [after[from], after[to]] = [after[to], after[from]];
  return wrongPairs(after);
}
`,
    },
    {
      name: 'Swaps the two that stand farthest apart',
      js: `
function wrongPairs(pipes) {
  let wrong = 0;
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) if (pipes[i] > pipes[j]) wrong++;
  }
  return wrong;
}

function fewestWrongPairs(pipes) {
  let apart = 0, most = 0, from = 0, to = 0;
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) {
      const differs = pipes[i] - pipes[j];
      if (differs > 0 && (j - i > apart || (j - i === apart && differs > most))) {
        [apart, most, from, to] = [j - i, differs, i, j];
      }
    }
  }
  const after = [...pipes];
  [after[from], after[to]] = [after[to], after[from]];
  return wrongPairs(after);
}
`,
    },
    {
      name: 'Counts every pipe in the box once',
      js: `
function fewestWrongPairs(pipes) {
  let wrong = 0, best = 0;
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) {
      if (pipes[i] <= pipes[j]) continue;
      wrong++;
      let mended = 1;
      for (let k = i + 1; k < j; k++) {
        if (pipes[j] <= pipes[k] && pipes[k] <= pipes[i]) mended++;
      }
      best = Math.max(best, mended);
    }
  }
  return wrong - best;
}
`,
    },
    {
      name: 'Leaves out pipes as long as one of the two',
      js: `
function fewestWrongPairs(pipes) {
  let wrong = 0, best = 0;
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) {
      if (pipes[i] <= pipes[j]) continue;
      wrong++;
      let mended = 1;
      for (let k = i + 1; k < j; k++) {
        if (pipes[j] < pipes[k] && pipes[k] < pipes[i]) mended += 2;
      }
      best = Math.max(best, mended);
    }
  }
  return wrong - best;
}
`,
    },
    {
      name: 'Counts pipes of equal length twice',
      js: `
function fewestWrongPairs(pipes) {
  let wrong = 0, best = 0;
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) {
      if (pipes[i] <= pipes[j]) continue;
      wrong++;
      let mended = 1;
      for (let k = i + 1; k < j; k++) {
        if (pipes[j] <= pipes[k] && pipes[k] <= pipes[i]) mended += 2;
      }
      best = Math.max(best, mended);
    }
  }
  return wrong - best;
}
`,
    },
    {
      name: 'Swaps even when nothing is wrong',
      js: `
function wrongPairs(pipes) {
  let wrong = 0;
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) if (pipes[i] > pipes[j]) wrong++;
  }
  return wrong;
}

function fewestWrongPairs(pipes) {
  let best = Infinity;
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) {
      const after = [...pipes];
      [after[i], after[j]] = [after[j], after[i]];
      best = Math.min(best, wrongPairs(after));
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Swapping two neighbours', text: 'That mends one pair and never more. Two pipes far apart also settle the matter for the pipes between them.', wrong: 'Swaps only two neighbours', shows: { pipes: [60, 50, 40, 30, 20, 10] } },
    { title: 'Taking the largest difference', text: '66 and 24 differ most, but they are neighbours, so their swap mends 1 pair. Between 66 and 38 stand 57 and 45, and that swap mends 5.', wrong: 'Swaps the two that differ most', shows: { pipes: [11, 66, 24, 57, 45, 38] } },
    { title: 'Counting each pipe in the box once', text: 'A pipe of a length between the two was wrong with the left one and with the right one. Both pairs are mended, so it counts 2.', wrong: 'Counts every pipe in the box once', shows: { pipes: [22, 18, 13, 5] } },
    { title: 'Equal lengths count nothing', text: 'The 7 in the middle is as long as the first one, but it was wrong with the 2 at the end. That pair is mended.', wrong: 'Leaves out pipes as long as one of the two', shows: { pipes: [7, 7, 7, 2] } },
    { title: 'Equal lengths count 2', text: 'The two 4 in the middle were wrong with the 9 only, and never with the last 4. Counted twice, −2 wrong pairs would be left here.', wrong: 'Counts pipes of equal length twice', shows: { pipes: [9, 4, 4, 4] } },
    { title: 'Having to swap', text: 'If all lengths differ and stand in order, every swap does harm. You may leave the row as it is.', wrong: 'Swaps even when nothing is wrong', shows: { pipes: [3, 8, 14, 20, 27] } },
  ],
  questions: [
    { q: 'How do I find out which two pipes to swap?', a: 'Let each node of the segment tree also keep the place of its largest sum. Whenever the fullest box gets fuller, note the left pipe of this moment and that place.' },
    { q: 'Why are the useful left pipes in order by themselves?', a: 'Each one is longer than all before it, so their lengths rise from left to right. That is why all those that stand before a pipe and are longer than it are side by side in the list.' },
    { q: 'Is there a way without a segment tree?', a: 'Yes. If the left pipe moves to the right, its best right partner never moves to the left. So you can find the partner of the middle left pipe first and then split both lists there.' },
    { q: 'And if two swaps are allowed?', a: 'Taking the best swap twice can be worse than the best two together, because the first one changes the boxes of the second. This solution does not carry over.' },
  ],
  related: ['count-the-inversions', 'points-inside-many-rectangles', 'can-turning-three-neighbours-sort-it', 'cheapest-swaps-to-sort'],
}
