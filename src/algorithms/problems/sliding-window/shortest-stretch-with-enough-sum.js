const span = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const total = (xs) => xs.reduce((a, b) => a + b, 0)
const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`

export default {
  rank: 129,
  title: 'Shortest stretch with a sum of at least s',
  also: ['minimum size subarray sum', 'smallest subarray with given sum'],
  level: 'medium',
  sections: ['arrays'],
  tags: ['sliding window', 'prefix sums', 'binary search'],
  topics: ['arrays', 'searching'],
  about: 'All numbers are positive. Find out how few neighbours are enough to reach a given sum.',

  task: [
    'A rain barrel stands in the garden. `litres` says how much it would catch on each day, always at least 1. You may put it up on any morning and take it in on any later evening.',
    'What is the smallest number of days in a row that brings `goal` litres or more? Return this number, or 0 if even all days together are not enough.',
  ],
  call: {
    name: 'fewestDays',
    takes: {
      litres: { type: 'int[]', label: 'Litres per day', min: 1, max: 10000, least: 1, upTo: 100000, most: 10 },
      goal: { type: 'int', label: 'Goal', min: 1, max: 1000000000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { litres: [2, 6, 1, 3, 4, 5, 2], goal: 11 }, out: 3, why: 'The days 3 to 5 bring 3 + 4 + 5 = 12. Two neighbouring days never bring more than 9. The best two, 6 and 5, are not neighbours.' },
    { in: { litres: [5, 8, 3], goal: 7 }, out: 1, why: 'The day with 8 litres is enough by itself. The goal need not be met exactly.' },
    { in: { litres: [1, 2, 3], goal: 10 }, out: 0, why: 'All three days together bring only 6.' },
  ],
  limits: [
    { is: '1 to 100,000 days', so: 'Every start with every end makes 5 billion stretches, so most of them must be ruled out unseen.' },
    { is: 'Each day between 1 and 10,000 litres', so: 'No day brings nothing or less. So a longer stretch always has a larger sum, and that is what the fast ways live on.' },
    { is: 'A goal between 1 and 1,000,000,000', so: 'All days together bring a billion at most, so sums and goal fit into 32 bits.' },
  ],
  hints: [
    'Begin on some day and add up until the goal is reached. Is there any reason to go on from there?',
    'Now begin one day later. You know the sum already, except for the day that is gone. And the end cannot lie further left than before.',
    'So both ends only ever move to the right. Take days off on the left as long as the sum is still large enough, and measure each time.',
  ],
  asks: {
    views: { litres: { type: 'row', label: 'litres' } },
    *steps({ litres, goal }) {
      const draw = (say, tone = {}, piece) => ({ say, vars: { goal }, litres: { cells: litres, tone, span: piece ? { days: piece } : {} } })
      yield draw('Seven days with the rain of each. The barrel should catch at least 11 litres.')
      yield draw('The first four days bring 2 + 6 + 1 + 3 = 12. That is enough, but it takes four days.', { pair: [0, 1, 2, 3] }, [0, 3])
      yield draw('6 and 5 would make 11 with only two days. But they are not neighbours, so that does not count.', { bad: [1, 5] })
      yield draw('4 and 5 are neighbours, but 9 litres are not enough.', { bad: [4, 5] }, [4, 5])
      yield draw('3 + 4 + 5 = 12 is enough, and it takes three days. Two days are never enough, so the answer is 3.', { good: [3, 4, 5] }, [3, 5])
    },
  },
  cases: [
    { name: 'One day is enough', in: { litres: [4], goal: 4 } },
    { name: 'One day is not enough', in: { litres: [4], goal: 5 } },
    { name: 'All days are needed', in: { litres: [3, 1, 2], goal: 6 } },
    { name: 'The smallest goal', in: { litres: [2, 1, 3], goal: 1 } },
    { name: 'A wet day after many dry ones', in: { litres: [1, 1, 1, 1, 1, 20], goal: 20 } },
    { name: 'Two wet days far apart', in: { litres: [8, 1, 1, 1, 8], goal: 15 } },
    { name: 'The best days come first', in: { litres: [9, 9, 1, 1, 1, 9], goal: 17 } },
    { name: 'The goal is never met exactly', in: { litres: [4, 4, 4, 4], goal: 10 } },
    { name: 'Largest values', in: { litres: [10000, 1, 10000], goal: 1000000000 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 10)) {
    const litres = r.ints(n, 1, n > 10 ? 10000 : r.pick([4, 9, 20])), sum = total(litres)
    return { litres, goal: n > 10 ? 500 * n : r.int(1, Math.ceil(sum * 1.15)) }
  },
  worst: (n) => ({ litres: Array(n).fill(1), goal: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'from-each-day',
      name: 'Add up from each day on',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each start adds up days until the goal is reached. If the goal is high, that takes nearly all days that are left.',
      idea: ['Put the barrel up on the first day and add the litres of the following days until the goal is reached. Note how many days that took.', 'Do the same for every other first day and keep the smallest number.'],
      right: 'For one fixed first day, the first evening on which the goal is reached gives the shortest stretch. Going on only makes it longer. The best stretch begins on some day, and that day is tried.',
      use: 'For short lists. Unlike the two others, it still works when some of the numbers are negative.',
      views: { litres: { type: 'row', label: 'litres' } },
      *steps({ litres, goal }) {
        const n = litres.length
        let best = 0
        for (let start = 0; start < n; start++) {
          let sum = 0, end = start
          while (end < n && sum < goal) sum += litres[end++]
          const took = end - start, enough = sum >= goal, more = enough && (!best || took < best)
          if (more) best = took
          yield { at: enough ? ['add', 'reach', ...(more ? ['best'] : [])] : 'add', say: enough ? `From day ${start} on, ${took === 1 ? `the ${litres[start]} of that day alone ${litres[start] === goal ? 'reach' : 'pass'} the goal` : `${took > 6 ? `${took} days` : litres.slice(start, end).join(' + ')} make ${sum}`}. ${days(took)}${more ? ', the fewest so far.' : `. The best stays ${best}.`}` : `From day ${start} to the end there are only ${sum} litres. The goal of ${goal} is not reached.`, vars: { goal, start, sum, best }, litres: { cells: litres, at: { start }, span: { days: [start, end - 1] }, tone: { gone: span(0, start), [enough ? (more ? 'good' : 'pair') : 'bad']: span(start, end) } } }
        }
        yield { at: 'end', say: best ? `Every first day is tried. The fewest days are ${best}.` : 'No first day leads to the goal. The answer is 0.', vars: { best }, litres: { cells: litres } }
        return best
      },
      code: {
        python: `
def fewest_days(litres, goal):
    best = 0
    for start in range(len(litres)):
        total = 0
        for end in range(start, len(litres)):
            total += litres[end]                      #@ add
            if total >= goal:                         #@ reach
                took = end - start + 1                #@ reach
                if best == 0 or took < best:          #@ reach
                    best = took                       #@ best
                break                                 #@ reach
    return best                                       #@ end
`,
        js: `
function fewestDays(litres, goal) {
  let best = 0;
  for (let start = 0; start < litres.length; start++) {
    let sum = 0;
    for (let end = start; end < litres.length; end++) {
      sum += litres[end];                             //@ add
      if (sum >= goal) {                              //@ reach
        const took = end - start + 1;                 //@ reach
        if (best === 0 || took < best) best = took;   //@ reach best
        break;                                        //@ reach
      }
    }
  }
  return best;                                        //@ end
}
`,
        java: `
class Solution {
  static int fewestDays(int[] litres, int goal) {
    int best = 0;
    for (int start = 0; start < litres.length; start++) {
      int sum = 0;
      for (int end = start; end < litres.length; end++) {
        sum += litres[end];                           //@ add
        if (sum >= goal) {                            //@ reach
          int took = end - start + 1;                 //@ reach
          if (best == 0 || took < best) best = took;  //@ reach best
          break;                                      //@ reach
        }
      }
    }
    return best;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestDays(const vector<int>& litres, int goal) {
  int best = 0, n = litres.size();
  for (int start = 0; start < n; start++) {
    int sum = 0;
    for (int end = start; end < n; end++) {
      sum += litres[end];                             //@ add
      if (sum >= goal) {                              //@ reach
        int took = end - start + 1;                   //@ reach
        if (best == 0 || took < best) best = took;    //@ reach best
        break;                                        //@ reach
      }
    }
  }
  return best;                                        //@ end
}
`,
      },
    },
    {
      id: 'halve-the-meter',
      name: 'Read a meter, find the end by halving',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The meter readings take one walk and n + 1 entries. Then each first day needs one binary search of about log n looks.',
      idea: [
        'Think of a water meter that is read every morning. It shows all the rain since the first day. A stretch brings enough if the reading at its end is at least the reading at its beginning plus `goal`.',
        'The readings only go up, so they are sorted. For each first day, find the earliest reading that is large enough by halving.',
      ],
      right: 'The difference between two readings is exactly the rain between them. Because every day brings at least 1 litre, the readings rise from day to day. So if one of them is too small, all earlier ones are too, and half of them can be left out at each look.',
      use: 'When each question also names the first day. The readings stay, and such a question costs a single search of about log n looks. For many goals over all days, the next way is faster. Python (`bisect_left`) and C++ (`lower_bound`) have this search ready-made.',
      views: { litres: { type: 'row', label: 'litres' }, meter: { type: 'row', label: 'meter reading each morning' } },
      *steps({ litres, goal }) {
        const n = litres.length, meter = [0]
        for (const x of litres) meter.push(meter.at(-1) + x)
        let best = 0
        yield { at: 'read', say: `Write down the meter: 0 on the first morning, ${meter[1]} on the next, and ${meter[n]} when all days are over.`, vars: { goal }, litres: { cells: litres }, meter: { cells: meter, tone: { good: [n] } } }
        for (let start = 0; start < n; start++) {
          const need = meter[start] + goal
          if (meter[n] < need) {
            yield { at: 'stop', say: `From day ${start} on, the meter would have to reach ${need}. It ends at ${meter[n]}, so no later start can work either.`, vars: { goal, start, need, best }, litres: { cells: litres, tone: { bad: span(start, n) } }, meter: { cells: meter, at: { start }, tone: { bad: [n], now: [start] } } }
            break
          }
          let lo = start + 1, hi = n
          yield { at: 'need', say: `Begin on day ${start}, when the meter shows ${meter[start]}. It has to rise to ${need}. Find the first reading that is at least that.`, vars: { goal, start, need, lo, hi, best }, litres: { cells: litres, at: { start }, tone: { now: [start] } }, meter: { cells: meter, at: { start }, span: { search: [lo, hi] }, tone: { now: [start] } } }
          while (lo < hi) {
            const mid = (lo + hi) >> 1, ok = meter[mid] >= need
            yield { at: ['look', ok ? 'left' : 'right'], say: ok ? `The middle reading, ${meter[mid]}, is enough. An earlier one may be too, so keep it and look to its left.` : `The middle reading, ${meter[mid]}, is not enough. Go on to the right of it.`, vars: { goal, start, need, lo, mid, hi, best }, meter: { cells: meter, at: { start, mid }, span: { search: [lo, hi] }, tone: { now: [start], [ok ? 'good' : 'bad']: [mid] } } }
            if (ok) hi = mid
            else lo = mid + 1
          }
          const took = lo - start, more = !best || took < best
          if (more) best = took
          yield { at: more ? ['keep', 'best'] : 'keep', say: `${meter[lo]} is the first one that is enough. From day ${start} it takes ${days(took)}${more ? ', the fewest so far.' : `. The best stays ${best}.`}`, vars: { goal, start, need, best }, litres: { cells: litres, span: { days: [start, lo - 1] }, tone: { [more ? 'good' : 'pair']: span(start, lo) } }, meter: { cells: meter, at: { start }, tone: { now: [start], good: [lo] } } }
        }
        yield { at: 'end', say: best ? `The fewest days are ${best}.` : 'No stretch reaches the goal. The answer is 0.', vars: { best }, litres: { cells: litres }, meter: { cells: meter } }
        return best
      },
      code: {
        python: `
def fewest_days(litres, goal):
    meter = [0]                                   #@ read
    for x in litres:                              #@ read
        meter.append(meter[-1] + x)               #@ read
    n, best = len(litres), 0
    for start in range(n):
        need = meter[start] + goal                #@ need
        if meter[n] < need:                       #@ stop
            break                                 #@ stop
        lo, hi = start + 1, n                     #@ need
        while lo < hi:
            mid = (lo + hi) // 2                  #@ look
            if meter[mid] >= need:                #@ left
                hi = mid                          #@ left
            else:
                lo = mid + 1                      #@ right
        if best == 0 or lo - start < best:        #@ keep
            best = lo - start                     #@ best
    return best                                   #@ end
`,
        js: `
function fewestDays(litres, goal) {
  const meter = [0], n = litres.length;           //@ read
  for (const x of litres) meter.push(meter.at(-1) + x);   //@ read
  let best = 0;
  for (let start = 0; start < n; start++) {
    const need = meter[start] + goal;             //@ need
    if (meter[n] < need) break;                   //@ stop
    let lo = start + 1, hi = n;                   //@ need
    while (lo < hi) {
      const mid = (lo + hi) >> 1;                 //@ look
      if (meter[mid] >= need) hi = mid;           //@ left
      else lo = mid + 1;                          //@ right
    }
    if (best === 0 || lo - start < best) best = lo - start;   //@ keep best
  }
  return best;                                    //@ end
}
`,
        java: `
class Solution {
  static int fewestDays(int[] litres, int goal) {
    int n = litres.length, best = 0;
    int[] meter = new int[n + 1];                                      //@ read
    for (int i = 0; i < n; i++) meter[i + 1] = meter[i] + litres[i];   //@ read
    for (int start = 0; start < n; start++) {
      int need = meter[start] + goal;                                  //@ need
      if (meter[n] < need) break;                                      //@ stop
      int lo = start + 1, hi = n;                                      //@ need
      while (lo < hi) {
        int mid = (lo + hi) / 2;                                       //@ look
        if (meter[mid] >= need) hi = mid;                              //@ left
        else lo = mid + 1;                                             //@ right
      }
      if (best == 0 || lo - start < best) best = lo - start;           //@ keep best
    }
    return best;                                                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestDays(const vector<int>& litres, int goal) {
  vector<int> meter = {0};                                             //@ read
  for (int x : litres) meter.push_back(meter.back() + x);              //@ read
  int n = litres.size(), best = 0;
  for (int start = 0; start < n; start++) {
    int need = meter[start] + goal;                                    //@ need
    if (meter[n] < need) break;                                        //@ stop
    int lo = start + 1, hi = n;                                        //@ need
    while (lo < hi) {
      int mid = (lo + hi) / 2;                                         //@ look
      if (meter[mid] >= need) hi = mid;                                //@ left
      else lo = mid + 1;                                               //@ right
    }
    if (best == 0 || lo - start < best) best = lo - start;             //@ keep best
  }
  return best;                                                         //@ end
}
`,
      },
    },
    {
      id: 'pull-the-left-end',
      name: 'Pull the left end after the right one',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every day is added once and taken off at most once, so there are at most 2n changes of the sum.',
      idea: [
        'Let the barrel stand and add day after day. As soon as the sum reaches the goal, note the number of days.',
        'Then ask whether the first day was needed at all: take it off and look again. As long as the sum is still enough, the stretch has become shorter. When it is not, go on adding on the right.',
      ],
      right: 'When a day is taken off on the left, the stretch from it to the present end has just been measured. Any longer stretch from that day would only be worse, so the day is finished. And a stretch that is not enough yet cannot become enough by losing days, so there is no need to look at its shorter parts.',
      use: 'The one to write, if all numbers are positive. With zeros it still works, with negative numbers it does not.',
      views: { litres: { type: 'row', label: 'litres' } },
      *steps({ litres, goal }) {
        let left = 0, sum = 0, best = 0
        const draw = (at, say, right, tone, from = left) => ({ at, say, vars: { goal, left, right, sum, best }, litres: { cells: litres, at: { left: Math.min(left, litres.length - 1), right }, span: { days: [from, right] }, tone: { gone: span(0, from), ...tone } } })
        yield { at: 'start', say: `The barrel is empty. ${goal} ${goal === 1 ? 'litre is' : 'litres are'} wanted.`, vars: { goal, left, sum, best }, litres: { cells: litres } }
        for (let right = 0; right < litres.length; right++) {
          sum += litres[right]
          yield draw('add', `Day ${right} brings ${litres[right]}. The sum is ${sum}, ${sum >= goal ? 'and that is enough.' : `${goal - sum} too little.`}`, right, { [sum >= goal ? 'pair' : 'now']: sum >= goal ? span(left, right + 1) : [right] })
          while (sum >= goal) {
            const took = right - left + 1, more = !best || took < best
            if (more) best = took
            yield draw(more ? ['keep', 'best'] : 'keep', `${sum} litres in ${days(took)}${more ? ', the fewest so far.' : `. The best stays ${best}.`} Is day ${left} needed?`, right, { [more ? 'good' : 'pair']: span(left, right + 1) })
            const x = litres[left]
            sum -= x
            left++
            yield draw('drop', sum >= goal ? `Without its ${x} there are ${sum}, still enough. So it was not needed.` : `Without its ${x} there are only ${sum}. So the right end has to go on.`, right, { bad: [left - 1] })
          }
        }
        yield { at: 'end', say: best ? `The last day was added. The fewest days are ${best}.` : `The last day was added and the sum never reached ${goal}. The answer is 0.`, vars: { best }, litres: { cells: litres } }
        return best
      },
      code: {
        python: `
def fewest_days(litres, goal):
    left = total = best = 0                          #@ start
    for right, amount in enumerate(litres):
        total += amount                              #@ add
        while total >= goal:
            took = right - left + 1                  #@ keep
            if best == 0 or took < best:             #@ keep
                best = took                          #@ best
            total -= litres[left]                    #@ drop
            left += 1                                #@ drop
    return best                                      #@ end
`,
        js: `
function fewestDays(litres, goal) {
  let left = 0, sum = 0, best = 0;                   //@ start
  for (let right = 0; right < litres.length; right++) {
    sum += litres[right];                            //@ add
    while (sum >= goal) {
      const took = right - left + 1;                 //@ keep
      if (best === 0 || took < best) best = took;    //@ keep best
      sum -= litres[left];                           //@ drop
      left++;                                        //@ drop
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int fewestDays(int[] litres, int goal) {
    int left = 0, sum = 0, best = 0;                 //@ start
    for (int right = 0; right < litres.length; right++) {
      sum += litres[right];                          //@ add
      while (sum >= goal) {
        int took = right - left + 1;                 //@ keep
        if (best == 0 || took < best) best = took;   //@ keep best
        sum -= litres[left];                         //@ drop
        left++;                                      //@ drop
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestDays(const vector<int>& litres, int goal) {
  int left = 0, sum = 0, best = 0;                   //@ start
  for (int right = 0; right < (int)litres.size(); right++) {
    sum += litres[right];                            //@ add
    while (sum >= goal) {
      int took = right - left + 1;                   //@ keep
      if (best == 0 || took < best) best = took;     //@ keep best
      sum -= litres[left];                           //@ drop
      left++;                                        //@ drop
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the wettest days from anywhere',
      js: `
function fewestDays(litres, goal) {
  const order = [...litres].sort((a, b) => b - a);
  let sum = 0;
  for (let i = 0; i < order.length; i++) {
    sum += order[i];
    if (sum >= goal) return i + 1;
  }
  return 0;
}
`,
    },
    {
      name: 'Wants the goal to be met exactly',
      js: `
function fewestDays(litres, goal) {
  let left = 0, sum = 0, best = 0;
  for (let right = 0; right < litres.length; right++) {
    sum += litres[right];
    while (sum > goal) sum -= litres[left++];
    if (sum === goal && (!best || right - left + 1 < best)) best = right - left + 1;
  }
  return best;
}
`,
    },
    {
      name: 'Takes off one day at most before it goes on',
      js: `
function fewestDays(litres, goal) {
  let left = 0, sum = 0, best = 0;
  for (let right = 0; right < litres.length; right++) {
    sum += litres[right];
    if (sum >= goal) {
      if (!best || right - left + 1 < best) best = right - left + 1;
      sum -= litres[left++];
    }
  }
  return best;
}
`,
    },
    {
      name: 'Returns all days when the goal is never reached',
      js: `
function fewestDays(litres, goal) {
  let left = 0, sum = 0, best = litres.length;
  for (let right = 0; right < litres.length; right++) {
    sum += litres[right];
    while (sum >= goal) {
      best = Math.min(best, right - left + 1);
      sum -= litres[left++];
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Choosing the best days', text: 'The days have to be neighbours. Sorting them by size answers another question and gives a number that is often too small.', wrong: 'Adds the wettest days from anywhere', shows: { litres: [6, 1, 6], goal: 12 } },
    { title: 'Shrinking with if and not with while', text: 'One very wet day can make several earlier days useless at once. Take days off until the sum is too small, not only one.', wrong: 'Takes off one day at most before it goes on', shows: { litres: [1, 1, 1, 9], goal: 9 } },
    { title: 'Waiting for the exact sum', text: 'The task says at least. With whole days the goal is often jumped over, and then a search for the exact sum finds nothing or something too long.', wrong: 'Wants the goal to be met exactly', shows: { litres: [4, 4], goal: 5 } },
    { title: 'Forgetting the hopeless case', text: 'Whoever starts with the length of the list as the best value cannot tell “all days are needed” from “all days are not enough”. Use a value that cannot be an answer, such as 0.', wrong: 'Returns all days when the goal is never reached', shows: { litres: [2, 2], goal: 5 } },
  ],
  questions: [
    { q: 'Why do all numbers have to be positive?', a: 'Because then a longer stretch always has a larger sum. If a day could bring less than nothing, taking it off would raise the sum, and a stretch that is too small could become enough by getting shorter. Then the window skips answers.' },
    { q: 'What do I do with negative numbers?', a: 'Keep the running totals and a queue of possible starts whose totals rise. A later start with a smaller or equal total makes earlier ones useless, and starts that have reached the goal can leave at the front. That takes O(n) as well.' },
    { q: 'Why does the binary search look for the first reading that is enough?', a: 'Because the first one gives the shortest stretch for this start. Any later reading is enough too, but costs more days. So on a hit you do not stop, you keep it and go on in the earlier half.' },
    { q: 'How does this differ from the longest stretch with a sum of at most s?', a: 'For the longest one you shrink when the sum is too large and measure afterwards. For the shortest one you shrink while the sum is large enough and measure before each step.' },
  ],
  related: ['smallest-window-with-all-letters', 'largest-sum-of-k-neighbours'],
}
