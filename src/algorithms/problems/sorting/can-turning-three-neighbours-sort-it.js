const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const few = (xs) => (xs.length > 5 ? `${xs.slice(0, 4).join(', ')} and ${xs.length - 4} more` : listed(xs))
// The places of two crates with the same weight, if there are any
const twinsOf = (row) => { const at = new Map(); for (const [i, w] of row.entries()) { if (at.has(w)) return [at.get(w), i]; at.set(w, i) } return undefined }
const sameWeight = (row, [i]) => `Two crates weigh ${row[i]}. If they traded places, nobody would see it, and odd would become even. So the answer is true.`

export default {
  rank: 7001,
  title: 'Can turning three neighbours sort it',
  known: ['parity of a permutation', 'inversions of a list'],
  also: ['rotate three consecutive elements', '3-cycle sort', 'even permutation', 'rotate triplets to sort'],
  level: 'medium',
  sections: ['number-theory'],
  parts: { sorting: 'swaps-and-flips' },
  tags: ['sorting', 'maths', 'cycle finding', 'divide and conquer'],
  topics: ['sorting', 'divide-conquer'],
  about: 'A crane can only lift a crate over the next two. Find out whether a row of crates can ever be sorted by weight that way.',

  task: [
    'Crates stand side by side in a narrow hall. `crates` holds their weights from left to right.',
    'The crane knows a single move, a turn: it lifts one crate, the next two crates to the right move up by one place, and the lifted crate is put down behind them. So three neighbours x, y, z become y, z, x. Nothing else can be moved.',
    'The crane may make as many turns as it likes. Return `true` if the crates can stand in order in the end, from the lightest on the left to the heaviest on the right, and `false` if no number of turns can do it. Crates with the same weight may stand in any order among themselves.',
  ],
  call: {
    name: 'canSort',
    takes: { crates: { type: 'int[]', label: 'Weights from left to right', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 8 } },
    gives: 'bool',
  },
  examples: [
    { in: { crates: [35, 50, 12, 41, 20] }, out: true, why: 'Two turns of the first three bring 12 to the front: 12, 35, 50, 41, 20. The others can be brought home in the same way.' },
    { in: { crates: [18, 4, 25, 30] }, out: false, why: 'Only 18 and 4 stand the wrong way round. It looks nearly done, and still no number of turns mends just this one pair.' },
    { in: { crates: [9, 27, 14, 9, 6] }, out: true, why: 'Two crates weigh 9, and it does not matter which of them stands first. That is what makes it possible here.' },
  ],
  limits: [
    { is: '1 to 200,000 crates', so: 'Carrying out the turns can take 10 billion of them. You have to see the answer without moving a crate.' },
    { is: 'Each weight between 1 and 1,000,000,000', so: 'Too wide a range for a table with one place for each weight.' },
  ],
  hints: [
    'Try it on three and four crates. Every row can be brought so far that only the last two crates may stand wrongly. Which rows end well, and which do not?',
    'Count the pairs in which a heavier crate stands somewhere to the left of a lighter one. What can a single turn do to this number?',
    'The number changes by two or not at all. So it is enough to know whether it is odd or even at the beginning. But what if two crates weigh the same?',
  ],
  asks: {
    views: { crates: { type: 'row', label: 'crates', index: false } },
    *steps({ crates }) {
      const draw = (say, cells, tone = {}) => ({ say, crates: { cells, tone } })
      yield draw('Five crates stand in a row, each with its weight.', crates)
      yield draw('A turn lifts one crate, here 50, over the next two.', crates, { now: [1], pair: [2, 3] })
      yield draw('12 and 41 have moved up, and 50 stands behind them. That was one turn.', [35, 12, 41, 50, 20], { now: [3], pair: [1, 2] })
      yield draw('Swapping only two neighbours, like 50 and 20, is not a turn. The crane cannot do that.', [35, 12, 41, 50, 20], { bad: [3, 4] })
      yield draw('In the end the weights should rise from left to right. Here some turns lead to it, so the answer is true.', [12, 20, 35, 41, 50], { good: range(0, 5) })
    },
  },
  hidden: [
    { name: 'A single crate', in: { crates: [7] }, breaks: 'Looking at the last two crates without asking whether there are two. One crate alone is in order.' },
    { name: 'Two crates the wrong way round', in: { crates: [9, 4] }, breaks: 'Counting on a turn that does not exist. Two crates are too few for one, so the row stays as it is.' },
    { name: 'Two crates with one weight', in: { crates: [6, 6] }, breaks: 'Asking for weights that really grow. Two equal crates are in order too.' },
    { name: 'The lighter one has to jump', in: { crates: [5, 8, 2] }, breaks: 'Lifting a crate only over two lighter ones. 5 has to go over 8 first, which looks like a step back.', catches: ['Lifts a crate only over two lighter ones', 'Counts only neighbours'] },
    { name: 'Equal crates side by side', in: { crates: [8, 8, 3, 1] }, breaks: 'Deciding by odd and even alone. Five pairs are wrong, but the two crates with 8 can stand in for each other.', catches: ['Forgets that two equal crates help'] },
    { name: 'Equal crates far apart', in: { crates: [7, 9, 2, 7] }, breaks: 'Seeing equal crates only when they stand side by side. Here the two with 7 are at the two ends.', catches: ['Forgets that two equal crates help', 'Looks for equal crates only side by side'] },
    { name: 'Four crates in one ring', in: { crates: [14, 23, 31, 5] }, breaks: 'Believing that only a single swapped pair is hopeless. Here all four stand wrong, 5 has to pass three, and that is odd.', catches: ['Says no only when two stand wrong'] },
    { name: 'Two dips', in: { crates: [6, 3, 8, 5] }, breaks: 'Counting only neighbours in the wrong order. There are two of them, but 6 and 5 are a third wrong pair.', catches: ['Counts only neighbours'] },
    { name: 'The smallest and the largest weight', in: { crates: [1000000000, 1, 999999999, 2] }, breaks: 'A table with one counter for every weight that is allowed. It would need a billion of them for four crates.' },
    { name: 'Largest size, backwards', size: 200000, make: 'worst', want: () => true, breaks: 'Carrying out the turns. Each crate has to go all the way to the front, 20 billion places in total.', catches: ['bring-the-lightest-forward'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => ({ crates: r.shuffle(r.list(n, (i) => 5 * i + r.int(1, 5))) }), breaks: 'Looking for the lightest crate of the rest again and again: 20 billion comparisons.', catches: ['bring-the-lightest-forward'] },
    { name: 'Largest size, only two neighbours wrong', size: 200000, make: (r, n) => { const crates = r.list(n, (i) => 4 * i + 9), p = n >> 1; [crates[p], crates[p + 1]] = [crates[p + 1], crates[p]]; return { crates } }, want: () => false, breaks: 'Calling a row that is nearly sorted easy. 199,998 crates stand rightly, and the other two can never be mended.', catches: ['bring-the-lightest-forward'] },
    { name: 'Largest size, one weight twice', size: 200000, make: (r, n) => { const crates = r.list(n, (i) => 4 * i + 9); crates[n - 1] = crates[0]; return { crates } }, want: () => true, breaks: 'Looking for two equal crates by comparing each with each. They stand at the two ends of the row.' },
  ],
  // Two thirds without equal weights, otherwise the answer would nearly always be true
  random(r, n = r.int(1, 8)) {
    const crates = r.shuffle(r.list(n, (i) => 3 * i + r.int(1, 3)))
    if (n > 1 && r.chance(0.3)) crates[r.int(0, n - 1)] = r.pick(crates)
    return { crates }
  },
  worst: (n) => ({ crates: Array.from({ length: n }, (_, i) => 3 * (n - i)) }),

  approaches: [
    {
      id: 'bring-the-lightest-forward',
      name: 'Bring the lightest crate forward each time',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each place the lightest crate of the rest is looked for, and then it may have to pass all the others. With 200,000 crates that is more than 20 billion steps.',
      idea: [
        'Do what the crane would do. Look for the lightest crate and bring it to the front, then the lightest of the rest to the second place, and so on.',
        'Two turns of the same three crates bring the last of them to the front of the three. So a crate can go two places to the left at a time. If only one place is missing, one turn of this crate with its two neighbours does it.',
        'For each of these moves three crates are needed, and the last two of the row have no third one. They stand as chance wants: in order or not.',
      ],
      right: 'Up to the last two crates every one gets to its place, so the row is sorted if and only if these two are in order. Could other turns have led to a better end? No. A turn takes one crate past two others, so the number of wrong pairs changes by two or stays the same. In the end it is 0 or 1, and odd never becomes even. With two equal crates it is always possible: if the last two are wrong, let the equal ones trade their names, and the count begins on the other side.',
      use: 'When somebody wants to see the turns themselves and the row is short.',
      views: { row: { type: 'row', label: 'row', index: false } },
      *steps({ crates }) {
        const n = crates.length, row = [...crates], twins = twinsOf(row)
        if (twins) { yield { at: ['equal', 'yes'], say: sameWeight(row, twins), vars: {}, row: { cells: [...row], tone: { good: twins } } }; return true }
        yield { at: 'equal', say: n < 3 ? `${n === 1 ? 'One crate is' : 'Two crates are'} too few for a turn. The row stays as it is.` : 'No two crates weigh the same. So bring the lightest to the front, then the next one, and so on.', vars: {}, row: { cells: [...row] } }
        for (let i = 0; i + 2 < n; i++) {
          let j = i
          for (let k = i + 1; k < n; k++) if (row[k] < row[j]) j = k
          const crate = row[j], done = range(0, i), far = j - i
          yield { at: 'lightest', say: `${crate} is the lightest ${i ? 'of the rest' : 'of all'}. ${far ? `It has to go ${far === 1 ? 'one place' : `${far} places`} to the left.` : 'It stands in the right place already.'}`, vars: { i, j }, row: { cells: [...row], tone: { kept: done, now: [j] } } }
          const at = far > 1 ? ['two'] : []
          while (j - i >= 2) { row.splice(j - 2, 3, row[j], row[j - 2], row[j - 1]); j -= 2 }
          if (j > i) { row.splice(i, 3, row[i + 1], row[i + 2], row[i]); at.push('one'); j = i }
          if (far) yield { at, say: `${far === 1 ? `One turn puts ${row[i + 2]} behind the next two, so ${crate} moves up by one` : far % 2 ? `Two turns take it two places, ${far > 3 ? 'again and again, ' : ''}and a last single turn one more` : `${far === 2 ? 'Two turns of the same three crates take it there' : `${far} turns take it there, two places with every two`}`}.`, vars: { i, j }, row: { cells: [...row], tone: { kept: done, good: [i] } } }
        }
        const ok = n < 2 || row[n - 2] < row[n - 1]
        yield { at: 'end', say: n === 1 ? 'It is in order, so the answer is true.' : `${n > 2 ? 'Only the last two are open' : 'They are'}: ${row[n - 2]} and ${row[n - 1]}${n > 2 ? ' are' : ','} ${ok ? 'in order. The answer is true.' : 'the wrong way round, and two alone cannot be turned. The answer is false.'}`, vars: {}, row: { cells: [...row], tone: ok ? { good: range(0, n) } : { kept: range(0, n - 2), bad: [n - 2, n - 1] } } }
        return ok
      },
      code: {
        python: `
def can_sort(crates):
    if len(set(crates)) < len(crates):                   #@ equal
        return True                                      #@ yes
    row, n = list(crates), len(crates)
    for i in range(n - 2):
        j = i                                            #@ lightest
        for k in range(i + 1, n):                        #@ lightest
            if row[k] < row[j]:                          #@ lightest
                j = k                                    #@ lightest
        while j - i >= 2:
            row[j - 2], row[j - 1], row[j] = row[j], row[j - 2], row[j - 1]   #@ two
            j -= 2                                       #@ two
        if j > i:
            row[i], row[i + 1], row[i + 2] = row[i + 1], row[i + 2], row[i]   #@ one
    return n < 2 or row[n - 2] < row[n - 1]              #@ end
`,
        js: `
function canSort(crates) {
  if (new Set(crates).size < crates.length) return true; //@ equal yes
  const row = [...crates], n = row.length;
  for (let i = 0; i + 2 < n; i++) {
    let j = i;                                           //@ lightest
    for (let k = i + 1; k < n; k++) {                    //@ lightest
      if (row[k] < row[j]) j = k;                        //@ lightest
    }
    while (j - i >= 2) {
      const crate = row[j];                              //@ two
      row[j] = row[j - 1];                               //@ two
      row[j - 1] = row[j - 2];                           //@ two
      row[j - 2] = crate;                                //@ two
      j -= 2;                                            //@ two
    }
    if (j > i) {
      const crate = row[i];                              //@ one
      row[i] = row[i + 1];                               //@ one
      row[i + 1] = row[i + 2];                           //@ one
      row[i + 2] = crate;                                //@ one
    }
  }
  return n < 2 || row[n - 2] < row[n - 1];               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canSort(int[] crates) {
    Set<Integer> weights = new HashSet<>();              //@ equal
    for (int crate : crates) {                           //@ equal
      if (!weights.add(crate)) return true;              //@ equal yes
    }
    int[] row = crates.clone();
    int n = row.length;
    for (int i = 0; i + 2 < n; i++) {
      int j = i;                                         //@ lightest
      for (int k = i + 1; k < n; k++) {                  //@ lightest
        if (row[k] < row[j]) j = k;                      //@ lightest
      }
      while (j - i >= 2) {
        int crate = row[j];                              //@ two
        row[j] = row[j - 1];                             //@ two
        row[j - 1] = row[j - 2];                         //@ two
        row[j - 2] = crate;                              //@ two
        j -= 2;                                          //@ two
      }
      if (j > i) {
        int crate = row[i];                              //@ one
        row[i] = row[i + 1];                             //@ one
        row[i + 1] = row[i + 2];                         //@ one
        row[i + 2] = crate;                              //@ one
      }
    }
    return n < 2 || row[n - 2] < row[n - 1];             //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

bool canSort(const vector<int>& crates) {
  unordered_set<int> weights(crates.begin(), crates.end());   //@ equal
  if (weights.size() < crates.size()) return true;       //@ equal yes
  vector<int> row = crates;
  int n = row.size();
  for (int i = 0; i + 2 < n; i++) {
    int j = i;                                           //@ lightest
    for (int k = i + 1; k < n; k++) {                    //@ lightest
      if (row[k] < row[j]) j = k;                        //@ lightest
    }
    while (j - i >= 2) {
      int crate = row[j];                                //@ two
      row[j] = row[j - 1];                               //@ two
      row[j - 1] = row[j - 2];                           //@ two
      row[j - 2] = crate;                                //@ two
      j -= 2;                                            //@ two
    }
    if (j > i) {
      int crate = row[i];                                //@ one
      row[i] = row[i + 1];                               //@ one
      row[i + 1] = row[i + 2];                           //@ one
      row[i + 2] = crate;                                //@ one
    }
  }
  return n < 2 || row[n - 2] < row[n - 1];               //@ end
}
`,
      },
    },
    {
      id: 'odd-or-even-wrong-pairs',
      name: 'Ask whether the wrong pairs are odd or even',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Merge sort goes over the row about 18 times for 200,000 crates. On the way it only remembers whether the number so far is odd or even.',
      idea: [
        'Call two crates a wrong pair if the heavier one stands further left. A sorted row has no wrong pair.',
        'In a turn x, y, z to y, z, x only x passes somebody, namely y and z. Each of these two pairs becomes right or wrong, so the number of wrong pairs goes up by two, goes down by two or stays. Odd stays odd for ever.',
        'So count the wrong pairs once, at the beginning. Merge sort does it quickly: when a crate of the right half moves in front of some crates of the left half, it was in a wrong pair with each of them.',
      ],
      right: 'From an odd number no turn leads to 0, so such a row can never be sorted. From an even number it always works: all crates but the last two can be brought home one after the other, and then at most one pair could be wrong. One is odd, so it is none. Two crates of the same weight make every row possible, because exchanging their names changes the number by an odd amount.',
      use: 'When the number of wrong pairs is asked for anyway, or you have merge sort at hand.',
      views: { row: { type: 'row', label: 'row, halves sorted so far', index: false } },
      *steps({ crates }) {
        const n = crates.length, twins = twinsOf(crates)
        let row = [...crates], odd = false
        if (twins) { yield { at: ['equal', 'yes'], say: sameWeight(row, twins), vars: {}, row: { cells: [...row], tone: { good: twins } } }; return true }
        yield { at: ['equal', 'begin'], say: n === 1 ? 'One crate makes no pair at all.' : 'No two weigh the same. Now merge sorted blocks, and note who passes how many. Zero is even, so odd begins as false.', vars: { odd }, row: { cells: [...row] } }
        for (let size = 1; size < n; size *= 2) {
          const merged = []
          for (let start = 0; start < n; start += 2 * size) {
            const middle = Math.min(start + size, n), stop = Math.min(start + 2 * size, n), left = row.slice(start, middle), right = row.slice(middle, stop)
            const outside = [...range(0, start), ...range(stop, n)], span = right.length ? { left: [start, middle - 1], right: [middle, stop - 1] } : {}
            if (right.length && left.at(-1) < right[0]) yield { at: ['blocks', 'pass'], say: `${few(left)} and then ${few(right)}: already in order. Nobody is passed.`, vars: { size, odd }, row: { cells: [...row], tone: { gone: outside }, span } }
            else for (const [d, crate] of right.entries()) {
              const passed = left.filter((w) => w > crate), k = passed.length
              if (k % 2) odd = !odd
              if (k) yield { at: ['blocks', 'pass', ...(k % 2 ? ['flip'] : [])], say: `${crate} moves in front of ${few(passed)}. That is ${k === 1 ? 'one wrong pair' : `${k} wrong pairs`}, so ${k % 2 ? `it changes: the total is now ${odd ? 'odd' : 'even'}` : `the total stays ${odd ? 'odd' : 'even'}`}.`, vars: { size, odd }, row: { cells: [...row], tone: { gone: outside, now: [middle + d], bad: range(middle - k, middle) }, span } }
            }
            merged.push(...[...left, ...right].sort((a, b) => a - b))
          }
          row = merged
        }
        yield { at: 'end', say: `All merged, and the number of wrong pairs was ${odd ? 'odd. Turns can never bring it to 0, so the answer is false' : 'even. So turns can bring it to 0, and the answer is true'}.`, vars: { odd }, row: { cells: [...row], tone: { [odd ? 'gone' : 'good']: range(0, n) } } }
        return !odd
      },
      code: {
        python: `
def can_sort(crates):
    if len(set(crates)) < len(crates):                   #@ equal
        return True                                      #@ yes
    row, n, size, odd = list(crates), len(crates), 1, False   #@ begin
    while size < n:
        merged = []
        for start in range(0, n, 2 * size):              #@ blocks
            middle, stop = min(start + size, n), min(start + 2 * size, n)   #@ blocks
            i = start                                    #@ blocks
            for j in range(middle, stop):                #@ pass
                while i < middle and row[i] < row[j]:    #@ pass
                    merged.append(row[i])
                    i += 1
                if (middle - i) % 2 == 1:                #@ pass
                    odd = not odd                        #@ flip
                merged.append(row[j])                    #@ pass
            merged.extend(row[i:middle])
        row = merged
        size *= 2
    return not odd                                       #@ end
`,
        js: `
function canSort(crates) {
  if (new Set(crates).size < crates.length) return true; //@ equal yes
  const n = crates.length;
  let row = [...crates], odd = false;                    //@ begin
  for (let size = 1; size < n; size *= 2) {
    const merged = [];
    for (let start = 0; start < n; start += 2 * size) {  //@ blocks
      const middle = Math.min(start + size, n);          //@ blocks
      const stop = Math.min(start + 2 * size, n);        //@ blocks
      let i = start;                                     //@ blocks
      for (let j = middle; j < stop; j++) {              //@ pass
        while (i < middle && row[i] < row[j]) {          //@ pass
          merged.push(row[i++]);
        }
        if ((middle - i) % 2 === 1) odd = !odd;          //@ pass flip
        merged.push(row[j]);                             //@ pass
      }
      while (i < middle) merged.push(row[i++]);
    }
    row = merged;
  }
  return !odd;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canSort(int[] crates) {
    Set<Integer> weights = new HashSet<>();              //@ equal
    for (int crate : crates) {                           //@ equal
      if (!weights.add(crate)) return true;              //@ equal yes
    }
    int n = crates.length;
    int[] row = crates.clone();                          //@ begin
    boolean odd = false;                                 //@ begin
    for (int size = 1; size < n; size *= 2) {
      int[] merged = new int[n];
      int k = 0;
      for (int start = 0; start < n; start += 2 * size) {   //@ blocks
        int middle = Math.min(start + size, n);          //@ blocks
        int stop = Math.min(start + 2 * size, n);        //@ blocks
        int i = start;                                   //@ blocks
        for (int j = middle; j < stop; j++) {            //@ pass
          while (i < middle && row[i] < row[j]) {        //@ pass
            merged[k++] = row[i++];
          }
          if ((middle - i) % 2 == 1) odd = !odd;         //@ pass flip
          merged[k++] = row[j];                          //@ pass
        }
        while (i < middle) merged[k++] = row[i++];
      }
      row = merged;
    }
    return !odd;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

bool canSort(const vector<int>& crates) {
  unordered_set<int> weights(crates.begin(), crates.end());   //@ equal
  if (weights.size() < crates.size()) return true;       //@ equal yes
  int n = crates.size();
  vector<int> row = crates, merged;                      //@ begin
  bool odd = false;                                      //@ begin
  for (int size = 1; size < n; size *= 2) {
    merged.clear();
    for (int start = 0; start < n; start += 2 * size) {  //@ blocks
      int middle = min(start + size, n);                 //@ blocks
      int stop = min(start + 2 * size, n);               //@ blocks
      int i = start;                                     //@ blocks
      for (int j = middle; j < stop; j++) {              //@ pass
        while (i < middle && row[i] < row[j]) {          //@ pass
          merged.push_back(row[i++]);
        }
        if ((middle - i) % 2 == 1) odd = !odd;           //@ pass flip
        merged.push_back(row[j]);                        //@ pass
      }
      while (i < middle) merged.push_back(row[i++]);
    }
    swap(row, merged);
  }
  return !odd;                                           //@ end
}
`,
      },
    },
    {
      id: 'close-the-rings',
      name: 'Close the rings and count the swaps',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting 200,000 places costs about 3.5 million comparisons. After that each place is visited exactly once.',
      idea: [
        'A turn is the same as two swaps of neighbours: x, y, z becomes y, x, z and then y, z, x. So turns can only do what an even number of swaps can do.',
        'How many swaps does the row need? Write the sorted row below it and go from each place to the place where its right crate stands now. That always leads back to the beginning, so the crates form rings.',
        'A ring of four crates is mended with three swaps, a ring of two with one. So each ring with an even number of crates changes odd to even or back. And sorting shows equal weights at once, because they stand side by side.',
      ],
      right: 'Each swap changes the number of wrong pairs by an odd amount: the two crates themselves count one, and every crate between them counts two or nothing. So if one way needs an even number of swaps, all ways do, and it is enough to look at the one along the rings. If that number is odd, no row of turns can do it. If it is even, the turns can bring all crates but two home, and the last two then have to be right as well.',
      use: 'For this question always: after sorting it is a single walk, and the equal weights are found on the way.',
      views: { crates: { type: 'row', label: 'crates', index: false }, goal: { type: 'row', label: 'sorted', index: false }, swaps: { type: 'row', label: 'swaps for each ring', index: false } },
      *steps({ crates }) {
        const n = crates.length, order = [...crates.keys()].sort((a, b) => crates[a] - crates[b]), goal = order.map((i) => crates[i]), p = goal.findIndex((w, k) => k && goal[k - 1] === w)
        if (p > 0) { yield { at: ['sort', 'equal', 'yes'], say: sameWeight(goal, [p]), vars: {}, crates: { cells: crates, tone: { good: [order[p - 1], order[p]] } }, goal: { cells: goal, tone: { good: [p - 1, p] } }, swaps: { cells: [] } }; return true }
        yield { at: ['sort', ...(n > 1 ? ['equal'] : [])], say: n === 1 ? 'A single crate is its own sorted row.' : 'Write the sorted row below. No weight stands there twice. Which crate has to go where?', vars: { odd: false }, crates: { cells: crates }, goal: { cells: goal }, swaps: { cells: [] } }
        const seen = Array(n).fill(false), swaps = []
        let odd = false
        for (let start = 0; start < n; start++) {
          if (seen[start]) continue
          const ring = []
          for (let place = start; !seen[place]; place = order[place]) { seen[place] = true; ring.push(place) }
          const length = ring.length, weights = ring.map((i) => crates[i]), before = range(0, n).filter((i) => seen[i] && !ring.includes(i))
          swaps.push(length - 1)
          if (length % 2 === 0) odd = !odd
          const tone = { kept: before, [length > 1 ? 'pair' : 'good']: ring }
          yield { at: ['ring', 'size', ...(length % 2 ? [] : ['flip'])], say: length === 1 ? `${weights[0]} stands where it belongs. No swap is needed, and nothing changes.` : length === 2 ? `${weights[0]} and ${weights[1]} stand in each other’s place. That ring needs one swap, so the total is now ${odd ? 'odd' : 'even'}.` : `${few(weights)}: each belongs where the one before it stands, the first where the last stands. ${length - 1} swaps, the total is ${odd ? 'odd' : 'even'}.`, vars: { length, odd }, crates: { cells: crates, tone }, goal: { cells: goal, tone }, swaps: { cells: [...swaps], tone: { now: [swaps.length - 1] } } }
        }
        const sum = swaps.reduce((a, b) => a + b, 0), all = range(0, n)
        yield { at: 'end', say: odd ? `${sum === 1 ? 'One swap is' : `${sum} swaps are`} needed, an odd number. A turn is always two swaps, so the answer is false.` : `${sum || 'No'} swaps are needed${sum ? ', an even number. A turn is two swaps, so turns can do it' : ''}. The answer is true.`, vars: { odd }, crates: { cells: crates }, goal: { cells: goal, tone: { [odd ? 'bad' : 'good']: all } }, swaps: { cells: swaps, tone: { [odd ? 'bad' : 'good']: range(0, swaps.length) } } }
        return !odd
      },
      code: {
        python: `
def can_sort(crates):
    n = len(crates)
    order = sorted(range(n), key=lambda i: crates[i])    #@ sort
    for k in range(1, n):                                #@ equal
        if crates[order[k - 1]] == crates[order[k]]:     #@ equal
            return True                                  #@ yes
    seen, odd = [False] * n, False                       #@ sort
    for start in range(n):
        if seen[start]:
            continue
        place, length = start, 0                         #@ ring
        while not seen[place]:                           #@ ring
            seen[place] = True                           #@ ring
            place = order[place]                         #@ ring
            length += 1                                  #@ ring
        if length % 2 == 0:                              #@ size
            odd = not odd                                #@ flip
    return not odd                                       #@ end
`,
        js: `
function canSort(crates) {
  const n = crates.length;
  const order = [...crates.keys()].sort((a, b) => crates[a] - crates[b]);   //@ sort
  for (let k = 1; k < n; k++) {                          //@ equal
    if (crates[order[k - 1]] === crates[order[k]]) return true;   //@ equal yes
  }
  const seen = new Array(n).fill(false);                 //@ sort
  let odd = false;                                       //@ sort
  for (let start = 0; start < n; start++) {
    if (seen[start]) continue;
    let length = 0;                                      //@ ring
    for (let place = start; !seen[place]; place = order[place]) {   //@ ring
      seen[place] = true;                                //@ ring
      length++;                                          //@ ring
    }
    if (length % 2 === 0) odd = !odd;                    //@ size flip
  }
  return !odd;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canSort(int[] crates) {
    int n = crates.length;
    long[] order = new long[n];                          //@ sort
    for (int i = 0; i < n; i++) order[i] = (long) crates[i] * n + i;   //@ sort
    Arrays.sort(order);                                  //@ sort
    for (int k = 1; k < n; k++) {                        //@ equal
      if (order[k - 1] / n == order[k] / n) return true; //@ equal yes
    }
    boolean[] seen = new boolean[n];                     //@ sort
    boolean odd = false;                                 //@ sort
    for (int start = 0; start < n; start++) {
      if (seen[start]) continue;
      int length = 0;                                    //@ ring
      for (int place = start; !seen[place]; place = (int) (order[place] % n)) {   //@ ring
        seen[place] = true;                              //@ ring
        length++;                                        //@ ring
      }
      if (length % 2 == 0) odd = !odd;                   //@ size flip
    }
    return !odd;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

bool canSort(const vector<int>& crates) {
  int n = crates.size();
  vector<int> order(n);                                  //@ sort
  iota(order.begin(), order.end(), 0);                   //@ sort
  sort(order.begin(), order.end(), [&](int a, int b) { return crates[a] < crates[b]; });   //@ sort
  for (int k = 1; k < n; k++) {                          //@ equal
    if (crates[order[k - 1]] == crates[order[k]]) return true;   //@ equal yes
  }
  vector<bool> seen(n, false);                           //@ sort
  bool odd = false;                                      //@ sort
  for (int start = 0; start < n; start++) {
    if (seen[start]) continue;
    int length = 0;                                      //@ ring
    for (int place = start; !seen[place]; place = order[place]) {   //@ ring
      seen[place] = true;                                //@ ring
      length++;                                          //@ ring
    }
    if (length % 2 == 0) odd = !odd;                     //@ size flip
  }
  return !odd;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Lifts a crate only over two lighter ones',
      js: `
function canSort(crates) {
  const row = [...crates];
  let moved = true;
  while (moved) {
    moved = false;
    for (let i = 0; i + 2 < row.length; i++) {
      if (row[i] > row[i + 1] && row[i] > row[i + 2]) {
        row.splice(i, 3, row[i + 1], row[i + 2], row[i]);
        moved = true;
      }
    }
  }
  return row.every((crate, i) => i === 0 || row[i - 1] <= crate);
}
`,
    },
    {
      name: 'Forgets that two equal crates help',
      js: `
function canSort(crates) {
  let wrong = 0;
  for (let i = 0; i < crates.length; i++) {
    for (let j = i + 1; j < crates.length; j++) {
      if (crates[i] > crates[j]) wrong++;
    }
  }
  return wrong % 2 === 0;
}
`,
    },
    {
      name: 'Looks for equal crates only side by side',
      js: `
function canSort(crates) {
  let wrong = 0;
  for (let i = 0; i < crates.length; i++) {
    if (i > 0 && crates[i] === crates[i - 1]) return true;
    for (let j = i + 1; j < crates.length; j++) {
      if (crates[i] > crates[j]) wrong++;
    }
  }
  return wrong % 2 === 0;
}
`,
    },
    {
      name: 'Counts only neighbours',
      js: `
function canSort(crates) {
  if (new Set(crates).size < crates.length) return true;
  let wrong = 0;
  for (let i = 1; i < crates.length; i++) {
    if (crates[i - 1] > crates[i]) wrong++;
  }
  return wrong % 2 === 0;
}
`,
    },
    {
      name: 'Says no only when two stand wrong',
      js: `
function canSort(crates) {
  if (new Set(crates).size < crates.length) return true;
  const goal = [...crates].sort((a, b) => a - b);
  return crates.filter((crate, i) => crate !== goal[i]).length !== 2;
}
`,
    },
  ],
  mistakes: [
    { title: 'Only turns that look useful', text: 'In 35, 50, 12 no crate stands in front of two lighter ones, so a rule that lifts only such crates gets stuck. 35 has to go behind 12 first, although it passes the heavier 50 on the way.', wrong: 'Lifts a crate only over two lighter ones', shows: { crates: [35, 50, 12, 41, 20] } },
    { title: 'Odd, and two crates weigh the same', text: 'Here 7 pairs are wrong, an odd number. But the two crates with 9 can trade places without anybody seeing it, and that counts as one more swap.', wrong: 'Forgets that two equal crates help', shows: { crates: [9, 27, 14, 9, 6] } },
    { title: 'Equal crates that are not neighbours', text: 'It does not matter how far apart two equal crates stand. Compare the sorted row, or use a set.', wrong: 'Looks for equal crates only side by side', shows: { crates: [7, 9, 2, 7] } },
    { title: 'Counting only side by side', text: 'A wrong pair may lie far apart. In 5, 8, 2 only one neighbouring pair is wrong, but 5 and 2 are wrong as well. That makes two, and two is even.', wrong: 'Counts only neighbours', shows: { crates: [5, 8, 2] } },
    { title: 'Believing that only a single swap is hopeless', text: 'A ring of four crates needs three swaps, and three is as odd as one. The number of crates that stand wrong does not tell you that.', wrong: 'Says no only when two stand wrong', shows: { crates: [14, 23, 31, 5] } },
  ],
  questions: [
    { q: 'How can I bring the last of three crates to the front?', a: 'With two turns: x, y, z becomes y, z, x and then z, x, y. A third turn would bring back the row you began with.' },
    { q: 'Would it help if the crane could also turn the other way?', a: 'No. Turning the other way is the same as two turns in this direction, so it opens no new rows. It only saves moves.' },
    { q: 'How many rows of n different crates can be sorted this way?', a: 'From three crates on exactly half of them. Swapping the first two crates makes a possible row out of each impossible one and the other way round, so there are equally many of both.' },
    { q: 'What if a crate could jump over three others?', a: 'Then a move is three swaps and changes odd to even or back, so this argument forbids nothing any more. From five crates on every row can be sorted that way.' },
  ],
  related: ['count-the-inversions', 'fewest-swaps-to-sort', 'merge-sort'],
}
