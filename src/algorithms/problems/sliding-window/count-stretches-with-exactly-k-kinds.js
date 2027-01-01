const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const soupsOf = (n) => `${n} ${n === 1 ? 'soup' : 'soups'}`
const periods = (n) => `${n} ${n === 1 ? 'period' : 'periods'}`
const days = (a, b) => (a === b ? `day ${a}` : `days ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

export default {
  rank: 206,
  title: 'Count stretches with exactly k different values',
  also: ['subarrays with k different integers', 'number of subarrays with k distinct elements'],
  level: 'hard',
  sections: ['hashing'],
  tags: ['sliding window', 'hash map', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'Count the runs of neighbours in a list that hold exactly k different values, no more and no fewer.',

  task: [
    'A small kitchen cooks one soup a day. `soups` says which one it was on each day, as a number. A period is a run of days without a gap, and a single day is a period too.',
    'Return in how many periods exactly `k` different soups were served. Two periods are different when they begin or end on another day, even if the soups are the same. A soup that comes back within a period counts once.',
  ],
  call: {
    name: 'countPeriods',
    takes: {
      soups: { type: 'int[]', label: 'Soup of each day', min: 1, max: 100000, least: 1, upTo: 100000, most: 9 },
      k: { type: 'int', label: 'Different soups k', min: 1, max: 100000, most: 9 },
    },
    gives: 'long',
  },
  examples: [
    { in: { soups: [4, 7, 4, 4, 5, 7], k: 2 }, out: 8, why: 'Three periods begin on day 0 and end on day 1, 2 or 3. Two begin on day 1, and one each on the days 2, 3 and 4.' },
    { in: { soups: [6, 6, 6], k: 1 }, out: 6, why: 'Three single days, two pairs and all three days together. Each of them has only soup 6.' },
    { in: { soups: [8, 3, 8], k: 3 }, out: 0, why: 'Only two different soups were cooked at all, so no period can have three.' },
  ],
  limits: [
    { is: '1 to 100,000 days', so: 'That makes up to 5,000,050,000 periods. You cannot look at each one, and the count itself needs 64 bits.' },
    { is: 'Soup numbers from 1 to 100,000', so: 'Every day may bring a new soup. The counts need a map, or a list with a place for each number.' },
    { is: 'k from 1 to 100,000', so: 'k may be larger than the number of days. Then the answer is 0.' },
  ],
  hints: [
    'Choose a last day and look at all first days that belong to it. For which of them are there exactly k soups in between?',
    'These first days stand side by side. An earlier one brings at least as many soups, a later one at most as many.',
    'Counting the periods with at most k soups is easy with a window. How do you get from two such counts to “exactly k”?',
  ],
  asks: {
    views: { soups: { type: 'row', label: 'soup of each day' }, kinds: { type: 'set', label: 'different soups in this period' } },
    *steps({ soups }) {
      const draw = (say, tone = {}, period, chips = {}) => ({ say, soups: { cells: soups, tone, span: period ? { period } : {} }, kinds: { cells: period ? new Set(soups.slice(period[0], period[1] + 1)) : [], tone: chips } })
      yield draw('Six days, and on each of them one soup. We look for periods with exactly two different soups.')
      yield draw('The days 0 and 1 are one: soup 4 and soup 7.', { good: [0, 1] }, [0, 1], { good: [4, 7] })
      yield draw('Two days longer, soup 4 comes twice more. These are still two soups, so this period counts as well.', { good: [0, 1, 2, 3] }, [0, 3], { good: [4, 7] })
      yield draw('With day 4 a third soup comes in. Too many, this period does not count.', { bad: [4], pair: [0, 1, 2, 3] }, [0, 4], { bad: [5] })
      yield draw('The days 2 and 3 have soup 4 only. Too few, so they do not count either.', { bad: [2, 3] }, [2, 3], { bad: [4] })
      yield draw('Another start is another period: the days 1 to 3 count besides the days 0 to 3.', { good: [1, 2, 3], pair: [0] }, [1, 3], { good: [7, 4] })
      yield draw('Eight periods have exactly two soups. Asked for is only this number.')
    },
  },
  cases: [
    { name: 'One day', in: { soups: [3], k: 1 } },
    { name: 'The same soup, but two are asked for', in: { soups: [9, 9, 9, 9], k: 2 } },
    { name: 'A new soup every day', in: { soups: [1, 2, 3, 4, 5], k: 3 } },
    { name: 'More soups asked for than days', in: { soups: [2, 9, 2], k: 100000 } },
    { name: 'Two soups in turn', in: { soups: [1, 2, 1, 2, 1, 2], k: 2 } },
    { name: 'The same soup for days on end', in: { soups: [5, 5, 5, 8, 8, 8, 5], k: 2 } },
    { name: 'A long block has to leave', in: { soups: [1, 1, 1, 2, 3, 3, 1], k: 2 } },
    { name: 'All soups in one period', in: { soups: [4, 1, 4, 3, 2], k: 4 } },
    { name: 'Lowest and highest number', in: { soups: [100000, 1, 100000], k: 2 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 9)) => ({ soups: r.ints(n, 1, n > 10 ? 60 : r.pick([2, 3, 4])), k: n > 10 ? 20 : r.int(1, 3) }),
  worst: (n) => ({ soups: Array(n).fill(7), k: 1 }),

  approaches: [
    {
      id: 'every-period',
      name: 'Look at every period',
      time: 'O(n²)', space: 'O(k)',
      cost: 'There are n · (n + 1) / 2 periods. The set grows along with the last day, so each period costs one step, but there are too many of them.',
      idea: [
        'Choose the first day and let the period grow day by day. Put each soup into a set, and after each day look at how many are in it.',
        'With exactly k soups in the set, count one more. With more than k, this first day is done, because a soup never leaves the set again.',
      ],
      right: 'Every period has one first and one last day, and each such pair comes up once. The set holds the different soups of exactly these days. Only periods that already have too many soups are passed over.',
      use: 'For lists of a few thousand days, and to test the quicker ways.',
      views: { soups: { type: 'row', label: 'soup of each day' }, kinds: { type: 'set', label: 'different soups' } },
      *steps({ soups, k }) {
        const n = soups.length
        let total = 0
        for (let first = 0; first < n; first++) {
          const kinds = new Set(), hits = []
          let last = first
          for (; last < n; last++) {
            if (!kinds.has(soups[last]) && kinds.size === k) break
            kinds.add(soups[last])
            if (kinds.size === k) hits.push(last)
          }
          total += hits.length
          const end = last < n ? ` Day ${last} brings one soup too many.` : ''
          yield { at: ['grow', ...(last < n ? ['stop'] : []), 'count', ...(hits.length ? ['hit'] : [])], say: hits.length ? `From day ${first} on: ${soupsOf(k)} when the period ends on ${days(hits[0], hits.at(-1))}. That is ${hits.length} more, ${total} in all.${end}` : `From day ${first} on there are never ${soupsOf(k)}. The list ends before that.`, vars: { first, total }, soups: { cells: soups, at: { first }, span: { period: [first, last - 1] }, tone: { gone: range(0, first), good: hits, pair: range(first, last).filter((d) => !hits.includes(d)), bad: last < n ? [last] : [] } }, kinds: { cells: kinds } }
        }
        yield { at: 'end', say: `Every first day is done. ${periods(total)} ${total === 1 ? 'has' : 'have'} exactly ${soupsOf(k)}.`, vars: { total }, soups: { cells: soups }, kinds: { cells: [] } }
        return total
      },
      code: {
        python: `
def count_periods(soups, k):
    total = 0
    for first in range(len(soups)):
        kinds = set()
        for last in range(first, len(soups)):
            kinds.add(soups[last])               #@ grow
            if len(kinds) > k:                   #@ grow
                break                            #@ stop
            if len(kinds) == k:                  #@ count
                total += 1                       #@ hit
    return total                                 #@ end
`,
        js: `
function countPeriods(soups, k) {
  let total = 0;
  for (let first = 0; first < soups.length; first++) {
    const kinds = new Set();
    for (let last = first; last < soups.length; last++) {
      kinds.add(soups[last]);                    //@ grow
      if (kinds.size > k) break;                 //@ grow stop
      if (kinds.size === k) total++;             //@ count hit
    }
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countPeriods(int[] soups, int k) {
    long total = 0;
    for (int first = 0; first < soups.length; first++) {
      Set<Integer> kinds = new HashSet<>();
      for (int last = first; last < soups.length; last++) {
        kinds.add(soups[last]);                  //@ grow
        if (kinds.size() > k) break;             //@ grow stop
        if (kinds.size() == k) total++;          //@ count hit
      }
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

long long countPeriods(const vector<int>& soups, int k) {
  long long total = 0;
  int n = soups.size();
  for (int first = 0; first < n; first++) {
    unordered_set<int> kinds;
    for (int last = first; last < n; last++) {
      kinds.insert(soups[last]);                 //@ grow
      if ((int)kinds.size() > k) break;          //@ grow stop
      if ((int)kinds.size() == k) total++;       //@ count hit
    }
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'at-most-minus-at-most',
      name: 'At most k, less at most k − 1',
      time: 'O(n)', space: 'O(k)',
      cost: 'Two rounds, and in each one every day enters the window once and leaves it at most once.',
      idea: [
        '“Exactly k” is awkward for a window: with too few soups it should grow, but with the right number it may grow or shrink. “At most k” is easy. Take in a day on the right and let days go on the left until at most k soups are inside.',
        'If the window for a last day has 4 days, then 4 periods with at most k soups end on this day: the window itself and each shorter one. So add the length of the window for each day.',
        'Do this once for k and once for k − 1. The difference is the number of periods with exactly k soups.',
      ],
      right: 'A period with at most k soups has either exactly k or at most k − 1 of them, never both. So if you take the second group away from the first, exactly the wanted ones are left. Within a round, a shorter period with the same last day never has more soups, so all days of the window are good first days, and none before it is.',
      use: 'The way to remember. It turns “exactly” into “at most” for many other counts too, for example exactly k odd numbers.',
      views: { soups: { type: 'row', label: 'soup of each day' }, count: { type: 'map', label: 'days per soup in the window' } },
      *steps({ soups, k }) {
        const n = soups.length, sums = []
        for (const limit of [k, k - 1]) {
          const count = new Map(), first = limit === k
          let left = 0, total = 0
          const vars = () => (first ? { limit, total } : { limit, total, before: sums[0] })
          yield { at: ['rounds', 'begin'], say: first ? `First round: count all periods with at most ${soupsOf(k)}. In a window that fits, a period can begin on each of its days.` : limit ? `Second round: count the periods with at most ${soupsOf(limit)}. They were counted in ${sums[0]} as well and have to go.` : 'Second round: at most 0 soups. No day fits, so the window stays empty.', vars: vars(), soups: { cells: soups }, count: { pairs: [] } }
          for (let right = 0; right < n; right++) {
            const soup = soups[right], start = left
            count.set(soup, (count.get(soup) ?? 0) + 1)
            const over = count.size > limit
            while (count.size > limit) { const out = soups[left++]; if (count.get(out) === 1) count.delete(out); else count.set(out, count.get(out) - 1) }
            const long = right - left + 1
            total += long
            yield { at: over ? ['take', 'drop', 'add'] : ['take', 'add'], say: `${over ? `Soup ${soup} is one too many, so ${days(start, left - 1)} ${left - start === 1 ? 'goes' : 'go'}.` : `Day ${right} fits with soup ${soup}.`} ${long ? `The window has ${long} ${long === 1 ? 'day' : 'days'}, so ${long} ${long === 1 ? 'period ends' : 'periods end'} here, ${total} in all.` : `The window is empty and adds nothing. Still ${total}.`}`, vars: { ...vars(), left, right }, soups: { cells: soups, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, start), bad: range(start, left), [first ? 'pair' : 'kept']: range(left, right + 1) } }, count: { pairs: count, tone: count.has(soup) ? { now: [soup] } : {} } }
          }
          sums.push(total)
        }
        yield { at: 'rounds', say: `${sums[0]} periods have at most ${soupsOf(k)}, ${sums[1]} of them have fewer. ${sums[0]} − ${sums[1]} = ${sums[0] - sums[1]} have exactly ${k}.`, vars: { answer: sums[0] - sums[1] }, soups: { cells: soups }, count: { pairs: [] } }
        return sums[0] - sums[1]
      },
      code: {
        python: `
def count_periods(soups, k):
    def at_most(limit):
        count = {}                               #@ begin
        left = total = 0                         #@ begin
        for right, soup in enumerate(soups):
            count[soup] = count.get(soup, 0) + 1 #@ take
            while len(count) > limit:            #@ drop
                count[soups[left]] -= 1          #@ drop
                if count[soups[left]] == 0:      #@ drop
                    del count[soups[left]]       #@ drop
                left += 1                        #@ drop
            total += right - left + 1            #@ add
        return total

    return at_most(k) - at_most(k - 1)           #@ rounds
`,
        js: `
function countPeriods(soups, k) {
  const atMost = (limit) => {
    const count = new Map();                     //@ begin
    let left = 0, total = 0;                     //@ begin
    for (let right = 0; right < soups.length; right++) {
      count.set(soups[right], (count.get(soups[right]) ?? 0) + 1);   //@ take
      while (count.size > limit) {               //@ drop
        const out = soups[left++], rest = count.get(out) - 1;   //@ drop
        if (rest > 0) count.set(out, rest);      //@ drop
        else count.delete(out);                  //@ drop
      }
      total += right - left + 1;                 //@ add
    }
    return total;
  };
  return atMost(k) - atMost(k - 1);              //@ rounds
}
`,
        java: `
import java.util.*;

class Solution {
  static long atMost(int[] soups, int limit) {
    Map<Integer, Integer> count = new HashMap<>();   //@ begin
    int left = 0;                                //@ begin
    long total = 0;                              //@ begin
    for (int right = 0; right < soups.length; right++) {
      count.merge(soups[right], 1, Integer::sum);   //@ take
      while (count.size() > limit) {             //@ drop
        int out = soups[left++], rest = count.get(out) - 1;   //@ drop
        if (rest > 0) count.put(out, rest);      //@ drop
        else count.remove(out);                  //@ drop
      }
      total += right - left + 1;                 //@ add
    }
    return total;
  }

  static long countPeriods(int[] soups, int k) {
    return atMost(soups, k) - atMost(soups, k - 1);   //@ rounds
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long atMost(const vector<int>& soups, int limit) {
  unordered_map<int, int> count;                 //@ begin
  int left = 0, n = soups.size();                //@ begin
  long long total = 0;                           //@ begin
  for (int right = 0; right < n; right++) {
    count[soups[right]]++;                       //@ take
    while ((int)count.size() > limit) {          //@ drop
      int out = soups[left++];                   //@ drop
      if (--count[out] == 0) count.erase(out);   //@ drop
    }
    total += right - left + 1;                   //@ add
  }
  return total;
}

long long countPeriods(const vector<int>& soups, int k) {
  return atMost(soups, k) - atMost(soups, k - 1);   //@ rounds
}
`,
      },
    },
    {
      id: 'spare-days-in-front',
      name: 'One window and its spare days',
      time: 'O(n)', space: 'O(k)',
      cost: 'One round and one map. `left` only moves to the right, so the inner loop makes at most n steps in all.',
      idea: [
        'For a last day, the good first days stand side by side. So it is enough to know the last one of them and how many more there are in front of it.',
        'Let `left` be the last good first day. The window from there on is as short as possible: its first soup occurs in it only once, without this day there would be k − 1 soups. `spare` counts the days in front that may be there or not.',
        'If a new soup is one too many, the first soup of the window has to go. It occurs only once, so a single step does it. The spare days in front contained it too, so `spare` begins at 0 again.',
      ],
      right: 'After each day with k soups in the window, `left` moves on as long as its soup occurs again further on. So it stops at the last good first day. The days passed on the way are good first days too, because the number of soups did not change. Before them lies a day with a soup that had to leave, and with it there would be k + 1. So `spare + 1` first days are good, and no others.',
      use: 'When the days come in one after the other and you want to know the count after each one, or when two rounds are too many.',
      views: { soups: { type: 'row', label: 'soup of each day' }, count: { type: 'map', label: 'days per soup in the window' } },
      *steps({ soups, k }) {
        const n = soups.length, count = new Map()
        let left = 0, spare = 0, total = 0
        const draw = (at, say, right, tone) => ({ at, say, vars: { left, right, spare, total }, soups: { cells: soups, at: { left, right }, span: { spare: [left - spare, left - 1], window: [left, right] }, tone: { gone: range(0, left - spare), ...tone } }, count: { pairs: count, tone: count.has(soups[right]) ? { now: [soups[right]] } : {} } })
        yield { at: 'begin', say: `We wait for ${soupsOf(k)}. A spare day is one at the front of the window whose soup comes again later. There is none yet.`, vars: { left, spare, total }, soups: { cells: soups }, count: { pairs: [] } }
        for (let right = 0; right < n; right++) {
          const soup = soups[right]
          count.set(soup, (count.get(soup) ?? 0) + 1)
          const over = count.size > k
          if (over) {
            const out = soups[left], had = spare
            count.delete(out)
            left++
            spare = 0
            yield draw(['take', 'swap'], `Soup ${soup} is one too many. Soup ${out} was in the window only once, so day ${left - 1} goes${had ? `, and with it the ${had === 1 ? 'spare day' : `${had} spare days`} in front` : ''}.`, right, { bad: [left - 1], now: [right], pair: range(left, right) })
          }
          if (count.size < k) {
            yield draw('take', `Soup ${soup} comes in. The window has ${count.size} of ${soupsOf(k)}, so no period ends here yet.`, right, { pair: range(left, right + 1) })
            continue
          }
          const from = left
          while (count.get(soups[left]) > 1) { count.set(soups[left], count.get(soups[left]) - 1); left++; spare++ }
          total += spare + 1
          const moved = left > from ? `${days(from, left - 1).replace('d', 'D')} ${left - from === 1 ? 'is' : 'are'} not needed, the soup comes again later. ` : `Day ${left} is needed for its soup. `
          yield draw([!over && 'take', left > from && 'spare', 'count'].filter(Boolean), `${moved}First day ${spare ? `${left - spare}${spare > 1 ? ' to' : ' or'} ${left}` : `can only be ${left}`}: ${spare + 1} more, ${total} in all.`, right, { good: range(left - spare, left + 1), pair: range(left + 1, right + 1) })
        }
        yield { at: 'end', say: `The last day is done. ${periods(total)} ${total === 1 ? 'has' : 'have'} exactly ${soupsOf(k)}.`, vars: { total }, soups: { cells: soups }, count: { pairs: count } }
        return total
      },
      code: {
        python: `
def count_periods(soups, k):
    count = {}                                   #@ begin
    left = spare = total = 0                     #@ begin
    for soup in soups:
        count[soup] = count.get(soup, 0) + 1     #@ take
        if len(count) > k:
            del count[soups[left]]               #@ swap
            left += 1                            #@ swap
            spare = 0                            #@ swap
        if len(count) == k:
            while count[soups[left]] > 1:        #@ spare
                count[soups[left]] -= 1          #@ spare
                left += 1                        #@ spare
                spare += 1                       #@ spare
            total += spare + 1                   #@ count
    return total                                 #@ end
`,
        js: `
function countPeriods(soups, k) {
  const count = new Map();                       //@ begin
  let left = 0, spare = 0, total = 0;            //@ begin
  for (const soup of soups) {
    count.set(soup, (count.get(soup) ?? 0) + 1); //@ take
    if (count.size > k) {
      count.delete(soups[left]);                 //@ swap
      left++;                                    //@ swap
      spare = 0;                                 //@ swap
    }
    if (count.size === k) {
      while (count.get(soups[left]) > 1) {       //@ spare
        count.set(soups[left], count.get(soups[left]) - 1);   //@ spare
        left++;                                  //@ spare
        spare++;                                 //@ spare
      }
      total += spare + 1;                        //@ count
    }
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countPeriods(int[] soups, int k) {
    Map<Integer, Integer> count = new HashMap<>();   //@ begin
    int left = 0, spare = 0;                     //@ begin
    long total = 0;                              //@ begin
    for (int soup : soups) {
      count.merge(soup, 1, Integer::sum);        //@ take
      if (count.size() > k) {
        count.remove(soups[left]);               //@ swap
        left++;                                  //@ swap
        spare = 0;                               //@ swap
      }
      if (count.size() == k) {
        while (count.get(soups[left]) > 1) {     //@ spare
          count.merge(soups[left], -1, Integer::sum);   //@ spare
          left++;                                //@ spare
          spare++;                               //@ spare
        }
        total += spare + 1;                      //@ count
      }
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long countPeriods(const vector<int>& soups, int k) {
  unordered_map<int, int> count;                 //@ begin
  int left = 0, spare = 0;                       //@ begin
  long long total = 0;                           //@ begin
  for (int soup : soups) {
    count[soup]++;                               //@ take
    if ((int)count.size() > k) {
      count.erase(soups[left]);                  //@ swap
      left++;                                    //@ swap
      spare = 0;                                 //@ swap
    }
    if ((int)count.size() == k) {
      while (count[soups[left]] > 1) {           //@ spare
        count[soups[left]]--;                    //@ spare
        left++;                                  //@ spare
        spare++;                                 //@ spare
      }
      total += spare + 1;                        //@ count
    }
  }
  return total;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the periods with at most k soups',
      js: `
function countPeriods(soups, k) {
  const count = new Map();
  let left = 0, total = 0;
  for (let right = 0; right < soups.length; right++) {
    count.set(soups[right], (count.get(soups[right]) ?? 0) + 1);
    while (count.size > k) {
      const out = soups[left++], rest = count.get(out) - 1;
      if (rest) count.set(out, rest); else count.delete(out);
    }
    total += right - left + 1;
  }
  return total;
}
`,
    },
    {
      name: 'Adds only one period for each last day',
      js: `
function countPeriods(soups, k) {
  const count = new Map();
  let left = 0, total = 0;
  for (let right = 0; right < soups.length; right++) {
    count.set(soups[right], (count.get(soups[right]) ?? 0) + 1);
    while (count.size > k) {
      const out = soups[left++], rest = count.get(out) - 1;
      if (rest) count.set(out, rest); else count.delete(out);
    }
    if (count.size === k) total++;
  }
  return total;
}
`,
    },
    {
      name: 'Takes every day of a window with k soups as a first day',
      js: `
function countPeriods(soups, k) {
  const count = new Map();
  let left = 0, total = 0;
  for (let right = 0; right < soups.length; right++) {
    count.set(soups[right], (count.get(soups[right]) ?? 0) + 1);
    while (count.size > k) {
      const out = soups[left++], rest = count.get(out) - 1;
      if (rest) count.set(out, rest); else count.delete(out);
    }
    if (count.size === k) total += right - left + 1;
  }
  return total;
}
`,
    },
    {
      name: 'Keeps the spare days when a soup has to leave',
      js: `
function countPeriods(soups, k) {
  const count = new Map();
  let left = 0, spare = 0, total = 0;
  for (const soup of soups) {
    count.set(soup, (count.get(soup) ?? 0) + 1);
    if (count.size > k) count.delete(soups[left++]);
    if (count.size === k) {
      while (count.get(soups[left]) > 1) { count.set(soups[left], count.get(soups[left]) - 1); left++; spare++; }
      total += spare + 1;
    }
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after the first round', text: 'A window that lets go only when there are too many soups counts “at most k”. The periods with fewer soups are still in this number and have to be taken off.', wrong: 'Counts the periods with at most k soups', shows: { soups: [1, 2], k: 2 } },
    { title: 'Adding one for each last day', text: 'If the first soups of the window come again later, the period can begin on several days. In 4, 7, 4 both the days 0 to 2 and the days 1 to 2 have two soups.', wrong: 'Adds only one period for each last day', shows: { soups: [4, 7, 4], k: 2 } },
    { title: 'Adding the whole length at exactly k', text: 'That the window has k soups does not mean that each shorter one has them. The last day alone, for example, has one soup only.', wrong: 'Takes every day of a window with k soups as a first day', shows: { soups: [1, 2], k: 2 } },
    { title: 'Taking old spare days along', text: 'The spare days lie in front of a day that has to leave now. A period cannot begin before a gap, so they are lost with it.', wrong: 'Keeps the spare days when a soup has to leave', shows: { soups: [1, 2, 1, 3], k: 2 } },
    { title: 'Counting in 32 bits', text: 'With 100,000 days of the same soup and k = 1 the answer is 5,000,050,000. That is more than twice the largest `int`. Only the total needs 64 bits, the places do not.' },
  ],
  questions: [
    { q: 'Why does a single plain window not work for exactly k?', a: 'Because the question “is it too long?” has no clear answer. With k soups inside, both a longer and a shorter period may be right as well. For “at most k” every shorter one is right, so one end is enough.' },
    { q: 'Why are the good first days always side by side?', a: 'If you start one day earlier, the number of soups stays the same or grows by one. It never falls. So going to the left you first meet days with fewer than k soups, then all with exactly k, then only days with more.' },
    { q: 'What happens with k − 1 = 0 in the second round?', a: 'Every day is one soup too many, so the window is emptied each time and adds 0. The result is then just the count of periods with a single soup, which is right.' },
    { q: 'How do I count the stretches with at least k different values?', a: 'Take all n · (n + 1) / 2 stretches and subtract those with at most k − 1 different values. That needs only one round.' },
    { q: 'Can I list the periods as well?', a: 'Yes. The last way knows for each last day the first days from `left - spare` to `left`. But there may be billions of them, so listing them all is only sensible for short lists.' },
  ],
  related: ['longest-stretch-with-at-most-k-kinds', 'count-stretches-with-given-sum', 'longest-stretch-without-repeats'],
}
