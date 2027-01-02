const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const outside = (lo, hi, n) => [...range(0, lo), ...range(hi + 1, n)]

export default {
  rank: 109,
  title: 'First and last place of a value',
  known: ['equal range'],
  also: ['find first and last position of element in sorted array', 'first and last occurrence', 'search for a range'],
  level: 'medium',
  tags: ['binary search'],
  topics: ['searching', 'arrays'],
  about: 'In a sorted list with many repeats, find where the run of one value begins and where it ends.',

  task: [
    'A car park writes down the minute at which each car drives in, so the list `nums` never falls. In busy minutes many cars come, and the same minute stands there several times in a row.',
    'Return two places counted from 0: the first and the last one at which `target` stands. If no car came in that minute, return -1 for both.',
  ],
  call: {
    name: 'firstAndLast',
    takes: {
      nums: { type: 'int[]', label: 'Minutes in order', min: 0, max: 1000000, least: 0, upTo: 100000, most: 11 },
      target: { type: 'int', label: 'Minute to look up', min: 0, max: 1000000 },
    },
    gives: 'int[]',
    valid: ({ nums }) => nums.some((x, i) => i && x < nums[i - 1]) ? 'Minutes in order: no number may be smaller than the one before it.' : undefined,
  },
  examples: [
    { in: { nums: [8, 9, 9, 10, 10, 10, 10, 11, 13], target: 10 }, out: [3, 6], why: 'Four cars came in minute 10. They stand at the places 3, 4, 5 and 6.' },
    { in: { nums: [2, 5, 5, 7], target: 7 }, out: [3, 3], why: 'There is a single 7, so its first place is its last one too.' },
    { in: { nums: [1, 4, 4, 9], target: 6 }, out: [-1, -1], why: 'Nobody came in minute 6.' },
  ],
  limits: [
    { is: '0 to 100,000 entries, all of them may be equal', so: 'When one value fills the list, anything that walks along its run takes 100,000 steps. Two searches take 34.' },
    { is: 'Minutes from 0 to 1,000,000', so: 'The numbers are small. The places in the result are always below 100,000, or -1.' },
  ],
  hints: [
    'An ordinary binary search stops when it meets the value. Which of its many copies does it meet?',
    'Suppose the middle holds the value, but you want its first place. On which side can an even earlier copy stand?',
    'So do not stop at a hit. Note the place and go on searching to the left of it. For the last place do the same to the right.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' }, result: { type: 'row', label: 'result: first place, last place', index: false } },
    *steps({ nums, target }) {
      const draw = (say, more = {}, result = []) => ({ say, vars: { target }, nums: { cells: nums, ...more }, result: { cells: result } })
      yield draw('Nine cars, and the minute in which each of them came. The list never falls.')
      yield draw('Asked is for minute 10. It stands there four times, all in one run.', { tone: { pair: [3, 4, 5, 6] } })
      yield draw('The run begins at place 3. Before it are only smaller numbers.', { at: { first: 3 }, tone: { good: [3], pair: [4, 5, 6], gone: [0, 1, 2] } }, [3])
      yield draw('It ends at place 6. Behind it are only larger numbers. The answer is 3 and 6.', { at: { first: 3, last: 6 }, tone: { good: [3, 6], pair: [4, 5], gone: [0, 1, 2, 7, 8] } }, [3, 6])
      yield draw('Nobody came in minute 12. For it the answer is -1 twice.', { tone: { gone: range(0, 9) } }, [-1, -1])
    },
  },
  hidden: [
    { name: 'Empty list', in: { nums: [], target: 3 }, breaks: 'Code that gives the place where a missing value would belong.', catches: ['Gives the place where a missing value would belong'] },
    { name: 'One entry, found', in: { nums: [5], target: 5 }, breaks: 'Code that gives the first place and the number of copies.', catches: ['Gives the first place and the number of copies', 'Takes the place behind the run for the last one'] },
    { name: 'All equal', in: { nums: [6, 6, 6, 6, 6, 6, 6], target: 6 }, breaks: 'Code that looks only at the direct neighbours of the hit.', catches: ['Looks only at the direct neighbours of the hit', 'Gives the first place and the number of copies', 'Takes the place behind the run for the last one'] },
    { name: 'Run at the beginning', in: { nums: [0, 0, 0, 2, 7, 8], target: 0 }, breaks: 'Code that takes the place behind the run for the last one.', catches: ['Looks only at the direct neighbours of the hit', 'Gives the first place and the number of copies', 'Takes the place behind the run for the last one'] },
    { name: 'Run at the end', in: { nums: [3, 4, 9, 9, 9], target: 9 }, breaks: 'Code that looks only at the direct neighbours of the hit, or that gives the first place and the number of copies.', catches: ['Looks only at the direct neighbours of the hit', 'Gives the first place and the number of copies', 'Takes the place behind the run for the last one'] },
    { name: 'Two of them', in: { nums: [1, 3, 3, 6, 8, 12], target: 3 }, breaks: 'Code that takes the place behind the run for the last one.', catches: ['Takes the place behind the run for the last one'] },
    { name: 'Earlier than all', in: { nums: [4, 4, 6], target: 1 }, breaks: 'Code that gives the place where a missing value would belong.', catches: ['Gives the place where a missing value would belong'] },
    { name: 'Later than all', in: { nums: [4, 4, 6], target: 20 }, breaks: 'Code that gives the place where a missing value would belong.', catches: ['Gives the place where a missing value would belong'] },
    { name: 'The largest minute', in: { nums: [0, 999999, 1000000, 1000000], target: 1000000 }, breaks: 'Code that gives the first place and the number of copies, or that takes the place behind the run for the last one.', catches: ['Gives the first place and the number of copies', 'Takes the place behind the run for the last one'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that looks only at the direct neighbours of the hit, or that gives the first place and the number of copies.', catches: ['Looks only at the direct neighbours of the hit', 'Gives the first place and the number of copies', 'Takes the place behind the run for the last one'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that looks only at the direct neighbours of the hit, or that takes the place behind the run for the last one.', catches: ['Looks only at the direct neighbours of the hit', 'Gives the first place and the number of copies', 'Takes the place behind the run for the last one'] },
  ],
  random(r, n = r.int(0, 11)) {
    const nums = r.ints(n, 0, n > 11 ? Math.ceil(n / 50) : 5).sort((x, y) => x - y)
    return { nums, target: n && r.chance(0.8) ? r.pick(nums) : r.int(0, 7) }
  },
  worst: (n) => ({ nums: Array(n).fill(7), target: 7 }),

  approaches: [
    {
      id: 'walk',
      name: 'Walk through and note the places',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each entry is compared once, wherever the value stands. For 100,000 entries that is 100,000 comparisons.',
      idea: ['Go through the list. The first time the value turns up, write its place down as the first one. Write its place down as the last one every time it turns up.'],
      right: 'The places are visited in rising order. So the first note is never too late, and the last note is overwritten until no copy is left. If the value never turns up, both notes still say -1.',
      use: 'When the list is short or not sorted at all, because this is the only one of the three that does not need the order.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        let first = -1, last = -1
        const draw = (at, say, i, more) => ({ at, say, vars: { target, first, last }, nums: { cells: nums, at: i === undefined ? {} : { i }, ...more } })
        yield draw('begin', nums.length ? `Look for ${target}. Both notes begin with -1, for “not seen”.` : 'The list is empty. Both notes begin with -1 and stay like that.')
        for (let i = 0; i < nums.length; i++) {
          const hit = nums[i] === target, fresh = hit && first === -1
          if (hit) { if (fresh) first = i; last = i }
          const seen = first < 0 ? [] : range(first, last + 1)
          yield draw(hit ? (fresh ? ['first', 'last'] : 'last') : 'walk', fresh ? `Place ${i} holds ${target} for the first time. It is the first place and, so far, the last one.` : hit ? `Another ${target} at place ${i}. Only the last place changes.` : `Place ${i} holds ${nums[i]}. Nothing to note.`, i, { tone: { gone: range(0, i).filter((x) => !seen.includes(x)), [hit ? 'good' : 'now']: hit ? seen : [i], ...(hit ? {} : { good: seen }) } })
        }
        yield draw('done', first < 0 ? `${target} never turned up, so the answer is -1 twice.` : `The walk is over. ${target} stands from place ${first} to place ${last}.`, undefined, { tone: { good: first < 0 ? [] : range(first, last + 1), gone: first < 0 ? range(0, nums.length) : outside(first, last, nums.length) } })
        return [first, last]
      },
      code: {
        python: `
def first_and_last(nums, target):
    first = last = -1                       #@ begin
    for i, x in enumerate(nums):            #@ walk
        if x == target:                     #@ walk
            if first == -1:
                first = i                   #@ first
            last = i                        #@ last
    return [first, last]                    #@ done
`,
        js: `
function firstAndLast(nums, target) {
  let first = -1, last = -1;                //@ begin
  for (let i = 0; i < nums.length; i++) {   //@ walk
    if (nums[i] === target) {               //@ walk
      if (first === -1) first = i;          //@ first
      last = i;                             //@ last
    }
  }
  return [first, last];                     //@ done
}
`,
        java: `
class Solution {
  static int[] firstAndLast(int[] nums, int target) {
    int first = -1, last = -1;              //@ begin
    for (int i = 0; i < nums.length; i++) { //@ walk
      if (nums[i] == target) {              //@ walk
        if (first == -1) first = i;         //@ first
        last = i;                           //@ last
      }
    }
    return new int[]{first, last};          //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> firstAndLast(const vector<int>& nums, int target) {
  int first = -1, last = -1;                //@ begin
  for (int i = 0; i < (int)nums.size(); i++) {   //@ walk
    if (nums[i] == target) {                //@ walk
      if (first == -1) first = i;           //@ first
      last = i;                             //@ last
    }
  }
  return {first, last};                     //@ done
}
`,
      },
    },
    {
      id: 'find-and-spread',
      name: 'Find one copy, then spread out',
      time: 'O(n)', space: 'O(1)',
      cost: 'The search takes about log n looks, the spreading as many as there are copies. When all entries are equal, that is the whole list.',
      idea: [
        'A binary search meets some copy of the value quickly, or finds that there is none.',
        'All copies stand side by side. So walk from the place that was met to the left as long as the neighbour is equal, and in the same way to the right.',
      ],
      right: 'In a sorted list nothing else can stand between two equal numbers. So the copies form one run without gaps, and the walk stops exactly at both of its ends.',
      use: 'When you know that a value is never repeated more than a few times. Then it is as fast as a plain search and needs no second one.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        const n = nums.length
        let lo = 0, hi = n - 1, hit = -1
        const draw = (at, say, vars, more) => ({ at, say, vars: { target, ...vars }, nums: { cells: nums, ...more } })
        yield draw('begin', n ? `First look for any ${target}, between place 0 and place ${hi}.` : 'The list is empty, there is nothing to search.', {}, { at: n ? { lo, hi } : {} })
        while (lo <= hi) {
          const middle = (lo + hi) >> 1, x = nums[middle], was = { lo, middle, hi }
          if (x === target) { hit = middle; yield draw('hit', `The middle, place ${middle}, holds a ${target}. But nobody knows which copy it is.`, {}, { at: was, tone: { good: [middle], gone: outside(lo, hi, n) } }); break }
          if (x < target) lo = middle + 1; else hi = middle - 1
          yield draw(x < target ? 'small' : 'large', `The middle, place ${middle}, holds ${x}, which is too ${x < target ? 'small. Go on to the right' : 'large. Go on to the left'}.`, {}, { at: was, tone: { now: [middle], gone: outside(was.lo, was.hi, n) } })
        }
        if (hit < 0) { yield draw('none', `No place is left, so there is no ${target}. The answer is -1 twice.`, {}, { tone: { gone: range(0, n) } }); return [-1, -1] }
        let first = hit, last = hit
        const show = (at, say, side) => draw(at, say, { first, last }, { at: { first, last }, tone: { good: range(first, last + 1), ...(side >= 0 && side < n ? { bad: [side] } : {}) } })
        while (first > 0 && nums[first - 1] === target) { first--; yield show('left', `The left neighbour is a ${target} too. The first place moves to ${first}.`) }
        yield show('left-end', first ? `Left of place ${first} stands ${nums[first - 1]}. So the run begins at place ${first}.` : 'The run begins at place 0, there is nothing further left.', first - 1)
        while (last < n - 1 && nums[last + 1] === target) { last++; yield show('right', `The right neighbour is a ${target} too. The last place moves to ${last}.`) }
        yield show(['right-end', 'done'], `${last < n - 1 ? `Right of place ${last} stands ${nums[last + 1]}.` : 'The list ends here.'} So the run goes from ${first} to ${last}.`, last + 1)
        return [first, last]
      },
      code: {
        python: `
def first_and_last(nums, target):
    lo, hi = 0, len(nums) - 1               #@ begin
    while lo <= hi:
        middle = (lo + hi) // 2
        if nums[middle] == target:          #@ hit
            first = last = middle           #@ hit
            while first > 0 and nums[first - 1] == target:   #@ left-end
                first -= 1                  #@ left
            while last < len(nums) - 1 and nums[last + 1] == target:   #@ right-end
                last += 1                   #@ right
            return [first, last]            #@ done
        if nums[middle] < target:
            lo = middle + 1                 #@ small
        else:
            hi = middle - 1                 #@ large
    return [-1, -1]                         #@ none
`,
        js: `
function firstAndLast(nums, target) {
  let lo = 0, hi = nums.length - 1;         //@ begin
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] === target) {          //@ hit
      let first = middle, last = middle;    //@ hit
      while (first > 0 && nums[first - 1] === target) first--;                 //@ left left-end
      while (last < nums.length - 1 && nums[last + 1] === target) last++;      //@ right right-end
      return [first, last];                 //@ done
    }
    if (nums[middle] < target) lo = middle + 1;   //@ small
    else hi = middle - 1;                   //@ large
  }
  return [-1, -1];                          //@ none
}
`,
        java: `
class Solution {
  static int[] firstAndLast(int[] nums, int target) {
    int lo = 0, hi = nums.length - 1;       //@ begin
    while (lo <= hi) {
      int middle = (lo + hi) / 2;
      if (nums[middle] == target) {         //@ hit
        int first = middle, last = middle;  //@ hit
        while (first > 0 && nums[first - 1] == target) first--;                //@ left left-end
        while (last < nums.length - 1 && nums[last + 1] == target) last++;     //@ right right-end
        return new int[]{first, last};      //@ done
      }
      if (nums[middle] < target) lo = middle + 1; //@ small
      else hi = middle - 1;                 //@ large
    }
    return new int[]{-1, -1};               //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> firstAndLast(const vector<int>& nums, int target) {
  int n = nums.size();
  int lo = 0, hi = n - 1;                   //@ begin
  while (lo <= hi) {
    int middle = (lo + hi) / 2;
    if (nums[middle] == target) {           //@ hit
      int first = middle, last = middle;    //@ hit
      while (first > 0 && nums[first - 1] == target) first--;                  //@ left left-end
      while (last < n - 1 && nums[last + 1] == target) last++;                 //@ right right-end
      return {first, last};                 //@ done
    }
    if (nums[middle] < target) lo = middle + 1;   //@ small
    else hi = middle - 1;                   //@ large
  }
  return {-1, -1};                          //@ none
}
`,
      },
    },
    {
      id: 'two-searches',
      name: 'Two searches that go on after a hit',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each of the two searches halves the list until nothing is left, about 17 rounds for 100,000 entries. How many copies there are plays no part.',
      idea: [
        'Search twice with the same function. When the middle holds the value, write the place down, but do not stop.',
        'The search for the first place goes on to the left of the hit, the one for the last place to its right. Each new hit is a better one, so the last note counts.',
      ],
      right: 'Take the search for the first place. After a hit only a copy further left could be better, and the search looks at exactly that side. After a number that is too small or too large, the side that goes cannot hold a copy. So no better place is ever left out, and when nothing remains, the note is the first place.',
      use: 'When a value may be repeated very often. The difference of the two places plus 1 is also the quickest way to count the copies.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        const n = nums.length, found = []
        for (const left of [true, false]) {
          const name = left ? 'first' : 'last'
          let lo = 0, hi = n - 1, note = -1
          const vars = () => ({ target, lo, hi, note, ...(left ? {} : { first: found[0] }) })
          yield { at: name, say: n ? `Search for the ${name} ${target}, in the whole list.` : `Search for the ${name} place, in an empty list.`, vars: vars(), nums: { cells: nums, at: n ? { lo, hi } : {}, tone: { kept: left || found[0] < 0 ? [] : [found[0]] } } }
          while (lo <= hi) {
            const middle = (lo + hi) >> 1, x = nums[middle], hit = x === target, old = note
            if (hit) { note = middle; if (left) hi = middle - 1; else lo = middle + 1 } else if (x < target) lo = middle + 1; else hi = middle - 1
            const open = lo > hi ? 'Nothing is left there' : lo === hi ? `Only place ${lo} is left there` : `Go on from ${lo} to ${hi}`
            yield {
              at: hit ? ['hit', left ? 'go-left' : 'go-right'] : x < target ? 'small' : 'large',
              say: hit ? `Place ${middle} holds ${target}. Note it, then look further ${left ? 'left' : 'right'}. ${open}.` : `Place ${middle} holds ${x}, too ${x < target ? 'small' : 'large'}. ${open}.`,
              vars: vars(), nums: { cells: nums, at: { lo, middle, hi: hi < 0 ? null : hi }, tone: { gone: outside(lo, hi, n).filter((i) => i !== old && i !== middle), kept: old < 0 ? [] : [old], [hit ? 'good' : 'now']: [middle] } },
            }
          }
          found.push(note)
          yield { at: 'note', say: note < 0 ? `The search is over without a hit, so there is no ${name} place: -1.` : `Nothing is left to search. The note stands: the ${name} ${target} is at place ${note}.`, vars: vars(), nums: { cells: nums, tone: { good: note < 0 ? [] : [note], gone: range(0, n).filter((i) => i !== note) } } }
        }
        const [first, last] = found
        yield { at: 'done', say: first < 0 ? 'Both searches found nothing. The answer is -1 twice.' : `The run goes from place ${first} to place ${last}.`, vars: { target, first, last }, nums: { cells: nums, tone: first < 0 ? { gone: range(0, n) } : { good: range(first, last + 1), gone: outside(first, last, n) } } }
        return found
      },
      code: {
        python: `
def border(nums, target, go_left):
    lo, hi, note = 0, len(nums) - 1, -1
    while lo <= hi:
        middle = (lo + hi) // 2
        if nums[middle] == target:
            note = middle                   #@ hit
            if go_left:
                hi = middle - 1             #@ go-left
            else:
                lo = middle + 1             #@ go-right
        elif nums[middle] < target:
            lo = middle + 1                 #@ small
        else:
            hi = middle - 1                 #@ large
    return note                             #@ note

def first_and_last(nums, target):
    first = border(nums, target, True)      #@ first
    last = border(nums, target, False)      #@ last
    return [first, last]                    #@ done
`,
        js: `
function border(nums, target, goLeft) {
  let lo = 0, hi = nums.length - 1, note = -1;
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] === target) {
      note = middle;                        //@ hit
      if (goLeft) hi = middle - 1;          //@ go-left
      else lo = middle + 1;                 //@ go-right
    } else if (nums[middle] < target) {
      lo = middle + 1;                      //@ small
    } else {
      hi = middle - 1;                      //@ large
    }
  }
  return note;                              //@ note
}

function firstAndLast(nums, target) {
  const first = border(nums, target, true); //@ first
  const last = border(nums, target, false); //@ last
  return [first, last];                     //@ done
}
`,
        java: `
class Solution {
  static int border(int[] nums, int target, boolean goLeft) {
    int lo = 0, hi = nums.length - 1, note = -1;
    while (lo <= hi) {
      int middle = (lo + hi) / 2;
      if (nums[middle] == target) {
        note = middle;                      //@ hit
        if (goLeft) hi = middle - 1;        //@ go-left
        else lo = middle + 1;               //@ go-right
      } else if (nums[middle] < target) {
        lo = middle + 1;                    //@ small
      } else {
        hi = middle - 1;                    //@ large
      }
    }
    return note;                            //@ note
  }

  static int[] firstAndLast(int[] nums, int target) {
    int first = border(nums, target, true); //@ first
    int last = border(nums, target, false); //@ last
    return new int[]{first, last};          //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int border(const vector<int>& nums, int target, bool goLeft) {
  int lo = 0, hi = (int)nums.size() - 1, note = -1;
  while (lo <= hi) {
    int middle = (lo + hi) / 2;
    if (nums[middle] == target) {
      note = middle;                        //@ hit
      if (goLeft) hi = middle - 1;          //@ go-left
      else lo = middle + 1;                 //@ go-right
    } else if (nums[middle] < target) {
      lo = middle + 1;                      //@ small
    } else {
      hi = middle - 1;                      //@ large
    }
  }
  return note;                              //@ note
}

vector<int> firstAndLast(const vector<int>& nums, int target) {
  int first = border(nums, target, true);   //@ first
  int last = border(nums, target, false);   //@ last
  return {first, last};                     //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only at the direct neighbours of the hit',
      js: `
function firstAndLast(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] === target) {
      return [nums[middle - 1] === target ? middle - 1 : middle, nums[middle + 1] === target ? middle + 1 : middle];
    }
    if (nums[middle] < target) lo = middle + 1; else hi = middle - 1;
  }
  return [-1, -1];
}
`,
    },
    {
      name: 'Gives the first place and the number of copies',
      js: `
function firstAndLast(nums, target) {
  const first = nums.indexOf(target);
  return first < 0 ? [-1, -1] : [first, nums.filter((x) => x === target).length];
}
`,
    },
    {
      name: 'Takes the place behind the run for the last one',
      js: `
function firstAndLast(nums, target) {
  const first = nums.indexOf(target);
  if (first < 0) return [-1, -1];
  let last = first;
  while (nums[last] === target) last++;
  return [first, last];
}
`,
    },
    {
      name: 'Gives the place where a missing value would belong',
      js: `
function firstAndLast(nums, target) {
  const smaller = nums.filter((x) => x < target).length, copies = nums.filter((x) => x === target).length;
  return [smaller, smaller + Math.max(0, copies - 1)];
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the first hit', text: 'The place that a binary search meets first is any copy of the run, often one from its middle. Looking at one neighbour on each side is not enough either.', wrong: 'Looks only at the direct neighbours of the hit', shows: { nums: [4, 4, 4, 4, 4], target: 4 } },
    { title: 'One place too far', text: 'A loop that runs while the numbers are equal ends one place behind the run. Step back by one, or test the next number before you move.', wrong: 'Takes the place behind the run for the last one', shows: { nums: [3, 8], target: 3 } },
    { title: 'Forgetting that the value may be missing', text: 'If the borders come from counting smaller numbers, they exist for a missing value as well. Check that `target` really stands there.', wrong: 'Gives the place where a missing value would belong', shows: { nums: [2, 9], target: 5 } },
    { title: 'Changing both searches in the same way', text: 'Only what happens after a hit differs between the two. The steps for “too small” and “too large” stay as they are.' },
  ],
  questions: [
    { q: 'How do I count how often a value occurs?', a: 'Take the last place minus the first place plus 1, or 0 when it is missing. That takes about log n steps, while counting takes one step per copy.' },
    { q: 'Can the first result help the second search?', a: 'Yes. The last place cannot be before the first one, so the second search may begin there. And if the first search found nothing, the second one is not needed. It saves a few looks, not more.' },
    { q: 'Is there something ready-made in the languages?', a: 'Python has `bisect_left` and `bisect_right`, C++ has `equal_range`. Both give the place behind the run as the second border, so subtract 1. In Java `Arrays.binarySearch` gives any copy, which does not help here.' },
    { q: 'Why not spread out from the hit by doubling the steps?', a: 'That works too and takes about log n steps, but it is a third search to get right. Halving twice with the same function is easier to keep free of mistakes.' },
  ],
}
