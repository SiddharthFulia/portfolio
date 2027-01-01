const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lowest = (i) => i & -i
const both = (list) => list.join(', ').replace(/, (?=[^,]*$)/, ' and ')
const trips = (n) => (n === 1 ? '1 trip' : `${n} trips`)
const down = (i) => { const out = []; for (; i > 0; i -= lowest(i)) out.push(i); return out } // cells that make up ranks 1 to i
const up = (i, size) => { const out = []; for (; i <= size; i += lowest(i)) out.push(i); return out } // cells that hold rank i
const upTo = (r) => (r === 1 ? 'rank 1' : r === 2 ? 'rank 1 or 2' : `rank 1 to ${r}`)
const BARS = { type: 'row', label: 'thousands of people, down the river', bars: true }

export default {
  rank: 408,
  title: 'Count rising triples',
  known: ['Fenwick tree'],
  also: ['increasing triplets', 'count increasing subsequences of length three', 'number of ordered triplets'],
  level: 'medium',
  sections: ['offline-methods'],
  tags: ['fenwick tree', 'coordinate compression', 'counting'],
  topics: ['fenwick-trees'],
  about: 'In how many ways can three places of a list be chosen so that their numbers rise from left to right?',

  task: [
    'A river cruise stops in exactly three towns. The ship only travels downstream, and each stop has to be a larger town than the stop before. `people` lists the inhabitants of all towns on the river, from the source to the mouth.',
    'Return in how many ways the three stops can be chosen. Two towns of the same size do not count as rising. If two choices differ in at least one town, they are different, even when the numbers are the same.',
  ],
  call: {
    name: 'risingTrips',
    takes: { people: { type: 'int[]', label: 'People in each town', min: 1, max: 1000000000, least: 1, upTo: 20000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { people: [3, 5, 2, 5, 7, 6] }, out: 6, why: 'The first town of 5 can only follow the 3, then comes 7 or 6: two trips. The second town of 5 can follow 3 or 2, and then comes 7 or 6: four trips.' },
    { in: { people: [1, 2, 3, 4] }, out: 4, why: 'All numbers rise, so any three of the four towns will do. Leaving out one town gives four choices.' },
    { in: { people: [9, 4, 6, 6, 1] }, out: 0, why: '4 and 6 rise, but after them comes no larger town. The second 6 is not larger than the first.' },
  ],
  limits: [
    { is: '1 to 20,000 towns', so: 'There are over a trillion ways to choose three of 20,000 towns. Counting them one by one is out of the question.' },
    { is: 'Each town has 1 to 1,000,000,000 people', so: 'Too large for a list with one counter per number of people. Only the order of the towns matters.' },
  ],
  hints: [
    'Fix the town in the middle. What do you have to know about the towns before it and about those behind it?',
    'If 3 smaller towns lie before the middle and 4 larger ones behind it, how many trips go through this middle?',
    'You need the number of smaller towns before each place quickly. Replace every number by its rank, and keep a counter for each rank whose beginnings can be added up fast.',
  ],
  asks: {
    views: { people: BARS },
    *steps({ people }) {
      const draw = (say, tone = {}) => ({ say, people: { cells: people, tone } })
      yield draw('Six towns lie on the river. The ship travels from left to right.')
      yield draw('3, then 5, then 7: each stop is larger than the one before. That is one trip.', { good: [0, 1, 4] })
      yield draw('The stops need not be neighbours. 3, 5, 6 counts too, and it is another trip.', { good: [0, 1, 5] })
      yield draw('3, 5, 5 does not count. Two towns of the same size do not rise.', { bad: [0, 1, 3] })
      yield draw('3, 2, 7 does not count either, since the second stop is smaller. The ship cannot turn round to put the 2 first.', { bad: [0, 2, 4] })
      yield draw('2, 5, 7 counts. The other town of 5 cannot take its place, it lies before the 2.', { good: [2, 3, 4], bad: [1] })
      yield draw('Asked for is only the number of trips, not the list. Here it is 6.')
    },
  },
  cases: [
    { name: 'Two towns', in: { people: [4, 8] } },
    { name: 'Sizes only fall', in: { people: [9, 7, 5, 3, 1] } },
    { name: 'All equally large', in: { people: [6, 6, 6, 6, 6] } },
    { name: 'Eight towns that rise', in: { people: [1, 2, 3, 4, 5, 6, 7, 8] } },
    { name: 'Three neighbours, nothing else', in: { people: [8, 1, 2, 3, 1] } },
    { name: 'Pairs of equal towns', in: { people: [1, 1, 2, 2, 3, 3] } },
    { name: 'Largest numbers', in: { people: [999999998, 1000000000, 1, 999999999, 1000000000] } },
    { name: 'A peak in the middle', in: { people: [10, 20, 30, 20, 10] } },
    { name: 'Numbers of different length', in: { people: [9, 10, 100, 11, 1000] } },
    { name: 'A single number', in: { people: [5] } },
  ],
  large: [1000, 20000],
  random: (r, n = r.int(1, 8)) => ({ people: n > 8 ? r.ints(n, 1, 1000000000) : r.ints(n, 1, 9) }),
  worst: (n) => ({ people: range(1, n + 1) }),

  approaches: [
    {
      id: 'every-triple',
      name: 'Try every choice of three towns',
      time: 'O(n³)', space: 'O(1)',
      cost: 'For each pair of a first and a second stop all towns behind them are looked at again. With 1,000 towns that is up to 166 million choices.',
      idea: [
        'Take each town as the first stop. For each one take every larger town further down as the second stop.',
        'For each such pair go through the rest of the river and count one trip for every town that is larger than the second stop.',
      ],
      right: 'The three loops run over all choices of three places from left to right, each exactly once. Both conditions of the task are checked directly, so nothing is counted that does not rise.',
      use: 'For up to a few hundred numbers, or to check a quicker solution.',
      views: { people: BARS },
      *steps({ people }) {
        const n = people.length
        let total = 0
        const draw = (at, say, tone, marks = {}) => ({ at, say, vars: { total }, people: { cells: people, tone, at: marks } })
        yield draw('begin', `Take every town once as the first stop, and look for two larger and larger ones further down.`, {})
        for (let a = 0; a < n; a++) {
          const second = range(a + 1, n).filter((b) => people[b] > people[a])
          yield draw('first', `First stop: town ${a} with ${people[a]}. ${second.length ? `${second.length === 1 ? 'One town' : `${second.length} towns`} further down ${second.length === 1 ? 'is' : 'are'} larger and can be the second stop.` : 'No town further down is larger, so no trip begins here.'}`, { kept: [a], pair: second }, { a })
          for (const b of second) {
            const third = range(b + 1, n).filter((c) => people[c] > people[b])
            total += third.length
            yield draw(third.length ? ['second', 'third', 'count'] : ['second', 'third'], `${people[a]}, then town ${b} with ${people[b]}. ${third.length ? `Larger ones behind it: ${both(third.map((c) => people[c]))}. That makes ${trips(third.length)}.` : `Nothing behind it is larger than ${people[b]}. No trip.`}`, { kept: [a], now: [b], good: third }, { a, b })
          }
        }
        yield draw('done', `Every town has been the first stop. In all there ${total === 1 ? 'is' : 'are'} ${trips(total)}.`, {})
        return total
      },
      code: {
        python: `
def rising_trips(people):
    n, total = len(people), 0                           #@ begin
    for a in range(n):                                  #@ first
        for b in range(a + 1, n):
            if people[b] <= people[a]:                  #@ second
                continue
            for c in range(b + 1, n):
                if people[c] > people[b]:               #@ third
                    total += 1                          #@ count
    return total                                        #@ done
`,
        js: `
function risingTrips(people) {
  const n = people.length;
  let total = 0;                                        //@ begin
  for (let a = 0; a < n; a++) {                         //@ first
    for (let b = a + 1; b < n; b++) {
      if (people[b] <= people[a]) continue;             //@ second
      for (let c = b + 1; c < n; c++) {
        if (people[c] > people[b]) total++;             //@ third count
      }
    }
  }
  return total;                                         //@ done
}
`,
        java: `
class Solution {
  static long risingTrips(int[] people) {
    int n = people.length;
    long total = 0;                                         //@ begin
    for (int a = 0; a < n; a++) {                           //@ first
      for (int b = a + 1; b < n; b++) {
        if (people[b] <= people[a]) continue;               //@ second
        for (int c = b + 1; c < n; c++) {
          if (people[c] > people[b]) total++;               //@ third count
        }
      }
    }
    return total;                                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long risingTrips(const vector<int>& people) {
  int n = people.size();
  long long total = 0;                                      //@ begin
  for (int a = 0; a < n; a++) {                             //@ first
    for (int b = a + 1; b < n; b++) {
      if (people[b] <= people[a]) continue;                 //@ second
      for (int c = b + 1; c < n; c++) {
        if (people[c] > people[b]) total++;                 //@ third count
      }
    }
  }
  return total;                                             //@ done
}
`,
      },
    },
    {
      id: 'both-sides-of-the-middle',
      name: 'Count both sides of each middle town',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n middle towns the whole river is looked at once. With 20,000 towns that is 400 million looks.',
      idea: [
        'Do not count trips one by one, but all trips with the same second stop at once. Count how many towns before it are smaller, and how many behind it are larger.',
        'Every smaller one can be combined with every larger one. So the number of trips through this middle is the product of the two counts.',
      ],
      right: 'Each trip has exactly one second stop, so it is counted in one place only. Once the middle is fixed, the first and the third stop have nothing to do with each other: smaller than the middle on one side, larger on the other, and then the first is smaller than the third by itself.',
      use: 'For lists up to some thousands of numbers. The step from three loops to two, by fixing the middle, helps in many tasks about triples.',
      views: { people: BARS },
      *steps({ people }) {
        const n = people.length
        let total = 0
        yield { at: 'begin', say: 'Every trip has one town in the middle. Take each town as the middle once and count all of its trips together.', vars: { total }, people: { cells: people } }
        for (let m = 0; m < n; m++) {
          const left = range(0, m).filter((i) => people[i] < people[m]), right = range(m + 1, n).filter((i) => people[i] > people[m])
          const product = left.length * right.length
          total += product
          const before = left.length ? `Smaller before it: ${both(left.map((i) => people[i]))}` : 'Nothing smaller before it', after = right.length ? `Larger behind it: ${both(right.map((i) => people[i]))}` : 'Nothing larger behind it'
          yield { at: ['smaller', ...(left.length ? ['one-smaller'] : []), 'larger', ...(right.length ? ['one-larger'] : []), 'multiply'], say: `Town ${m} with ${people[m]} in the middle. ${before}. ${after}. ${product ? `Each goes with each: ${left.length} · ${right.length} = ${trips(product)}.` : `${left.length} · ${right.length} = 0 trips.`}`, vars: { smaller: left.length, larger: right.length, total }, people: { cells: people, at: { middle: m }, tone: { gone: range(0, n).filter((i) => i !== m && !left.includes(i) && !right.includes(i)), pair: left, now: [m], good: right } } }
        }
        yield { at: 'done', say: `Every town was the middle once. Together that makes ${trips(total)}.`, vars: { total }, people: { cells: people, at: {}, tone: {} } }
        return total
      },
      code: {
        python: `
def rising_trips(people):
    total = 0                                           #@ begin
    for middle, size in enumerate(people):
        smaller = larger = 0
        for i in range(middle):
            if people[i] < size:                        #@ smaller
                smaller += 1                            #@ one-smaller
        for i in range(middle + 1, len(people)):
            if people[i] > size:                        #@ larger
                larger += 1                             #@ one-larger
        total += smaller * larger                       #@ multiply
    return total                                        #@ done
`,
        js: `
function risingTrips(people) {
  const n = people.length;
  let total = 0;                                        //@ begin
  for (let middle = 0; middle < n; middle++) {
    const size = people[middle];
    let smaller = 0, larger = 0;
    for (let i = 0; i < middle; i++) {
      if (people[i] < size) smaller++;                  //@ smaller one-smaller
    }
    for (let i = middle + 1; i < n; i++) {
      if (people[i] > size) larger++;                   //@ larger one-larger
    }
    total += smaller * larger;                          //@ multiply
  }
  return total;                                         //@ done
}
`,
        java: `
class Solution {
  static long risingTrips(int[] people) {
    int n = people.length;
    long total = 0;                                         //@ begin
    for (int middle = 0; middle < n; middle++) {
      int size = people[middle];
      long smaller = 0, larger = 0;
      for (int i = 0; i < middle; i++) {
        if (people[i] < size) smaller++;                    //@ smaller one-smaller
      }
      for (int i = middle + 1; i < n; i++) {
        if (people[i] > size) larger++;                     //@ larger one-larger
      }
      total += smaller * larger;                            //@ multiply
    }
    return total;                                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long risingTrips(const vector<int>& people) {
  int n = people.size();
  long long total = 0;                                      //@ begin
  for (int middle = 0; middle < n; middle++) {
    int size = people[middle];
    long long smaller = 0, larger = 0;
    for (int i = 0; i < middle; i++) {
      if (people[i] < size) smaller++;                      //@ smaller one-smaller
    }
    for (int i = middle + 1; i < n; i++) {
      if (people[i] > size) larger++;                       //@ larger one-larger
    }
    total += smaller * larger;                              //@ multiply
  }
  return total;                                             //@ done
}
`,
      },
    },
    {
      id: 'two-fenwick-trees',
      name: 'Count both sides with two Fenwick trees',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting gives the ranks. Then each town means two changes and two questions, and each of them touches at most 15 cells for 20,000 towns.',
      idea: [
        'Fix the middle as before, but do not walk over the river again for the two counts. Only the order of the sizes matters, so replace each number by its rank: 1 for the smallest, equal numbers get the same rank.',
        'A Fenwick tree keeps one counter per rank, but in groups: each cell stands for “how many towns have a rank in this group”. A few cells together say how many towns have a rank up to r. The first tree holds the towns that are passed, the second one those that are still to come.',
        'Move down the river. At each town take it out of the second tree, ask both trees, multiply, and put it into the first tree.',
      ],
      right: 'When a town is the middle, the first tree holds exactly the towns before it, the second one exactly those behind it. Ranks below its own are the smaller towns. For the larger ones take away those with a rank up to its own from all that are still to come. So both counts are the same as with counting one by one.',
      use: 'For long lists. The same two trees answer other questions about what lies before and behind: smaller ones only, larger ones only, or numbers between two limits.',
      views: {
        people: { type: 'row', label: 'thousands of people, then their rank' },
        passed: { type: 'intervals', label: 'first tree: how many passed towns, by rank' },
        coming: { type: 'intervals', label: 'second tree: how many still to come, by rank' },
      },
      *steps({ people }) {
        const n = people.length, sizes = [...new Set(people)].sort((a, b) => a - b), size = sizes.length, ranks = people.map((x) => sizes.indexOf(x) + 1)
        const passed = Array(size + 1).fill(0), coming = Array(size + 1).fill(0), top = Math.floor(Math.log2(size))
        const change = (cells, r, by) => { for (const i of up(r, size)) cells[i] += by }
        const sum = (cells, r) => down(r).reduce((s, i) => s + cells[i], 0)
        const tree = (cells, tone = {}) => ({ bars: range(1, size + 1).map((i) => [i - lowest(i), i, cells ? `${cells[i]}` : '']), row: range(1, size + 1).map((i) => top - Math.log2(lowest(i))), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((i) => i - 1)])) })
        const said = (cells, r) => { const list = down(r); return `${list.length === 1 ? 'cell' : 'cells'} ${both(list)}: ${list.length > 1 ? `${list.map((i) => cells[i]).join(' + ')} = ` : ''}${sum(cells, r) || (list.length > 1 ? 0 : 'none')}` }
        let total = 0
        yield { at: 'ranks', say: `Only the order of the sizes counts. The smallest town gets rank 1, the next larger size rank 2, and equal towns the same rank.`, vars: {}, people: { cells: people }, passed: tree(null), coming: tree(null) }
        people.forEach((_, i) => change(coming, ranks[i], 1))
        yield { at: 'fill', say: `Now the row shows ranks. Each bar stands for a count of towns. Cell ${2 ** top}, the bar that ends at ${2 ** top}, counts those with ${upTo(2 ** top)}. ${n === 1 ? 'The only one is' : `All ${n} are`} still to come.`, vars: { total }, people: { cells: ranks }, passed: tree(passed), coming: tree(coming) }
        for (let i = 0; i < n; i++) {
          const r = ranks[i], left = n - 1 - i, before = range(0, i).filter((j) => ranks[j] < r), after = range(i + 1, n).filter((j) => ranks[j] > r)
          change(coming, r, -1)
          const smaller = sum(passed, r - 1)
          yield { at: ['out', 'left'], say: `Town ${i}, rank ${r}, is the middle and leaves the second tree. ${r === 1 ? 'No rank is below 1, so no smaller town lies before it.' : `First tree, ${said(passed, r - 1)} of the passed towns ${smaller === 1 ? 'has' : 'have'} ${upTo(r - 1)}${smaller ? `, so ${smaller === 1 ? 'it is' : 'they are'} smaller` : ''}.`}`, vars: { smaller, total }, people: { cells: ranks, at: { middle: i }, tone: { now: [i], pair: before } }, passed: tree(passed, { pair: down(r - 1) }), coming: tree(coming, { now: up(r, size) }) }
          const low = sum(coming, r), larger = left - low
          total += smaller * larger
          const used = down(r)
          change(passed, r, 1)
          yield { at: ['right', 'in'], say: `${left ? `${left} still to come. Second tree, ${said(coming, r)} of them ${low === 1 ? 'has' : 'have'} ${upTo(r)}. So ${larger} ${larger === 1 ? 'is' : 'are'} larger:` : 'No town is still to come, so 0 are larger:'} ${smaller} · ${larger} = ${trips(smaller * larger)}. The town goes into the first tree.`, vars: { smaller, larger, total }, people: { cells: ranks, at: { middle: i }, tone: { now: [i], pair: before, good: after } }, passed: tree(passed, { now: up(r, size) }), coming: tree(coming, { bad: used }) }
        }
        yield { at: 'done', say: `All towns are passed. The products together give ${trips(total)}.`, vars: { total }, people: { cells: ranks, at: {}, tone: {} }, passed: tree(passed), coming: tree(coming) }
        return total
      },
      code: {
        python: `
def rising_trips(people):
    rank = {x: i + 1 for i, x in enumerate(sorted(set(people)))}   #@ ranks
    size = len(rank)

    def change(cells, i, by):
        while i <= size:
            cells[i] += by
            i += i & -i

    def up_to(cells, i):
        count = 0
        while i > 0:
            count += cells[i]
            i -= i & -i
        return count

    passed, coming = [0] * (size + 1), [0] * (size + 1)
    for x in people:
        change(coming, rank[x], 1)                      #@ fill
    total, left = 0, len(people)
    for x in people:
        r = rank[x]
        left -= 1
        change(coming, r, -1)                           #@ out
        smaller = up_to(passed, r - 1)                  #@ left
        larger = left - up_to(coming, r)                #@ right
        total += smaller * larger                       #@ right
        change(passed, r, 1)                            #@ in
    return total                                        #@ done
`,
        js: `
function risingTrips(people) {
  const sizes = [...new Set(people)].sort((a, b) => a - b);
  const rank = new Map(sizes.map((x, i) => [x, i + 1]));   //@ ranks
  const size = sizes.length;

  function change(cells, i, by) {
    for (; i <= size; i += i & -i) cells[i] += by;
  }
  function upTo(cells, i) {
    let count = 0;
    for (; i > 0; i -= i & -i) count += cells[i];
    return count;
  }

  const passed = Array(size + 1).fill(0), coming = Array(size + 1).fill(0);
  for (const x of people) change(coming, rank.get(x), 1);   //@ fill
  let total = 0, left = people.length;
  for (const x of people) {
    const r = rank.get(x);
    left--;
    change(coming, r, -1);                              //@ out
    const smaller = upTo(passed, r - 1);                //@ left
    const larger = left - upTo(coming, r);              //@ right
    total += smaller * larger;                          //@ right
    change(passed, r, 1);                               //@ in
  }
  return total;                                         //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static void change(int[] cells, int i, int by) {
    for (; i < cells.length; i += i & -i) cells[i] += by;
  }

  static int upTo(int[] cells, int i) {
    int count = 0;
    for (; i > 0; i -= i & -i) count += cells[i];
    return count;
  }

  static long risingTrips(int[] people) {
    int[] sizes = Arrays.stream(people).sorted().distinct().toArray();
    int[] ranks = new int[people.length];
    for (int i = 0; i < people.length; i++) {
      ranks[i] = Arrays.binarySearch(sizes, people[i]) + 1;   //@ ranks
    }

    int[] passed = new int[sizes.length + 1], coming = new int[sizes.length + 1];
    for (int r : ranks) change(coming, r, 1);               //@ fill
    long total = 0;
    int left = people.length;
    for (int r : ranks) {
      left--;
      change(coming, r, -1);                                //@ out
      long smaller = upTo(passed, r - 1);                   //@ left
      long larger = left - upTo(coming, r);                 //@ right
      total += smaller * larger;                            //@ right
      change(passed, r, 1);                                 //@ in
    }
    return total;                                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void change(vector<int>& cells, int i, int by) {
  for (; i < (int)cells.size(); i += i & -i) cells[i] += by;
}

int upTo(const vector<int>& cells, int i) {
  int count = 0;
  for (; i > 0; i -= i & -i) count += cells[i];
  return count;
}

long long risingTrips(const vector<int>& people) {
  vector<int> sizes(people), ranks;
  sort(sizes.begin(), sizes.end());
  sizes.erase(unique(sizes.begin(), sizes.end()), sizes.end());
  for (int x : people) {
    ranks.push_back(lower_bound(sizes.begin(), sizes.end(), x) - sizes.begin() + 1);   //@ ranks
  }

  vector<int> passed(sizes.size() + 1), coming(sizes.size() + 1);
  for (int r : ranks) change(coming, r, 1);                 //@ fill
  long long total = 0;
  int left = people.size();
  for (int r : ranks) {
    left--;
    change(coming, r, -1);                                  //@ out
    long long smaller = upTo(passed, r - 1);                //@ left
    long long larger = left - upTo(coming, r);              //@ right
    total += smaller * larger;                              //@ right
    change(passed, r, 1);                                   //@ in
  }
  return total;                                             //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets equal numbers count as rising',
      js: `
function risingTrips(people) {
  let total = 0;
  for (let a = 0; a < people.length; a++) for (let b = a + 1; b < people.length; b++) {
    if (people[b] < people[a]) continue;
    for (let c = b + 1; c < people.length; c++) if (people[c] >= people[b]) total++;
  }
  return total;
}
`,
    },
    {
      name: 'Counts trips with the same three numbers only once',
      js: `
function risingTrips(people) {
  const seen = new Set();
  for (let a = 0; a < people.length; a++) for (let b = a + 1; b < people.length; b++) {
    if (people[b] <= people[a]) continue;
    for (let c = b + 1; c < people.length; c++) if (people[c] > people[b]) seen.add([people[a], people[b], people[c]].join());
  }
  return seen.size;
}
`,
    },
    {
      name: 'Adds the two sides of the middle instead of multiplying',
      js: `
function risingTrips(people) {
  let total = 0;
  people.forEach((x, m) => {
    const smaller = people.filter((y, i) => i < m && y < x).length, larger = people.filter((y, i) => i > m && y > x).length;
    if (smaller && larger) total += smaller + larger;
  });
  return total;
}
`,
    },
    {
      name: 'Looks only at three neighbours',
      js: `
function risingTrips(people) {
  let total = 0;
  for (let i = 2; i < people.length; i++) if (people[i - 2] < people[i - 1] && people[i - 1] < people[i]) total++;
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting equal numbers', text: 'Rising means larger each time. When you ask the tree for smaller towns, ask up to rank r − 1. For the larger ones take away everything up to rank r, the equal ones included.', wrong: 'Lets equal numbers count as rising', shows: { people: [2, 2, 5] } },
    { title: 'Adding instead of multiplying', text: 'With 2 smaller towns before the middle and 2 larger ones behind it, the first stop leaves a free choice for the third. That is 2 · 2, and for 3 and 4 it would be 12, not 7.', wrong: 'Adds the two sides of the middle instead of multiplying', shows: { people: [1, 2, 3] } },
    { title: 'Counting numbers instead of places', text: 'Two towns of the same size are still two towns. A set of the three numbers throws trips away that differ only in the place.', wrong: 'Counts trips with the same three numbers only once', shows: { people: [1, 1, 2, 3] } },
    { title: 'Looking only at neighbours', text: 'The ship may pass towns without stopping. So the three stops can lie anywhere, as long as they come in this order.', wrong: 'Looks only at three neighbours', shows: { people: [1, 9, 2, 3] } },
    { title: 'Taking a 32-bit number for the total', text: 'Already 2,400 rising towns give more than 2.3 billion trips, too many for 32 bits. In Java take `long`, in C++ `long long`, also for the two factors.' },
  ],
  questions: [
    { q: 'Why does fixing the middle work better than fixing the first town?', a: 'After the first town the other two still depend on each other. The middle one is compared with both, so it separates them: each side can be counted alone, and the counts are multiplied.' },
    { q: 'Is one tree enough?', a: 'Yes. Count for every rank how many towns of the whole river have at most this rank. From that and from the first tree you can work out how many larger ones are still to come. Two trees only make it easier to follow.' },
    { q: 'What are the ranks good for?', a: 'A tree needs one counter for each possible number. With sizes up to a billion that would be a billion counters. After ranking there are at most as many as there are towns, and the order is the same.' },
    { q: 'How do I count falling triples?', a: 'Turn the list around and count rising ones, or count larger towns before the middle and smaller ones behind it.' },
    { q: 'And rising groups of four or five?', a: 'Then keep a tree for each length: how many rising groups of length 2, 3, 4 end at a given rank. For each number ask the tree of the length before and add the answer to the next one. That costs k · n · log n for groups of k.' },
  ],
  related: ['count-the-inversions', 'longest-increasing-subsequence', 'cells-of-a-fenwick-tree-for-a-sum'],
}
