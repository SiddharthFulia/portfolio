const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const running = (hours) => hours.reduce((s, x) => (s.push(s.at(-1) + x), s), [0])
const pieces = (sum, a, b, c) => [sum[a], sum[b] - sum[a], sum[c] - sum[b], sum.at(-1) - sum[c]]
const spread = (p) => Math.max(...p) - Math.min(...p)
const uneven = (sum, start, cut, end) => Math.abs(2 * sum[cut] - sum[start] - sum[end])
const hoursOf = (n) => (n === 1 ? '1 hour' : `${n} hours`)
// One colour for each team, in the row of sections and in the row of sums.
const teams = (a, b, c, n) => ({ pair: range(0, a), now: range(a, b), good: range(b, c), kept: range(c, n) })
const SUMS = { pair: [0], now: [1], good: [2], kept: [3] }

export default {
  rank: 3012,
  title: 'Four pieces as even as possible',
  also: ['split array into four parts minimal difference', 'four cuts of a sequence', 'divide a list into four contiguous parts'],
  level: 'hard',
  sections: ['arrays'],
  parts: { 'two-pointers': 'from-both-ends', arrays: 'prefix-sums' },
  tags: ['two pointers', 'prefix sums'],
  topics: ['arrays'],
  about: 'Cut a row of numbers into four pieces so that the largest and the smallest sum differ as little as possible.',

  task: [
    'A long street is to be repaired by four teams. It has many sections, and `hours` says how long the work takes in each of them, from the first house to the last.',
    'Every team gets one piece of the street: sections that lie side by side, at least one. Together the four pieces cover the whole street, in this order.',
    'The work should be shared as evenly as possible. Return the smallest possible difference between the team with the most hours and the team with the fewest.',
  ],
  call: {
    name: 'smallestGap',
    takes: { hours: { type: 'int[]', label: 'Hours for each section', min: 1, max: 1000000000, least: 4, upTo: 100000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { hours: [6, 5, 3, 2, 1, 9, 5, 4] }, out: 4, why: 'The pieces 6, then 5 + 3 + 2 = 10, then 1 + 9 = 10, then 5 + 4 = 9. The most is 10, the least is 6. No other way has a smaller difference.' },
    { in: { hours: [4, 4, 8, 8, 1, 7] }, out: 0, why: 'Each team can get exactly 8 hours: 4 + 4, 8, 8 and 1 + 7.' },
    { in: { hours: [2, 9, 2, 3] }, out: 7, why: 'With four sections there is only one way, one for each team. The difference is 9 − 2.' },
  ],
  limits: [
    { is: '4 to 100,000 sections', so: 'There are about 167 trillion ways to set three cuts. Even one walk over the street for each middle cut takes 10 billion steps.' },
    { is: 'Each section takes 1 to 1,000,000,000 hours', so: 'All hours together need 64 bits. And since none is 0, a piece grows with every section it gets.' },
  ],
  hints: [
    'With running sums you know the hours of any piece at once. What is left is to choose three cuts.',
    'Say the middle cut is fixed. Does the best cut on the left side depend on what you do on the right side?',
    'Each side is best cut into two parts that are as even as possible. Now move the middle cut one section further: in which direction can the two other cuts move?',
  ],
  asks: {
    views: { hours: { type: 'row', label: 'hours for each section', bars: true }, sums: { type: 'row', label: 'hours for each team', index: false } },
    *steps({ hours }) {
      const sum = running(hours), n = hours.length
      const draw = (say, cuts) => ({ say, hours: { cells: hours, tone: cuts ? teams(...cuts, n) : {} }, sums: { cells: cuts ? pieces(sum, ...cuts) : ['', '', '', ''], tone: cuts ? SUMS : {} } })
      yield draw('Eight sections of a street. They need 35 hours in all, and four teams share them.')
      yield draw('Three cuts make four pieces. These have 11, 6, 9 and 9 hours. Most minus least is 5.', [2, 5, 6])
      yield { say: 'This is not allowed: the first and the last section do not lie side by side, so no team can have both.', hours: { cells: hours, tone: { bad: [0, 7] } }, sums: { cells: ['', '', '', ''], tone: {} } }
      yield draw('Here the pieces have 6, 10, 10 and 9 hours. Most minus least is 4.', [1, 4, 6])
      yield draw('35 cannot be shared evenly, and no way comes below 4. So the answer is 4.', [1, 4, 6])
    },
  },
  hidden: [
    { name: 'Four sections, one giant', in: { hours: [1, 1, 1, 1000000000] }, breaks: 'Code that looks for a cut inside a side with only two sections, or gives a team no section at all.' },
    { name: 'The middle is not in the middle', in: { hours: [2, 5, 7, 3, 3] }, breaks: 'Cutting the street into even halves first. Behind the 5 that gives 7 and 13, but the best way cuts behind the 7.', catches: ['Cuts the street in half first'] },
    { name: 'One section before the half', in: { hours: [7, 7, 5, 6, 2] }, breaks: 'Moving a cut until the first part has at least half of its side. The cut one section before can be more even.', catches: ['Stops only behind the half'] },
    { name: 'No piece near a quarter', in: { hours: [7, 8, 3, 2, 5] }, breaks: 'Looking for pieces near a quarter of all hours. Two sections alone have more than that here, so no cut can come near it.', catches: ['Cuts at the three quarter marks'] },
    { name: 'The best cuts lie in front', in: { hours: [1000, 1, 1, 1, 1, 1, 1] }, breaks: 'A left cut that is moved along with the middle one. It has to stay behind the first section all the time.', catches: ['Cuts the street in half first'] },
    { name: 'All the same', in: { hours: [5, 5, 5, 5, 5, 5, 5, 5] }, breaks: 'Code that never comes to 0, because it starts with the difference of some first cut and only looks for smaller ones further on.' },
    { name: 'More than 32 bits', in: { hours: [1000000000, 1000000000, 1000000000, 1000000000, 1000000000, 1000000000, 1000000000, 1000000000, 1000000000] }, breaks: 'Running sums in an int. From the third section on they are wrong, and so is the comparison of the two sides.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, all the same', size: 100000, make: (r, n) => ({ hours: Array(n).fill(999999999) }), want: ({ hours }) => (hours.length % 4 ? 999999999 : 0), breaks: 'Trying all places for the other two cuts again for each middle cut. That alone makes 10 billion steps.', catches: ['three-cuts'] },
    { name: 'Largest size, a giant in front', size: 100000, make: (r, n) => ({ hours: [1000000000, ...Array(n - 1).fill(1)] }), want: ({ hours }) => 1000000000 - Math.floor((hours.length - 1) / 3), breaks: 'Aiming at a quarter of all hours. The giant alone has nearly everything, and what counts is that the other three share the rest evenly.', catches: ['three-cuts', 'Cuts at the three quarter marks', 'Cuts the street in half first'] },
    { name: 'Largest size, more and more hours', size: 100000, make: 'worst', breaks: 'Cutting by the number of sections. The last one takes 100,000 times as long as the first.', catches: ['three-cuts', 'Stops only behind the half'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Sums that overflow, and cuts that stop one section behind the best one. Here a single section decides the answer.', catches: ['three-cuts', 'Stops only behind the half', 'Adds up in 32 bits'] },
  ],
  random: (r, n = r.int(4, 8)) => ({ hours: r.ints(n, 1, n > 8 ? 1000000000 : 9) }),
  worst: (n) => ({ hours: range(1, n + 1) }),

  approaches: [
    {
      id: 'three-cuts',
      name: 'Try all three cuts',
      time: 'O(n³)', space: 'O(n)',
      cost: 'Three cuts at n − 1 possible places make about n³ / 6 ways. With running sums each way is measured in a few steps.',
      idea: [
        'Write down the running sums: how many hours the first 1, 2, 3 … sections take together. The hours of any piece are then the difference of two of them.',
        'Now go through all places for the first cut, all places behind it for the second, and all behind that for the third. Measure the four pieces and keep the smallest difference.',
      ],
      right: 'Each way to share the street is given by its three cuts, and every combination with at least one section per team is tried. So the best one is among them.',
      use: 'For streets with a few hundred sections, and to check the quick ways.',
      views: { hours: { type: 'row', label: 'hours for each section' }, sums: { type: 'row', label: 'hours for each team', index: false } },
      *steps({ hours }) {
        const n = hours.length, sum = running(hours)
        let best = Infinity, cuts = [1, 2, 3]
        yield { at: 'sums', say: `All sections together take ${hoursOf(sum[n])}. Three cuts are to be set.`, vars: { best: '–' }, hours: { cells: hours }, sums: { cells: ['', '', '', ''] } }
        for (let a = 1; a < n - 2; a++) {
          for (let b = a + 1; b < n - 1; b++) {
            let here = Infinity, at = 0
            for (let c = b + 1; c < n; c++) {
              const gap = spread(pieces(sum, a, b, c))
              if (gap < here) { here = gap; at = c }
            }
            const better = here < best
            if (better) { best = here; cuts = [a, b, at] }
            const tries = n - 1 - b
            yield { at: ['try', ...(better ? ['best'] : [])], say: `The first team gets ${hoursOf(sum[a])}, the second ${sum[b] - sum[a]}. ${tries === 1 ? 'One place is left for the last cut' : `The last cut has ${tries} places, the best one is this`}: difference ${here}${better ? ', a new best.' : '.'}`, vars: { a, b, c: at, best }, hours: { cells: hours, tone: teams(a, b, at, n) }, sums: { cells: pieces(sum, a, b, at), tone: SUMS } }
          }
        }
        yield { at: 'end', say: `All ways are tried. The smallest difference is ${best}.`, vars: { best }, hours: { cells: hours, tone: teams(...cuts, n) }, sums: { cells: pieces(sum, ...cuts), tone: SUMS } }
        return best
      },
      code: {
        python: `
def smallest_gap(hours):
    n = len(hours)
    total = [0]
    for h in hours:
        total.append(total[-1] + h)               #@ sums
    best = total[n]
    for a in range(1, n - 2):
        for b in range(a + 1, n - 1):
            for c in range(b + 1, n):
                gap = spread(total, a, b, c)      #@ try
                if gap < best:
                    best = gap                    #@ best
    return best                                   #@ end


def spread(total, a, b, c):
    teams = [total[a], total[b] - total[a], total[c] - total[b], total[-1] - total[c]]
    return max(teams) - min(teams)
`,
        js: `
function smallestGap(hours) {
  const n = hours.length, total = [0];
  for (let i = 0; i < n; i++) total.push(total[i] + hours[i]);  //@ sums
  let best = total[n];
  for (let a = 1; a < n - 2; a++) {
    for (let b = a + 1; b < n - 1; b++) {
      for (let c = b + 1; c < n; c++) {
        const gap = spread(total, a, b, c);                     //@ try
        if (gap < best) best = gap;                             //@ best
      }
    }
  }
  return best;                                                  //@ end
}

function spread(total, a, b, c) {
  const first = total[a], second = total[b] - total[a];
  const third = total[c] - total[b], fourth = total[total.length - 1] - total[c];
  return Math.max(first, second, third, fourth) - Math.min(first, second, third, fourth);
}
`,
        java: `
class Solution {
  static long smallestGap(int[] hours) {
    int n = hours.length;
    long[] total = new long[n + 1];
    for (int i = 0; i < n; i++) total[i + 1] = total[i] + hours[i];  //@ sums
    long best = total[n];
    for (int a = 1; a < n - 2; a++) {
      for (int b = a + 1; b < n - 1; b++) {
        for (int c = b + 1; c < n; c++) {
          long gap = spread(total, a, b, c);                         //@ try
          if (gap < best) best = gap;                                //@ best
        }
      }
    }
    return best;                                                     //@ end
  }

  static long spread(long[] total, int a, int b, int c) {
    long first = total[a], second = total[b] - total[a];
    long third = total[c] - total[b], fourth = total[total.length - 1] - total[c];
    long most = Math.max(Math.max(first, second), Math.max(third, fourth));
    return most - Math.min(Math.min(first, second), Math.min(third, fourth));
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long spread(const vector<long long>& total, int a, int b, int c) {
  long long first = total[a], second = total[b] - total[a];
  long long third = total[c] - total[b], fourth = total.back() - total[c];
  return max({first, second, third, fourth}) - min({first, second, third, fourth});
}

long long smallestGap(const vector<int>& hours) {
  const int n = hours.size();
  vector<long long> total(n + 1);
  for (int i = 0; i < n; i++) total[i + 1] = total[i] + hours[i];  //@ sums
  long long best = total[n];
  for (int a = 1; a < n - 2; a++) {
    for (int b = a + 1; b < n - 1; b++) {
      for (int c = b + 1; c < n; c++) {
        long long gap = spread(total, a, b, c);                    //@ try
        if (gap < best) best = gap;                                //@ best
      }
    }
  }
  return best;                                                     //@ end
}
`,
      },
    },
    {
      id: 'halve-each-side',
      name: 'Fix the middle cut, search the other two',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For each of the n − 3 middle cuts there are two searches, and each one halves its range about 17 times for 100,000 sections.',
      idea: [
        'Fix the middle cut. It divides the street into a left side for two teams and a right side for the other two. What happens on one side does not change the other.',
        'Cut each side as evenly as it goes. That makes its larger part as small and its smaller part as large as possible, both at once, so nothing better can come from this side.',
        'The running sums rise. So the place where a part reaches half of its side is found by binary search. The best cut is there or one section before.',
      ],
      right: 'Both parts of a side add up to the same number, whatever the cut is. If they come closer to each other, the larger one falls and the smaller one rises. So the most even cut is best for the maximum and for the minimum of all four pieces at the same time. All middle cuts are tried, so the best one is among them.',
      use: 'When the cuts are asked for in any order, or as a step on the way to the two pointers.',
      views: { total: { type: 'row', label: 'running sums' }, sums: { type: 'row', label: 'hours for each team', index: false } },
      *steps({ hours }) {
        const n = hours.length, sum = running(hours)
        let best = Infinity, cuts = [1, 2, 3]
        const search = (start, end) => {
          let low = start + 1, high = end - 1
          while (low < high) {
            const mid = (low + high) >> 1
            if (2 * sum[mid] >= sum[start] + sum[end]) high = mid
            else low = mid + 1
          }
          return low
        }
        const back = (start, cut, end) => (cut - 1 > start && uneven(sum, start, cut - 1, end) <= uneven(sum, start, cut, end) ? cut - 1 : cut)
        const told = (side, start, found, cut, end) => {
          const goal = (sum[start] + sum[end]) / 2, parts = `${sum[cut] - sum[start]} and ${sum[end] - sum[cut]}`
          if (end - start === 2) return `The ${side} side has only two sections, so it is cut into ${parts}.`
          return `The ${side} side would be halved at ${goal}. ${sum[found]} is ${sum[found] < goal ? 'the last sum it has' : 'the first sum that reaches it'}${cut < found ? `, but ${sum[cut]} before it is ${Math.abs(sum[cut] - goal) === Math.abs(sum[found] - goal) ? 'as near' : 'nearer'}` : ''}: ${parts}.`
        }
        yield { at: 'sums', say: `The running sums go from 0 to ${sum[n]}. Each piece is the difference of two of them.`, vars: { best: '–' }, total: { cells: sum }, sums: { cells: ['', '', '', ''] } }
        for (let middle = 2; middle < n - 1; middle++) {
          const f1 = search(0, middle), left = back(0, f1, middle), f2 = search(middle, n), right = back(middle, f2, n)
          yield { at: 'left', say: `Middle cut at ${sum[middle]}. ${told('left', 0, f1, left, middle)}`, vars: { middle, left, best: best === Infinity ? '–' : best }, total: { cells: sum, at: { left, middle }, span: { side: [0, middle] }, tone: { now: [left], pair: [0, middle] } }, sums: { cells: [sum[left], sum[middle] - sum[left], '', ''], tone: {} } }
          const p = pieces(sum, left, middle, right), gap = spread(p), better = gap < best
          if (better) { best = gap; cuts = [left, middle, right] }
          yield { at: ['right', 'measure'], say: `${told('right', middle, f2, right, n)} Most minus least is ${gap}${better ? ', a new best.' : '.'}`, vars: { middle, left, right, best }, total: { cells: sum, at: { middle, right }, span: { side: [middle, n] }, tone: { now: [right], pair: [middle, n], kept: [left] } }, sums: { cells: p, tone: better ? { good: [0, 1, 2, 3] } : {} } }
        }
        yield { at: 'end', say: `Every middle cut has had its turn. The smallest difference is ${best}.`, vars: { best }, total: { cells: sum, tone: { good: cuts } }, sums: { cells: pieces(sum, ...cuts), tone: { good: [0, 1, 2, 3] } } }
        return best
      },
      code: {
        python: `
def smallest_gap(hours):
    n = len(hours)
    total = [0]
    for h in hours:
        total.append(total[-1] + h)                     #@ sums
    best = total[n]
    for middle in range(2, n - 1):
        left = halve(total, 0, middle)                  #@ left
        right = halve(total, middle, n)                 #@ right
        a, b = total[left], total[middle] - total[left]
        c, d = total[right] - total[middle], total[n] - total[right]
        best = min(best, max(a, b, c, d) - min(a, b, c, d))  #@ measure
    return best                                         #@ end


def halve(total, start, end):
    goal, low, high = total[start] + total[end], start + 1, end - 1
    while low < high:
        mid = (low + high) // 2
        if 2 * total[mid] >= goal:
            high = mid
        else:
            low = mid + 1
    if low - 1 > start and abs(2 * total[low - 1] - goal) <= abs(2 * total[low] - goal):
        return low - 1
    return low
`,
        js: `
function smallestGap(hours) {
  const n = hours.length, total = [0];
  for (let i = 0; i < n; i++) total.push(total[i] + hours[i]);  //@ sums
  let best = total[n];
  for (let middle = 2; middle < n - 1; middle++) {
    const left = halve(total, 0, middle);                       //@ left
    const right = halve(total, middle, n);                      //@ right
    const a = total[left], b = total[middle] - total[left];
    const c = total[right] - total[middle], d = total[n] - total[right];
    best = Math.min(best, Math.max(a, b, c, d) - Math.min(a, b, c, d));  //@ measure
  }
  return best;                                                  //@ end
}

function halve(total, start, end) {
  const goal = total[start] + total[end];
  let low = start + 1, high = end - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (2 * total[mid] >= goal) high = mid;
    else low = mid + 1;
  }
  const before = Math.abs(2 * total[low - 1] - goal);
  const here = Math.abs(2 * total[low] - goal);
  return low - 1 > start && before <= here ? low - 1 : low;
}
`,
        java: `
class Solution {
  static long smallestGap(int[] hours) {
    int n = hours.length;
    long[] total = new long[n + 1];
    for (int i = 0; i < n; i++) total[i + 1] = total[i] + hours[i];  //@ sums
    long best = total[n];
    for (int middle = 2; middle < n - 1; middle++) {
      int left = halve(total, 0, middle);                            //@ left
      int right = halve(total, middle, n);                           //@ right
      long a = total[left], b = total[middle] - total[left];
      long c = total[right] - total[middle], d = total[n] - total[right];
      long most = Math.max(Math.max(a, b), Math.max(c, d));          //@ measure
      long least = Math.min(Math.min(a, b), Math.min(c, d));         //@ measure
      best = Math.min(best, most - least);                           //@ measure
    }
    return best;                                                     //@ end
  }

  static int halve(long[] total, int start, int end) {
    long goal = total[start] + total[end];
    int low = start + 1, high = end - 1;
    while (low < high) {
      int mid = (low + high) / 2;
      if (2 * total[mid] >= goal) high = mid;
      else low = mid + 1;
    }
    long before = Math.abs(2 * total[low - 1] - goal);
    long here = Math.abs(2 * total[low] - goal);
    return low - 1 > start && before <= here ? low - 1 : low;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int halve(const vector<long long>& total, int start, int end) {
  long long goal = total[start] + total[end];
  int low = start + 1, high = end - 1;
  while (low < high) {
    int mid = (low + high) / 2;
    if (2 * total[mid] >= goal) high = mid;
    else low = mid + 1;
  }
  long long before = llabs(2 * total[low - 1] - goal);
  long long here = llabs(2 * total[low] - goal);
  return low - 1 > start && before <= here ? low - 1 : low;
}

long long smallestGap(const vector<int>& hours) {
  const int n = hours.size();
  vector<long long> total(n + 1);
  for (int i = 0; i < n; i++) total[i + 1] = total[i] + hours[i];  //@ sums
  long long best = total[n];
  for (int middle = 2; middle < n - 1; middle++) {
    int left = halve(total, 0, middle);                            //@ left
    int right = halve(total, middle, n);                           //@ right
    long long a = total[left], b = total[middle] - total[left];
    long long c = total[right] - total[middle], d = total[n] - total[right];
    best = min(best, max({a, b, c, d}) - min({a, b, c, d}));       //@ measure
  }
  return best;                                                     //@ end
}
`,
      },
    },
    {
      id: 'cuts-that-follow',
      name: 'Let the outer cuts follow the middle one',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each of the three cuts only moves to the right, so together they take fewer than 3 · n steps. The running sums need one more walk.',
      idea: [
        'Again the middle cut goes through all places, and each side is cut as evenly as possible. But there is no need to search the two outer cuts anew each time.',
        'When the middle moves one section to the right, the left side gets longer at its end. Its even cut can only stay or move to the right as well. The right side loses a section at its beginning, and its even cut moves to the right too, or stays.',
        'So keep both cuts where they were, and move each one on while that makes its side more even.',
      ],
      right: 'While a cut moves to the right, its first part grows and the second one shrinks. The two come closer until they pass each other, and from then on they only drift apart. So one look ahead is enough to know whether the best place has been reached. And the half of a side only moves to the right, so the places behind a cut never come back.',
      use: 'The usual choice: no search, and hardly more code than one window.',
      views: { hours: { type: 'row', label: 'hours for each section' }, sums: { type: 'row', label: 'hours for each team', index: false } },
      *steps({ hours }) {
        const n = hours.length, sum = running(hours)
        let left = 1, right = 3, best = Infinity, cuts = [1, 2, 3]
        const shown = () => (best === Infinity ? '–' : best)
        const sides = (middle) => ({ 'left side': [0, middle - 1, 'kept'], 'right side': [middle, n - 1, 'kept'] })
        yield { at: ['sums', 'begin'], say: 'Write down the running sums, so the hours of any piece are known at once. Each cut begins as far left as it can.', vars: { left, right, best: '–' }, hours: { cells: hours, tone: teams(1, 2, 3, n) }, sums: { cells: pieces(sum, 1, 2, 3), tone: SUMS } }
        for (let middle = 2; middle < n - 1; middle++) {
          const was = left
          while (left + 1 < middle && uneven(sum, 0, left + 1, middle) < uneven(sum, 0, left, middle)) left++
          const a = sum[left], b = sum[middle] - a
          const further = left + 1 < middle ? `One section further it would be ${sum[left + 1]} and ${sum[middle] - sum[left + 1]}, ${uneven(sum, 0, left + 1, middle) === uneven(sum, 0, left, middle) ? 'no better' : 'less even'}.` : left > was ? '' : 'There is no other place.'
          yield { at: ['left', ...(left > was ? ['leftOn'] : [])], say: `The left side has ${hoursOf(sum[middle])}. ${left > was ? `Its cut moves on, ${sum[was]} and ${sum[middle] - sum[was]} becomes` : 'Its cut stays at'} ${a} and ${b}. ${further}`.trim(), vars: { left, middle, right, best: shown() }, hours: { cells: hours, span: sides(middle), tone: { pair: range(0, left), now: range(left, middle), gone: range(middle, n) } }, sums: { cells: [a, b, '', ''], tone: { pair: [0], now: [1] } } }
          const from = Math.max(right, middle + 1)
          right = from
          while (right + 1 < n && uneven(sum, middle, right + 1, n) < uneven(sum, middle, right, n)) right++
          const c = sum[right] - sum[middle], d = sum[n] - sum[right]
          const next = right + 1 < n ? `One further would be ${sum[right + 1] - sum[middle]} and ${sum[n] - sum[right + 1]}.` : ''
          yield { at: ['push', 'right', ...(right > from ? ['rightOn'] : [])], say: `The right side has ${hoursOf(sum[n] - sum[middle])}. ${right > from ? `Its cut moves on, ${sum[from] - sum[middle]} and ${sum[n] - sum[from]} becomes` : 'Its cut stays at'} ${c} and ${d}. ${next}`.trim(), vars: { left, middle, right, best: shown() }, hours: { cells: hours, span: sides(middle), tone: { gone: range(0, middle), good: range(middle, right), kept: range(right, n) } }, sums: { cells: [a, b, c, d], tone: { good: [2], kept: [3] } } }
          const gap = spread([a, b, c, d]), better = gap < best
          if (better) { best = gap; cuts = [left, middle, right] }
          yield { at: 'measure', say: `Most minus least is ${Math.max(a, b, c, d)} − ${Math.min(a, b, c, d)} = ${gap}${better ? ', the best so far.' : `. The best stays ${best}.`}${middle + 2 < n ? ' Move the middle cut on.' : ''}`, vars: { left, middle, right, best }, hours: { cells: hours, span: {}, tone: teams(left, middle, right, n) }, sums: { cells: [a, b, c, d], tone: SUMS } }
        }
        yield { at: 'end', say: `The middle cut has been everywhere. The smallest difference is ${best}.`, vars: { best }, hours: { cells: hours, span: {}, tone: teams(...cuts, n) }, sums: { cells: pieces(sum, ...cuts), tone: SUMS } }
        return best
      },
      code: {
        python: `
def smallest_gap(hours):
    n = len(hours)
    total = [0]                                        #@ sums
    for h in hours:
        total.append(total[-1] + h)                    #@ sums
    left, right, best = 1, 3, total[n]                 #@ begin
    for middle in range(2, n - 1):
        while (left + 1 < middle and                   #@ left
               uneven(total, 0, left + 1, middle) < uneven(total, 0, left, middle)):  #@ left
            left += 1                                  #@ leftOn
        right = max(right, middle + 1)                 #@ push
        while (right + 1 < n and                       #@ right
               uneven(total, middle, right + 1, n) < uneven(total, middle, right, n)):  #@ right
            right += 1                                 #@ rightOn
        a, b = total[left], total[middle] - total[left]
        c, d = total[right] - total[middle], total[n] - total[right]
        best = min(best, max(a, b, c, d) - min(a, b, c, d))  #@ measure
    return best                                        #@ end


def uneven(total, start, cut, end):
    return abs(2 * total[cut] - total[start] - total[end])
`,
        js: `
function smallestGap(hours) {
  const n = hours.length, total = [0];                            //@ sums
  for (let i = 0; i < n; i++) total.push(total[i] + hours[i]);    //@ sums
  let left = 1, right = 3, best = total[n];                       //@ begin
  for (let middle = 2; middle < n - 1; middle++) {
    while (left + 1 < middle &&                                   //@ left
        uneven(total, 0, left + 1, middle) < uneven(total, 0, left, middle)) {  //@ left
      left++;                                                     //@ leftOn
    }
    right = Math.max(right, middle + 1);                          //@ push
    while (right + 1 < n &&                                       //@ right
        uneven(total, middle, right + 1, n) < uneven(total, middle, right, n)) {  //@ right
      right++;                                                    //@ rightOn
    }
    const a = total[left], b = total[middle] - total[left];
    const c = total[right] - total[middle], d = total[n] - total[right];
    best = Math.min(best, Math.max(a, b, c, d) - Math.min(a, b, c, d));  //@ measure
  }
  return best;                                                    //@ end
}

function uneven(total, start, cut, end) {
  return Math.abs(2 * total[cut] - total[start] - total[end]);
}
`,
        java: `
class Solution {
  static long smallestGap(int[] hours) {
    int n = hours.length, left = 1, right = 3;                        //@ begin
    long[] total = new long[n + 1];                                   //@ sums
    for (int i = 0; i < n; i++) total[i + 1] = total[i] + hours[i];   //@ sums
    long best = total[n];                                             //@ begin
    for (int middle = 2; middle < n - 1; middle++) {
      while (left + 1 < middle &&                                     //@ left
          uneven(total, 0, left + 1, middle) < uneven(total, 0, left, middle)) {  //@ left
        left++;                                                       //@ leftOn
      }
      right = Math.max(right, middle + 1);                            //@ push
      while (right + 1 < n &&                                         //@ right
          uneven(total, middle, right + 1, n) < uneven(total, middle, right, n)) {  //@ right
        right++;                                                      //@ rightOn
      }
      long a = total[left], b = total[middle] - total[left];
      long c = total[right] - total[middle], d = total[n] - total[right];
      long most = Math.max(Math.max(a, b), Math.max(c, d));           //@ measure
      long least = Math.min(Math.min(a, b), Math.min(c, d));          //@ measure
      best = Math.min(best, most - least);                            //@ measure
    }
    return best;                                                      //@ end
  }

  static long uneven(long[] total, int start, int cut, int end) {
    return Math.abs(2 * total[cut] - total[start] - total[end]);
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

long long uneven(const vector<long long>& total, int start, int cut, int end) {
  return llabs(2 * total[cut] - total[start] - total[end]);
}

long long smallestGap(const vector<int>& hours) {
  const int n = hours.size();
  vector<long long> total(n + 1);                                   //@ sums
  for (int i = 0; i < n; i++) total[i + 1] = total[i] + hours[i];   //@ sums
  int left = 1, right = 3;                                          //@ begin
  long long best = total[n];                                        //@ begin
  for (int middle = 2; middle < n - 1; middle++) {
    while (left + 1 < middle &&                                     //@ left
        uneven(total, 0, left + 1, middle) < uneven(total, 0, left, middle)) {  //@ left
      left++;                                                       //@ leftOn
    }
    right = max(right, middle + 1);                                 //@ push
    while (right + 1 < n &&                                         //@ right
        uneven(total, middle, right + 1, n) < uneven(total, middle, right, n)) {  //@ right
      right++;                                                      //@ rightOn
    }
    long long a = total[left], b = total[middle] - total[left];
    long long c = total[right] - total[middle], d = total[n] - total[right];
    best = min(best, max({a, b, c, d}) - min({a, b, c, d}));        //@ measure
  }
  return best;                                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Cuts at the three quarter marks',
      js: `
function smallestGap(hours) {
  const n = hours.length, total = [0];
  for (let i = 0; i < n; i++) total.push(total[i] + hours[i]);
  const cuts = [0];
  for (let k = 1; k <= 3; k++) {
    let cut = cuts[k - 1] + 1;
    const off = (i) => Math.abs(4 * total[i] - k * total[n]);
    while (cut + 1 <= n - 4 + k && off(cut + 1) < off(cut)) cut++;
    cuts.push(cut);
  }
  cuts.push(n);
  const teams = [1, 2, 3, 4].map((k) => total[cuts[k]] - total[cuts[k - 1]]);
  return Math.max(...teams) - Math.min(...teams);
}
`,
    },
    {
      name: 'Cuts the street in half first',
      js: `
function smallestGap(hours) {
  const n = hours.length, total = [0];
  for (let i = 0; i < n; i++) total.push(total[i] + hours[i]);
  const halve = (start, end, low, high) => {
    let cut = low;
    const off = (i) => Math.abs(2 * total[i] - total[start] - total[end]);
    while (cut + 1 <= high && off(cut + 1) < off(cut)) cut++;
    return cut;
  };
  const middle = halve(0, n, 2, n - 2);
  const left = halve(0, middle, 1, middle - 1), right = halve(middle, n, middle + 1, n - 1);
  const teams = [total[left], total[middle] - total[left], total[right] - total[middle], total[n] - total[right]];
  return Math.max(...teams) - Math.min(...teams);
}
`,
    },
    {
      name: 'Stops only behind the half',
      js: `
function smallestGap(hours) {
  const n = hours.length, total = [0];
  for (let i = 0; i < n; i++) total.push(total[i] + hours[i]);
  let left = 1, right = 3, best = Infinity;
  for (let middle = 2; middle < n - 1; middle++) {
    while (left + 1 < middle && 2 * total[left] < total[middle]) left++;
    right = Math.max(right, middle + 1);
    while (right + 1 < n && 2 * total[right] < total[middle] + total[n]) right++;
    const a = total[left], b = total[middle] - a, c = total[right] - total[middle], d = total[n] - total[right];
    best = Math.min(best, Math.max(a, b, c, d) - Math.min(a, b, c, d));
  }
  return best;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function smallestGap(hours) {
  const n = hours.length, total = [0];
  for (let i = 0; i < n; i++) total.push((total[i] + hours[i]) | 0);
  const uneven = (start, cut, end) => Math.abs((2 * total[cut] - total[start] - total[end]) | 0);
  let left = 1, right = 3, best = Infinity;
  for (let middle = 2; middle < n - 1; middle++) {
    while (left + 1 < middle && uneven(0, left + 1, middle) < uneven(0, left, middle)) left++;
    right = Math.max(right, middle + 1);
    while (right + 1 < n && uneven(middle, right + 1, n) < uneven(middle, right, n)) right++;
    const a = total[left], b = (total[middle] - a) | 0;
    const c = (total[right] - total[middle]) | 0, d = (total[n] - total[right]) | 0;
    best = Math.min(best, Math.max(a, b, c, d) - Math.min(a, b, c, d));
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Aiming at a quarter of everything', text: 'A quarter would be ideal, but it may be out of reach. If one section is larger than that, the others have to be even among themselves. Cut each side by its own half.', wrong: 'Cuts at the three quarter marks', shows: { hours: [2, 4, 6, 5, 1] } },
    { title: 'Trusting one middle cut', text: 'The most even cut of the whole street need not be the middle cut of the best answer. What counts is how well the two sides can be cut afterwards, so every middle cut needs a try.', wrong: 'Cuts the street in half first', shows: { hours: [2, 5, 7, 3, 3] } },
    { title: 'Stopping one section too late', text: 'The first place where the left part reaches the half can lie far behind it. Compare it with the place before, or look one section ahead before you move.', wrong: 'Stops only behind the half', shows: { hours: [7, 7, 5, 6, 2] } },
    { title: 'Running sums that overflow', text: 'Three sections of 1,000,000,000 hours are too much for an int. Once a running sum is wrong, the comparison of two parts goes wrong as well. Use 64 bits for all sums.' },
  ],
  questions: [
    { q: 'Is it the same to make the largest piece as small as possible?', a: 'No. For 1, 6, 3, 3, 3 the largest piece can be kept at 6, with 1, 6, 3 and 6 hours and a difference of 5. The pieces 7, 3, 3 and 3 have a larger maximum, but differ by only 4.' },
    { q: 'Why is the cut that halves a side best for all four pieces?', a: 'The side has a fixed sum for two teams. Making its parts more even lowers the larger and raises the smaller one. The maximum of all four cannot grow by that, and the minimum cannot fall.' },
    { q: 'What if a section can take 0 hours?', a: 'Then two neighbouring places can be equally even although a better one comes later. Let the cut move on when the next place is not worse, so with `<=` in place of `<`.' },
    { q: 'Does this work for five pieces?', a: 'Not in this form. With four pieces the middle cut leaves two sides with one cut each. With five there is a piece in the middle whose both ends are free, and one pass is no longer enough.' },
  ],
  related: ['place-where-both-sides-are-equal', 'split-a-list-so-the-largest-part-is-small', 'sum-of-a-range-many-questions'],
}
