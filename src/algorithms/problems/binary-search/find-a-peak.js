const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const outside = (lo, hi, n) => [...range(0, lo), ...range(hi + 1, n)]

export default {
  rank: 112,
  title: 'Find a peak',
  known: ['local maximum'],
  also: ['find peak element', 'peak finding'],
  level: 'medium',
  tags: ['binary search', 'divide and conquer'],
  topics: ['searching', 'divide-conquer', 'arrays'],
  about: 'Find any place that is higher than both of its neighbours, in a list that is not sorted at all.',

  task: [
    'Along a hiking trail the height was measured at equal distances. `nums` holds the heights in centimetres, and no two neighbours are equal. A peak is a place that is higher than the places directly before and after it.',
    'Return the place of a peak, counted from 0. If there are several, any of them is right. Where the trail begins and ends, the side without a neighbour counts as lower.',
  ],
  call: {
    name: 'findPeak',
    takes: { nums: { type: 'int[]', label: 'Heights along the trail', min: 0, max: 1000000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int',
    valid: ({ nums }) => nums.some((x, i) => i && x === nums[i - 1]) ? 'Heights along the trail: two neighbours may not be equal.' : undefined,
  },
  examples: [
    { in: { nums: [3, 6, 9, 4, 7, 12, 5] }, out: 5, why: 'The 12 at place 5 is higher than 7 and 5. Place 2 with its 9 is a peak too and just as right.' },
    { in: { nums: [2, 5, 8, 11] }, out: 3, why: 'The trail only rises. Behind its end counts as lower, so the last place is a peak.' },
    { in: { nums: [10, 6, 1] }, out: 0, why: 'Here the beginning is the peak.' },
  ],
  limits: [
    { is: '1 to 100,000 heights', so: 'Looking at all of them takes 100,000 steps. It is possible with 17 looks at two neighbours each.' },
    { is: 'Neighbours are never equal', so: 'From every place the trail goes either up or down to the next one. There is always a peak.', met: ({ nums }) => nums.length > 1 },
  ],
  hints: [
    'Is there always a peak? Think of the highest place of all.',
    'Stand anywhere and look at the next place. It is higher. What do you know about the part of the trail in front of you?',
    'If it goes up to the right, there is a peak on the right: either the trail falls again somewhere, or it rises to the end. So the left part may go.',
  ],
  asks: {
    views: { nums: { type: 'row', bars: true, label: 'nums' } },
    *steps({ nums }) {
      const draw = (say, more = {}) => ({ say, nums: { cells: nums, ...more } })
      yield draw('Seven heights along a trail. They go up and down in no order.')
      yield draw('The 9 at place 2 is higher than the 6 before it and the 4 behind it. It is a peak.', { tone: { good: [2], pair: [1, 3] } })
      yield draw('The 7 at place 4 is higher than the 4, but not higher than the 12. It is no peak.', { tone: { bad: [4], pair: [3, 5] } })
      yield draw('The 12 at place 5 is higher than 7 and 5. That is a second peak.', { tone: { good: [5], pair: [4, 6] } })
      yield draw('One is enough, and any will do. Both 2 and 5 are right answers.', { tone: { good: [2, 5] } })
    },
  },
  hidden: [
    { name: 'One place', in: { nums: [4] }, breaks: 'Code that never considers the two ends.', catches: ['Gives the height instead of the place', 'Never considers the two ends'] },
    { name: 'Two places, up', in: { nums: [1, 2] }, breaks: 'Code that gives the height instead of the place.', catches: ['Gives the height instead of the place', 'Never considers the two ends', 'Goes to the lower side and ends in a valley'] },
    { name: 'Two places, down', in: { nums: [2, 1] }, breaks: 'Code that goes to the lower side and ends in a valley.', catches: ['Gives the height instead of the place', 'Never considers the two ends', 'Goes to the lower side and ends in a valley'] },
    { name: 'A single mountain', in: { nums: [1, 3, 8, 15, 11, 6, 2] }, breaks: 'Code that compares only with the place before.', catches: ['Gives the height instead of the place', 'Compares only with the place before', 'Goes to the lower side and ends in a valley'] },
    { name: 'A valley, peaks at both ends', in: { nums: [9, 5, 2, 4, 7] }, breaks: 'Code that compares only with the place before, or that never considers the two ends.', catches: ['Gives the height instead of the place', 'Never considers the two ends', 'Compares only with the place before', 'Goes to the lower side and ends in a valley'] },
    { name: 'Up and down all the time', in: { nums: [1, 6, 2, 7, 3, 8, 4, 9] }, breaks: 'Code that gives the height instead of the place, or that goes to the lower side and ends in a valley.', catches: ['Gives the height instead of the place', 'Goes to the lower side and ends in a valley'] },
    { name: 'Down, with a last step up', in: { nums: [20, 16, 11, 7, 5, 6] }, breaks: 'Code that never considers the two ends, or that gives the height instead of the place.', catches: ['Gives the height instead of the place', 'Never considers the two ends', 'Goes to the lower side and ends in a valley'] },
    { name: 'Peak right after the beginning', in: { nums: [5, 6, 4, 3, 2, 1, 0] }, breaks: 'Code that goes to the lower side and ends in a valley, or that gives the height instead of the place.', catches: ['Gives the height instead of the place', 'Goes to the lower side and ends in a valley'] },
    { name: 'Up in the middle, low at the end', in: { nums: [6, 1, 5, 9, 2] }, breaks: 'Code that compares only with the place before, or that goes to the lower side and ends in a valley.', catches: ['Gives the height instead of the place', 'Compares only with the place before', 'Goes to the lower side and ends in a valley'] },
    { name: 'Lowest and highest values', in: { nums: [0, 1000000, 999999] }, breaks: 'Code that gives the height instead of the place, or that goes to the lower side and ends in a valley.', catches: ['Gives the height instead of the place', 'Goes to the lower side and ends in a valley'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that gives the height instead of the place, or that goes to the lower side and ends in a valley.', catches: ['Gives the height instead of the place', 'Goes to the lower side and ends in a valley'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that compares only with the place before, or that never considers the two ends.', catches: ['Never considers the two ends', 'Compares only with the place before', 'Goes to the lower side and ends in a valley'] },
  ],
  random(r, n = r.int(1, 10)) {
    const top = n > 10 ? 1000000 : 14
    let before = -1
    return { nums: r.list(n, () => { let x = r.int(0, top); if (x === before) x = (x + 1) % (top + 1); before = x; return x }) }
  },
  worst: (n) => ({ nums: range(0, n) }),
  same: (got, want, { nums }) => Number.isInteger(got) && got >= 0 && got < nums.length
    && (got === 0 || nums[got - 1] < nums[got]) && (got === nums.length - 1 || nums[got + 1] < nums[got]),

  approaches: [
    {
      id: 'highest-of-all',
      name: 'Take the highest place of all',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every height is looked at once, also behind the place that is returned in the end.',
      idea: ['Look for the highest place of the whole trail. Remember the best place so far and replace it when a higher one comes.'],
      right: 'No place is higher than the highest one, and its neighbours cannot be equal to it. So both are lower, and it is a peak. This also shows that every trail has one.',
      use: 'When you want the highest peak and not just any. For that question nothing faster exists, because any height that was not looked at could be the highest.',
      views: { nums: { type: 'row', bars: true, label: 'nums' } },
      *steps({ nums }) {
        let best = 0
        yield { at: 'begin', say: `Begin with place 0. Its ${nums[0]} is the highest so far.`, vars: { best }, nums: { cells: nums, at: { best }, tone: { good: [0] } } }
        for (let i = 1; i < nums.length; i++) {
          const old = best, higher = nums[i] > nums[best]
          if (higher) best = i
          yield { at: higher ? 'higher' : 'look', say: higher ? `${nums[i]} is higher than ${nums[old]}. The best place is now ${i}.` : `${nums[i]} is ${nums[i] === nums[best] ? 'just as high as the best, not higher' : `not higher than ${nums[best]}`}. Place ${best} stays the best.`, vars: { best, i }, nums: { cells: nums, at: { i }, tone: { good: [best], [higher ? 'gone' : 'now']: higher ? range(0, i) : [i], ...(higher ? {} : { gone: range(0, i).filter((x) => x !== best) }) } } }
        }
        yield { at: 'done', say: `Nothing is higher than ${nums[best]}, so its neighbours are lower. Place ${best} is a peak.`, vars: { best }, nums: { cells: nums, at: { best }, tone: { good: [best], pair: [best - 1, best + 1].filter((x) => x >= 0 && x < nums.length) } } }
        return best
      },
      code: {
        python: `
def find_peak(nums):
    best = 0                                #@ begin
    for i in range(1, len(nums)):
        if nums[i] > nums[best]:            #@ look
            best = i                        #@ higher
    return best                             #@ done
`,
        js: `
function findPeak(nums) {
  let best = 0;                             //@ begin
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] > nums[best]) {             //@ look
      best = i;                             //@ higher
    }
  }
  return best;                              //@ done
}
`,
        java: `
class Solution {
  static int findPeak(int[] nums) {
    int best = 0;                           //@ begin
    for (int i = 1; i < nums.length; i++) {
      if (nums[i] > nums[best]) {           //@ look
        best = i;                           //@ higher
      }
    }
    return best;                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findPeak(const vector<int>& nums) {
  int best = 0;                             //@ begin
  for (int i = 1; i < (int)nums.size(); i++) {
    if (nums[i] > nums[best]) {             //@ look
      best = i;                             //@ higher
    }
  }
  return best;                              //@ done
}
`,
      },
    },
    {
      id: 'walk-uphill',
      name: 'Walk on while it goes up',
      time: 'O(n)', space: 'O(1)',
      cost: 'On hilly ground the walk is over after a few steps. On a trail that only rises it goes to the very end.',
      idea: ['Start at the beginning. As long as the next place is higher, go there. Where it is not, or where the trail ends, stop.'],
      right: 'You came to the last place from a lower one, or it is the very beginning, where the missing neighbour counts as lower. The next place is lower too, or there is none. So both sides are lower.',
      use: 'When peaks are frequent, as in measurements that go up and down a lot, or when the heights arrive one by one and you want to stop early.',
      views: { nums: { type: 'row', bars: true, label: 'nums' } },
      *steps({ nums }) {
        const n = nums.length
        let i = 0
        const draw = (at, say, tone) => ({ at, say, vars: { i }, nums: { cells: nums, at: { i }, tone: { gone: range(0, i), ...tone } } })
        yield draw('begin', `Start at place 0, at height ${nums[0]}.`, { now: [0] })
        while (i < n - 1 && nums[i] < nums[i + 1]) {
          i++
          yield draw('up', `Place ${i} is higher: ${nums[i]} after ${nums[i - 1]}. Go there.`, { now: [i] })
        }
        yield draw('done', i < n - 1 ? `The next place has only ${nums[i + 1]}. It goes down from here${i ? ', and it went up to here' : ''}. Place ${i} is a peak.` : `The trail ends here, and behind the end counts as lower. Place ${i} is a peak.`, { good: [i], pair: i < n - 1 ? [i + 1] : [] })
        return i
      },
      code: {
        python: `
def find_peak(nums):
    i = 0                                   #@ begin
    while i < len(nums) - 1 and nums[i] < nums[i + 1]:
        i += 1                              #@ up
    return i                                #@ done
`,
        js: `
function findPeak(nums) {
  let i = 0;                                //@ begin
  while (i < nums.length - 1 && nums[i] < nums[i + 1]) {
    i++;                                    //@ up
  }
  return i;                                 //@ done
}
`,
        java: `
class Solution {
  static int findPeak(int[] nums) {
    int i = 0;                              //@ begin
    while (i < nums.length - 1 && nums[i] < nums[i + 1]) {
      i++;                                  //@ up
    }
    return i;                               //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findPeak(const vector<int>& nums) {
  int i = 0, last = (int)nums.size() - 1;   //@ begin
  while (i < last && nums[i] < nums[i + 1]) {
    i++;                                    //@ up
  }
  return i;                                 //@ done
}
`,
      },
    },
    {
      id: 'follow-the-rise',
      name: 'Follow the rising side',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One comparison of two neighbours halves what is left. After 17 rounds a single place remains out of 100,000.',
      idea: [
        'Look at the place in the middle and at the one after it. If it goes up there, keep the part behind the middle. If it goes down, keep the part up to the middle, with the middle itself.',
        'Do the same with the part that is left, until it is a single place. That one is a peak.',
      ],
      right: 'The part that is kept always has lower ground on both sides: at the start outside the trail, later because the cut was made where the kept side is the higher one. In such a part the highest place is a peak, since it is higher than its neighbours inside and those outside. So a peak is always kept, and when one place is left, it must be the one.',
      use: 'When the list is long and lies in memory, or when each measurement is expensive. It shows that halving does not need a sorted list, only a reason why one half may go.',
      views: { nums: { type: 'row', bars: true, label: 'nums' } },
      *steps({ nums }) {
        const n = nums.length
        let lo = 0, hi = n - 1
        const draw = (at, say, vars, more) => ({ at, say, vars: { lo, hi, ...vars }, nums: { cells: nums, ...more } })
        yield draw('begin', n === 1 ? 'There is a single place, so nothing has to be compared.' : `A peak is somewhere from place 0 to ${hi}. Outside the trail counts as lower.`, {}, { at: { lo, hi } })
        while (lo < hi) {
          const middle = (lo + hi) >> 1, up = nums[middle] < nums[middle + 1], was = { lo, hi }
          if (up) lo = middle + 1; else hi = middle
          const gone = up ? range(was.lo, middle + 1) : range(middle + 1, was.hi + 1)
          yield draw(up ? 'up' : 'down', `From place ${middle} to ${middle + 1} it goes ${up ? 'up' : 'down'}, from ${nums[middle]} to ${nums[middle + 1]}. So there is a peak ${up ? 'behind' : 'at or before'} place ${middle}: ${up ? `lo moves to ${lo}` : `hi moves to ${hi}`}.`, { middle },
            { at: { lo, middle, hi }, tone: { gone: [...outside(was.lo, was.hi, n), ...gone.filter((x) => x !== middle && x !== middle + 1)], [up ? 'good' : 'bad']: [middle + 1], [up ? 'bad' : 'good']: [middle] } })
        }
        yield draw('done', `Only place ${lo} is left, with height ${nums[lo]}. It is higher than everything next to it, so it is a peak.`, {}, { at: { peak: lo }, tone: { good: [lo], pair: [lo - 1, lo + 1].filter((x) => x >= 0 && x < n) } })
        return lo
      },
      code: {
        python: `
def find_peak(nums):
    lo, hi = 0, len(nums) - 1               #@ begin
    while lo < hi:
        middle = (lo + hi) // 2
        if nums[middle] < nums[middle + 1]:
            lo = middle + 1                 #@ up
        else:
            hi = middle                     #@ down
    return lo                               #@ done
`,
        js: `
function findPeak(nums) {
  let lo = 0, hi = nums.length - 1;         //@ begin
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] < nums[middle + 1]) lo = middle + 1;   //@ up
    else hi = middle;                       //@ down
  }
  return lo;                                //@ done
}
`,
        java: `
class Solution {
  static int findPeak(int[] nums) {
    int lo = 0, hi = nums.length - 1;       //@ begin
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (nums[middle] < nums[middle + 1]) lo = middle + 1;   //@ up
      else hi = middle;                     //@ down
    }
    return lo;                              //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findPeak(const vector<int>& nums) {
  int lo = 0, hi = (int)nums.size() - 1;    //@ begin
  while (lo < hi) {
    int middle = (lo + hi) / 2;
    if (nums[middle] < nums[middle + 1]) lo = middle + 1;     //@ up
    else hi = middle;                       //@ down
  }
  return lo;                                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives the height instead of the place',
      js: `
function findPeak(nums) {
  let i = 0;
  while (i < nums.length - 1 && nums[i] < nums[i + 1]) i++;
  return nums[i];
}
`,
    },
    {
      name: 'Never considers the two ends',
      js: `
function findPeak(nums) {
  for (let i = 1; i < nums.length - 1; i++) {
    if (nums[i] > nums[i - 1] && nums[i] > nums[i + 1]) return i;
  }
  return -1;
}
`,
    },
    {
      name: 'Compares only with the place before',
      js: `
function findPeak(nums) {
  for (let i = 1; i < nums.length; i++) if (nums[i] > nums[i - 1]) return i;
  return 0;
}
`,
    },
    {
      name: 'Goes to the lower side and ends in a valley',
      js: `
function findPeak(nums) {
  let lo = 0, hi = nums.length - 1;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] > nums[middle + 1]) lo = middle + 1; else hi = middle;
  }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting both ends', text: 'A trail that only rises has its peak at the last place, one that only falls at the first. A loop over the inner places finds neither.', wrong: 'Never considers the two ends', shows: { nums: [1, 4, 6] } },
    { title: 'Following the wrong side', text: 'On the lower side there may be no peak at all, only a slope that goes down to the end. Only the higher side is certain.', wrong: 'Goes to the lower side and ends in a valley', shows: { nums: [4, 8, 5] } },
    { title: 'Dropping the middle when it goes down', text: 'The middle is higher than the next place then, so it may be the peak itself. `hi = middle` keeps it, `hi = middle - 1` loses it.' },
    { title: 'Returning the height', text: 'The question is where the peak is. Its height is `nums` at this place, and the other way round there may be several places with the same height.', wrong: 'Gives the height instead of the place', shows: { nums: [2, 9, 3] } },
  ],
  questions: [
    { q: 'How can halving work when nothing is sorted?', a: 'It does not need order. It needs a reason why the kept half contains an answer. Here the reason is that you are going up when you enter it, and the ground beyond its other end is lower.' },
    { q: 'Does this find the highest peak?', a: 'Not always. It finds some peak. For the highest one every place has to be looked at, because a single high place could hide anywhere.' },
    { q: 'What if neighbours may be equal?', a: 'On flat ground neither side is promised to have a peak. In a list of zeros with a single 1, all comparisons say “equal” until you happen to meet the 1. Then no method is faster than looking at all places.' },
    { q: 'Why does `nums[middle + 1]` never read past the end?', a: 'As long as `lo` is smaller than `hi`, the middle is rounded down and lies before `hi`. So the place after it is at most `hi`.' },
  ],
}
