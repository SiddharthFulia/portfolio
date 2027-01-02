const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const roads = (n) => `${n} ${n === 1 ? 'road' : 'roads'}`
function valley(road) {
  const kids = road.map(() => []), links = road.map(() => [])
  road.forEach((p, i) => { if (i) { kids[p]?.push(i); links[i].push(p); links[p]?.push(i) } })
  const rings = (v, gone = []) => { const far = road.map(() => -1), order = [v]; far[v] = 0; for (const u of order) for (const w of links[u]) if (far[w] < 0 && !gone[w]) { far[w] = far[u] + 1; order.push(w) } return { far, order } }
  return { kids, links, rings, tree: (tone = {}, notes) => ({ cells: range(0, road.length), kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}
// The middle of the part in which `start` lies: nothing that is left without it is larger than half
function middleOf({ links, rings }, start, gone) {
  const { order } = rings(start, gone), size = [], from = []
  for (const v of order) for (const w of links[v]) if (!gone[w] && w !== from[v]) from[w] = v
  for (let i = order.length - 1; i >= 0; i--) {
    const v = order[i]
    size[v] = (size[v] ?? 0) + 1
    if (2 * size[v] >= order.length) return { middle: v, part: order }
    size[from[v]] = (size[from[v]] ?? 0) + size[v]
  }
  return { middle: start, part: order }
}
// What village 0 hears in a row in which every new bookcase is nearer to it than the one before
const lastOneWins = ({ events }) => { let near = -1; return events.flatMap(([kind, v]) => { if (kind) near = v; return kind ? [] : [near] }) }
const places = (r, n, on, events) => ({ road: range(0, n).map((i) => (i ? on(i) : -1)), events })

export default {
  rank: 14031,
  title: 'Nearest marked place while marks change',
  known: ['centroid decomposition'],
  also: ['centroid tree', 'closest red node', 'nearest marked vertex with updates', 'xenia and tree'],
  level: 'very hard',
  sections: ['design', 'offline-methods'],
  parts: { 'tree-techniques': 'changing-trees' },
  tags: ['tree', 'centroids', 'divide and conquer', 'breadth-first search'],
  topics: ['trees', 'divide-conquer'],
  about: 'One village after another gets a public bookcase. In between people ask how far it is from their village to the nearest one.',

  task: [
    'The villages of a valley are numbered from 0. From every other village `i` a road leads to village `road[i]`, which has a smaller number. For village 0 the list says -1. There are no other roads, so there is only one way from each village to each other one.',
    'Here and there a public bookcase is put up, where everybody may take books and leave some. `events` tells in order what happens. `[1, v]` means: from now on a bookcase stands in village `v`. `[0, v]` is a question: how many roads are there from village `v` to the nearest bookcase?',
    'Return the answers to all questions in their order. If a bookcase stands in the village itself, the answer is 0. As long as there is none in the whole valley, it is -1. A bookcase is never taken away, and a second one in the same village changes nothing.',
  ],
  call: {
    name: 'nearestBookcase',
    takes: {
      road: { type: 'int[]', label: 'Road to village', min: -1, max: 49998, least: 1, upTo: 50000, most: 9 },
      events: { type: 'int[][]', label: 'Events: 1 or 0, and the village', min: 0, max: 49999, least: 1, upTo: 50000, most: 7 },
    },
    gives: 'int[]',
    valid({ road, events }) {
      const n = road.length
      if (road[0] !== -1) return 'Village 0 has no road of its own, so its entry is -1.'
      const odd = road.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `The road from village ${odd} has to lead to one with a smaller number, 0 to ${odd - 1}.`
      if (events.some((e) => e.length !== 2)) return 'Each event needs two numbers: 1 or 0, and the village.'
      if (events.some((e) => e[0] > 1)) return 'Events: 1 is a new bookcase, 0 is a question.'
      return events.some((e) => e[1] >= n) ? `Events: the last village is number ${n - 1}.` : undefined
    },
  },
  examples: [
    { in: { road: [-1, 0, 1, 2, 2, 0, 5, 5], events: [[0, 4], [1, 3], [0, 6], [1, 7], [0, 0], [0, 3]] }, out: [-1, 5, 2, 0], why: 'At the first question there is no bookcase yet. Then one stands in village 3, and from 6 it is 5 roads: over 5, 0, 1 and 2. After the one in village 7, it is only 2 roads from village 0. Village 3 still has its own.' },
    { in: { road: [-1, 0, 1, 2, 3], events: [[1, 4], [0, 1], [1, 0], [0, 1], [0, 2], [0, 3]] }, out: [3, 1, 2, 1], why: 'Five villages in a row. At first the only bookcase is at the end. With the second one in village 0 the two in front are nearer to that, village 2 has 2 roads to both, and village 3 stays with the old one.' },
  ],
  limits: [
    { is: '1 to 50,000 villages', so: 'In one long row with the only bookcase at the far end, a search from village to village passes nearly all of them.' },
    { is: '1 to 50,000 events', so: 'So thousands of such searches can come, more than a billion steps in all.' },
  ],
  hints: [
    'Suppose there is one village that lies on all ways you care about. What would you have to remember there, and how would a new bookcase and a question use it?',
    'Take away one village, so that the valley falls into parts. Every way between two parts goes through this village. For ways within one part, do the same again there. Which village do you take so that this ends soon?',
    'With the middle village of each part, every village belongs to at most 16 parts. Write down for each village these middles and the real distance to each. How many numbers does a new bookcase touch then, and how many does a question read?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the valley, each line is a road' }, answers: { type: 'row', label: 'answers' } },
    *steps({ road }) {
      const { tree } = valley(road)
      yield { say: 'Eight villages and their roads. First question: from village 4. No bookcase stands anywhere, so the answer is -1.', tree: tree({ now: [4] }), answers: { cells: [-1] } }
      yield { say: 'A bookcase is put up in village 3.', tree: tree({ good: [3] }) }
      yield { say: 'Question from village 6: the way goes over 5, 0, 1 and 2 to village 3. That makes 5 roads.', tree: tree({ now: [6], pair: [5, 0, 1, 2], good: [3] }), answers: { cells: [-1, 5], tone: { now: [1] } } }
      yield { say: 'Village 7 gets one too. Answers that were given before stay as they are.', tree: tree({ good: [3, 7] }) }
      yield { say: 'Question from 0: to village 3 it is 3 roads, to village 7 only 2. The nearest one counts.', tree: tree({ now: [0], pair: [5], good: [7], kept: [3] }), answers: { cells: [-1, 5, 2], tone: { now: [2] } } }
      yield { say: 'Question from 3: a bookcase stands right there, so it is 0. Return -1, 5, 2 and 0.', tree: tree({ good: [3], kept: [7] }), answers: { cells: [-1, 5, 2, 0], tone: { good: [0, 1, 2, 3] } } }
    },
  },
  hidden: [
    { name: 'A single village', in: { road: [-1], events: [[0, 0], [1, 0], [0, 0]] }, breaks: 'Giving 0 when nothing has been put up. Without a bookcase the answer is -1, also for the only village.', catches: ['Says 0 as long as there is no bookcase'] },
    { name: 'Nothing but a question', in: { road: [-1, 0], events: [[0, 1]] }, breaks: 'Handing out the large number that stands for “none yet”. Without any bookcase the answer is -1.', catches: ['Says 0 as long as there is no bookcase'] },
    { name: 'The new one is farther away', in: { road: [-1, 0, 1, 2, 3, 4], events: [[1, 2], [1, 5], [0, 1], [0, 4]] }, breaks: 'Remembering only the last bookcase. From village 1 the older one is nearer.', catches: ['Asks only for the last bookcase'] },
    { name: 'The new one is nearer', in: { road: [-1, 0, 0, 2, 3], events: [[1, 1], [0, 4], [1, 2], [0, 4], [0, 1]] }, breaks: 'Keeping the first bookcase as the answer. After the second event village 4 has one nearer.', catches: ['Asks only for the first bookcase'] },
    { name: 'On another branch', in: { road: [-1, 0, 0, 0], events: [[1, 3], [0, 1], [0, 2]] }, breaks: 'Looking only on the way to village 0 and beyond the own village. The bookcase stands on a side branch.', catches: ['Looks only towards village 0 and beyond'] },
    { name: 'Same height, far apart', in: { road: [-1, 0, 0, 1, 2], events: [[1, 3], [0, 4], [0, 2]] }, breaks: 'Subtracting the distances to village 0. They are the same for 3 and 4, but 4 roads lie between them.', catches: ['Subtracts the distances to village 0'] },
    { name: 'Nine in a row', in: { road: [-1, 0, 1, 2, 3, 4, 5, 6, 7], events: [[1, 8], [0, 0], [0, 5], [1, 1], [0, 4]] }, breaks: 'Counting the steps in the tree of middles instead of the roads. One step there can be several roads.', catches: ['Counts steps from middle to middle'] },
    { name: 'Three hundred by chance', size: 300, make: (r, n) => places(r, n, (i) => r.int(Math.max(0, i - 4), i - 1), range(0, n).map(() => [r.chance(0.1) ? 1 : 0, r.int(0, n - 1)])), breaks: 'A distance that belongs to another middle, or a middle that is left out on the way up.', catches: ['Counts steps from middle to middle', 'Looks only towards village 0 and beyond', 'Asks only for the last bookcase'] },
    { name: 'Largest size, one long row', size: 50000, make: (r, n) => places(r, n, (i) => i - 1, range(0, n).map((i) => (i ? [0, r.int(n >> 1, n - 1)] : [1, 0]))), want: ({ events }) => events.slice(1).map(([, v]) => v), breaks: 'Searching village by village. The only bookcase stands at the beginning, and every question comes from the far half.', catches: ['ring-by-ring'] },
    { name: 'Largest size, a row with a bush', size: 50000, make: (r, n) => places(r, n, (i) => Math.min(i - 1, n >> 1), range(0, n).map((i) => (i ? [0, r.int((n >> 1) + 1, n - 1)] : [1, 0]))), want: ({ road, events }) => events.slice(1).map(([, v]) => road[v] + 1), breaks: 'Going through the whole bush for every question, and then down the long row as well.', catches: ['ring-by-ring'] },
    { name: 'Largest size, all around one', size: 50000, make: (r, n) => places(r, n, () => 0, range(0, n).map((i) => [i % 10 ? 0 : 1, r.int(1, n - 1)])), breaks: 'Looking at all villages around the one in the middle for each question. Or cutting at one that is not the middle: the parts stay large.', catches: ['ring-by-ring'] },
    { name: 'Largest size, nearer step by step', size: 50000, make: (r, n) => places(r, n, (i) => i - 1, range(0, n).map((i) => (i % 500 === 499 || i === n - 1 ? [0, 0] : [1, n - 1 - i]))), want: lastOneWins, breaks: 'Correcting the distance of every village after each new bookcase. Here each one is nearer for all villages before it.' },
    { name: 'Largest size, by chance', size: 50000, make: (r, n) => places(r, n, (i) => r.int(Math.max(0, i - 50), i - 1), range(0, n).map(() => [r.chance(0.5) ? 1 : 0, r.int(0, n - 1)])), breaks: 'Comparing each question with all bookcases that are there. In the end there are about 20,000.', catches: ['Counts steps from middle to middle'] },
  ],
  random(r, n = r.int(1, 9)) {
    const near = r.chance(0.5), share = r.pick([0.2, 0.5])
    return places(r, n, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1), range(0, n > 9 ? n : r.int(2, 7)).map(() => [r.chance(share) ? 1 : 0, r.int(0, n - 1)]))
  },
  worst: (n) => ({ road: range(-1, n - 1), events: range(0, n).map((i) => (i ? [0, n - 1 - (i % 3)] : [1, 0])) }),

  approaches: [
    {
      id: 'ring-by-ring',
      name: 'Search ring by ring for each question',
      time: 'O(n · q)', space: 'O(n)', growth: false,
      cost: 'q is the number of questions. With many bookcases each search ends soon. With a single one at the end of 50,000 villages in a row, 50,000 questions take about 2 billion steps.',
      idea: [
        'Mark the villages with a bookcase. For a question begin at the village that asks and look at it first, then at all neighbours, then at their neighbours. Each ring is one road farther away.',
        'The first ring with a marked village gives the answer. If no ring is left, there is no bookcase at all.',
      ],
      right: 'The rings come in the order of their distance, and each village is in exactly one of them. So when the first marked one turns up, all nearer villages have been looked at, and none of them had a bookcase.',
      use: 'For few questions, or when there are so many bookcases that one is always near.',
      views: { tree: { type: 'tree', label: 'the valley, green: bookcase' }, answers: { type: 'row', label: 'answers' } },
      *steps({ road, events }) {
        const { links, tree } = valley(road), cases = new Set(), answers = []
        yield { at: 'begin', say: 'No village has a bookcase yet.', vars: {}, tree: tree(), answers: { cells: [] } }
        for (const [kind, v] of events) {
          if (kind) { cases.add(v); yield { at: 'put', say: `A bookcase is put up in village ${v}. Nothing else has to be done.`, vars: { v }, tree: tree({ good: [...cases] }) }; continue }
          const seen = new Set([v])
          let ring = [v], steps = 0
          while (ring.length && !ring.some((u) => cases.has(u))) {
            const old = ring
            ring = []
            for (const u of old) for (const w of links[u]) if (!seen.has(w)) { seen.add(w); ring.push(w) }
            steps++
            if (ring.length) yield { at: 'ring', say: `Question from ${v}: nothing ${steps === 1 ? 'there' : `after ${roads(steps - 1)}`}. ${ring.length === 1 ? 'One village is' : `${ring.length} villages are`} ${roads(steps)} away: ${said(ring)}.`, vars: { v, steps }, tree: tree({ now: ring, gone: [...seen].filter((u) => !ring.includes(u)), good: [...cases].filter((u) => !ring.includes(u)) }) }
          }
          const found = ring.filter((u) => cases.has(u))
          answers.push(ring.length ? steps : -1)
          yield { at: ring.length ? 'found' : 'none', say: ring.length ? `There is a bookcase in ${said(found)}, so the answer is ${steps}.` : `All villages were searched and none has one. The answer is -1.`, vars: { v }, tree: tree({ good: found, pair: [v].filter((u) => !found.includes(u)), kept: [...cases].filter((u) => !found.includes(u)) }), answers: { cells: [...answers], tone: { now: [answers.length - 1] } } }
        }
        yield { at: 'end', say: 'All events are done.', vars: {}, tree: tree({ good: [...cases] }), answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def nearest_bookcase(road, events):
    links = [[] for _ in road]
    for v in range(1, len(road)):
        links[v].append(road[v])
        links[road[v]].append(v)
    has = [False] * len(road)                     #@ begin
    seen = [-1] * len(road)
    answers = []
    for number, (kind, v) in enumerate(events):
        if kind == 1:
            has[v] = True                         #@ put
            continue
        ring, steps, found = [v], 0, -1
        seen[v] = number
        while ring and found < 0:
            further = []
            for u in ring:
                if has[u]:
                    found = steps                 #@ found
                for w in links[u]:
                    if seen[w] != number:
                        seen[w] = number
                        further.append(w)
            ring = further                        #@ ring
            steps += 1                            #@ ring
        answers.append(found)                     #@ found none
    return answers                                #@ end
`,
        js: `
function nearestBookcase(road, events) {
  const links = road.map(() => []);
  for (let v = 1; v < road.length; v++) {
    links[v].push(road[v]);
    links[road[v]].push(v);
  }
  const has = road.map(() => false);              //@ begin
  const seen = road.map(() => -1);
  const answers = [];
  events.forEach(([kind, v], number) => {
    if (kind === 1) {
      has[v] = true;                              //@ put
      return;
    }
    let ring = [v], steps = 0, found = -1;
    seen[v] = number;
    while (ring.length > 0 && found < 0) {
      const further = [];
      for (const u of ring) {
        if (has[u]) found = steps;                //@ found
        for (const w of links[u]) {
          if (seen[w] === number) continue;
          seen[w] = number;
          further.push(w);
        }
      }
      ring = further;                             //@ ring
      steps++;                                    //@ ring
    }
    answers.push(found);                          //@ found none
  });
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nearestBookcase(int[] road, int[][] events) {
    int n = road.length;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int v = 1; v < n; v++) {
      links.get(v).add(road[v]);
      links.get(road[v]).add(v);
    }
    boolean[] has = new boolean[n];               //@ begin
    int[] seen = new int[n], order = new int[n];
    Arrays.fill(seen, -1);
    List<Integer> answers = new ArrayList<>();
    for (int number = 0; number < events.length; number++) {
      int v = events[number][1];
      if (events[number][0] == 1) {
        has[v] = true;                            //@ put
        continue;
      }
      int begin = 0, end = 1, steps = 0, found = -1;
      order[0] = v;
      seen[v] = number;
      while (begin < end && found < 0) {
        int last = end;
        for (int i = begin; i < last; i++) {
          if (has[order[i]]) found = steps;       //@ found
          for (int w : links.get(order[i])) {
            if (seen[w] == number) continue;
            seen[w] = number;
            order[end++] = w;
          }
        }
        begin = last;                             //@ ring
        steps++;                                  //@ ring
      }
      answers.add(found);                         //@ found none
    }
    return answers.stream().mapToInt(x -> x).toArray(); //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nearestBookcase(const vector<int>& road, const vector<vector<int>>& events) {
  int n = road.size();
  vector<vector<int>> links(n);
  for (int v = 1; v < n; v++) {
    links[v].push_back(road[v]);
    links[road[v]].push_back(v);
  }
  vector<char> has(n, 0);                         //@ begin
  vector<int> seen(n, -1), answers, ring, further;
  for (int number = 0; number < (int)events.size(); number++) {
    int v = events[number][1];
    if (events[number][0] == 1) {
      has[v] = 1;                                 //@ put
      continue;
    }
    int steps = 0, found = -1;
    ring = {v};
    seen[v] = number;
    while (!ring.empty() && found < 0) {
      further.clear();
      for (int u : ring) {
        if (has[u]) found = steps;                //@ found
        for (int w : links[u]) {
          if (seen[w] == number) continue;
          seen[w] = number;
          further.push_back(w);
        }
      }
      ring.swap(further);                         //@ ring
      steps++;                                    //@ ring
    }
    answers.push_back(found);                     //@ found none
  }
  return answers;                                 //@ end
}
`,
      },
    },
    {
      id: 'ladder-of-middles',
      name: 'Cut the valley at its middle again and again',
      time: 'O((n + q) log n)', space: 'O(n log n)',
      cost: 'Each cut at least halves the parts, so every village belongs to at most 16 of them. A bookcase and a question touch 16 numbers each, whatever the valley looks like. For 50,000 events that is under a million steps.',
      idea: [
        'Every part of the valley has a middle village: without it no piece is larger than half of the part. Take the middle of the whole valley, then the middle of each piece, and so on until only single villages are left. Each village now has a short ladder: the middle of every part it ever belonged to. Note them together with the real distances.',
        'Each middle remembers one number, the distance to its nearest bookcase so far. A new bookcase goes up its ladder and tells each middle how far it is from there.',
        'A question goes up its own ladder and adds two numbers at every rung: the way to this middle, and the way from there to the nearest bookcase. The smallest sum is the answer.',
      ],
      right: 'Take the village that asks and the nearest bookcase. At the first cut that separates them, or takes one of them as the middle, the middle lies on the way between the two. It is on both ladders, and there the sum is exactly the right distance. At all other middles the sum is the length of a walk with a detour, so it can only be larger.',
      use: 'For distances in a tree that does not change, while the things you ask for do. The same ladder counts all nodes within a distance, or adds up the distances to all marks.',
      views: { tree: { type: 'tree', label: 'the valley' }, ladder: { type: 'tree', label: 'middles, below: nearest bookcase' }, answers: { type: 'row', label: 'answers' } },
      *steps({ road, events }) {
        const map = valley(road), { tree, rings } = map, n = road.length, gone = road.map(() => false), up = road.map(() => -1), far = road.map(() => []), rows = road.map(() => [])
        const cells = [], kids = [], nearest = road.map(() => Infinity), answers = [], parts = [[0, -1]]
        const draw = (tone = {}) => ({ cells: [...cells], kids: kids.map((k) => [...k]), root: 0, notes: cells.map((v) => (nearest[v] === Infinity ? '-' : String(nearest[v]))), tone: Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, l.map((v) => cells.indexOf(v))])) })
        let alone = []
        while (parts.length) {
          const [start, above] = parts.pop(), { middle, part } = middleOf(map, start, gone), { far: dist, order } = rings(middle, gone)
          for (const v of order) { rows[v].push(middle); far[v].push(dist[v]) }
          up[middle] = above
          cells.push(middle); kids.push([])
          if (above >= 0) kids[cells.indexOf(above)].push(cells.length - 1)
          gone[middle] = true
          for (const w of map.links[middle]) if (!gone[w]) parts.push([w, middle])
          if (part.length === 1 && n > 1) { alone.push(middle); if (parts.length && [parts.at(-1)].every(([s]) => map.links[s].every((w) => gone[w]))) continue }
          const sizes = map.links[middle].filter((w) => !gone[w]).map((w) => rings(w, gone).order.length)
          const ones = alone
          alone = []
          yield { at: 'cut', say: ones.length ? `${said(ones)} ${ones.length === 1 ? 'is' : 'are'} alone now, each ${ones.length === 1 ? 'its' : 'one its'} own middle.` : sizes.length ? `${part.length === n ? 'The valley' : `The part with ${said([...part].sort((a, b) => a - b))}`} has its middle at ${middle}. Without it there ${sizes.length === 1 ? 'is 1 piece' : `are ${sizes.length} pieces`}, the largest with ${sizes.reduce((a, b) => Math.max(a, b))} of ${part.length}.` : `Village ${middle} is the whole valley and its own middle.`, vars: {}, tree: tree({ [ones.length ? 'kept' : 'now']: ones.length ? ones : [middle], pair: ones.length ? [] : part.filter((v) => v !== middle), gone: range(0, n).filter((v) => gone[v] && v !== middle && !ones.includes(v)) }), ladder: draw({ now: ones.length ? ones : [middle] }), answers: { cells: [] } }
        }
        for (const [kind, v] of events) {
          const sums = rows[v].map((m, i) => far[v][i] + nearest[m])
          if (kind) {
            const old = rows[v].map((m) => nearest[m]), better = rows[v].filter((m, i) => far[v][i] < old[i])
            rows[v].forEach((m, i) => { nearest[m] = Math.min(nearest[m], far[v][i]) })
            yield { at: 'put', say: `New bookcase in ${v}. Its ladder: ${rows[v].map((m, i) => `${m} is ${far[v][i]} away`).join(', ')}. ${better.length === rows[v].length ? 'Each of them notes this.' : better.length ? `Only for ${said(better)} that is less than before.` : 'None of them gets nearer.'}`, vars: { v }, tree: tree({ good: range(0, n).filter((u) => !nearest[u]), pair: rows[v].filter((u) => nearest[u]) }), ladder: draw({ now: rows[v] }) }
            continue
          }
          const best = sums.reduce((a, b) => Math.min(a, b))
          answers.push(best === Infinity ? -1 : best)
          const at = rows[v].filter((m, i) => sums[i] === best && best !== Infinity)
          yield { at: ['ask', 'answer'], say: best === Infinity ? `Question from ${v}. No middle on its ladder knows a bookcase, so the answer is -1.` : `Question from ${v}. ${rows[v].map((m, i) => `Over ${m}: ${nearest[m] === Infinity ? 'none known' : `${far[v][i]} + ${nearest[m]} = ${sums[i]}`}`).join('. ')}. The answer is ${best}.`, vars: { v }, tree: tree({ now: [v].filter((u) => !at.includes(u)), good: at, kept: range(0, n).filter((u) => !nearest[u] && u !== v && !at.includes(u)) }), ladder: draw({ pair: rows[v].filter((m) => !at.includes(m)), good: at }), answers: { cells: [...answers], tone: { now: [answers.length - 1] } } }
        }
        yield { at: 'end', say: 'No event has looked at more than the few middles on its ladder.', vars: {}, tree: tree({ good: range(0, n).filter((u) => !nearest[u]) }), ladder: draw(), answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def nearest_bookcase(road, events):
    n = len(road)
    links = [[] for _ in range(n)]
    for v in range(1, n):
        links[v].append(road[v])
        links[road[v]].append(v)
    ladder = [[] for _ in range(n)]
    far = [[] for _ in range(n)]
    gone = [False] * n
    back, size = [-1] * n, [1] * n
    parts = [0]
    while parts:
        start = parts.pop()
        back[start] = -1
        order = [start]
        for v in order:
            size[v] = 1
            for w in links[v]:
                if w != back[v] and not gone[w]:
                    back[w] = v
                    order.append(w)
        i = len(order) - 1
        while 2 * size[order[i]] < len(order):
            size[back[order[i]]] += size[order[i]]
            i -= 1
        middle = order[i]                         #@ cut
        back[middle] = -1
        ring, steps = [middle], 0
        while ring:
            further = []
            for v in ring:
                ladder[v].append(middle)
                far[v].append(steps)
                for w in links[v]:
                    if w != back[v] and not gone[w]:
                        back[w] = v
                        further.append(w)
            ring = further
            steps += 1
        gone[middle] = True                       #@ cut
        for w in links[middle]:
            if not gone[w]:
                parts.append(w)
    nearest = [n] * n
    answers = []
    for kind, v in events:
        if kind == 1:
            for m, d in zip(ladder[v], far[v]):
                nearest[m] = min(nearest[m], d)   #@ put
        else:
            best = n
            for m, d in zip(ladder[v], far[v]):
                best = min(best, d + nearest[m])  #@ ask
            answers.append(best if best < n else -1)  #@ answer
    return answers                                #@ end
`,
        js: `
function nearestBookcase(road, events) {
  const n = road.length, links = road.map(() => []);
  for (let v = 1; v < n; v++) {
    links[v].push(road[v]);
    links[road[v]].push(v);
  }
  const ladder = road.map(() => []), far = road.map(() => []);
  const gone = road.map(() => false), back = road.map(() => -1), size = road.map(() => 1);
  const parts = [0];
  while (parts.length > 0) {
    const start = parts.pop();
    back[start] = -1;
    const order = [start];
    for (const v of order) {
      size[v] = 1;
      for (const w of links[v]) {
        if (w === back[v] || gone[w]) continue;
        back[w] = v;
        order.push(w);
      }
    }
    let i = order.length - 1;
    while (2 * size[order[i]] < order.length) {
      size[back[order[i]]] += size[order[i]];
      i--;
    }
    const middle = order[i];                      //@ cut
    back[middle] = -1;
    let ring = [middle], steps = 0;
    while (ring.length > 0) {
      const further = [];
      for (const v of ring) {
        ladder[v].push(middle);
        far[v].push(steps);
        for (const w of links[v]) {
          if (w === back[v] || gone[w]) continue;
          back[w] = v;
          further.push(w);
        }
      }
      ring = further;
      steps++;
    }
    gone[middle] = true;                          //@ cut
    for (const w of links[middle]) {
      if (!gone[w]) parts.push(w);
    }
  }
  const nearest = road.map(() => n), answers = [];
  for (const [kind, v] of events) {
    if (kind === 1) {
      ladder[v].forEach((m, j) => {
        nearest[m] = Math.min(nearest[m], far[v][j]); //@ put
      });
    } else {
      let best = n;
      ladder[v].forEach((m, j) => {
        best = Math.min(best, far[v][j] + nearest[m]); //@ ask
      });
      answers.push(best < n ? best : -1);         //@ answer
    }
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nearestBookcase(int[] road, int[][] events) {
    int n = road.length, last = 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int v = 1; v < n; v++) {
      links.get(v).add(road[v]);
      links.get(road[v]).add(v);
    }
    int[][] ladder = new int[17][n], far = new int[17][n];
    int[] rungs = new int[n], back = new int[n], size = new int[n];
    int[] order = new int[n], parts = new int[n];
    boolean[] gone = new boolean[n];
    while (last > 0) {
      int start = parts[--last], end = 1;
      back[start] = -1;
      order[0] = start;
      for (int i = 0; i < end; i++) {
        int v = order[i];
        size[v] = 1;
        for (int w : links.get(v)) {
          if (w == back[v] || gone[w]) continue;
          back[w] = v;
          order[end++] = w;
        }
      }
      int i = end - 1;
      while (2 * size[order[i]] < end) {
        size[back[order[i]]] += size[order[i]];
        i--;
      }
      int middle = order[i];                      //@ cut
      back[middle] = -1;
      order[0] = middle;
      int begin = 0, steps = 0;
      end = 1;
      while (begin < end) {
        int ring = end;
        for (; begin < ring; begin++) {
          int v = order[begin];
          ladder[rungs[v]][v] = middle;
          far[rungs[v]++][v] = steps;
          for (int w : links.get(v)) {
            if (w == back[v] || gone[w]) continue;
            back[w] = v;
            order[end++] = w;
          }
        }
        steps++;
      }
      gone[middle] = true;                        //@ cut
      for (int w : links.get(middle)) {
        if (!gone[w]) parts[last++] = w;
      }
    }
    int[] nearest = new int[n];
    Arrays.fill(nearest, n);
    List<Integer> answers = new ArrayList<>();
    for (int[] event : events) {
      int v = event[1];
      if (event[0] == 1) {
        for (int j = 0; j < rungs[v]; j++) {
          int m = ladder[j][v];
          nearest[m] = Math.min(nearest[m], far[j][v]); //@ put
        }
      } else {
        int best = n;
        for (int j = 0; j < rungs[v]; j++) {
          best = Math.min(best, far[j][v] + nearest[ladder[j][v]]); //@ ask
        }
        answers.add(best < n ? best : -1);        //@ answer
      }
    }
    return answers.stream().mapToInt(x -> x).toArray(); //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> nearestBookcase(const vector<int>& road, const vector<vector<int>>& events) {
  int n = road.size();
  vector<vector<int>> links(n), ladder(n), far(n);
  for (int v = 1; v < n; v++) {
    links[v].push_back(road[v]);
    links[road[v]].push_back(v);
  }
  vector<char> gone(n, 0);
  vector<int> back(n, -1), size(n, 1), parts = {0}, order, ring, further;
  while (!parts.empty()) {
    int start = parts.back();
    parts.pop_back();
    back[start] = -1;
    order = {start};
    for (size_t i = 0; i < order.size(); i++) {
      int v = order[i];
      size[v] = 1;
      for (int w : links[v]) {
        if (w == back[v] || gone[w]) continue;
        back[w] = v;
        order.push_back(w);
      }
    }
    int i = order.size() - 1;
    while (2 * size[order[i]] < (int)order.size()) {
      size[back[order[i]]] += size[order[i]];
      i--;
    }
    int middle = order[i];                        //@ cut
    back[middle] = -1;
    ring = {middle};
    for (int steps = 0; !ring.empty(); steps++) {
      further.clear();
      for (int v : ring) {
        ladder[v].push_back(middle);
        far[v].push_back(steps);
        for (int w : links[v]) {
          if (w == back[v] || gone[w]) continue;
          back[w] = v;
          further.push_back(w);
        }
      }
      ring.swap(further);
    }
    gone[middle] = 1;                             //@ cut
    for (int w : links[middle]) {
      if (!gone[w]) parts.push_back(w);
    }
  }
  vector<int> nearest(n, n), answers;
  for (const vector<int>& event : events) {
    int v = event[1];
    if (event[0] == 1) {
      for (size_t j = 0; j < ladder[v].size(); j++) {
        int m = ladder[v][j];
        nearest[m] = min(nearest[m], far[v][j]);  //@ put
      }
    } else {
      int best = n;
      for (size_t j = 0; j < ladder[v].size(); j++) {
        best = min(best, far[v][j] + nearest[ladder[v][j]]); //@ ask
      }
      answers.push_back(best < n ? best : -1);    //@ answer
    }
  }
  return answers;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Asks only for the last bookcase',
      js: `
function nearestBookcase(road, events) {
  const depth = [0], answers = [];
  for (let v = 1; v < road.length; v++) depth[v] = depth[road[v]] + 1;
  let last = -1;
  for (const [kind, v] of events) {
    if (kind) { last = v; continue; }
    let a = v, b = last, steps = 0;
    while (b >= 0 && a !== b) { if (a > b) a = road[a]; else b = road[b]; steps++; }
    answers.push(last < 0 ? -1 : steps);
  }
  return answers;
}
`,
    },
    {
      name: 'Asks only for the first bookcase',
      js: `
function nearestBookcase(road, events) {
  const answers = [];
  let first = -1;
  for (const [kind, v] of events) {
    if (kind) { if (first < 0) first = v; continue; }
    let a = v, b = first, steps = 0;
    while (b >= 0 && a !== b) { if (a > b) a = road[a]; else b = road[b]; steps++; }
    answers.push(first < 0 ? -1 : steps);
  }
  return answers;
}
`,
    },
    {
      name: 'Says 0 as long as there is no bookcase',
      js: `
function nearestBookcase(road, events) {
  const cases = [], answers = [];
  for (const [kind, v] of events) {
    if (kind) { cases.push(v); continue; }
    let best = Infinity;
    for (const c of cases) {
      let a = v, b = c, steps = 0;
      while (a !== b) { if (a > b) a = road[a]; else b = road[b]; steps++; }
      best = Math.min(best, steps);
    }
    answers.push(best === Infinity ? 0 : best);
  }
  return answers;
}
`,
    },
    {
      name: 'Looks only towards village 0 and beyond',
      js: `
function nearestBookcase(road, events) {
  const up = (v) => { const way = []; for (; v >= 0; v = road[v]) way.push(v); return way; };
  const cases = [], answers = [];
  for (const [kind, v] of events) {
    if (kind) { cases.push(v); continue; }
    let best = Infinity;
    for (const c of cases) {
      const a = up(v).indexOf(c), b = up(c).indexOf(v);
      if (a >= 0) best = Math.min(best, a);
      if (b >= 0) best = Math.min(best, b);
    }
    answers.push(best === Infinity ? -1 : best);
  }
  return answers;
}
`,
    },
    {
      name: 'Subtracts the distances to village 0',
      js: `
function nearestBookcase(road, events) {
  const depth = [0], cases = [], answers = [];
  for (let v = 1; v < road.length; v++) depth[v] = depth[road[v]] + 1;
  for (const [kind, v] of events) {
    if (kind) { cases.push(v); continue; }
    let best = Infinity;
    for (const c of cases) best = Math.min(best, c === v ? 0 : Math.max(1, Math.abs(depth[c] - depth[v])));
    answers.push(best === Infinity ? -1 : best);
  }
  return answers;
}
`,
    },
    {
      name: 'Counts steps from middle to middle',
      js: `
function nearestBookcase(road, events) {
  const n = road.length, links = road.map(() => []);
  for (let v = 1; v < n; v++) { links[v].push(road[v]); links[road[v]].push(v); }
  const up = road.map(() => -1), gone = road.map(() => false), parts = [[0, -1]], size = [], back = [];
  while (parts.length) {
    const [start, above] = parts.pop(), order = [start];
    back[start] = -1;
    for (const v of order) { size[v] = 1; for (const w of links[v]) if (w !== back[v] && !gone[w]) { back[w] = v; order.push(w); } }
    let i = order.length - 1;
    while (2 * size[order[i]] < order.length) { size[back[order[i]]] += size[order[i]]; i--; }
    up[order[i]] = above;
    gone[order[i]] = true;
    for (const w of links[order[i]]) if (!gone[w]) parts.push([w, order[i]]);
  }
  const nearest = road.map(() => Infinity), answers = [];
  for (const [kind, v] of events) {
    let best = Infinity;
    for (let m = v, steps = 0; m >= 0; m = up[m], steps++) {
      if (kind) nearest[m] = Math.min(nearest[m], steps);
      else best = Math.min(best, steps + nearest[m]);
    }
    if (!kind) answers.push(best === Infinity ? -1 : best);
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Measuring on the ladder', text: 'One rung up can be one road or a thousand. The ladder only says which middles to ask. The distances have to come from the real valley, and they are measured while it is cut.', wrong: 'Counts steps from middle to middle', shows: { road: [-1, 0, 1, 2, 3, 4], events: [[1, 5], [0, 0]] } },
    { title: 'Only up and down', text: 'For a village it is natural to look at its branch and at the way to village 0. But the nearest bookcase may stand on a branch beside that way, and then one goes up first and down again.', wrong: 'Looks only towards village 0 and beyond', shows: { road: [-1, 0, 0, 1], events: [[1, 2], [0, 3]] } },
    { title: 'Forgetting that there may be none', text: 'Before the first bookcase every middle holds a number that means “none yet”. Take one that no real distance can reach, such as the number of villages, and turn it into -1 at the end.', wrong: 'Says 0 as long as there is no bookcase', shows: { road: [-1, 0, 0], events: [[0, 1], [1, 2]] } },
    { title: 'Correcting all distances at once', text: 'You can keep for each village how far it is to the nearest bookcase, and let a new one spread as long as it makes a number smaller. A question is quick then. But in a long row, with each bookcase nearer to village 0 than the one before, each of them changes all villages before it. That makes more than a billion changes.' },
    { title: 'Cutting at any village', text: 'If a part is always cut at the village where the walk began, a row loses one village each time. Then the ladder has 50,000 rungs, and nothing is gained. It has to be the middle.' },
  ],
  questions: [
    { q: 'How is the middle of a part found?', a: 'Count for each village how many lie behind it, seen from any start. Going from the outside inwards, the first one with at least half of the part behind it, itself included, is the middle. On its other side is at most half as well.' },
    { q: 'Why are 16 rungs enough?', a: 'The first part has 50,000 villages, each next one at most half of that. After 15 halvings one village is left, and this makes 16 parts at most.' },
    { q: 'Is it bad that two villages on the same side also meet at a middle far away?', a: 'No. The sum there is the length of a walk that goes to the middle and back, so it is longer than the direct way or equal. As the smallest sum counts, it can never spoil the answer.' },
    { q: 'What if bookcases are taken away again?', a: 'Then one number for each middle is not enough, because the second nearest may become the nearest. Each middle needs a heap or a sorted collection with the distances of all its bookcases. That costs another factor of 16.' },
    { q: 'And if all questions come after the last bookcase?', a: 'Then start one search ring by ring from all bookcases at the same time. It gives each village its distance in a single walk.' },
  ],
  related: ['count-pairs-at-distance-k', 'nearest-of-many-starts', 'balance-point-of-a-tree', 'distance-between-many-pairs'],
}
