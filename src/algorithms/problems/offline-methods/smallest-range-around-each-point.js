const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const name = (q) => 'ABCDEFGH'[q]
const span = ([from, to]) => `${from} to ${to}`
const long = ([from, to]) => to - from
const rulesOf = (list) => `${list.length === 1 ? 'the rule' : 'the rules'} ${words(list.map(span))}`
const holds = ([from, to], km) => from <= km && km <= to
// The road with its rules, each one on a line of its own, and the car in work
const road = (rules, tone, car) => ({ bars: rules.map((r) => [r[0], r[1], `${long(r)} km`]), tone, at: { car: car ?? null } })
// The cars as a table, one column each, in the order asked. `turns` says when a car is served
function table(cars, answer, tone = {}, turns) {
  const rows = [cars, ...(turns ? [turns] : []), answer]
  return { rows, top: cars.map((_, q) => name(q)), left: ['km', ...(turns ? ['turn'] : []), 'answer'], tone: { now: (tone.now ?? []).flatMap((q) => rows.map((_, r) => [r, q])), good: (tone.good ?? []).map((q) => [rows.length - 1, q]) } }
}
const turnsOf = (order) => { const turns = []; order.forEach((q, i) => { turns[q] = i + 1 }); return turns }
// A heap of [length, number of the rule], the shortest on top
function push(heap, item) {
  let i = heap.push(item) - 1
  while (i > 0 && heap[(i - 1) >> 1][0] > heap[i][0]) { const up = (i - 1) >> 1; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up }
}
function pop(heap) {
  const last = heap.pop()
  if (!heap.length) return
  heap[0] = last
  for (let i = 0; ;) {
    let low = 2 * i + 1
    if (low >= heap.length) return
    if (low + 1 < heap.length && heap[low + 1][0] < heap[low][0]) low++
    if (heap[i][0] <= heap[low][0]) return
    ;[heap[i], heap[low]] = [heap[low], heap[i]]
    i = low
  }
}

export default {
  rank: 623,
  title: 'Smallest range around each point',
  known: ['sweep line', 'union-find'],
  also: ['minimum interval to include each query', 'shortest interval containing a point', 'heap of open intervals'],
  level: 'hard',
  sections: ['heaps'],
  tags: ['offline queries', 'heap', 'intervals', 'union-find', 'sweep line'],
  topics: ['greedy-intervals', 'heaps', 'dsu'],
  about: 'Many ranges overlap on one line. For each of many points name the length of the shortest range that holds it, or say there is none.',

  task: [
    'On a long road rules hold from one kilometre mark to another, such as a speed for a building site. The list `rules` gives each of them as `[from, to]`. A rule holds at both of its marks and everywhere between them, and its stretch is `to - from` kilometres long.',
    'Where several rules hold, the one with the shortest stretch counts, because it was made for just this place. Cars stand at the marks in the list `cars`. Return for each car how long the stretch of the rule is that counts there, or -1 if no rule holds.',
    'All cars are known before you begin. The answers belong into the order of the list `cars`.',
  ],
  call: {
    name: 'shortestRule',
    takes: {
      rules: { type: 'int[][]', label: 'Rules: [from, to]', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 5 },
      cars: { type: 'int[]', label: 'Cars, by their mark', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 6 },
    },
    gives: 'int[]',
    valid({ rules }) {
      for (const r of rules) {
        if (r.length !== 2) return 'Rules: each one needs two marks, where it begins and where it ends.'
        if (r[0] >= r[1]) return `Rules: ${r[0]} to ${r[1]} has no length. The end has to be larger than the beginning.`
      }
    },
  },
  examples: [
    { in: { rules: [[4, 8], [1, 10], [9, 12], [3, 5]], cars: [7, 4, 13, 10, 2] }, out: [4, 2, -1, 3, 9], why: 'At mark 4 three rules hold, with 4, 9 and 2 kilometres. The shortest one counts. At mark 13 there is no rule.' },
    { in: { rules: [[2, 6], [6, 20]], cars: [6, 20, 21] }, out: [4, 14, -1], why: 'At mark 6 the first rule still holds and the second one holds already. At mark 20 only the second one does.' },
  ],
  limits: [
    { is: '1 to 50,000 rules', so: 'In the worst case all of them hold at the same mark.' },
    { is: '1 to 50,000 cars', so: 'Looking through all rules for each car takes up to 2.5 billion looks.' },
    { is: 'Marks from 0 to 1,000,000,000', so: 'A list with an answer for every mark of the road would be too long.' },
  ],
  hints: [
    'You may serve the cars in any order, if each answer ends up at its place. Drive along the road from left to right: how does the group of rules that hold change on the way?',
    'You only ever need the shortest rule that holds. A rule that ended behind you never counts again. When do you have to throw it out, and when is it harmless to leave it?',
    'Or turn it around and go through the rules, the shortest first. When a rule reaches a car that has no answer yet, can a later rule still change that answer?',
  ],
  asks: {
    views: { road: { type: 'intervals', label: 'rules on the road, and how long they are' }, cars: { type: 'grid', label: 'cars, in the order of the list' } },
    *steps({ rules, cars }) {
      const out = [4, 2, -1, 3, 9]
      const draw = (say, q, tone, known) => ({ say, vars: {}, road: road(rules, tone, q === null ? null : cars[q]), cars: table(cars, out.map((x, i) => (known.includes(i) ? x : null)), q === null ? { good: known } : { now: [q], good: known.includes(q) ? [q] : [] }) })
      yield draw('Four rules hold on parts of a road, and five cars, A to E, stand on it. Which rule counts for each car?', null, {}, [])
      yield draw('Car B stands at mark 4. Three rules hold there: 4 to 8, 1 to 10 and 3 to 5.', 1, { pair: [0, 1, 3] }, [])
      yield draw('The one with the shortest stretch counts. That is 3 to 5 with 2 kilometres, so the answer for B is 2.', 1, { pair: [0, 1], good: [3] }, [1])
      yield draw('For car A at mark 7 this rule does not count, however short it is: it ended at mark 5. Here 4 to 8 is the shortest.', 0, { pair: [1], good: [0], bad: [3] }, [0, 1])
      yield draw('Car D stands at mark 10. The rule 1 to 10 still holds at its last mark, but 9 to 12 is shorter: 3.', 3, { pair: [1], good: [2] }, [0, 1, 3])
      yield draw('At mark 13 no rule holds. The answer for C is -1.', 2, { gone: [0, 1, 2, 3] }, [0, 1, 2, 3])
      yield draw('Asked for is the length for every car, from A to E. In which order you find them is up to you.', null, {}, [0, 1, 2, 3, 4])
    },
  },
  cases: [
    { name: 'One rule, cars at both ends', in: { rules: [[3, 9]], cars: [9, 3, 2, 10] } },
    { name: 'No car stands in any rule', in: { rules: [[5, 6], [8, 9]], cars: [7, 4, 10] } },
    { name: 'Rules inside of rules', in: { rules: [[0, 20], [2, 15], [5, 9], [6, 7]], cars: [6, 8, 12, 18] } },
    { name: 'Two rules of the same length', in: { rules: [[1, 5], [3, 7], [0, 9]], cars: [4, 7, 8] } },
    { name: 'A long rule outlives the short ones', in: { rules: [[0, 90], [1, 3], [10, 14], [20, 29]], cars: [2, 12, 25, 50, 89] } },
    { name: 'Several cars at one mark', in: { rules: [[2, 8], [4, 5]], cars: [5, 5, 3, 5, 3] } },
    { name: 'An older rule is the shorter one', in: { rules: [[2, 6], [5, 15], [4, 30]], cars: [5, 6, 8, 16] } },
    { name: 'All rules begin at the same mark', in: { rules: [[4, 30], [4, 6], [4, 12], [4, 20]], cars: [4, 6, 7, 13, 21] } },
    { name: 'All rules end at the same mark', in: { rules: [[1, 30], [28, 30], [15, 30]], cars: [30, 27, 14, 0] } },
    { name: 'The longest rule possible', in: { rules: [[0, 1000000000], [999999999, 1000000000]], cars: [1000000000, 0, 999999998] } },
    { name: 'A single car where the rule begins', in: { rules: [[5, 9]], cars: [5] } },
  ],
  large: [1000, 50000],
  random(r, size) {
    const n = size ?? r.int(1, 5), top = size === undefined ? r.pick([6, 14]) : 1000000000, wide = size === undefined ? top : r.pick([100000000, 1000000])
    return {
      rules: r.list(n, () => { const from = r.int(0, top - 1); return [from, Math.min(top, from + r.int(1, wide))] }),
      cars: r.list(size ?? r.int(1, 6), () => r.int(0, top)),
    }
  },
  // Rules inside of rules, all of them open in the middle, and every one ends before the next longer one
  worst: (n) => ({ rules: range(0, n).map((i) => { const k = (i * 7919) % n; return [k * 9000, 1000000000 - k * 9000] }), cars: range(0, n).map((i) => ((i * 6101) % n) * 19000) }),

  approaches: [
    {
      id: 'look-at-every-rule',
      name: 'Look at every rule for each car',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'n rules and q cars. Each car is compared with every rule, also with those that lie far away from it.',
      idea: ['For each car begin with “no rule found”. Go through all rules. If a rule holds at the mark of the car and its stretch is shorter than the best one so far, remember its length.'],
      right: 'Every rule is tested for every car, and among those that hold the shortest length is kept. If none holds, the -1 from the beginning stays.',
      use: 'For a few cars. Nothing is sorted, and rules may come and go between two questions.',
      views: { road: { type: 'intervals', label: 'rules on the road, and how long they are' }, cars: { type: 'grid', label: 'cars, in the order of the list' } },
      *steps({ rules, cars }) {
        const answer = cars.map(() => null)
        yield { at: 'begin', say: 'Looked for: the shortest rule that holds at each car. Take one car after the other and test all rules.', vars: {}, road: road(rules), cars: table(cars, answer) }
        for (const [q, km] of cars.entries()) {
          const fit = range(0, rules.length).filter((i) => holds(rules[i], km)), least = Math.min(...fit.map((i) => long(rules[i]))), best = fit.length ? least : -1, at = fit.find((i) => long(rules[i]) === best)
          answer[q] = best
          yield { at: fit.length ? ['look', 'shorter', 'save'] : ['look', 'save'], say: `Car ${name(q)} at mark ${km}: ${rules.length === 1 ? 'one look' : `${rules.length} looks`}. ${!fit.length ? 'No rule holds here, so -1.' : fit.length === 1 ? `Only ${span(rules[at])} holds, ${best} km.` : `${words(fit.map((i) => span(rules[i])))} hold. The shortest one has ${best} km.`}`, vars: { km, best }, road: road(rules, { gone: range(0, rules.length).filter((i) => !fit.includes(i)), pair: fit.filter((i) => i !== at), good: at === undefined ? [] : [at] }, km), cars: table(cars, answer, { now: [q], good: [q] }) }
        }
        yield { at: 'end', say: `${rules.length} × ${cars.length} = ${rules.length * cars.length} looks. Each car asked about all rules, although neighbours on the road mostly have the same ones.`, vars: {}, road: road(rules), cars: table(cars, answer, { good: range(0, cars.length) }) }
        return answer
      },
      code: {
        python: `
def shortest_rule(rules, cars):
    answer = []                                  #@ begin
    for km in cars:
        best = -1
        for start, end in rules:
            if start <= km <= end and (best < 0 or end - start < best):   #@ look
                best = end - start               #@ shorter
        answer.append(best)                      #@ save
    return answer                                #@ end
`,
        js: `
function shortestRule(rules, cars) {
  const answer = [];                             //@ begin
  for (const km of cars) {
    let best = -1;
    for (const [from, to] of rules) {
      if (from <= km && km <= to && (best < 0 || to - from < best)) {   //@ look
        best = to - from;                        //@ shorter
      }
    }
    answer.push(best);                           //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
class Solution {
  static int[] shortestRule(int[][] rules, int[] cars) {
    int[] answer = new int[cars.length];         //@ begin
    for (int q = 0; q < cars.length; q++) {
      int km = cars[q], best = -1;
      for (int[] r : rules) {
        if (r[0] <= km && km <= r[1] && (best < 0 || r[1] - r[0] < best)) {   //@ look
          best = r[1] - r[0];                    //@ shorter
        }
      }
      answer[q] = best;                          //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> shortestRule(const vector<vector<int>>& rules, const vector<int>& cars) {
  vector<int> answer;                            //@ begin
  for (int km : cars) {
    int best = -1;
    for (const vector<int>& r : rules) {
      if (r[0] <= km && km <= r[1] && (best < 0 || r[1] - r[0] < best)) {   //@ look
        best = r[1] - r[0];                      //@ shorter
      }
    }
    answer.push_back(best);                      //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'heap-of-open-rules',
      name: 'Drive along with a heap of open rules',
      time: 'O(n log n + q log q)', space: 'O(n + q)',
      cost: 'Two sorts, one of n rules and one of q cars. On the drive no rule is put in twice, and none is thrown out twice. Each of these moves takes at most 16 swaps in a heap of 50,000.',
      idea: [
        'Serve the cars from left to right, not as they stand in the list. Then rules only begin and end on the way, and none is looked at again for every car. Keep those that have begun in a **heap**, which always has the shortest one on top.',
        'For the next car put in all rules that begin at its mark or before it. Then look at the top. If this rule has ended, throw it out and look again. The first one on top that still holds is the answer. An ended rule deeper in the heap can stay: it does no harm until it comes to the top.',
      ],
      right: 'All rules that begin up to the car were put in, so every rule that holds is in the heap. Thrown out were only rules that ended before this mark, and since the cars come from left to right, they never hold again. The top is the shortest of all that are left, and it holds. Whatever ended lies below it and is no shorter, so it cannot be a better answer.',
      use: 'The usual way for “best of all ranges open here”. It also works when the best one is not the shortest but the cheapest or the newest.',
      views: { road: { type: 'intervals', label: 'rules on the road, and how long they are' }, heap: { type: 'heap', label: 'heap: lengths of rules, shortest on top' }, cars: { type: 'grid', label: 'cars as asked, and whose turn it is' } },
      *steps({ rules, cars }) {
        const sorted = range(0, rules.length).sort((a, b) => rules[a][0] - rules[b][0]), order = range(0, cars.length).sort((a, b) => cars[a] - cars[b]), turns = turnsOf(order)
        const answer = cars.map(() => null), heap = [], ended = []
        let next = 0
        const draw = (at, say, q, tone = {}, top, look) => ({ at, say, vars: q === null ? {} : { km: cars[q] }, road: road(rules, { gone: ended, kept: heap.map((x) => x[1]), ...tone }, q === null ? null : cars[q]), heap: { cells: heap.map((x) => x[0]), tone: top ?? {} }, cars: table(cars, answer, look, turns) })
        yield draw('sort', `Looked for: the shortest rule at each car. Serve the cars from left to right, ${words(order.map(name))}, and let the rules begin and end on the way.`, null)
        for (const q of order) {
          const km = cars[q], fresh = [], out = []
          while (next < sorted.length && rules[sorted[next]][0] <= km) { fresh.push(sorted[next]); push(heap, [long(rules[sorted[next]]), sorted[next]]); next++ }
          if (fresh.length) yield draw('open', `Car ${name(q)} at mark ${km}. On the way there ${rulesOf(fresh.map((i) => rules[i]))} ${fresh.length === 1 ? 'began and goes' : 'began and go'} into the heap.`, q, { now: fresh }, { now: range(0, heap.length).filter((i) => fresh.includes(heap[i][1])) }, { now: [q] })
          let first = !fresh.length
          while (heap.length && rules[heap[0][1]][1] < km) {
            const i = heap[0][1]
            yield draw('close', `${first ? `Car ${name(q)} at mark ${km}. ` : ''}The rule ${span(rules[i])} lies on top, but it ended before ${km}. All cars still to come stand further right, so throw it out for good.`, q, { bad: [i] }, { bad: [0] }, { now: [q] })
            pop(heap)
            ended.push(i)
            out.push(i)
            first = false
          }
          answer[q] = heap.length ? heap[0][0] : -1
          const old = heap.filter((x) => rules[x[1]][1] < km).map((x) => x[1])
          yield draw('save', heap.length ? `${first ? `Car ${name(q)} at mark ${km}. ` : ''}The rule on top, ${span(rules[heap[0][1]])}, holds here: ${heap[0][0]} km. ${old.length ? `Below it lies ${span(rules[old[0]])}, which has ended. It is no shorter and does no harm.` : heap.length > 1 ? 'All others in the heap are no shorter.' : 'It is the only one.'}` : `${first ? `Car ${name(q)} at mark ${km}. ` : ''}The heap is empty, so no rule holds at mark ${km}. The answer is -1.`, q, heap.length ? { good: [heap[0][1]] } : {}, heap.length ? { good: [0] } : {}, { now: [q], good: [q] })
        }
        yield draw('end', `Every rule went into the heap at most once. The answers stand in the order of the list, not in the order of the drive.`, null, {}, {}, { good: range(0, cars.length) })
        return answer
      },
      code: {
        python: `
from heapq import heappush, heappop

def shortest_rule(rules, cars):
    by_start = sorted(rules)                     #@ sort
    order = sorted(range(len(cars)), key=lambda q: cars[q])   #@ sort
    answer = [0] * len(cars)
    heap, i = [], 0
    for q in order:
        while i < len(by_start) and by_start[i][0] <= cars[q]:
            start, end = by_start[i]
            heappush(heap, (end - start, end))   #@ open
            i += 1
        while heap and heap[0][1] < cars[q]:
            heappop(heap)                        #@ close
        answer[q] = heap[0][0] if heap else -1   #@ save
    return answer                                #@ end
`,
        js: `
function shortestRule(rules, cars) {
  const sorted = [...rules].sort((a, b) => a[0] - b[0]);   //@ sort
  const order = cars.map((_, q) => q);
  order.sort((a, b) => cars[a] - cars[b]);       //@ sort
  const answer = Array(cars.length).fill(0), heap = [];
  let next = 0;
  for (const q of order) {
    while (next < sorted.length && sorted[next][0] <= cars[q]) {
      const [from, to] = sorted[next++];
      push(heap, [to - from, to]);               //@ open
    }
    while (heap.length && heap[0][1] < cars[q]) {
      pop(heap);                                 //@ close
    }
    answer[q] = heap.length ? heap[0][0] : -1;   //@ save
  }
  return answer;                                 //@ end
}

function push(heap, item) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (heap[up][0] <= item[0]) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = item;
}

function pop(heap) {
  const item = heap.pop();
  if (heap.length === 0) return;
  let i = 0;
  for (;;) {
    let low = 2 * i + 1;
    if (low + 1 < heap.length && heap[low + 1][0] < heap[low][0]) low++;
    if (low >= heap.length || heap[low][0] >= item[0]) break;
    heap[i] = heap[low];
    i = low;
  }
  heap[i] = item;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] shortestRule(int[][] rules, int[] cars) {
    int[][] sorted = rules.clone();
    Arrays.sort(sorted, Comparator.comparingInt(r -> r[0]));   //@ sort
    Integer[] order = new Integer[cars.length];
    for (int q = 0; q < order.length; q++) order[q] = q;
    Arrays.sort(order, Comparator.comparingInt(q -> cars[q]));   //@ sort
    int[] answer = new int[cars.length];
    PriorityQueue<int[]> heap =
        new PriorityQueue<>(Comparator.comparingInt(r -> r[1] - r[0]));
    int next = 0;
    for (int q : order) {
      while (next < sorted.length && sorted[next][0] <= cars[q]) {
        heap.add(sorted[next++]);                //@ open
      }
      while (!heap.isEmpty() && heap.peek()[1] < cars[q]) {
        heap.poll();                             //@ close
      }
      answer[q] = heap.isEmpty() ? -1 : heap.peek()[1] - heap.peek()[0];   //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <queue>
#include <vector>
using namespace std;

vector<int> shortestRule(vector<vector<int>> rules, const vector<int>& cars) {
  sort(rules.begin(), rules.end());              //@ sort
  vector<int> order(cars.size()), answer(cars.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) { return cars[a] < cars[b]; });   //@ sort
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> heap;
  size_t next = 0;
  for (int q : order) {
    while (next < rules.size() && rules[next][0] <= cars[q]) {
      heap.push({rules[next][1] - rules[next][0], rules[next][1]});   //@ open
      next++;
    }
    while (!heap.empty() && heap.top().second < cars[q]) {
      heap.pop();                                //@ close
    }
    answer[q] = heap.empty() ? -1 : heap.top().first;   //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'shortest-rule-first',
      name: 'Shortest rule first, each car served once',
      time: 'O(n log n + q log q)', space: 'O(n + q)',
      cost: 'Two sorts and one binary search for each rule. Each car gets its answer once and is skipped from then on. With shortened ways a skip takes a few steps, almost none on average.',
      idea: [
        'Now go through the rules and not through the cars, **the shortest rule first**. If a rule reaches a car without an answer, this is its answer for good, because every rule still to come is at least as long. So each car is served once.',
        'The cars stand sorted by mark. A binary search finds the first one inside the rule. Cars that are finished must be skipped quickly, or a long rule would walk over all of them again. So `next` holds for each car where to look for one that is still open: itself, or, once it is served, its right neighbour. Following these notes is a union-find, and every walk shortens the way for the next one.',
      ],
      right: 'A car is served by the first rule in the order that holds at its mark. All rules before it were shorter or as long but did not hold here, and all after it are no shorter. So the length is the smallest possible. `next` only leads over cars that have an answer, so no open car inside the rule is passed by. Whoever is never reached lies in no rule and keeps the -1.',
      use: 'When a better range beats all others for good. The same trick paints a line with many layers: go from the top layer down, and every spot is painted once.',
      views: { road: { type: 'intervals', label: 'rules on the road, and how long they are' }, line: { type: 'grid', label: 'cars from left to right, and who is still open' }, cars: { type: 'grid', label: 'answers, in the order of the list' } },
      *steps({ rules, cars }) {
        const order = range(0, cars.length).sort((a, b) => cars[a] - cars[b]), marks = order.map((q) => cars[q]), q = marks.length
        const sorted = range(0, rules.length).sort((a, b) => long(rules[a]) - long(rules[b])), answer = cars.map(() => null), next = range(0, q + 1), served = [], done = []
        const find = (i) => { while (next[i] !== i) { next[i] = next[next[i]]; i = next[i] } return i }
        // Rows: the car, its mark, next. `own` colours the two upper ones, `jump` the last one
        const line = (own = {}, jump = {}) => {
          const tone = {}
          for (const [k, list] of Object.entries({ kept: served, ...own })) tone[k] = list.flatMap((c) => [[0, c], [1, c]])
          for (const [k, list] of Object.entries(jump)) tone[k] = [...(tone[k] ?? []), ...list.map((c) => [2, c])]
          return { rows: [[...order.map(name), ''], [...marks, ''], [...next]], top: range(0, q + 1), left: ['car', 'km', 'next'], tone }
        }
        const draw = (at, say, more = {}) => ({ at, say, vars: more.vars ?? {}, road: road(rules, { kept: done, ...more.tone }), line: line(more.own, more.jump), cars: { rows: [answer], top: cars.map((_, c) => name(c)), left: ['answer'], tone: { good: (more.good ?? []).map((c) => [0, c]) } } })
        yield draw('sort', `Looked for: the shortest rule at each car. Take the rules by length, ${words(sorted.map((i) => long(rules[i])))}. The first one that reaches a car gives its final answer.`)
        yield draw('open', `The cars stand in line by their marks. In \`next\` every place points at itself, so all are open. Place ${q} behind the last car means that nobody is left.`, { jump: { now: range(0, q + 1) } })
        for (const r of sorted) {
          const [from, to] = rules[r], start = marks.findIndex((x) => x >= from), low = start < 0 ? q : start
          let i = find(low)
          const over = range(low, i), intro = `Rule ${span(rules[r])}, ${long(rules[r])} km. `
          if (i === q || marks[i] > to) {
            yield draw('search', `${intro}${low === q ? 'All cars stand before it.' : `The first car from ${from} on is at place ${low}${over.length ? `, served already. \`next\` leads ${i === q ? 'behind the last car' : `to place ${i}`}` : ''}${i === q ? '.' : `, and that is mark ${marks[i]}, outside.`}`} Nobody to serve.`, { tone: { now: [r] }, own: over.length ? { pair: over } : {}, jump: { now: [low] } })
            done.push(r)
            continue
          }
          let first = true
          while (i < q && marks[i] <= to) {
            const c = order[i], at = i
            answer[c] = long(rules[r])
            next[i] = i + 1
            yield draw(first ? ['search', 'serve'] : 'serve', `${first ? `${intro}The first car from ${from} on is at place ${low}${over.length ? `, served already, so \`next\` leads to place ${at}` : ''}. ` : 'The next open car is still inside. '}Car ${name(c)} at mark ${marks[at]} gets ${long(rules[r])} and is done.`, { vars: { i: at }, tone: { now: [r] }, own: { now: [at], ...(over.length && first ? { pair: over } : {}) }, jump: { now: [at] }, good: [c] })
            served.push(at)
            const was = i + 1
            i = find(was)
            first = false
            if (i === q || marks[i] > to) {
              const skipped = range(was, i)
              yield draw('skip', `${skipped.length ? `Place ${was} is served already. \`next\` skips ${skipped.length === 1 ? 'it' : `${skipped.length} cars`} and leads ${i === q ? 'behind the last car' : `to place ${i}`}. ` : ''}${i === q ? 'No car is left on the right.' : `The car at place ${i} stands at ${marks[i]}, outside this rule.`} Go on with the next rule.`, { vars: { i }, tone: { now: [r] }, own: skipped.length ? { pair: skipped } : {}, jump: { now: [was] } })
            }
          }
          done.push(r)
        }
        const open = answer.filter((x) => x === null).length
        cars.forEach((_, c) => { answer[c] ??= -1 })
        yield draw('end', `${open ? `No rule has reached ${open === 1 ? 'one car' : `${open} cars`}, so the -1 from the beginning stays there. ` : ''}${open === cars.length ? '' : `${open ? 'All others' : 'All cars'} got their answer once, and it was never changed.`}`.trim(), { good: range(0, cars.length) })
        return answer
      },
      code: {
        python: `
from bisect import bisect_left

def shortest_rule(rules, cars):
    order = sorted(range(len(cars)), key=lambda q: cars[q])   #@ sort
    marks = [cars[q] for q in order]
    next_open = list(range(len(cars) + 1))      #@ open
    answer = [-1] * len(cars)

    def find(i):
        while next_open[i] != i:
            next_open[i] = next_open[next_open[i]]
            i = next_open[i]
        return i

    for start, end in sorted(rules, key=lambda r: r[1] - r[0]):   #@ sort
        i = find(bisect_left(marks, start))      #@ search
        while i < len(marks) and marks[i] <= end:
            answer[order[i]] = end - start       #@ serve
            next_open[i] = i + 1                 #@ serve
            i = find(i + 1)                      #@ skip
    return answer                                #@ end
`,
        js: `
function shortestRule(rules, cars) {
  const order = cars.map((_, q) => q);
  order.sort((a, b) => cars[a] - cars[b]);       //@ sort
  const marks = order.map((q) => cars[q]), count = cars.length;
  const next = Array.from({ length: count + 1 }, (_, i) => i);   //@ open
  const answer = Array(count).fill(-1);

  function find(i) {
    while (next[i] !== i) {
      next[i] = next[next[i]];
      i = next[i];
    }
    return i;
  }

  const sorted = [...rules].sort((a, b) => a[1] - a[0] - (b[1] - b[0]));   //@ sort
  for (const [from, to] of sorted) {
    let low = 0, high = count;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (marks[middle] < from) low = middle + 1;
      else high = middle;
    }
    let i = find(low);                           //@ search
    while (i < count && marks[i] <= to) {
      answer[order[i]] = to - from;              //@ serve
      next[i] = i + 1;                           //@ serve
      i = find(i + 1);                           //@ skip
    }
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] next;

  static int[] shortestRule(int[][] rules, int[] cars) {
    int count = cars.length;
    Integer[] order = new Integer[count];
    for (int q = 0; q < count; q++) order[q] = q;
    Arrays.sort(order, Comparator.comparingInt(q -> cars[q]));   //@ sort
    int[] answer = new int[count];
    Arrays.fill(answer, -1);
    next = new int[count + 1];
    for (int i = 0; i <= count; i++) next[i] = i;//@ open

    int[][] sorted = rules.clone();
    Arrays.sort(sorted, Comparator.comparingInt(r -> r[1] - r[0]));   //@ sort
    for (int[] r : sorted) {
      int low = 0, high = count;
      while (low < high) {
        int middle = (low + high) / 2;
        if (cars[order[middle]] < r[0]) low = middle + 1;
        else high = middle;
      }
      int i = find(low);                         //@ search
      while (i < count && cars[order[i]] <= r[1]) {
        answer[order[i]] = r[1] - r[0];          //@ serve
        next[i] = i + 1;                         //@ serve
        i = find(i + 1);                         //@ skip
      }
    }
    return answer;                               //@ end
  }

  static int find(int i) {
    while (next[i] != i) {
      next[i] = next[next[i]];
      i = next[i];
    }
    return i;
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> shortestRule(vector<vector<int>> rules, const vector<int>& cars) {
  int count = cars.size();
  vector<int> order(count), marks, answer(count, -1), next(count + 1);
  iota(order.begin(), order.end(), 0);
  iota(next.begin(), next.end(), 0);             //@ open
  sort(order.begin(), order.end(), [&](int a, int b) { return cars[a] < cars[b]; });   //@ sort
  for (int q : order) marks.push_back(cars[q]);
  auto find = [&](int i) {
    while (next[i] != i) {
      next[i] = next[next[i]];
      i = next[i];
    }
    return i;
  };

  sort(rules.begin(), rules.end(), [](const vector<int>& a, const vector<int>& b) {
    return a[1] - a[0] < b[1] - b[0];            //@ sort
  });
  for (const vector<int>& r : rules) {
    int low = lower_bound(marks.begin(), marks.end(), r[0]) - marks.begin();
    int i = find(low);                           //@ search
    while (i < count && marks[i] <= r[1]) {
      answer[order[i]] = r[1] - r[0];            //@ serve
      next[i] = i + 1;                           //@ serve
      i = find(i + 1);                           //@ skip
    }
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the rule that began last',
      js: `
function shortestRule(rules, cars) {
  return cars.map((km) => {
    let start = -1, best = -1;
    for (const [from, to] of rules) if (from <= km && km <= to && (from > start || (from === start && to - from < best))) { start = from; best = to - from; }
    return best;
  });
}
`,
    },
    {
      name: 'Forgets to throw out rules that have ended',
      js: `
function shortestRule(rules, cars) {
  return cars.map((km) => {
    let best = -1;
    for (const [from, to] of rules) if (from <= km && (best < 0 || to - from < best)) best = to - from;
    return best;
  });
}
`,
    },
    {
      name: 'Lets a rule end just before its last mark',
      js: `
function shortestRule(rules, cars) {
  return cars.map((km) => {
    let best = -1;
    for (const [from, to] of rules) if (from <= km && km < to && (best < 0 || to - from < best)) best = to - from;
    return best;
  });
}
`,
    },
    {
      name: 'Returns the answers in the order of the marks',
      js: `
function shortestRule(rules, cars) {
  return [...cars].sort((a, b) => a - b).map((km) => {
    let best = -1;
    for (const [from, to] of rules) if (from <= km && km <= to && (best < 0 || to - from < best)) best = to - from;
    return best;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the newest rule', text: 'If all rules lay inside each other like boxes, the one that began last would be the shortest. But rules may overlap in any way, and an older one can be shorter.', wrong: 'Takes the rule that began last', shows: { rules: [[1, 4], [3, 9]], cars: [3] } },
    { title: 'Reading the top without a second look', text: 'The heap does not notice when a rule ends. Before you read the top, ask whether it still holds, and throw it out if not. Several of them in a row can have ended.', wrong: 'Forgets to throw out rules that have ended', shows: { rules: [[1, 2], [0, 9]], cars: [5] } },
    { title: 'Closing a rule too early', text: 'A rule holds at its last mark. So it leaves the heap when its end is smaller than the mark of the car, not when both are equal.', wrong: 'Lets a rule end just before its last mark', shows: { rules: [[2, 6]], cars: [6] } },
    { title: 'Giving the answers in the order of the drive', text: 'The cars are served from left to right. Sort their numbers and not only their marks, so that each answer finds its place in the list.', wrong: 'Returns the answers in the order of the marks', shows: { rules: [[2, 6]], cars: [4, 1] } },
    { title: 'Opening the rules after the look at the top', text: 'For each car first put in the rules that have begun, then clear the top, then read it. In another order a rule that begins exactly at the car is missed.' },
  ],
  questions: [
    { q: 'Why may ended rules stay in the heap?', a: 'Because only the top is read. An ended rule below the top is at least as long as the top, so it hides nothing. If it ever comes to the top, it is thrown out then. Taking it out of the middle at once would need extra notes about where each rule lies.' },
    { q: 'Which of the two fast ways should I choose?', a: 'Both sort rules and cars and then take about the same time. The heap is the better known one and works from left to right. The other one needs no heap, and it shows a useful idea: if the best comes first, every place is settled once.' },
    { q: 'How do I return the rule instead of its length?', a: 'Keep the number of the rule next to its length, in the heap or in the sorted list. Decide beforehand what happens if two rules are equally long, for example that the smaller number wins, and sort by both.' },
    { q: 'What if the cars come one at a time?', a: 'The answer changes only where a rule begins and right after one ends, so there are at most 2n places. Drive along the road once, write down the answer for each piece between them, and find the piece of a new car by binary search.' },
    { q: 'What if the longest rule should count?', a: 'Turn the order around: a heap with the longest on top, or the longest rule first. Everything else stays as it is.' },
  ],
  related: ['best-thing-for-each-budget', 'merge-overlapping-intervals'],
}
