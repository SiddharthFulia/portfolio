const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 10,
  title: 'Largest sum of a stretch',
  known: ["Kadane's algorithm"],
  also: ['maximum subarray', 'maximum subarray sum', 'largest contiguous sum'],
  level: 'medium',
  sections: ['dp-sequences'],
  tags: ['dynamic programming', 'divide and conquer', 'recursion'],
  topics: ['arrays', 'divide-conquer'],
  about: 'Find the run of neighbouring numbers with the largest total when some of the numbers are negative.',

  task: [
    'You get a list `nums` with the points won or lost in each round of a game. Choose a stretch: one or more rounds that follow each other without a gap.',
    'Return the largest total that a stretch can have. At least one round has to be chosen, also when every round lost points.',
  ],
  call: {
    name: 'bestStretch',
    takes: { nums: { type: 'int[]', label: 'Points per round', min: -10000, max: 10000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { nums: [3, -5, 4, -1, 6, -9, 5] }, out: 9, why: '4 − 1 + 6 = 9. The loss of 1 in the middle is worth taking, the loss of 9 after it is not.' },
    { in: { nums: [-8, -3, -5] }, out: -3, why: 'Something has to be chosen, and the smallest loss is 3. An empty stretch with total 0 is not allowed.' },
    { in: { nums: [2, 7, 1] }, out: 10, why: 'Without negative numbers the whole list is the best stretch.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers', so: 'There are about 5 billion stretches in a list that long, too many to try all of them.' },
    { is: 'Each number between -10,000 and 10,000', so: 'No total goes beyond 1 billion, so 32 bits are enough.' },
  ],
  hints: [
    'Take one fixed place and look only at stretches that end there. How does the best of them look one place later?',
    'It is either the new number alone, or the new number together with the best stretch that ended just before it. When is it better to leave the old part behind?',
    'An old part with a total below 0 only pulls the new one down. Carry one total along, and note the largest value it ever has.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums: points per round' } },
    *steps({ nums }) {
      const draw = (say, tone = {}, span) => ({ say, nums: { cells: nums, tone, span: span ? { stretch: span } : {} } })
      yield draw('You get the points of seven rounds. Some are won, some are lost.')
      yield draw('A stretch is a run of neighbours. 3, 4 and 6 do not stand together, so they are not a stretch.', { bad: [0, 2, 4] })
      yield draw('All seven rounds together are a stretch, but the losses pull the total down to 3.', { pair: range(0, 7) }, [0, 6])
      yield draw('4, −1 and 6 make 9. No other stretch has more.', { good: [2, 3, 4] }, [2, 4])
      yield draw('Asked for is only the total: 9. It does not matter where the stretch lies.', { good: [2, 3, 4] }, [2, 4])
    },
  },
  hidden: [
    { name: 'One number', in: { nums: [6] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One loss', in: { nums: [-4] }, breaks: 'Code that begins with 0 as the best total.', catches: ['Begins with 0 as the best total'] },
    { name: 'All lost', in: { nums: [-7, -2, -9, -2] }, breaks: 'Code that begins with 0 as the best total.', catches: ['Begins with 0 as the best total'] },
    { name: 'Best at the very end', in: { nums: [5, -8, 3, -1, 7] }, breaks: 'Code that begins anew after every loss.', catches: ['Begins anew after every loss', 'Adds up everything that was won, with gaps'] },
    { name: 'Best at the very start', in: { nums: [6, 2, -9, 4] }, breaks: 'Code that returns the total that is carried at the end.', catches: ['Adds up everything that was won, with gaps', 'Returns the total that is carried at the end'] },
    { name: 'A loss that is just worth it', in: { nums: [5, -4, 5, -6, 5] }, breaks: 'Code that adds up everything that was won, with gaps.', catches: ['Begins anew after every loss', 'Adds up everything that was won, with gaps', 'Returns the total that is carried at the end'] },
    { name: 'Zeros between losses', in: { nums: [-3, 0, -2] }, breaks: 'Code that returns the total that is carried at the end.', catches: ['Returns the total that is carried at the end'] },
    { name: 'Largest numbers', in: { nums: [10000, 10000, -10000, 10000] }, breaks: 'Code that adds up everything that was won, with gaps.', catches: ['Adds up everything that was won, with gaps'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Try every start and every end” runs out of time here in some languages.', catches: ['every-start: js, python, cpp', 'Begins anew after every loss', 'Adds up everything that was won, with gaps', 'Returns the total that is carried at the end'], near: ['every-start: java'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every start and every end” runs out of time here in some languages.', catches: ['every-start: js, python, cpp', 'Begins anew after every loss', 'Adds up everything that was won, with gaps'], near: ['every-start: java'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ nums: r.ints(n, n > 9 ? -10000 : -9, n > 9 ? 10000 : 8) }),
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 3 === 1 ? -10000 : 10000)) }),

  approaches: [
    {
      id: 'every-start',
      name: 'Try every start and every end',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each start the total grows by one number per step, so each of the n · (n + 1) / 2 stretches costs one addition.',
      idea: [
        'Take each place in turn as the start of the stretch. Let the end move to the right from there and add one number after the other to a running total.',
        'After every addition the total belongs to one stretch. Compare it with the best one seen so far.',
      ],
      right: 'A stretch is fixed by its start and its end. The outer loop goes through all starts, the inner one through all ends that are not before the start, so no stretch is missing. Beginning with the first number, not with 0, keeps the answer right when all numbers are negative.',
      use: 'For lists of a few thousand numbers, and to compare a faster version against.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums }) {
        let best = nums[0]
        yield { at: 'begin', say: `The first number alone is a stretch too, so the best total starts at ${best}.`, vars: { best }, nums: { cells: nums, tone: { now: [0] } } }
        for (let start = 0; start < nums.length; start++) {
          let total = 0
          for (let end = start; end < nums.length; end++) {
            total += nums[end]
            const more = total > best
            best = Math.max(best, total)
            const what = end === start ? `Start at place ${start}. ${nums[start]} alone makes ${total}` : `Add ${nums[end]}. Places ${start} to ${end} make ${total}`
            yield { at: [...(end === start ? ['start'] : []), 'add', ...(more ? ['best'] : [])], say: `${what}${more ? ', the most so far.' : `, the best stays ${best}.`}`, vars: { best, start, end, total }, nums: { cells: nums, at: { start, end }, span: { stretch: [start, end] }, tone: { gone: range(0, start), ...(more ? { good: range(start, end + 1) } : { now: [end] }) } } }
          }
        }
        yield { at: 'end', say: `Every start is tried with every end. The largest total was ${best}.`, vars: { best }, nums: { cells: nums } }
        return best
      },
      code: {
        python: `
def best_stretch(nums):
    best = nums[0]                          #@ begin
    for start in range(len(nums)):          #@ start
        total = 0                           #@ start
        for end in range(start, len(nums)):
            total += nums[end]              #@ add
            if total > best:                #@ add
                best = total                #@ best
    return best                             #@ end
`,
        js: `
function bestStretch(nums) {
  let best = nums[0];                                  //@ begin
  for (let start = 0; start < nums.length; start++) {  //@ start
    let total = 0;                                     //@ start
    for (let end = start; end < nums.length; end++) {
      total += nums[end];                              //@ add
      if (total > best) best = total;                  //@ add best
    }
  }
  return best;                                         //@ end
}
`,
        java: `
class Solution {
  static int bestStretch(int[] nums) {
    int best = nums[0];                                  //@ begin
    for (int start = 0; start < nums.length; start++) {  //@ start
      int total = 0;                                     //@ start
      for (int end = start; end < nums.length; end++) {
        total += nums[end];                              //@ add
        if (total > best) best = total;                  //@ add best
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int bestStretch(const vector<int>& nums) {
  int n = nums.size(), best = nums[0];         //@ begin
  for (int start = 0; start < n; start++) {    //@ start
    int total = 0;                             //@ start
    for (int end = start; end < n; end++) {
      total += nums[end];                      //@ add
      if (total > best) best = total;          //@ add best
    }
  }
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'halves',
      name: 'Solve both halves, then the cut',
      time: 'O(n log n)', space: 'O(log n)',
      cost: 'Halving works log n times until single numbers are left. On each of these levels the walks away from the cuts touch every number once.',
      idea: [
        'Cut the list in the middle. The best stretch lies in the left half, or in the right half, or it runs across the cut. The two halves are smaller questions of the same kind, so the function calls itself for them.',
        'A stretch across the cut has two parts that do not influence each other: one that ends at the cut and one that begins there. Walk from the cut to the left and keep the largest total, do the same to the right, and add the two.',
      ],
      right: 'Every stretch lies left of the cut, right of it, or crosses it, so one of the three candidates is the best. For a crossing stretch the left part can be chosen without looking at the right one, which is why the best of each together are the best crossing stretch.',
      use: 'When you want to see how halving works, or when the numbers change: keep the results of the halves in a tree and only a few have to be worked out again.',
      views: { nums: { type: 'row', label: 'nums' }, open: { type: 'stack', label: 'places still being solved' } },
      *steps({ nums }) {
        const open = [], outside = (lo, hi) => [...range(0, lo), ...range(hi + 1, nums.length)]
        const solve = function* (lo, hi) {
          if (lo === hi) {
            yield { at: 'one', say: `Place ${lo} alone: the only stretch is ${nums[lo]}.`, vars: { best: nums[lo] }, nums: { cells: nums, tone: { gone: outside(lo, hi), good: [lo] } }, open: { cells: open } }
            return nums[lo]
          }
          const mid = Math.floor((lo + hi) / 2), halves = { left: [lo, mid, 'pair'], right: [mid + 1, hi, 'kept'] }
          open.push(`${lo}–${hi}`)
          yield { at: 'cut', say: `Cut places ${lo} to ${hi} between ${mid} and ${mid + 1}. First solve the left half, then the right one.`, vars: { lo, mid, hi }, nums: { cells: nums, span: halves, tone: { gone: outside(lo, hi) } }, open: { cells: open, tone: { now: [open.length - 1] } } }
          const left = yield* solve(lo, mid)
          const right = yield* solve(mid + 1, hi)
          let toLeft = -Infinity, toRight = -Infinity, a = mid, b = mid + 1
          for (let i = mid, total = 0; i >= lo; i--) { total += nums[i]; if (total > toLeft) { toLeft = total; a = i } }
          for (let i = mid + 1, total = 0; i <= hi; i++) { total += nums[i]; if (total > toRight) { toRight = total; b = i } }
          const across = toLeft + toRight, best = Math.max(left, right, across)
          yield { at: 'across', say: `Back at places ${lo} to ${hi}. Best up to the cut: ${toLeft}. Best from the cut on: ${toRight}. Across it they make ${across}.`, vars: { left, right, across }, nums: { cells: nums, span: { across: [a, b] }, tone: { gone: outside(lo, hi), pair: range(a, mid + 1), kept: range(mid + 1, b + 1) } }, open: { cells: open, tone: { now: [open.length - 1] } } }
          yield { at: 'join', say: `Left ${left}, right ${right}, across ${across}. The largest total in places ${lo} to ${hi} is ${best}.`, vars: { left, right, across, best }, nums: { cells: nums, tone: { gone: outside(lo, hi), good: range(lo, hi + 1) } }, open: { cells: open, tone: { good: [open.length - 1] } } }
          open.pop()
          return best
        }
        const best = yield* solve(0, nums.length - 1)
        yield { at: 'end', say: `The whole list is solved. The largest total is ${best}.`, vars: { best }, nums: { cells: nums }, open: { cells: [] } }
        return best
      },
      code: {
        python: `
def best_stretch(nums):
    def solve(lo, hi):
        if lo == hi:
            return nums[lo]                      #@ one
        mid = (lo + hi) // 2                     #@ cut
        left = solve(lo, mid)                    #@ cut
        right = solve(mid + 1, hi)               #@ cut

        total, to_left = 0, float("-inf")
        for i in range(mid, lo - 1, -1):         #@ across
            total += nums[i]                     #@ across
            to_left = max(to_left, total)        #@ across
        total, to_right = 0, float("-inf")
        for i in range(mid + 1, hi + 1):         #@ across
            total += nums[i]                     #@ across
            to_right = max(to_right, total)      #@ across
        return max(left, right, to_left + to_right)   #@ join

    return solve(0, len(nums) - 1)               #@ end
`,
        js: `
function bestStretch(nums) {
  function solve(lo, hi) {
    if (lo === hi) return nums[lo];                    //@ one
    const mid = Math.floor((lo + hi) / 2);             //@ cut
    const left = solve(lo, mid);                       //@ cut
    const right = solve(mid + 1, hi);                  //@ cut

    let toLeft = -Infinity, toRight = -Infinity;
    for (let i = mid, total = 0; i >= lo; i--) {       //@ across
      total += nums[i];                                //@ across
      toLeft = Math.max(toLeft, total);                //@ across
    }
    for (let i = mid + 1, total = 0; i <= hi; i++) {   //@ across
      total += nums[i];                                //@ across
      toRight = Math.max(toRight, total);              //@ across
    }
    return Math.max(left, right, toLeft + toRight);    //@ join
  }
  return solve(0, nums.length - 1);                    //@ end
}
`,
        java: `
class Solution {
  static int bestStretch(int[] nums) {
    return solve(nums, 0, nums.length - 1);                       //@ end
  }

  static int solve(int[] nums, int lo, int hi) {
    if (lo == hi) return nums[lo];                                //@ one
    int mid = (lo + hi) / 2;                                      //@ cut
    int left = solve(nums, lo, mid);                              //@ cut
    int right = solve(nums, mid + 1, hi);                         //@ cut

    int toLeft = Integer.MIN_VALUE, toRight = Integer.MIN_VALUE;
    for (int i = mid, total = 0; i >= lo; i--) {                  //@ across
      total += nums[i];                                           //@ across
      toLeft = Math.max(toLeft, total);                           //@ across
    }
    for (int i = mid + 1, total = 0; i <= hi; i++) {              //@ across
      total += nums[i];                                           //@ across
      toRight = Math.max(toRight, total);                         //@ across
    }
    return Math.max(Math.max(left, right), toLeft + toRight);     //@ join
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int solve(const vector<int>& nums, int lo, int hi) {
  if (lo == hi) return nums[lo];                        //@ one
  int mid = (lo + hi) / 2;                              //@ cut
  int left = solve(nums, lo, mid);                      //@ cut
  int right = solve(nums, mid + 1, hi);                 //@ cut

  int toLeft = INT_MIN, toRight = INT_MIN;
  for (int i = mid, total = 0; i >= lo; i--) {          //@ across
    total += nums[i];                                   //@ across
    toLeft = max(toLeft, total);                        //@ across
  }
  for (int i = mid + 1, total = 0; i <= hi; i++) {      //@ across
    total += nums[i];                                   //@ across
    toRight = max(toRight, total);                      //@ across
  }
  return max({left, right, toLeft + toRight});          //@ join
}

int bestStretch(const vector<int>& nums) {
  return solve(nums, 0, (int)nums.size() - 1);          //@ end
}
`,
      },
    },
    {
      id: 'ends-here',
      name: 'Carry the best stretch that ends here',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk, and for each number one comparison with 0, one addition and one look at the best. Only two totals are kept.',
      idea: [
        'Walk through the list once and carry a single total, `here`: the best a stretch can have if it ends exactly at the current number.',
        'For the next number there are only two choices. Append it to the stretch you carry, or drop that stretch and begin a new one with the number. A carried total above 0 is a gift, so append. A total of 0 or less brings nothing, so begin anew.',
        'The best stretch of the whole list ends somewhere, so its total was in `here` at that moment. Note the largest value.',
      ],
      right: 'Take the best stretch that ends at some place and cut off its last number. What remains is empty or ends one place earlier, and there it cannot beat the total that was carried. So comparing just these two choices gives the true best for each place, and every stretch is covered by the place where it ends.',
      use: 'The usual choice. It reads the numbers one by one, so it also works on a stream that never ends.',
      views: { nums: { type: 'row', label: 'nums' }, ends: { type: 'row', label: 'best total that ends at each place' } },
      *steps({ nums }) {
        let here = nums[0], best = nums[0], start = 0, from = 0, to = 0
        const ends = [here]
        yield { at: 'begin', say: `At place 0 there is only one stretch, the ${here} alone. It is also the best so far.`, vars: { here, best }, nums: { cells: nums, at: { i: 0 }, span: { stretch: [0, 0] }, tone: { good: [0] } }, ends: { cells: ends, tone: { good: [0] } } }
        for (let i = 1; i < nums.length; i++) {
          const x = nums[i], before = here, grow = before > 0
          if (!grow) start = i
          here = grow ? before + x : x
          ends.push(here)
          const more = here > best
          if (more) { best = here; from = start; to = i }
          const why = grow ? `The stretch before brings ${before}, so append ${x}: ${here}` : `The stretch before makes ${before} and brings nothing. Begin anew with ${x}`
          yield { at: [grow ? 'append' : 'anew', 'note'], say: `${why}${more ? ', the most so far.' : `. The best stays ${best}.`}`, vars: { x, here, best }, nums: { cells: nums, at: { i }, span: { stretch: [start, i] }, tone: { gone: range(0, start), ...(more ? { good: range(start, i + 1) } : { now: [i] }) } }, ends: { cells: ends, tone: more ? { good: [i] } : { now: [i] } } }
        }
        yield { at: 'end', say: `The largest total that ended anywhere is ${best}, reached at place ${to}.`, vars: { best }, nums: { cells: nums, span: { stretch: [from, to] }, tone: { good: range(from, to + 1) } }, ends: { cells: ends, tone: { good: [to] } } }
        return best
      },
      code: {
        python: `
def best_stretch(nums):
    here = best = nums[0]          #@ begin
    for i in range(1, len(nums)):
        x = nums[i]
        if here > 0:
            here += x              #@ append
        else:
            here = x               #@ anew
        best = max(best, here)     #@ note
    return best                    #@ end
`,
        js: `
function bestStretch(nums) {
  let here = nums[0], best = nums[0];    //@ begin
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    if (here > 0) here += x;             //@ append
    else here = x;                       //@ anew
    best = Math.max(best, here);         //@ note
  }
  return best;                           //@ end
}
`,
        java: `
class Solution {
  static int bestStretch(int[] nums) {
    int here = nums[0], best = nums[0];    //@ begin
    for (int i = 1; i < nums.length; i++) {
      int x = nums[i];
      if (here > 0) here += x;             //@ append
      else here = x;                       //@ anew
      best = Math.max(best, here);         //@ note
    }
    return best;                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestStretch(const vector<int>& nums) {
  int here = nums[0], best = nums[0];      //@ begin
  for (int i = 1; i < (int)nums.size(); i++) {
    int x = nums[i];
    if (here > 0) here += x;               //@ append
    else here = x;                         //@ anew
    best = max(best, here);                //@ note
  }
  return best;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins with 0 as the best total',
      js: `
function bestStretch(nums) {
  let here = 0, best = 0;
  for (const x of nums) {
    here = Math.max(0, here + x);
    best = Math.max(best, here);
  }
  return best;
}
`,
    },
    {
      name: 'Begins anew after every loss',
      js: `
function bestStretch(nums) {
  let here = nums[0], best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    here = nums[i] < 0 || nums[i - 1] < 0 ? nums[i] : here + nums[i];
    best = Math.max(best, here);
  }
  return best;
}
`,
    },
    {
      name: 'Adds up everything that was won, with gaps',
      js: `
function bestStretch(nums) {
  const won = nums.filter((x) => x > 0);
  return won.length ? won.reduce((a, b) => a + b) : Math.max(...nums);
}
`,
    },
    {
      name: 'Returns the total that is carried at the end',
      js: `
function bestStretch(nums) {
  let here = nums[0];
  for (let i = 1; i < nums.length; i++) here = Math.max(nums[i], here + nums[i]);
  return here;
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting the best total at 0', text: 'When every round lost points, 0 would win, although no stretch has that total. Begin with the first number of the list.', wrong: 'Begins with 0 as the best total', shows: { nums: [-8, -3, -5] } },
    { title: 'Dropping the stretch at the first loss', text: 'A loss is no reason to begin anew, a carried total of 0 or less is. After 5 and −4 there is still 1 left, and that 1 helps the next number.', wrong: 'Begins anew after every loss', shows: { nums: [5, -4, 5] } },
    { title: 'Forgetting to note the best on the way', text: '`here` belongs to the current place only and can fall again. The answer is the largest value it had, not the last one.', wrong: 'Returns the total that is carried at the end', shows: { nums: [6, 2, -9, 4] } },
    { title: 'Skipping the losses', text: 'A stretch has no gaps. Whoever wants the 5 on both sides of a loss has to take the loss as well.', wrong: 'Adds up everything that was won, with gaps', shows: { nums: [5, -2, 5] } },
  ],
  questions: [
    { q: 'What is Kadane’s algorithm?', a: 'The walk with one carried total, named after Jay Kadane. It is a small case of dynamic programming: the answer for each place is built from the answer one place before, and only that one has to be remembered.' },
    { q: 'How do I find where the best stretch begins and ends?', a: 'Remember the place at which you last began anew. Whenever the best total grows, copy that place and the current one. They are the two ends of the best stretch so far.' },
    { q: 'What if an empty stretch is allowed?', a: 'Then the answer is never below 0. Start both totals at 0 and set `here` back to 0 whenever it falls below.' },
    { q: 'Can a sliding window solve it?', a: 'No. A window needs a rule for when to pull in its left end, such as “the sum is too large”. With negative numbers a longer stretch can have a smaller sum, so there is no such rule.' },
    { q: 'How is this connected with buying and selling once?', a: 'Write down by how much the price changes from day to day. The gain between two days is the sum of the changes between them, so the best trade is the stretch of changes with the largest sum.' },
  ],
}
