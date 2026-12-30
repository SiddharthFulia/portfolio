const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sumOf = (xs) => xs.reduce((s, x) => s + x, 0)
const added = (xs) => (xs.length > 1 ? `${xs.join(' + ')} = ${sumOf(xs)}` : `${xs[0]}`)
// Which hills the best total was made of, read from the table by walking back
const chosenIn = (best) => {
  const out = []
  for (let k = best.length - 1; k > 0;) if (best[k] === best[k - 1]) k--; else { out.unshift(k - 1); k -= 2 }
  return out
}

export default {
  rank: 75,
  title: 'Largest sum without neighbours',
  also: ['maximum sum of non-adjacent elements', 'house robber', 'independent set on a path'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'Choose numbers from a row so that no two of them stand side by side and their total is as large as possible.',

  task: [
    'Hills lie in a row. A radio mast on hill `i` would reach `people[i]` people, and nobody lives in reach of two hills. You may put up as many masts as you like, but two masts on neighbouring hills disturb each other. That is forbidden.',
    'Return the largest number of people that can be reached. Two or more hills in a row may stay empty.',
  ],
  call: {
    name: 'mostPeople',
    takes: { people: { type: 'int[]', label: 'People reached from each hill', min: 0, max: 1000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { people: [6, 3, 2, 8, 9, 7] }, out: 21, why: '6 + 8 + 7 = 21. Taking every other hill gives only 17 or 18.' },
    { in: { people: [6, 7, 5] }, out: 11, why: '6 + 5 is more than the 7 between them.' },
    { in: { people: [5, 1, 8, 4] }, out: 13, why: '5 + 8 = 13. The last hill stays empty.' },
  ],
  limits: [
    { is: '1 to 100,000 hills', so: 'With 40 hills there are already nearly 268 million allowed choices. So they cannot be tried one by one.' },
    { is: '0 to 1,000 people on each hill', so: 'The answer is at most 50 million, which fits into 32 bits.' },
  ],
  hints: [
    'Look at the last hill only. Either it gets a mast or it stays empty. What does each of the two mean for the hills before it?',
    'For the hills up to some point you need the best total. Which hills were chosen for it does not matter any more, except for one of them.',
    'Go from left to right. For each hill compare two totals: the best one without it, and the best one that leaves its neighbour empty, plus this hill.',
  ],
  asks: {
    views: { people: { type: 'row', label: 'people' } },
    *steps({ people }) {
      const draw = (say, tone = {}) => ({ say, people: { cells: people, tone } })
      yield draw('Six hills in a row. Each number says how many people a mast on this hill would reach.')
      yield draw('8 and 9 are the largest numbers, but they are neighbours. Both together are not allowed.', { bad: [3, 4] })
      yield draw('Every other hill is allowed: 6 + 2 + 9 = 17.', { pair: [0, 2, 4] })
      yield draw('Two empty hills side by side are fine too. 6 + 8 + 7 = 21.', { good: [0, 3, 5], gone: [1, 2] })
      yield draw('No allowed choice reaches more than 21 people. Return this number.', { good: [0, 3, 5] })
    },
  },
  cases: [
    { name: 'One hill', in: { people: [8] } },
    { name: 'Two hills', in: { people: [3, 7] } },
    { name: 'Nobody anywhere', in: { people: [0, 0, 0] } },
    { name: 'All equal', in: { people: [5, 5, 5, 5, 5] } },
    { name: 'A large one between small ones', in: { people: [2, 1, 1000, 4, 3] } },
    { name: 'Two empty hills in the middle', in: { people: [9, 1, 1, 9] } },
    { name: 'The largest numbers are the wrong ones', in: { people: [8, 9, 8, 1, 8, 9, 8] } },
    { name: 'Best without the last hill', in: { people: [2, 9, 1] } },
    { name: 'Rising numbers', in: { people: [1, 2, 3, 4, 5, 6, 7] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 8)) => ({ people: r.ints(n, 0, n > 8 ? 1000 : r.pick([3, 9, 20])) }),
  worst: (n) => ({ people: upTo(n).map((i) => (i * 7919) % 1001) }),

  approaches: [
    {
      id: 'take-or-leave',
      name: 'Take or leave each hill',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each further hill makes about 1.6 times as many allowed choices. Six hills have 21 of them, 40 have nearly 268 million.',
      idea: [
        'Decide hill by hill. Leave it empty, and go on with the next one. Or put up a mast, and go on with the hill after the next, because the neighbour is forbidden now.',
        'Behind the last hill a choice is finished. Of the two outcomes at each hill the better one counts.',
      ],
      right: 'An allowed choice says yes or no to every hill, and after a yes comes a no. These are exactly the ways the function can take. So it meets each allowed choice once and a forbidden one never, and the best of them is the answer.',
      use: 'For up to about 30 hills, or to check a faster solution.',
      views: { people: { type: 'row', label: 'people' } },
      *steps({ people }) {
        const n = people.length, asked = Array(n + 2).fill(0)
        let best = -1, tried = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { tried, best: Math.max(best, 0) }, people: { cells: people, tone } })
        yield draw('leave', 'At each hill there are two ways on. First leave it empty and see what the others bring, later come back and take it.')
        function* from(i, chosen, mark) {
          asked[i]++
          if (i < n) {
            const leave = yield* from(i + 1, chosen, 'leave')
            const take = people[i] + (yield* from(i + 2, [...chosen, i], 'take'))
            return Math.max(leave, take)
          }
          const total = sumOf(chosen.map((k) => people[k])), more = total > best
          tried++
          best = Math.max(best, total)
          yield draw([mark, 'end'], `${chosen.length ? `${chosen.length > 1 ? 'Masts on' : 'A mast on hill'} ${chosen.join(', ')}: ${added(chosen.map((k) => people[k]))}.` : 'All hills stay empty: 0.'} ${tried === 1 ? 'Now the last hill is taken instead, and so on.' : more ? 'That is the best so far.' : `The best stays ${best}.`}`, { [more ? 'good' : 'pair']: chosen, gone: upTo(n).filter((k) => !chosen.includes(k)) })
          return 0
        }
        const answer = yield* from(0, [])
        yield draw('better', `All ${tried} allowed choices were tried, the best reaches ${answer}.${n > 2 ? ` What hill ${n - 1} can bring was worked out ${asked[n - 1]} times, with the same result each time.` : ''}`)
        return answer
      },
      code: {
        python: `
def most_people(people):
    def best_from(i):
        if i >= len(people):
            return 0                             #@ end
        leave = best_from(i + 1)                 #@ leave
        take = people[i] + best_from(i + 2)      #@ take
        return max(leave, take)                  #@ better

    return best_from(0)
`,
        js: `
function mostPeople(people) {
  function bestFrom(i) {
    if (i >= people.length) return 0;            //@ end
    const leave = bestFrom(i + 1);               //@ leave
    const take = people[i] + bestFrom(i + 2);    //@ take
    return Math.max(leave, take);                //@ better
  }
  return bestFrom(0);
}
`,
        java: `
class Solution {
  static int mostPeople(int[] people) {
    return bestFrom(people, 0);
  }

  static int bestFrom(int[] people, int i) {
    if (i >= people.length) return 0;            //@ end
    int leave = bestFrom(people, i + 1);         //@ leave
    int take = people[i] + bestFrom(people, i + 2);   //@ take
    return Math.max(leave, take);                //@ better
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestFrom(const vector<int>& people, size_t i) {
  if (i >= people.size()) return 0;              //@ end
  int leave = bestFrom(people, i + 1);           //@ leave
  int take = people[i] + bestFrom(people, i + 2);   //@ take
  return max(leave, take);                       //@ better
}

int mostPeople(const vector<int>& people) {
  return bestFrom(people, 0);
}
`,
      },
    },
    {
      id: 'best-of-the-first-hills',
      name: 'A table: the best of the first k hills',
      time: 'O(n)', space: 'O(n)',
      cost: 'One comparison and one addition for each hill. The table has one entry more than there are hills.',
      idea: [
        'The recursion asks the same thing many times, although there are only n different questions. So answer each of them once and keep the results: `best[k]` is the largest total for the first `k` hills alone.',
        'With no hill the total is 0. For the k-th hill there are two totals to compare. Without it you keep `best[k - 1]`. With it, its neighbour must stay empty, so it comes on top of `best[k - 2]`.',
      ],
      right: 'Think of the best choice among the first k hills. If the k-th is empty, the rest is a best choice for k − 1 hills. If it has a mast, the one before is empty, and the rest must be a best choice for k − 2 hills, or it could be exchanged for a better one. The table compares exactly these two.',
      use: 'When you also want to know which hills to take: walk back through the table and see where the total changed.',
      views: { people: { type: 'row', label: 'people' }, best: { type: 'row', label: 'best: largest total of the first k hills' } },
      *steps({ people }) {
        const n = people.length, best = [0]
        const draw = (at, say, vars, tone = {}, inBest = {}) => ({ at, say, vars, people: { cells: people, shift: 1, tone }, best: { cells: best, tone: inBest } })
        yield draw('begin', 'No hill, no people: best[0] = 0. The hills stand one place to the right, so each is above its own entry.', { k: 0 }, {}, { now: [0] })
        for (let k = 1; k <= n; k++) {
          const x = people[k - 1], leave = best[k - 1], base = k > 1 ? best[k - 2] : 0, take = base + x
          best.push(Math.max(leave, take))
          const more = take > leave
          yield draw(['leave', 'take', 'write'], k === 1 ? `The first hill alone: with a mast ${x}, without it 0. Write ${best[1]}.` : `Hill ${k - 1}: empty, the total stays ${leave}. With a mast it is ${base} + ${x} = ${take}, since hill ${k - 2} is empty then. ${more ? 'Take it' : leave === take ? 'Both are equal' : 'Leave it'}: ${best[k]}.`, { k, leave, take }, { [more ? 'good' : 'gone']: [k - 1] }, { pair: [more ? Math.max(0, k - 2) : k - 1], good: [k] })
        }
        const chosen = chosenIn(best)
        yield draw('end', `best[${n}] is ${best[n]}.${chosen.length ? ` Walking back to where the total grew shows the masts: ${chosen.length > 1 ? `hills ${chosen.slice(0, -1).join(', ')} and ${chosen.at(-1)}` : `hill ${chosen[0]}`}.` : ''}`, { k: n }, { good: chosen }, { good: [n] })
        return best[n]
      },
      code: {
        python: `
def most_people(people):
    best = [0]                                       #@ begin
    for k in range(1, len(people) + 1):
        leave = best[k - 1]                          #@ leave
        take = people[k - 1] + (best[k - 2] if k > 1 else 0)   #@ take
        best.append(max(leave, take))                #@ write
    return best[-1]                                  #@ end
`,
        js: `
function mostPeople(people) {
  const best = [0];                                  //@ begin
  for (let k = 1; k <= people.length; k++) {
    const leave = best[k - 1];                       //@ leave
    const take = people[k - 1] + (k > 1 ? best[k - 2] : 0);   //@ take
    best.push(Math.max(leave, take));                //@ write
  }
  return best[people.length];                        //@ end
}
`,
        java: `
class Solution {
  static int mostPeople(int[] people) {
    int n = people.length;
    int[] best = new int[n + 1];                     //@ begin
    for (int k = 1; k <= n; k++) {
      int leave = best[k - 1];                       //@ leave
      int take = people[k - 1] + (k > 1 ? best[k - 2] : 0);   //@ take
      best[k] = Math.max(leave, take);               //@ write
    }
    return best[n];                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostPeople(const vector<int>& people) {
  int n = people.size();
  vector<int> best(n + 1, 0);                        //@ begin
  for (int k = 1; k <= n; k++) {
    int leave = best[k - 1];                         //@ leave
    int take = people[k - 1] + (k > 1 ? best[k - 2] : 0);   //@ take
    best[k] = max(leave, take);                      //@ write
  }
  return best[n];                                    //@ end
}
`,
      },
    },
    {
      id: 'two-totals',
      name: 'Two totals: empty here, or a mast here',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two short calculations for each hill, and only two numbers in memory.',
      idea: [
        'After each hill there are only two cases: it is empty, or it has a mast. Carry the best total for each of the two.',
        'A mast on the next hill can only follow the case empty, so its total is `empty` plus the people there. An empty hill may follow both, so take the larger of the two.',
      ],
      right: 'What later hills may do depends on one thing only: whether the last one has a mast. Among all choices with the same last hill, the one with the largest total can be continued just like the others, so the others can be forgotten. The two numbers therefore hold everything that still counts.',
      use: 'For very long rows. The idea of one total for each state also works when the rule is longer, for example two empty hills after each mast.',
      views: { people: { type: 'row', label: 'people' }, totals: { type: 'grid', label: 'best total up to here, by the state of this hill' } },
      *steps({ people }) {
        const rows = [people.map(() => ''), people.map(() => '')], done = (i) => upTo(i).flatMap((c) => [[0, c], [1, c]])
        const draw = (at, say, vars, i, tone, arrows = []) => ({ at, say, vars, people: { cells: people, at: { i: i < people.length ? i : null }, tone: i < people.length ? { now: [i] } : {} }, totals: { rows, left: ['empty', 'mast'], tone, arrows } })
        let empty = 0, mast = 0
        yield draw('begin', 'Before the first hill both totals are 0.', { empty, mast }, people.length, {})
        for (let i = 0; i < people.length; i++) {
          const x = people[i], withMast = empty + x, without = Math.max(empty, mast), from = mast > empty ? 1 : 0
          rows[1][i] = withMast
          yield draw('mast', i ? `A mast on hill ${i}: hill ${i - 1} must be empty, so ${empty} + ${x} = ${withMast}.` : `A mast on hill 0 reaches ${x}.`, { empty, mast }, i, { gone: done(i - 1), pair: i ? [[0, i - 1]] : [], good: [[1, i]] }, i ? [[[0, i - 1], [1, i]]] : [])
          rows[0][i] = without
          yield draw('empty', i ? `Hill ${i} empty: hill ${i - 1} may be either. The larger of ${empty} and ${mast} is ${without}.` : 'Leaving hill 0 empty keeps the total at 0.', { empty: without, mast: withMast }, i, { gone: done(i - 1), pair: i ? [[from, i - 1]] : [], good: [[0, i]] }, i ? [[[from, i - 1], [0, i]]] : [])
          empty = without
          mast = withMast
        }
        const last = people.length - 1
        yield draw('end', `The last hill may be empty or not. The larger of ${empty} and ${mast} is the answer: ${Math.max(empty, mast)}.`, { empty, mast }, people.length, { gone: done(last), good: [[mast > empty ? 1 : 0, last]] })
        return Math.max(empty, mast)
      },
      code: {
        python: `
def most_people(people):
    empty = mast = 0                      #@ begin
    for here in people:
        with_mast = empty + here          #@ mast
        empty = max(empty, mast)          #@ empty
        mast = with_mast
    return max(empty, mast)               #@ end
`,
        js: `
function mostPeople(people) {
  let empty = 0, mast = 0;                //@ begin
  for (const here of people) {
    const withMast = empty + here;        //@ mast
    empty = Math.max(empty, mast);        //@ empty
    mast = withMast;
  }
  return Math.max(empty, mast);           //@ end
}
`,
        java: `
class Solution {
  static int mostPeople(int[] people) {
    int empty = 0, mast = 0;              //@ begin
    for (int here : people) {
      int withMast = empty + here;        //@ mast
      empty = Math.max(empty, mast);      //@ empty
      mast = withMast;
    }
    return Math.max(empty, mast);         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostPeople(const vector<int>& people) {
  int empty = 0, mast = 0;                //@ begin
  for (int here : people) {
    int withMast = empty + here;          //@ mast
    empty = max(empty, mast);             //@ empty
    mast = withMast;
  }
  return max(empty, mast);                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes every other hill, from the first or from the second',
      js: `
function mostPeople(people) {
  const total = [0, 0];
  people.forEach((x, i) => { total[i % 2] += x; });
  return Math.max(...total);
}
`,
    },
    {
      name: 'Takes the largest hill that is still allowed, again and again',
      js: `
function mostPeople(people) {
  const mast = people.map(() => false);
  const places = people.map((_, i) => i).sort((a, b) => people[b] - people[a]);
  let total = 0;
  for (const i of places) if (!mast[i - 1] && !mast[i + 1]) { mast[i] = true; total += people[i]; }
  return total;
}
`,
    },
    {
      name: 'Returns the best total that uses the last hill',
      js: `
function mostPeople(people) {
  let before = 0, last = 0, mast = 0;
  for (const x of people) {
    mast = before + x;
    [before, last] = [last, Math.max(last, mast)];
  }
  return mast;
}
`,
    },
    {
      name: 'Decides by looking at the right neighbour only',
      js: `
function mostPeople(people) {
  let total = 0;
  for (let i = 0; i < people.length; i++) {
    if (i + 1 === people.length || people[i] >= people[i + 1]) { total += people[i]; i++; }
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking every other hill', text: 'The rule forbids neighbours, it does not demand a mast on every second hill. Sometimes two empty hills in a row are the price for reaching two large ones.', wrong: 'Takes every other hill, from the first or from the second', shows: { people: [9, 1, 1, 9] } },
    { title: 'Grabbing the largest number first', text: 'The largest hill rules out both of its neighbours, and these can be worth more together. One look at a number does not show that.', wrong: 'Takes the largest hill that is still allowed, again and again', shows: { people: [6, 7, 5] } },
    { title: 'Answering with the total that ends in a mast', text: 'The last hill may have to stay empty. So the answer is the larger one of both cases, not the last sum that was formed.', wrong: 'Returns the best total that uses the last hill', shows: { people: [2, 9, 1] } },
    { title: 'Overwriting a total too early', text: 'In the short version `empty` is needed for the new `mast` and must not have changed yet. Work out both new totals from the old ones, then store them.' },
  ],
  questions: [
    { q: 'How do I find out which hills are chosen?', a: 'Keep the whole table and walk back from its end. If `best[k]` equals `best[k - 1]`, hill k − 1 stays empty, so go one entry back. If not, it has a mast, so note it and go two entries back.' },
    { q: 'What if the hills form a ring?', a: 'Then the first and the last one are neighbours as well, and at most one of them gets a mast. Solve the row twice, once without the first hill and once without the last, and take the larger answer.' },
    { q: 'What changes if numbers can be negative?', a: 'Nothing in the rules: a hill that lowers the total is left empty by the comparison. Only make sure whether an empty choice with the total 0 is allowed. If at least one hill has to be taken, a row of negative numbers needs a special case.' },
    { q: 'Why does no greedy rule work here?', a: 'Whether a hill is worth taking depends on hills far away: moving one mast can shift all the others along the row. A rule that looks at a few neighbours cannot see that. The table can, since each entry already holds the best of everything before it.' },
    { q: 'How do I keep a larger distance, say two empty hills?', a: 'Then a mast on hill k comes on top of the best total three entries back instead of two. In the version with states, count how many hills ago the last mast was, and keep one total for each count.' },
  ],
  related: ['ways-to-climb-the-stairs', 'longest-increasing-subsequence'],
}
