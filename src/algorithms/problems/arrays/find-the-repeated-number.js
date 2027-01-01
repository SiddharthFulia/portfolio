const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))

// The places that are reached from place 0, drawn as a way that leads into a circle
function trail(keys) {
  const way = [], at = new Map()
  let i = 0
  while (!at.has(i)) { at.set(i, way.length); way.push(i); i = keys[i] }
  const door = at.get(i), round = way.length - door, high = Math.max(0.7, round / 5), wide = high * 1.7
  // An odd circle is tilted, or an arrow would come in from straight above, where the names of the walkers stand
  const tilt = round % 2 && round > 1 ? Math.PI / (2 * round) : 0
  const pos = way.map((_, k) => {
    if (k < door) return [(k - door) * 0.95 - wide * Math.cos(tilt), (door > 3 && k % 2 !== door % 2 ? -0.55 : 0) - high * Math.sin(tilt)]
    const a = Math.PI + tilt + (2 * Math.PI * (k - door)) / round
    return [wide * Math.cos(a), high * Math.sin(a)]
  })
  return { nodes: way, edges: way.map((p, k) => [k, at.get(keys[p])]), pos, node: (p) => at.get(p) }
}

export default {
  rank: 186,
  title: 'Find the repeated number',
  known: ["Floyd's cycle finding", 'tortoise and hare'],
  also: ['find the duplicate number', 'duplicate in an array of n + 1 integers'],
  level: 'medium',
  sections: ['two-pointers', 'linked-lists'],
  tags: ['cycle finding', 'fast and slow pointers', 'binary search', 'hash set'],
  topics: ['arrays', 'linked-lists', 'searching'],
  about: 'A list of n + 1 numbers from 1 to n holds exactly one value more than once. Find it without changing the list.',

  task: [
    'A swimming pool has lockers with the numbers 1 to n, and n + 1 keys hang on the board. So at least one locker has more than one key. You get the numbers on the keys as a list `keys`, in the order in which they hang.',
    'Exactly one number occurs more than once, twice or even more often. Return this number. Some lockers may have no key at all.',
    'The keys stay on their hooks: the list has to be the same afterwards. Can you do it without storing more than a few numbers?',
  ],
  call: {
    name: 'doubleKey',
    takes: { keys: { type: 'int[]', label: 'Numbers on the keys', min: 1, max: 99999, least: 2, upTo: 100000, most: 8, stays: true } },
    gives: 'int',
    valid({ keys }) {
      const n = keys.length - 1, far = keys.find((x) => x > n)
      if (far !== undefined) return `Numbers on the keys: with ${n + 1} keys only 1 to ${n} are allowed, not ${far}.`
      const seen = new Set(), twice = new Set()
      for (const x of keys) (seen.has(x) ? twice : seen).add(x)
      if (twice.size !== 1) return `Numbers on the keys: exactly one number has to occur more than once, here ${twice.size} do.`
    },
  },
  examples: [
    { in: { keys: [3, 6, 4, 1, 5, 2, 4] }, out: 4, why: '7 keys for the lockers 1 to 6. The 4 hangs at place 2 and at place 6, all others are there once.' },
    { in: { keys: [2, 5, 2, 1, 2, 3] }, out: 2, why: 'The 2 is there three times. In return locker 4 has no key.' },
    { in: { keys: [1, 1] }, out: 1, why: 'Two keys, but only the number 1 to choose from.' },
  ],
  limits: [
    { is: '2 to 100,000 keys', so: 'Comparing all pairs would be about 5 billion comparisons.' },
    { is: 'With n + 1 keys every number is from 1 to n', so: 'Each number is a place in the list as well. The last way lives on that.', met: ({ keys }) => keys.includes(keys.length - 1) },
  ],
  hints: [
    'Nothing says that you have to compare keys with each other. Which numbers can the answer be?',
    'Count how many keys have a number of at most 3. What do you know if there are four or more?',
    'Read each number as an arrow: from place i to place `keys[i]`. What happens at a place to which two arrows lead?',
  ],
  asks: {
    views: { keys: { type: 'row', label: 'keys on the board' } },
    *steps({ keys }) {
      const draw = (say, tone = {}) => ({ say, keys: { cells: keys, tone } })
      yield draw('Seven keys hang on the board. The lockers have the numbers 1 to 6.')
      yield draw('Six lockers and seven keys: at least one number has to be there more than once.')
      yield draw('The 5 is there once. It is not the one.', { bad: [4] })
      yield draw('The 4 is there twice, at place 2 and at place 6. It is the only number like that.', { good: [2, 6] })
      yield draw('Asked for is the number on the key, 4, and not its place. No key may be moved.', { good: [2, 6] })
    },
  },
  hidden: [
    { name: 'Every key the same', in: { keys: [2, 2, 2, 2] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'In order, the last one double', in: { keys: [1, 2, 3, 4, 4] }, breaks: 'Code that halves with “at least mid” in place of “more than mid”.', catches: ['Halves with “at least mid” in place of “more than mid”'] },
    { name: 'In order, the first one double', in: { keys: [1, 1, 2, 3, 4] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The largest number is double', in: { keys: [5, 1, 4, 5, 2, 3] }, breaks: 'Code that takes the place where slow and fast meet for the answer.', catches: ['Sorts the list itself, although it has to stay', 'Takes the place where slow and fast meet for the answer', 'Halves with “at least mid” in place of “more than mid”'] },
    { name: 'Far apart', in: { keys: [3, 5, 1, 2, 4, 6, 3] }, breaks: 'Code that sorts the list itself, although it has to stay.', catches: ['Sorts the list itself, although it has to stay', 'Takes the place where slow and fast meet for the answer', 'Halves with “at least mid” in place of “more than mid”'] },
    { name: 'Three times, two lockers without a key', in: { keys: [5, 3, 5, 1, 5, 6, 7, 4] }, breaks: 'Code that subtracts the sum of 1 to n.', catches: ['Subtracts the sum of 1 to n', 'Sorts the list itself, although it has to stay', 'Takes the place where slow and fast meet for the answer'] },
    { name: 'The double one leads to itself', in: { keys: [4, 3, 1, 2, 4] }, breaks: 'Code that sorts the list itself, although it has to stay.', catches: ['Sorts the list itself, although it has to stay', 'Halves with “at least mid” in place of “more than mid”'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that subtracts the sum of 1 to n, or that takes the place where slow and fast meet for the answer.', catches: ['Subtracts the sum of 1 to n', 'Sorts the list itself, although it has to stay', 'Takes the place where slow and fast meet for the answer'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Compare every pair of keys” runs out of time here in some languages.', catches: ['every-pair: js, python, cpp', 'Halves with “at least mid” in place of “more than mid”'], near: ['every-pair: java'] },
  ],
  random(r, n = r.int(2, 8)) {
    const m = n - 1, twice = r.int(1, m), copies = r.chance(0.6) ? 2 : r.int(2, Math.min(n, n > 8 ? n >> 2 : n))
    const others = r.shuffle(range(1, m + 1).filter((x) => x !== twice)).slice(0, n - copies)
    return { keys: r.shuffle([...others, ...Array(copies).fill(twice)]) }
  },
  worst: (n) => ({ keys: [...range(1, n), n - 1] }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair of keys',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each key is compared with all keys behind it, up to n · (n + 1) / 2 pairs. Nothing is stored.',
      idea: ['Take the first key in your hand and compare its number with all keys behind it. Then do the same with the second one, and so on, until two are equal.'],
      right: 'Every pair of places is compared at some point, so the two equal keys meet as well. Only one number occurs more than once, so any two equal keys show the right one.',
      use: 'For short lists. It needs no memory and leaves the list alone.',
      views: { keys: { type: 'row', label: 'keys' } },
      *steps({ keys }) {
        const n = keys.length
        for (let i = 0; i < n; i++) {
          // The first key is compared one by one, twice. After that the misses are told together
          const match = keys.indexOf(keys[i], i + 1), hold = `Hold the ${keys[i]} at place ${i}. `, single = i ? 0 : 2, miss = range(i + 1, match < 0 ? n : match)
          for (const j of miss.slice(0, single)) yield { at: j === i + 1 ? ['hold', 'compare'] : 'compare', say: `${j === i + 1 ? hold : ''}Place ${j} has ${keys[j]}, another number.`, vars: { i, j }, keys: { cells: keys, at: { i, j }, tone: { gone: range(0, i), now: [i], pair: [j] } } }
          const rest = miss.slice(single), j = match
          if (rest.length) yield { at: single ? 'compare' : ['hold', 'compare'], say: `${single ? '' : hold}${rest.length === 1 ? `Place ${rest[0]} has` : `Places ${rest[0]} to ${rest.at(-1)} have`} ${words(rest.map((k) => keys[k]))}, ${rest.length === 1 ? 'another number' : 'all other numbers'}.`, vars: { i, j: rest.at(-1) }, keys: { cells: keys, at: { i, j: rest.at(-1) }, tone: { gone: range(0, i), now: [i], pair: rest } } }
          if (j > 0) {
            yield { at: miss.length ? 'compare' : ['hold', 'compare'], say: `${miss.length ? '' : hold}Place ${j} has ${keys[j]}, the same number.`, vars: { i, j }, keys: { cells: keys, at: { i, j }, tone: { gone: range(0, i), now: [i], good: [i, j] } } }
            yield { at: 'found', say: `${keys[i]} hangs at place ${i} and at place ${j}. That is the answer.`, vars: { i, j }, keys: { cells: keys, tone: { good: [i, j] } } }
            return keys[i]
          }
        }
        return -1
      },
      code: {
        python: `
def double_key(keys):
    n = len(keys)
    for i in range(n):                  #@ hold
        for j in range(i + 1, n):
            if keys[i] == keys[j]:      #@ compare
                return keys[i]          #@ found
    return -1
`,
        js: `
function doubleKey(keys) {
  const n = keys.length;
  for (let i = 0; i < n; i++) {         //@ hold
    for (let j = i + 1; j < n; j++) {
      if (keys[i] === keys[j]) {        //@ compare
        return keys[i];                 //@ found
      }
    }
  }
  return -1;
}
`,
        java: `
class Solution {
  static int doubleKey(int[] keys) {
    int n = keys.length;
    for (int i = 0; i < n; i++) {         //@ hold
      for (int j = i + 1; j < n; j++) {
        if (keys[i] == keys[j]) {         //@ compare
          return keys[i];                 //@ found
        }
      }
    }
    return -1;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int doubleKey(const vector<int>& keys) {
  int n = keys.size();
  for (int i = 0; i < n; i++) {         //@ hold
    for (int j = i + 1; j < n; j++) {
      if (keys[i] == keys[j]) {         //@ compare
        return keys[i];                 //@ found
      }
    }
  }
  return -1;
}
`,
      },
    },
    {
      id: 'remember-in-a-set',
      name: 'Remember the numbers in a set',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk with one question to the set per key. If the double one comes last, all n numbers are in the set.',
      idea: ['Go along the board once and put the number of every key into a set. Before you do, ask whether it is in there already. The first number for which the set says yes is the answer.'],
      right: 'When the second key of the double number comes by, the first one has been stored, so the set knows it. A number that is there only once is never found in the set, because it goes in after its own question.',
      use: 'When there is room for n numbers. It also works when the numbers do not lie between 1 and n.',
      views: { keys: { type: 'row', label: 'keys' }, seen: { type: 'set', label: 'seen' } },
      *steps({ keys }) {
        const seen = new Set()
        yield { at: 'empty', say: 'The set of numbers seen so far is empty.', vars: {}, keys: { cells: keys }, seen: { cells: seen } }
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i]
          if (seen.has(key)) {
            yield { at: 'found', say: `${key} is in the set already. It is there for the second time, so it is the answer.`, vars: { key }, keys: { cells: keys, at: { i }, tone: { kept: range(0, i), good: [keys.indexOf(key), i] } }, seen: { cells: seen, tone: { good: [key] } } }
            return key
          }
          seen.add(key)
          yield { at: 'store', say: `${key} is not in the set yet. Put it in.`, vars: { key }, keys: { cells: keys, at: { i }, tone: { kept: range(0, i), now: [i] } }, seen: { cells: seen, tone: { now: [key] } } }
        }
        return -1
      },
      code: {
        python: `
def double_key(keys):
    seen = set()             #@ empty
    for key in keys:
        if key in seen:
            return key       #@ found
        seen.add(key)        #@ store
    return -1
`,
        js: `
function doubleKey(keys) {
  const seen = new Set();             //@ empty
  for (const key of keys) {
    if (seen.has(key)) return key;    //@ found
    seen.add(key);                    //@ store
  }
  return -1;
}
`,
        java: `
import java.util.*;

class Solution {
  static int doubleKey(int[] keys) {
    Set<Integer> seen = new HashSet<>();      //@ empty
    for (int key : keys) {
      if (seen.contains(key)) return key;     //@ found
      seen.add(key);                          //@ store
    }
    return -1;
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int doubleKey(const vector<int>& keys) {
  unordered_set<int> seen;               //@ empty
  for (int key : keys) {
    if (seen.count(key)) return key;     //@ found
    seen.insert(key);                    //@ store
  }
  return -1;
}
`,
      },
    },
    {
      id: 'halve-the-numbers',
      name: 'Halve the range of possible numbers',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'The range from 1 to n is halved log n times, and each time all keys are counted once. Three numbers are kept.',
      idea: [
        'Do not search in the list, search among the possible answers. At first these are all numbers from 1 to n. Take the middle one, `mid`, and count the keys with a number of at most `mid`.',
        'There are only `mid` lockers with such a number. If more keys than that were counted, the double number is one of them. If not, it is larger than `mid`. Either way half of the possible numbers are gone.',
      ],
      right: 'If the double number is larger than `mid`, the numbers from 1 to `mid` occur at most once each, so at most `mid` keys are counted. If it is not larger, the keys above `mid` are all different, so at most n − `mid` of the n + 1 keys, and at least `mid` + 1 remain below. So the count always tells the right half.',
      use: 'When the list may not be changed and memory is tight. It is easier to come up with than the arrows, and nearly as fast.',
      views: { keys: { type: 'row', label: 'keys', index: false }, values: { type: 'row', label: 'possible answers', index: false } },
      *steps({ keys }) {
        const n = keys.length - 1, all = range(1, n + 1)
        let lo = 1, hi = n
        const values = (tone = {}, at = {}) => ({ cells: all, at, tone: { gone: all.map((_, i) => i).filter((i) => all[i] < lo || all[i] > hi), ...tone } })
        yield { at: 'range', say: `${n + 1} keys, so the answer is one of the numbers from 1 to ${n}.`, vars: { lo, hi }, keys: { cells: keys }, values: values() }
        while (lo < hi) {
          const mid = Math.floor((lo + hi) / 2), low = keys.map((_, i) => i).filter((i) => keys[i] <= mid), more = low.length > mid
          yield { at: ['mid', 'count'], say: `Cut after ${mid} and count ${lo > 1 || hi < n ? 'from 1 again' : 'the keys'}: ${low.length} ${low.length === 1 ? 'key has' : 'keys have'} a number ${mid > 1 ? `from 1 to ${mid}` : 'not larger than 1'}.`, vars: { lo, hi, mid, count: low.length }, keys: { cells: keys, tone: { now: low } }, values: values({ now: range(lo - 1, mid) }, { mid: mid - 1 }) }
          const old = [lo, hi], rest = keys.filter((x) => x > mid && x <= hi).length, open = hi - mid
          if (more) hi = mid
          else lo = mid + 1
          const where = lo === hi ? `can only be ${lo}` : `lies between ${lo} and ${hi}`
          yield { at: more ? 'lower' : 'upper', say: more ? `Without a double there could be at most ${mid}. So the double number ${where}.` : `That leaves ${rest} keys for ${open === 1 ? `the one number ${hi}` : `the ${open} numbers from ${mid + 1} to ${hi}`}. That is one too many at least, so the double number ${open === 1 ? 'is this one' : 'is one of these'}.`, vars: { lo, hi, mid, count: low.length }, keys: { cells: keys, tone: more ? { pair: low } : { gone: low } }, values: values({ good: range(lo - 1, hi) }, old[0] === old[1] ? {} : { mid: mid - 1 }) }
        }
        yield { at: 'one', say: `Only ${lo} is left. It is the double number.`, vars: { lo, hi }, keys: { cells: keys, tone: { good: keys.map((_, i) => i).filter((i) => keys[i] === lo) } }, values: values({ good: [lo - 1] }) }
        return lo
      },
      code: {
        python: `
def double_key(keys):
    lo, hi = 1, len(keys) - 1             #@ range
    while lo < hi:
        mid = (lo + hi) // 2              #@ mid
        count = 0
        for key in keys:
            if key <= mid:                #@ count
                count += 1                #@ count
        if count > mid:
            hi = mid                      #@ lower
        else:
            lo = mid + 1                  #@ upper
    return lo                             #@ one
`,
        js: `
function doubleKey(keys) {
  let lo = 1, hi = keys.length - 1;       //@ range
  while (lo < hi) {
    const mid = (lo + hi) >> 1;           //@ mid
    let count = 0;
    for (const key of keys) {
      if (key <= mid) count++;            //@ count
    }
    if (count > mid) hi = mid;            //@ lower
    else lo = mid + 1;                    //@ upper
  }
  return lo;                              //@ one
}
`,
        java: `
class Solution {
  static int doubleKey(int[] keys) {
    int lo = 1, hi = keys.length - 1;       //@ range
    while (lo < hi) {
      int mid = (lo + hi) / 2;              //@ mid
      int count = 0;
      for (int key : keys) {
        if (key <= mid) count++;            //@ count
      }
      if (count > mid) hi = mid;            //@ lower
      else lo = mid + 1;                    //@ upper
    }
    return lo;                              //@ one
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int doubleKey(const vector<int>& keys) {
  int lo = 1, hi = (int)keys.size() - 1;    //@ range
  while (lo < hi) {
    int mid = (lo + hi) / 2;                //@ mid
    int amount = 0;
    for (int key : keys) {
      if (key <= mid) amount++;             //@ count
    }
    if (amount > mid) hi = mid;             //@ lower
    else lo = mid + 1;                      //@ upper
  }
  return lo;                                //@ one
}
`,
      },
    },
    {
      id: 'follow-the-arrows',
      name: 'Follow the numbers as arrows',
      time: 'O(n)', space: 'O(1)',
      cost: 'The slow walker takes fewer than n + 1 steps until the two meet, the fast one twice as many. The second part is no longer than the first. Two places are kept.',
      idea: [
        'Read the list as a map: from place `i` an arrow leads to place `keys[i]`. All numbers lie between 1 and n, so every arrow ends inside the list, and no arrow leads to place 0.',
        'Start at place 0 and follow the arrows. There are only so many places, so at some point you come to one you know, and from then on you walk in a circle. The place where the way enters the circle has two arrows leading to it: one from the way, one from the circle. Two arrows to the same place are two equal numbers.',
        'So look for the entrance. First let a slow walker take one step at a time and a fast one two, until they meet inside the circle. They must meet: in the circle the fast one comes one place closer with each step, so it cannot jump over the slow one. Then put one of them back to place 0 and let both take single steps. They meet at the entrance.',
      ],
      right: 'Say the way to the entrance has `w` arrows, and the walkers meet when the slow one has followed `s`. The fast one has followed `s` more and stands on the same place, so `s` arrows are whole rounds of the circle. Now the slow one begins again at place 0, and after `w` arrows it is at the entrance. The fast one has followed `2s + w` by then: the way to the entrance and whole rounds, so it stands there too. Before that the slow one is not in the circle yet, so this is their first meeting.',
      use: 'When only a few numbers may be stored and the list may not be changed. The same walk finds the entrance of the circle in a linked list.',
      views: { keys: { type: 'row', label: 'keys: where the arrow of each place leads' }, map: { type: 'graph', directed: true, label: 'the arrows, followed from place 0' } },
      *steps({ keys }) {
        const { node, ...map } = trail(keys)
        let slow = keys[0], fast = keys[keys[0]], steps = 1
        const draw = (tone = {}, on = 'now') => ({ keys: { cells: keys, at: { slow, fast }, tone: { [on]: [...new Set([slow, fast])] } }, map: { ...map, at: { slow: node(slow), fast: node(fast) }, tone } })
        yield { at: 'begin', say: 'Read each number as an arrow to that place. A number that is there twice is a place with two arrows: the entrance of a circle. Look for it with two walkers.', vars: {}, keys: { cells: keys }, map: { ...map, at: { start: node(0) } } }
        yield { at: 'begin', say: `Both start at place 0. The slow one goes to place ${slow}, the fast one takes two arrows and comes to place ${fast}.`, vars: { slow, fast }, ...draw({ now: [node(slow)], pair: [node(fast)] }) }
        while (slow !== fast) {
          const over = keys[fast]
          slow = keys[slow]
          fast = keys[over]
          steps++
          yield { at: 'chase', say: `Slow follows one arrow to place ${slow}. Fast goes over place ${over} to place ${fast}.${slow === fast ? ' They meet.' : ''}`, vars: { slow, fast }, ...draw(slow === fast ? { good: [node(slow)] } : { now: [node(slow)], pair: [node(fast)] }) }
        }
        const met = slow
        let round = 1
        for (let i = keys[met]; i !== met; i = keys[i]) round++
        const times = steps / round, arrows = (k) => `${k} ${k === 1 ? 'arrow' : 'arrows'}`
        yield { at: 'back', say: `They met at place ${met}, which need not be the entrance. Slow has followed ${arrows(steps)}, fast ${2 * steps}. The ${steps} more led back to the same place, so they are whole rounds: ${times === 1 ? 'one round' : `${times} rounds`} of ${round}.`, vars: { slow, fast }, ...draw({ good: [node(met)] }) }
        slow = 0
        yield { at: 'back', say: `Put slow back to place 0. Fast stays, ${2 * steps} arrows ahead, and that is ${2 * times} whole rounds. It keeps this lead, and inside the circle whole rounds ahead is the same place.`, vars: { slow, fast }, ...draw({ now: [node(0)], pair: [node(fast)] }) }
        while (slow !== fast) {
          slow = keys[slow]
          fast = keys[fast]
          yield { at: 'single', say: `Now both follow one arrow: to place ${slow} and to place ${fast}.${slow === fast ? ' They stand together again.' : ''}`, vars: { slow, fast }, ...draw(slow === fast ? { good: [node(slow)] } : { now: [node(slow)], pair: [node(fast)] }) }
        }
        yield { at: 'door', say: `Slow has just come into the circle, so place ${slow} is the entrance. One arrow leads to it from the way and one from the circle: ${slow} is on two keys.`, vars: { slow }, keys: { cells: keys, tone: { good: keys.map((_, i) => i).filter((i) => keys[i] === slow) } }, map: { ...map, tone: { good: [node(slow)] }, paths: { good: map.edges.filter(([, b]) => b === node(slow)) } } }
        return slow
      },
      code: {
        python: `
def double_key(keys):
    slow = keys[0]               #@ begin
    fast = keys[keys[0]]         #@ begin
    while slow != fast:
        slow = keys[slow]        #@ chase
        fast = keys[keys[fast]]  #@ chase

    slow = 0                     #@ back
    while slow != fast:
        slow = keys[slow]        #@ single
        fast = keys[fast]        #@ single
    return slow                  #@ door
`,
        js: `
function doubleKey(keys) {
  let slow = keys[0];            //@ begin
  let fast = keys[keys[0]];      //@ begin
  while (slow !== fast) {
    slow = keys[slow];           //@ chase
    fast = keys[keys[fast]];     //@ chase
  }

  slow = 0;                      //@ back
  while (slow !== fast) {
    slow = keys[slow];           //@ single
    fast = keys[fast];           //@ single
  }
  return slow;                   //@ door
}
`,
        java: `
class Solution {
  static int doubleKey(int[] keys) {
    int slow = keys[0];            //@ begin
    int fast = keys[keys[0]];      //@ begin
    while (slow != fast) {
      slow = keys[slow];           //@ chase
      fast = keys[keys[fast]];     //@ chase
    }

    slow = 0;                      //@ back
    while (slow != fast) {
      slow = keys[slow];           //@ single
      fast = keys[fast];           //@ single
    }
    return slow;                   //@ door
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int doubleKey(const vector<int>& keys) {
  int slow = keys[0];            //@ begin
  int fast = keys[keys[0]];      //@ begin
  while (slow != fast) {
    slow = keys[slow];           //@ chase
    fast = keys[keys[fast]];     //@ chase
  }

  slow = 0;                      //@ back
  while (slow != fast) {
    slow = keys[slow];           //@ single
    fast = keys[fast];           //@ single
  }
  return slow;                   //@ door
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Subtracts the sum of 1 to n',
      js: `
function doubleKey(keys) {
  const n = keys.length - 1;
  return keys.reduce((a, b) => a + b, 0) - (n * (n + 1)) / 2;
}
`,
    },
    {
      name: 'Sorts the list itself, although it has to stay',
      js: `
function doubleKey(keys) {
  keys.sort((a, b) => a - b);
  for (let i = 1; i < keys.length; i++) if (keys[i] === keys[i - 1]) return keys[i];
  return -1;
}
`,
    },
    {
      name: 'Takes the place where slow and fast meet for the answer',
      js: `
function doubleKey(keys) {
  let slow = keys[0], fast = keys[keys[0]];
  while (slow !== fast) {
    slow = keys[slow];
    fast = keys[keys[fast]];
  }
  return slow;
}
`,
    },
    {
      name: 'Halves with “at least mid” in place of “more than mid”',
      js: `
function doubleKey(keys) {
  let lo = 1, hi = keys.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (keys.filter((x) => x <= mid).length >= mid) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Working with the sum', text: 'The sum of all keys minus the sum of 1 to n is the answer only when the number is there exactly twice and every locker has a key. With three equal keys the difference says nothing.', wrong: 'Subtracts the sum of 1 to n', shows: { keys: [2, 5, 2, 1, 2, 3] } },
    { title: 'Changing the list', text: 'Sorting in place, or marking a place with a minus sign, finds the number but spoils the list. A sorted copy is allowed, but it needs room for n numbers.', wrong: 'Sorts the list itself, although it has to stay', shows: { keys: [3, 5, 1, 2, 4, 6, 3] } },
    { title: 'Stopping at the first meeting', text: 'Slow and fast meet somewhere in the circle, mostly not at its entrance. Only the second walk, with single steps from place 0, leads there.', wrong: 'Takes the place where slow and fast meet for the answer', shows: { keys: [3, 6, 4, 1, 5, 2, 4] } },
    { title: 'Halving with the wrong sign', text: 'If exactly `mid` keys have a number of at most `mid`, everything can be in order down there. Only one key more proves a double.', wrong: 'Halves with “at least mid” in place of “more than mid”', shows: { keys: [1, 2, 3, 4, 4] } },
  ],
  questions: [
    { q: 'Why must there be a double number at all?', a: 'n + 1 keys share n numbers. If each number occurred at most once, there would be at most n keys. This argument is called the pigeonhole principle.' },
    { q: 'Why does the walk start at place 0?', a: 'Because no key has the number 0, no arrow leads there. So place 0 lies outside of every circle, and the way from it has to enter one from outside. From another place you might start inside a circle that has no entrance.' },
    { q: 'What if several numbers are there more than once?', a: 'Then the arrows still lead to one of them, but only to one. For all of them take a set or a list of counters.' },
    { q: 'What if the numbers do not lie between 1 and n?', a: 'Then they are no places of the list, and neither the arrows nor the counting work. A set or a sorted copy still does.' },
    { q: 'Which way should I choose in practice?', a: 'The set. It is short, and nobody has to think twice about it. The two ways with constant memory are worth it for very long lists, or when the task forbids the extra room.' },
  ],
}
