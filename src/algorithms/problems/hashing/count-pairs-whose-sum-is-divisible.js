const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const boxes = (n) => (n ? count(n, 'full box', 'full boxes') : 'no full box')
const zeros = (k) => Array(k).fill(0)

export default {
  rank: 678,
  title: 'Count pairs whose sum is divisible by k',
  also: ['divisible sum pairs', 'pairs with a sum that is a multiple of k', 'count pairs by remainder'],
  level: 'medium',
  tags: ['remainders', 'counting', 'hash map'],
  topics: ['hash-tables'],
  about: 'Count the pairs of baskets whose eggs together fill boxes of k without a single egg left over.',

  task: [
    'A farmer collects eggs in baskets. `eggs` says how many lie in each basket. They are sold in boxes of `k` eggs, and only full boxes are sold.',
    'Two baskets fit together when their eggs, put on one table, fill boxes and leave no egg over. Return how many pairs of baskets fit together. Each pair counts once, whichever basket you name first. Two baskets with equally many eggs are still two baskets.',
  ],
  call: {
    name: 'fittingPairs',
    takes: {
      eggs: { type: 'int[]', label: 'Eggs in each basket', min: 0, max: 1000000, least: 1, upTo: 100000, most: 9 },
      k: { type: 'int', label: 'Eggs in a box, k', min: 1, max: 10000, most: 10 },
    },
    gives: 'long',
  },
  examples: [
    { in: { eggs: [5, 12, 11, 7, 9, 6, 8, 3], k: 6 }, out: 4, why: '5 + 7 = 12, 11 + 7 = 18, 12 + 6 = 18 and 9 + 3 = 12 all fill boxes of 6. The basket with 8 finds nobody.' },
    { in: { eggs: [20, 10, 40, 30], k: 10 }, out: 6, why: 'Each basket fills its boxes alone, so any two of them do as well. Four baskets make six pairs.' },
    { in: { eggs: [7, 3, 3, 3], k: 5 }, out: 3, why: 'The 7 fits together with each of the three baskets that hold 3. Two of these make 6, one egg too many.' },
    { in: { eggs: [2, 5, 8], k: 3 }, out: 0, why: 'The sums are 7, 10 and 13. Each of them leaves one egg over.' },
  ],
  limits: [
    { is: '1 to 100,000 baskets', so: 'That can be 5 billion pairs. If all of them fit, the answer is too large for 32 bits.' },
    { is: '0 to 1,000,000 eggs in a basket', so: 'How many boxes a basket fills does not matter. Only what is left over does.' },
    { is: 'k between 1 and 10,000', so: 'A basket can leave 0 to k − 1 eggs over. A list with one place for each of these numbers is small.' },
  ],
  hints: [
    'Fill as many boxes as you can from each basket alone. What is left on the table for the second basket to deal with?',
    'If a basket leaves 5 eggs over and a box holds 6, what does its partner have to leave over? And what if a basket leaves none?',
    'Count how many baskets leave 0, 1, 2 … eggs over. For a new basket you then know the number of partners from one look into this list.',
  ],
  asks: {
    views: { eggs: { type: 'row', label: 'eggs' } },
    *steps({ eggs, k }) {
      const draw = (say, tone = {}, vars = { k }) => ({ say, vars, eggs: { cells: eggs, tone } })
      yield draw(`Eight baskets with eggs. A box holds k = ${k} of them.`)
      yield draw('5 + 7 = 12 eggs. That is two full boxes and nothing is left over, so these two baskets fit together.', { good: [0, 3] })
      yield draw('5 + 11 = 16 eggs fill two boxes, and 4 eggs are left over. These two do not fit together.', { bad: [0, 2] })
      yield draw('12 eggs fill two boxes alone. But a pair needs two baskets: 12 with 6 fits, 12 with itself does not count.', { good: [1, 5] })
      yield draw('A basket may be in several pairs. The 7 fits together with the 5 and with the 11.', { good: [0, 2], now: [3] })
      yield draw('Asked for is how many pairs there are: 5 and 7, 11 and 7, 12 and 6, 9 and 3. The answer is 4.', { good: [0, 1, 2, 3, 4, 5, 7] }, { k, answer: 4 })
    },
  },
  cases: [
    { name: 'A single basket', in: { eggs: [12], k: 6 } },
    { name: 'Boxes for one egg', in: { eggs: [3, 1, 4, 1, 5], k: 1 } },
    { name: 'Half a box each', in: { eggs: [4, 12, 20, 28], k: 8 } },
    { name: 'Empty baskets', in: { eggs: [0, 0, 7, 0], k: 7 } },
    { name: 'Two eggs to a box', in: { eggs: [1, 2, 3, 4, 5, 6], k: 2 } },
    { name: 'The same leftovers, but they do not fit', in: { eggs: [1, 6, 11, 16], k: 5 } },
    { name: 'Many of one kind, one of the other', in: { eggs: [2, 5, 8, 11, 1], k: 3 } },
    { name: 'The largest numbers', in: { eggs: [1000000, 1000000, 999999, 1], k: 10000 } },
    { name: 'A large box that nobody fills alone', in: { eggs: [9999, 1, 5000, 5000, 1], k: 10000 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 9)) {
    if (n <= 9) return { eggs: r.ints(n, 0, 24), k: r.int(1, 9) }
    return { eggs: r.ints(n, 0, 1000000), k: r.int(2, 40) * 10 }
  },
  worst: (n) => ({ eggs: Array(n).fill(1000000), k: 10 }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Put every two baskets together',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n baskets make n · (n − 1) / 2 pairs, and each pair is added up and divided once. Only the counter is stored.',
      idea: 'Take the first basket and put it together with each basket behind it. Then do the same with the second basket, and so on. If the sum divided by `k` leaves no remainder, count one more pair.',
      right: 'The second basket always stands behind the first. So each pair comes up once, never the other way round and never a basket with itself. The remainder of the sum is the number of eggs left over, and it is 0 exactly for the pairs that are wanted.',
      use: 'For a few thousand baskets, or to check the quick ways.',
      views: { eggs: { type: 'row', label: 'eggs' } },
      *steps({ eggs, k }) {
        let pairs = 0
        yield { at: 'begin', say: `No pair is counted yet. Wanted are two baskets whose sum can be divided by ${k}.`, vars: { k, pairs }, eggs: { cells: eggs } }
        for (let i = 0; i < eggs.length; i++) {
          for (let j = i + 1; j < eggs.length; j++) {
            const sum = eggs[i] + eggs[j], over = sum % k
            if (!over) pairs++
            yield { at: over ? 'try' : ['try', 'hit'], say: over ? `${eggs[i]} + ${eggs[j]} = ${sum}: ${boxes(Math.floor(sum / k))}, but ${over} left over.` : `${eggs[i]} + ${eggs[j]} = ${sum}: ${boxes(sum / k)} and nothing left over. That is pair number ${pairs}.`, vars: { k, pairs, i, j }, eggs: { cells: eggs, at: { i, j }, tone: { gone: range(0, i), ...(over ? { now: [i], bad: [j] } : { good: [i, j] }) } } }
          }
        }
        yield { at: 'end', say: `All pairs are tried. ${count(pairs, 'pair fits', 'pairs fit')} together.`, vars: { k, pairs }, eggs: { cells: eggs, tone: { gone: range(0, eggs.length) } } }
        return pairs
      },
      code: {
        python: `
def fitting_pairs(eggs, k):
    pairs = 0                                  #@ begin
    for i in range(len(eggs)):
        for j in range(i + 1, len(eggs)):
            if (eggs[i] + eggs[j]) % k == 0:   #@ try
                pairs += 1                     #@ hit
    return pairs                               #@ end
`,
        js: `
function fittingPairs(eggs, k) {
  let pairs = 0;                               //@ begin
  for (let i = 0; i < eggs.length; i++) {
    for (let j = i + 1; j < eggs.length; j++) {
      if ((eggs[i] + eggs[j]) % k === 0) {     //@ try
        pairs++;                               //@ hit
      }
    }
  }
  return pairs;                                //@ end
}
`,
        java: `
class Solution {
  static long fittingPairs(int[] eggs, int k) {
    long pairs = 0;                            //@ begin
    for (int i = 0; i < eggs.length; i++) {
      for (int j = i + 1; j < eggs.length; j++) {
        if ((eggs[i] + eggs[j]) % k == 0) {    //@ try
          pairs++;                             //@ hit
        }
      }
    }
    return pairs;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long fittingPairs(const vector<int>& eggs, int k) {
  int n = eggs.size();
  long long pairs = 0;                         //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      if ((eggs[i] + eggs[j]) % k == 0) {      //@ try
        pairs++;                               //@ hit
      }
    }
  }
  return pairs;                                //@ end
}
`,
      },
    },
    {
      id: 'sort-by-leftover',
      name: 'Sort by leftovers, then join the groups',
      time: 'O(n + k)', space: 'O(k)',
      cost: 'One division for each of the n baskets, then one walk over half of the k groups. The groups are only counted, so k numbers are stored.',
      idea: [
        'Fill all boxes that a basket can fill alone. What counts is the rest, the remainder by `k`: 0 to k − 1 eggs. So put the baskets into groups by this remainder.',
        'A basket that leaves 1 needs one that leaves k − 1, a basket that leaves 2 needs one that leaves k − 2, and so on. If 3 baskets leave 1 and 4 leave k − 1, that makes 3 · 4 pairs at once.',
        'Two groups are their own partners: the one that leaves nothing, and the one that leaves half a box, if k is even. Among c baskets of such a group there are c · (c − 1) / 2 pairs.',
      ],
      right: 'The full boxes never leave anything over, so only the two remainders decide. Both are smaller than k, so their sum is below 2k and can only be 0 or k. It is 0 when both are 0, and k when one is k minus the other. These are exactly the groups that are joined, and each two groups are joined once.',
      use: 'When you want to see how the answer comes about, or when the counts of the groups are known already.',
      views: { eggs: { type: 'row', label: 'eggs' }, over: { type: 'row', label: 'left over when each basket is packed alone', index: false }, group: { type: 'row', label: 'group: how many baskets leave 0, 1, 2 …' } },
      *steps({ eggs, k }) {
        const group = zeros(k), over = Array(eggs.length).fill('')
        let pairs = 0
        const inGroup = (...rs) => range(0, eggs.length).filter((i) => rs.includes(over[i]))
        const show = (tone, groupTone, more = {}) => ({ eggs: { cells: eggs, tone, ...more }, over: { cells: over, tone }, group: { cells: group, tone: groupTone } })
        yield { at: 'begin', say: `A basket can leave 0 to ${k - 1} eggs over, so there are ${count(k, 'group')}. All are empty.`, vars: { k }, ...show({}, {}) }
        for (let i = 0; i < eggs.length; i++) {
          const r = eggs[i] % k
          over[i] = r
          group[r]++
          yield { at: 'sort', say: `${count(eggs[i], 'egg')}: ${boxes(Math.floor(eggs[i] / k))} and ${r || 'nothing'} left over. One more in group ${r}.`, vars: { k }, ...show({ now: [i] }, { now: [r] }, { at: { i } }) }
        }
        const among = (c) => (c * (c - 1)) / 2
        pairs = among(group[0])
        yield { at: 'zero', say: `Group 0 needs nobody else, any two in it fit. ${count(group[0], 'basket')}, so ${count(pairs, 'pair')}.`, vars: { k, pairs }, ...show({ [pairs ? 'good' : 'now']: inGroup(0) }, { [pairs ? 'good' : 'now']: [0] }) }
        for (let r = 1; r < k - r; r++) {
          const made = group[r] * group[k - r]
          pairs += made
          yield { at: 'join', say: `${r} left over needs ${k - r} left over, for ${r} + ${k - r} = ${k}. ${group[r]} · ${group[k - r]} = ${count(made, 'pair')}.`, vars: { k, r, pairs }, ...show(made ? { good: inGroup(r, k - r) } : { bad: inGroup(r, k - r) }, made ? { good: [r, k - r] } : { bad: [r, k - r] }) }
        }
        if (k % 2 === 0) {
          const half = k / 2, made = among(group[half])
          pairs += made
          yield { at: 'half', say: `Half a box, ${half}, is its own partner. ${count(group[half], 'basket')} in this group, so ${count(made, 'pair')}.`, vars: { k, pairs }, ...show({ [made ? 'good' : 'now']: inGroup(half) }, { [made ? 'good' : 'now']: [half] }) }
        }
        yield { at: 'end', say: `Every group has met its partner. ${count(pairs, 'pair fits', 'pairs fit')} together.`, vars: { k, pairs }, ...show({}, {}) }
        return pairs
      },
      code: {
        python: `
def fitting_pairs(eggs, k):
    group = [0] * k                              #@ begin
    for basket in eggs:
        group[basket % k] += 1                   #@ sort
    pairs = group[0] * (group[0] - 1) // 2       #@ zero
    for r in range(1, (k + 1) // 2):
        pairs += group[r] * group[k - r]         #@ join
    if k % 2 == 0:
        half = group[k // 2]                     #@ half
        pairs += half * (half - 1) // 2          #@ half
    return pairs                                 #@ end
`,
        js: `
function fittingPairs(eggs, k) {
  const group = new Array(k).fill(0);            //@ begin
  for (const basket of eggs) {
    group[basket % k]++;                         //@ sort
  }
  let pairs = group[0] * (group[0] - 1) / 2;     //@ zero
  for (let r = 1; r < k - r; r++) {
    pairs += group[r] * group[k - r];            //@ join
  }
  if (k % 2 === 0) {
    const half = group[k / 2];                   //@ half
    pairs += half * (half - 1) / 2;              //@ half
  }
  return pairs;                                  //@ end
}
`,
        java: `
class Solution {
  static long fittingPairs(int[] eggs, int k) {
    long[] group = new long[k];                  //@ begin
    for (int basket : eggs) {
      group[basket % k]++;                       //@ sort
    }
    long pairs = group[0] * (group[0] - 1) / 2;  //@ zero
    for (int r = 1; r < k - r; r++) {
      pairs += group[r] * group[k - r];          //@ join
    }
    if (k % 2 == 0) {
      long half = group[k / 2];                  //@ half
      pairs += half * (half - 1) / 2;            //@ half
    }
    return pairs;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long fittingPairs(const vector<int>& eggs, int k) {
  vector<long long> group(k, 0);                 //@ begin
  for (int basket : eggs) {
    group[basket % k]++;                         //@ sort
  }
  long long pairs = group[0] * (group[0] - 1) / 2;   //@ zero
  for (int r = 1; r < k - r; r++) {
    pairs += group[r] * group[k - r];            //@ join
  }
  if (k % 2 == 0) {
    long long half = group[k / 2];               //@ half
    pairs += half * (half - 1) / 2;              //@ half
  }
  return pairs;                                  //@ end
}
`,
      },
    },
    {
      id: 'ask-those-before',
      name: 'Let each basket ask those before it',
      time: 'O(n + k)', space: 'O(k)',
      cost: 'For each basket one division, one look into the list and one note. The list has k places, and setting them to 0 is the k in the sum.',
      idea: [
        'Walk past the baskets once and keep a list of how many have left 0, 1, 2 … eggs over so far. A new basket that leaves `rest` eggs asks for those that left `k - rest`. All of them fit, so add their number.',
        'Only then note the new basket itself. A basket that leaves nothing would ask for `k`, and there is no such place. The remainder of `k - rest` by `k` turns it into 0.',
        'The surprise: the special groups are gone. A basket with nothing over asks for those with nothing over that came before it, and it cannot meet itself.',
      ],
      right: 'Every pair has an earlier and a later basket. The pair is counted when the later one asks, because the earlier one is in the list by then. The earlier one could not see the later one, so nothing is counted twice. And a basket is noted after its own question, so it never finds itself.',
      use: 'The shortest way. It also works while baskets are still coming in, because the count is right after each of them.',
      views: { eggs: { type: 'row', label: 'eggs' }, over: { type: 'row', label: 'left over when each basket is packed alone', index: false }, seen: { type: 'row', label: 'seen: how many so far left 0, 1, 2 …' } },
      *steps({ eggs, k }) {
        const seen = zeros(k), over = Array(eggs.length).fill('')
        let pairs = 0
        yield { at: 'begin', say: `Nothing is seen yet. The list has a place for each number of eggs that can be left over, 0 to ${k - 1}.`, vars: { k, pairs }, eggs: { cells: eggs }, over: { cells: over }, seen: { cells: seen } }
        for (let i = 0; i < eggs.length; i++) {
          const rest = eggs[i] % k, need = (k - rest) % k, hits = seen[need], who = range(0, i).filter((j) => over[j] === need)
          over[i] = rest
          pairs += hits
          const ask = rest ? `${count(eggs[i], 'egg')}, ${rest} left over. The partner has to leave ${k} − ${rest} = ${need}.` : `${count(eggs[i], 'egg')}, nothing left over. The partner has to leave nothing as well.`
          yield { at: 'ask', say: `${ask} ${hits ? `${hits === 1 ? 'One such basket' : `${hits} such baskets`} came before, so ${count(hits, 'new pair')}.` : 'None came before.'}`, vars: { k, pairs, rest, need }, eggs: { cells: eggs, at: { i }, tone: { now: [i], good: who } }, over: { cells: over, tone: { now: [i], good: who } }, seen: { cells: seen, tone: { [hits ? 'good' : 'bad']: [need] } } }
          seen[rest]++
          yield { at: 'note', say: `Now note this basket itself. It is ${seen[rest] === 1 ? 'the first one' : `number ${seen[rest]} of those`} that left ${rest || 'nothing'} over.`, vars: { k, pairs, rest }, eggs: { cells: eggs, at: { i }, tone: { kept: range(0, i + 1) } }, over: { cells: over, tone: { now: [i] } }, seen: { cells: seen, tone: { now: [rest] } } }
        }
        yield { at: 'end', say: `Each basket has asked once. ${count(pairs, 'pair fits', 'pairs fit')} together.`, vars: { k, pairs }, eggs: { cells: eggs, tone: { kept: range(0, eggs.length) } }, over: { cells: over }, seen: { cells: seen } }
        return pairs
      },
      code: {
        python: `
def fitting_pairs(eggs, k):
    seen = [0] * k                    #@ begin
    pairs = 0                         #@ begin
    for basket in eggs:
        rest = basket % k             #@ ask
        pairs += seen[(k - rest) % k] #@ ask
        seen[rest] += 1               #@ note
    return pairs                      #@ end
`,
        js: `
function fittingPairs(eggs, k) {
  const seen = new Array(k).fill(0);  //@ begin
  let pairs = 0;                      //@ begin
  for (const basket of eggs) {
    const rest = basket % k;          //@ ask
    pairs += seen[(k - rest) % k];    //@ ask
    seen[rest]++;                     //@ note
  }
  return pairs;                       //@ end
}
`,
        java: `
class Solution {
  static long fittingPairs(int[] eggs, int k) {
    int[] seen = new int[k];          //@ begin
    long pairs = 0;                   //@ begin
    for (int basket : eggs) {
      int rest = basket % k;          //@ ask
      pairs += seen[(k - rest) % k];  //@ ask
      seen[rest]++;                   //@ note
    }
    return pairs;                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long fittingPairs(const vector<int>& eggs, int k) {
  vector<int> seen(k, 0);             //@ begin
  long long pairs = 0;                //@ begin
  for (int basket : eggs) {
    int rest = basket % k;            //@ ask
    pairs += seen[(k - rest) % k];    //@ ask
    seen[rest]++;                     //@ note
  }
  return pairs;                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets that baskets without leftovers fit each other',
      js: `
function fittingPairs(eggs, k) {
  const seen = new Array(k + 1).fill(0);
  let pairs = 0;
  for (const basket of eggs) {
    const rest = basket % k;
    pairs += seen[k - rest];
    seen[rest]++;
  }
  return pairs;
}
`,
    },
    {
      name: 'Notes the basket before it asks, so it can meet itself',
      js: `
function fittingPairs(eggs, k) {
  const seen = new Array(k).fill(0);
  let pairs = 0;
  for (const basket of eggs) {
    const rest = basket % k;
    seen[rest]++;
    pairs += seen[(k - rest) % k];
  }
  return pairs;
}
`,
    },
    {
      name: 'Remembers only whether a leftover occurred, not how often',
      js: `
function fittingPairs(eggs, k) {
  const seen = new Set();
  let pairs = 0;
  for (const basket of eggs) {
    const rest = basket % k;
    if (seen.has((k - rest) % k)) pairs++;
    seen.add(rest);
  }
  return pairs;
}
`,
    },
    {
      name: 'Pairs baskets with the same leftover',
      js: `
function fittingPairs(eggs, k) {
  const seen = new Array(k).fill(0);
  let pairs = 0;
  for (const basket of eggs) pairs += seen[basket % k]++;
  return pairs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for the partner of 0 at k', text: 'A basket that leaves 0 would need one that leaves `k`. No basket does, a remainder is always smaller. In Java that place does not even exist. Write `(k - rest) % k`, then 0 finds 0.', wrong: 'Forgets that baskets without leftovers fit each other', shows: { eggs: [4, 8], k: 4 } },
    { title: 'Letting a basket meet itself', text: 'If the basket is noted before it asks, one with nothing left over finds itself. The same happens with half a box. Ask first, note afterwards.', wrong: 'Notes the basket before it asks, so it can meet itself', shows: { eggs: [3, 5], k: 6 } },
    { title: 'Keeping a set instead of a list of counts', text: 'Three baskets that leave 1 are three partners, not one. A set only knows that there was at least one.', wrong: 'Remembers only whether a leftover occurred, not how often', shows: { eggs: [1, 1, 4], k: 5 } },
    { title: 'Joining equal leftovers', text: 'Equal remainders mean that the difference can be divided by k. For the sum they have to add up to k: with boxes of 5, 2 fits 3 and not 2.', wrong: 'Pairs baskets with the same leftover', shows: { eggs: [2, 7], k: 5 } },
    { title: 'Counting in 32 bits', text: 'With 100,000 baskets that all fit, there are 4,999,950,000 pairs. An `int` in Java or C++ ends at 2,147,483,647.' },
  ],
  questions: [
    { q: 'What if the difference has to be divisible by k, not the sum?', a: 'Then two numbers fit when they leave the same remainder. Ask for `seen[rest]` instead of `seen[(k - rest) % k]`, the rest stays the same.' },
    { q: 'What happens with negative numbers?', a: 'In Python -7 % 5 is 3, which is right. In JavaScript, Java and C++ it is -2, and there is no such place in the list. Add k and take the remainder again: `((x % k) + k) % k`.' },
    { q: 'And if k is a billion?', a: 'Then a list with k places is too much. A hash map takes its place. It only stores the remainders that occur, at most one for each number, and the time becomes O(n).' },
    { q: 'How do I get the pairs themselves?', a: 'Store the places of the baskets for each remainder instead of their number. Listing all pairs takes as many steps as there are pairs, and that can be billions.' },
  ],
  related: ['pair-with-given-sum', 'count-pairs-with-given-difference', 'count-stretches-with-given-sum'],
}
