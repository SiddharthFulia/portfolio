const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const times = (n) => ['never', 'once', 'twice', 'three times', 'four times', 'five times'][n] ?? `${n} times`
const places = (list) => `place${list.length > 1 ? 's' : ''} ${words(list)}`

export default {
  rank: 119,
  title: 'Sort small numbers by counting',
  known: ['counting sort'],
  also: ['sort in linear time', 'tally sort', 'distribution sort'],
  level: 'easy',
  tags: ['sorting', 'counting', 'prefix sums'],
  topics: ['sorting', 'arrays'],
  about: 'Sort a long list whose values all lie between 0 and a small k, without comparing two of them.',

  task: [
    'A long list `nums` holds the points that people got in a test. Nobody can have fewer than 0 or more than `k` points, and `k` is small compared with the length of the list.',
    'Return all entries from the fewest points to the most. A score that occurs several times has to occur as often in the result. There may be scores that nobody has.',
  ],
  call: {
    name: 'sortPoints',
    takes: {
      nums: { type: 'int[]', label: 'Points', min: 0, max: 1000, least: 0, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'Most points possible', min: 0, max: 1000, most: 9 },
    },
    gives: 'int[]',
    valid({ nums, k }) {
      const over = nums.find((x) => x > k)
      return over === undefined ? undefined : `Points: ${over} is more than ${k}, the most points possible.`
    },
  },
  examples: [
    { in: { nums: [3, 1, 4, 0, 3, 1, 5, 3], k: 5 }, out: [0, 1, 1, 3, 3, 3, 4, 5], why: 'One entry with 0 points, two with 1, three with 3, one with 4 and one with 5. Nobody has 2.' },
    { in: { nums: [2, 0, 2], k: 4 }, out: [0, 2, 2], why: '3 and 4 would be possible, but do not occur.' },
    { in: { nums: [0, 0], k: 0 }, out: [0, 0], why: 'With k = 0 every entry is a 0.' },
  ],
  limits: [
    { is: '0 to 100,000 entries', so: 'A sort that compares looks at each entry about 17 times. Two looks are enough here.' },
    { is: 'k from 0 to 1,000', so: 'A list with one counter per score has at most 1,001 places. One walk through all entries per score would be 100 million steps.' },
  ],
  hints: [
    'There are few different scores. What do you have to know about a score to write its part of the result?',
    'Only how often it occurs. One walk through the list can find that out for all scores at once.',
    'Use the score itself as the place in a list of counters. How long must that list be so that both 0 and `k` have a place?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums }) {
      const draw = (say, tone = {}, cells = nums) => ({ say, vars: { k: 5 }, nums: { cells, tone } })
      yield draw('Eight people took a test with 0 to 5 points. These are their points.')
      yield draw('Three people have 3 points. All three have to be in the result, not only one.', { pair: [0, 4, 7] })
      yield draw('0 and 5 are possible scores too: the lowest and the highest one.', { now: [3, 6] })
      yield draw('0, 1, 3, 4, 5 is wrong. It lists the scores, but three people are missing.', { bad: range(0, 5) }, [0, 1, 3, 4, 5])
      yield draw('This is asked for: all eight entries in rising order. Nobody has 2 points, so no 2 is there.', { good: range(0, 8) }, [0, 1, 1, 3, 3, 3, 4, 5])
    },
  },
  cases: [
    { name: 'Nobody took the test', in: { nums: [], k: 3 } },
    { name: 'One entry', in: { nums: [4], k: 7 } },
    { name: 'Everybody has the most points', in: { nums: [6, 6, 6], k: 6 } },
    { name: 'Everybody has 0 points', in: { nums: [0, 0, 0, 0], k: 9 } },
    { name: 'Only the lowest and the highest', in: { nums: [8, 0, 8, 0, 0], k: 8 } },
    { name: 'From many to few points', in: { nums: [5, 4, 3, 2, 1, 0], k: 5 } },
    { name: 'The largest k', in: { nums: [1000, 0, 999, 1000, 500], k: 1000 } },
  ],
  large: [1000, 100000],
  random(r, n) { const k = n === undefined ? r.int(0, 9) : 1000; return { nums: r.ints(n ?? r.int(0, 10), 0, k), k } },
  worst(n) { const k = Math.min(1000, n); return { nums: Array.from({ length: n }, (_, i) => (i * 7) % (k + 1)), k } },

  approaches: [
    {
      id: 'walk-per-score',
      name: 'Collect one score after the other',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'k + 1 walks through the whole list, one for each possible score, also for those that nobody has. Apart from the result nothing is stored.',
      idea: ['Walk through the list and take out all zeros. Then walk through it again for the ones, then for the twos, and so on up to `k`. Whatever is taken goes to the end of the result.'],
      right: 'All entries with a smaller score are in the result before the walk for the next score begins. So the result can only rise. Every entry has exactly one of the scores 0 to k, so exactly one walk takes it.',
      use: 'When there are only two or three possible values, for example yes and no. With more of them the walks add up.',
      views: { nums: { type: 'row', label: 'nums' }, result: { type: 'row', label: 'result' } },
      *steps({ nums, k }) {
        const result = [], gone = []
        yield { at: 'begin', say: `The result is empty. The scores 0 to ${k} get a walk each.`, vars: { k }, nums: { cells: nums }, result: { cells: result } }
        for (let score = 0; score <= k; score++) {
          const hit = range(0, nums.length).filter((i) => nums[i] === score), old = result.length
          hit.forEach((i) => result.push(nums[i]))
          yield { at: hit.length ? ['walk', 'take'] : 'walk', say: hit.length ? `Walk ${score + 1} looks for ${score}. It is at ${places(hit)}, so append it ${times(hit.length)}.` : `Walk ${score + 1} looks for ${score} and finds none. It still had to look at all ${nums.length} entries.`, vars: { k, score }, nums: { cells: nums, tone: { gone: [...gone], now: hit } }, result: { cells: result, tone: { good: range(old, result.length) } } }
          gone.push(...hit)
        }
        yield { at: 'end', say: `All ${k + 1} walks are done, and all ${nums.length} entries have been taken.`, vars: { k }, nums: { cells: nums, tone: { gone } }, result: { cells: result, tone: { good: range(0, result.length) } } }
        return result
      },
      code: {
        python: `
def sort_points(nums, k):
    result = []                             #@ begin
    for score in range(k + 1):              #@ walk
        for x in nums:                      #@ walk
            if x == score:
                result.append(x)            #@ take
    return result                           #@ end
`,
        js: `
function sortPoints(nums, k) {
  const result = [];                        //@ begin
  for (let score = 0; score <= k; score++) {   //@ walk
    for (const x of nums) {                 //@ walk
      if (x === score) result.push(x);      //@ take
    }
  }
  return result;                            //@ end
}
`,
        java: `
class Solution {
  static int[] sortPoints(int[] nums, int k) {
    int[] result = new int[nums.length];    //@ begin
    int place = 0;                          //@ begin
    for (int score = 0; score <= k; score++) {   //@ walk
      for (int x : nums) {                  //@ walk
        if (x == score) result[place++] = x;     //@ take
      }
    }
    return result;                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sortPoints(const vector<int>& nums, int k) {
  vector<int> result;                       //@ begin
  for (int score = 0; score <= k; score++) {   //@ walk
    for (int x : nums) {                    //@ walk
      if (x == score) result.push_back(x);  //@ take
    }
  }
  return result;                            //@ end
}
`,
      },
    },
    {
      id: 'count-and-write',
      name: 'Count each score, then write them out',
      time: 'O(n + k)', space: 'O(k)',
      cost: 'One walk to count, one to write. For 100,000 entries and k = 1,000 that is about 200,000 steps, and 1,001 counters are all the memory it needs.',
      idea: [
        'Keep a counter for every possible score, in a list in which the score is the place. One walk through `nums` fills it: an entry with 3 points adds one to `counts[3]`.',
        'After that the list itself is not needed any more. Go through the counters from 0 to `k` and write each score as often as its counter says.',
      ],
      right: 'Two entries with the same score cannot be told apart, so the number of them is all there is to know. Every entry was counted exactly once, so as many numbers are written as there were before. And the counters are visited in rising order, so the result rises.',
      use: 'The right choice for plain numbers from a small range, such as ages, grades or the bytes of a file.',
      views: { nums: { type: 'row', label: 'nums' }, counts: { type: 'row', label: 'counts: the place is the score' }, result: { type: 'row', label: 'result' } },
      *steps({ nums, k }) {
        const counts = Array(k + 1).fill(0), result = []
        yield { at: 'begin', say: `One counter for each score from 0 to ${k}, that makes ${k + 1}. All of them start at 0.`, vars: { k }, nums: { cells: nums }, counts: { cells: counts }, result: { cells: result } }
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i]
          counts[x]++
          yield { at: 'count', say: `An entry with ${x} ${x === 1 ? 'point' : 'points'}. The counter at place ${x} goes up to ${counts[x]}.`, vars: { k, x }, nums: { cells: nums, tone: { gone: range(0, i), now: [i] } }, counts: { cells: counts, tone: { now: [x] } } }
        }
        for (let score = 0; score <= k; score++) {
          const n = counts[score], old = result.length
          for (let i = 0; i < n; i++) result.push(score)
          yield { at: 'write', say: n ? `counts[${score}] is ${n}, so write ${score} ${times(n)}.` : `counts[${score}] is 0. Nobody has ${score} ${score === 1 ? 'point' : 'points'}, so nothing is written.`, vars: { k, score }, nums: { cells: nums, tone: { gone: range(0, nums.length) } }, counts: { cells: counts, tone: { gone: range(0, score), now: [score] } }, result: { cells: result, tone: { good: range(old, result.length) } } }
        }
        yield { at: 'end', say: `${result.length === 1 ? 'One number is' : `${result.length} numbers are`} written, as many as there were entries. No two were ever compared.`, vars: { k }, counts: { cells: counts }, result: { cells: result, tone: { good: range(0, result.length) } } }
        return result
      },
      code: {
        python: `
def sort_points(nums, k):
    counts = [0] * (k + 1)                  #@ begin
    for x in nums:
        counts[x] += 1                      #@ count
    result = []
    for score in range(k + 1):              #@ write
        result += [score] * counts[score]   #@ write
    return result                           #@ end
`,
        js: `
function sortPoints(nums, k) {
  const counts = Array(k + 1).fill(0);      //@ begin
  for (const x of nums) counts[x]++;        //@ count
  const result = [];
  for (let score = 0; score <= k; score++) {               //@ write
    for (let i = 0; i < counts[score]; i++) result.push(score);   //@ write
  }
  return result;                            //@ end
}
`,
        java: `
class Solution {
  static int[] sortPoints(int[] nums, int k) {
    int[] counts = new int[k + 1];          //@ begin
    for (int x : nums) counts[x]++;         //@ count
    int[] result = new int[nums.length];
    int place = 0;
    for (int score = 0; score <= k; score++) {             //@ write
      for (int i = 0; i < counts[score]; i++) result[place++] = score;   //@ write
    }
    return result;                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sortPoints(const vector<int>& nums, int k) {
  vector<int> counts(k + 1);                //@ begin
  for (int x : nums) counts[x]++;           //@ count
  vector<int> result;
  for (int score = 0; score <= k; score++) {               //@ write
    result.insert(result.end(), counts[score], score);     //@ write
  }
  return result;                            //@ end
}
`,
      },
    },
    {
      id: 'start-places',
      name: 'Work out where each score begins',
      time: 'O(n + k)', space: 'O(n + k)',
      cost: 'One walk to count, one over the k + 1 scores, one to place the entries. A second list is needed, because the entries move there.',
      idea: [
        'Often an entry is more than its number: it carries a name. Then writing out a score three times is not enough, the three entries themselves have to move.',
        'The counters tell where each score begins in the result: behind all entries with fewer points. Add up the counters from the left to get these start places. Then walk through `nums` once more, put each entry at the start place of its score, and move that start place on by one.',
      ],
      right: 'The entries with the score s take up exactly `counts[s]` places, right behind all smaller scores. So the ranges touch, but never overlap, and together they fill the result. Entries with the same score are placed in the order of the list, one behind the other, so the sort is stable.',
      use: 'For records with a small number as their key, and as one round of a sort that goes digit by digit.',
      views: { nums: { type: 'row', label: 'nums' }, table: { type: 'grid', label: 'for each score: how many, and the next place' }, result: { type: 'row', label: 'result' } },
      *steps({ nums, k }) {
        const counts = Array(k + 1).fill(0), start = Array(k + 1).fill(null), result = Array(nums.length).fill(null)
        for (const x of nums) counts[x]++
        const table = (tone = {}) => ({ rows: [counts, start], top: range(0, k + 1), left: ['count', 'next'], tone })
        yield { at: 'count', say: 'Count how often each score occurs, in one walk as before.', vars: { k }, nums: { cells: nums }, table: table(), result: { cells: result } }
        let place = 0
        for (let score = 0; score <= k; score++) {
          start[score] = place
          yield { at: 'start', say: score ? `Before the entries with ${score} ${score === 1 ? 'point' : 'points'} come all with fewer: ${start[score - 1]} + ${counts[score - 1]} = ${place}. They begin at place ${place}.` : 'Nothing is less than 0 points, so these entries begin at place 0.', vars: { k, score, place }, table: table({ now: [[1, score]], pair: score ? [[0, score - 1], [1, score - 1]] : [] }) }
          place += counts[score]
        }
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i], at = start[x]
          result[at] = x
          start[x]++
          yield { at: 'place', say: `The entry at place ${i} has ${x} ${x === 1 ? 'point' : 'points'}. It goes to place ${at}, and the next one with ${x} would go to ${start[x]}.`, vars: { k, x, 'start[x]': start[x] }, nums: { cells: nums, tone: { gone: range(0, i), now: [i] } }, table: table({ now: [[1, x]] }), result: { cells: result, tone: { good: [at] } } }
        }
        yield { at: 'end', say: nums.length ? 'Every place of the result is filled. Equal scores stand in the order in which they came.' : 'There are no entries, so the result is empty.', vars: { k }, nums: { cells: nums }, table: table(), result: { cells: result, tone: { good: range(0, result.length) } } }
        return result
      },
      code: {
        python: `
def sort_points(nums, k):
    counts = [0] * (k + 1)                  #@ count
    for x in nums:                          #@ count
        counts[x] += 1                      #@ count
    start, place = [0] * (k + 1), 0
    for score in range(k + 1):
        start[score] = place                #@ start
        place += counts[score]              #@ start
    result = [0] * len(nums)
    for x in nums:
        result[start[x]] = x                #@ place
        start[x] += 1                       #@ place
    return result                           #@ end
`,
        js: `
function sortPoints(nums, k) {
  const counts = Array(k + 1).fill(0);      //@ count
  for (const x of nums) counts[x]++;        //@ count
  const start = [];
  let place = 0;
  for (let score = 0; score <= k; score++) {
    start[score] = place;                   //@ start
    place += counts[score];                 //@ start
  }
  const result = Array(nums.length).fill(0);
  for (const x of nums) {
    result[start[x]] = x;                   //@ place
    start[x]++;                             //@ place
  }
  return result;                            //@ end
}
`,
        java: `
class Solution {
  static int[] sortPoints(int[] nums, int k) {
    int[] counts = new int[k + 1];          //@ count
    for (int x : nums) counts[x]++;         //@ count
    int[] start = new int[k + 1];
    int place = 0;
    for (int score = 0; score <= k; score++) {
      start[score] = place;                 //@ start
      place += counts[score];               //@ start
    }
    int[] result = new int[nums.length];
    for (int x : nums) {
      result[start[x]] = x;                 //@ place
      start[x]++;                           //@ place
    }
    return result;                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sortPoints(const vector<int>& nums, int k) {
  vector<int> counts(k + 1);                //@ count
  for (int x : nums) counts[x]++;           //@ count
  vector<int> start(k + 1);
  int place = 0;
  for (int score = 0; score <= k; score++) {
    start[score] = place;                   //@ start
    place += counts[score];                 //@ start
  }
  vector<int> result(nums.size());
  for (int x : nums) {
    result[start[x]] = x;                   //@ place
    start[x]++;                             //@ place
  }
  return result;                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes each score only once',
      js: `
function sortPoints(nums, k) {
  const counts = Array(k + 1).fill(0), result = [];
  for (const x of nums) counts[x]++;
  for (let score = 0; score <= k; score++) if (counts[score]) result.push(score);
  return result;
}
`,
    },
    {
      name: 'Has no counter for k itself',
      js: `
function sortPoints(nums, k) {
  const counts = Array(k).fill(0), result = [];
  for (const x of nums) if (x < counts.length) counts[x]++;
  counts.forEach((n, score) => { for (let i = 0; i < n; i++) result.push(score); });
  return result;
}
`,
    },
    {
      name: 'Starts at 1 and forgets the zeros',
      js: `
function sortPoints(nums, k) {
  const counts = Array(k + 1).fill(0), result = [];
  for (const x of nums) counts[x]++;
  for (let score = 1; score <= k; score++) for (let i = 0; i < counts[score]; i++) result.push(score);
  return result;
}
`,
    },
    {
      name: 'Never moves the start place on',
      js: `
function sortPoints(nums, k) {
  const counts = Array(k + 1).fill(0), start = [], result = Array(nums.length).fill(0);
  for (const x of nums) counts[x]++;
  let place = 0;
  for (let score = 0; score <= k; score++) { start[score] = place; place += counts[score]; }
  for (const x of nums) result[start[x]] = x;
  return result;
}
`,
    },
  ],
  mistakes: [
    { title: 'Making the list of counters one too short', text: 'From 0 to `k` there are k + 1 scores. With only `k` counters the highest score has no place: an error in most languages, a silent loss in JavaScript.', wrong: 'Has no counter for k itself', shows: { nums: [2, 1], k: 2 } },
    { title: 'Writing a score once instead of as often as it occurs', text: 'The counters say how many entries there are. Asking only whether a counter is above 0 lists the different scores and loses the rest.', wrong: 'Writes each score only once', shows: { nums: [1, 1], k: 1 } },
    { title: 'Forgetting to move the start place on', text: 'If the start place of a score stays where it is, all entries with this score land on the same place and overwrite each other.', wrong: 'Never moves the start place on', shows: { nums: [3, 3], k: 3 } },
    { title: 'Using it for large numbers', text: 'Ten numbers up to a billion would need a billion counters. The method pays only when `k` is not much larger than the list is long.' },
  ],
  questions: [
    { q: 'How can this be faster than O(n log n)?', a: 'The bound of n log n holds for sorts that only compare entries with each other. Here the value is used as a place in a list, which tells more than a comparison can.' },
    { q: 'Does counting sort work with negative numbers?', a: 'Yes, if the range is small. Find the smallest and the largest value first. The list needs largest − smallest + 1 counters. Subtract the smallest value from every number when counting, then add it again when writing.' },
    { q: 'What if I do not know k?', a: 'Walk through the list once and take the largest value. That adds n steps and changes nothing else.' },
    { q: 'What is the difference between counting sort and radix sort?', a: 'Radix sort handles long numbers by sorting them digit by digit, and uses a stable counting sort with ten counters for each digit. That is where the third solution is needed.' },
    { q: 'When does the order of equal entries matter?', a: 'As soon as an entry is more than its number. If names are listed from A to Z and then sorted by points, a stable sort keeps the names from A to Z within each score.' },
  ],
}
