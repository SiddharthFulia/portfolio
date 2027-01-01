const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pictures = (n) => (n === 1 ? '1 picture' : `${n} pictures`)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const places = (a, b) => (a === b ? `place ${a}` : `places ${a} to ${b}`)
const fitting = (shirts) => { const out = []; shirts.forEach((_, i) => { for (let j = i, low = Infinity, high = 0; j < shirts.length; j++) { low = Math.min(low, shirts[j]); high = Math.max(high, shirts[j]); if (high - low === j - i) out.push([i, j]) } }); return out }
// 1, n, 2, n - 1, 3 …: from both ends inwards
const inwards = (n) => range(0, n).map((i) => (i % 2 ? n - (i - 1) / 2 : i / 2 + 1))

export default {
  rank: 1017,
  title: 'Stretches that form a run without gaps',
  known: ['common intervals'],
  also: ['count subarrays whose values are consecutive', 'good subarrays of a permutation', 'contiguous intervals in a permutation'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'range-queries'],
  parts: { arrays: 'all-stretches' },
  tags: ['segment tree', 'monotonic stack', 'divide and conquer', 'counting'],
  topics: ['arrays', 'segment-trees'],
  about: 'Children with shirt numbers stand in a row. How many groups of neighbours have numbers that follow each other without a gap?',

  task: [
    'Before a race n children stand in a row. They wear shirts with the numbers 1 to n, each number once, and `shirts` holds the numbers in the order in which the children stand.',
    'A photographer takes pictures of children who stand side by side. She likes a picture when its numbers, put in order, follow each other without a gap. So 5, 3, 4 is fine, and 5, 3 is not, because the 4 is missing. A picture of one child is always fine.',
    'Return how many pictures she likes. Two pictures are different when they begin or end with another child.',
  ],
  call: {
    name: 'goodPictures',
    takes: { shirts: { type: 'int[]', label: 'Shirt numbers', min: 1, max: 100000, least: 1, upTo: 100000, most: 8 } },
    gives: 'long',
    valid: ({ shirts }) => (new Set(shirts).size === shirts.length && shirts.every((x) => x <= shirts.length) ? undefined : `The ${shirts.length} children wear the numbers 1 to ${shirts.length}, and each number occurs once.`),
  },
  examples: [
    { in: { shirts: [4, 3, 5, 1, 2] }, out: 9, why: 'Five pictures show one child. Besides these she likes 4, 3 and 4, 3, 5 and 1, 2 and the whole row.' },
    { in: { shirts: [1, 2, 3] }, out: 6, why: 'The children stand in order, so nothing is ever missing. All six pictures are fine.' },
    { in: { shirts: [2, 4, 1, 3] }, out: 5, why: 'No two and no three neighbours fit. But the whole row has all the numbers from 1 to 4.' },
  ],
  limits: [
    { is: '1 to 100,000 children', so: 'There are up to 5,000,050,000 pictures, and she may like them all. Return a 64-bit number.' },
    { is: 'No number comes twice and none is left out', so: 'So a picture of m children shows m different numbers. That is what makes a short test possible.' },
  ],
  time: 2000,
  hints: [
    'You do not have to sort a picture to test it. Which three numbers tell you whether something is missing?',
    'The largest number minus the smallest one, plus 1, minus the number of children: that is how many numbers are missing. Can it ever be below 0?',
    'Let the right end move on by one child and keep how many numbers are missing for every beginning at once. Which beginnings change together when a new largest number comes?',
  ],
  asks: {
    views: { shirts: { type: 'row', label: 'the children and their numbers' } },
    *steps({ shirts }) {
      const draw = (say, span, tone = {}) => ({ say, shirts: { cells: shirts, span: span ? { picture: span } : {}, tone } })
      yield draw('Five children stand in a row, with the numbers 1 to 5 on their shirts.')
      yield draw('The picture with 4, 3 and 5 is fine: in order these are 3, 4, 5.', [0, 2], { good: [0, 1, 2] })
      yield draw('The picture with 3 and 5 is not. The 4 is missing between them.', [1, 2], { bad: [1, 2] })
      yield draw('With one child more it does not get better. Now 2 and 4 are missing.', [1, 3], { bad: [1, 2, 3] })
      yield draw('The whole row is fine again, although parts of it are not.', [0, 4], { good: range(0, 5) })
      yield draw('Together with the five single children that makes 9 good pictures. Return 9.')
    },
  },
  hidden: [
    { name: 'One child', in: { shirts: [1] }, breaks: 'Code that compares a child with its neighbour first. Here nobody stands beside it, and the picture is fine.' },
    { name: 'The gap closes late', in: { shirts: [3, 5, 1, 4, 2] }, breaks: 'Giving up as soon as a number is missing. It can still come, here only with the last child.', catches: ['Stops at the first gap', 'Counts only numbers in order'] },
    { name: 'The middle comes last', in: { shirts: [1, 2, 4, 5, 3] }, breaks: 'Testing the sum. 1 + 2 + 4 + 5 is 4 times the average of 1 and 5, and yet the 3 is missing.', catches: ['Tests only the sum'] },
    { name: 'Backwards', in: { shirts: [5, 4, 3, 2, 1] }, breaks: 'Looking only for rising numbers. Every picture is fine here, and there are 15.' },
    { name: 'The ends fit, the middle does not', in: { shirts: [1, 5, 3, 2, 4] }, breaks: 'Comparing the first and the last child only. 1 and 3 are two places apart, but the 5 stands between them.', catches: ['Compares only the two ends'] },
    { name: 'The smallest left, the largest right', in: { shirts: [2, 1, 3, 4] }, breaks: 'Cutting the row in the middle and expecting both extremes on the same side.', catches: ['Expects both extremes in one half'] },
    { name: 'One new largest after the other', in: { shirts: [1, 3, 2, 5, 4, 6] }, breaks: 'Adding the new largest number without taking the old one away. The bars then rise too far and never come back to 0.', catches: ['Does not take the old largest away'] },
    { name: 'Largest size, in order', size: 100000, make: (r, n) => ({ shirts: range(1, n + 1) }), want: ({ shirts: { length: n } }) => (n * (n + 1)) / 2, breaks: 'Going through all pictures, and a count in 32 bits. She likes all 5 billion.', catches: ['every-picture', 'Counts in 32 bits'] },
    { name: 'Largest size, backwards', size: 100000, make: (r, n) => ({ shirts: range(1, n + 1).reverse() }), want: ({ shirts: { length: n } }) => (n * (n + 1)) / 2, breaks: 'The same with falling numbers: each child is a new smallest one for all beginnings before it.', catches: ['every-picture', 'Counts in 32 bits'] },
    { name: 'Largest size, two halves changed over', size: 100000, make: (r, n) => ({ shirts: [...range((n >> 1) + 1, n + 1), ...range(1, (n >> 1) + 1)] }), want({ shirts: { length: n } }) { const m = n / 2; return m * (m + 1) + 1 }, breaks: 'A cut in the middle that only looks at both halves. Across it there is one good picture, the whole row.', catches: ['every-picture', 'Counts in 32 bits'] },
    { name: 'Largest size, every two changed over', size: 100000, make: (r, n) => ({ shirts: range(0, n).map((i) => (i % 2 ? i : Math.min(i + 2, n))) }), want({ shirts: { length: n } }) { const m = n / 2; return (m * (m + 1)) / 2 + n }, breaks: 'Stopping at a gap. 2, 1, 4 lacks the 3, and with the next child it is there.', catches: ['every-picture', 'Does not take the old largest away'] },
    { name: 'Largest size, from both ends inwards', size: 100000, make: (r, n) => ({ shirts: inwards(n) }), want: ({ shirts: { length: n } }) => 2 * n - 1, breaks: 'Believing that few good pictures mean little work. Largest and smallest stand side by side, and the gaps close only with the last child.', catches: ['every-picture'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going through all pictures. Hardly any is fine except the single children and the whole row.', catches: ['every-picture', 'Compares only the two ends'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ shirts: r.shuffle(range(1, n + 1)) }),
  worst: (n) => ({ shirts: inwards(n) }),

  approaches: [
    {
      id: 'every-picture',
      name: 'Test every picture with largest and smallest',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n beginnings the end runs to the last child, with two comparisons and one test at every step. That is 5 billion steps for 100,000 children.',
      idea: [
        'Put in order, the numbers of a good picture run from the smallest to the largest. All of them are different. So nothing is missing exactly when largest minus smallest is as much as last place minus first place.',
        'Begin with each child once and let the picture grow to the right. Keep the smallest and the largest number up to date, and make the test for every end.',
        'A picture that fails may be fine again one child later. So go on to the end of the row every time.',
      ],
      right: 'Between the smallest and the largest number there are high − low + 1 whole numbers. The picture shows j − i + 1 different ones of them. Both counts are equal only if every number in between is there. And each picture comes up once, with its own first and last child.',
      use: 'For a few thousand children. It is also the test for the two quick ways, which are much easier to get wrong.',
      views: { shirts: { type: 'row', label: 'shirts' }, missing: { type: 'row', label: 'numbers missing up to this child', index: false } },
      *steps({ shirts }) {
        const n = shirts.length
        let found = 0
        yield { at: 'begin', say: 'Take each child as the first one of the picture once, and let the end run on.', vars: { found }, shirts: { cells: shirts }, missing: { cells: shirts.map(() => null) } }
        for (let i = 0; i < n; i++) {
          const gaps = []
          for (let j = i, low = n + 1, high = 0; j < n; j++) { low = Math.min(low, shirts[j]); high = Math.max(high, shirts[j]); gaps.push(high - low - (j - i)) }
          const good = range(i, n).filter((j) => gaps[j - i] === 0)
          found += good.length
          yield {
            at: ['grow', 'count'],
            say: gaps.length === 1 ? 'The last child alone is fine, like every single one.' : `Begin with the ${shirts[i]}: ${gaps.join(', ')} numbers are missing, depending on the end. Where it is 0, the picture is fine: ${good.length} more.`,
            vars: { i, found }, shirts: { cells: shirts, at: { i }, tone: { gone: range(0, i) } }, missing: { cells: [...range(0, i).map(() => null), ...gaps], tone: { good } },
          }
        }
        yield { at: 'end', say: `Every beginning is done. She likes ${pictures(found)}.`, vars: { found }, shirts: { cells: shirts }, missing: { cells: shirts.map(() => null) } }
        return found
      },
      code: {
        python: `
def good_pictures(shirts):
    n = len(shirts)
    found = 0                                            #@ begin
    for i in range(n):
        low = high = shirts[i]
        for j in range(i, n):
            low = min(low, shirts[j])                    #@ grow
            high = max(high, shirts[j])                  #@ grow
            if high - low == j - i:
                found += 1                               #@ count
    return found                                         #@ end
`,
        js: `
function goodPictures(shirts) {
  const n = shirts.length;
  let found = 0;                                         //@ begin
  for (let i = 0; i < n; i++) {
    let low = shirts[i], high = shirts[i];
    for (let j = i; j < n; j++) {
      if (shirts[j] < low) low = shirts[j];              //@ grow
      if (shirts[j] > high) high = shirts[j];            //@ grow
      if (high - low === j - i) found++;                 //@ count
    }
  }
  return found;                                          //@ end
}
`,
        java: `
class Solution {
  static long goodPictures(int[] shirts) {
    int n = shirts.length;
    long found = 0;                                      //@ begin
    for (int i = 0; i < n; i++) {
      int low = shirts[i], high = shirts[i];
      for (int j = i; j < n; j++) {
        low = Math.min(low, shirts[j]);                  //@ grow
        high = Math.max(high, shirts[j]);                //@ grow
        if (high - low == j - i) found++;                //@ count
      }
    }
    return found;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long goodPictures(const vector<int>& shirts) {
  int n = shirts.size();
  long long found = 0;                                   //@ begin
  for (int i = 0; i < n; i++) {
    int low = shirts[i], high = shirts[i];
    for (int j = i; j < n; j++) {
      low = min(low, shirts[j]);                         //@ grow
      high = max(high, shirts[j]);                       //@ grow
      if (high - low == j - i) found++;                  //@ count
    }
  }
  return found;                                          //@ end
}
`,
      },
    },
    {
      id: 'four-cases-at-a-cut',
      name: 'Halve the row, four cases across the cut',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The row is halved about 17 times. On every level each child is looked at a few times: for the smallest and largest up to the cut, and when it enters and leaves a counter.',
      idea: [
        'Cut the row in the middle and solve both halves in the same way. For the pictures across the cut, note for every child the smallest and the largest number from it to the cut, and ask in which half the two extremes stand.',
        'Both on the left: for a beginning i the extremes are known, and with them the length. Only the end `i + high − low` can fit. Test whether it lies on the right and brings no new extreme. Both on the right goes the same way from the other side.',
        'Smallest on the left, largest on the right: then `high[j] − low[i] = j − i`, which is `high[j] − j = low[i] − i`. Now each side stands for itself. Count `high[j] − j` for the ends that are allowed, and look up `low[i] − i`. When i goes left, more ends are allowed by the smallest number and the first ones drop out because of the largest, so both borders only move right. The last case is the mirror image.',
      ],
      right: 'The largest number of a picture stands in one half only, and so does the smallest. That makes exactly four cases, and no picture falls into two. In the first two the length follows from the extremes, so one test per child is enough. In the other two the allowed ends are a block, because going away from the cut the smallest number only falls and the largest only rises. In the counter are exactly the ends of this block.',
      use: 'When you would rather not write a segment tree. All it needs is two lists of counters and care with the borders.',
      views: { shirts: { type: 'row', label: 'shirts, places counted from 0' }, high: { type: 'row', label: 'largest from here to the cut', index: false }, low: { type: 'row', label: 'smallest from here to the cut', index: false } },
      *steps({ shirts }) {
        const n = shirts.length
        if (n === 1) { yield { at: ['one', 'end'], say: 'One child alone is always fine. That is the only picture.', vars: { found: 1 }, shirts: { cells: shirts, tone: { good: [0] } }, high: { cells: shirts }, low: { cells: shirts } }; return 1 }
        const mid = n >> 1, halves = { left: [0, mid - 1, 'kept'], right: [mid, n - 1, 'pair'] }, all = fitting(shirts)
        const one = all.filter(([, j]) => j < mid).length, two = all.filter(([i]) => i >= mid).length
        const upTo = (pick) => range(0, n).map((k) => pick(...(k < mid ? shirts.slice(k, mid) : shirts.slice(mid, k + 1)))), low = upTo(Math.min), high = upTo(Math.max)
        let found = one + two
        const show = (tone = {}, mark = {}) => ({ shirts: { cells: shirts, span: halves, tone }, high: { cells: high, tone: mark }, low: { cells: low, tone: mark } })
        yield { at: 'halves', say: `Cut in the middle. The halves are solved in the same way: ${pictures(one)} on the left, ${two} on the right.`, vars: { found }, shirts: { cells: shirts, span: halves }, high: { cells: shirts.map(() => null) }, low: { cells: shirts.map(() => null) } }
        yield { at: 'reach', say: 'For every child note the largest and the smallest number from it to the cut. Now only pictures across the cut are left.', vars: { found }, ...show() }
        for (const [name, list] of [['left', range(0, mid)], ['right', range(mid, n)]]) for (const k of list) {
          const other = name === 'left' ? k + high[k] - low[k] : k - high[k] + low[k], across = name === 'left' ? other >= mid && other < n : other >= 0 && other < mid
          const hit = across && high[other] < high[k] && low[other] > low[k]
          if (hit) found++
          yield {
            at: [name, ...(hit ? [`${name}hit`] : [])],
            say: `Both extremes on the ${name}: from ${low[k]} to ${high[k]} takes ${high[k] - low[k] + 1} ${high[k] === low[k] ? 'child' : 'children'}, so it would ${name === 'left' ? 'end' : 'begin'} ${other < 0 ? 'in front of the row' : other >= n ? 'behind the row' : `at place ${other}`}. ${hit ? 'There is no new extreme up to there, so it fits.' : !across ? 'That is not across the cut.' : 'But there stands a new extreme.'}`,
            vars: { [name === 'left' ? 'i' : 'j']: k, found }, ...show(hit ? { good: range(Math.min(k, other), Math.max(k, other) + 1) } : { now: [k] }, { now: [k], ...(across ? { [hit ? 'good' : 'bad']: [other] } : {}) }),
          }
        }
        for (let i = mid - 1; i >= 0; i--) {
          const lowLeft = range(mid, n).filter((j) => low[j] > low[i] && high[j] > high[i]), highLeft = range(mid, n).filter((j) => high[j] < high[i] && low[j] < low[i])
          const a = lowLeft.filter((j) => high[j] - j === low[i] - i), b = highLeft.filter((j) => low[j] + j === high[i] + i), fits = [...a, ...b], open = [...lowLeft, ...highLeft].filter((j) => !fits.includes(j))
          found += fits.length
          yield {
            at: 'mixed',
            say: `Begin at ${i}, one extreme on each side. ${lowLeft.length + highLeft.length ? `Place ${words([...lowLeft, ...highLeft])} can be the end.` : 'No end has just one new extreme.'} ${lowLeft.length ? `high − j has to be ${low[i] - i}.`.replace('-', '−') : ''}${lowLeft.length && highLeft.length ? ' Or ' : ''}${highLeft.length ? `low + j has to be ${high[i] + i}.` : ''} ${fits.length ? `It fits at place ${words(fits)}.` : lowLeft.length + highLeft.length ? 'None fits.' : ''}`.replace(/ +/g, ' ').trim(),
            vars: { i, found }, ...show(fits.length ? { good: range(i, fits[0] + 1) } : { now: [i] }, { now: [i], good: fits, pair: open }),
          }
        }
        yield { at: 'end', say: `Both halves and all four cases together: ${pictures(found)}.`, vars: { found }, ...show() }
        return found
      },
      code: {
        python: `
def good_pictures(shirts):
    n = len(shirts)
    low, high = shirts[:], shirts[:]
    up, down = [0] * (2 * n + 1), [0] * (2 * n + 1)

    def count(a, b):
        if b - a == 1:
            return 1                                                 #@ one
        mid = (a + b) // 2
        found = count(a, mid) + count(mid, b)                        #@ halves
        low[mid - 1] = high[mid - 1] = shirts[mid - 1]               #@ reach
        low[mid] = high[mid] = shirts[mid]                           #@ reach
        for i in range(mid - 2, a - 1, -1):
            low[i] = min(low[i + 1], shirts[i])
            high[i] = max(high[i + 1], shirts[i])
        for j in range(mid + 1, b):
            low[j] = min(low[j - 1], shirts[j])
            high[j] = max(high[j - 1], shirts[j])
        for i in range(a, mid):
            j = i + high[i] - low[i]                                 #@ left
            if mid <= j < b and high[j] < high[i] and low[j] > low[i]:
                found += 1                                           #@ lefthit
        for j in range(mid, b):
            i = j - high[j] + low[j]                                 #@ right
            if a <= i < mid and high[i] < high[j] and low[i] > low[j]:
                found += 1                                           #@ righthit
        p = q = s = t = mid
        for i in range(mid - 1, a - 1, -1):
            while q < b and low[q] > low[i]:
                up[high[q] - q + n] += 1
                q += 1
            while p < q and high[p] < high[i]:
                up[high[p] - p + n] -= 1
                p += 1
            found += up[low[i] - i + n]                              #@ mixed
            while t < b and high[t] < high[i]:
                down[low[t] + t] += 1
                t += 1
            while s < t and low[s] > low[i]:
                down[low[s] + s] -= 1
                s += 1
            found += down[high[i] + i]                               #@ mixed
        for j in range(p, q):
            up[high[j] - j + n] -= 1
        for j in range(s, t):
            down[low[j] + j] -= 1
        return found

    return count(0, n)                                               #@ end
`,
        js: `
function goodPictures(shirts) {
  const n = shirts.length, low = Int32Array.from(shirts), high = Int32Array.from(shirts);
  const up = new Int32Array(2 * n + 1), down = new Int32Array(2 * n + 1);

  function count(a, b) {
    if (b - a === 1) return 1;                                       //@ one
    const mid = (a + b) >> 1;
    let found = count(a, mid) + count(mid, b);                       //@ halves
    low[mid - 1] = high[mid - 1] = shirts[mid - 1];                  //@ reach
    low[mid] = high[mid] = shirts[mid];                              //@ reach
    for (let i = mid - 2; i >= a; i--) {
      low[i] = Math.min(low[i + 1], shirts[i]);
      high[i] = Math.max(high[i + 1], shirts[i]);
    }
    for (let j = mid + 1; j < b; j++) {
      low[j] = Math.min(low[j - 1], shirts[j]);
      high[j] = Math.max(high[j - 1], shirts[j]);
    }
    for (let i = a; i < mid; i++) {
      const j = i + high[i] - low[i];                                //@ left
      if (j >= mid && j < b && high[j] < high[i] && low[j] > low[i]) {
        found++;                                                     //@ lefthit
      }
    }
    for (let j = mid; j < b; j++) {
      const i = j - high[j] + low[j];                                //@ right
      if (i >= a && i < mid && high[i] < high[j] && low[i] > low[j]) {
        found++;                                                     //@ righthit
      }
    }
    let p = mid, q = mid, s = mid, t = mid;
    for (let i = mid - 1; i >= a; i--) {
      for (; q < b && low[q] > low[i]; q++) up[high[q] - q + n]++;
      for (; p < q && high[p] < high[i]; p++) up[high[p] - p + n]--;
      found += up[low[i] - i + n];                                   //@ mixed
      for (; t < b && high[t] < high[i]; t++) down[low[t] + t]++;
      for (; s < t && low[s] > low[i]; s++) down[low[s] + s]--;
      found += down[high[i] + i];                                    //@ mixed
    }
    for (; p < q; p++) up[high[p] - p + n]--;
    for (; s < t; s++) down[low[s] + s]--;
    return found;
  }

  return count(0, n);                                                //@ end
}
`,
        java: `
class Solution {
  static int n;
  static int[] shirts, low, high, up, down;

  static long goodPictures(int[] numbers) {
    shirts = numbers;
    n = shirts.length;
    low = new int[n];
    high = new int[n];
    up = new int[2 * n + 1];
    down = new int[2 * n + 1];
    return count(0, n);                                              //@ end
  }

  static long count(int a, int b) {
    if (b - a == 1) return 1;                                        //@ one
    int mid = (a + b) / 2;
    long found = count(a, mid) + count(mid, b);                      //@ halves
    low[mid - 1] = high[mid - 1] = shirts[mid - 1];                  //@ reach
    low[mid] = high[mid] = shirts[mid];                              //@ reach
    for (int i = mid - 2; i >= a; i--) {
      low[i] = Math.min(low[i + 1], shirts[i]);
      high[i] = Math.max(high[i + 1], shirts[i]);
    }
    for (int j = mid + 1; j < b; j++) {
      low[j] = Math.min(low[j - 1], shirts[j]);
      high[j] = Math.max(high[j - 1], shirts[j]);
    }
    for (int i = a; i < mid; i++) {
      int j = i + high[i] - low[i];                                  //@ left
      if (j >= mid && j < b && high[j] < high[i] && low[j] > low[i]) {
        found++;                                                     //@ lefthit
      }
    }
    for (int j = mid; j < b; j++) {
      int i = j - high[j] + low[j];                                  //@ right
      if (i >= a && i < mid && high[i] < high[j] && low[i] > low[j]) {
        found++;                                                     //@ righthit
      }
    }
    int p = mid, q = mid, s = mid, t = mid;
    for (int i = mid - 1; i >= a; i--) {
      for (; q < b && low[q] > low[i]; q++) up[high[q] - q + n]++;
      for (; p < q && high[p] < high[i]; p++) up[high[p] - p + n]--;
      found += up[low[i] - i + n];                                   //@ mixed
      for (; t < b && high[t] < high[i]; t++) down[low[t] + t]++;
      for (; s < t && low[s] > low[i]; s++) down[low[s] + s]--;
      found += down[high[i] + i];                                    //@ mixed
    }
    for (; p < q; p++) up[high[p] - p + n]--;
    for (; s < t; s++) down[low[s] + s]--;
    return found;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

static int n;
static vector<int> row, low, high, up, down;

long long countIn(int a, int b) {
  if (b - a == 1) return 1;                                          //@ one
  int mid = (a + b) / 2;
  long long found = countIn(a, mid) + countIn(mid, b);               //@ halves
  low[mid - 1] = high[mid - 1] = row[mid - 1];                       //@ reach
  low[mid] = high[mid] = row[mid];                                   //@ reach
  for (int i = mid - 2; i >= a; i--) {
    low[i] = min(low[i + 1], row[i]);
    high[i] = max(high[i + 1], row[i]);
  }
  for (int j = mid + 1; j < b; j++) {
    low[j] = min(low[j - 1], row[j]);
    high[j] = max(high[j - 1], row[j]);
  }
  for (int i = a; i < mid; i++) {
    int j = i + high[i] - low[i];                                    //@ left
    if (j >= mid && j < b && high[j] < high[i] && low[j] > low[i]) {
      found++;                                                       //@ lefthit
    }
  }
  for (int j = mid; j < b; j++) {
    int i = j - high[j] + low[j];                                    //@ right
    if (i >= a && i < mid && high[i] < high[j] && low[i] > low[j]) {
      found++;                                                       //@ righthit
    }
  }
  int p = mid, q = mid, s = mid, t = mid;
  for (int i = mid - 1; i >= a; i--) {
    for (; q < b && low[q] > low[i]; q++) up[high[q] - q + n]++;
    for (; p < q && high[p] < high[i]; p++) up[high[p] - p + n]--;
    found += up[low[i] - i + n];                                     //@ mixed
    for (; t < b && high[t] < high[i]; t++) down[low[t] + t]++;
    for (; s < t && low[s] > low[i]; s++) down[low[s] + s]--;
    found += down[high[i] + i];                                      //@ mixed
  }
  for (; p < q; p++) up[high[p] - p + n]--;
  for (; s < t; s++) down[low[s] + s]--;
  return found;
}

long long goodPictures(const vector<int>& shirts) {
  row = low = high = shirts;
  n = shirts.size();
  up.assign(2 * n + 1, 0);
  down.assign(2 * n + 1, 0);
  return countIn(0, n);                                              //@ end
}
`,
      },
    },
    {
      id: 'count-the-zeros',
      name: 'Keep what is missing for every beginning',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each child is pushed on two stacks and taken off at most once. Each time one is taken off, the tree adds something to a stretch, which costs about 2 · log n steps. That makes at most 2 · n such changes.',
      idea: [
        'Let the last child of the picture move to the right, and keep for every beginning how many numbers are missing up to it. That is never less than 0. So to count good pictures, count the zeros, and zeros are smallest values.',
        'A child with a larger number is the new largest for a block of beginnings. A stack holds the places where the largest number changes. When a place comes off, raise its block by the difference between the new largest and the old one. A second stack does the same for the smallest number.',
        'A segment tree raises a block at once and knows the smallest value and how often it occurs. With each new child one number less is missing for all beginnings before it. Instead of lowering them all, let the bar of beginning `i` start at `i`. Then “nothing is missing” reads as the place of the last child, and this is always the smallest value in the tree.',
      ],
      right: 'The bar of a beginning holds largest minus smallest plus its place. It is at least the place of the last child, because a picture of m children needs a span of m numbers or more, and it is equal to it exactly when nothing is missing. The last child alone always reaches it, and beginnings further right still have their own place, which is larger. So the smallest value of the whole tree is the right one, and its count is the number of good pictures that end here.',
      use: 'The way to go when children come one after the other, or when you want to know the count for each end. The same tree answers other questions of the form “how many beginnings reach the smallest value”.',
      views: { shirts: { type: 'row', label: 'shirts, places counted from 0' }, missing: { type: 'row', bars: true, label: 'numbers missing from here to the last child' } },
      *steps({ shirts }) {
        const n = shirts.length, bars = Array(n).fill(null), tops = [], lows = []
        let found = 0
        yield { at: 'begin', say: 'Every beginning gets a bar: how many numbers are missing from it to the last child. Nobody has come yet.', vars: { found }, shirts: { cells: shirts, tone: { gone: range(0, n) } }, missing: { cells: [...bars] } }
        for (let r = 0; r < n; r++) {
          const x = shirts[r], rows = { cells: shirts, at: { r }, tone: { now: [r], gone: range(r + 1, n) } }
          for (const [stack, bigger, word, mark] of [[tops, (a) => a < x, 'largest', 'rise'], [lows, (a) => a > x, 'smallest', 'sink']]) {
            const up = [], top = r - 1
            while (stack.length && bigger(shirts[stack.at(-1)])) {
              const p = stack.pop(), first = stack.length ? stack.at(-1) + 1 : 0
              for (let i = first; i <= p; i++) { bars[i] += Math.abs(x - shirts[p]); up[i] = Math.abs(x - shirts[p]) }
            }
            stack.push(r)
            if (!up.length) continue
            const first = up.findIndex((d) => d), list = up.slice(first)
            yield { at: mark, say: `The ${x} is a new ${word} number for pictures that begin at ${places(first, top)}. ${list.length === 1 ? 'This bar rises' : 'These bars rise'} by ${list.join(', ')}.`, vars: { r, found }, shirts: rows, missing: { cells: [...bars], tone: { bad: range(first, top + 1) } } }
          }
          for (let i = 0; i < r; i++) bars[i]--
          bars[r] = 0
          const zero = range(0, r + 1).filter((i) => bars[i] === 0)
          found += zero.length
          yield { at: 'count', say: r ? `The ${x} itself is missing no more, so all bars before it fall by 1. Now ${zero.length} ${zero.length === 1 ? 'bar is' : 'bars are'} at 0: ${zero.length} good ${zero.length === 1 ? 'picture ends' : 'pictures end'} here.` : `The ${x} comes first. For a picture of one child nothing is missing.`, vars: { r, found }, shirts: rows, missing: { cells: [...bars], tone: { good: zero } } }
        }
        yield { at: 'end', say: `Every child was the last one once. She likes ${pictures(found)}.`, vars: { found }, shirts: { cells: shirts }, missing: { cells: [...bars] } }
        return found
      },
      code: {
        python: `
def good_pictures(shirts):
    n = len(shirts)
    least, often, extra = [0] * (4 * n), [1] * (4 * n), [0] * (4 * n)

    def build(v, a, b):
        least[v] = a
        if a < b:
            mid = (a + b) // 2
            build(2 * v, a, mid)
            build(2 * v + 1, mid + 1, b)

    def lift(v, a, b, first, last, x):
        if first <= a and b <= last:
            least[v] += x
            extra[v] += x
            return
        mid = (a + b) // 2
        if first <= mid:
            lift(2 * v, a, mid, first, last, x)
        if last > mid:
            lift(2 * v + 1, mid + 1, b, first, last, x)
        p, q = least[2 * v], least[2 * v + 1]
        least[v] = min(p, q) + extra[v]
        often[v] = (often[2 * v] if p <= q else 0) + (often[2 * v + 1] if q <= p else 0)

    build(1, 0, n - 1)                                               #@ begin
    tops, lows, found = [-1], [-1], 0                                #@ begin
    for r in range(n):
        while len(tops) > 1 and shirts[tops[-1]] < shirts[r]:
            p = tops.pop()                                           #@ rise
            lift(1, 0, n - 1, tops[-1] + 1, p, shirts[r] - shirts[p])  #@ rise
        while len(lows) > 1 and shirts[lows[-1]] > shirts[r]:
            p = lows.pop()                                           #@ sink
            lift(1, 0, n - 1, lows[-1] + 1, p, shirts[p] - shirts[r])  #@ sink
        tops.append(r)
        lows.append(r)
        found += often[1]                                            #@ count
    return found                                                     #@ end
`,
        js: `
function goodPictures(shirts) {
  const n = shirts.length;
  const least = new Int32Array(4 * n), often = new Int32Array(4 * n).fill(1);
  const extra = new Int32Array(4 * n);

  function build(v, a, b) {
    least[v] = a;
    if (a === b) return;
    const mid = (a + b) >> 1;
    build(2 * v, a, mid);
    build(2 * v + 1, mid + 1, b);
  }

  function lift(v, a, b, first, last, x) {
    if (first <= a && b <= last) {
      least[v] += x;
      extra[v] += x;
      return;
    }
    const mid = (a + b) >> 1;
    if (first <= mid) lift(2 * v, a, mid, first, last, x);
    if (last > mid) lift(2 * v + 1, mid + 1, b, first, last, x);
    const p = least[2 * v], q = least[2 * v + 1];
    least[v] = Math.min(p, q) + extra[v];
    often[v] = (p <= q ? often[2 * v] : 0) + (q <= p ? often[2 * v + 1] : 0);
  }

  build(1, 0, n - 1);                                                //@ begin
  const tops = [-1], lows = [-1];                                    //@ begin
  let found = 0;                                                     //@ begin
  for (let r = 0; r < n; r++) {
    while (tops.length > 1 && shirts[tops[tops.length - 1]] < shirts[r]) {
      const p = tops.pop();                                          //@ rise
      lift(1, 0, n - 1, tops[tops.length - 1] + 1, p, shirts[r] - shirts[p]);  //@ rise
    }
    while (lows.length > 1 && shirts[lows[lows.length - 1]] > shirts[r]) {
      const p = lows.pop();                                          //@ sink
      lift(1, 0, n - 1, lows[lows.length - 1] + 1, p, shirts[p] - shirts[r]);  //@ sink
    }
    tops.push(r);
    lows.push(r);
    found += often[1];                                               //@ count
  }
  return found;                                                      //@ end
}
`,
        java: `
class Solution {
  static int[] least, often, extra;

  static void build(int v, int a, int b) {
    least[v] = a;
    often[v] = 1;
    if (a == b) return;
    int mid = (a + b) / 2;
    build(2 * v, a, mid);
    build(2 * v + 1, mid + 1, b);
  }

  static void lift(int v, int a, int b, int first, int last, int x) {
    if (first <= a && b <= last) {
      least[v] += x;
      extra[v] += x;
      return;
    }
    int mid = (a + b) / 2;
    if (first <= mid) lift(2 * v, a, mid, first, last, x);
    if (last > mid) lift(2 * v + 1, mid + 1, b, first, last, x);
    int p = least[2 * v], q = least[2 * v + 1];
    least[v] = Math.min(p, q) + extra[v];
    often[v] = (p <= q ? often[2 * v] : 0) + (q <= p ? often[2 * v + 1] : 0);
  }

  static long goodPictures(int[] shirts) {
    int n = shirts.length;
    least = new int[4 * n];
    often = new int[4 * n];
    extra = new int[4 * n];
    build(1, 0, n - 1);                                              //@ begin
    int[] tops = new int[n + 1], lows = new int[n + 1];              //@ begin
    tops[0] = lows[0] = -1;                                          //@ begin
    int t = 0, s = 0;                                                //@ begin
    long found = 0;                                                  //@ begin
    for (int r = 0; r < n; r++) {
      while (t > 0 && shirts[tops[t]] < shirts[r]) {
        int p = tops[t--];                                           //@ rise
        lift(1, 0, n - 1, tops[t] + 1, p, shirts[r] - shirts[p]);    //@ rise
      }
      while (s > 0 && shirts[lows[s]] > shirts[r]) {
        int p = lows[s--];                                           //@ sink
        lift(1, 0, n - 1, lows[s] + 1, p, shirts[p] - shirts[r]);    //@ sink
      }
      tops[++t] = r;
      lows[++s] = r;
      found += often[1];                                             //@ count
    }
    return found;                                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

static vector<int> least, often, extra;

void build(int v, int a, int b) {
  least[v] = a;
  if (a == b) return;
  int mid = (a + b) / 2;
  build(2 * v, a, mid);
  build(2 * v + 1, mid + 1, b);
}

void lift(int v, int a, int b, int first, int last, int x) {
  if (first <= a && b <= last) {
    least[v] += x;
    extra[v] += x;
    return;
  }
  int mid = (a + b) / 2;
  if (first <= mid) lift(2 * v, a, mid, first, last, x);
  if (last > mid) lift(2 * v + 1, mid + 1, b, first, last, x);
  int p = least[2 * v], q = least[2 * v + 1];
  least[v] = min(p, q) + extra[v];
  often[v] = (p <= q ? often[2 * v] : 0) + (q <= p ? often[2 * v + 1] : 0);
}

long long goodPictures(const vector<int>& shirts) {
  int n = shirts.size();
  least.assign(4 * n, 0);
  often.assign(4 * n, 1);
  extra.assign(4 * n, 0);
  build(1, 0, n - 1);                                                //@ begin
  vector<int> tops(1, -1), lows(1, -1);                              //@ begin
  long long found = 0;                                               //@ begin
  for (int r = 0; r < n; r++) {
    while (tops.size() > 1 && shirts[tops.back()] < shirts[r]) {
      int p = tops.back();                                           //@ rise
      tops.pop_back();                                               //@ rise
      lift(1, 0, n - 1, tops.back() + 1, p, shirts[r] - shirts[p]);  //@ rise
    }
    while (lows.size() > 1 && shirts[lows.back()] > shirts[r]) {
      int p = lows.back();                                           //@ sink
      lows.pop_back();                                               //@ sink
      lift(1, 0, n - 1, lows.back() + 1, p, shirts[p] - shirts[r]);  //@ sink
    }
    tops.push_back(r);
    lows.push_back(r);
    found += often[1];                                               //@ count
  }
  return found;                                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts only numbers in order',
      js: `
function goodPictures(shirts) {
  let found = 0, up = 0, down = 0;
  for (let i = 0; i < shirts.length; i++) {
    up = i && shirts[i] === shirts[i - 1] + 1 ? up + 1 : 1;
    down = i && shirts[i] === shirts[i - 1] - 1 ? down + 1 : 1;
    found += up + down - 1;
  }
  return found;
}
`,
    },
    {
      name: 'Stops at the first gap',
      js: `
function goodPictures(shirts) {
  let found = 0;
  for (let i = 0; i < shirts.length; i++) {
    let low = shirts[i], high = shirts[i];
    for (let j = i; j < shirts.length; j++) {
      low = Math.min(low, shirts[j]);
      high = Math.max(high, shirts[j]);
      if (high - low !== j - i) break;
      found++;
    }
  }
  return found;
}
`,
    },
    {
      name: 'Tests only the sum',
      js: `
function goodPictures(shirts) {
  let found = 0;
  for (let i = 0; i < shirts.length; i++) {
    let low = shirts[i], high = shirts[i], sum = 0;
    for (let j = i; j < shirts.length; j++) {
      low = Math.min(low, shirts[j]);
      high = Math.max(high, shirts[j]);
      sum += shirts[j];
      if (2 * sum === (low + high) * (j - i + 1)) found++;
    }
  }
  return found;
}
`,
    },
    {
      name: 'Compares only the two ends',
      js: `
function goodPictures(shirts) {
  const rising = new Map(), falling = new Map();
  let found = 0;
  shirts.forEach((x, j) => {
    rising.set(x - j, (rising.get(x - j) || 0) + 1);
    falling.set(x + j, (falling.get(x + j) || 0) + 1);
    found += rising.get(x - j) + falling.get(x + j) - 1;
  });
  return found;
}
`,
    },
    {
      name: 'Expects both extremes in one half',
      js: `
function goodPictures(shirts) {
  const low = [...shirts], high = [...shirts];
  const count = (a, b) => {
    if (b - a === 1) return 1;
    const mid = (a + b) >> 1;
    let found = count(a, mid) + count(mid, b);
    low[mid - 1] = high[mid - 1] = shirts[mid - 1];
    low[mid] = high[mid] = shirts[mid];
    for (let i = mid - 2; i >= a; i--) { low[i] = Math.min(low[i + 1], shirts[i]); high[i] = Math.max(high[i + 1], shirts[i]); }
    for (let j = mid + 1; j < b; j++) { low[j] = Math.min(low[j - 1], shirts[j]); high[j] = Math.max(high[j - 1], shirts[j]); }
    for (let i = a; i < mid; i++) { const j = i + high[i] - low[i]; if (j >= mid && j < b && high[j] < high[i] && low[j] > low[i]) found++; }
    for (let j = mid; j < b; j++) { const i = j - high[j] + low[j]; if (i >= a && i < mid && high[i] < high[j] && low[i] > low[j]) found++; }
    return found;
  };
  return count(0, shirts.length);
}
`,
    },
    {
      name: 'Does not take the old largest away',
      js: `
function goodPictures(shirts) {
  const n = shirts.length, least = new Float64Array(4 * n), often = new Int32Array(4 * n).fill(1), extra = new Float64Array(4 * n);
  const build = (v, a, b) => { least[v] = a; if (a === b) return; const mid = (a + b) >> 1; build(2 * v, a, mid); build(2 * v + 1, mid + 1, b); };
  const lift = (v, a, b, first, last, x) => {
    if (first <= a && b <= last) { least[v] += x; extra[v] += x; return; }
    const mid = (a + b) >> 1;
    if (first <= mid) lift(2 * v, a, mid, first, last, x);
    if (last > mid) lift(2 * v + 1, mid + 1, b, first, last, x);
    const p = least[2 * v], q = least[2 * v + 1];
    least[v] = Math.min(p, q) + extra[v];
    often[v] = (p <= q ? often[2 * v] : 0) + (q <= p ? often[2 * v + 1] : 0);
  };
  build(1, 0, n - 1);
  const tops = [-1], lows = [-1];
  let found = 0;
  for (let r = 0; r < n; r++) {
    while (tops.length > 1 && shirts[tops[tops.length - 1]] < shirts[r]) { const p = tops.pop(); lift(1, 0, n - 1, tops[tops.length - 1] + 1, p, shirts[r]); }
    while (lows.length > 1 && shirts[lows[lows.length - 1]] > shirts[r]) { const p = lows.pop(); lift(1, 0, n - 1, lows[lows.length - 1] + 1, p, shirts[p] - shirts[r]); }
    tops.push(r);
    lows.push(r);
    found += often[1];
  }
  return found;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function goodPictures(shirts) {
  const n = shirts.length, least = new Int32Array(4 * n), often = new Int32Array(4 * n).fill(1), extra = new Int32Array(4 * n);
  const build = (v, a, b) => { least[v] = a; if (a === b) return; const mid = (a + b) >> 1; build(2 * v, a, mid); build(2 * v + 1, mid + 1, b); };
  const lift = (v, a, b, first, last, x) => {
    if (first <= a && b <= last) { least[v] += x; extra[v] += x; return; }
    const mid = (a + b) >> 1;
    if (first <= mid) lift(2 * v, a, mid, first, last, x);
    if (last > mid) lift(2 * v + 1, mid + 1, b, first, last, x);
    const p = least[2 * v], q = least[2 * v + 1];
    least[v] = Math.min(p, q) + extra[v];
    often[v] = (p <= q ? often[2 * v] : 0) + (q <= p ? often[2 * v + 1] : 0);
  };
  build(1, 0, n - 1);
  const tops = [-1], lows = [-1];
  let found = 0;
  for (let r = 0; r < n; r++) {
    while (tops.length > 1 && shirts[tops[tops.length - 1]] < shirts[r]) { const p = tops.pop(); lift(1, 0, n - 1, tops[tops.length - 1] + 1, p, shirts[r] - shirts[p]); }
    while (lows.length > 1 && shirts[lows[lows.length - 1]] > shirts[r]) { const p = lows.pop(); lift(1, 0, n - 1, lows[lows.length - 1] + 1, p, shirts[p] - shirts[r]); }
    tops.push(r);
    lows.push(r);
    found = (found + often[1]) | 0;
  }
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for sorted children', text: 'The numbers only have to follow each other after you have put them in order. In the picture itself they may stand in any order, so comparing neighbours is not enough.', wrong: 'Counts only numbers in order', shows: { shirts: [4, 3, 5, 1, 2] } },
    { title: 'Giving up at a gap', text: 'A missing number may still come with the next child, or with the last one. A picture that is not fine says nothing about the longer ones.', wrong: 'Stops at the first gap', shows: { shirts: [2, 4, 1, 3] } },
    { title: 'Testing with the sum', text: 'The sum of a run is its length times the average of both ends. But other numbers can have the same sum: too much on one side makes up for too little on the other.', wrong: 'Tests only the sum', shows: { shirts: [1, 2, 4, 5, 3] } },
    { title: 'Forgetting the old largest', text: 'When the stack drops a place, its block already holds the old largest number. Only the difference to the new one may be added.', wrong: 'Does not take the old largest away', shows: { shirts: [1, 3, 2, 5, 4, 6] } },
    { title: 'Only two cases at the cut', text: 'The smallest number can stand on one side of the cut and the largest on the other. Then the length does not follow from one half alone, and these pictures have to be counted in their own way.', wrong: 'Expects both extremes in one half', shows: { shirts: [2, 1, 3, 4] } },
  ],
  questions: [
    { q: 'What if a number can occur twice?', a: 'Then a picture with a repeated number must not count, and the largest minus the smallest no longer tells the whole truth. Keep the last place of every number, and allow only beginnings behind the last repetition.' },
    { q: 'How many good pictures are there at least?', a: 'The n single children and the whole row, so n + 1 for two children or more. In a long row in random order there are hardly more than that, as a rule only a few neighbours such as 7 and 8.' },
    { q: 'Why does the tree keep a count beside the smallest value?', a: 'Because the smallest value alone only says that there is a good picture. When two parts of the tree have the same smallest value, their counts are added. Otherwise the count of the smaller one is taken.' },
    { q: 'Can I get the longest good picture with this?', a: 'For each last child, yes. Let the tree also keep the leftmost place with the smallest value: there the longest good picture begins that ends with this child. Over all children the longest one is always the whole row. If that one should not count, take the second such place from the left when the last child has come.' },
  ],
  related: ['longest-run-of-consecutive-numbers', 'smallest-value-and-how-often', 'sum-of-all-stretch-minimums', 'smallest-missing-number-over-all-stretches'],
}
