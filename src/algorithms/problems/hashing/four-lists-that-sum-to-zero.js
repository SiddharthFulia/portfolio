const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const signed = (list) => list.map((x, i) => (i ? `${x < 0 ? '−' : '+'} ${Math.abs(x)}` : num(x))).join(' ')
const num = (x) => (x < 0 ? `−${-x}` : `${x}`)
const NUMBERS = { type: 'int[]', min: -10000, max: 10000, least: 1, upTo: 300, most: 4 }
const ways = (n) => `${n} ${n === 1 ? 'way' : 'ways'}`

export default {
  rank: 190,
  title: 'One number from each of four lists, sum zero',
  known: ['meet in the middle'],
  also: ['4sum ii', 'four sum count', 'four lists zero sum'],
  level: 'medium',
  tags: ['hash map', 'meet in the middle', 'counting'],
  topics: ['hash-tables'],
  about: 'Count the ways to take one number from each of four lists so that the total is exactly zero.',

  task: [
    'An old safe has four rings, and on each of them numbers are engraved. Every ring is set to one of its numbers. The safe opens when the four numbers add up to exactly 0.',
    'You get the numbers on the rings as four lists `a`, `b`, `c` and `d`. Return in how many ways the rings can be set so that the safe opens.',
    'A number may be engraved on a ring several times. Settings count as different as soon as one ring stands at another place, even if the same number is there.',
  ],
  call: {
    name: 'waysToOpen',
    takes: { a: { ...NUMBERS, label: 'First ring' }, b: { ...NUMBERS, label: 'Second ring' }, c: { ...NUMBERS, label: 'Third ring' }, d: { ...NUMBERS, label: 'Fourth ring' } },
    gives: 'long',
  },
  examples: [
    { in: { a: [3, -2], b: [-1, 4], c: [1, -4], d: [2, -3] }, out: 6, why: 'For example 3 − 1 + 1 − 3 = 0 and −2 − 1 + 1 + 2 = 0. Of the 16 settings 6 come to zero.' },
    { in: { a: [0, 0], b: [0], c: [0], d: [0, 0] }, out: 4, why: 'Every setting gives 0. The first and the last ring have two places each, so there are 2 · 2 settings.' },
    { in: { a: [5], b: [1, 2], c: [3], d: [4, 7] }, out: 0, why: 'All numbers are above 0, so no sum can come down to 0.' },
  ],
  limits: [
    { is: '1 to 300 numbers on each ring', so: 'There can be 8.1 billion settings, far too many to try. As an answer they need more than 32 bits.' },
    { is: 'Each number between -10,000 and 10,000', so: 'The sum of two rings lies between minus and plus 20,000.' },
  ],
  hints: [
    'Suppose three rings are set. What must the fourth one show? How do you find out how often that number is on it?',
    'Three rings still have 27 million settings. Can you divide the work more evenly between the two sides of the question?',
    'Take two rings on each side. The first pair makes some sum, the second pair has to make its opposite. What do you have to know about the sums of the first pair?',
  ],
  asks: {
    views: { a: { type: 'row', label: 'a', index: false }, b: { type: 'row', label: 'b', index: false }, c: { type: 'row', label: 'c', index: false }, d: { type: 'row', label: 'd', index: false } },
    *steps({ a, b, c, d }) {
      const draw = (say, set, tone) => ({ say, ...Object.fromEntries(Object.entries({ a, b, c, d }).map(([name, cells], k) => [name, { cells, tone: set ? { [tone]: [set[k]] } : {} }])) })
      yield draw('Four rings with two numbers each. Every ring has to show one of its numbers.')
      yield draw('3 − 1 + 1 + 2 = 5. That is not 0, so the safe stays closed.', [0, 0, 0, 0], 'bad')
      yield draw('Set the last ring to −3: 3 − 1 + 1 − 3 = 0. The safe opens. That is one way.', [0, 0, 0, 1], 'good')
      yield draw('−2 + 4 + 1 − 3 = 0 is another way. A number may be used in several ways.', [1, 1, 0, 1], 'good')
      yield draw('Asked for is only how many ways there are. Here it is 6 of the 16 settings.')
    },
  },
  cases: [
    { name: 'One number on each ring, it fits', in: { a: [7], b: [-3], c: [-9], d: [5] } },
    { name: 'One number on each ring, too much by 1', in: { a: [7], b: [-3], c: [-9], d: [6] } },
    { name: 'All zeros', in: { a: [0, 0, 0], b: [0, 0, 0], c: [0, 0, 0], d: [0, 0, 0] } },
    { name: 'One number three times on the last ring', in: { a: [1], b: [1], c: [1], d: [-3, -3, -3] } },
    { name: 'The same sum in different ways', in: { a: [1, 2], b: [2, 1], c: [-1, -2], d: [-2, -1] } },
    { name: 'Rings of different length', in: { a: [4], b: [-1, 0, 1, 2], c: [-5, -4], d: [1, 0, -1] } },
    { name: 'Equal sums on both sides do not open', in: { a: [1, 2], b: [3], c: [2], d: [2, 3] } },
    { name: 'Largest numbers', in: { a: [10000, -10000], b: [10000, -10000], c: [10000, -10000], d: [10000, -10000] } },
  ],
  large: [30, 300],
  random(r, n = r.int(1, 4)) {
    const far = n > 4 ? 10000 : r.pick([1, 3, 6]), ring = () => r.ints(n > 4 ? n : r.int(1, n), -far, far)
    return { a: ring(), b: ring(), c: ring(), d: ring() }
  },
  worst: (n) => ({ a: Array(n).fill(0), b: Array(n).fill(0), c: Array(n).fill(0), d: Array(n).fill(0) }),

  approaches: [
    {
      id: 'every-setting',
      name: 'Try every setting',
      time: 'O(n⁴)', space: 'O(1)',
      cost: 'With n numbers on each ring there are n · n · n · n settings. Only the counter is kept.',
      idea: ['Turn the rings like a thief with a lot of time: four loops, one inside the other, one for each ring. Add up the four numbers and count whenever the sum is 0.'],
      right: 'Every setting is a choice of one place on each ring, and the four loops go through all of these choices once. Equal numbers at different places are separate choices, just as the task wants it.',
      use: 'For rings with up to about 50 numbers, and to check the other ways.',
      views: { a: { type: 'row', label: 'a', index: false }, b: { type: 'row', label: 'b', index: false }, c: { type: 'row', label: 'c', index: false }, d: { type: 'row', label: 'd', index: false } },
      *steps({ a, b, c, d }) {
        let count = 0
        const draw = (set, tone) => Object.fromEntries(Object.entries({ a, b, c, d }).map(([name, cells], k) => [name, { cells, tone: set ? { [tone]: [set[k]] } : {} }]))
        // With many settings only the hits are drawn
        const all = a.flatMap((_, i) => b.flatMap((_, j) => c.flatMap((_, k) => d.map((_, l) => [i, j, k, l]))))
        const shown = all.length <= 60
        yield { at: 'begin', say: `${a.length} · ${b.length} · ${c.length} · ${d.length} = ${a.length * b.length * c.length * d.length} settings are possible. ${shown ? 'Try them all.' : 'Try them all. Only those that open the safe are shown here.'}`, vars: { count }, ...draw() }
        for (const set of all) {
          const list = [a[set[0]], b[set[1]], c[set[2]], d[set[3]]], sum = list[0] + list[1] + list[2] + list[3]
          if (sum === 0) count++
          if (!shown && sum !== 0) continue
          yield { at: sum === 0 ? ['add', 'hit'] : 'add', say: `${signed(list)} = ${num(sum)}. ${sum === 0 ? `It opens, that is way number ${count}.` : 'It stays closed.'}`, vars: { sum, count }, ...draw(set, sum === 0 ? 'good' : 'bad') }
          if (!shown && count === 60) break
        }
        count = all.filter(([i, j, k, l]) => a[i] + b[j] + c[k] + d[l] === 0).length
        yield { at: 'end', say: `All settings are tried. The safe opens in ${ways(count)}.`, vars: { count }, ...draw() }
        return count
      },
      code: {
        python: `
def ways_to_open(a, b, c, d):
    count = 0                                 #@ begin
    for w in a:
        for x in b:
            for y in c:
                for z in d:
                    if w + x + y + z == 0:    #@ add
                        count += 1            #@ hit
    return count                              #@ end
`,
        js: `
function waysToOpen(a, b, c, d) {
  let count = 0;                              //@ begin
  for (const w of a) {
    for (const x of b) {
      for (const y of c) {
        for (const z of d) {
          if (w + x + y + z === 0) {          //@ add
            count++;                          //@ hit
          }
        }
      }
    }
  }
  return count;                               //@ end
}
`,
        java: `
class Solution {
  static long waysToOpen(int[] a, int[] b, int[] c, int[] d) {
    long count = 0;                           //@ begin
    for (int w : a) {
      for (int x : b) {
        for (int y : c) {
          for (int z : d) {
            if (w + x + y + z == 0) {         //@ add
              count++;                        //@ hit
            }
          }
        }
      }
    }
    return count;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long waysToOpen(const vector<int>& a, const vector<int>& b,
                     const vector<int>& c, const vector<int>& d) {
  long long ways = 0;                         //@ begin
  for (int w : a) {
    for (int x : b) {
      for (int y : c) {
        for (int z : d) {
          if (w + x + y + z == 0) {           //@ add
            ways++;                           //@ hit
          }
        }
      }
    }
  }
  return ways;                                //@ end
}
`,
      },
    },
    {
      id: 'three-and-one',
      name: 'Set three rings, look the fourth one up',
      time: 'O(n³)', space: 'O(n)',
      cost: 'n · n · n settings of the first three rings, with one question to the map each. The map holds the numbers of the last ring.',
      idea: [
        'When three rings are set, the fourth one has no choice left. It must show the opposite of their sum. So there is no need to turn it through all of its numbers.',
        'Count once how often each number is on the last ring and keep that in a map. For each setting of the other three, look up the number that is needed. As often as it is there, so many ways are added.',
      ],
      right: 'Each setting of the first three rings needs exactly one number on the last. Every place where this number is engraved gives one way, and no other place does. So adding the amount from the map counts the same settings as turning the fourth ring would.',
      use: 'When only three lists are large, or as a step on the way to the next idea.',
      views: { a: { type: 'row', label: 'a', index: false }, b: { type: 'row', label: 'b', index: false }, c: { type: 'row', label: 'c', index: false }, amount: { type: 'map', label: 'amount: number on d → how often' } },
      *steps({ a, b, c, d }) {
        const amount = new Map()
        for (const z of d) amount.set(z, (amount.get(z) ?? 0) + 1)
        let count = 0
        const rows = (set, tone) => Object.fromEntries(Object.entries({ a, b, c }).map(([name, cells], k) => [name, { cells, tone: set ? { [tone]: [set[k]] } : {} }]))
        yield { at: 'tally', say: `Write down how often each number is on the last ring: ${[...amount].map(([z, n]) => `${num(z)} ${n === 1 ? 'once' : `${n} times`}`).join(', ')}.`, vars: { count }, ...rows(), amount: { pairs: amount } }
        for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) for (let k = 0; k < c.length; k++) {
          const sum = a[i] + b[j] + c[k], need = -sum + 0, often = amount.get(need) ?? 0
          count += often
          yield { at: ['need', 'look'], say: `${signed([a[i], b[j], c[k]])} = ${num(sum)}, so the last ring has to show ${num(need)}. ${often ? `It is there ${often === 1 ? 'once' : `${often} times`}: ${ways(count)} so far.` : 'That number is not on it.'}`, vars: { need, count }, ...rows([i, j, k], often ? 'good' : 'now'), amount: { pairs: amount, tone: often ? { good: [need] } : {} } }
        }
        yield { at: 'end', say: `Every setting of three rings has asked once. The safe opens in ${ways(count)}.`, vars: { count }, ...rows(), amount: { pairs: amount } }
        return count
      },
      code: {
        python: `
from collections import Counter

def ways_to_open(a, b, c, d):
    amount = Counter(d)                #@ tally
    count = 0
    for w in a:
        for x in b:
            for y in c:
                need = -(w + x + y)    #@ need
                count += amount[need]  #@ look
    return count                       #@ end
`,
        js: `
function waysToOpen(a, b, c, d) {
  const amount = new Map();
  for (const z of d) {
    amount.set(z, (amount.get(z) ?? 0) + 1);    //@ tally
  }
  let count = 0;
  for (const w of a) {
    for (const x of b) {
      for (const y of c) {
        const need = 0 - (w + x + y);           //@ need
        count += amount.get(need) ?? 0;         //@ look
      }
    }
  }
  return count;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long waysToOpen(int[] a, int[] b, int[] c, int[] d) {
    Map<Integer, Integer> amount = new HashMap<>();
    for (int z : d) {
      amount.merge(z, 1, Integer::sum);         //@ tally
    }
    long count = 0;
    for (int w : a) {
      for (int x : b) {
        for (int y : c) {
          int need = -(w + x + y);              //@ need
          count += amount.getOrDefault(need, 0); //@ look
        }
      }
    }
    return count;                               //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long waysToOpen(const vector<int>& a, const vector<int>& b,
                     const vector<int>& c, const vector<int>& d) {
  unordered_map<int, int> amount;
  for (int z : d) {
    amount[z]++;                                //@ tally
  }
  long long ways = 0;
  for (int w : a) {
    for (int x : b) {
      for (int y : c) {
        auto found = amount.find(-(w + x + y)); //@ need
        if (found != amount.end()) ways += found->second; //@ look
      }
    }
  }
  return ways;                                  //@ end
}
`,
      },
    },
    {
      id: 'two-and-two',
      name: 'Two rings against two rings',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'n · n sums of the first two rings go into the map, and n · n sums of the other two ask it. In the worst case all sums are different and the map has n · n entries.',
      idea: [
        'Cut the safe in the middle. The first two rings together show some sum, the other two show another one. The safe opens when the two sums are opposites, such as 2 and −2. Which numbers make the sum does not matter.',
        'So go through all pairs of the first two rings and write down in a map how often each sum comes out. Then go through all pairs of the other two and look up the opposite of their sum.',
        'If a sum was made in 3 ways, each of these goes with the pair in hand, so 3 ways are added at once.',
      ],
      right: 'Every setting consists of one pair from the left half and one from the right, in exactly one way. For a pair on the right the matching pairs on the left are those with the opposite sum, and the map knows how many there are. Adding these amounts over all pairs on the right counts each opening setting once.',
      use: 'The usual choice. The same cut helps whenever a question about many choices falls apart into two halves that only have to agree on one number.',
      views: { a: { type: 'row', label: 'a', index: false }, b: { type: 'row', label: 'b', index: false }, sums: { type: 'map', label: 'sums: a + b → in how many ways' }, c: { type: 'row', label: 'c', index: false }, d: { type: 'row', label: 'd', index: false } },
      *steps({ a, b, c, d }) {
        const sums = new Map()
        let count = 0
        const one = (cells, i, tone) => ({ cells, tone: { [tone]: [i] } })
        yield { at: 'left', say: 'Cut the safe in the middle: two rings on the left, two on the right. It opens when the two sums are opposites, such as 2 and −2.', vars: { count }, a: { cells: a }, b: { cells: b }, sums: { pairs: [] }, c: { cells: c }, d: { cells: d } }
        for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
          const sum = a[i] + b[j], often = (sums.get(sum) ?? 0) + 1
          sums.set(sum, often)
          yield { at: 'left', say: `${i + j ? '' : 'Write down each sum of the left half. '}${signed([a[i], b[j]])} = ${num(sum)}. ${often === 1 ? 'A new sum, write down 1 way.' : `This sum is known, now there are ${often} ways.`}`, vars: { count }, a: one(a, i, 'now'), b: one(b, j, 'now'), sums: { pairs: sums, tone: { now: [sum] } }, c: { cells: c }, d: { cells: d } }
        }
        for (let k = 0; k < c.length; k++) for (let l = 0; l < d.length; l++) {
          const sum = c[k] + d[l], need = -sum + 0, often = sums.get(need) ?? 0
          count += often
          const tone = often ? 'good' : 'now'
          yield { at: ['need', 'look'], say: `${k + l ? '' : 'Now the right half. '}${signed([c[k], d[l]])} = ${num(sum)}, so the left half has to make ${num(need)}. ${often ? `That works in ${ways(often)}, ${count} so far.` : 'It never does.'}`, vars: { need, count }, a: { cells: a }, b: { cells: b }, sums: { pairs: sums, tone: often ? { good: [need] } : {} }, c: one(c, k, tone), d: one(d, l, tone) }
        }
        yield { at: 'end', say: `${a.length * b.length} pairs on the left and ${c.length * d.length} on the right were enough. The safe opens in ${ways(count)}.`, vars: { count }, a: { cells: a }, b: { cells: b }, sums: { pairs: sums }, c: { cells: c }, d: { cells: d } }
        return count
      },
      code: {
        python: `
def ways_to_open(a, b, c, d):
    sums = {}
    for w in a:
        for x in b:
            sums[w + x] = sums.get(w + x, 0) + 1    #@ left
    count = 0
    for y in c:
        for z in d:
            need = -(y + z)                         #@ need
            count += sums.get(need, 0)              #@ look
    return count                                    #@ end
`,
        js: `
function waysToOpen(a, b, c, d) {
  const sums = new Map();
  for (const w of a) {
    for (const x of b) {
      sums.set(w + x, (sums.get(w + x) ?? 0) + 1);    //@ left
    }
  }
  let count = 0;
  for (const y of c) {
    for (const z of d) {
      const need = 0 - (y + z);                       //@ need
      count += sums.get(need) ?? 0;                   //@ look
    }
  }
  return count;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long waysToOpen(int[] a, int[] b, int[] c, int[] d) {
    Map<Integer, Integer> sums = new HashMap<>();
    for (int w : a) {
      for (int x : b) {
        sums.merge(w + x, 1, Integer::sum);    //@ left
      }
    }
    long count = 0;
    for (int y : c) {
      for (int z : d) {
        int need = -(y + z);                   //@ need
        count += sums.getOrDefault(need, 0);   //@ look
      }
    }
    return count;                              //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long waysToOpen(const vector<int>& a, const vector<int>& b,
                     const vector<int>& c, const vector<int>& d) {
  unordered_map<int, int> sums;
  for (int w : a) {
    for (int x : b) {
      sums[w + x]++;                                  //@ left
    }
  }
  long long ways = 0;
  for (int y : c) {
    for (int z : d) {
      auto found = sums.find(-(y + z));               //@ need
      if (found != sums.end()) ways += found->second; //@ look
    }
  }
  return ways;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Remembers which sums there are, but not how often',
      js: `
function waysToOpen(a, b, c, d) {
  const sums = new Set();
  for (const w of a) for (const x of b) sums.add(w + x);
  let count = 0;
  for (const y of c) for (const z of d) if (sums.has(0 - y - z)) count++;
  return count;
}
`,
    },
    {
      name: 'Counts equal numbers on a ring only once',
      js: `
function waysToOpen(a, b, c, d) {
  const sums = new Map();
  for (const w of new Set(a)) for (const x of new Set(b)) sums.set(w + x, (sums.get(w + x) ?? 0) + 1);
  let count = 0;
  for (const y of new Set(c)) for (const z of new Set(d)) count += sums.get(0 - y - z) ?? 0;
  return count;
}
`,
    },
    {
      name: 'Looks for the same sum on the right, not for the opposite',
      js: `
function waysToOpen(a, b, c, d) {
  const sums = new Map();
  for (const w of a) for (const x of b) sums.set(w + x, (sums.get(w + x) ?? 0) + 1);
  let count = 0;
  for (const y of c) for (const z of d) count += sums.get(y + z) ?? 0;
  return count;
}
`,
    },
    {
      name: 'Counts with 32 bits',
      why: 'Below 2,147,483,648 ways nothing goes wrong. Only the largest rings, all with the same number, reach more.',
      js: `
function waysToOpen(a, b, c, d) {
  const sums = new Map();
  for (const w of a) for (const x of b) sums.set(w + x, (sums.get(w + x) ?? 0) + 1);
  let count = 0;
  for (const y of c) for (const z of d) count = (count + (sums.get(0 - y - z) ?? 0)) | 0;
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Using a set in place of a map', text: 'The same sum can come from several pairs, 3 − 1 and −2 + 4 both make 2. Each of them opens the safe with the matching pair on the right, so their number has to be kept.', wrong: 'Remembers which sums there are, but not how often', shows: { a: [1, 2], b: [2, 1], c: [-1, -2], d: [-2, -1] } },
    { title: 'Throwing out equal numbers', text: 'Two equal numbers on a ring are two places, and each of them is a setting of its own. Without doubles the count gets too small.', wrong: 'Counts equal numbers on a ring only once', shows: { a: [1], b: [1], c: [1], d: [-3, -3, -3] } },
    { title: 'Forgetting to turn the sign around', text: 'The two halves have to cancel each other. If the right half makes 5, the left one has to make −5 and not 5.', wrong: 'Looks for the same sum on the right, not for the opposite', shows: { a: [1, 2], b: [3], c: [2], d: [2, 3] } },
    { title: 'Counting in a 32-bit number', text: 'With 300 zeros on every ring all 8.1 billion settings open the safe. In Java and C++ the counter has to be a `long`, or it runs over without a word.' },
  ],
  questions: [
    { q: 'Why two and two, and not one and three?', a: 'The work is the sum of both sides. One and three costs n + n³ steps, two and two costs n² + n². With 300 numbers per ring that is about 27 million against 180,000.' },
    { q: 'What is meet in the middle?', a: 'A way to halve the exponent: cut the choices into two halves, list all results of one half, and look up for each result of the other half what is missing. The price is the memory for the first list.' },
    { q: 'Can I save the memory for the map?', a: 'With two sorted lists of sums and two fingers you need no map, but the sums themselves still take n · n places. A heap can hand them out in order one by one, with room for only n of them, at the price of an extra factor log n.' },
    { q: 'What if all four numbers come from the same list?', a: 'Then places must not be used twice, and mostly only different sets of numbers count. That is another task: sort the list, fix two numbers, and look for the other two from both ends.' },
    { q: 'Does it work for another target than zero?', a: 'Yes. Look up the target minus the sum of the right half in place of the plain opposite.' },
  ],
}
