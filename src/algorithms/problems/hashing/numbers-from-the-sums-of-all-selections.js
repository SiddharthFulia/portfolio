const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const sign = (x) => (x < 0 ? `−${-x}` : `${x}`)
const signed = (x) => (x > 0 ? `+${x}` : sign(x))
const rising = (list) => [...list].sort((a, b) => a - b)
// The sum of every selection. Bit i of the place says whether number i is in
const sumsOf = (pipes) => pipes.reduce((sums, x) => [...sums, ...sums.map((s) => s + x)], [0])
const equal = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])
// Splits a sorted list into a lower half and the same values `size` higher
function halves(left, size) {
  const low = [], high = []
  let done = 0
  for (const x of left) if (done < high.length && high[done] === x) done++; else { low.push(x); high.push(x + size) }
  return [low, high]
}
function pipesOf(days) {
  const pipes = []
  let left = rising(days)
  while (left.length > 1) {
    const size = left[1] - left[0], [low, high] = halves(left, size)
    if (low.length * 2 !== left.length || !(low.includes(0) || high.includes(0))) return null
    pipes.push(low.includes(0) ? size : -size)
    left = low.includes(0) ? low : high
  }
  return left[0] === 0 ? pipes : null
}
// The sizes without signs, smallest first
const sizesOf = (days) => rising(pipesOf(days).map(Math.abs))
const mixed = (r, pipes) => ({ days: r.shuffle(sumsOf(pipes)) })
// The same without luck: the length is 2, 4, 8 …, so steps of 7 come to each place once
const stirred = (pipes) => { const sums = sumsOf(pipes); return { days: sums.map((_, i) => sums[(i * 7 + 3) % sums.length]) } }

export default {
  rank: 2020,
  title: 'Numbers from the sums of all selections',
  also: ['recover an array from its subset sums', 'find the array given subset sums', 'inverse subset sum problem', 'reconstruct numbers from all subset sums'],
  level: 'very hard',
  sections: ['backtracking', 'sorting'],
  parts: { hashing: 'two-sum', backtracking: 'subsets', sorting: 'sorted-neighbours' },
  tags: ['sorting', 'hash map', 'two pointers', 'greedy'],
  topics: ['hash-tables', 'sorting'],
  about: 'Every selection of pipes was open for one day. From the mixed notes on the water level, find out what each pipe does.',

  task: [
    'A basin has some pipes. An open pipe changes the water level by a fixed number of millimetres a day: a positive number if it fills, a negative one if it drains, and 0 if it is blocked.',
    'Every possible selection of pipes was open for exactly one day, also none at all and all together. The list `days` holds by how much the level changed on each day, but the notes got mixed up, and nobody knows which pipes were open when.',
    'Return the number of each pipe, in any order. If several answers fit the notes, any of them is right.',
  ],
  call: {
    name: 'pipeAmounts',
    takes: { days: { type: 'int[]', label: 'Change on each day', min: -150000, max: 150000, least: 2, upTo: 32768, most: 8 } },
    gives: 'int[]',
    valid: ({ days }) => {
      if (!Number.isInteger(Math.log2(days.length))) return 'Change on each day: with 1, 2, 3 … pipes there are 2, 4, 8 … days, so the list needs such a length.'
      const pipes = pipesOf(days)
      if (!pipes) return 'Change on each day: no pipes fit these numbers. Write down the sums of all selections of a few numbers, also the 0 for none.'
      return pipes.some((x) => Math.abs(x) > 10000) ? 'Change on each day: one pipe alone moves the level by 10,000 at most.' : undefined
    },
  },
  examples: [
    { in: { days: [4, 0, 8, -4, 3, 1, -1, 5] }, out: [3, -4, 5], why: 'Three pipes have 8 selections. None open gives 0, one alone 3, −4 or 5, two together −1, 8 or 1, and all three 4.' },
    { in: { days: [0, 3, -3, 0] }, out: [3, -3], why: 'One pipe fills by 3 and one drains by 3. Both together change nothing, so the 0 is there twice.' },
    { in: { days: [0, -6] }, out: [-6], why: 'A single pipe, and it drains. The 0 is the day on which it was closed.' },
  ],
  limits: [
    { is: '1 to 15 pipes', met: ({ days }) => days.length === 2 ** 15, so: 'That makes up to 32,768 days. Sorting them is quick. Testing all 32,768 choices of signs against all days is a billion steps and more.' },
    { is: 'Each pipe from −10,000 to 10,000', met: ({ days }) => Math.min(...days) === -150000, so: 'No sum is further from 0 than 150,000, so small numbers are enough everywhere.' },
  ],
  hints: [
    'Sort the days. On the day with the lowest number all draining pipes were open and no filling one. What is different on the day with the second lowest?',
    'So the gap between the lowest two is the size of one pipe, only its sign is missing. Each day has a partner on which just this pipe was different. Can you split the days into two halves with it?',
    'In one half the pipe was open, in the other it was closed. On one of the days with this pipe closed, all others were closed too. Which number has to be in that half?',
  ],
  asks: {
    views: { days: { type: 'row', label: 'days', index: false }, pipes: { type: 'row', label: 'pipes', index: false } },
    *steps({ days }) {
      const draw = (say, good = [], pipes = ['3', '−4', '5'], open = []) => ({ say, days: { cells: days.map(sign), tone: { good } }, pipes: { cells: pipes, tone: { now: open } } })
      yield draw('Eight notes, all mixed up. There are 2 · 2 · 2 = 8 selections of three pipes, so there are three pipes.', [], ['?', '?', '?'])
      yield draw('Say they are 3, −4 and 5. With no pipe open the level stays: here is the 0.', [1])
      yield draw('One open pipe alone gives its own number: 3, −4 and 5.', [4, 3, 7], undefined, [0, 1, 2])
      yield draw('3 and −4 together give −1. In the same way there are 3 + 5 = 8 and −4 + 5 = 1.', [6, 2, 5], undefined, [0, 1])
      yield draw('All three give 4. Now each note is used once, so the answer is right, in any order.', range(0, 8), undefined, [0, 1, 2])
    },
  },
  hidden: [
    { name: 'One blocked pipe', in: { days: [0, 0] }, breaks: 'Throwing away equal notes. Two days with 0 stand for one pipe that does nothing, and the answer is a list with one 0.', catches: ['Keeps equal notes only once'] },
    { name: 'Two drains', in: { days: [-9, 0, -2, -7] }, breaks: 'Forgetting the signs. Both pipes drain, by 2 and by 7.', catches: ['Forgets that a pipe can drain', 'Reads the sign the wrong way round'] },
    { name: 'Three equal pipes', in: stirred([6, 6, 6]), breaks: 'Looking up partners without counting them. 6 and 12 are there three times each.', catches: ['Keeps equal notes only once'] },
    { name: 'The large one fills', in: { days: [-7, 5, 0, -4, 2, -3, 1, -2] }, breaks: 'Taking the largest size first when the drains are chosen. 3 and 4 make the −7, the 5 has no place in it.', catches: ['Chooses the drains from the largest down'] },
    { name: 'A 0 in both halves', in: { days: [10, 0, -2, 8, -10, 0, 2, -8] }, breaks: 'Stopping when both halves hold a 0. Then both signs are right, and any of them may be taken.' },
    { name: 'Four pipes', in: stirred([-5, 7, -8, 11]), breaks: 'Pairing neighbours in the sorted list. With the sizes 5, 7, 8 and 11 the partners soon lie further apart.', catches: ['Pairs up neighbours in the sorted list', 'Reads the sign the wrong way round'] },
    { name: 'Three small drains, one large pipe', in: stirred([-2, 8, -3, -4]), breaks: 'Filling the lowest day with the largest size that fits. −9 is made of 2, 3 and 4, and with the 8 a 1 would be left.', catches: ['Chooses the drains from the largest down'] },
    { name: 'Only blocked pipes', in: { days: Array(16).fill(0) }, breaks: 'Waiting for a gap that is larger than 0. Four pipes do nothing, and the answer is four times 0.', catches: ['Keeps equal notes only once'] },
    { name: 'Fifteen pipes, by chance', size: 15, make: (r, n) => mixed(r, r.list(n, () => r.int(-10000, 10000))), breaks: 'Testing every choice of signs against all days. For 15 pipes there are 32,768 choices.', catches: ['every-sign'] },
    { name: 'Fifteen drains', size: 15, make: (r, n) => mixed(r, r.list(n, () => -r.int(1, 10000))), breaks: 'Hoping that the right signs are tried early. Here all fifteen are negative.', catches: ['every-sign', 'Forgets that a pipe can drain'] },
    { name: 'Fifteen equal drains', size: 15, make: (r, n) => mixed(r, Array(n).fill(-10000)), breaks: 'Mixing up equal notes. There are only 16 different numbers, and some of them stand there 6,435 times.', catches: ['every-sign', 'Keeps equal notes only once'] },
    { name: 'Fifteen equal pipes that fill', size: 15, make: (r, n) => mixed(r, Array(n).fill(10000)), breaks: 'Waiting for a negative day. Here the lowest day is the 0 itself, and the highest is 150,000.', catches: ['Reads the sign the wrong way round', 'Keeps equal notes only once'] },
    { name: 'Fifteen pipes, most of them blocked', size: 15, make: (r, n) => mixed(r, [r.int(1, 10000), r.int(1, 10000), ...Array(n - 2).fill(0)]), breaks: 'Looking for the partner of each day from the start of the list. Only 4 different numbers come, each at least 8,192 times.', catches: ['Keeps equal notes only once'] },
  ],
  same: (got, want, { days }) => Array.isArray(got) && got.every(Number.isInteger) && got.length === Math.log2(days.length) && equal(rising(sumsOf(got)), rising(days)),
  random: (r, n = 0) => mixed(r, r.list(n ? Math.min(15, n) : r.int(1, 3), () => (n ? r.int(-10000, 10000) : r.int(-9, 9)))),

  approaches: [
    {
      id: 'every-sign',
      name: 'Find the sizes, then try all signs',
      time: 'O(n · 4ⁿ)', space: 'O(2ⁿ)',
      cost: 'For n pipes there are 2ⁿ choices of signs, and each makes 2ⁿ sums that are sorted and compared. 8 pipes are done at once, 15 pipes need more than a billion steps.',
      idea: [
        'Forget the signs for a moment. If every draining pipe is turned round, each day rises by the same amount. So subtract the lowest number from all days: what is left are the sums of the sizes.',
        'The smallest value above the 0 has to be a size itself. Cross out all sums that can be made with it. The smallest value that is left is the next size, and so on.',
        'For the signs try everything: give each size a plus or a minus, make all sums, sort them and compare them with the days.',
      ],
      right: 'The smallest value that no selection of the known sizes explains needs an unknown one, and that one alone is not larger. So each size found is right. The real signs are among the choices, and a choice is only returned when all its sums agree with the days.',
      use: 'For a few pipes, and as a check for the quick ways. The sizes are found quickly, only the signs are slow.',
      views: { days: { type: 'row', label: 'days, sorted', index: false }, sizes: { type: 'row', label: 'sizes, with signs later', index: false }, made: { type: 'row', label: 'what the sizes add up to, sorted', index: false } },
      *steps({ days }) {
        const target = rising(days), sizes = sizesOf(days), n = sizes.length, lowest = target[0]
        const draw = (at, say, signs, made, tone = {}, vars = {}) => ({ at, say, vars: { lowest, ...vars }, days: { cells: target.map(sign) }, sizes: { cells: signs }, made: { cells: made.map(sign), tone } })
        yield draw('begin', `The lowest day is ${sign(lowest)}. Measured from there, the days are ${join(target.map((x) => x - lowest))}.`, [], [0])
        for (const i of range(0, n)) {
          const sums = rising(sumsOf(sizes.slice(0, i + 1)))
          yield draw('size', `The smallest of them without an explanation is ${sizes[i]}, so that is a size. Now ${sums.length} values are explained.`, sizes.slice(0, i + 1), sums)
        }
        for (const signs of range(0, 2 ** n)) {
          const pipes = sizes.map((x, i) => ((signs >> i) & 1 ? -x : x)), made = rising(sumsOf(pipes)), fits = equal(made, target)
          yield draw(fits ? ['make', 'end'] : 'make', fits ? `${join(pipes.map(signed))} make exactly the sorted days. That is the answer.` : `${join(pipes.map(signed))}: the lowest would be ${sign(made[0])}${made[0] === lowest ? ', but other sums differ' : `, not ${sign(lowest)}`}.`, pipes.map(signed), made, { [fits ? 'good' : 'bad']: range(0, made.length).filter((i) => fits || made[i] !== target[i]) }, { signs })
          if (fits) return pipes
        }
        return []
      },
      code: {
        python: `
from collections import Counter

def pipe_amounts(days):
    target, lowest = sorted(days), min(days)       #@ begin
    count = Counter(x - lowest for x in days)      #@ begin
    sizes, sums = [], [0]                          #@ begin
    count[0] -= 1                                  #@ begin
    for value in sorted(count):
        while count[value] > 0:
            sizes.append(value)                    #@ size
            more = [s + value for s in sums]       #@ size
            for s in more:                         #@ size
                count[s] -= 1                      #@ size
            sums += more                           #@ size
    for signs in range(1 << len(sizes)):
        pipes = [-x if signs >> i & 1 else x for i, x in enumerate(sizes)]         #@ make
        made = [0]                                 #@ make
        for x in pipes:                            #@ make
            made += [s + x for s in made]          #@ make
        if sorted(made) == target:                 #@ make
            return pipes                           #@ end
`,
        js: `
function pipeAmounts(days) {
  const target = Int32Array.from(days).sort(), lowest = target[0];         //@ begin
  const count = new Map();                         //@ begin
  for (const x of target) count.set(x - lowest, (count.get(x - lowest) ?? 0) + 1); //@ begin
  const sizes = [], sums = [0];                    //@ begin
  count.set(0, count.get(0) - 1);                  //@ begin
  for (const value of [...count.keys()]) {
    while (count.get(value) > 0) {
      sizes.push(value);                           //@ size
      const more = sums.map((s) => s + value);     //@ size
      for (const s of more) {                      //@ size
        count.set(s, count.get(s) - 1);            //@ size
        sums.push(s);                              //@ size
      }
    }
  }
  for (let signs = 0; signs < 1 << sizes.length; signs++) {
    const pipes = sizes.map((x, i) => (signs >> i & 1 ? -x : x));          //@ make
    const made = new Int32Array(target.length);    //@ make
    for (let i = 0; i < pipes.length; i++) {       //@ make
      for (let s = 0; s < 1 << i; s++) made[(1 << i) + s] = made[s] + pipes[i];    //@ make
    }
    made.sort();                                   //@ make
    if (made.every((x, i) => x === target[i])) return pipes;       //@ make end
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] pipeAmounts(int[] days) {
    int[] target = days.clone();                   //@ begin
    Arrays.sort(target);                           //@ begin
    int lowest = target[0], n = 0;                 //@ begin
    TreeMap<Integer, Integer> count = new TreeMap<>();     //@ begin
    for (int x : days) count.merge(x - lowest, 1, Integer::sum);   //@ begin
    int[] sizes = new int[15], sums = new int[days.length];        //@ begin
    count.put(0, count.get(0) - 1);                //@ begin
    for (int value : count.keySet()) {
      while (count.get(value) > 0) {
        for (int s = 0; s < 1 << n; s++) {         //@ size
          sums[(1 << n) + s] = sums[s] + value;    //@ size
          count.put(sums[s] + value, count.get(sums[s] + value) - 1);      //@ size
        }
        sizes[n++] = value;                        //@ size
      }
    }
    for (int signs = 0; signs < 1 << n; signs++) {
      int[] pipes = new int[n], made = new int[1 << n];    //@ make
      for (int i = 0; i < n; i++) {                //@ make
        pipes[i] = (signs >> i & 1) == 1 ? -sizes[i] : sizes[i];   //@ make
        for (int s = 0; s < 1 << i; s++) made[(1 << i) + s] = made[s] + pipes[i];  //@ make
      }
      Arrays.sort(made);                           //@ make
      if (Arrays.equals(made, target)) return pipes;       //@ make end
    }
    return new int[0];
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

vector<int> pipeAmounts(const vector<int>& days) {
  vector<int> target = days, sizes, sums = {0};    //@ begin
  sort(target.begin(), target.end());              //@ begin
  map<int, int> count;                             //@ begin
  for (int x : days) count[x - target[0]]++;       //@ begin
  count[0]--;                                      //@ begin
  for (auto& [value, left] : count) {
    while (left > 0) {
      sizes.push_back(value);                      //@ size
      for (int i = 0, half = sums.size(); i < half; i++) { //@ size
        sums.push_back(sums[i] + value);           //@ size
        count[sums.back()]--;                      //@ size
      }
    }
  }
  int n = sizes.size();
  for (int signs = 0; signs < 1 << n; signs++) {
    vector<int> pipes(n), made = {0};              //@ make
    for (int i = 0; i < n; i++) {                  //@ make
      pipes[i] = signs >> i & 1 ? -sizes[i] : sizes[i];    //@ make
      for (int s = 0; s < 1 << i; s++) made.push_back(made[s] + pipes[i]); //@ make
    }
    sort(made.begin(), made.end());                //@ make
    if (made == target) return pipes;              //@ make end
  }
  return {};
}
`,
      },
    },
    {
      id: 'drains-from-the-lowest',
      name: 'Find the sizes, and the drains in the lowest day',
      time: 'O(n · 2ⁿ)', space: 'O(2ⁿ)',
      cost: 'The sizes cost one pass over the sorted days, each day is crossed out once. The sums of all selections are there already, so the signs take one look through 2ⁿ of them: 32,768 for 15 pipes.',
      idea: [
        'The sizes come as before: measure from the lowest day, and take again and again the smallest value that is not explained yet.',
        'For the signs one number is enough. On the lowest day just the draining pipes were open. So they are a selection of the sizes that adds up to the lowest day without its minus.',
        'Keep the sums in such an order that bit i of a place tells whether size i is in. Then look for the place of that sum and read the drains from its bits.',
      ],
      right: 'Turning a pipe round moves all sums by its size. With the drains of any selection that adds up to the right amount, the sums of the sizes move down by exactly as much as they were moved up before. So they become the days again, whichever selection it was.',
      use: 'When you want sizes and signs apart from each other. It also shows why several answers can be right.',
      views: { above: { type: 'row', label: 'days, measured from the lowest', index: false }, sizes: { type: 'row', label: 'sizes', index: false }, sums: { type: 'row', label: 'sums of the sizes so far' } },
      *steps({ days }) {
        const lowest = Math.min(...days), above = rising(days.map((x) => x - lowest)), sizes = sizesOf(days), n = sizes.length, gone = new Set([0])
        const draw = (at, say, known, tone, sumTone = {}) => ({ at, say, vars: { lowest }, above: { cells: above, tone }, sizes: { cells: known }, sums: { cells: sumsOf(known.map(Math.abs)), tone: sumTone } })
        yield draw('begin', `The lowest day is ${sign(lowest)}. Measure all days from there, and cross out the 0 for no pipe.`, [], { gone: [0] })
        for (const i of range(0, n)) {
          const sums = sumsOf(sizes.slice(0, i + 1)), fresh = sums.slice(1 << i), now = []
          for (const s of fresh) { const at = range(0, above.length).find((j) => above[j] === s && !gone.has(j)); gone.add(at); now.push(at) }
          yield draw('size', `The smallest one left is ${sizes[i]}, a new size. It explains ${join(rising(fresh))}.`, sizes.slice(0, i + 1), { gone: [...gone].filter((j) => !now.includes(j)), good: now }, { good: range(1 << i, 2 << i) })
        }
        const sums = sumsOf(sizes), chosen = sums.indexOf(-lowest), drains = sizes.filter((_, i) => (chosen >> i) & 1), pipes = sizes.map((x, i) => ((chosen >> i) & 1 ? -x : x))
        yield draw('signs', lowest ? `The drains together make ${sign(lowest)}. The sum ${-lowest} stands at place ${chosen}, counted from 0, and is made of ${join(drains)}.` : 'The lowest day is 0, so no pipe drains.', sizes, { gone: range(0, above.length) }, { now: [chosen] })
        yield { ...draw('end', lowest ? `So ${drains.length === 1 ? `the size ${drains[0]} gets` : `the sizes ${join(drains)} get`} a minus: ${join(pipes.map(sign))}.` : `All signs are plus: ${join(pipes)}.`, sizes, { gone: range(0, above.length) }, { now: [chosen] }), sizes: { cells: pipes.map(signed), tone: { good: range(0, n) } } }
        return pipes
      },
      code: {
        python: `
from collections import Counter

def pipe_amounts(days):
    lowest = min(days)                             #@ begin
    count = Counter(x - lowest for x in days)      #@ begin
    sizes, sums = [], [0]                          #@ begin
    count[0] -= 1                                  #@ begin
    for value in sorted(count):
        while count[value] > 0:
            sizes.append(value)                    #@ size
            more = [s + value for s in sums]       #@ size
            for s in more:                         #@ size
                count[s] -= 1                      #@ size
            sums += more                           #@ size
    chosen = sums.index(-lowest)                   #@ signs
    return [-x if chosen >> i & 1 else x for i, x in enumerate(sizes)]             #@ end
`,
        js: `
function pipeAmounts(days) {
  const sorted = Int32Array.from(days).sort(), lowest = sorted[0];         //@ begin
  const count = new Map();                         //@ begin
  for (const x of sorted) count.set(x - lowest, (count.get(x - lowest) ?? 0) + 1); //@ begin
  const sizes = [], sums = [0];                    //@ begin
  count.set(0, count.get(0) - 1);                  //@ begin
  for (const value of [...count.keys()]) {
    while (count.get(value) > 0) {
      sizes.push(value);                           //@ size
      const more = sums.map((s) => s + value);     //@ size
      for (const s of more) {                      //@ size
        count.set(s, count.get(s) - 1);            //@ size
        sums.push(s);                              //@ size
      }
    }
  }
  const chosen = sums.findIndex((s) => s === -lowest);     //@ signs
  return sizes.map((x, i) => (chosen >> i & 1 ? -x : x));  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] pipeAmounts(int[] days) {
    int lowest = Arrays.stream(days).min().getAsInt(), n = 0;      //@ begin
    TreeMap<Integer, Integer> count = new TreeMap<>();     //@ begin
    for (int x : days) count.merge(x - lowest, 1, Integer::sum);   //@ begin
    int[] sizes = new int[15], sums = new int[days.length];        //@ begin
    count.put(0, count.get(0) - 1);                //@ begin
    for (int value : count.keySet()) {
      while (count.get(value) > 0) {
        for (int s = 0; s < 1 << n; s++) {         //@ size
          sums[(1 << n) + s] = sums[s] + value;    //@ size
          count.put(sums[s] + value, count.get(sums[s] + value) - 1);      //@ size
        }
        sizes[n++] = value;                        //@ size
      }
    }
    int chosen = 0;                                //@ signs
    while (sums[chosen] != -lowest) chosen++;      //@ signs
    int[] pipes = new int[n];                      //@ end
    for (int i = 0; i < n; i++) {                  //@ end
      pipes[i] = (chosen >> i & 1) == 1 ? -sizes[i] : sizes[i];    //@ end
    }
    return pipes;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

vector<int> pipeAmounts(const vector<int>& days) {
  int lowest = *min_element(days.begin(), days.end());     //@ begin
  vector<int> sizes, sums = {0};                   //@ begin
  map<int, int> count;                             //@ begin
  for (int x : days) count[x - lowest]++;          //@ begin
  count[0]--;                                      //@ begin
  for (auto& [value, left] : count) {
    while (left > 0) {
      sizes.push_back(value);                      //@ size
      for (int i = 0, half = sums.size(); i < half; i++) { //@ size
        sums.push_back(sums[i] + value);           //@ size
        count[sums.back()]--;                      //@ size
      }
    }
  }
  int chosen = find(sums.begin(), sums.end(), -lowest) - sums.begin();     //@ signs
  for (int i = 0; i < (int)sizes.size(); i++) {    //@ end
    if (chosen >> i & 1) sizes[i] = -sizes[i];     //@ end
  }
  return sizes;                                    //@ end
}
`,
      },
    },
    {
      id: 'the-half-with-the-zero',
      name: 'Split into halves and keep the one with the 0',
      time: 'O(n · 2ⁿ)', space: 'O(2ⁿ)',
      cost: 'Sorting 2ⁿ days takes n · 2ⁿ steps. The passes look at 2ⁿ, then at half as many, a quarter and so on, together less than 2 · 2ⁿ. No map is needed.',
      idea: [
        'In the sorted days the lowest two differ by the size of one pipe. Each day has a partner in which only this pipe is different, and it lies exactly that much higher.',
        'So split the days: go from low to high, put each into the lower half and expect its partner in the upper one. When the next day is the partner we are waiting for, cross it out.',
        'If the pipe fills, it was closed in the lower half. If it drains, it was closed in the upper half. The half with the pipe closed must hold the 0, the day without any open pipe. Keep this half: it is the same question with one pipe less.',
      ],
      right: 'The lowest day that is left has no lower partner, so it belongs to the lower half, and its partner is fixed. Step by step both halves are forced. The half that is kept holds the sums of all other pipes. If both halves hold a 0, both signs lead to an answer that fits.',
      use: 'The best way here: sizes and signs come together, with nothing but lists.',
      views: { days: { type: 'row', label: 'sorted days that are left', index: false }, halves: { type: 'grid', label: 'partners, one below the other' }, pipes: { type: 'row', label: 'pipes', index: false } },
      *steps({ days }) {
        const pipes = []
        let left = rising(days)
        const draw = (at, say, rows, tone = {}, rowTone = {}) => ({ at, say, vars: { left: left.length }, days: { cells: left.map(sign), tone }, halves: { left: ['lower', 'upper'], rows: rows.map((row) => row.map(sign)), tone: rowTone }, pipes: { cells: pipes.map(signed), tone: { good: pipes.length ? [pipes.length - 1] : [] } } })
        const blank = () => [range(0, left.length >> 1).map(() => ''), range(0, left.length >> 1).map(() => '')]
        yield { ...draw('begin', 'Sort the days. The 0 is the day without any open pipe, keep an eye on it.', blank(), { now: [left.indexOf(0)] }) }
        while (left.length > 1) {
          const size = left[1] - left[0], [low, high] = halves(left, size), up = low.includes(0), row = up ? 0 : 1
          yield draw(['gap', 'split'], `The lowest two are ${sign(left[0])} and ${sign(left[1])}, so one pipe has the size ${size}. Each day gets its partner ${size ? `${size} higher` : 'with the same number'}.`, [low, high], { now: [0, 1] })
          pipes.push(up ? size : -size)
          const both = low.includes(0) && high.includes(0) && size
          yield { ...draw(up ? 'low' : 'high', `${both ? 'Both halves hold a 0, so take the lower one' : up ? 'The 0 is in the lower half, so the pipe was closed there' : 'The 0 is in the upper half, so the pipe was closed there'}: ${size ? `it ${up ? 'fills' : 'drains'}, ${signed(pipes.at(-1))}` : 'it is a blocked pipe, 0'}. Keep this half.`, [low, high], {}, { good: range(0, low.length).map((c) => [row, c]), now: [[row, (up ? low : high).indexOf(0)]] }), vars: { left: low.length } }
          left = up ? low : high
        }
        yield draw('end', `Only the 0 is left. The ${pipes.length === 1 ? 'pipe is' : 'pipes are'} ${join(pipes.map(sign))}.`, [[], []], { good: [0] })
        return pipes
      },
      code: {
        python: `
def pipe_amounts(days):
    left, pipes = sorted(days), []                 #@ begin
    while len(left) > 1:
        size = left[1] - left[0]                   #@ gap
        low, high, done = [], [], 0                #@ split
        for x in left:                             #@ split
            if done < len(high) and high[done] == x:       #@ split
                done += 1                          #@ split
            else:
                low.append(x)                      #@ split
                high.append(x + size)              #@ split
        if 0 in low:
            pipes.append(size)                     #@ low
            left = low                             #@ low
        else:
            pipes.append(-size)                    #@ high
            left = high                            #@ high
    return pipes                                   #@ end
`,
        js: `
function pipeAmounts(days) {
  let left = [...days].sort((a, b) => a - b);      //@ begin
  const pipes = [];                                //@ begin
  while (left.length > 1) {
    const size = left[1] - left[0];                //@ gap
    const low = [], high = [];                     //@ split
    let done = 0;                                  //@ split
    for (const x of left) {                        //@ split
      if (done < high.length && high[done] === x) {        //@ split
        done++;                                    //@ split
      } else {
        low.push(x);                               //@ split
        high.push(x + size);                       //@ split
      }
    }
    if (low.includes(0)) {
      pipes.push(size);                            //@ low
      left = low;                                  //@ low
    } else {
      pipes.push(-size);                           //@ high
      left = high;                                 //@ high
    }
  }
  return pipes;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] pipeAmounts(int[] days) {
    int[] left = days.clone();                     //@ begin
    Arrays.sort(left);                             //@ begin
    List<Integer> pipes = new ArrayList<>();       //@ begin
    while (left.length > 1) {
      int size = left[1] - left[0];                //@ gap
      int[] low = new int[left.length / 2], high = new int[left.length / 2];       //@ split
      int count = 0, done = 0;                     //@ split
      boolean zero = false;                        //@ split
      for (int x : left) {                         //@ split
        if (done < count && high[done] == x) {     //@ split
          done++;                                  //@ split
        } else {
          zero |= x == 0;                          //@ split
          low[count] = x;                          //@ split
          high[count++] = x + size;                //@ split
        }
      }
      if (zero) {
        pipes.add(size);                           //@ low
        left = low;                                //@ low
      } else {
        pipes.add(-size);                          //@ high
        left = high;                               //@ high
      }
    }
    return pipes.stream().mapToInt(x -> x).toArray();      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> pipeAmounts(const vector<int>& days) {
  vector<int> left = days, pipes;                  //@ begin
  sort(left.begin(), left.end());                  //@ begin
  while (left.size() > 1) {
    int size = left[1] - left[0];                  //@ gap
    vector<int> low, high;                         //@ split
    size_t done = 0;                               //@ split
    for (int x : left) {                           //@ split
      if (done < high.size() && high[done] == x) { //@ split
        done++;                                    //@ split
      } else {
        low.push_back(x);                          //@ split
        high.push_back(x + size);                  //@ split
      }
    }
    if (count(low.begin(), low.end(), 0)) {
      pipes.push_back(size);                       //@ low
      left = low;                                  //@ low
    } else {
      pipes.push_back(-size);                      //@ high
      left = high;                                 //@ high
    }
  }
  return pipes;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets that a pipe can drain',
      js: `
function pipeAmounts(days) {
  let left = [...days].sort((a, b) => a - b);
  const pipes = [];
  while (left.length > 1) {
    const size = left[1] - left[0], low = [], high = [];
    let done = 0;
    for (const x of left) if (done < high.length && high[done] === x) done++; else { low.push(x); high.push(x + size); }
    pipes.push(size);
    left = low;
  }
  return pipes;
}
`,
    },
    {
      name: 'Reads the sign the wrong way round',
      js: `
function pipeAmounts(days) {
  let left = [...days].sort((a, b) => a - b);
  const pipes = [];
  while (left.length > 1) {
    const size = left[1] - left[0], low = [], high = [];
    let done = 0;
    for (const x of left) if (done < high.length && high[done] === x) done++; else { low.push(x); high.push(x + size); }
    pipes.push(low.includes(0) ? -size : size);
    left = low.includes(0) ? low : high;
  }
  return pipes;
}
`,
    },
    {
      name: 'Pairs up neighbours in the sorted list',
      js: `
function pipeAmounts(days) {
  let left = [...days].sort((a, b) => a - b);
  const pipes = [];
  while (left.length > 1) {
    const size = left[1] - left[0];
    const low = left.filter((_, i) => i % 2 === 0), high = left.filter((_, i) => i % 2);
    pipes.push(low.includes(0) ? size : -size);
    left = low.includes(0) ? low : high;
  }
  return pipes;
}
`,
    },
    {
      name: 'Keeps equal notes only once',
      js: `
function pipeAmounts(days) {
  let left = [...new Set(days)].sort((a, b) => a - b);
  const pipes = [];
  while (left.length > 1) {
    const size = left[1] - left[0], low = [], used = new Set();
    for (const x of left) if (!used.has(x)) { low.push(x); used.add(x + size); }
    const up = low.includes(0);
    pipes.push(up ? size : -size);
    left = up ? low : low.map((x) => x + size);
  }
  return pipes;
}
`,
    },
    {
      name: 'Chooses the drains from the largest down',
      js: `
function pipeAmounts(days) {
  let left = [...days].sort((a, b) => a - b), missing = -left[0];
  const sizes = [];
  while (left.length > 1) {
    const size = left[1] - left[0], low = [], high = [];
    let done = 0;
    for (const x of left) if (done < high.length && high[done] === x) done++; else { low.push(x); high.push(x + size); }
    sizes.push(size);
    left = low;
  }
  return sizes.reverse().map((x) => {
    if (x > missing) return x;
    missing -= x;
    return -x;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Returning sizes instead of numbers', text: 'The gap between two days says how much a pipe moves the level, not in which direction. Only the half with the 0 tells whether it fills or drains.', wrong: 'Forgets that a pipe can drain', shows: { days: [-9, 0, -2, -7] } },
    { title: 'Turning the sign round', text: 'If the 0 lies in the lower half, the pipe was closed on the lower days, so opening it raises the level: plus. A 0 in the upper half means minus.', wrong: 'Reads the sign the wrong way round', shows: { days: [0, -6] } },
    { title: 'Taking neighbours as partners', text: 'Only the lowest two are sure to be partners. Further up the pairs can cross each other: with −3, −4 and 5 the −3 belongs to the 0, and the −2 to the 1. Always look for the value that lies exactly one size higher.', wrong: 'Pairs up neighbours in the sorted list', shows: { days: [-7, 5, 0, -4, 2, -3, 1, -2] } },
    { title: 'Losing equal notes', text: 'Two selections can have the same sum, and a blocked pipe doubles everything. Each note has to be used once, so count them, or cross out one at a time.', wrong: 'Keeps equal notes only once', shows: { days: [0, 3, -3, 0] } },
    { title: 'Choosing the drains greedily', text: 'The drains have to add up to the lowest day exactly. With the sizes 3, 4 and 5 and the lowest day −7, whoever takes the 5 first is left with a 2 that nothing can fill.', wrong: 'Chooses the drains from the largest down', shows: { days: [-7, 5, 0, -4, 2, -3, 1, -2] } },
  ],
  questions: [
    { q: 'How can several answers fit?', a: 'Take the pipes 2, 5 and −7. Their sums are −7, −5, −2, 0, 0, 2, 5 and 7. Turn all three round, and the same eight numbers come out. This happens when some numbers add up to 0: turning all of these round leaves the notes as they are.' },
    { q: 'Could I use the two highest days instead?', a: 'Yes. On the highest day all filling pipes are open and no draining one. The second highest differs by the smallest size as well. Then you go from high to low and look for partners below.' },
    { q: 'What if I always tried both halves instead of looking for the 0?', a: 'That would even be quick enough. The two halves together are as long as the whole, so each of the n levels costs 2ⁿ steps. At the end a single number is left, and only ways that end with 0 are right.' },
    { q: 'Why does the list never need a map here?', a: 'Because the lower half is built in rising order, the partners we wait for rise too. Only the first one that is still open can come next, so a single pointer is enough.' },
  ],
  related: ['sums-of-all-selections', 'split-into-two-equal-sums', 'all-selections-of-a-list', 'four-lists-that-sum-to-zero', 'pair-with-given-sum'],
}
