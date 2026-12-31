const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const sumOf = (xs) => xs.reduce((s, x) => s + x, 0)
const added = (xs) => (xs.length > 1 ? `${xs.join(' + ')} = ${sumOf(xs)}` : `${xs[0] ?? 0}`)
const fires = (xs) => (xs.length > 1 ? `Fires on ${spoken(xs)}` : xs.length ? `A fire on ${xs[0]}` : 'No fire at all')
// The sites as points around the lake, with site 0 on top
const lake = (guests) => {
  const n = guests.length, nodes = [...guests]
  const pos = nodes.map((_, i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return [Math.cos(a) * 1.6, Math.sin(a)] })
  return { nodes, pos, edges: n > 2 ? nodes.map((_, i) => [i, (i + 1) % n]) : n > 1 ? [[0, 1]] : [], notes: Object.fromEntries(nodes.map((_, i) => [i, `site ${i}`])) }
}
// Which sites the best total of a cut row was made of, read from its table by walking back
const chosenIn = (row, from) => {
  const out = []
  for (let i = row.length - 1; i >= from;) if (row[i] === (i > from ? row[i - 1] : 0)) i--; else { out.unshift(i); i -= 2 }
  return out
}

export default {
  rank: 335,
  title: 'Largest sum without neighbours in a ring',
  also: ['house robber ii', 'circular house robber', 'independent set on a cycle'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'Numbers stand in a circle, so the last one is a neighbour of the first. Choose some with the largest total, but never two neighbours.',

  task: [
    'Camp sites lie all around a lake. They are numbered along the shore, and behind the last one comes site 0 again. A campfire on site `i` would warm `guests[i]` people.',
    'Because of the sparks, two sites next to each other must not both have a fire, and that goes for the last site and site 0 as well. Return the largest number of people that can be warmed. If there is only one site, it has no neighbour and may have a fire.',
  ],
  call: {
    name: 'mostGuests',
    takes: { guests: { type: 'int[]', label: 'Guests on each site', min: 0, max: 1000, least: 1, upTo: 100000, most: 7 } },
    gives: 'int',
  },
  examples: [
    { in: { guests: [9, 3, 2, 8, 1, 5] }, out: 17, why: '9 + 8 = 17. Adding site 5 would make 22, but it lies next to site 0.' },
    { in: { guests: [6, 9, 5] }, out: 9, why: 'Of three sites around a lake each is a neighbour of both others, so there can be only one fire.' },
    { in: { guests: [2, 5, 6, 5, 1] }, out: 10, why: '5 + 5 beats the 6 between them, which could only go with the 2 or the 1.' },
  ],
  limits: [
    { is: '1 to 100,000 sites', so: 'Around a lake with 40 sites there are already more than 228 million allowed choices.' },
    { is: '0 to 1,000 guests on each site', so: 'The answer is at most 50 million, which fits into 32 bits.' },
  ],
  hints: [
    'Suppose the sites lay in a straight row. Then the last two totals would be enough at each site. What is different around a lake?',
    'Only two sites make trouble: site 0 and the last one. Can both of them have a fire?',
    'At least one of the two stays dark. Leave out the last site, and a plain row is left. Leave out site 0, and it is another plain row. Which of the two results is right?',
  ],
  asks: {
    views: { sites: { type: 'graph', label: 'guests on the sites around the lake' } },
    *steps({ guests }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, sites: { ...lake(guests), tone, paths } })
      yield draw('Six camp sites around a lake. The number in a circle says how many people a fire there would warm.')
      yield draw('Neighbours must not both have a fire. So 9 and 3 together are not allowed.', { bad: [0, 1] }, { bad: [[0, 1]] })
      yield draw('9 + 8 + 5 = 22 looks fine at first. But the shore goes all the way round: site 5 lies next to site 0.', { pair: [3], bad: [0, 5] }, { bad: [[5, 0]] })
      yield draw('Every other site is allowed: 3 + 8 + 5 = 16.', { pair: [1, 3, 5] })
      yield draw('The sites 0 and 3 warm 9 + 8 = 17 people. More is not possible, so return 17.', { good: [0, 3] })
    },
  },
  cases: [
    { name: 'One site', in: { guests: [8] } },
    { name: 'Two sites', in: { guests: [4, 7] } },
    { name: 'Nobody there', in: { guests: [0, 0, 0, 0] } },
    { name: 'All equal, an odd number of sites', in: { guests: [3, 3, 3, 3, 3] } },
    { name: 'All equal, an even number of sites', in: { guests: [3, 3, 3, 3, 3, 3] } },
    { name: 'Both ends are large', in: { guests: [10, 1, 1, 9] } },
    { name: 'Best without site 0 and the last one', in: { guests: [1, 9, 2, 9, 1] } },
    { name: 'The last site has the most', in: { guests: [5, 2, 3, 20] } },
    { name: 'Two dark sites side by side', in: { guests: [7, 1, 1, 7, 1, 2, 1] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 7)) => ({ guests: r.ints(n, 0, n > 7 ? 1000 : r.pick([4, 9, 20])) }),
  worst: (n) => ({ guests: range(0, n).map((i) => (i * 7919) % 1001) }),

  approaches: [
    {
      id: 'decide-about-site-zero',
      name: 'Decide about site 0, then try everything',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Every allowed choice is walked through once. Each further site makes about 1.6 times as many, six sites have 18 of them.',
      idea: [
        'Around the lake every site has two neighbours, and there is no beginning. So make one: decide first whether site 0 gets a fire.',
        'If it stays dark, the sites 1 up to the last one are a plain row. If it gets one, both its neighbours are out, and the row goes from site 2 to the last but one. In a row, leave out or take one site after the other, and skip the next one after each fire.',
      ],
      right: 'Site 0 either has a fire or not, so every allowed choice belongs to exactly one of the two rows. Within a row nothing is a neighbour across the end any more, for the site that joined the two ends has been decided. So all allowed choices are looked at, and no forbidden one.',
      use: 'For up to about 30 sites, or to check a faster way.',
      views: { sites: { type: 'graph', label: 'guests' } },
      *steps({ guests }) {
        const n = guests.length
        let tried = 0, best = -1
        const draw = (at, say, tone = {}) => ({ at, say, vars: { tried, best: Math.max(best, 0) }, sites: { ...lake(guests), tone } })
        function* bestFrom(i, end, chosen, mark) {
          if (i < end) {
            const leave = yield* bestFrom(i + 1, end, chosen, 'leave')
            return Math.max(leave, guests[i] + (yield* bestFrom(i + 2, end, [...chosen, i], 'take')))
          }
          const total = sumOf(chosen.map((k) => guests[k])), more = total > best
          tried++
          best = Math.max(best, total)
          yield draw([mark, 'end'].filter(Boolean), `${fires(chosen)}: ${added(chosen.map((k) => guests[k]))}. ${more ? 'That is the most so far.' : `The most stays ${best}.`}`, { [more ? 'good' : 'pair']: chosen, gone: range(0, n).filter((k) => !chosen.includes(k)) })
          return 0
        }
        yield draw('without', `A ring has no beginning. So decide about site 0 first. It stays dark for now, and ${n === 1 ? 'no other site is left' : n === 2 ? 'only site 1 is left' : `the sites 1 to ${n - 1} are a plain row`}.`, { gone: [0] })
        const without = yield* bestFrom(1, n, [])
        const next = [...new Set([1, n - 1])].filter((k) => k > 0 && k < n)
        yield draw('fire', `Now site 0 gets a fire. ${next.length ? `So ${next.length > 1 ? `its neighbours ${spoken(next)} stay` : `site ${next[0]} stays`} dark, and ${n > 4 ? `the row goes from 2 to ${n - 2}` : n === 4 ? 'only site 2 is left to decide' : 'nothing is left to decide'}.` : 'It has no neighbours.'}`, { good: [0], bad: next })
        const fire = guests[0] + (yield* bestFrom(2, n - 1, [0]))
        const answer = Math.max(without, fire)
        yield draw('compare', `With site 0 dark at most ${without} are warmed, with a fire there ${fire}. The larger one is ${answer}, after ${tried} choices.`)
        return answer
      },
      code: {
        python: `
def most_guests(guests):
    def best_from(i, end):
        if i >= end:
            return 0                                 #@ end
        leave = best_from(i + 1, end)                #@ leave
        take = guests[i] + best_from(i + 2, end)     #@ take
        return max(leave, take)

    n = len(guests)
    without = best_from(1, n)                        #@ without
    fire = guests[0] + best_from(2, n - 1)           #@ fire
    return max(without, fire)                        #@ compare
`,
        js: `
function mostGuests(guests) {
  function bestFrom(i, end) {
    if (i >= end) return 0;                          //@ end
    const leave = bestFrom(i + 1, end);              //@ leave
    const take = guests[i] + bestFrom(i + 2, end);   //@ take
    return Math.max(leave, take);
  }
  const n = guests.length;
  const without = bestFrom(1, n);                    //@ without
  const fire = guests[0] + bestFrom(2, n - 1);       //@ fire
  return Math.max(without, fire);                    //@ compare
}
`,
        java: `
class Solution {
  static int mostGuests(int[] guests) {
    int n = guests.length;
    int without = bestFrom(guests, 1, n);            //@ without
    int fire = guests[0] + bestFrom(guests, 2, n - 1);   //@ fire
    return Math.max(without, fire);                  //@ compare
  }

  static int bestFrom(int[] guests, int i, int end) {
    if (i >= end) return 0;                          //@ end
    int leave = bestFrom(guests, i + 1, end);        //@ leave
    int take = guests[i] + bestFrom(guests, i + 2, end);   //@ take
    return Math.max(leave, take);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestFrom(const vector<int>& guests, int i, int end) {
  if (i >= end) return 0;                            //@ end
  int leave = bestFrom(guests, i + 1, end);          //@ leave
  int take = guests[i] + bestFrom(guests, i + 2, end);   //@ take
  return max(leave, take);
}

int mostGuests(const vector<int>& guests) {
  int n = guests.size();
  int without = bestFrom(guests, 1, n);              //@ without
  int fire = guests[0] + bestFrom(guests, 2, n - 1); //@ fire
  return max(without, fire);                         //@ compare
}
`,
      },
    },
    {
      id: 'cut-the-ring-twice',
      name: 'Cut the ring open at two places',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks along the sites with one comparison for each. The two tables hold one total for each site.',
      idea: [
        'Site 0 and the last site cannot both have a fire. So at least one of them stays dark, and a dark site can be cut out of the ring. What is left is a plain row.',
        'Solve both rows with a table: once without the last site, once without site 0. One entry says how many people can be warmed at most with the sites of this row up to here. The larger one of the two results is the answer.',
      ],
      right: 'Take any allowed choice around the lake. If the last site is dark, it is also an allowed choice of the first row, otherwise site 0 is dark and it is one of the second row. The other way round, each choice of a row is allowed around the lake, because the missing site separates the two ends. So the best of both rows is the best of the ring.',
      use: 'When you want to see how a ring is turned into something known. The trick helps with many questions on rings.',
      views: { sites: { type: 'graph', label: 'guests' }, table: { type: 'grid', label: 'most people with the sites up to here' } },
      *steps({ guests }) {
        const n = guests.length, first = guests.map(() => ''), second = guests.map(() => '')
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars, sites: { ...lake(guests), tone }, table: { rows: [first, second], top: range(0, n), left: ['no last', 'no 0'], tone: look } })
        if (n === 1) {
          yield draw('single', `There is only one site and it has no neighbour. It gets a fire: ${guests[0]}.`, {}, { good: [0] })
          return guests[0]
        }
        yield draw('first', `Site 0 and site ${n - 1} are neighbours, so one of them is certain to stay dark. First let it be site ${n - 1}: cut it out, and the others are a plain row.`, {}, { bad: [n - 1] })
        function* fill(row, r, from, to) {
          for (let i = from; i < to; i++) {
            const one = i > from ? row[i - 1] : 0, two = i > from + 1 ? row[i - 2] : 0, out = r ? 0 : n - 1
            row[i] = Math.max(one, two + guests[i])
            const say = i === from ? `Site ${i} is the first of this row. A fire there warms ${guests[i]}.` : `Site ${i}. If it is dark, the best stays ${one}. If it has a fire, site ${i - 1} is dark, and that makes ${i > from + 1 ? `${two} + ${guests[i]} = ` : ''}${two + guests[i]}. ${one === two + guests[i] ? 'Both are the same' : `${row[i]} is more`}.`
            yield draw('write', say, { i, best: row[i] }, { bad: [out], now: [i] }, { pair: [...(i > from ? [[r, i - 1]] : []), ...(i > from + 1 ? [[r, i - 2]] : [])], good: [[r, i]] })
          }
          return row[to - 1]
        }
        const a = yield* fill(first, 0, 0, n - 1)
        yield draw('second', `Without site ${n - 1} it is ${a} at most. Now the other cut: site 0 stays dark and site ${n - 1} is back. Begin again with site 1.`, { noLast: a }, { bad: [0] }, { kept: [[0, n - 2]] })
        const b = yield* fill(second, 1, 1, n), chosen = a >= b ? chosenIn(first.slice(0, n - 1), 0) : chosenIn(second, 1)
        yield draw('end', `One of the two cuts is always right, so the larger result counts: ${a === b ? `both are ${a}` : `of ${a} and ${b} it is ${Math.max(a, b)}`}. ${fires(chosen)}, found by walking back in ${a >= b ? 'the first' : 'the second'} row.`, { noLast: a, noZero: b }, { good: chosen }, { pair: [[0, n - 2], [1, n - 1]], good: [a >= b ? [0, n - 2] : [1, n - 1]] })
        return Math.max(a, b)
      },
      code: {
        python: `
def most_guests(guests):
    def best_in_row(row):
        best = [0, 0]
        for people in row:
            best.append(max(best[-1], best[-2] + people))   #@ write
        return best[-1]

    if len(guests) == 1:                             #@ single
        return guests[0]                             #@ single
    no_last = best_in_row(guests[:-1])               #@ first
    no_zero = best_in_row(guests[1:])                #@ second
    return max(no_last, no_zero)                     #@ end
`,
        js: `
function mostGuests(guests) {
  function bestInRow(row) {
    const best = [0, 0];
    for (let i = 0; i < row.length; i++) {
      best.push(Math.max(best[i + 1], best[i] + row[i]));   //@ write
    }
    return best[row.length + 1];
  }
  if (guests.length === 1) return guests[0];         //@ single
  const noLast = bestInRow(guests.slice(0, -1));     //@ first
  const noZero = bestInRow(guests.slice(1));         //@ second
  return Math.max(noLast, noZero);                   //@ end
}
`,
        java: `
class Solution {
  static int mostGuests(int[] guests) {
    int n = guests.length;
    if (n == 1) return guests[0];                    //@ single
    int noLast = bestInRow(guests, 0, n - 1);        //@ first
    int noZero = bestInRow(guests, 1, n);            //@ second
    return Math.max(noLast, noZero);                 //@ end
  }

  static int bestInRow(int[] guests, int from, int to) {
    int[] best = new int[to - from + 2];
    for (int i = 0; i < to - from; i++) {
      best[i + 2] = Math.max(best[i + 1], best[i] + guests[from + i]);   //@ write
    }
    return best[to - from + 1];
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestInRow(const vector<int>& guests, int from, int to) {
  vector<int> best = {0, 0};
  for (int i = 0; i < to - from; i++) {
    best.push_back(max(best[i + 1], best[i] + guests[from + i]));   //@ write
  }
  return best.back();
}

int mostGuests(const vector<int>& guests) {
  int n = guests.size();
  if (n == 1) return guests[0];                      //@ single
  int noLast = bestInRow(guests, 0, n - 1);          //@ first
  int noZero = bestInRow(guests, 1, n);              //@ second
  return max(noLast, noZero);                        //@ end
}
`,
      },
    },
    {
      id: 'both-cuts-in-one-walk',
      name: 'Both cuts in one walk with four numbers',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with at most two comparisons at each site. Four numbers are kept instead of two tables.',
      idea: [
        'A new total is made of the last two totals of its row. So keep only those: `a` is the best up to the last site and `a2` the best up to the one before it. That is the row without the last site.',
        'The numbers `b` and `b2` are the same for the row without site 0. Both rows can grow side by side. Only at the two ends does one of them have to wait: at site 0 the second one, at the last site the first one.',
      ],
      right: 'The four numbers always hold what the two tables have in their last two places. No total asks further back, since a fire only touches its direct neighbours. So the results are those of the two cuts, and one of these is always right.',
      use: 'The usual answer. The sites are read once, one after the other, and nothing is copied.',
      views: { sites: { type: 'graph', label: 'guests' }, totals: { type: 'grid', label: 'the last two totals of each row' } },
      *steps({ guests }) {
        const n = guests.length
        let a = 0, a2 = 0, b = 0, b2 = 0
        const draw = (at, say, tone = {}, look = {}) => ({ at, say, vars: { a2, a, b2, b }, sites: { ...lake(guests), tone }, totals: { rows: [[a2, a], [b2, b]], top: ['older', 'newer'], left: ['a: no last', 'b: no 0'], tone: look } })
        if (n === 1) {
          yield draw('single', `One site has no neighbour and gets a fire: ${guests[0]}.`, { good: [0] })
          return guests[0]
        }
        yield draw('begin', `Two rows grow in one walk. \`a\` counts as if site ${n - 1} were cut out, \`b\` as if site 0 were. Nothing is warmed yet.`, { pair: [0, n - 1] })
        for (let i = 0; i < n; i++) {
          const g = guests[i], parts = [], good = [], bad = []
          if (i < n - 1) {
            const was = a, older = a2
            a = Math.max(was, older + g)
            a2 = was
            parts.push(`Row a: dark ${was}, with a fire ${older} + ${g} = ${older + g}, so ${a}.`)
            good.push([0, 1])
          } else {
            parts.push('Row a leaves out this site and stays.')
            bad.push([0, 1])
          }
          if (i > 0) {
            const was = b, older = b2
            b = Math.max(was, older + g)
            b2 = was
            parts.push(`Row b: dark ${was}, with a fire ${older} + ${g} = ${older + g}, so ${b}.`)
            good.push([1, 1])
          } else {
            parts.push('Row b leaves out this site and stays 0.')
            bad.push([1, 1])
          }
          yield draw([i < n - 1 && 'rowa', i > 0 && 'rowb'].filter(Boolean), `Site ${i}. ${parts.join(' ')}`, { now: [i], gone: range(0, i) }, { good, bad })
        }
        yield draw('end', `Once around the lake. ${a === b ? `Both rows give ${a}` : `The larger one of ${a} and ${b} is ${Math.max(a, b)}`}, and that is the answer.`, {}, { good: [a >= b ? [0, 1] : [1, 1]] })
        return Math.max(a, b)
      },
      code: {
        python: `
def most_guests(guests):
    n = len(guests)
    if n == 1:                                       #@ single
        return guests[0]                             #@ single
    a2 = a = b2 = b = 0                              #@ begin
    for i in range(n):
        if i < n - 1:                                #@ rowa
            a2, a = a, max(a, a2 + guests[i])        #@ rowa
        if i > 0:                                    #@ rowb
            b2, b = b, max(b, b2 + guests[i])        #@ rowb
    return max(a, b)                                 #@ end
`,
        js: `
function mostGuests(guests) {
  const n = guests.length;
  if (n === 1) return guests[0];                     //@ single
  let a2 = 0, a = 0, b2 = 0, b = 0;                  //@ begin
  for (let i = 0; i < n; i++) {
    if (i < n - 1) [a2, a] = [a, Math.max(a, a2 + guests[i])];   //@ rowa
    if (i > 0) [b2, b] = [b, Math.max(b, b2 + guests[i])];       //@ rowb
  }
  return Math.max(a, b);                             //@ end
}
`,
        java: `
class Solution {
  static int mostGuests(int[] guests) {
    int n = guests.length;
    if (n == 1) return guests[0];                    //@ single
    int a2 = 0, a = 0, b2 = 0, b = 0;                //@ begin
    for (int i = 0; i < n; i++) {
      if (i < n - 1) {                               //@ rowa
        int next = Math.max(a, a2 + guests[i]);      //@ rowa
        a2 = a;                                      //@ rowa
        a = next;                                    //@ rowa
      }
      if (i > 0) {                                   //@ rowb
        int next = Math.max(b, b2 + guests[i]);      //@ rowb
        b2 = b;                                      //@ rowb
        b = next;                                    //@ rowb
      }
    }
    return Math.max(a, b);                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostGuests(const vector<int>& guests) {
  int n = guests.size();
  if (n == 1) return guests[0];                      //@ single
  int a2 = 0, a = 0, b2 = 0, b = 0;                  //@ begin
  for (int i = 0; i < n; i++) {
    if (i < n - 1) {                                 //@ rowa
      int next = max(a, a2 + guests[i]);             //@ rowa
      a2 = a;                                        //@ rowa
      a = next;                                      //@ rowa
    }
    if (i > 0) {                                     //@ rowb
      int next = max(b, b2 + guests[i]);             //@ rowb
      b2 = b;                                        //@ rowb
      b = next;                                      //@ rowb
    }
  }
  return max(a, b);                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Treats the ring like a straight row',
      js: `
function mostGuests(guests) {
  let two = 0, one = 0;
  for (const g of guests) [two, one] = [one, Math.max(one, two + g)];
  return one;
}
`,
    },
    {
      name: 'Solves the row and takes away the smaller end',
      js: `
function mostGuests(guests) {
  const n = guests.length, best = [0, 0], chosen = new Set();
  guests.forEach((g, i) => best.push(Math.max(best[i + 1], best[i] + g)));
  for (let i = n - 1; i >= 0;) if (best[i + 2] === best[i + 1]) i--; else { chosen.add(i); i -= 2; }
  const both = n > 1 && chosen.has(0) && chosen.has(n - 1);
  return best[n + 1] - (both ? Math.min(guests[0], guests[n - 1]) : 0);
}
`,
    },
    {
      name: 'Always takes the largest number that is still allowed',
      js: `
function mostGuests(guests) {
  const n = guests.length, dark = new Set();
  let sum = 0;
  for (const i of guests.map((_, k) => k).sort((x, y) => guests[y] - guests[x])) {
    if (dark.has(i)) continue;
    sum += guests[i];
    dark.add(i).add((i + 1) % n).add((i + n - 1) % n);
  }
  return sum;
}
`,
    },
    {
      name: 'Cuts only at the last site',
      js: `
function mostGuests(guests) {
  let two = 0, one = 0;
  for (const g of guests.length > 1 ? guests.slice(0, -1) : guests) [two, one] = [one, Math.max(one, two + g)];
  return one;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that the ends touch', text: 'The solution for a row allows fires on site 0 and on the last site at once. Around the lake that is forbidden. An input shows it only if the best choice for the row needs both ends, so try several.', wrong: 'Treats the ring like a straight row', shows: { guests: [10, 1, 1, 9] } },
    { title: 'Repairing the result of the row', text: 'Taking away the smaller end afterwards leaves its neighbours dark, although they could have a fire now. Then something quite different may be best, so both cuts have to be worked out from the beginning.', wrong: 'Solves the row and takes away the smaller end', shows: { guests: [6, 9, 5] } },
    { title: 'Going for the largest first', text: 'A large number blocks both of its neighbours, and together these may be worth more. This rule fails in a row as well as in a ring.', wrong: 'Always takes the largest number that is still allowed', shows: { guests: [2, 5, 6, 5, 1] } },
    { title: 'Doing only one of the two cuts', text: 'If you leave out the last site, you never find the choices in which it has a fire. Nobody knows beforehand which end stays dark.', wrong: 'Cuts only at the last site', shows: { guests: [5, 2, 3, 20] } },
    { title: 'Forgetting the single site', text: 'With one site, both cuts leave an empty row and the result is 0. But one site alone may have a fire, so this case needs a line of its own.' },
  ],
  questions: [
    { q: 'What if both ends stay dark in the best choice?', a: 'Then it is a choice of both rows, and it is found twice. That does no harm, because the larger one of the two results is taken and nothing is added up.' },
    { q: 'Why not try a cut at every site?', a: 'It would be right, but it is n rows instead of two, and so n² steps. One pair of neighbours is enough: whichever pair you take, one of the two is dark in every allowed choice.' },
    { q: 'Where else does this trick help?', a: 'Whenever a ring only makes trouble at one joint. Fix what happens there, solve a row for each possibility and compare. Colouring the seats of a round table goes like this, with one row for each colour of the first seat.' },
    { q: 'How many fires can there be at most?', a: 'Half of the sites, rounded down, if there are at least two. With five sites that is two, not three as in a row. That is why all equal numbers are a good test here.' },
  ],
  related: ['largest-sum-without-neighbours'],
}
