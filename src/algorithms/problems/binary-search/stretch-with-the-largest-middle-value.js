const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const shownDays = (from, to) => (from === to ? `day ${from}` : `days ${from} to ${to}`)
const middleOf = (sorted) => sorted[(sorted.length - 1) >> 1]
const byChance = (r, n) => r.ints(n, -10000, 10000)
// for an even k: k / 2 warm days, k − 1 cold ones, k / 2 warm ones, then k + 1 cold ones, and again.
// Only a stay of 2k − 1 days has more warm days than cold ones
const inBlocks = (r, n, k) => range(0, n).map((i) => { const d = i % (3 * k); return d < k >> 1 || (d >= (k >> 1) + k - 1 && d < 2 * k - 1) ? r.int(5000, 10000) : r.int(-10000, -5000) })

// the days as a table: temperature, mark and sum. The sum stands under the day after which it holds
function table(days, sums, tone = {}) {
  const n = days.length, marks = sums ? range(0, n).map((i) => (sums[i + 1] > sums[i] ? '+1' : '−1')) : []
  const sign = (x) => `${x}`.replace('-', '−')
  return {
    rows: [['', ...days.map(sign)], ...(sums ? [['', ...marks], sums.map(sign)] : [['', ...days.map(() => '')], ['', ...days.map(() => '')]])],
    top: ['', ...range(1, n + 1)], left: ['noon', 'mark', 'sum'],
    tone: { gone: [[0, 0], [1, 0], ...(sums ? [] : [[2, 0]])], ...tone },
  }
}
// the days alone, counted from 1, with a tone for some of them
const week = (noons, tone = {}) => ({ rows: [noons], top: range(1, noons.length + 1), tone: Object.fromEntries(Object.entries(tone).map(([t, at]) => [t, at.map((i) => [0, i])])) })
const sumsOf = (days, guess) => days.reduce((s, x) => [...s, s.at(-1) + (x >= guess ? 1 : -1)], [0])

export default {
  rank: 8020,
  title: 'Stretch with the largest middle value',
  known: ['median of a subarray', 'binary search on the answer'],
  also: ['maximum median subarray', 'largest median of a subarray of length at least k', 'plus one minus one trick'],
  level: 'hard',
  sections: ['arrays', 'sorting'],
  parts: { 'binary-search': 'smallest-and-largest' },
  tags: ['binary search', 'prefix sums'],
  topics: ['searching', 'arrays'],
  about: 'Find the days at the lake whose middle temperature is highest. At least k days in a row, and single hot or cold days must not count too much.',

  task: [
    'At a mountain lake the temperature is measured every noon. `noons` lists the values day by day, in hundredths of a degree, and they can be below zero.',
    'You want to stay there for at least `k` days in a row. To judge a stay, put its temperatures in order and take the one in the middle, so that a single very hot or cold day does no harm. If the number of days is even, there are two in the middle. Then the lower one counts.',
    'Return the highest middle temperature that a stay of `k` days or longer can have.',
  ],
  call: {
    name: 'warmestStay',
    takes: {
      noons: { type: 'int[]', label: 'Temperatures at noon', min: -10000, max: 10000, least: 1, upTo: 100000, most: 8 },
      k: { type: 'int', label: 'Shortest stay, in days', min: 1, max: 100000, most: 8 },
    },
    gives: 'int',
    valid: ({ noons, k }) => (k > noons.length ? 'The shortest stay is longer than the list of days.' : undefined),
  },
  examples: [
    { in: { noons: [20, 15, 13, 25, 29, 11, 17], k: 4 }, out: 20, why: 'The first five days in order are 13, 15, 20, 25, 29, with 20 in the middle. All stays of four days are worse: 15, 15, 13 and 17.' },
    { in: { noons: [14, 3, 9, 12], k: 4 }, out: 9, why: 'Only the whole list is long enough. In order it is 3, 9, 12, 14. The two in the middle are 9 and 12, and the lower one counts.' },
    { in: { noons: [-9, -3, -7, -5, -8], k: 2 }, out: -5, why: 'The stay from the second to the fourth day has -7, -5, -3. Any two days in a row have a -7 or something colder as the lower one.' },
  ],
  limits: [
    { is: '1 to 100,000 days', so: 'There are up to 5 billion stays. Not each of them can be looked at, and much less put in order.' },
    { is: 'Temperatures from -10,000 to 10,000', so: 'Many days can have the same value. And a search that begins at 0 misses a cold lake.' },
  ],
  hints: [
    'Do not ask for the best middle temperature, ask whether there is a stay whose middle one is at least 17. What has to be true for the days of such a stay?',
    'More than half of its days must have 17 or more. Give these days a +1 and all others a −1. What is the sum of a good stay?',
    'With sums from the beginning a stay is the difference of two of them. For each last day only the smallest earlier sum matters that lies at least k days back.',
  ],
  asks: {
    views: { days: { type: 'grid', label: 'noons, the days counted from 1' }, sorted: { type: 'row', label: 'the same days in order' } },
    *steps({ noons }) {
      const order = (a, b) => noons.slice(a, b).sort((x, y) => x - y)
      yield { say: 'Seven days, and a stay has to be four days or longer.', days: week(noons), sorted: { cells: [] } }
      yield { say: 'The last four days: in order 11, 17, 25 and 29. Two are in the middle, and the lower one counts: 17.', days: week(noons, { now: [3, 4, 5, 6] }), sorted: { cells: order(3, 7), tone: { good: [1], gone: [2] } } }
      yield { say: 'Days 4 and 5 are the two hottest, but two days are not enough.', days: week(noons, { bad: [3, 4] }), sorted: { cells: [] } }
      yield { say: 'The first five days: 13, 15, 20, 25, 29. With an odd number there is one in the middle, the 20.', days: week(noons, { now: [0, 1, 2, 3, 4] }), sorted: { cells: order(0, 5), tone: { good: [2] } } }
      yield { say: 'No other stay of four days or more has a higher one. So the answer is 20.', days: week(noons, { good: [0, 1, 2, 3, 4] }), sorted: { cells: order(0, 5), tone: { good: [2] } } }
    },
  },
  hidden: [
    { name: 'A single day', in: { noons: [-50], k: 1 }, breaks: 'Beginning with 0 as the best so far. The only stay has -50.' },
    { name: 'All days needed', in: { noons: [26, 11, 18, 24, 15, 30], k: 6 }, breaks: 'Taking the higher one of the two in the middle. They are 18 and 24, and 18 counts.', catches: ['Takes the higher one of two middle days', 'Needs one day more than k'] },
    { name: 'Two warm days at the beginning', in: { noons: [30, 28, 5, 6, 27, 4], k: 2 }, breaks: 'Forgetting the sum 0 before the first day. The best stay begins right there.', catches: ['Never begins on the first day', 'Takes the higher one of two middle days'] },
    { name: 'Three are better than two', in: { noons: [7, 1, 6, 2], k: 2 }, breaks: 'Looking at stays of exactly k days. With two days the lower one counts, and next to each warm day there is a cold one.', catches: ['Looks at stays of exactly k days', 'Never begins on the first day'] },
    { name: 'One hot day', in: { noons: [1, 2, 30, 3, 1], k: 3 }, breaks: 'Forgetting how long a stay has to be. One day alone has the best middle value, but it is too short.', catches: ['Forgets the shortest stay', 'Needs one day more than k'] },
    { name: 'Exactly k days', in: { noons: [4, 9, 26, 25, 24, 6, 3], k: 3 }, breaks: 'Going one day too far back. The three warm days are enough, and each further day is cold.', catches: ['Needs one day more than k', 'Forgets the shortest stay'] },
    { name: 'All days alike', in: { noons: [8, 8, 8, 8], k: 2 }, breaks: 'Counting only days that are warmer than the guess, and not those that are just as warm.' },
    { name: 'Warm days on both sides of a cold spell', in: { noons: [3, 16, 18, 5, 1, 7, 20, 17, 2], k: 4 }, breaks: 'Stopping at k + 1 days. Only the seven days from the first warm one to the last have more warm than cold ones.', catches: ['Looks at stays of k and k + 1 days', 'Looks at stays of exactly k days'] },
    { name: 'Coldest and hottest', in: { noons: [-10000, 10000, -10000, 10000, 10000, -10000], k: 3 }, breaks: 'A search that leaves out the lowest or the highest value. Both occur here.' },
    { name: 'Six hundred days with cold spells', size: 600, make: (r, n) => { const k = Math.min(40, (n >> 2) * 2); return { noons: inBlocks(r, n, k), k } }, breaks: 'Stopping at a few days more than k. With k = 40 the best stay has 79 days, 40 of them warm.', catches: ['Looks at stays of k and k + 1 days'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ noons: byChance(r, n), k: Math.max(1, n >> 2) }), breaks: 'Putting every stay in order. There are billions of them, and the shortest has 25,000 days.', catches: ['every-stay', 'Forgets the shortest stay'] },
    { name: 'Largest size, short stays', size: 100000, make: (r, n) => ({ noons: byChance(r, n), k: 5 }), breaks: 'Letting each stay grow to the last day. With at least five days that still makes almost 5 billion stays.', catches: ['every-stay'] },
    { name: 'Largest size, warm and cold in turn', size: 100000, make: (r, n) => ({ noons: range(0, n).map((i) => (i % 2 ? r.int(-10000, -5000) : r.int(5000, 10000))), k: 1000 > n >> 1 ? n >> 1 : 1000 }), breaks: 'Looking at stays of exactly k days. With 1,000 days half of them are cold, with 1,001 the warm ones win.', catches: ['every-stay', 'Looks at stays of exactly k days'] },
    { name: 'Largest size, one long cold spell', size: 100000, make: (r, n) => { const k = (n >> 2) * 2; return { noons: inBlocks(r, n, k), k } }, breaks: 'Leaving out the longest stays that can matter. Here it is one of 99,999 days, with 50,000 warm ones.', catches: ['every-stay', 'Looks at stays of k and k + 1 days'] },
    { name: 'Largest size, colder every day', size: 100000, make: 'worst', want: ({ noons, k }) => noons[k >> 1], breaks: 'Moving every new day past all others. Each one is the coldest so far and belongs at the very front of the list.', catches: ['every-stay', 'Takes the higher one of two middle days'] },
  ],
  random(r, n) {
    if (n > 8) return { noons: byChance(r, n), k: r.int(1, n) }
    const days = n ?? r.int(1, 8), top = r.pick([3, 9, 30])
    return { noons: r.ints(days, r.pick([0, -top]), top), k: r.int(1, days) }
  },
  worst(n) { return { noons: range(0, n).map((i) => 10000 - Math.floor((i * 20000) / n)), k: Math.max(1, n >> 3) } },

  approaches: [
    {
      id: 'every-stay',
      name: 'Keep the days of every stay in order',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are about n²/2 stays. To put one more day in its place up to n values have to move. With 100,000 days even one value per stay would be 5 billion.',
      idea: [
        'Choose the first day and let the stay grow by one day at a time. Keep its temperatures in a sorted list, and put each new one where it belongs.',
        'As soon as the stay has `k` days, look at the middle of the list. With an even number take the lower one of the two.',
      ],
      right: 'Every stay has a first and a last day, and all pairs of them are tried. The list is always in order, so its middle is the middle temperature of just these days.',
      use: 'For a few hundred days, and to check a quicker way.',
      views: { days: { type: 'grid', label: 'noons, the days counted from 1' }, sorted: { type: 'row', label: 'days of the stay, in order' } },
      *steps({ noons, k }) {
        const n = noons.length
        let best = null, stay = null
        yield { at: 'begin', say: `Try every first day, and let the stay grow from there. It counts from ${k === 1 ? 'one day' : `${k} days`} on.`, vars: { k }, days: week(noons), sorted: { cells: [] } }
        for (const first of range(0, n - k + 1)) {
          const sorted = noons.slice(first, first + k - 1).sort((a, b) => a - b)
          for (const last of range(first + k - 1, n)) {
            const place = sorted.filter((x) => x <= noons[last]).length
            sorted.splice(place, 0, noons[last])
            const middle = (sorted.length - 1) >> 1, more = best === null || sorted[middle] > best
            if (more) { best = sorted[middle]; stay = [first, last] }
            yield { at: ['insert', 'middle', ...(more ? ['better'] : [])], say: `${shownDays(first + 1, last + 1).replace('d', 'D')}: the middle one is ${sorted[middle]}. ${more ? (first === 0 && last === k - 1 ? 'That is the best so far.' : 'That is better.') : `Not above ${best}.`}`, vars: { best }, days: week(noons, { pair: range(first, last), now: [last] }), sorted: { cells: [...sorted], at: { middle }, tone: { [more ? 'good' : 'now']: [middle] } } }
          }
        }
        yield { at: 'done', say: `All stays are compared. The best has ${best} in the middle, ${shownDays(stay[0] + 1, stay[1] + 1)}.`, vars: { best }, days: week(noons, { good: range(stay[0], stay[1] + 1) }), sorted: { cells: noons.slice(stay[0], stay[1] + 1).sort((a, b) => a - b), tone: { good: [(stay[1] - stay[0]) >> 1] } } }
        return best
      },
      code: {
        python: `
from bisect import insort

def warmest_stay(noons, k):
    best = min(noons)                                 #@ begin
    for first in range(len(noons) - k + 1):
        days = []
        for last in range(first, len(noons)):
            insort(days, noons[last])                 #@ insert
            if len(days) >= k:
                middle = days[(len(days) - 1) // 2]   #@ middle
                best = max(best, middle)              #@ better
    return best                                       #@ done
`,
        js: `
function warmestStay(noons, k) {
  let best = -Infinity;                               //@ begin
  for (let first = 0; first + k <= noons.length; first++) {
    const days = [];
    for (let last = first; last < noons.length; last++) {
      let place = days.length;
      while (place > 0 && days[place - 1] > noons[last]) days[place] = days[--place];
      days[place] = noons[last];                      //@ insert
      if (days.length >= k) {
        const middle = days[(days.length - 1) >> 1];  //@ middle
        best = Math.max(best, middle);                //@ better
      }
    }
  }
  return best;                                        //@ done
}
`,
        java: `
class Solution {
  static int warmestStay(int[] noons, int k) {
    int best = Integer.MIN_VALUE;                     //@ begin
    for (int first = 0; first + k <= noons.length; first++) {
      int[] days = new int[noons.length - first];
      for (int last = first; last < noons.length; last++) {
        int count = last - first, place = count;
        while (place > 0 && days[place - 1] > noons[last]) days[place] = days[--place];
        days[place] = noons[last];                    //@ insert
        if (count + 1 >= k) {
          int middle = days[count / 2];               //@ middle
          best = Math.max(best, middle);              //@ better
        }
      }
    }
    return best;                                      //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int warmestStay(const vector<int>& noons, int k) {
  int best = INT_MIN, n = noons.size();               //@ begin
  for (int first = 0; first + k <= n; first++) {
    vector<int> days;
    for (int last = first; last < n; last++) {
      days.insert(upper_bound(days.begin(), days.end(), noons[last]), noons[last]);   //@ insert
      if ((int)days.size() >= k) {
        int middle = days[(days.size() - 1) / 2];     //@ middle
        best = max(best, middle);                     //@ better
      }
    }
  }
  return best;                                        //@ done
}
`,
      },
    },
    {
      id: 'warm-days-against-cold',
      name: 'Guess, and let warm days outvote cold ones',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the temperatures takes n log n steps. Then 17 guesses are enough for 100,000 days, and each is one walk through the list.',
      idea: [
        'Guess a temperature. Is there a stay whose middle day has at least that much? It is one in which more than half of the days are that warm. So each warm day gets +1, each other −1, and the sum of the stay must be above 0.',
        'Add the marks up from the beginning. A stay is then a difference: the sum after its last day minus the sum before its first. That is largest for the smallest earlier sum.',
        'Walk along the last days and carry the smallest sum that lies `k` days or more back. If the sum of today is above it, the guess can be reached. Then halve over the sorted temperatures: higher after a yes, lower after a no.',
      ],
      right: 'The middle one, or the lower one of two, is at least the guess exactly when more days are at or above it than below. With an even number a tie is not enough, because then the lower one of the two belongs to the cold days. For every last day the smallest allowed earlier sum gives the best stay that ends there, so no stay is missed. A higher guess can only turn +1 into −1, so after a no all higher guesses fail as well. And the answer is one of the temperatures, since a day in the middle has it.',
      use: 'For middle values over stretches, parts of a tree or paths. As soon as a question about order becomes a sum of +1 and −1, all tools for sums can be used.',
      views: { values: { type: 'row', label: 'values: the temperatures in order' }, days: { type: 'grid', label: 'the days, counted from 1', look: 'table' } },
      *steps({ noons, k }) {
        const n = noons.length, values = [...noons].sort((a, b) => a - b), line = (more = {}) => ({ cells: values, at: { lo, hi }, span: lo < hi ? { open: [lo, hi] } : {}, tone: { gone: [...range(0, lo), ...range(hi + 1, n)] }, ...more })
        let lo = 0, hi = n - 1, reached = null
        yield { at: 'sort', say: 'The answer is one of the temperatures. Put them in order to search among them.', vars: { k, lo, hi }, values: line(), days: table(noons) }
        while (lo < hi) {
          const middle = (lo + hi + 1) >> 1, guess = values[middle], sums = sumsOf(noons, guess), warm = noons.flatMap((x, i) => (x >= guess ? [[0, i + 1], [1, i + 1]] : []))
          yield { at: 'guess', say: `Can the middle day have ${guess} or more? Each day with ${guess} or more gets +1, each other −1. Below are the sums from the beginning.`, vars: { lo, hi, guess }, values: line({ at: { guess: middle }, tone: { ...line().tone, now: [middle] } }), days: table(noons, sums, { kept: warm }) }
          let low = 0, from = 0, found = null
          for (const last of range(k, n + 1)) {
            if (sums[last - k] < low) { low = sums[last - k]; from = last - k }
            const yes = sums[last] > low
            yield { at: ['low', ...(yes ? ['found'] : [])], say: `Last day ${last}: the sum is ${sums[last]}. The smallest one ${k === 1 ? 'before it' : `at least ${k} days back`} is ${low}. ${yes ? `So from day ${from + 1} on warm days win.` : 'That is not above it.'}`.replaceAll(' -', ' −'), vars: { guess, low }, days: table(noons, sums, { kept: yes ? [] : warm, now: [[2, last]], pair: [[2, from]], ...(yes ? { good: range(from + 1, last + 1).flatMap((d) => [[0, d], [1, d]]) } : {}) }) }
            if (yes) { found = [from, last]; break }
          }
          if (found) { lo = middle; reached = found } else hi = middle - 1
          yield { at: found ? 'yes' : ['never', 'no'], say: found ? `${guess} can be reached. ${lo < hi ? 'Is there something higher?' : 'Nothing higher is open any more.'}` : `No last day works, so ${guess} is too much. Go lower.`, vars: { lo, hi, guess }, values: line() }
        }
        const sums = sumsOf(noons, values[lo])
        if (!reached) reached = [0, n]
        yield { at: 'done', say: `Only ${values[lo]} is left. That is the best middle temperature.`, vars: { lo, hi }, values: line({ tone: { ...line().tone, good: [lo] } }), days: table(noons, sums, { good: range(reached[0] + 1, reached[1] + 1).map((d) => [0, d]) }) }
        return values[lo]
      },
      code: {
        python: `
def warmest_stay(noons, k):
    values = sorted(noons)                            #@ sort
    lo, hi = 0, len(values) - 1                       #@ sort
    while lo < hi:
        middle = (lo + hi + 1) // 2
        if can_reach(noons, k, values[middle]):       #@ guess
            lo = middle                               #@ yes
        else:
            hi = middle - 1                           #@ no
    return values[lo]                                 #@ done

def can_reach(noons, k, guess):
    sums, low = [0], 0
    for last, noon in enumerate(noons, 1):
        sums.append(sums[-1] + (1 if noon >= guess else -1))
        if last >= k:
            low = min(low, sums[last - k])            #@ low
            if sums[last] > low:
                return True                           #@ found
    return False                                      #@ never
`,
        js: `
function warmestStay(noons, k) {
  const values = [...noons].sort((a, b) => a - b);    //@ sort
  let lo = 0, hi = values.length - 1;                 //@ sort
  while (lo < hi) {
    const middle = (lo + hi + 1) >> 1;
    if (canReach(noons, k, values[middle])) lo = middle;   //@ guess yes
    else hi = middle - 1;                             //@ no
  }
  return values[lo];                                  //@ done
}

function canReach(noons, k, guess) {
  const sums = [0];
  let low = 0;
  for (let last = 1; last <= noons.length; last++) {
    sums.push(sums[last - 1] + (noons[last - 1] >= guess ? 1 : -1));
    if (last < k) continue;
    low = Math.min(low, sums[last - k]);              //@ low
    if (sums[last] > low) return true;                //@ found
  }
  return false;                                       //@ never
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int warmestStay(int[] noons, int k) {
    int[] values = noons.clone();
    Arrays.sort(values);                              //@ sort
    int lo = 0, hi = values.length - 1;               //@ sort
    while (lo < hi) {
      int middle = (lo + hi + 1) / 2;
      if (canReach(noons, k, values[middle])) lo = middle;   //@ guess yes
      else hi = middle - 1;                           //@ no
    }
    return values[lo];                                //@ done
  }

  static boolean canReach(int[] noons, int k, int guess) {
    int[] sums = new int[noons.length + 1];
    int low = 0;
    for (int last = 1; last <= noons.length; last++) {
      sums[last] = sums[last - 1] + (noons[last - 1] >= guess ? 1 : -1);
      if (last < k) continue;
      low = Math.min(low, sums[last - k]);            //@ low
      if (sums[last] > low) return true;              //@ found
    }
    return false;                                     //@ never
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canReach(const vector<int>& noons, int k, int guess) {
  int n = noons.size(), low = 0;
  vector<int> sums(n + 1, 0);
  for (int last = 1; last <= n; last++) {
    sums[last] = sums[last - 1] + (noons[last - 1] >= guess ? 1 : -1);
    if (last < k) continue;
    low = min(low, sums[last - k]);                   //@ low
    if (sums[last] > low) return true;                //@ found
  }
  return false;                                       //@ never
}

int warmestStay(const vector<int>& noons, int k) {
  vector<int> values = noons;
  sort(values.begin(), values.end());                 //@ sort
  int lo = 0, hi = values.size() - 1;                 //@ sort
  while (lo < hi) {
    int middle = (lo + hi + 1) / 2;
    if (canReach(noons, k, values[middle])) lo = middle;   //@ guess yes
    else hi = middle - 1;                             //@ no
  }
  return values[lo];                                  //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Looks at stays of exactly k days',
      js: `
function warmestStay(noons, k) {
  const canReach = (guess) => {
    let warm = 0;
    for (let i = 0; i < noons.length; i++) {
      if (noons[i] >= guess) warm++;
      if (i >= k && noons[i - k] >= guess) warm--;
      if (i >= k - 1 && 2 * warm > k) return true;
    }
    return false;
  };
  const values = [...noons].sort((a, b) => a - b);
  let lo = 0, hi = values.length - 1;
  while (lo < hi) {
    const middle = (lo + hi + 1) >> 1;
    if (canReach(values[middle])) lo = middle;
    else hi = middle - 1;
  }
  return values[lo];
}
`,
    },
    {
      name: 'Looks at stays of k and k + 1 days',
      js: `
function warmestStay(noons, k) {
  const canReach = (guess, days) => {
    let warm = 0;
    for (let i = 0; i < noons.length; i++) {
      if (noons[i] >= guess) warm++;
      if (i >= days && noons[i - days] >= guess) warm--;
      if (i >= days - 1 && 2 * warm > days) return true;
    }
    return false;
  };
  const values = [...noons].sort((a, b) => a - b);
  let lo = 0, hi = values.length - 1;
  while (lo < hi) {
    const middle = (lo + hi + 1) >> 1;
    if (canReach(values[middle], k) || canReach(values[middle], k + 1)) lo = middle;
    else hi = middle - 1;
  }
  return values[lo];
}
`,
    },
    {
      name: 'Takes the higher one of two middle days',
      js: `
function warmestStay(noons, k) {
  const canReach = (guess) => {
    const sums = [0];
    let low = 0;
    for (let last = 1; last <= noons.length; last++) {
      sums.push(sums[last - 1] + (noons[last - 1] >= guess ? 1 : -1));
      if (last < k) continue;
      low = Math.min(low, sums[last - k]);
      if (sums[last] >= low) return true;
    }
    return false;
  };
  const values = [...noons].sort((a, b) => a - b);
  let lo = 0, hi = values.length - 1;
  while (lo < hi) {
    const middle = (lo + hi + 1) >> 1;
    if (canReach(values[middle])) lo = middle;
    else hi = middle - 1;
  }
  return values[lo];
}
`,
    },
    {
      name: 'Forgets the shortest stay',
      js: `
function warmestStay(noons, k) {
  const canReach = (guess) => {
    let sum = 0, low = 0;
    for (const noon of noons) {
      sum += noon >= guess ? 1 : -1;
      if (sum > low) return true;
      low = Math.min(low, sum);
    }
    return false;
  };
  const values = [...noons].sort((a, b) => a - b);
  let lo = 0, hi = values.length - 1;
  while (lo < hi) {
    const middle = (lo + hi + 1) >> 1;
    if (canReach(values[middle])) lo = middle;
    else hi = middle - 1;
  }
  return values[lo];
}
`,
    },
    {
      name: 'Needs one day more than k',
      js: `
function warmestStay(noons, k) {
  const canReach = (guess) => {
    const sums = [0];
    let low = Infinity;
    for (let last = 1; last <= noons.length; last++) {
      sums.push(sums[last - 1] + (noons[last - 1] >= guess ? 1 : -1));
      if (last <= k) continue;
      low = Math.min(low, sums[last - k - 1]);
      if (sums[last] > low) return true;
    }
    return false;
  };
  const values = [...noons].sort((a, b) => a - b);
  let lo = 0, hi = values.length - 1;
  while (lo < hi) {
    const middle = (lo + hi + 1) >> 1;
    if (canReach(values[middle])) lo = middle;
    else hi = middle - 1;
  }
  return values[lo];
}
`,
    },
    {
      name: 'Never begins on the first day',
      js: `
function warmestStay(noons, k) {
  const canReach = (guess) => {
    const sums = [0];
    let low = Infinity;
    for (let last = 1; last <= noons.length; last++) {
      sums.push(sums[last - 1] + (noons[last - 1] >= guess ? 1 : -1));
      if (last > k) low = Math.min(low, sums[last - k]);
      if (sums[last] > low) return true;
    }
    return false;
  };
  const values = [...noons].sort((a, b) => a - b);
  let lo = 0, hi = values.length - 1;
  while (lo < hi) {
    const middle = (lo + hi + 1) >> 1;
    if (canReach(values[middle])) lo = middle;
    else hi = middle - 1;
  }
  return values[lo];
}
`,
    },
  ],
  mistakes: [
    { title: 'Trying only the shortest stays', text: 'For an average a shorter stretch is often better, and it is tempting to think the same here. But with an even number of days the lower one of two counts. One day more can lift the middle.', wrong: 'Looks at stays of exactly k days', shows: { noons: [9, 2, 8, 1, 3], k: 2 } },
    { title: 'Stopping after one day more', text: 'If a stay of k + 1 days can be better, why not a longer one? Two warm days, three cold ones and two warm ones are seven days with a warm middle, and every shorter stay of four days or more has a cold one. Up to 2k − 1 days can matter.', wrong: 'Looks at stays of k and k + 1 days', shows: { noons: [22, 24, 6, 10, 8, 27, 23, 4], k: 4 } },
    { title: 'Being content with a tie', text: 'If just as many days are warm as cold, the sum is 0. Then the higher one of the two middle days is warm, and the lower one is not. So the sum has to be above 0.', wrong: 'Takes the higher one of two middle days', shows: { noons: [5, 21, 6, 19], k: 4 } },
    { title: 'Taking the smallest sum of all', text: 'The smallest earlier sum may only come from a place that lies k days or more back. Otherwise a single hot day wins for every k.', wrong: 'Forgets the shortest stay', shows: { noons: [4, 2, 27, 3, 5, 1], k: 3 } },
    { title: 'Leaving out the sum before the first day', text: 'Before the first day the sum is 0, and it belongs to the list as well. Without it no stay can begin on the first day.', wrong: 'Never begins on the first day', shows: { noons: [22, 24, 3, 7, 5], k: 2 } },
  ],
  questions: [
    { q: 'Why is the middle value at least the guess when warm days win?', a: 'Put the days of the stay in order. If more than half are at or above the guess, they fill the upper part past the middle. So the day in the middle is one of them, and with an even number also the lower one of the two.' },
    { q: 'Do very long stays matter?', a: 'No. Cut a stay of 2k days or more into two parts of at least k days. If its sum is above 0, one of the parts has a sum above 0 as well. So stays of k to 2k − 1 days are enough. The walk with the smallest sum does not need to know that.' },
    { q: 'Can I guess temperatures that do not occur?', a: 'Yes. You can halve over all numbers from -10,000 to 10,000, which takes 15 guesses. The largest one that can be reached is always a temperature from the list. With very large numbers the sorted list needs fewer guesses.' },
    { q: 'How would I find the days as well?', a: 'Note the place of the smallest sum together with the sum. When the walk says yes, the stay begins on the day after this place and ends today. Keep the last one that was found.' },
    { q: 'What if the higher one of the two counts?', a: 'Then a tie is enough, and the sum only has to be 0 or more. That is the one sign in which the two questions differ.' },
  ],
  related: ['last-value-after-rounds-of-middle-values', 'middle-of-every-window', 'longest-stretch-with-more-good-days-than-bad', 'stretch-with-the-best-average'],
}
