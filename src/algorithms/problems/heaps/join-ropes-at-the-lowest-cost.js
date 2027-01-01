const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const swap = (list, a, b) => { [list[a], list[b]] = [list[b], list[a]] }
const plus = (list) => `${list.join(' + ')}${list.length > 1 ? ` = ${list.reduce((a, b) => a + b, 0)}` : ''}`
// All ropes with their joints as a picture. `joints` are the pairs in the order in which
// they are tied; joint number j becomes rope n + j. Every rope keeps its place from the start.
function forest(lengths, joints) {
  const n = lengths.length, long = [...lengths], kids = lengths.map(() => []), place = []
  for (const [a, b] of joints) { long.push(long[a] + long[b]); kids.push([a, b]) }
  const walk = (i) => { if (kids[i].length) { walk(kids[i][0]); place[i] = place[kids[i][0]]; walk(kids[i][1]) } else place[i] = place.filter((p) => p !== undefined).length }
  if (n) walk(long.length - 1)
  const deep = long.map(() => 0)
  for (let i = long.length - 1; i >= n; i--) for (const k of kids[i]) deep[k] = deep[i] + 1
  return {
    long, deep,
    after(done, tone = {}, notes) {
      const used = new Set(joints.slice(0, done).flat()), there = range(0, n + done)
      return { cells: there.map((i) => long[i]), kids: there.map((i) => kids[i]), root: there.filter((i) => !used.has(i)).sort((a, b) => place[a] - place[b]), tone, ...(notes ? { notes } : {}) }
    },
  }
}
const wood = (label) => ({ type: 'tree', label })
const timesPaid = (f, n) => Object.fromEntries(range(0, n).map((i) => [i, `× ${f.deep[i]}`]))
const lastWord = (lengths, f, paid) => (lengths.length < 2 ? 'One rope is there from the start. Nothing has to be joined, so the cost is 0.' : lengths.length === 2 ? `One joint was enough. The cost is ${paid[0]}.` : `The cost is ${plus(paid)}. Below each rope stands how often it was paid. ${f.deep[lengths.indexOf(Math.min(...lengths))] > f.deep[lengths.indexOf(Math.max(...lengths))] ? 'The short ones hang deepest.' : 'Here all hang equally deep.'}`)

export default {
  rank: 260,
  title: 'Join ropes at the lowest cost',
  known: ['optimal merge pattern'],
  also: ['connect ropes with minimum cost', 'cheapest way to merge files'],
  level: 'easy',
  sections: ['greedy'],
  tags: ['heap', 'greedy', 'queue'],
  topics: ['heaps', 'greedy-knapsack'],
  about: 'Tying two ropes together costs as much as both are long. Make one rope out of all of them as cheaply as possible.',

  task: [
    'A rope maker has several pieces of rope, and `lengths` tells how long each one is. They are to become one single rope. In each step two ropes are joined, and for that both are pulled through the workshop from end to end. So a joint costs as much as the two ropes are long together.',
    'The new rope counts like any other from then on. The rope maker decides which two are joined next. Return the smallest total cost. With one rope there is nothing to do, and the cost is 0.',
  ],
  call: {
    name: 'joinCost',
    takes: { lengths: { type: 'int[]', label: 'Ropes', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 7 } },
    gives: 'long',
  },
  examples: [
    { in: { lengths: [4, 3, 8, 2, 6] }, out: 51, why: '2 + 3 = 5, then 4 + 5 = 9, then 6 + 8 = 14, and at last 9 + 14 = 23. The four joints cost 5 + 9 + 14 + 23 = 51.' },
    { in: { lengths: [10, 1, 1] }, out: 14, why: 'The two short ones first cost 2, then 2 + 10 = 12. Starting with the long one would cost 11 + 12 = 23.' },
    { in: { lengths: [5, 5, 5, 5] }, out: 40, why: 'Two pairs cost 10 each, and joining the pairs costs 20.' },
  ],
  limits: [
    { is: '1 to 100,000 ropes', so: 'There are 99,999 joints. Searching all ropes for each of them is about 5 billion looks.' },
    { is: 'Each length between 1 and 1,000,000,000', so: 'Three ropes can already cost more than 32 bits hold. In Java and C++ the cost needs 64 bits.' },
  ],
  hints: [
    'Say you join a, b and c, with a and b first. Write down the total cost. Which of the three is paid only once?',
    'A rope is paid again in every joint that it is part of, also when it is inside a longer rope. Which ropes should be in many joints, and which in few?',
    'So the next joint always takes the two shortest, and the new rope goes back to the others. What finds the two shortest quickly although new ropes keep coming?',
  ],
  asks: {
    views: { ropes: wood('ropes and joints'), paid: { type: 'row', label: 'cost of each joint', index: false } },
    *steps({ lengths }) {
      const given = forest(lengths, [[0, 1], [5, 2], [6, 3], [7, 4]]), best = forest(lengths, [[3, 1], [0, 5], [4, 2], [6, 7]])
      const draw = (say, ropes, paid = [], tone = {}) => ({ say, ropes, paid: { cells: paid, tone } })
      yield draw('Five ropes, and the numbers are their lengths. They are to become one.', given.after(0))
      yield draw('Joining 4 and 3 gives a rope of 7, and it costs 7: both have to be pulled through in full.', given.after(1, { pair: [0, 1], good: [5] }), [7], { now: [0] })
      yield draw('The next joint with 8 costs 15. The 4 and the 3 are paid a second time, because they are part of it.', given.after(2, { pair: [5, 2], good: [6], now: [0, 1] }), [7, 15], { now: [1] })
      yield draw('In the order in which they lie there, all joints cost 7 + 15 + 17 + 23 = 62. That is more than needed.', given.after(4, { bad: [8] }), [7, 15, 17, 23], { bad: range(0, 4) })
      yield draw('Another choice costs 5 + 9 + 14 + 23 = 51, and it does not go cheaper. The answer is 51.', best.after(4, { good: [8] }), [5, 9, 14, 23], { good: range(0, 4) })
      yield draw('The finished rope is 23 long in any case. Its length is not asked for, only what all joints cost.', best.after(4, { bad: [8] }), [5, 9, 14, 23], { good: range(0, 4) })
    },
  },
  cases: [
    { name: 'One rope', in: { lengths: [9] } },
    { name: 'Two ropes', in: { lengths: [3, 12] } },
    { name: 'One long rope and many short ones', in: { lengths: [50, 1, 2, 1, 2, 1] } },
    { name: 'Two pairs are better than one long rope', in: { lengths: [6, 7, 8, 9] } },
    { name: 'Each is as long as all shorter ones', in: { lengths: [16, 1, 8, 2, 4] } },
    { name: 'One, two and three digits', in: { lengths: [100, 9, 20, 11, 8] } },
    { name: 'The cost does not fit into 32 bits', in: { lengths: [1000000000, 999999999, 1000000000] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 7)) => ({ lengths: r.ints(n, 1, n > 7 ? 1000000000 : r.pick([4, 9, 30])) }),
  worst: (n) => ({ lengths: range(0, n).map((i) => 1 + ((i * 7919) % 100003)) }),

  approaches: [
    {
      id: 'search-the-two-shortest',
      name: 'Search the two shortest for every joint',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n - 1 joints looks at all ropes that are left. The space is for a copy of the lengths.',
      idea: [
        'A rope that is joined early is part of all the longer ropes made from it later, and is paid again each time. So the short ones should go first: join the two **shortest**, put the new rope back to the others and begin again.',
        'To find them, walk past all ropes once and remember the shortest and the second shortest.',
      ],
      right: 'Draw the joints as a tree, as above. A rope is paid once for each joint above it, so the cost is the sum of length times depth. At the very bottom of every tree hang two ropes that are joined with each other. If longer ones hang there, swap them with the two shortest: the short ones go down, the long ones come up, and the cost cannot rise. So there is a best plan that begins with the two shortest. The same holds for the ropes that are left after that.',
      use: 'For a few hundred ropes, and as the clearest form of the rule.',
      views: { ropes: wood('ropes and joints') },
      *steps({ lengths }) {
        const n = lengths.length, left = range(0, n), joints = [], long = [...lengths], paid = []
        while (left.length > 1) {
          const [a, b] = [...left].sort((x, y) => long[x] - long[y] || x - y)
          joints.push([a, b]); left.splice(left.indexOf(a), 1); left.splice(left.indexOf(b), 1); left.push(long.push(long[a] + long[b]) - 1)
        }
        const f = forest(lengths, joints), draw = (at, say, ropes) => ({ at, say, vars: { cost: paid.reduce((x, y) => x + y, 0) }, ropes })
        yield draw('start', n > 1 ? `Looked for is the cheapest way to make one rope out of ${n}. \`cost\` adds up what the joints cost, now 0.` : 'There is only one rope.', f.after(0))
        for (let j = 0; j < joints.length; j++) {
          const [a, b] = joints[j], open = n - j
          yield draw(open === 2 ? 'two' : 'search', open === 2 ? `Only two ropes are left, ${long[a]} and ${long[b]}. There is no choice any more.` : `Look at all ${open} ropes. The shortest are ${long[a]} and ${long[b]}. ${j ? 'They will be paid again in later joints, so better these than longer ones.' : 'What is joined now is paid again in later joints, so take these two.'}`, f.after(j, { now: [a, b] }))
          paid.push(long[n + j])
          yield draw('join', `Join them. ${long[a]} + ${long[b]} = ${long[n + j]} is the cost of this joint and the length of the new rope.`, f.after(j + 1, { good: [n + j], pair: [a, b] }))
        }
        yield draw('end', lastWord(lengths, f, paid), f.after(n - 1, { good: [f.long.length - 1] }, timesPaid(f, n)))
        return paid.reduce((x, y) => x + y, 0)
      },
      code: {
        python: `
def join_cost(lengths):
    ropes = list(lengths)
    cost = 0                                          #@ start
    while len(ropes) > 1:
        first, second = (0, 1) if ropes[0] <= ropes[1] else (1, 0) #@ two
        for i in range(2, len(ropes)):                #@ search
            if ropes[i] < ropes[first]:               #@ search
                first, second = i, first              #@ search
            elif ropes[i] < ropes[second]:
                second = i
        joined = ropes[first] + ropes[second]         #@ join
        cost += joined                                #@ join
        ropes[first] = joined                         #@ join
        ropes[second] = ropes[-1]
        ropes.pop()
    return cost                                       #@ end
`,
        js: `
function joinCost(lengths) {
  const ropes = [...lengths];
  let cost = 0;                                       //@ start
  while (ropes.length > 1) {
    let first = 0, second = 1; //@ two
    if (ropes[1] < ropes[0]) [first, second] = [1, 0]; //@ two
    for (let i = 2; i < ropes.length; i++) {          //@ search
      if (ropes[i] < ropes[first]) {                  //@ search
        second = first;
        first = i;                                    //@ search
      } else if (ropes[i] < ropes[second]) {
        second = i;
      }
    }
    const joined = ropes[first] + ropes[second];      //@ join
    cost += joined;                                   //@ join
    ropes[first] = joined;                            //@ join
    ropes[second] = ropes[ropes.length - 1];
    ropes.pop();
  }
  return cost;                                        //@ end
}
`,
        java: `
class Solution {
  static long joinCost(int[] lengths) {
    long[] ropes = new long[lengths.length];
    for (int i = 0; i < lengths.length; i++) ropes[i] = lengths[i];
    long cost = 0;                                    //@ start
    for (int left = ropes.length; left > 1; left--) {
      int first = ropes[0] <= ropes[1] ? 0 : 1, second = 1 - first; //@ two
      for (int i = 2; i < left; i++) {                //@ search
        if (ropes[i] < ropes[first]) {                //@ search
          second = first;
          first = i;                                  //@ search
        } else if (ropes[i] < ropes[second]) {
          second = i;
        }
      }
      long joined = ropes[first] + ropes[second];     //@ join
      cost += joined;                                 //@ join
      ropes[first] = joined;                          //@ join
      ropes[second] = ropes[left - 1];
    }
    return cost;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long joinCost(const vector<int>& lengths) {
  vector<long long> ropes(lengths.begin(), lengths.end());
  long long cost = 0;                                 //@ start
  while (ropes.size() > 1) {
    int first = ropes[0] <= ropes[1] ? 0 : 1, second = 1 - first; //@ two
    for (int i = 2; i < (int)ropes.size(); i++) {     //@ search
      if (ropes[i] < ropes[first]) {                  //@ search
        second = first;
        first = i;                                    //@ search
      } else if (ropes[i] < ropes[second]) {
        second = i;
      }
    }
    long long joined = ropes[first] + ropes[second];  //@ join
    cost += joined;                                   //@ join
    ropes[first] = joined;                            //@ join
    ropes[second] = ropes.back();
    ropes.pop_back();
  }
  return cost;                                        //@ end
}
`,
      },
    },
    {
      id: 'shortest-on-top',
      name: 'A heap with the shortest on top',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For each of the n - 1 joints two ropes leave the heap and one goes in. Each of these moves costs at most log n swaps.',
      idea: [
        'The rule stays: always join the two shortest. Only the search gets faster. Put all ropes into a **heap**, a store that has its smallest value on top and finds the next one in a few steps.',
        'Take the top off twice, add the sum to the cost and put the new rope in. When one rope is left in the heap, all are joined.',
      ],
      right: 'The top is the shortest rope, and once it is off, the next top is the second shortest. So each joint is the same as in the slow way. Why this choice is right shows the tree: a rope is paid once for every joint above it, and swapping two short ones to the bottom never makes a plan more expensive.',
      use: 'The usual choice. It can also take in new ropes while the work is going on, but then the total is not always the smallest possible.',
      views: { heap: { type: 'heap', label: 'ropes that are left, the shortest on top' }, ropes: wood('ropes and joints') },
      *steps({ lengths }) {
        const n = lengths.length, long = [...lengths], joints = [], shots = [], heap = [], paid = []
        const less = (a, b) => long[a] < long[b] || (long[a] === long[b] && a < b)
        const push = (id) => { let i = heap.push(id) - 1; while (i > 0 && less(heap[i], heap[(i - 1) >> 1])) { swap(heap, i, (i - 1) >> 1); i = (i - 1) >> 1 } return i }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) heap[0] = last; for (let i = 0; ;) { const kid = [2 * i + 1, 2 * i + 2].filter((k) => k < heap.length).sort((a, b) => (less(heap[a], heap[b]) ? -1 : 1))[0]; if (kid === undefined || less(heap[i], heap[kid])) return top; swap(heap, i, kid); i = kid } }
        const shot = () => heap.map((id) => long[id])
        for (const id of range(0, n)) push(id)
        const first = shot()
        while (heap.length > 1) {
          const a = pop(), b = pop(), rest = shot(), id = long.push(long[a] + long[b]) - 1
          joints.push([a, b]); const at = push(id)
          shots.push([rest, shot(), at])
        }
        const f = forest(lengths, joints), draw = (at, say, cells, tone, ropes) => ({ at, say, vars: { cost: paid.reduce((x, y) => x + y, 0) }, heap: { cells, tone }, ropes })
        yield draw('fill', n > 1 ? `Looked for are the two shortest ropes, again and again. In the heap the shortest is on top, here ${first[0]}. \`cost\` starts at 0.` : 'One rope goes into the heap, and there is no second one to join it with.', first, { now: [0] }, f.after(0))
        for (let j = 0; j < joints.length; j++) {
          const [a, b] = joints[j], [rest, next, at] = shots[j]
          yield draw('take', `Take the top off twice: ${long[a]} and ${long[b]}. Nothing that is left is shorter${rest.length ? `, the next one is ${rest[0]}` : ''}.`, rest, {}, f.after(j, { now: [a, b] }))
          paid.push(long[n + j])
          yield draw('join', `Their joint costs ${long[a]} + ${long[b]} = ${long[n + j]}. The new rope goes into the heap${rest.length ? (at ? ', somewhere below the top' : ' and is the shortest there') : ' and is the only one'}.`, next, { good: [at] }, f.after(j + 1, { good: [n + j], pair: [a, b] }))
        }
        yield draw('end', lastWord(lengths, f, paid), shot(), { good: [0] }, f.after(n - 1, { good: [f.long.length - 1] }, timesPaid(f, n)))
        return paid.reduce((x, y) => x + y, 0)
      },
      code: {
        python: `
import heapq

def join_cost(lengths):
    heap = list(lengths)
    heapq.heapify(heap)                             #@ fill
    cost = 0                                        #@ fill
    while len(heap) > 1:
        joined = heapq.heappop(heap) + heapq.heappop(heap)   #@ take
        cost += joined                              #@ join
        heapq.heappush(heap, joined)                #@ join
    return cost                                     #@ end
`,
        js: `
function joinCost(lengths) {
  const heap = [];
  for (const length of lengths) push(heap, length); //@ fill
  let cost = 0;                                     //@ fill
  while (heap.length > 1) {
    const joined = pop(heap) + pop(heap);           //@ take
    cost += joined;                                 //@ join
    push(heap, joined);                             //@ join
  }
  return cost;                                      //@ end
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i] < heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (child >= heap.length || heap[child] >= heap[i]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static long joinCost(int[] lengths) {
    PriorityQueue<Long> heap = new PriorityQueue<>();
    for (int length : lengths) heap.add((long) length);   //@ fill
    long cost = 0;                                  //@ fill
    while (heap.size() > 1) {
      long joined = heap.poll() + heap.poll();      //@ take
      cost += joined;                               //@ join
      heap.add(joined);                             //@ join
    }
    return cost;                                    //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

long long joinCost(const vector<int>& lengths) {
  priority_queue<long long, vector<long long>, greater<long long>> heap;
  for (int length : lengths) heap.push(length);     //@ fill
  long long cost = 0;                               //@ fill
  while (heap.size() > 1) {
    long long joined = heap.top();                  //@ take
    heap.pop();
    joined += heap.top();                           //@ take
    heap.pop();
    cost += joined;                                 //@ join
    heap.push(joined);                              //@ join
  }
  return cost;                                      //@ end
}
`,
      },
    },
    {
      id: 'second-row-for-the-joined',
      name: 'A second row for the joined ropes',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Only the sorting at the start costs n log n. After that each joint compares the fronts of two rows, that is 2n steps in all.',
      idea: [
        'Lay the ropes out sorted, the shortest in front. Joined ropes go into a **second row**, each new one to its end. Then this row is sorted as well, all by itself.',
        'So the shortest rope of all lies at the front of one of the two rows. Take the shorter front twice, join the two, and put the new rope to the end of the second row.',
      ],
      right: 'Each joint takes the two shortest that are there. The ropes left over are at least as long, and so is the joined one. So the next joint is made of two ropes that are no shorter, and its sum is no smaller either. The second row therefore grows in rising order, without anybody sorting it.',
      use: 'When the lengths are sorted already, or small enough to be sorted by counting. Then the whole work takes only n steps.',
      views: { plain: { type: 'row', label: 'ropes, sorted by length' }, joined: { type: 'queue', label: 'second row: joined ropes' }, ropes: wood('ropes and joints') },
      *steps({ lengths }) {
        const n = lengths.length, order = range(0, n).sort((a, b) => lengths[a] - lengths[b]), long = [...lengths], joints = [], log = []
        let i = 0, second = []
        const front = () => (second.length === 0 || (i < n && long[order[i]] <= long[second[0]]) ? order[i++] : second.shift())
        for (let j = 0; j < n - 1; j++) {
          const before = { i, second: [...second] }, a = front(), b = front(), id = long.push(long[a] + long[b]) - 1
          joints.push([a, b]); second.push(id); log.push({ before, after: { i, second: [...second] }, a, b, id })
        }
        const f = forest(lengths, joints), sorted = order.map((id) => lengths[id]), paid = []
        const draw = (at, say, s, ropes, tone = {}, mark = {}) => ({ at, say, vars: { cost: paid.reduce((x, y) => x + y, 0) }, plain: { cells: sorted, at: { i: s.i }, tone: { gone: range(0, s.i), ...tone } }, joined: { cells: s.second.map((id) => long[id]), tone: mark }, ropes })
        yield draw('sort', n > 1 ? `Looked for are the two shortest ropes, again and again. Sort once, then the shortest lies in front, at \`i\`. \`cost\` starts at 0.` : 'One rope alone is sorted, and there is nothing to join.', { i: 0, second: [] }, f.after(0))
        log.forEach(({ before, a, b }) => { before.a = a; before.b = b })
        for (let j = 0; j < log.length; j++) {
          const { before, after, a, b, id } = log[j], isNew = (x) => x >= n, ins = [a, b].filter((x) => !isNew(x)).map((x) => order.indexOf(x)), outs = [a, b].filter(isNew).map((x) => before.second.indexOf(x))
          const fronts = before.second.length && before.i < n ? `In front lie ${sorted[before.i]} and ${long[before.second[0]]}, one in each row.` : before.second.length ? 'The first row is used up.' : 'The second row is still empty.'
          yield draw(['take', ...(ins.length ? ['old'] : []), ...(outs.length ? ['new'] : [])], `${fronts} The two shortest of all are ${long[a]}${isNew(a) ? ' from the second row' : ''} and ${long[b]}${isNew(b) ? ' from the second row' : ''}.`, before, f.after(j, { now: [a, b] }), { now: ins }, { now: outs })
          paid.push(long[id])
          yield draw('join', `The joint costs ${long[a]} + ${long[b]} = ${long[id]}. The new rope goes to the end of the second row${after.second.length > 1 ? `, and that stays sorted: ${long[id]} is not shorter than ${long[after.second.at(-2)]}` : ''}.`, after, f.after(j + 1, { good: [id], pair: [a, b] }), {}, { good: [after.second.length - 1] })
        }
        yield draw('end', lastWord(lengths, f, paid), log.at(-1)?.after ?? { i: 0, second: [] }, f.after(n - 1, { good: [f.long.length - 1] }, timesPaid(f, n)))
        return paid.reduce((x, y) => x + y, 0)
      },
      code: {
        python: `
from collections import deque

def join_cost(lengths):
    ropes = deque(sorted(lengths))                         #@ sort
    joined = deque()
    cost = 0                                               #@ sort

    def shortest():
        if not joined or (ropes and ropes[0] <= joined[0]):    #@ take
            return ropes.popleft()                         #@ old
        return joined.popleft()                            #@ new

    for _ in range(len(lengths) - 1):
        length = shortest() + shortest()                   #@ join
        cost += length                                     #@ join
        joined.append(length)                              #@ join
    return cost                                            #@ end
`,
        js: `
function joinCost(lengths) {
  const ropes = [...lengths].sort((a, b) => a - b);        //@ sort
  const joined = [];
  let i = 0, j = 0;
  let cost = 0;                                            //@ sort
  const shortest = () =>
    j === joined.length || (i < ropes.length && ropes[i] <= joined[j])   //@ take
      ? ropes[i++]                                         //@ old
      : joined[j++];                                       //@ new
  for (let round = 1; round < ropes.length; round++) {
    const length = shortest() + shortest();                //@ join
    cost += length;                                        //@ join
    joined.push(length);                                   //@ join
  }
  return cost;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long joinCost(int[] lengths) {
    int[] ropes = lengths.clone();
    Arrays.sort(ropes);                                    //@ sort
    int n = ropes.length, i = 0, front = 0, back = 0;
    long[] joined = new long[n];
    long cost = 0;                                         //@ sort
    for (int round = 1; round < n; round++) {
      long length = 0;
      for (int k = 0; k < 2; k++) {
        if (front == back || (i < n && ropes[i] <= joined[front])) {   //@ take
          length += ropes[i++];                            //@ old
        } else {
          length += joined[front++];                       //@ new
        }
      }
      cost += length;                                      //@ join
      joined[back++] = length;                             //@ join
    }
    return cost;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <vector>
using namespace std;

long long joinCost(vector<int> ropes) {
  sort(ropes.begin(), ropes.end());                        //@ sort
  queue<long long> joined;
  long long cost = 0;                                      //@ sort
  size_t i = 0;
  for (size_t round = 1; round < ropes.size(); round++) {
    long long length = 0;
    for (int k = 0; k < 2; k++) {
      if (joined.empty() || (i < ropes.size() && ropes[i] <= joined.front())) {   //@ take
        length += ropes[i++];                              //@ old
      } else {
        length += joined.front();                          //@ new
        joined.pop();
      }
    }
    cost += length;                                        //@ join
    joined.push(length);                                   //@ join
  }
  return cost;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the ropes to one long rope, the shortest first',
      js: `
function joinCost(lengths) {
  const sorted = [...lengths].sort((a, b) => a - b);
  let rope = sorted[0], cost = 0;
  for (let i = 1; i < sorted.length; i++) {
    rope += sorted[i];
    cost += rope;
  }
  return cost;
}
`,
    },
    {
      name: 'Joins in the order of the list',
      js: `
function joinCost(lengths) {
  let rope = lengths[0], cost = 0;
  for (let i = 1; i < lengths.length; i++) {
    rope += lengths[i];
    cost += rope;
  }
  return cost;
}
`,
    },
    {
      name: 'Pairs all ropes off, round by round',
      js: `
function joinCost(lengths) {
  let ropes = [...lengths].sort((a, b) => a - b), cost = 0;
  while (ropes.length > 1) {
    const next = [];
    for (let i = 0; i < ropes.length; i += 2) {
      if (i + 1 === ropes.length) { next.push(ropes[i]); continue; }
      cost += ropes[i] + ropes[i + 1];
      next.push(ropes[i] + ropes[i + 1]);
    }
    ropes = next;
  }
  return cost;
}
`,
    },
    {
      name: 'Gives the length of the finished rope',
      js: `
function joinCost(lengths) {
  return lengths.length > 1 ? lengths.reduce((a, b) => a + b, 0) : 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'One long rope that takes in all the others', text: 'Shortest first sounds right, but here the long rope is pulled through again at every joint. With 5, 5, 5, 5 that costs 10 + 15 + 20 = 45. Two pairs and then the pairs cost 10 + 10 + 20 = 40. After each joint the new rope has to line up with the others.', wrong: 'Adds the ropes to one long rope, the shortest first', shows: { lengths: [5, 5, 5, 5] } },
    { title: 'Pairing off like in a tournament', text: 'Each rope is then in about the same number of joints. That is fine for 2, 4 or 8 equally long ones. With five of length 1 the fifth waits until the end, and the cost is 13 in place of 12. A long one should be in as few joints as possible, so it has to wait.', wrong: 'Pairs all ropes off, round by round', shows: { lengths: [1, 1, 2, 9] } },
    { title: 'Joining as they lie there', text: 'The order of the list says nothing. A long rope in front would be paid in every single joint.', wrong: 'Joins in the order of the list', shows: { lengths: [9, 1, 1] } },
    { title: 'Adding up in 32 bits', text: 'With 100,000 long ropes the cost goes into the quadrillions, and even three can be too much. Use `long` in Java and `long long` in C++, for the cost and for the ropes in the heap.' },
  ],
  questions: [
    { q: 'Why can it never hurt to join the two shortest first?', a: 'Every plan has two ropes at the very bottom of its tree, and they are paid most often. If those are not the two shortest, let them change places. The shorter ones are then paid more often and the longer ones less often, so the total goes down or stays the same.' },
    { q: 'Does it matter which rope is taken when two are equally long?', a: 'The tree can look different then, but the cost is the same. The proof only compares lengths, so either of them may be taken.' },
    { q: 'What if only neighbouring ropes may be joined?', a: 'Then this rule fails, because the two shortest may lie far apart. That question is solved with a table: the best cost for each stretch, put together from shorter stretches.' },
    { q: 'Where does this turn up in practice?', a: 'When many sorted files are merged two at a time, each merge reads both files in full. The same tree also gives the shortest code for letters, with the counts of the letters in place of the lengths.' },
    { q: 'Heap or two rows, which one is better?', a: 'Both are fast. The two rows need sorted lengths and all ropes from the start. The heap copes with ropes that turn up later.' },
  ],
  related: ['build-a-min-heap', 'fill-a-bag-with-parts-of-items'],
}
