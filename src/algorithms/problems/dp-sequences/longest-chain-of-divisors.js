const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const cupsOf = (n) => (n === 1 ? '1 cup' : `${n} cups`)

export default {
  rank: 505,
  title: 'Longest selection where each divides the next',
  known: ['divisibility chain'],
  also: ['largest divisible subset', 'longest divisor chain', 'chain of divisors'],
  level: 'medium',
  tags: ['dynamic programming', 'sorting', 'maths', 'recursion'],
  topics: ['dp-lis'],
  about: 'From a drawer of measuring cups choose as many as possible so that every smaller one fills every larger one without a rest.',

  task: [
    'A drawer holds measuring cups of different sizes. `cups` says how many spoonfuls each one takes. Two cups belong together if the smaller one, poured several times, fills the larger one exactly. In other words: the smaller number divides the larger one without a remainder.',
    'Choose as many cups as possible so that **any two** of them belong together. Return their sizes in any order. If there are several largest sets, return one of them.',
  ],
  call: {
    name: 'largestSet',
    takes: { cups: { type: 'int[]', label: 'Sizes of the cups', min: 1, max: 200000, least: 1, upTo: 10000, most: 8 } },
    gives: 'int[]',
    valid: ({ cups }) => (new Set(cups).size < cups.length ? 'Every size may be there only once.' : undefined),
  },
  examples: [
    { in: { cups: [9, 2, 16, 6, 3, 8, 48] }, out: [2, 8, 16, 48], why: '2 fills 8, 16 and 48, 8 fills 16 and 48, and 16 fills 48. No five cups fit together like that.' },
    { in: { cups: [10, 4, 6, 15] }, out: [4], why: 'None of these divides another one, so a set has one cup. Any of the four is right.' },
    { in: { cups: [35, 5, 1, 7] }, out: [1, 5, 35], why: '1, 7, 35 is right as well. 5 and 7 both fill the 35, but not each other.' },
  ],
  limits: [
    { is: '1 to 10,000 cups, all of different sizes', so: 'Each cup against each other one is 50 million divisions. Trying all sets is out of the question.' },
    { is: 'Sizes from 1 to 200,000', so: 'Each cup of a set is at least twice as large as the one before, so no set has more than 18.' },
  ],
  hints: [
    'Put the cups in order of size. Which cups can fill a given one, those on its left or those on its right?',
    'You have a set in which any two belong together, and want to add a larger cup. Do you really have to test it against all of them?',
    'If 8 divides 48 and 2 divides 8, then 2 divides 48. So of a set you only need to know how many cups it has and which one is the largest.',
  ],
  asks: {
    views: { cups: { type: 'row', label: 'cups: size in spoonfuls' } },
    *steps({ cups }) {
      const draw = (say, tone = {}) => ({ say, cups: { cells: cups, tone } })
      yield draw('Seven measuring cups lie in a drawer, in no particular order. The number says how many spoonfuls a cup takes.')
      yield draw('2 and 16 belong together: the small cup, poured 8 times, fills the large one exactly.', { good: [1, 2] })
      yield draw('6 and 16 do not. After pouring the 6 twice, 4 spoonfuls are missing.', { bad: [2, 3] })
      yield draw('2, 3 and 6 are no set. Both fill the 6, but the 2 does not fill the 3. Any two have to belong together.', { pair: [3], bad: [1, 4] })
      yield draw('2, 8, 16 and 48 are a set: whichever two you take, the smaller one fills the larger one. There is no set of five.', { good: [1, 2, 5, 6] })
      yield draw('Return the sizes of such a set. The order does not matter: [2, 8, 16, 48].', { good: [1, 2, 5, 6] })
    },
  },
  cases: [
    { name: 'One cup', in: { cups: [7] } },
    { name: 'Each twice as large', in: { cups: [32, 1, 8, 2, 16, 4] } },
    { name: 'The largest cup fits nothing', in: { cups: [2, 4, 8, 11] } },
    { name: 'Many divisors, short sets', in: { cups: [2, 3, 5, 7, 210] } },
    { name: 'The nearest multiple is a dead end', in: { cups: [2, 6, 8, 16, 32] } },
    { name: 'Better without the smallest', in: { cups: [2, 3, 9, 27, 81] } },
    { name: 'Largest first', in: { cups: [24, 12, 6, 3] } },
    { name: 'Smallest and largest size', in: { cups: [200000, 1, 100000, 3] } },
    { name: 'Eighteen in one set', in: { cups: range(0, 18).map((k) => 2 ** k) } },
  ],
  large: [500, 10000],
  random(r, n = null) {
    if (!n) return { cups: r.shuffle(range(1, r.pick([10, 17, 25]))).slice(0, r.int(1, 8)) }
    const cups = new Set()
    while (cups.size < n) cups.add(r.int(1, 200000))
    return { cups: [...cups] }
  },
  worst: (n) => ({ cups: range(0, n).map((i) => n - i) }),
  same: (got, want, { cups }) => Array.isArray(got) && got.length === want.length && new Set(got).size === got.length && got.every((a) => cups.includes(a) && got.every((b) => a % b === 0 || b % a === 0)),

  approaches: [
    {
      id: 'test-against-the-whole-set',
      name: 'Test each cup against the whole set',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'If each cup fills the next, every choice of cups is a set. With 18 cups, the most possible here, that is 262,143 sets, and 30 cups can give millions. Each new cup is compared with all chosen ones.',
      idea: [
        'Sort the cups by size and build sets from small to large. A cup may join if every cup already chosen fills it.',
        'After each new cup try all that come behind it in the same way, then take it out again and go on with the next one. Remember the largest set you have seen.',
      ],
      right: 'Each set has exactly one order from small to large, and in this order it is built once. A cup joins only after a test with all chosen ones, so any two cups of each set belong together.',
      use: 'To see how the sets grow, and to check a faster way with few cups.',
      views: { cups: { type: 'row', label: 'cups, sorted by size' } },
      *steps({ cups }) {
        const sorted = [...cups].sort((a, b) => a - b), n = sorted.length, met = sorted.map(() => 0)
        let best = [], sets = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { best: best.length }, cups: { cells: sorted, tone } })
        yield draw('sort', 'Sort the cups. Then a new cup is always the largest one of its set, and only has to be filled by the others.')
        function* choose(first, chosen) {
          for (let j = first; j < n; j++) {
            if (!chosen.every((k) => sorted[j] % sorted[k] === 0)) continue
            const next = [...chosen, j], more = next.length > best.length
            sets++
            met[j]++
            if (more) best = next
            const what = chosen.length ? `${spoken(chosen.map((k) => sorted[k]))} ${['', 'fills', 'both fill'][chosen.length] ?? 'all fill'} ${sorted[j]}, so it joins.` : `Begin a set with ${sorted[j]}.`
            yield draw(['test', more ? 'best' : 'join'], `${what} ${cupsOf(next.length)}${more ? ', the most so far.' : `, no more than ${best.length}.`}`, { gone: range(0, j).filter((k) => !next.includes(k)), [more ? 'good' : 'pair']: next })
            yield* choose(j + 1, next)
          }
        }
        yield* choose(0, [])
        const often = met.indexOf(Math.max(...met))
        yield draw('end', `The largest set is ${best.map((k) => sorted[k]).join(', ')}. ${sets === 1 ? 'One set was built' : `${sets} sets were built`}${met[often] > 1 ? `, and ${met[often]} of them end with the ${sorted[often]}. Of those only the largest matters` : ''}.`, { good: best })
        return best.map((k) => sorted[k])
      },
      code: {
        python: `
def largest_set(cups):
    cups = sorted(cups)                              #@ sort
    best = []

    def choose(first, chosen):
        nonlocal best
        if len(chosen) > len(best):
            best = chosen[:]                         #@ best
        for j in range(first, len(cups)):
            if all(cups[j] % cup == 0 for cup in chosen):   #@ test
                chosen.append(cups[j])               #@ join
                choose(j + 1, chosen)
                chosen.pop()

    choose(0, [])
    return best                                      #@ end
`,
        js: `
function largestSet(cups) {
  const sorted = [...cups].sort((a, b) => a - b);    //@ sort
  let best = [];

  function choose(first, chosen) {
    if (chosen.length > best.length) best = [...chosen];   //@ best
    for (let j = first; j < sorted.length; j++) {
      if (chosen.every((cup) => sorted[j] % cup === 0)) {   //@ test
        chosen.push(sorted[j]);                      //@ join
        choose(j + 1, chosen);
        chosen.pop();
      }
    }
  }

  choose(0, []);
  return best;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> best;

  static int[] largestSet(int[] cups) {
    int[] sorted = cups.clone();
    Arrays.sort(sorted);                             //@ sort
    best = new ArrayList<>();
    choose(sorted, 0, new ArrayList<>());
    return best.stream().mapToInt(cup -> cup).toArray();   //@ end
  }

  static void choose(int[] cups, int first, List<Integer> chosen) {
    if (chosen.size() > best.size()) best = new ArrayList<>(chosen);   //@ best
    for (int j = first; j < cups.length; j++) {
      int size = cups[j];
      if (chosen.stream().allMatch(cup -> size % cup == 0)) {   //@ test
        chosen.add(size);                            //@ join
        choose(cups, j + 1, chosen);
        chosen.remove(chosen.size() - 1);
      }
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void choose(const vector<int>& cups, int first, vector<int>& chosen, vector<int>& best) {
  if (chosen.size() > best.size()) best = chosen;    //@ best
  for (int j = first; j < (int)cups.size(); j++) {
    bool fits = true;
    for (int cup : chosen) fits = fits && cups[j] % cup == 0;   //@ test
    if (!fits) continue;
    chosen.push_back(cups[j]);                       //@ join
    choose(cups, j + 1, chosen, best);
    chosen.pop_back();
  }
}

vector<int> largestSet(vector<int> cups) {
  sort(cups.begin(), cups.end());                    //@ sort
  vector<int> chosen, best;
  choose(cups, 0, chosen, best);
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'only-the-largest-cup-counts',
      name: 'Only the largest cup of a set counts',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each cup all smaller ones are tried, n · (n - 1) / 2 divisions. Sorting and the walk back are short next to that.',
      idea: [
        'If the largest cup of a set fills a new cup, all others of the set do so too, because they fill that largest cup. So one test is enough, and a set is described by two things: its largest cup and its number of cups.',
        'Write down for each cup, from small to large, how many cups the largest set has in which this one is the largest: `best[i]`. Look at all smaller cups that fill it, take the highest number among them and add 1. `before[i]` remembers where it came from.',
      ],
      right: 'Take the largest set that ends with cup i and put cup i aside. What is left ends with a smaller cup j that fills cup i. If there were a larger set ending with j, cup i could join that one instead, for j is all it has to look at. So the best number of j is the right one to build on, and it is known, because j is smaller.',
      use: 'For up to about 10,000 numbers of any size, also when they are far too large for a table.',
      views: { cups: { type: 'row', label: 'cups, sorted by size' }, best: { type: 'row', label: 'best: most cups with this one as the largest', index: false } },
      *steps({ cups }) {
        const sorted = [...cups].sort((a, b) => a - b), n = sorted.length, best = Array(n).fill(''), before = Array(n).fill(-1)
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars, cups: { cells: sorted, tone }, best: { cells: best, tone: look } })
        yield draw('sort', 'After sorting, a cup can only be filled by cups on its left. For each cup ask: how large is the largest set in which it is the largest one?', {})
        for (let i = 0; i < n; i++) {
          const fill = range(0, i).filter((j) => sorted[i] % sorted[j] === 0), b = fill.reduce((a, j) => (a < 0 || best[j] > best[a] ? j : a), -1)
          before[i] = b
          best[i] = b < 0 ? 1 : best[b] + 1
          const first = fill.length > 1 ? `${sorted[i]}: ${spoken(fill.map((j) => sorted[j]))} fill it.` : `${sorted[i]}: only ${sorted[fill[0]]} fills it.`
          const why = b >= 0 && best[b] > 1 ? `What fills ${sorted[b]} fills ${sorted[i]} too, so all ${best[b]} cups of that set stay.` : `${b >= 0 && fill.length > 1 ? `Take ${sorted[b]}: ` : ''}1 cup and this one.`
          yield draw(b < 0 ? ['look', 'write'] : ['look', 'longer', 'write'], b < 0 ? `${sorted[i]}: ${i ? 'no smaller cup fills it' : 'nothing is smaller'}. It stands alone, 1 cup.` : `${first} ${why} ${best[b]} + 1 = ${best[i]}.`, { i, 'best[i]': best[i] }, { pair: fill, now: [i] }, { pair: fill, ...(b >= 0 && { kept: [b] }), good: [i] })
        }
        const most = Math.max(...best), chain = []
        for (let i = best.indexOf(most); i >= 0; i = before[i]) chain.push(i)
        yield draw('walk', `The highest number is ${most}, at ${sorted[chain[0]]}.${chain.length > 1 ? ` Go back to where each number came from: ${chain.map((i) => sorted[i]).join(', ')}.` : ''}`, { i: chain[0], 'best[i]': most }, { good: chain }, { good: chain })
        const out = chain.map((i) => sorted[i])
        yield draw('end', `${out.length === 1 ? `Return ${out[0]} alone.` : `Return these ${out.length} cups.`} Any order is right.`, {}, { good: chain }, {})
        return out
      },
      code: {
        python: `
def largest_set(cups):
    cups = sorted(cups)                              #@ sort
    best, before = [], []
    for i, cup in enumerate(cups):
        most, link = 0, -1
        for j in range(i):
            if cup % cups[j] == 0 and best[j] > most:   #@ look
                most, link = best[j], j              #@ longer
        best.append(most + 1)                        #@ write
        before.append(link)
    chosen, i = [], best.index(max(best))            #@ walk
    while i >= 0:
        chosen.append(cups[i])                       #@ walk
        i = before[i]                                #@ walk
    return chosen                                    #@ end
`,
        js: `
function largestSet(cups) {
  const sorted = [...cups].sort((a, b) => a - b);    //@ sort
  const best = [], before = [];
  for (let i = 0; i < sorted.length; i++) {
    let most = 0, link = -1;
    for (let j = 0; j < i; j++) {
      if (sorted[i] % sorted[j] === 0 && best[j] > most) {   //@ look
        most = best[j];                              //@ longer
        link = j;
      }
    }
    best.push(most + 1);                             //@ write
    before.push(link);
  }
  const chosen = [];
  let i = best.indexOf(Math.max(...best));           //@ walk
  while (i >= 0) {
    chosen.push(sorted[i]);                          //@ walk
    i = before[i];                                   //@ walk
  }
  return chosen;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] largestSet(int[] cups) {
    int[] sorted = cups.clone();
    Arrays.sort(sorted);                             //@ sort
    int n = sorted.length, end = 0;
    int[] best = new int[n], before = new int[n];
    for (int i = 0; i < n; i++) {
      before[i] = -1;
      for (int j = 0; j < i; j++) {
        if (sorted[i] % sorted[j] == 0 && best[j] > best[i]) {   //@ look
          best[i] = best[j];                         //@ longer
          before[i] = j;
        }
      }
      best[i]++;                                     //@ write
      if (best[i] > best[end]) end = i;
    }
    int[] chosen = new int[best[end]];
    for (int i = end, k = 0; i >= 0; i = before[i]) {   //@ walk
      chosen[k++] = sorted[i];                       //@ walk
    }
    return chosen;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> largestSet(vector<int> cups) {
  sort(cups.begin(), cups.end());                    //@ sort
  int n = cups.size(), end = 0;
  vector<int> best(n, 0), before(n, -1);
  for (int i = 0; i < n; i++) {
    for (int j = 0; j < i; j++) {
      if (cups[i] % cups[j] == 0 && best[j] > best[i]) {   //@ look
        best[i] = best[j];                           //@ longer
        before[i] = j;
      }
    }
    best[i]++;                                       //@ write
    if (best[i] > best[end]) end = i;
  }
  vector<int> chosen;
  for (int i = end; i >= 0; i = before[i]) {         //@ walk
    chosen.push_back(cups[i]);                       //@ walk
  }
  return chosen;                                     //@ end
}
`,
      },
    },
    {
      id: 'hand-it-to-the-multiples',
      name: 'Hand each number on to the multiples',
      time: 'O(m log m)', space: 'O(m)', growth: false,
      cost: 'm is the largest size. Cup c has m / c multiples, and m/1 + m/2 + m/3 + … is about m · ln m. Here that is at most 2.5 million steps.',
      idea: [
        'Most cups do not fill a given one, and still all are tested. Turn the question round: cup c does not ask who fills it, it goes to the cups that it fills. Those can only stand at 2c, 3c, 4c and so on.',
        'Keep a table with an entry for each size up to the largest one, 0 where there is no cup. Go through the sizes from small to large. Each cup offers its own number plus 1 to all its multiples, and a multiple keeps the best offer.',
      ],
      right: 'Only smaller cups can make an offer to a cup, and all of them have had their turn before it. So its number is final at the moment it is handed on. And a cup gets an offer from each cup that fills it, because it is a multiple of exactly those.',
      use: 'When there are many cups and the sizes are not too large for a table. No division and no sorting is needed.',
      views: { sizes: { type: 'line', label: 'all sizes, a dot where there is a cup' }, cups: { type: 'row', label: 'the cups by size' }, best: { type: 'row', label: 'best: most cups with this one as the largest', index: false } },
      *steps({ cups }) {
        const sorted = [...cups].sort((a, b) => a - b), top = sorted.at(-1), best = sorted.map(() => 1), before = sorted.map(() => -1)
        const draw = (at, say, vars, now, hit = [], tone = {}) => ({ at, say, vars, sizes: { from: 0, to: top, points: sorted, at: now === undefined ? {} : Object.fromEntries([2, 3].map((k) => [`${k}c`, k * sorted[now] <= top ? k * sorted[now] : null])), tone: tone.sizes ?? { gone: sorted.slice(0, now ?? 0), pair: hit.map((j) => sorted[j]), now: now === undefined ? [] : [sorted[now]] } }, cups: { cells: sorted, tone: tone.cups ?? { pair: hit, now: now === undefined ? [] : [now] } }, best: { cells: best, tone: tone.best ?? { good: hit.filter((j) => before[j] === now), now: now === undefined ? [] : [now] } } })
        yield draw('begin', 'Mark the size of each cup in a table of all sizes. Every cup alone is a set, so its number is 1.', {}, undefined, [], { sizes: {}, cups: {}, best: {} })
        for (const [i, cup] of sorted.entries()) {
          const all = Math.floor(top / cup) - 1, hit = range(i + 1, sorted.length).filter((j) => sorted[j] % cup === 0), offer = best[i] + 1
          const better = hit.filter((j) => offer > best[j])
          for (const j of better) { best[j] = offer; before[j] = i }
          const walk = all < 1 ? `Twice ${cup} is beyond the largest cup, so ${cup} has nobody to go to.` : `The multiples of ${cup}: ${all > 3 ? `${2 * cup}, ${3 * cup}, … ${cup * (all + 1)}` : range(2, all + 2).map((k) => k * cup).join(', ')}.`
          const give = all < 1 ? '' : !hit.length ? ' No cup stands there.' : ` ${hit.length > 1 ? 'Cups stand' : 'A cup stands'} at ${spoken(hit.map((j) => sorted[j]))}, the offer is ${best[i]} + 1 = ${offer}.${better.length === hit.length ? '' : better.length ? ` It is better for ${spoken(better.map((j) => sorted[j]))}.` : ' It is no better.'}`
          yield draw(all < 1 ? 'hand' : better.length ? ['hand', 'offer', 'better'] : ['hand', 'offer'], walk + give, { cup, 'best[cup]': best[i] }, i, hit)
        }
        const most = Math.max(...best), chain = []
        for (let i = best.indexOf(most); i >= 0; i = before[i]) chain.push(i)
        yield draw(['walk', 'end'], `The highest number is ${most}. ${chain.length > 1 ? `Follow the offers back: ${chain.map((i) => sorted[i]).join(', ')}.` : `Any single cup will do, for example ${sorted[chain[0]]}.`}`, { most }, undefined, [], { sizes: { good: chain.map((i) => sorted[i]) }, cups: { good: chain }, best: { good: chain } })
        return chain.map((i) => sorted[i])
      },
      code: {
        python: `
def largest_set(cups):
    largest = max(cups)
    best, before = [0] * (largest + 1), [0] * (largest + 1)
    for cup in cups:
        best[cup] = 1                                #@ begin
    for cup in range(1, largest + 1):
        if best[cup] == 0:
            continue
        for size in range(2 * cup, largest + 1, cup):   #@ hand
            if best[size] and best[cup] + 1 > best[size]:   #@ offer
                best[size] = best[cup] + 1           #@ better
                before[size] = cup
    chosen, cup = [], best.index(max(best))          #@ walk
    while cup:
        chosen.append(cup)
        cup = before[cup]                            #@ walk
    return chosen                                    #@ end
`,
        js: `
function largestSet(cups) {
  const largest = cups.reduce((a, b) => Math.max(a, b));
  const best = new Array(largest + 1).fill(0), before = new Array(largest + 1).fill(0);
  for (const cup of cups) best[cup] = 1;             //@ begin
  let end = cups[0];
  for (let cup = 1; cup <= largest; cup++) {
    if (best[cup] === 0) continue;
    if (best[cup] > best[end]) end = cup;
    for (let size = 2 * cup; size <= largest; size += cup) {   //@ hand
      if (best[size] > 0 && best[cup] + 1 > best[size]) {   //@ offer
        best[size] = best[cup] + 1;                  //@ better
        before[size] = cup;
      }
    }
  }
  const chosen = [];
  for (let cup = end; cup > 0; cup = before[cup]) chosen.push(cup);   //@ walk
  return chosen;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] largestSet(int[] cups) {
    int largest = 0, end = cups[0];
    for (int cup : cups) largest = Math.max(largest, cup);
    int[] best = new int[largest + 1], before = new int[largest + 1];
    for (int cup : cups) best[cup] = 1;              //@ begin
    for (int cup = 1; cup <= largest; cup++) {
      if (best[cup] == 0) continue;
      if (best[cup] > best[end]) end = cup;
      for (int size = 2 * cup; size <= largest; size += cup) {   //@ hand
        if (best[size] > 0 && best[cup] + 1 > best[size]) {   //@ offer
          best[size] = best[cup] + 1;                //@ better
          before[size] = cup;
        }
      }
    }
    int[] chosen = new int[best[end]];
    int k = 0;
    for (int cup = end; cup > 0; cup = before[cup]) chosen[k++] = cup;   //@ walk
    return chosen;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> largestSet(const vector<int>& cups) {
  int largest = *max_element(cups.begin(), cups.end()), end = cups[0];
  vector<int> best(largest + 1, 0), before(largest + 1, 0);
  for (int cup : cups) best[cup] = 1;                //@ begin
  for (int cup = 1; cup <= largest; cup++) {
    if (best[cup] == 0) continue;
    if (best[cup] > best[end]) end = cup;
    for (int size = 2 * cup; size <= largest; size += cup) {   //@ hand
      if (best[size] > 0 && best[cup] + 1 > best[size]) {   //@ offer
        best[size] = best[cup] + 1;                  //@ better
        before[size] = cup;
      }
    }
  }
  vector<int> chosen;
  for (int cup = end; cup > 0; cup = before[cup]) chosen.push_back(cup);   //@ walk
  return chosen;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins with the smallest cup and takes every one that fits next',
      js: `
function largestSet(cups) {
  const chosen = [];
  for (const cup of [...cups].sort((a, b) => a - b)) if (!chosen.length || cup % chosen.at(-1) === 0) chosen.push(cup);
  return chosen;
}
`,
    },
    {
      name: 'Forgets to sort',
      js: `
function largestSet(cups) {
  const sets = [];
  for (const cup of cups) {
    let set = [];
    for (const s of sets) if (cup % s.at(-1) === 0 && s.length > set.length) set = s;
    sets.push([...set, cup]);
  }
  return sets.reduce((a, b) => (b.length > a.length ? b : a));
}
`,
    },
    {
      name: 'Takes all cups that fill the same one',
      js: `
function largestSet(cups) {
  const sets = cups.map((cup) => cups.filter((c) => cup % c === 0));
  return sets.reduce((a, b) => (b.length > a.length ? b : a));
}
`,
    },
    {
      name: 'Takes for granted that the largest cup is in the set',
      js: `
function largestSet(cups) {
  const sets = [];
  for (const cup of [...cups].sort((a, b) => a - b)) {
    let set = [];
    for (const s of sets) if (cup % s.at(-1) === 0 && s.length > set.length) set = s;
    sets.push([...set, cup]);
  }
  return sets.at(-1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the next cup that fits', text: 'After the 2 the 6 fits, and then nothing more. Leaving the 6 out makes room for 8 and 16. Which cup to take next can only be decided once you know how far each one leads.', wrong: 'Begins with the smallest cup and takes every one that fits next', shows: { cups: [2, 6, 8, 16] } },
    { title: 'Looking only at cups that stand earlier in the list', text: 'The question has nothing to do with the order in the drawer. Without sorting, a small cup that stands behind a large one is never found.', wrong: 'Forgets to sort', shows: { cups: [4, 2] } },
    { title: 'Collecting everything that divides one number', text: '2 and 3 both divide 6, but not each other. Not only the pairs with the largest cup count, but any two.', wrong: 'Takes all cups that fill the same one', shows: { cups: [2, 3, 6] } },
    { title: 'Reading off the last number', text: 'The largest cup may fit nothing at all. Look for the highest value in the whole of `best` and walk back from there.', wrong: 'Takes for granted that the largest cup is in the set', shows: { cups: [3, 6, 7] } },
  ],
  questions: [
    { q: 'Why is it enough to test one pair for each new cup?', a: 'Dividing is passed on. If a divides b and b divides c, then c is a multiple of a multiple of a, so a divides c. In a set sorted by size every cup divides the next one, and so also all later ones.' },
    { q: 'How long can such a chain get?', a: 'Each number is at least twice the one before it. Up to 200,000 a chain that begins with 1 can double 17 times, to 131,072. So it has at most 18 numbers, however long the list is.' },
    { q: 'What if a size may occur more than once?', a: 'Equal numbers divide each other, so all copies of a size may be in the same set. The way with sorting works as it is. In the table each size needs a count. Its number starts with that count and not with 1, and an offer adds the count of the cup that gets it.' },
    { q: 'Where else does this shape of solution fit?', a: 'Wherever things can be put in an order and a rule between two of them is passed on: longer than, inside of, later than. Then only the last thing chosen matters for the next one, and one number for each thing is enough.' },
  ],
  related: ['longest-increasing-subsequence', 'longest-row-of-nested-cards', 'all-divisors-of-a-number', 'longest-selection-with-fixed-step'],
}
