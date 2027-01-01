const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const totals = (parcels) => parcels.reduce((list, x) => [...list, list.at(-1) + x], [0])
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const rounds = (n, first, second) => ({ '1st': [0, first - 1, 'kept'], '2nd': [first, second - 1, 'now'], '3rd': [second, n - 1, 'pair'] })

export default {
  rank: 1004,
  title: 'Ways to cut a list into three growing parts',
  also: ['split an array into three subarrays', 'count ways to split into left, middle and right', 'non-decreasing subarray sums'],
  level: 'medium',
  sections: ['binary-search', 'two-pointers'],
  parts: { arrays: 'prefix-sums', 'binary-search': 'sorted-list', 'two-pointers': 'ends-of-a-stretch' },
  tags: ['prefix sums', 'binary search', 'two pointers'],
  topics: ['arrays', 'searching'],
  about: 'Count the ways to share a street between three couriers so that nobody carries more than the next one.',

  task: [
    'Three couriers share a street. The list `parcels` says how many parcels go to each house, in order. For some houses that is 0.',
    'The first courier takes some houses at the beginning of the street, the second takes the ones that follow, the third takes the rest. Each of them gets at least one house. The first is new and the third has done this for years, so nobody may carry more parcels than the courier who comes after.',
    'Return in how many ways the street can be shared like this. Two ways differ as soon as one house goes to somebody else, even a house without parcels.',
  ],
  call: {
    name: 'waysToShare',
    takes: { parcels: { type: 'int[]', label: 'Parcels for each house', min: 0, max: 10000, least: 3, upTo: 200000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { parcels: [2, 3, 0, 4, 2, 4, 2] }, out: 5, why: 'The couriers can carry 2, 3 and 12 parcels, or 2, 7 and 8, or 5, 6 and 6. The first and the last of these work in two ways each, because the house without parcels can go to the courier before it or to the one behind it.' },
    { in: { parcels: [6, 1, 2, 1] }, out: 0, why: 'The first house alone has more parcels than all the others together, and it always goes to the first courier.' },
    { in: { parcels: [0, 0, 0, 0] }, out: 3, why: 'Nobody carries anything, so every way counts. One of the three couriers gets two houses, the others one each.' },
  ],
  limits: [
    { is: '3 to 200,000 houses', so: 'There are about 20 billion pairs of cuts. The answer can be as large, so it does not fit into 32 bits.' },
    { is: '0 to 10,000 parcels for each house', so: 'All parcels together still fit into 32 bits, but twice as many do not.' },
  ],
  hints: [
    'Hold the first cut still and move only the second one to the right. What happens to the load of the second courier, and what to that of the third?',
    'Write down the running total after each house. For a fixed first cut, both rules then say something about one number, the total at the second cut. What is the least it may be, and what the most?',
    'Running totals never fall, so the good places for the second cut stand side by side. Find the two ends of this block. Which way do they move when the first cut moves on?',
  ],
  asks: {
    views: { parcels: { type: 'row', label: 'parcels for each house' } },
    *steps({ parcels }) {
      const n = parcels.length, draw = (say, first, second, tone = {}) => ({ say, parcels: { cells: parcels, span: first ? rounds(n, first, second) : {}, tone } })
      yield draw('Seven houses, and the parcels that go to each of them. Three couriers share the street.')
      yield draw('Here the loads are 2, 3 and 12. Nobody carries more than the courier after, so this way counts.', 1, 2)
      yield draw('Here they are 2, 9 and 6. The second courier carries more than the third: this way does not count.', 1, 5, { bad: [1, 2, 3, 4] })
      yield draw('5, 6 and 6. Equal loads are fine, so this one counts.', 2, 5)
      yield draw('5, 6 and 6 again, but the house without parcels went to another courier. That is a way of its own.', 3, 5, { good: [2] })
      yield draw('2, 3 and 12 works in two ways as well, and 2, 7 and 8 in one. The answer is 5.')
    },
  },
  hidden: [
    { name: 'Two couriers with the same load', in: { parcels: [7, 7, 9] }, breaks: 'Asking for a larger load each time. Two equal loads are allowed, and here there is no other way.', catches: ['Asks for more each time'] },
    { name: 'Nothing at the beginning', in: { parcels: [0, 0, 3, 1, 5] }, breaks: 'Letting the second cut stand right at the first one. With a first load of 0 a courier without a house looks fine.', catches: ['Lets the second courier go without a house'] },
    { name: 'A street without parcels', in: { parcels: [0, 0, 0, 0, 0] }, breaks: 'Letting a cut stand behind the last house. All loads are 0, so only the rule that everybody gets a house forbids it.', catches: ['Lets the third courier go without a house', 'Lets the second courier go without a house'] },
    { name: 'Houses without parcels in between', in: { parcels: [2, 3, 0, 0, 0, 3] }, breaks: 'Halving until some cut with the right total is found and stopping there. Four cuts have the same total here.', catches: ['Stops at the first cut with the right total'] },
    { name: 'The heavy houses come first', in: { parcels: [9, 7, 1, 1, 6] }, breaks: 'Subtracting the two ends of the block without asking whether there is a block. Here the lower end lies above the upper one.', catches: ['Counts less than nothing'] },
    { name: 'One heavy house at the end', in: { parcels: [1, 1, 1, 1, 1, 60] }, breaks: 'Counting only one second cut for each first one. The last courier can take any load here, so several fit.', catches: ['Counts one second cut for each first one'] },
    { name: 'Largest size, no parcels at all', size: 200000, make: (r, n) => ({ parcels: Array(n).fill(0) }), want: ({ parcels: { length: n } }) => ((n - 1) * (n - 2)) / 2, breaks: 'A counter with 32 bits, and trying all pairs of cuts. Every single one of the 20 billion counts.', catches: ['every-pair', 'Counts in 32 bits', 'Stops at the first cut with the right total'] },
    { name: 'Largest size, 10,000 everywhere', size: 200000, make: (r, n) => ({ parcels: Array(n).fill(10000) }), breaks: 'Doubling a total of 2 billion in a signed number of 32 bits. It turns negative, and the bound for the second cut with it.', catches: ['every-pair', 'Counts in 32 bits', 'Asks for more each time'] },
    { name: 'Largest size, growing', size: 200000, make: (r, n) => ({ parcels: r.ints(n, 0, 10000).sort((a, b) => a - b) }), breaks: 'Walking from the first cut to the second again for each place, and a counter with 32 bits: there are more than 7 billion ways.', catches: ['every-pair', 'Counts in 32 bits'] },
    { name: 'Largest size, falling', size: 200000, make: (r, n) => ({ parcels: r.ints(n, 0, 10000).sort((a, b) => b - a) }), breaks: 'The heavy houses stand in front, so for most first cuts there is no second one, and the ends of the block cross.', catches: ['every-pair', 'Counts less than nothing'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying every pair of cuts: about 10 billion looks, even when each row ends as soon as the middle is too heavy.', catches: ['every-pair', 'Asks for more each time'] },
  ],
  random: (r, n = r.int(3, 8)) => ({ parcels: n > 8 ? r.ints(n, 0, 10000) : r.list(n, () => (r.chance(0.3) ? 0 : r.int(0, 5))) }),
  worst: (n) => ({ parcels: Array(n).fill(0) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Try every pair of cuts',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With n houses there are (n − 1) · (n − 2) / 2 pairs of cuts, about 20 billion for the longest street. Each pair takes two subtractions.',
      idea: [
        'Two cuts decide everything: one behind the first round, one behind the second. Write down the running totals first, then the load of any round is one total minus another.',
        'Try each first cut with each second cut to the right of it. Once the second courier carries more than the third, moving the second cut on only makes this worse, so the next first cut follows.',
      ],
      right: 'Every way to share the street is one pair of cuts, and every pair with at least one house in each round is looked at or skipped for a reason. A pair is skipped only when the middle is too heavy for the rest already. Each further house adds to the middle and takes from the rest, so none of the skipped pairs can count.',
      use: 'Good enough for up to a few thousand houses, and short enough to get right at the first try.',
      views: { parcels: { type: 'row', label: 'parcels for each house' } },
      *steps({ parcels }) {
        const n = parcels.length, sums = totals(parcels)
        let found = 0, before = ''
        yield { at: 'sums', say: `The running totals are ${sums.slice(0, 8).join(', ')}${sums.length > 8 ? ' and so on' : ''}. Each load is the difference of two of them.`, vars: { ways: found }, parcels: { cells: parcels } }
        for (let first = 1; first < n - 1; first++) {
          for (let second = first + 1; second < n; second++) {
            const left = sums[first], middle = sums[second] - left, right = sums[n] - sums[second]
            const stop = middle > right, fits = !stop && middle >= left
            if (fits) found++
            const loads = `${left}, ${middle} and ${right}`, again = loads === before
            before = loads
            yield {
              at: ['try', ...(stop ? ['stop'] : []), ...(fits ? ['count'] : [])],
              say: again ? `House ${second - 1} has no parcels, so with it the loads stay ${loads}. ${fits ? `This is way ${found} all the same.` : 'That is not enough either.'}` : stop ? `${loads}: the middle is heavier than the rest. Another house would make it worse, so go on with the next first cut.` : fits ? `${loads}: no load is larger than the next one. That is way ${found}.` : `${loads}: the second courier carries less than the first and needs more houses.`,
              vars: { ways: found, first, second }, parcels: { cells: parcels, span: rounds(n, first, second), tone: stop ? { bad: range(first, second) } : fits ? {} : { bad: range(0, first) } },
            }
            if (stop) break
          }
        }
        yield { at: 'end', say: `All first cuts are done: ${ways(found)}.`, vars: { ways: found }, parcels: { cells: parcels } }
        return found
      },
      code: {
        python: `
def ways_to_share(parcels):
    n, sums, ways = len(parcels), [0], 0
    for p in parcels:
        sums.append(sums[-1] + p)                       #@ sums
    for first in range(1, n - 1):
        for second in range(first + 1, n):
            left = sums[first]                          #@ try
            middle = sums[second] - left                #@ try
            right = sums[n] - sums[second]              #@ try
            if middle > right:
                break                                   #@ stop
            if middle >= left:
                ways += 1                               #@ count
    return ways                                         #@ end
`,
        js: `
function waysToShare(parcels) {
  const n = parcels.length, sums = [0];
  for (let i = 0; i < n; i++) sums.push(sums[i] + parcels[i]);    //@ sums
  let ways = 0;
  for (let first = 1; first < n - 1; first++) {
    for (let second = first + 1; second < n; second++) {
      const left = sums[first];                                   //@ try
      const middle = sums[second] - left;                         //@ try
      const right = sums[n] - sums[second];                       //@ try
      if (middle > right) break;                                  //@ stop
      if (middle >= left) ways++;                                 //@ count
    }
  }
  return ways;                                                    //@ end
}
`,
        java: `
class Solution {
  static long waysToShare(int[] parcels) {
    int n = parcels.length;
    int[] sums = new int[n + 1];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + parcels[i];  //@ sums
    long ways = 0;
    for (int first = 1; first < n - 1; first++) {
      for (int second = first + 1; second < n; second++) {
        int left = sums[first];                                      //@ try
        int middle = sums[second] - left;                            //@ try
        int right = sums[n] - sums[second];                          //@ try
        if (middle > right) break;                                   //@ stop
        if (middle >= left) ways++;                                  //@ count
      }
    }
    return ways;                                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long waysToShare(const vector<int>& parcels) {
  int n = parcels.size();
  vector<int> sums(n + 1);
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + parcels[i];    //@ sums
  long long ways = 0;
  for (int first = 1; first < n - 1; first++) {
    for (int second = first + 1; second < n; second++) {
      int left = sums[first];                                        //@ try
      int middle = sums[second] - left;                              //@ try
      int right = sums[n] - sums[second];                            //@ try
      if (middle > right) break;                                     //@ stop
      if (middle >= left) ways++;                                    //@ count
    }
  }
  return ways;                                                       //@ end
}
`,
      },
    },
    {
      id: 'search-the-block',
      name: 'Search both ends of the block',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Two searches for each of the n first cuts. Each one halves the running totals about 18 times, even for 200,000 houses.',
      idea: [
        'Fix the first cut, and let its load be `left`. The second courier has to carry at least as much, so the total at the second cut is at least 2 · `left`.',
        'What lies behind the first cut is shared by the other two, and the second may get at most half of it. So the total at the second cut is at most half of `left` plus all parcels, rounded down.',
        'Running totals never fall. All totals between the two bounds stand side by side, and halving finds where this block begins and where it ends.',
      ],
      right: 'With the first cut fixed, both rules depend on the total at the second cut alone. “At least as much as the first” is the lower bound, “at most as much as the third” the upper one, and nothing else is asked. The totals stand in order, so the cuts within the bounds are exactly those from the first total that reaches the lower bound up to the last one below or at the upper bound.',
      use: 'When the totals are there already, or when only some of the first cuts are asked for.',
      views: { parcels: { type: 'row', label: 'parcels for each house' }, sums: { type: 'row', bars: true, label: 'sums: parcels in the first 0, 1, 2 … houses' } },
      *steps({ parcels }) {
        const n = parcels.length, sums = totals(parcels), all = sums[n]
        const firstAtLeast = (value, from) => { let k = from; while (k < n && sums[k] < value) k++; return k }
        let found = 0
        yield { at: 'sums', say: `Write down the running totals. They only go up, or stay where a house has no parcels.`, vars: { ways: found }, parcels: { cells: parcels }, sums: { cells: sums } }
        for (let first = 1; first < n - 1; first++) {
          const left = sums[first], least = 2 * left, top = Math.floor((all + left) / 2)
          const draw = { cells: sums, at: { first }, span: least <= top ? { allowed: [0, n, 'pair', [least, top]] } : {} }, houses = { cells: parcels, span: { '1st': [0, first - 1, 'kept'] } }
          yield { at: 'bounds', say: `The first courier carries ${left}. So the total at the second cut is at least 2 · ${left} = ${least} and at most half of ${all} + ${left}, that is ${top}.${least > top ? ' Nothing is both.' : ''}`, vars: { ways: found, first, least, most: top }, parcels: houses, sums: draw }
          const low = firstAtLeast(least, first + 1), high = firstAtLeast(top + 1, first + 1)
          if (high > low) found += high - low
          if (least <= top) yield { at: ['search', ...(high > low ? ['count'] : [])], say: high > low ? `Halving finds the block: ${high - low === 1 ? `only the total at place ${low} lies` : `the totals at places ${low} to ${high - 1} lie`} within the bounds. That makes ${high - low} more.` : `No total lies within the bounds: it jumps from ${sums[low - 1]} to ${sums[low]}.`, vars: { ways: found, first, low, high }, parcels: houses, sums: { ...draw, tone: { good: range(low, high) } } }
        }
        yield { at: 'end', say: `Every first cut has given its block. Together that is ${ways(found)}.`, vars: { ways: found }, parcels: { cells: parcels }, sums: { cells: sums } }
        return found
      },
      code: {
        python: `
from bisect import bisect_left

def ways_to_share(parcels):
    n, sums, ways = len(parcels), [0], 0
    for p in parcels:
        sums.append(sums[-1] + p)                            #@ sums
    for first in range(1, n - 1):
        least = 2 * sums[first]                              #@ bounds
        most = (sums[n] + sums[first]) // 2                  #@ bounds
        low = bisect_left(sums, least, first + 1, n)         #@ search
        high = bisect_left(sums, most + 1, first + 1, n)     #@ search
        if high > low:
            ways += high - low                               #@ count
    return ways                                              #@ end
`,
        js: `
function waysToShare(parcels) {
  const n = parcels.length, sums = [0];
  for (let i = 0; i < n; i++) sums.push(sums[i] + parcels[i]);    //@ sums
  let ways = 0;
  for (let first = 1; first < n - 1; first++) {
    const least = 2 * sums[first];                                //@ bounds
    const most = Math.floor((sums[n] + sums[first]) / 2);         //@ bounds
    const low = firstAtLeast(sums, least, first + 1, n);          //@ search
    const high = firstAtLeast(sums, most + 1, first + 1, n);      //@ search
    if (high > low) ways += high - low;                           //@ count
  }
  return ways;                                                    //@ end
}

function firstAtLeast(sums, value, low, high) {
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sums[mid] < value) low = mid + 1;
    else high = mid;
  }
  return low;
}
`,
        java: `
class Solution {
  static long waysToShare(int[] parcels) {
    int n = parcels.length;
    long[] sums = new long[n + 1];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + parcels[i];  //@ sums
    long ways = 0;
    for (int first = 1; first < n - 1; first++) {
      long least = 2 * sums[first];                                  //@ bounds
      long most = (sums[n] + sums[first]) / 2;                       //@ bounds
      int low = firstAtLeast(sums, least, first + 1, n);             //@ search
      int high = firstAtLeast(sums, most + 1, first + 1, n);         //@ search
      if (high > low) ways += high - low;                            //@ count
    }
    return ways;                                                     //@ end
  }

  static int firstAtLeast(long[] sums, long value, int low, int high) {
    while (low < high) {
      int mid = (low + high) / 2;
      if (sums[mid] < value) low = mid + 1;
      else high = mid;
    }
    return low;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstAtLeast(const vector<long long>& sums, long long value, int low, int high) {
  while (low < high) {
    int mid = (low + high) / 2;
    if (sums[mid] < value) low = mid + 1;
    else high = mid;
  }
  return low;
}

long long waysToShare(const vector<int>& parcels) {
  int n = parcels.size();
  vector<long long> sums(n + 1);
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + parcels[i];    //@ sums
  long long ways = 0;
  for (int first = 1; first < n - 1; first++) {
    long long least = 2 * sums[first];                               //@ bounds
    long long most = (sums[n] + sums[first]) / 2;                    //@ bounds
    int low = firstAtLeast(sums, least, first + 1, n);               //@ search
    int high = firstAtLeast(sums, most + 1, first + 1, n);           //@ search
    if (high > low) ways += high - low;                              //@ count
  }
  return ways;                                                       //@ end
}
`,
      },
    },
    {
      id: 'slide-the-block',
      name: 'Let the block slide to the right',
      time: 'O(n)', space: 'O(n)',
      cost: 'The first cut, `low` and `high` each go once through the street and never back. That makes at most 3 · n moves in all.',
      idea: [
        'When the first cut moves on by a house, its load `left` grows or stays. Then the least allowed total at the second cut grows, and the largest allowed one grows too.',
        'So both ends of the block only ever move to the right. There is no need to search them anew: leave `low` and `high` where they were and push them on as far as needed.',
        '`low` is the first second cut that gives the middle enough. `high` is the first one that gives it too much. All cuts from `low` up to just before `high` count.',
      ],
      right: 'A second cut that gave the middle too little for the last first cut gives it too little now as well: `left` has grown, and the middle has shrunk. So `low` passes only places that can never count again. And a cut that left the third courier enough still does, since the middle only lost houses, so `high` never has to go back either. Both stand where a new search would have put them.',
      use: 'The best choice for the whole count. It needs numbers that are not negative, otherwise the totals can fall and the block breaks into pieces.',
      views: { parcels: { type: 'row', label: 'parcels for each house' }, sums: { type: 'row', bars: true, label: 'sums: parcels in the first 0, 1, 2 … houses' } },
      *steps({ parcels }) {
        const n = parcels.length, sums = totals(parcels), all = sums[n]
        let low = 1, high = 1, found = 0
        yield { at: 'sums', say: 'The running totals form a staircase that never goes down. Good second cuts are steps of the right height.', vars: { ways: found, low, high }, parcels: { cells: parcels }, sums: { cells: sums } }
        for (let first = 1; first < n - 1; first++) {
          const left = sums[first], least = 2 * left, top = Math.floor((all + left) / 2), before = [low, high]
          const houses = { cells: parcels, span: { '1st': [0, first - 1, 'kept'] } }, span = least <= top ? { allowed: [0, n, 'pair', [least, top]] } : {}
          if (low <= first) low = first + 1
          const from = low
          while (low < n && sums[low] - left < left) low++
          yield { at: low > from ? ['low', 'golow'] : 'low', say: `The first courier carries ${left}, so the second needs ${left} too: a step of height ${least} or more. ${low === n ? 'No cut before the last house is that high.' : before[0] === low ? `low can stay at ${low}.` : `low goes on to ${low}.`}`, vars: { ways: found, first, low, high }, parcels: houses, sums: { cells: sums, at: { first, low, high }, span } }
          while (high < n && sums[high] - left <= all - sums[high]) high++
          const more = Math.max(0, high - low)
          found += more
          yield { at: ['high', ...(high > before[1] ? ['gohigh'] : []), ...(more ? ['count'] : [])], say: `The third courier must not get less than the second: height ${top} at most. ${high === before[1] ? `high stays at ${high}` : `high goes on to ${high}`}${more ? `, and ${more === 1 ? `cut ${low} counts` : `the cuts ${low} to ${high - 1} count`}.` : ', and no cut is left between the two.'}`, vars: { ways: found, first, low, high }, parcels: houses, sums: { cells: sums, at: { first, low, high }, span, tone: { good: range(low, high) } } }
        }
        yield { at: 'end', say: `low and high went through the street once. They found ${ways(found)}.`, vars: { ways: found }, parcels: { cells: parcels }, sums: { cells: sums } }
        return found
      },
      code: {
        python: `
def ways_to_share(parcels):
    n, sums = len(parcels), [0]
    for p in parcels:
        sums.append(sums[-1] + p)                            #@ sums
    low = high = 1                                           #@ sums
    ways = 0
    for first in range(1, n - 1):
        left = sums[first]                                   #@ low
        low = max(low, first + 1)                            #@ low
        while low < n and sums[low] - left < left:           #@ low
            low += 1                                         #@ golow
        while high < n and sums[high] - left <= sums[n] - sums[high]:  #@ high
            high += 1                                        #@ gohigh
        if high > low:                                       #@ high
            ways += high - low                               #@ count
    return ways                                              #@ end
`,
        js: `
function waysToShare(parcels) {
  const n = parcels.length, sums = [0];
  for (let i = 0; i < n; i++) sums.push(sums[i] + parcels[i]);             //@ sums
  let low = 1, high = 1, ways = 0;                                         //@ sums
  for (let first = 1; first < n - 1; first++) {
    const left = sums[first];                                              //@ low
    if (low <= first) low = first + 1;                                     //@ low
    while (low < n && sums[low] - left < left) low++;                      //@ low golow
    while (high < n && sums[high] - left <= sums[n] - sums[high]) high++;  //@ high gohigh
    if (high > low) ways += high - low;                                    //@ high count
  }
  return ways;                                                             //@ end
}
`,
        java: `
class Solution {
  static long waysToShare(int[] parcels) {
    int n = parcels.length, low = 1, high = 1;                               //@ sums
    int[] sums = new int[n + 1];                                             //@ sums
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + parcels[i];          //@ sums
    long ways = 0;
    for (int first = 1; first < n - 1; first++) {
      int left = sums[first];                                                //@ low
      if (low <= first) low = first + 1;                                     //@ low
      while (low < n && sums[low] - left < left) low++;                      //@ low golow
      while (high < n && sums[high] - left <= sums[n] - sums[high]) high++;  //@ high gohigh
      if (high > low) ways += high - low;                                    //@ high count
    }
    return ways;                                                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long waysToShare(const vector<int>& parcels) {
  int n = parcels.size(), low = 1, high = 1;                               //@ sums
  vector<int> sums(n + 1);                                                 //@ sums
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + parcels[i];          //@ sums
  long long ways = 0;
  for (int first = 1; first < n - 1; first++) {
    int left = sums[first];                                                //@ low
    if (low <= first) low = first + 1;                                     //@ low
    while (low < n && sums[low] - left < left) low++;                      //@ low golow
    while (high < n && sums[high] - left <= sums[n] - sums[high]) high++;  //@ high gohigh
    if (high > low) ways += high - low;                                    //@ high count
  }
  return ways;                                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Asks for more each time',
      js: `
function waysToShare(parcels) {
  const n = parcels.length, sums = [0];
  for (const p of parcels) sums.push(sums[sums.length - 1] + p);
  let low = 1, high = 1, ways = 0;
  for (let first = 1; first < n - 1; first++) {
    const left = sums[first];
    low = Math.max(low, first + 1);
    while (low < n && sums[low] - left <= left) low++;
    while (high < n && sums[high] - left < sums[n] - sums[high]) high++;
    if (high > low) ways += high - low;
  }
  return ways;
}
`,
    },
    {
      name: 'Lets the second courier go without a house',
      js: `
function waysToShare(parcels) {
  const n = parcels.length, sums = [0];
  for (const p of parcels) sums.push(sums[sums.length - 1] + p);
  let low = 1, high = 1, ways = 0;
  for (let first = 1; first < n - 1; first++) {
    const left = sums[first];
    low = Math.max(low, first);
    while (low < n && sums[low] - left < left) low++;
    while (high < n && sums[high] - left <= sums[n] - sums[high]) high++;
    if (high > low) ways += high - low;
  }
  return ways;
}
`,
    },
    {
      name: 'Lets the third courier go without a house',
      js: `
function waysToShare(parcels) {
  const n = parcels.length, sums = [0];
  for (const p of parcels) sums.push(sums[sums.length - 1] + p);
  let low = 1, high = 1, ways = 0;
  for (let first = 1; first < n - 1; first++) {
    const left = sums[first];
    low = Math.max(low, first + 1);
    while (low <= n && sums[low] - left < left) low++;
    while (high <= n && sums[high] - left <= sums[n] - sums[high]) high++;
    if (high > low) ways += high - low;
  }
  return ways;
}
`,
    },
    {
      name: 'Stops at the first cut with the right total',
      js: `
function waysToShare(parcels) {
  const n = parcels.length, sums = [0];
  for (const p of parcels) sums.push(sums[sums.length - 1] + p);
  let ways = 0;
  for (let first = 1; first < n - 1; first++) {
    const most = Math.floor((sums[n] + sums[first]) / 2);
    let low = first + 1, high = n - 1, last = first;
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (sums[mid] === most) { last = mid; break; }
      if (sums[mid] < most) { last = mid; low = mid + 1; } else high = mid - 1;
    }
    low = first + 1;
    high = n;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (sums[mid] < 2 * sums[first]) low = mid + 1; else high = mid;
    }
    if (last >= low) ways += last - low + 1;
  }
  return ways;
}
`,
    },
    {
      name: 'Counts less than nothing',
      js: `
function waysToShare(parcels) {
  const n = parcels.length, sums = [0];
  for (const p of parcels) sums.push(sums[sums.length - 1] + p);
  let low = 1, high = 1, ways = 0;
  for (let first = 1; first < n - 1; first++) {
    const left = sums[first];
    low = Math.max(low, first + 1);
    while (low < n && sums[low] - left < left) low++;
    while (high < n && sums[high] - left <= sums[n] - sums[high]) high++;
    ways += high - low;
  }
  return ways;
}
`,
    },
    {
      name: 'Counts one second cut for each first one',
      js: `
function waysToShare(parcels) {
  const n = parcels.length, sums = [0];
  for (const p of parcels) sums.push(sums[sums.length - 1] + p);
  let second = 1, ways = 0;
  for (let first = 1; first < n - 1; first++) {
    const left = sums[first];
    second = Math.max(second, first + 1);
    while (second < n && sums[second] - left < left) second++;
    if (second < n && sums[second] - left <= sums[n] - sums[second]) ways++;
  }
  return ways;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function waysToShare(parcels) {
  const n = parcels.length, sums = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) sums[i + 1] = sums[i] + parcels[i];
  let low = 1, high = 1, ways = 0;
  for (let first = 1; first < n - 1; first++) {
    const left = sums[first];
    low = Math.max(low, first + 1);
    while (low < n && sums[low] < ((2 * left) | 0)) low++;
    while (high < n && ((2 * sums[high]) | 0) <= ((sums[n] + left) | 0)) high++;
    if (high > low) ways = (ways + high - low) | 0;
  }
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking for a larger load each time', text: 'The rule is that nobody carries more than the next. Equal loads keep it. With `<` in place of `<=` the ways 5, 6 and 6 get lost.', wrong: 'Asks for more each time', shows: { parcels: [2, 3, 0, 4, 2, 4, 2] } },
    { title: 'Forgetting that everybody gets a house', text: 'A load of 0 parcels is fine, a round without a house is not. The sums cannot tell the two apart, so the places of the cuts have to: the second one stands at least one house after the first.', wrong: 'Lets the second courier go without a house', shows: { parcels: [0, 0, 3, 1, 5] } },
    { title: 'Taking any cut with the right total', text: 'Behind a house without parcels the total is the same as before it. A search that stops at the first equal value it meets leaves out the cuts beside it. Look for the first total that is too large instead.', wrong: 'Stops at the first cut with the right total', shows: { parcels: [2, 3, 0, 0, 0, 3] } },
    { title: 'Subtracting when there is no block', text: 'If the first load is more than a third of all parcels, no second cut can work. Then `low` can stand behind `high`, and their difference is negative. Add it only when it is above 0.', wrong: 'Counts less than nothing', shows: { parcels: [9, 7, 1, 1, 6] } },
    { title: 'Doubling the total in 32 bits', text: 'All parcels together can be 2 billion, which just fits into a signed number of 32 bits. Twice that does not, and no language warns you. Compare two differences instead, or take a 64-bit type. The number of ways needs 64 bits in any case.' },
  ],
  questions: [
    { q: 'Why may I search by halving when the list is not sorted?', a: 'The parcels are not, but their running totals are. Each house adds 0 or more, so no total is smaller than the one before, and that is all a search by halving needs.' },
    { q: 'What changes when numbers can be negative?', a: 'Then the totals go up and down, and the good second cuts no longer stand side by side. You need a structure that counts how many totals at later places lie between two bounds, such as a Fenwick tree over the sorted totals.' },
    { q: 'How do I count the ways into four parts?', a: 'With a table. For each place and each last part keep the number of ways that end there, and add them up with the same kind of sliding block. Two pointers alone are not enough, because the load of the second part is no longer fixed.' },
    { q: 'Why does the upper bound round down?', a: 'The second and the third courier share what the first one leaves. If that is an odd number, the smaller half goes to the second, because the third must not carry less.' },
  ],
  related: ['place-where-both-sides-are-equal', 'split-a-list-so-the-largest-part-is-small', 'sum-of-a-range-many-questions'],
}
