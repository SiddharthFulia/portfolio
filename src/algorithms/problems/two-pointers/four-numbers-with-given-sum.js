const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const plus = (...xs) => xs.map((x, i) => (i && x < 0 ? `(${x})` : x)).join(' + ')
const groups = (n) => (n === 1 ? '1 group' : `${n} groups`)

export default {
  rank: 201,
  title: 'Four numbers with a given sum',
  also: ['four sum', '4sum', '4-sum', 'quadruplets with a target sum'],
  level: 'medium',
  tags: ['two pointers', 'sorting', 'hash map'],
  topics: ['arrays', 'sorting', 'hash-tables'],
  about: 'List every different group of four values from a list that adds up to a given number, each group once.',

  task: [
    'The cash box of a club does not hold what the book says. On the desk lie `slips` with amounts: plus for money that came in, minus for money that went out. The treasurer is sure that exactly four of them were never booked, and that together they make up the `gap`.',
    'Return all groups of four amounts that add up to the gap. Each slip can be used once in a group. Groups with the same four amounts count as one, even if they come from other slips. The order does not matter, neither of the groups nor inside them. If nothing fits, return an empty list.',
  ],
  call: {
    name: 'fourSlips',
    takes: {
      slips: { type: 'int[]', label: 'Slips', min: -1000000000, max: 1000000000, least: 4, upTo: 200, most: 8 },
      gap: { type: 'long', label: 'Gap', min: -4000000000, max: 4000000000 },
    },
    gives: 'int[][]',
  },
  examples: [
    { in: { slips: [6, 1, 4, 1, -1, -4], gap: 7 }, out: [[-4, 1, 4, 6], [-1, 1, 1, 6]], why: 'The first group can be laid with either of the two slips over 1, but it counts once. The second one needs both of them.' },
    { in: { slips: [5, 5, 5, 5, 5], gap: 20 }, out: [[5, 5, 5, 5]], why: 'There are five ways to leave one slip out, and all of them give the same four amounts.' },
    { in: { slips: [9, 2, -3, 8], gap: 15 }, out: [], why: 'Only one group is possible here, and it makes 16.' },
    { in: { slips: [3, -7, 0, 10, 4, -2], gap: 1 }, out: [[-7, -2, 0, 10]], why: '-7 + 4 + 4 + 0 would make 1 as well, but there is only one slip over 4.' },
  ],
  limits: [
    { is: '4 to 200 slips', so: 'That makes 65 million groups of four, but only 1.3 million groups of three. The fourth slip should not cost a loop of its own.' },
    { is: 'Each amount between -1,000,000,000 and 1,000,000,000', so: 'Four of them can make 4 billion. That is too much for 32 bits, so Java and C++ need 64 bits for the sum.' },
    { is: 'A gap between -4,000,000,000 and 4,000,000,000', so: 'The gap comes as a 64 bit number in Java and C++.' },
  ],
  hints: [
    'With two slips in your hand, the question gets smaller: which two others make up the rest of the gap?',
    'Lay the slips in order of their amounts. Then equal ones are neighbours, and a pair with a given sum can be found by walking from both sides.',
    'When may a slip be skipped because the one before had the same amount? Only if that one stood in the same role. A group may well hold two equal amounts.',
  ],
  asks: {
    views: { slips: { type: 'row', label: 'slips' }, wanted: { type: 'set', label: 'wanted' } },
    *steps({ slips }) {
      const draw = (say, tone = {}, cells = [], look = 'good') => ({ say, slips: { cells: slips, tone }, wanted: { cells, tone: { [look]: cells.slice(-1) } } })
      const a = '-4, 1, 4, 6', b = '-1, 1, 1, 6'
      yield draw('Six slips lie on the desk, and 7 is missing in the book. Two of the slips show the same amount.')
      yield draw('6 + 1 = 7 fits, but two slips are not enough. It has to be exactly four.', { bad: [0, 1] })
      yield draw('6 + 1 + 4 + (-4) = 7. These four slips can be the reason.', { good: [0, 1, 2, 5] }, [a])
      yield draw('With the other 1 the amounts are the same again. That is no new group.', { bad: [0, 2, 3, 5] }, [a], 'kept')
      yield draw('6 + 1 + 1 + (-1) = 7. Here both slips over 1 are used, and that is fine.', { good: [0, 1, 3, 4] }, [a, b])
      yield draw('No other four slips make 7. The answer is these two groups, in any order.', {}, [a, b])
    },
  },
  cases: [
    { name: 'A spare slip of the smallest', in: { slips: [-1, 4, -1, 2, 3], gap: 8 } },
    { name: 'Four equal slips', in: { slips: [2, 2, 2, 2], gap: 8 } },
    { name: 'The two smallest are equal', in: { slips: [-3, 7, -3, 1, 4], gap: 5 } },
    { name: 'Three equal ones in a group', in: { slips: [1, 6, 1, 0, 1, 2], gap: 9 } },
    { name: 'Two pairs of equal slips', in: { slips: [4, -2, 4, -2, 0, 1], gap: 4 } },
    { name: 'Same start, several ends', in: { slips: [0, 1, 2, 9, 3, 8, 4, 7], gap: 12 } },
    { name: 'Spare slips of the two largest', in: { slips: [5, 2, 0, 5, 1, 2], gap: 8 } },
    { name: 'Largest amounts', in: { slips: [1000000000, 1000000000, 1000000000, 1000000000, 5], gap: 4000000000 } },
    { name: 'Smallest amounts', in: { slips: [-1000000000, -1000000000, -1000000000, 7, -1000000000], gap: -4000000000 } },
    { name: 'A sum of three billion and one', in: { slips: [1, 1000000000, -5, 1000000000, 1000000000], gap: 3000000001 } },
  ],
  large: [40, 200],
  same: 'any order inside too',
  random(r, n) {
    if (n) return { slips: r.ints(n, -1000, 1000), gap: r.int(-500, 500) }
    const slips = r.ints(r.int(4, 7), -r.int(1, 5), r.int(2, 8))
    return { slips, gap: r.chance(0.8) ? r.shuffle(slips).slice(0, 4).reduce((a, b) => a + b, 0) : r.int(-10, 20) }
  },
  worst: (n) => ({ slips: range(0, n).map((i) => 2 * i - n + (n % 2)), gap: 1 }),

  approaches: [
    {
      id: 'every-group',
      name: 'Try every group of four',
      time: 'O(n⁴)', space: 'O(n)',
      cost: 'Four loops inside each other look at n · (n − 1) · (n − 2) · (n − 3) / 24 groups. Only the groups that fit are stored, counted here with n entries, though there can be far more.',
      idea: ['Choose a first slip, a second behind it, a third behind that and a fourth behind the third. Add them up.', 'If the sum is the gap, sort the four amounts and keep them in a set. Two groups with the same amounts look the same once they are sorted, and the set keeps only one of them.'],
      right: 'Four slips can be put in the order in which they lie on the desk in one way only, so every choice comes up exactly once. None is left out, and the set takes care of those that look alike.',
      use: 'For a few dozen slips, or to check a faster way. With 200 slips it already takes noticeably long.',
      views: { slips: { type: 'row', label: 'slips' }, found: { type: 'set', label: 'found' } },
      *steps({ slips, gap }) {
        const n = slips.length, found = new Map()
        yield { at: 'begin', say: `Wanted are four slips that make ${gap}. Go through all groups of four, one after the other.`, vars: { gap }, slips: { cells: slips }, found: { cells: [] } }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) for (let l = k + 1; l < n; l++) {
          const four = [slips[i], slips[j], slips[k], slips[l]], sum = four.reduce((a, b) => a + b), group = inOrder(four), key = group.join(', ')
          const hit = sum === gap, old = found.has(key)
          if (hit) found.set(key, group)
          yield {
            at: hit ? ['add', 'found'] : 'add',
            say: `${plus(...four)} = ${sum}. ${hit ? (old ? 'That fits, but these four amounts are in the set already.' : 'That is the gap, so the group goes into the set.') : sum < gap ? `${gap - sum} too little.` : `${sum - gap} too much.`}`,
            vars: { gap, sum },
            slips: { cells: slips, at: { i, j, k, l }, tone: { gone: range(0, i), [hit ? (old ? 'kept' : 'good') : 'bad']: [i, j, k, l] } },
            found: { cells: [...found.keys()], tone: hit ? { [old ? 'kept' : 'good']: [key] } : {} },
          }
        }
        yield { at: 'end', say: found.size ? `All groups are tried. The set holds ${groups(found.size)}.` : 'All groups are tried and none makes the gap. The answer is an empty list.', vars: { gap }, slips: { cells: slips }, found: { cells: [...found.keys()], tone: { good: [...found.keys()] } } }
        return [...found.values()]
      },
      code: {
        python: `
def four_slips(slips, gap):
    n, found = len(slips), set()                                         #@ begin
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                three = slips[i] + slips[j] + slips[k]
                for l in range(k + 1, n):
                    if three + slips[l] == gap:                          #@ add
                        group = (slips[i], slips[j], slips[k], slips[l])
                        found.add(tuple(sorted(group)))                  #@ found
    return [list(group) for group in found]                              #@ end
`,
        js: `
function fourSlips(slips, gap) {
  const n = slips.length, found = new Map();                         //@ begin
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        for (let l = k + 1; l < n; l++) {
          if (slips[i] + slips[j] + slips[k] + slips[l] === gap) {   //@ add
            const group = [slips[i], slips[j], slips[k], slips[l]];
            group.sort((a, b) => a - b);
            found.set(group.join(), group);                          //@ found
          }
        }
      }
    }
  }
  return [...found.values()];                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] fourSlips(int[] slips, long gap) {
    int n = slips.length;
    Map<String, int[]> found = new HashMap<>();                      //@ begin
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        for (int k = j + 1; k < n; k++) {
          for (int l = k + 1; l < n; l++) {
            if ((long) slips[i] + slips[j] + slips[k] + slips[l] == gap) {  //@ add
              int[] group = {slips[i], slips[j], slips[k], slips[l]};
              Arrays.sort(group);
              found.put(Arrays.toString(group), group);              //@ found
            }
          }
        }
      }
    }
    return found.values().toArray(new int[0][]);                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <vector>
using namespace std;

vector<vector<int>> fourSlips(const vector<int>& slips, long long gap) {
  int n = slips.size();
  set<vector<int>> found;                                            //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      for (int k = j + 1; k < n; k++) {
        for (int l = k + 1; l < n; l++) {
          if (0LL + slips[i] + slips[j] + slips[k] + slips[l] == gap) {  //@ add
            vector<int> group = {slips[i], slips[j], slips[k], slips[l]};
            sort(group.begin(), group.end());
            found.insert(group);                                     //@ found
          }
        }
      }
    }
  }
  return vector<vector<int>>(found.begin(), found.end());            //@ end
}
`,
      },
    },
    {
      id: 'pairs-meet-pairs',
      name: 'Remember pairs, look up the other pair',
      time: 'O(n² + f)', space: 'O(n²)',
      cost: 'There are about n² / 2 pairs, and each is stored once and looked up once. f is the number of hits. If many slips are alike or lie close together, f can be far larger than n².',
      idea: ['Four slips are two pairs. Walk along the slips with j, the third of the four. The pairs that lie completely in front of j are in a map, sorted by their sum.', 'Take j together with each later slip l. The two leave a rest up to the gap, and every pair in the map with that sum completes a group.', 'Only when j is done with all later slips, store its own pairs with the slips in front of it. Then j moves on.'],
      right: 'Take any four slips that fit, in the order in which they lie. When j stands on the third, the pair of the first two has been stored before, because the second was j at an earlier time. So the lookup with the fourth finds it. And as stored pairs lie in front of j, no slip can be used twice.',
      use: 'When there are many slips and only few groups fit. It needs room for all pairs, and with many equal amounts it does the same work again and again.',
      views: { slips: { type: 'row', label: 'slips' }, pairs: { type: 'map', label: 'pairs in front of j: sum → amounts' }, found: { type: 'set', label: 'found' } },
      *steps({ slips, gap }) {
        const n = slips.length, pairs = new Map(), found = new Map()
        const list = () => [...pairs].map(([sum, set]) => [sum, [...set].map((x) => `${x} and ${sum - x}`).join(', ')])
        const cells = () => [...found.keys()]
        for (let j = 0; j < n; j++) {
          for (let l = j + 1; l < n && pairs.size; l++) {
            const need = gap - slips[j] - slips[l], hit = pairs.has(need), keys = []
            let fresh = 0
            for (const x of pairs.get(need) ?? []) {
              const group = inOrder([x, need - x, slips[j], slips[l]]), key = group.join(', ')
              if (!found.has(key)) fresh++
              found.set(key, group)
              keys.push(key)
            }
            yield {
              at: hit ? ['need', 'found'] : 'need',
              say: `${slips[j]} and ${slips[l]} leave ${need} for the other pair. ${hit ? (fresh ? `There is one, so write the group down.` : 'There is one, but the group is known.') : 'No pair in the map has that sum.'}`,
              vars: { gap, need },
              slips: { cells: slips, at: { j, l }, tone: { now: [j], [hit ? 'good' : 'pair']: [l] } },
              pairs: { pairs: list(), tone: hit ? { good: [need] } : {} },
              found: { cells: cells(), tone: hit ? { [fresh ? 'good' : 'kept']: keys } : {} },
            }
          }
          if (j === n - 1) break
          const sums = []
          for (let i = 0; i < j; i++) {
            const sum = slips[i] + slips[j]
            if (!pairs.has(sum)) pairs.set(sum, new Set())
            pairs.get(sum).add(Math.min(slips[i], slips[j]))
            sums.push(sum)
          }
          yield {
            at: j ? ['before', 'store'] : 'before',
            say: j === 0 ? `Wanted are two pairs that make ${gap} together. Nothing lies in front of ${slips[0]}, so there is no pair to store yet.` : `Write ${slips[j]} into the map with ${j === 1 ? 'the slip' : j === 2 ? 'both slips' : `each of the ${j} slips`} in front of it, under the sum of the pair. Later slips can look ${j === 1 ? 'it' : 'them'} up.`,
            vars: { gap },
            slips: { cells: slips, at: { j }, tone: { now: [j], pair: range(0, j) } },
            pairs: { pairs: list(), tone: { now: [...new Set(sums)] } },
            found: { cells: cells() },
          }
        }
        yield { at: 'end', say: found.size ? `The last slip has no later partner. The set holds ${groups(found.size)}.` : 'The last slip has no later partner. Nothing was found, so the answer is an empty list.', vars: { gap }, slips: { cells: slips }, found: { cells: cells(), tone: { good: cells() } } }
        return [...found.values()]
      },
      code: {
        python: `
def four_slips(slips, gap):
    pairs, found = {}, set()
    for j, third in enumerate(slips):
        for fourth in slips[j + 1:]:
            need = gap - third - fourth                       #@ need
            for x in pairs.get(need, ()):
                group = sorted((x, need - x, third, fourth))
                found.add(tuple(group))                       #@ found
        for first in slips[:j]:                               #@ before
            smaller = min(first, third)
            pairs.setdefault(first + third, set()).add(smaller)  #@ store
    return [list(group) for group in found]                   #@ end
`,
        js: `
function fourSlips(slips, gap) {
  const pairs = new Map(), found = new Map();
  for (let j = 0; j < slips.length; j++) {
    for (let l = j + 1; l < slips.length; l++) {
      const need = gap - slips[j] - slips[l];               //@ need
      for (const x of pairs.get(need) || []) {
        const group = [x, need - x, slips[j], slips[l]];
        group.sort((a, b) => a - b);
        found.set(group.join(), group);                     //@ found
      }
    }
    for (let i = 0; i < j; i++) {                           //@ before
      const sum = slips[i] + slips[j];
      if (!pairs.has(sum)) pairs.set(sum, new Set());
      pairs.get(sum).add(Math.min(slips[i], slips[j]));     //@ store
    }
  }
  return [...found.values()];                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] fourSlips(int[] slips, long gap) {
    Map<Long, Set<Integer>> pairs = new HashMap<>();
    Map<String, int[]> found = new HashMap<>();
    for (int j = 0; j < slips.length; j++) {
      for (int l = j + 1; l < slips.length; l++) {
        long need = gap - slips[j] - slips[l];              //@ need
        for (int x : pairs.getOrDefault(need, Set.of())) {
          int[] group = {x, (int) (need - x), slips[j], slips[l]};
          Arrays.sort(group);
          found.put(Arrays.toString(group), group);         //@ found
        }
      }
      for (int i = 0; i < j; i++) {                         //@ before
        long sum = (long) slips[i] + slips[j];
        int smaller = Math.min(slips[i], slips[j]);
        pairs.computeIfAbsent(sum, s -> new HashSet<>()).add(smaller);  //@ store
      }
    }
    return found.values().toArray(new int[0][]);            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <unordered_map>
#include <vector>
using namespace std;

vector<vector<int>> fourSlips(const vector<int>& slips, long long gap) {
  unordered_map<long long, set<int>> pairs;
  set<vector<int>> found;
  int n = slips.size();
  for (int j = 0; j < n; j++) {
    for (int l = j + 1; l < n; l++) {
      long long need = gap - slips[j] - slips[l];           //@ need
      auto spot = pairs.find(need);
      if (spot == pairs.end()) continue;
      for (int x : spot->second) {
        vector<int> group = {x, (int)(need - x), slips[j], slips[l]};
        sort(group.begin(), group.end());
        found.insert(group);                                //@ found
      }
    }
    for (int i = 0; i < j; i++) {                           //@ before
      long long sum = 0LL + slips[i] + slips[j];
      pairs[sum].insert(min(slips[i], slips[j]));           //@ store
    }
  }
  return vector<vector<int>>(found.begin(), found.end());   //@ end
}
`,
      },
    },
    {
      id: 'hold-two-close-in',
      name: 'Sort, hold two, close in with two',
      time: 'O(n³)', space: 'O(n)',
      cost: 'Two loops hold the two smaller slips, that is about n² / 2 pairs. For each pair the two ends take at most n steps together. Only the sorted copy is stored besides the answer.',
      idea: [
        'Put the slips in order. Two loops hold the smallest and the second smallest of the group, i and j. One finger stands right behind them, the other on the last slip.',
        'Add the four. With too little the left finger moves up, with too much the right one moves down. If it fits, write the group down and move both.',
        'Equal amounts lie side by side now. In each role, take only the first of them: i skips an amount that i had just before, j one that j had just before, and the left finger does the same after a hit.',
      ],
      right: 'With i and j held, a sum that is too small shows that the left slip fails even with its largest partner, so it can go. Too large, and the right one can go for the same reason. An amount that comes back in the same role would find the same groups again, so skipping it loses nothing. In another role it may be used, and it is: j can be equal to i.',
      use: 'The usual choice. It needs little room, brings no group twice, and its time does not depend on how many groups fit.',
      views: { sorted: { type: 'row', label: 'slips in order' }, found: { type: 'set', label: 'found' } },
      *steps({ slips, gap }) {
        const sorted = inOrder(slips), n = sorted.length, found = [], names = () => found.map((g) => g.join(', '))
        yield { at: 'sort', say: `Wanted are four slips that make ${gap}. Lay them in order: further right means a larger sum, and equal amounts are neighbours.`, vars: { gap }, sorted: { cells: sorted }, found: { cells: [] } }
        for (let i = 0; i < n - 3; i++) {
          if (i && sorted[i] === sorted[i - 1]) {
            yield { at: 'first', say: `i held another ${sorted[i]} just before and found every group that begins with it. So i moves on.`, vars: { gap }, sorted: { cells: sorted, at: { i }, tone: { gone: range(0, i), bad: [i] } }, found: { cells: names() } }
            continue
          }
          for (let j = i + 1; j < n - 2; j++) {
            if (j > i + 1 && sorted[j] === sorted[j - 1]) {
              yield { at: 'second', say: `j held another ${sorted[j]} beside ${sorted[i]} just before and found every group with these two. So j moves on.`, vars: { gap }, sorted: { cells: sorted, at: { i, j }, tone: { gone: range(0, j).filter((x) => x !== i), now: [i], bad: [j] } }, found: { cells: names() } }
              continue
            }
            let lo = j + 1, hi = n - 1
            const out = () => range(0, n).filter((x) => x !== i && x !== j && (x < lo || x > hi))
            while (lo < hi) {
              const sum = sorted[i] + sorted[j] + sorted[lo] + sorted[hi], text = `${plus(sorted[i], sorted[j], sorted[lo], sorted[hi])} = ${sum}`
              const draw = (at, say, tone, gone = out()) => ({ at, say, vars: { gap, sum }, sorted: { cells: sorted, at: { i, j, lo, hi }, tone: { gone, now: [i, j], ...tone } }, found: { cells: names(), tone: at === 'found' ? { good: names().slice(-1) } : {} } })
              if (sum < gap) { yield draw('small', `${text}, ${gap - sum} too little. If ${sorted[lo]} fails with ${sorted[hi]}, the largest one left, it fails with all others. So lo moves up.`, { bad: [lo], pair: [hi] }); lo++ }
              else if (sum > gap) { yield draw('large', `${text}, ${sum - gap} too much. If ${sorted[hi]} is too large beside ${sorted[lo]}, the smallest one left, it always is. So hi moves down.`, { bad: [hi], pair: [lo] }); hi-- }
              else {
                found.push([sorted[i], sorted[j], sorted[lo], sorted[hi]])
                yield draw('found', `${text}. That is the gap. Write the group down and move both ends.`, { now: [], good: [i, j, lo, hi] })
                lo++
                hi--
                while (lo < hi && sorted[lo] === sorted[lo - 1]) {
                  yield { at: 'third', say: `At lo lies another ${sorted[lo]}. It would give the same group, so lo moves past it.`, vars: { gap }, sorted: { cells: sorted, at: { i, j, lo, hi }, tone: { gone: out(), now: [i, j], bad: [lo], pair: [hi] } }, found: { cells: names() } }
                  lo++
                }
              }
            }
          }
        }
        yield { at: 'end', say: found.length ? `Every pair was held. The answer has ${groups(found.length)}.` : 'Every pair was held and nothing fitted. The answer is an empty list.', vars: { gap }, sorted: { cells: sorted }, found: { cells: names(), tone: { good: names() } } }
        return found
      },
      code: {
        python: `
def four_slips(slips, gap):
    s = sorted(slips)                                          #@ sort
    n, found = len(s), []
    for i in range(n - 3):
        if i > 0 and s[i] == s[i - 1]:                         #@ first
            continue                                           #@ first
        for j in range(i + 1, n - 2):
            if j > i + 1 and s[j] == s[j - 1]:                 #@ second
                continue                                       #@ second
            lo, hi, need = j + 1, n - 1, gap - s[i] - s[j]
            while lo < hi:
                pair = s[lo] + s[hi]
                if pair < need:
                    lo += 1                                    #@ small
                elif pair > need:
                    hi -= 1                                    #@ large
                else:
                    found.append([s[i], s[j], s[lo], s[hi]])   #@ found
                    lo += 1                                    #@ found
                    hi -= 1                                    #@ found
                    while lo < hi and s[lo] == s[lo - 1]:
                        lo += 1                                #@ third
    return found                                               #@ end
`,
        js: `
function fourSlips(slips, gap) {
  const s = [...slips].sort((a, b) => a - b);                  //@ sort
  const n = s.length, found = [];
  for (let i = 0; i < n - 3; i++) {
    if (i > 0 && s[i] === s[i - 1]) continue;                  //@ first
    for (let j = i + 1; j < n - 2; j++) {
      if (j > i + 1 && s[j] === s[j - 1]) continue;            //@ second
      let lo = j + 1, hi = n - 1;
      while (lo < hi) {
        const sum = s[i] + s[j] + s[lo] + s[hi];
        if (sum < gap) lo++;                                   //@ small
        else if (sum > gap) hi--;                              //@ large
        else {
          found.push([s[i], s[j], s[lo], s[hi]]);              //@ found
          lo++;                                                //@ found
          hi--;                                                //@ found
          while (lo < hi && s[lo] === s[lo - 1]) lo++;         //@ third
        }
      }
    }
  }
  return found;                                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] fourSlips(int[] slips, long gap) {
    int[] s = slips.clone();
    Arrays.sort(s);                                            //@ sort
    int n = s.length;
    List<int[]> found = new ArrayList<>();
    for (int i = 0; i < n - 3; i++) {
      if (i > 0 && s[i] == s[i - 1]) continue;                 //@ first
      for (int j = i + 1; j < n - 2; j++) {
        if (j > i + 1 && s[j] == s[j - 1]) continue;           //@ second
        int lo = j + 1, hi = n - 1;
        while (lo < hi) {
          long sum = (long) s[i] + s[j] + s[lo] + s[hi];
          if (sum < gap) lo++;                                 //@ small
          else if (sum > gap) hi--;                            //@ large
          else {
            found.add(new int[]{s[i], s[j], s[lo], s[hi]});    //@ found
            lo++;                                              //@ found
            hi--;                                              //@ found
            while (lo < hi && s[lo] == s[lo - 1]) lo++;        //@ third
          }
        }
      }
    }
    return found.toArray(new int[0][]);                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> fourSlips(vector<int> s, long long gap) {
  sort(s.begin(), s.end());                                    //@ sort
  int n = s.size();
  vector<vector<int>> found;
  for (int i = 0; i < n - 3; i++) {
    if (i > 0 && s[i] == s[i - 1]) continue;                   //@ first
    for (int j = i + 1; j < n - 2; j++) {
      if (j > i + 1 && s[j] == s[j - 1]) continue;             //@ second
      int lo = j + 1, hi = n - 1;
      while (lo < hi) {
        long long sum = 0LL + s[i] + s[j] + s[lo] + s[hi];
        if (sum < gap) lo++;                                   //@ small
        else if (sum > gap) hi--;                              //@ large
        else {
          found.push_back({s[i], s[j], s[lo], s[hi]});         //@ found
          lo++;                                                //@ found
          hi--;                                                //@ found
          while (lo < hi && s[lo] == s[lo - 1]) lo++;          //@ third
        }
      }
    }
  }
  return found;                                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lists a group again for other slips with the same amounts',
      js: `
function fourSlips(slips, gap) {
  const found = [], n = slips.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++)
        for (let l = k + 1; l < n; l++)
          if (slips[i] + slips[j] + slips[k] + slips[l] === gap) found.push([slips[i], slips[j], slips[k], slips[l]]);
  return found;
}
`,
    },
    {
      name: 'Keeps only one slip of each amount',
      js: `
function fourSlips(slips, gap) {
  const s = [...new Set(slips)], found = [], n = s.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++)
        for (let l = k + 1; l < n; l++)
          if (s[i] + s[j] + s[k] + s[l] === gap) found.push([s[i], s[j], s[k], s[l]]);
  return found;
}
`,
    },
    {
      name: 'Skips the second slip when it is equal to the first',
      js: `
function fourSlips(slips, gap) {
  const s = [...slips].sort((a, b) => a - b), n = s.length, found = [];
  for (let i = 0; i < n - 3; i++) {
    if (i > 0 && s[i] === s[i - 1]) continue;
    for (let j = i + 1; j < n - 2; j++) {
      if (s[j] === s[j - 1]) continue;
      let lo = j + 1, hi = n - 1;
      while (lo < hi) {
        const sum = s[i] + s[j] + s[lo] + s[hi];
        if (sum < gap) lo++;
        else if (sum > gap) hi--;
        else {
          found.push([s[i], s[j], s[lo], s[hi]]);
          lo++; hi--;
          while (lo < hi && s[lo] === s[lo - 1]) lo++;
        }
      }
    }
  }
  return found;
}
`,
    },
    {
      name: 'Adds the four amounts in 32 bits',
      js: `
function fourSlips(slips, gap) {
  const s = [...slips].sort((a, b) => a - b), n = s.length, found = new Map();
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++)
        for (let l = k + 1; l < n; l++) {
          const sum = (s[i] + s[j] + s[k] + s[l]) | 0;
          if (sum === gap) found.set([s[i], s[j], s[k], s[l]].join(), [s[i], s[j], s[k], s[l]]);
        }
  return [...found.values()];
}
`,
    },
  ],
  mistakes: [
    { title: 'The same group more than once', text: 'Two slips over the same amount lead to equal groups. Either sort each group and keep it in a set, or sort the slips and skip an amount that had the same role just before.', wrong: 'Lists a group again for other slips with the same amounts', shows: { slips: [1, 2, 3, 4, 4], gap: 10 } },
    { title: 'Throwing double slips away', text: 'Two slips over 1 are two slips, and a group may need both. Only equal groups are too many, not equal amounts.', wrong: 'Keeps only one slip of each amount', shows: { slips: [2, 2, 6, 7], gap: 17 } },
    { title: 'Skipping one step too early', text: 'The test for the second slip has to begin at `j > i + 1`. Without that, j is compared with the slip that i holds, and every group whose two smallest amounts are equal gets lost.', wrong: 'Skips the second slip when it is equal to the first', shows: { slips: [0, 0, 3, 5], gap: 8 } },
    { title: 'A sum that does not fit into 32 bits', text: 'In Java and C++ the sum of four `int` values is an `int` again and runs over at about 2.1 billion. Turn the first one into a 64-bit number before you add. JavaScript and Python have no such trouble here.' },
    { title: 'Using a slip in both pairs', text: 'If all pairs are stored first and then matched, a pair can meet another one that shares a slip with it. Store only pairs that lie completely in front of the two slips in your hand.' },
  ],
  questions: [
    { q: 'How does this go on for five or six numbers?', a: 'Each further number costs one more loop around the same core. So k numbers take n to the power of k − 1. A recursion that holds one number per level and ends with the two fingers saves you from writing the loops by hand.' },
    { q: 'Can the loops stop early?', a: 'Yes. If the four smallest slips from i on already make more than the gap, nothing further right can fit, and i is done. If i with the three largest makes too little, this i can be skipped. The same tests work for j.' },
    { q: 'Why does nobody always use the pairs in a map?', a: 'With few groups that fit it is the fastest way. But the map holds up to n² / 2 pairs, and with many hits most of the time goes into building the same groups again.' },
    { q: 'What if only the number of groups of places is wanted?', a: 'Then nothing has to be written down. Store for each sum how many pairs in front of j have it, and add that count for each lookup. That takes n² steps, however many groups there are.' },
  ],
  related: ['three-numbers-with-sum-zero', 'three-numbers-closest-to-a-target', 'pair-with-given-sum'],
}
