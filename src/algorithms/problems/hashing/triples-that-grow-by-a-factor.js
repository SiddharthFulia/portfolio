const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const sets = (n) => count(n, 'set')
const ofWeight = (n, w) => `${n ? count(n, 'bell') : 'no bell'} of weight ${w}`

export default {
  rank: 686,
  title: 'Triples that grow by a factor',
  also: ['count triplets', 'geometric triplets', 'triplets with common ratio'],
  level: 'medium',
  tags: ['hash map', 'counting'],
  topics: ['hash-tables'],
  about: 'Count the groups of three from left to right in which each number is r times as large as the one before.',

  task: [
    'Bells hang side by side in a tower. `weights` lists how heavy they are, from left to right. For a chime three bells are rung one after the other, always from left to right, and each has to be `r` times as heavy as the one rung before it.',
    'Other bells may hang between the three. Return how many different sets of three bells can be rung like this. Two bells of the same weight are still two bells.',
  ],
  call: {
    name: 'chimes',
    takes: {
      weights: { type: 'int[]', label: 'Weights of the bells', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 9 },
      r: { type: 'int', label: 'Factor, r', min: 1, max: 1000, most: 1000 },
    },
    gives: 'long',
  },
  examples: [
    { in: { weights: [1, 2, 1, 2, 4, 4, 8], r: 2 }, out: 10, why: 'Six sets weigh 1, 2, 4, and four sets weigh 2, 4, 8. The second 2 alone is the middle of four sets: two bells of 1 before it, two of 4 after it.' },
    { in: { weights: [5, 5, 5, 5], r: 1 }, out: 4, why: 'With the factor 1 all three have to be equally heavy. From four bells you can leave out any one.' },
    { in: { weights: [9, 3, 1], r: 3 }, out: 0, why: 'The weights would fit, but from right to left.' },
    { in: { weights: [2, 3, 6, 9, 18], r: 3 }, out: 1, why: 'Only 2, 6, 18. For 3 and 9 the bell with 27 is missing.' },
  ],
  limits: [
    { is: '1 to 100,000 bells', so: 'If all are equally heavy and r is 1, there are more than 166 trillion sets. They cannot be listed one by one, only counted.' },
    { is: 'Weights between 1 and 1,000,000,000', so: 'A list with a place for each weight would be too large. A map holds only the weights that occur.' },
    { is: 'r between 1 and 1,000', so: 'A weight times r can be 1 trillion. That does not fit into 32 bits, so take 64-bit numbers for it.' },
  ],
  hints: [
    'Do not begin with the first bell of the three. Which of them tells you the weights of both others, one step away in each direction?',
    'Stand at the middle bell. If two fitting bells hang before it and three after it, how many sets is it the middle of?',
    'So for each bell you need two numbers: how many of weight w / r hang before it, and how many of w · r after it. How can both be known without walking to the ends each time?',
  ],
  asks: {
    views: { weights: { type: 'row', label: 'weights' } },
    *steps({ weights, r }) {
      const draw = (say, tone = {}, vars = { r }) => ({ say, vars, weights: { cells: weights, tone } })
      yield draw('Seven bells and the factor 2. Each bell of a set has to weigh twice as much as the one before it.')
      yield draw('1, 2, 4: from left to right, and it doubles twice. That is one set.', { good: [0, 1, 4] })
      yield draw('The same weights with the other 4. It is another bell, so this is another set.', { good: [0, 1, 5] })
      yield draw('The 1 at place 2 hangs behind this 2. The order is wrong, so these three do not count.', { bad: [2, 1, 4] })
      yield draw('2, 4, 8 is a set as well. It may begin with any weight.', { good: [1, 4, 6] })
      yield draw('Counting all of them gives 10 sets.', {}, { r, answer: 10 })
    },
  },
  cases: [
    { name: 'Only two bells', in: { weights: [3, 9], r: 3 } },
    { name: 'Factor 1, five equal bells', in: { weights: [4, 4, 4, 4, 4], r: 1 } },
    { name: 'Factor 1, two weights', in: { weights: [7, 3, 7, 7, 3, 3], r: 1 } },
    { name: 'Factor 1, only a pair', in: { weights: [6, 2, 6], r: 1 } },
    { name: 'A weight that cannot be divided', in: { weights: [1, 3, 6], r: 2 } },
    { name: 'One fits, one only nearly', in: { weights: [2, 5, 10, 20], r: 2 } },
    { name: 'Good and bad order mixed', in: { weights: [1, 9, 3, 9, 1, 3, 9], r: 3 } },
    { name: 'The largest numbers', in: { weights: [1, 1000, 1000000, 1000000000, 1000000000], r: 1000 } },
    { name: 'A product beyond 32 bits', in: { weights: [171798692, 858993460, 4], r: 5 } },
    { name: 'A single number', in: { weights: [7], r: 1 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 9)) {
    if (n <= 9) { const by = r.int(1, 3); return { weights: r.list(n, () => r.pick([1, by, by, by * by, by ** 3, 5])), r: by } }
    const by = r.int(2, 5), base = r.ints(40, 1, 1000)
    return { weights: r.list(n, () => r.pick(base) * by ** r.int(0, 5)), r: by }
  },
  worst: (n) => ({ weights: Array(n).fill(1000000000), r: 1 }),

  approaches: [
    {
      id: 'walk-both-ways',
      name: 'Stand at each bell and look both ways',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n bells the walk goes over all others once, to the left and to the right.',
      idea: [
        'Three loops inside each other would find each set one by one. But there can be trillions. So count them in bundles.',
        'Take a bell as the middle one, with weight w. Then the other two are known: the one before must weigh w / r and the one after w · r. Walk to the left and count the fitting ones, then to the right.',
        'Now the surprise: you do not add the two numbers. Each bell on the left goes with each one on the right. So 2 on the left and 3 on the right make 2 · 3 = 6 sets.',
      ],
      right: 'Each set has exactly one middle bell, so it is counted there and nowhere else. And for a fixed middle, any fitting bell on the left goes together with any on the right, because both only have to fit the middle.',
      use: 'For a few thousand bells. It also shows the idea that the quick ways build on.',
      views: { weights: { type: 'row', label: 'weights' } },
      *steps({ weights, r }) {
        const n = weights.length
        let total = 0
        yield { at: 'begin', say: 'Nothing is counted yet. Now take each bell as the middle one, from left to right.', vars: { r, total }, weights: { cells: weights } }
        for (let j = 0; j < n; j++) {
          const w = weights[j], left = range(0, j).filter((i) => weights[i] * r === w), right = range(j + 1, n).filter((k) => weights[k] === w * r)
          total += left.length * right.length
          yield { at: ['left', 'right', 'add'], say: `${w} in the middle. ${w % r ? `${w} / ${r} is no whole number, so nothing fits before it.` : `Before it: ${ofWeight(left.length, w / r)}.`} After it: ${ofWeight(right.length, w * r)}. So ${left.length} · ${right.length} = ${sets(left.length * right.length)}.`, vars: { r, total, j, w }, weights: { cells: weights, at: { j }, tone: { now: [j], pair: left, good: right } } }
        }
        yield { at: 'end', say: `Each bell was the middle one once. There ${total === 1 ? 'is' : 'are'} ${sets(total)}.`, vars: { r, total }, weights: { cells: weights } }
        return total
      },
      code: {
        python: `
def chimes(weights, r):
    total = 0                                    #@ begin
    for j, w in enumerate(weights):
        left = right = 0
        for i in range(j):
            left += weights[i] * r == w          #@ left
        for k in range(j + 1, len(weights)):
            right += weights[k] == w * r         #@ right
        total += left * right                    #@ add
    return total                                 #@ end
`,
        js: `
function chimes(weights, r) {
  let total = 0;                                 //@ begin
  for (let j = 0; j < weights.length; j++) {
    const w = weights[j];
    let left = 0, right = 0;
    for (let i = 0; i < j; i++) {
      if (weights[i] * r === w) left++;          //@ left
    }
    for (let k = j + 1; k < weights.length; k++) {
      if (weights[k] === w * r) right++;         //@ right
    }
    total += left * right;                       //@ add
  }
  return total;                                  //@ end
}
`,
        java: `
class Solution {
  static long chimes(int[] weights, int r) {
    long total = 0;                              //@ begin
    for (int j = 0; j < weights.length; j++) {
      long w = weights[j], left = 0, right = 0;
      for (int i = 0; i < j; i++) {
        if ((long) weights[i] * r == w) left++;  //@ left
      }
      for (int k = j + 1; k < weights.length; k++) {
        if (weights[k] == w * r) right++;        //@ right
      }
      total += left * right;                     //@ add
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long chimes(const vector<int>& weights, int r) {
  int n = weights.size();
  long long total = 0;                           //@ begin
  for (int j = 0; j < n; j++) {
    long long w = weights[j], left = 0, right = 0;
    for (int i = 0; i < j; i++) {
      if ((long long)weights[i] * r == w) left++;   //@ left
    }
    for (int k = j + 1; k < n; k++) {
      if (weights[k] == w * r) right++;          //@ right
    }
    total += left * right;                       //@ add
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'before-and-after',
      name: 'Two maps: the bells before and after',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each bell two looks and two changes in the maps. Each map holds at most one entry for each weight.',
      idea: [
        'The walks to both ends count the same bells again and again. Yet from one middle bell to the next almost nothing changes: only one bell moves from the right side to the left side.',
        'So keep two maps with the number of bells of each weight: `after` for those still to come and `before` for those already passed. At the start all bells are in `after`.',
        'At each bell: take it out of `after`, look up both numbers and multiply them, then put it into `before`.',
      ],
      right: 'While a bell is the middle one, it is in neither map. So `before` holds exactly the bells to the left of it and `after` those to the right, and the two looks give the same numbers as the two walks. This also makes r = 1 work, where a bell must not be counted as its own neighbour.',
      use: 'Whenever the middle of three decides about both others. The same picture works for sums and differences.',
      views: { weights: { type: 'row', label: 'weights' }, before: { type: 'map', label: 'before: weight → how many' }, after: { type: 'map', label: 'after: weight → how many' } },
      *steps({ weights, r }) {
        const n = weights.length, before = new Map(), after = new Map()
        for (const w of weights) after.set(w, (after.get(w) ?? 0) + 1)
        let total = 0
        yield { at: ['begin', 'fill'], say: 'All bells are still to come, so all of them are counted in the map `after`.', vars: { r, total }, weights: { cells: weights }, before: { pairs: before }, after: { pairs: after } }
        for (const [j, w] of weights.entries()) {
          after.set(w, after.get(w) - 1)
          const left = w % r ? 0 : before.get(w / r) ?? 0, right = after.get(w * r) ?? 0
          const pair = left ? range(0, j).filter((i) => weights[i] * r === w) : [], good = right ? range(j + 1, n).filter((k) => weights[k] === w * r) : []
          yield { at: ['take', 'left'], say: `The ${w} is the middle one now and leaves \`after\`. ${w % r ? `${w} / ${r} is no whole number, so nothing fits before it.` : `Before it: ${ofWeight(left, w / r)}.`}`, vars: { r, total, j, w }, weights: { cells: weights, at: { j }, tone: { now: [j], pair } }, before: { pairs: before, tone: left ? { pair: [w / r] } : {} }, after: { pairs: after, tone: { now: [w] } } }
          total += left * right
          before.set(w, (before.get(w) ?? 0) + 1)
          yield { at: ['right', 'add', 'put'], say: `After it: ${ofWeight(right, w * r)}. So ${left} · ${right} = ${sets(left * right)}. Then the ${w} goes into \`before\`.`, vars: { r, total, j, w }, weights: { cells: weights, at: { j }, tone: { now: [j], pair, good } }, before: { pairs: before, tone: { now: [w] } }, after: { pairs: after, tone: right ? { good: [w * r] } : {} } }
        }
        yield { at: 'end', say: `All bells are passed. There ${total === 1 ? 'is' : 'are'} ${sets(total)}.`, vars: { r, total }, weights: { cells: weights }, before: { pairs: before }, after: { pairs: after } }
        return total
      },
      code: {
        python: `
from collections import Counter

def chimes(weights, r):
    total = 0                                    #@ begin
    before, after = Counter(), Counter(weights)  #@ fill
    for w in weights:
        after[w] -= 1                            #@ take
        left = before[w // r] if w % r == 0 else 0   #@ left
        right = after[w * r]                     #@ right
        total += left * right                    #@ add
        before[w] += 1                           #@ put
    return total                                 #@ end
`,
        js: `
function chimes(weights, r) {
  let total = 0;                                 //@ begin
  const before = new Map(), after = new Map();
  for (const w of weights) {
    after.set(w, (after.get(w) ?? 0) + 1);       //@ fill
  }
  for (const w of weights) {
    after.set(w, after.get(w) - 1);              //@ take
    const left = before.get(w / r) ?? 0;         //@ left
    const right = after.get(w * r) ?? 0;         //@ right
    total += left * right;                       //@ add
    const same = before.get(w) ?? 0;
    before.set(w, same + 1);                     //@ put
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long chimes(int[] weights, int r) {
    long total = 0;                              //@ begin
    Map<Long, Long> before = new HashMap<>(), after = new HashMap<>();
    for (long w : weights) {
      after.merge(w, 1L, Long::sum);             //@ fill
    }
    for (long w : weights) {
      after.merge(w, -1L, Long::sum);            //@ take
      long left = w % r == 0 ? before.getOrDefault(w / r, 0L) : 0;   //@ left
      long right = after.getOrDefault(w * r, 0L);   //@ right
      total += left * right;                     //@ add
      before.merge(w, 1L, Long::sum);            //@ put
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long chimes(const vector<int>& weights, int r) {
  long long total = 0;                           //@ begin
  unordered_map<long long, long long> before, after;
  for (int w : weights) {
    after[w]++;                                  //@ fill
  }
  for (long long w : weights) {
    after[w]--;                                  //@ take
    long long left = w % r == 0 && before.count(w / r) ? before[w / r] : 0;   //@ left
    long long right = after.count(w * r) ? after[w * r] : 0;   //@ right
    total += left * right;                       //@ add
    before[w]++;                                 //@ put
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'waiting-pairs',
      name: 'Let bells and pairs wait for the next one',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each bell two looks and two changes in the maps, as before. But nothing has to be known about the bells that are still to come.',
      idea: [
        'Another way to see it: every bell waits for a heavier partner. A bell with weight 2 and r = 2 waits for a 4. Once the 4 comes, the two are a pair, and the pair waits for an 8.',
        'Keep two maps from the weight that is waited for to a number: `singles` for bells that wait for their second, `pairs` for pairs that wait for their third.',
        'When a bell with weight w comes, first complete all `pairs` that wait for w: so many sets are done. Then all `singles` that wait for w become pairs, waiting for w · r. Last, the bell itself begins to wait for w · r.',
      ],
      right: 'Each set is counted at the moment its third bell comes. Its first bell was waiting by then, and its second had made a pair of it. The order of the three steps matters when r is 1: a bell must not use itself as the second or third one, so it completes before it waits.',
      use: 'When the bells arrive one by one and nobody knows the rest. And with three maps instead of two it counts groups of four.',
      views: { weights: { type: 'row', label: 'weights' }, singles: { type: 'map', label: 'singles: waited-for weight → bells' }, pairs: { type: 'map', label: 'pairs: waited-for weight → pairs' } },
      *steps({ weights, r }) {
        const n = weights.length, singles = new Map(), pairs = new Map()
        let total = 0
        yield { at: 'begin', say: 'Nobody is waiting yet.', vars: { r, total }, weights: { cells: weights }, singles: { pairs: singles }, pairs: { pairs: pairs } }
        for (const [j, w] of weights.entries()) {
          const done = pairs.get(w) ?? 0, next = singles.get(w) ?? 0, tone = { gone: range(0, j), now: [j] }
          total += done
          yield { at: 'done', say: `The next bell weighs ${w}. ${done ? `${count(done, 'pair was', 'pairs were')} waiting for that, so ${count(done, 'set is', 'sets are')} complete.` : 'No pair was waiting for that.'}`, vars: { r, total, j, w }, weights: { cells: weights, at: { j }, tone }, singles: { pairs: singles }, pairs: { pairs: pairs, tone: done ? { good: [w] } : {} } }
          if (next) pairs.set(w * r, (pairs.get(w * r) ?? 0) + next)
          singles.set(w * r, (singles.get(w * r) ?? 0) + 1)
          yield { at: ['pair', 'single'], say: `${next ? `${count(next, 'single bell')} waited for weight ${w}: ${count(next, 'new pair')}, waiting for ${w * r} now.` : `No single bell waited for weight ${w}, so there is no new pair.`} The ${w} itself begins to wait for ${w * r} too.`, vars: { r, total, j, w }, weights: { cells: weights, at: { j }, tone }, singles: { pairs: singles, tone: { pair: next && r > 1 ? [w] : [], now: [w * r] } }, pairs: { pairs: pairs, tone: next ? { now: [w * r] } : {} } }
        }
        yield { at: 'end', say: `No bell is left. ${count(total, 'set was', 'sets were')} completed. Whoever still waits gets nothing.`, vars: { r, total }, weights: { cells: weights, tone: { gone: range(0, n) } }, singles: { pairs: singles }, pairs: { pairs: pairs } }
        return total
      },
      code: {
        python: `
from collections import defaultdict

def chimes(weights, r):
    singles, pairs = defaultdict(int), defaultdict(int)   #@ begin
    total = 0                                    #@ begin
    for w in weights:
        total += pairs[w]                        #@ done
        pairs[w * r] += singles[w]               #@ pair
        singles[w * r] += 1                      #@ single
    return total                                 #@ end
`,
        js: `
function chimes(weights, r) {
  const singles = new Map(), pairs = new Map();  //@ begin
  let total = 0;                                 //@ begin
  const raise = (map, key, by) => map.set(key, (map.get(key) ?? 0) + by);
  for (const w of weights) {
    total += pairs.get(w) ?? 0;                  //@ done
    raise(pairs, w * r, singles.get(w) ?? 0);    //@ pair
    raise(singles, w * r, 1);                    //@ single
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long chimes(int[] weights, int r) {
    Map<Long, Long> singles = new HashMap<>(), pairs = new HashMap<>();   //@ begin
    long total = 0;                              //@ begin
    for (long w : weights) {
      total += pairs.getOrDefault(w, 0L);        //@ done
      long ready = singles.getOrDefault(w, 0L);
      pairs.merge(w * r, ready, Long::sum);      //@ pair
      singles.merge(w * r, 1L, Long::sum);       //@ single
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long chimes(const vector<int>& weights, int r) {
  unordered_map<long long, long long> singles, pairs;   //@ begin
  long long total = 0;                           //@ begin
  for (long long w : weights) {
    total += pairs[w];                           //@ done
    pairs[w * r] += singles[w];                  //@ pair
    singles[w * r]++;                            //@ single
  }
  return total;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Multiplies the numbers of all bells, whatever their order',
      js: `
function chimes(weights, r) {
  const many = new Map();
  for (const w of weights) many.set(w, (many.get(w) ?? 0) + 1);
  let total = 0;
  for (const [w, c] of many) {
    if (r === 1) total += (c * (c - 1) * (c - 2)) / 6;
    else total += (many.get(w / r) ?? 0) * c * (many.get(w * r) ?? 0);
  }
  return total;
}
`,
    },
    {
      name: 'Adds the two sides instead of multiplying them',
      js: `
function chimes(weights, r) {
  let total = 0;
  for (let j = 0; j < weights.length; j++) {
    const left = weights.slice(0, j).filter((w) => w * r === weights[j]).length;
    const right = weights.slice(j + 1).filter((w) => w === weights[j] * r).length;
    if (left && right) total += left + right;
  }
  return total;
}
`,
    },
    {
      name: 'Rounds the weight down when it cannot be divided by r',
      js: `
function chimes(weights, r) {
  const before = new Map(), after = new Map();
  let total = 0;
  for (const w of weights) after.set(w, (after.get(w) ?? 0) + 1);
  for (const w of weights) {
    after.set(w, after.get(w) - 1);
    total += (before.get(Math.floor(w / r)) ?? 0) * (after.get(w * r) ?? 0);
    before.set(w, (before.get(w) ?? 0) + 1);
  }
  return total;
}
`,
    },
    {
      name: 'Lets a bell wait before it completes anything',
      js: `
function chimes(weights, r) {
  const singles = new Map(), pairs = new Map();
  const raise = (map, key, by) => map.set(key, (map.get(key) ?? 0) + by);
  let total = 0;
  for (const w of weights) {
    raise(singles, w * r, 1);
    raise(pairs, w * r, singles.get(w) ?? 0);
    total += pairs.get(w) ?? 0;
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the order', text: 'Counting each weight once for the whole row and multiplying also finds sets that would have to be rung from right to left. What counts is how many hang before and after the middle bell.', wrong: 'Multiplies the numbers of all bells, whatever their order', shows: { weights: [2, 1, 4], r: 2 } },
    { title: 'Adding left and right', text: 'With two bells on the left and three on the right you can choose the left one in two ways, and for each of them the right one in three. That is 2 · 3, not 2 + 3.', wrong: 'Adds the two sides instead of multiplying them', shows: { weights: [1, 1, 2, 4, 4, 4], r: 2 } },
    { title: 'Dividing without a look at the remainder', text: 'For the 3 and r = 2 there is no bell that fits before it. But whole-number division gives 1, and a bell of 1 would be counted. Check that `w % r` is 0.', wrong: 'Rounds the weight down when it cannot be divided by r', shows: { weights: [1, 3, 6], r: 2 } },
    { title: 'A bell as its own partner', text: 'With r = 1 a bell waits for its own weight. If you add it to the maps first and look afterwards, it finds itself. So look first and add afterwards.', wrong: 'Lets a bell wait before it completes anything', shows: { weights: [5, 5], r: 1 } },
    { title: 'A product that is too large', text: 'In Java and C++ 858,993,460 · 5 turns into 4 if it is kept in 32 bits, and a bell with the weight 4 would seem to fit. Multiply as a 64-bit number.' },
  ],
  questions: [
    { q: 'Why begin with the middle one?', a: 'From the first bell the third is two steps away, and in between you need a fitting second one. From the middle both others are one step away, and they do not depend on each other. That is why their numbers can be multiplied.' },
    { q: 'What changes for groups of four?', a: 'The waiting way only needs one more map: pairs become threes that wait for a fourth bell. Go from the longest groups to the shortest at each bell, so that it does not use itself.' },
    { q: 'What about three numbers with equal steps, such as 3, 5, 7?', a: 'The same with a difference d instead of a factor: look for w − d before and w + d after. Division falls away, and with it the question of the remainder.' },
    { q: 'How do I list the sets instead of counting them?', a: 'Keep the places in the maps, not only the numbers, and combine each place on the left with each on the right. That takes as long as there are sets, and there can be a great many.' },
  ],
  related: ['count-pairs-with-given-difference', 'count-equal-pairs', 'four-lists-that-sum-to-zero', 'pairs-that-keep-their-distance'],
}
