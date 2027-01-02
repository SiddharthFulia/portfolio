const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const doors = (n) => `${n === 0 ? 'no' : n} ${n === 1 ? 'door' : 'doors'}`
function house(before) {
  const n = before.length, kids = range(0, n).map(() => [])
  for (let v = 1; v < n; v++) kids[before[v]]?.push(v)
  return { n, kids, tree: (tone = {}, notes) => ({ cells: range(0, n), kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}
// All halls that can be reached from one without leaving its temperature, ring by ring
function around(before, warm, start) {
  const { kids } = house(before), far = new Map([[start, 0]]), order = [start]
  for (const v of order) for (const w of [before[v], ...kids[v]]) if (w >= 0 && !far.has(w) && warm[w] === warm[start]) { far.set(w, far.get(v) + 1); order.push(w) }
  return { far, order }
}
const built = (r, n, back, warmth) => { const before = [], warm = []; for (let i = 0; i < n; i++) { before.push(i ? back(i) : -1); warm.push(warmth(i, before[i], warm)) } return { before, warm } }
const HALLS = { type: 'tree', label: 'below each hall: its temperature' }

export default {
  rank: 14016,
  title: 'Longest way with equal values',
  also: ['longest path with the same value in a tree', 'longest univalue path', 'longest monochromatic path in a tree'],
  level: 'medium',
  sections: ['binary-trees'],
  parts: { 'tree-techniques': 'ways-and-weights' },
  tags: ['tree', 'dynamic programming', 'depth-first search'],
  topics: ['trees'],
  about: 'A butterfly flies through the halls of a greenhouse, but only while the temperature stays the same. How far can it get?',

  task: [
    'A greenhouse has halls, numbered from 0. From every other hall `i` a door leads to hall `before[i]`, which has a smaller number. For hall 0, the entrance, the list says -1. There are no other doors. In hall `i` it is `warm[i]` degrees.',
    'A butterfly wants to make a flight through as many doors as possible. It may begin in any hall and fly through each door in both directions, but it never visits a hall twice. And it only goes through a door if it is exactly as warm on the other side.',
    'Return the largest number of doors on such a flight. If no two halls next to each other are equally warm, that is 0.',
  ],
  call: {
    name: 'longestFlight',
    takes: {
      before: { type: 'int[]', label: 'Door to hall', min: -1, max: 99998, least: 1, upTo: 100000, most: 9 },
      warm: { type: 'int[]', label: 'Degrees in each hall', min: 0, max: 50, least: 1, upTo: 100000, most: 9 },
    },
    gives: 'int',
    valid({ before, warm }) {
      if (before[0] !== -1) return 'Hall 0 is the entrance, so its entry is -1.'
      const odd = before.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `The door of hall ${odd} has to lead to one with a smaller number, 0 to ${odd - 1}.`
      return warm.length !== before.length ? `There are ${before.length} halls, so ${before.length} temperatures are needed.` : undefined
    },
  },
  examples: [
    { in: { before: [-1, 0, 1, 1, 2, 1, 0, 6, 7], warm: [20, 24, 24, 24, 24, 21, 20, 20, 24] }, out: 3, why: 'The best flight is 4, 2, 1, 3, always at 24 degrees. It goes through 3 doors and turns in hall 1. Hall 8 has 24 degrees too, but the way there leads through cooler halls.' },
    { in: { before: [-1, 0, 0, 2], warm: [19, 22, 18, 19] }, out: 0, why: 'Behind every door the temperature is another one. That halls 0 and 3 are equally warm is of no use, because 2 lies in between.' },
    { in: { before: [-1, 0, 0, 0], warm: [25, 25, 25, 25] }, out: 2, why: 'From one hall through the entrance to another one. Visiting the third as well would need hall 0 twice.' },
  ],
  limits: [
    { is: '1 to 100,000 halls', so: 'If it is equally warm everywhere, a search from each hall passes all others. That makes 10 billion steps.' },
    { is: '0 to 50 degrees', so: 'There are few temperatures, and large parts of the greenhouse can have the same.' },
  ],
  hints: [
    'Every flight has one hall that is nearest to the entrance. What does the flight look like, seen from there?',
    'So for each hall you need the longest ways that lead away from the entrance and keep its temperature. How do you get them from the halls right behind it?',
    'A hall can join two such ways into one flight. But what may it tell the hall before it, if that one wants to make its own flight longer?',
  ],
  asks: {
    views: { tree: HALLS },
    *steps({ before, warm }) {
      const { tree } = house(before)
      yield { say: 'Nine halls with their temperatures. Each line is a door, and hall 0 is the entrance.', tree: tree({}, warm) }
      yield { say: 'At 20 degrees the butterfly can fly from 0 to 6 and 7. These are 2 doors.', tree: tree({ good: [0, 6, 7] }, warm) }
      yield { say: 'At 24 degrees: from 4 over 2 to 1, and on to 3. These are 3 doors.', tree: tree({ good: [4, 2, 1, 3] }, warm) }
      yield { say: 'In hall 1 the flight turns. That is allowed, as long as no hall comes twice.', tree: tree({ now: [1], good: [4, 2, 3] }, warm) }
      yield { say: 'Hall 8 has 24 degrees as well, but there is no way to it at 24 degrees. Return 3.', tree: tree({ good: [4, 2, 1, 3], bad: [8] }, warm) }
    },
  },
  hidden: [
    { name: 'Only the entrance', in: { before: [-1], warm: [50] }, breaks: 'Counting halls and not doors. In one hall there is no door to fly through.', catches: ['Counts halls and not doors'] },
    { name: 'Up and down again', in: { before: [-1, 0, 0, 1, 2], warm: [7, 7, 7, 7, 7] }, breaks: 'Looking only at ways that lead straight away from the entrance. The best flight turns in hall 0.', catches: ['Only flies straight away from the entrance'] },
    { name: 'Three ways from one hall', in: { before: [-1, 0, 1, 1, 1], warm: [9, 9, 9, 9, 9] }, breaks: 'Handing on both ways of a hall together. Then hall 0 makes a flight that visits hall 1 and comes back to it.', catches: ['Hands on both ways at once'] },
    { name: 'Far from the entrance', in: { before: [-1, 0, 1, 2, 2], warm: [3, 5, 8, 8, 8] }, breaks: 'Looking only at flights through the entrance. Nothing is as warm as hall 0 here.', catches: ['Only looks at flights through the entrance'] },
    { name: 'Another temperature in between', in: { before: [-1, 0, 1, 2, 3], warm: [6, 6, 4, 6, 6] }, breaks: 'Handing on a way through a door with another temperature behind it. Then the halls before and behind hall 2 are joined.', catches: ['Carries a way through other temperatures'] },
    { name: 'The same everywhere, apart', in: { before: [-1, 0, 1, 0, 3], warm: [0, 1, 0, 1, 0] }, breaks: 'Counting how often a temperature occurs. Three halls have 0 degrees, but no door joins two of them.', catches: ['Counts how often a temperature occurs'] },
    { name: 'Five hundred by chance', size: 500, make: (r, n) => built(r, n, (i) => r.int(Math.max(0, i - 5), i - 1), () => r.int(20, 21)), breaks: 'Every one of these slips once more, in a greenhouse with many small patches of two temperatures.', catches: ['Counts halls and not doors', 'Hands on both ways at once', 'Only flies straight away from the entrance', 'Only looks at flights through the entrance', 'Carries a way through other temperatures'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => built(r, n, (i) => i - 1, () => 22), want: ({ before }) => before.length - 1, breaks: 'A function that calls itself from hall to hall, 100,000 calls deep. Or a search from each hall through all others.', catches: ['search-from-each-hall'] },
    { name: 'Largest size, two long wings', size: 100000, make: (r, n) => built(r, n, (i) => Math.max(0, i - 2), () => 18), want: ({ before }) => before.length - 1, breaks: 'Searching anew from each hall. And the longest flight turns at the entrance, from the end of one wing to the end of the other.', catches: ['search-from-each-hall', 'Only flies straight away from the entrance'] },
    { name: 'Largest size, all at the entrance', size: 100000, make: (r, n) => built(r, n, () => 0, () => 30), want: () => 2, breaks: 'Comparing every two ways that meet in a hall. There are 99,999 of them, and only the two longest count.', catches: ['search-from-each-hall', 'Only flies straight away from the entrance'] },
    { name: 'Largest size, patches by chance', size: 100000, make: (r, n) => built(r, n, (i) => r.int(Math.max(0, i - 40), i - 1), (i, p, warm) => (i && r.chance(0.8) ? warm[p] : r.int(0, 50))), breaks: 'A patch that is left too early or joined with the next one.', catches: ['Carries a way through other temperatures'] },
  ],
  random(r, n = r.int(1, 9)) {
    const near = r.chance(0.5), most = r.int(0, 2)
    return built(r, n, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1), () => 20 + r.int(0, most))
  },
  worst: (n) => ({ before: range(-1, n - 1), warm: Array(n).fill(20) }),

  approaches: [
    {
      id: 'search-from-each-hall',
      name: 'Let the butterfly try every hall',
      time: 'O(n²)', space: 'O(n)',
      cost: 'From each hall all halls of the same patch are visited. If it is equally warm in all 100,000 halls, that makes 10 billion visits.',
      idea: [
        'A flight begins somewhere. So try each hall as the beginning.',
        'From there go outwards ring by ring, but only through doors with the same temperature behind them. The number of the last ring that still has a hall is the longest flight from this beginning.',
      ],
      right: 'There is only one way between two halls. So the ring in which a hall is found is the number of doors on the flight to it. All beginnings are tried, and the best one is among them.',
      use: 'For small greenhouses, or when the patches are known to be small.',
      views: { tree: HALLS },
      *steps({ before, warm }) {
        const { n, tree } = house(before)
        let best = 0
        for (let start = 0; start < n; start++) {
          const { far, order } = around(before, warm, start), last = order.at(-1), most = far.get(last), better = most > best
          best = Math.max(best, most)
          yield { at: order.length > 1 ? ['start', 'ring'] : 'start', say: order.length > 1 ? `From ${start} at ${warm[start]} degrees the butterfly reaches ${said(order.slice(1))}. The farthest is ${doors(most)} away${better ? ', the best so far' : ''}.` : `Hall ${start} has ${warm[start]} degrees, and none of its neighbours has the same.`, vars: { start, best }, tree: tree({ now: [start], good: order.slice(1) }, warm) }
        }
        yield { at: 'end', say: `Every hall was the beginning once. The longest flight goes through ${doors(best)}.`, vars: { best }, tree: tree({}, warm) }
        return best
      },
      code: {
        python: `
def longest_flight(before, warm):
    n = len(before)
    links = [[] for _ in range(n)]
    for i in range(1, n):
        links[i].append(before[i])
        links[before[i]].append(i)
    best = 0
    for start in range(n):
        ring = [(start, -1)]                      #@ start
        doors = 0
        while True:
            ring = [(w, v) for v, came in ring for w in links[v]
                    if w != came and warm[w] == warm[start]]
            if not ring:
                break
            doors += 1                            #@ ring
        best = max(best, doors)
    return best                                   #@ end
`,
        js: `
function longestFlight(before, warm) {
  const n = before.length, links = before.map(() => []);
  for (let i = 1; i < n; i++) {
    links[i].push(before[i]);
    links[before[i]].push(i);
  }
  let best = 0;
  for (let start = 0; start < n; start++) {
    const halls = [start], from = [-1], doors = [0]; //@ start
    for (let k = 0; k < halls.length; k++) {
      for (const w of links[halls[k]]) {
        if (w !== from[k] && warm[w] === warm[start]) {
          halls.push(w);                          //@ ring
          from.push(halls[k]);
          doors.push(doors[k] + 1);               //@ ring
        }
      }
    }
    best = Math.max(best, doors[doors.length - 1]);
  }
  return best;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestFlight(int[] before, int[] warm) {
    int n = before.length, best = 0;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int i = 1; i < n; i++) {
      links.get(i).add(before[i]);
      links.get(before[i]).add(i);
    }
    int[] halls = new int[n], from = new int[n], doors = new int[n];
    for (int start = 0; start < n; start++) {
      halls[0] = start;                           //@ start
      from[0] = -1;
      int found = 1;
      for (int k = 0; k < found; k++) {
        for (int w : links.get(halls[k])) {
          if (w != from[k] && warm[w] == warm[start]) {
            halls[found] = w;                     //@ ring
            from[found] = halls[k];
            doors[found++] = doors[k] + 1;        //@ ring
          }
        }
      }
      best = Math.max(best, doors[found - 1]);
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestFlight(const vector<int>& before, const vector<int>& warm) {
  int n = before.size(), best = 0;
  vector<vector<int>> links(n);
  for (int i = 1; i < n; i++) {
    links[i].push_back(before[i]);
    links[before[i]].push_back(i);
  }
  vector<int> halls(n), from(n), doors(n, 0);
  for (int start = 0; start < n; start++) {
    halls[0] = start;                             //@ start
    from[0] = -1;
    int found = 1;
    for (int k = 0; k < found; k++) {
      for (int w : links[halls[k]]) {
        if (w != from[k] && warm[w] == warm[start]) {
          halls[found] = w;                       //@ ring
          from[found] = halls[k];
          doors[found++] = doors[k] + 1;          //@ ring
        }
      }
    }
    best = max(best, doors[found - 1]);
  }
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'hand-on-the-longest-arm',
      name: 'Hand on the longest arm',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each hall is looked at once. It compares one number with the best of the hall before it and hands the number on.',
      idea: [
        'For each hall keep its longest arm: the most doors you can fly through away from the entrance, without a change of temperature.',
        'Go from the last hall to the first. Then the arm of a hall is finished when its turn comes. If the hall before it is equally warm, its arm offers that one a way with one door more.',
        'The hall before it has perhaps got an arm already from another side. Both together are a flight that turns there, so compare the sum with the best. But keep only the longer of the two: a flight that goes on towards the entrance can use just one of them.',
      ],
      right: 'Every flight has one hall nearest to the entrance, and from there it consists of at most two arms that go away from it. When the second one of them is offered, the longest one before it is already there. So the sum of the two longest arms of each hall is compared, and nothing longer exists.',
      use: 'For everything in a tree that may bend once: measure the bend at each node, but hand on only what is straight.',
      views: { tree: HALLS, arm: { type: 'row', label: 'longest arm of each hall' } },
      *steps({ before, warm }) {
        const { n, tree } = house(before), arm = Array(n).fill(0)
        let best = 0
        yield { at: 'begin', say: 'No hall knows an arm yet. Begin with the last hall.', vars: { best }, tree: tree({}, warm), arm: { cells: [...arm] } }
        for (let i = n - 1; i > 0; i--) {
          const p = before[i]
          if (warm[i] !== warm[p]) {
            yield { at: 'look', say: `Hall ${i} has ${warm[i]} degrees, hall ${p} has ${warm[p]}. Nothing is handed on.`, vars: { i, best }, tree: tree({ now: [i], bad: [p] }, warm), arm: { cells: [...arm], tone: { now: [i] } } }
            continue
          }
          const offer = arm[i] + 1, old = arm[p], sum = old + offer, better = sum > best
          best = Math.max(best, sum)
          arm[p] = Math.max(old, offer)
          yield { at: ['join', 'keep'], say: `Hall ${i} offers ${p} an arm of ${offer}. ${old ? `With the ${old} that ${p} has` : 'Without another arm'} that is a flight of ${sum}${better ? ', the best so far' : ''}. Hall ${p} keeps ${arm[p]}.`, vars: { i, offer, best }, tree: tree({ now: [i], good: [p] }, warm), arm: { cells: [...arm], tone: { now: [i], good: [p] } } }
        }
        yield { at: 'end', say: `Hall 0 has nobody to hand on to. The longest flight goes through ${doors(best)}.`, vars: { best }, tree: tree({}, warm), arm: { cells: [...arm] } }
        return best
      },
      code: {
        python: `
def longest_flight(before, warm):
    arm = [0] * len(before)
    best = 0                                      #@ begin
    for i in range(len(before) - 1, 0, -1):
        p = before[i]
        if warm[i] == warm[p]:                    #@ look
            offer = arm[i] + 1
            best = max(best, arm[p] + offer)      #@ join
            arm[p] = max(arm[p], offer)           #@ keep
    return best                                   #@ end
`,
        js: `
function longestFlight(before, warm) {
  const arm = before.map(() => 0);
  let best = 0;                                   //@ begin
  for (let i = before.length - 1; i > 0; i--) {
    const p = before[i];
    if (warm[i] === warm[p]) {                    //@ look
      const offer = arm[i] + 1;
      best = Math.max(best, arm[p] + offer);      //@ join
      arm[p] = Math.max(arm[p], offer);           //@ keep
    }
  }
  return best;                                    //@ end
}
`,
        java: `
class Solution {
  static int longestFlight(int[] before, int[] warm) {
    int[] arm = new int[before.length];
    int best = 0;                                 //@ begin
    for (int i = before.length - 1; i > 0; i--) {
      int p = before[i];
      if (warm[i] == warm[p]) {                   //@ look
        int offer = arm[i] + 1;
        best = Math.max(best, arm[p] + offer);    //@ join
        arm[p] = Math.max(arm[p], offer);         //@ keep
      }
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestFlight(const vector<int>& before, const vector<int>& warm) {
  vector<int> arm(before.size(), 0);
  int best = 0;                                   //@ begin
  for (int i = (int)before.size() - 1; i > 0; i--) {
    int p = before[i];
    if (warm[i] == warm[p]) {                     //@ look
      int offer = arm[i] + 1;
      best = max(best, arm[p] + offer);           //@ join
      arm[p] = max(arm[p], offer);                //@ keep
    }
  }
  return best;                                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Counts how often a temperature occurs', 'if (false)', '', 'Math.max(...warm.reduce((many, t) => { many[t]++; return many; }, Array(51).fill(0))) - 1'],
    ['Hands on both ways at once', 'if (warm[i] === warm[p])', 'arm[p] += offer; best = Math.max(best, arm[p]);', 'best'],
    ['Only flies straight away from the entrance', 'if (warm[i] === warm[p])', 'arm[p] = Math.max(arm[p], offer); best = Math.max(best, arm[p]);', 'best'],
    ['Only looks at flights through the entrance', 'if (warm[i] === warm[p])', 'if (p === 0) best = Math.max(best, arm[p] + offer); arm[p] = Math.max(arm[p], offer);', 'best'],
    ['Carries a way through other temperatures', '', 'const same = warm[i] === warm[p] ? offer : arm[i]; best = Math.max(best, arm[p] + same); arm[p] = Math.max(arm[p], same);', 'best'],
    ['Counts halls and not doors', 'if (warm[i] === warm[p])', 'best = Math.max(best, arm[p] + offer); arm[p] = Math.max(arm[p], offer);', 'best > 0 ? best + 1 : before.length === 1 ? 1 : 0'],
  ].map(([name, check, body, result]) => ({
    name,
    js: `
function longestFlight(before, warm) {
  const arm = before.map(() => 0);
  let best = 0;
  for (let i = before.length - 1; i > 0; i--) {
    const p = before[i], offer = arm[i] + 1;
    ${check} { ${body} }
  }
  return ${result};
}
`,
  })),
  mistakes: [
    { title: 'Handing on both arms', text: 'Two arms make a flight that bends in this hall. If the hall before it made that one longer, the butterfly would have to come through the same hall a second time.', wrong: 'Hands on both ways at once', shows: { before: [-1, 0, 1, 1], warm: [20, 20, 20, 20] } },
    { title: 'Forgetting the bend', text: 'The longest way straight away from the entrance is not the answer. A flight may first go towards the entrance and then away from it again.', wrong: 'Only flies straight away from the entrance', shows: { before: [-1, 0, 0], warm: [23, 23, 23] } },
    { title: 'Joining over a cool hall', text: 'If the temperature changes behind a door, every arm ends there. The hall on the other side begins with 0, whatever lies behind.', wrong: 'Carries a way through other temperatures', shows: { before: [-1, 0, 1, 2], warm: [20, 20, 18, 18] } },
    { title: 'Counting halls', text: 'A flight through 4 halls goes through 3 doors. In a single hall it is 0.', wrong: 'Counts halls and not doors', shows: { before: [-1, 0], warm: [21, 21] } },
  ],
  questions: [
    { q: 'How would I find the flight itself?', a: 'For each hall note which neighbour its longest arm leads to. And with each new best remember the hall and the one that made the last offer. From there follow both arms to their ends.' },
    { q: 'What if the halls were numbered in any order?', a: 'Then walk through the greenhouse once from the entrance and write down the order in which you come to the halls. Backwards it does the same job.' },
    { q: 'Could I solve it with two searches, as for the longest way of a whole tree?', a: 'Yes, for each patch by itself: go from any hall of the patch to the farthest one, and from there again to the farthest. Every patch is visited twice, so it takes O(n) as well.' },
  ],
  related: ['longest-way-between-two-nodes', 'best-path-in-a-tree', 'the-line-that-splits-a-tree-most-evenly'],
}
