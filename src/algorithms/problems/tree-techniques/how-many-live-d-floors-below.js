const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const homes = (n) => (n === 0 ? 'no home' : n === 1 ? '1 home' : `${n} homes`)
const floors = (d) => `${d} ${d === 1 ? 'floor' : 'floors'}`
function dug(above) {
  const n = above.length, kids = range(0, n).map(() => []), deep = Array(n).fill(0)
  for (let v = 1; v < n; v++) { kids[above[v]]?.push(v); deep[v] = deep[above[v]] + 1 }
  return { n, kids, deep, tree: (tone = {}, notes) => ({ cells: range(0, n), kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}
// A number for each home in the order of a walk that finishes one branch before the next
function walked(above) {
  const n = above.length, size = Array(n).fill(1), enter = Array(n).fill(0), free = Array(n).fill(1), order = Array(n).fill(0)
  for (let v = n - 1; v > 0; v--) size[above[v]] += size[v]
  for (let v = 1; v < n; v++) { const p = above[v]; enter[v] = free[p]; free[p] += size[v]; free[v] = enter[v] + 1; order[enter[v]] = v }
  return { size, enter, order, last: enter.map((e, v) => e + size[v] - 1) }
}
const below = ({ kids }, v) => { const all = [v]; for (const u of all) all.push(...kids[u]); return all }
const hill = (r, n, up, q, ask) => { const above = range(0, n).map((i) => (i ? up(i) : -1)); return { above, asks: range(0, q).map((i) => ask(i)) } }
const TREE = { type: 'tree', label: 'the homes under the hill' }, ANSWERS = { type: 'row', label: 'answers' }

export default {
  rank: 14022,
  title: 'How many live d floors below',
  also: ['count descendants at distance d', 'number of nodes at a given depth in a subtree', 'level ancestor queries the other way round', 'offline subtree depth queries'],
  level: 'hard',
  sections: ['offline-methods', 'binary-search'],
  parts: { 'tree-techniques': 'ancestors' },
  tags: ['tree', 'depth-first search', 'binary search', 'offline queries'],
  topics: ['trees', 'searching', 'graph-traversal'],
  about: 'Gnomes have dug their homes under a hill, one below the other. How many of them do you reach by exactly d ladders down?',

  task: [
    'Under a hill live gnomes, one in each home. Home 0 is right behind the front door. Into every other home `i` leads one ladder, and it comes down from home `above[i]`, which has a smaller number. For home 0 the list says -1.',
    'Each entry `[home, d]` in `asks` is a question: if you start in this home and climb down exactly `d` ladders, how many different homes can you end in? You never climb up again.',
    'Return the answers in the order of the questions. With `d` = 0 you stay where you are, so the answer is 1. If nobody lives that deep below the home, it is 0.',
  ],
  call: {
    name: 'countBelow',
    takes: {
      above: { type: 'int[]', label: 'Ladder comes from home', min: -1, max: 199998, least: 1, upTo: 200000, most: 8 },
      asks: { type: 'int[][]', label: 'Questions: home, d', min: 0, max: 199999, least: 1, upTo: 200000, most: 6 },
    },
    gives: 'int[]',
    valid({ above, asks }) {
      if (above[0] !== -1) return 'No ladder leads into home 0, so its entry is -1.'
      const odd = above.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `The ladder into home ${odd} has to come from one with a smaller number, 0 to ${odd - 1}.`
      if (asks.some((a) => a.length !== 2)) return 'Each question needs two numbers: a home and d.'
      return asks.some(([v]) => v >= above.length) ? `Questions: the last home is number ${above.length - 1}.` : undefined
    },
  },
  examples: [
    { in: { above: [-1, 0, 0, 2, 1, 2, 3, 4], asks: [[0, 2], [2, 1], [2, 2], [1, 3]] }, out: [3, 2, 1, 0], why: 'Two ladders below 0 are 3, 4 and 5. One below 2 are 3 and 5, and two below it is only 6. Home 7 is just as deep as 6, but it is not below 2. Below 1 there are only two more floors.' },
    { in: { above: [-1, 0, 0, 0], asks: [[2, 0], [0, 1]] }, out: [1, 3], why: 'Without a ladder you stay in home 2. From 0 you can take one of three ladders.' },
  ],
  limits: [
    { is: '1 to 200,000 homes, 1 to 200,000 questions', so: 'If half of the homes are in one long shaft, a single question may climb down 100,000 ladders. Doing that for each question makes 20 billion.' },
    { is: '0 to 199,999 for d', so: 'A question may ask for a floor far below the deepest home. Look up nothing there without a check.' },
  ],
  hints: [
    'Everybody who lives d floors below a home lives on the same floor of the hill. Which one? So you only have to find out who on this floor lives below the home.',
    'Walk through all homes, finishing one branch before you begin the next, and number them on the way. Where do you find the numbers of all homes below a given one?',
    'So the homes below it are a range of numbers, and the floor is a sorted list of numbers. How do you count those inside without looking at each?',
  ],
  asks: {
    views: { tree: TREE },
    *steps({ above }) {
      const { tree } = dug(above)
      yield { say: 'Eight homes. Number 0 is behind the front door, and the lines are ladders.', tree: tree() }
      yield { say: 'From 0 climb down two ladders. You can end in 3, 4 or 5. That makes 3.', tree: tree({ now: [0], good: [3, 4, 5] }) }
      yield { say: 'From 2 climb down one: 3 or 5. That makes 2.', tree: tree({ now: [2], good: [3, 5] }) }
      yield { say: 'Two ladders below 2 is only 6. Home 7 is on the same floor, but you cannot climb down to it from 2.', tree: tree({ now: [2], good: [6], bad: [7] }) }
      yield { say: 'Three ladders below 1? After 4 and 7 there is no further ladder. The answer is 0.', tree: tree({ now: [1], pair: [4, 7] }) }
    },
  },
  hidden: [
    { name: 'One home', in: { above: [-1], asks: [[0, 0], [0, 1], [0, 199999]] }, breaks: 'Looking up a floor that does not exist, or saying 0 for the home itself.', catches: ['Does not count the home itself'] },
    { name: 'The neighbour next door', in: { above: [-1, 0, 0, 0], asks: [[1, 0], [2, 0], [3, 0]] }, breaks: 'Making the range one number too long. Then the next home on the same floor is counted as well.', catches: ['Makes the range one number too long'] },
    { name: 'The last one below', in: { above: [-1, 0, 1, 1, 1], asks: [[1, 1], [0, 2]] }, breaks: 'Making the range one number too short. The last home of the branch is lost.', catches: ['Loses the last home of the range'] },
    { name: 'Somewhere else on that floor', in: { above: [-1, 0, 0, 1, 1, 2], asks: [[2, 1]] }, breaks: 'Counting everybody who lives on the right floor, also those in the other branch.', catches: ['Counts everybody on that floor'] },
    { name: 'Exactly, not at most', in: { above: [-1, 0, 1, 2], asks: [[0, 3], [1, 2]] }, breaks: 'Counting also the homes that you pass on the way down.', catches: ['Counts all up to d floors below'] },
    { name: 'Floors from here', in: { above: [-1, 0, 1, 2, 3], asks: [[2, 1], [1, 2], [3, 1]] }, breaks: 'Taking d as the floor under the front door. It is counted from the home of the question.', catches: ['Counts d from the front door'] },
    { name: 'Numbers that jump', in: { above: [-1, 0, 0, 1, 2, 1, 2], asks: [[1, 1], [2, 1]] }, breaks: 'Believing that the homes below 1 have the next numbers after 1. Here 3 and 5 are below 1, and 4 and 6 are below 2.', catches: ['Takes the home numbers for the walk'] },
    { name: 'Two thousand by chance', size: 2000, make: (r, n) => hill(r, n, (i) => r.int(Math.max(0, i - 30), i - 1), n, () => [r.int(0, n - 1), r.int(0, 12)]), breaks: 'Any slip at the two ends of a range. Nearly every branch here has another one right beside it.', catches: ['Makes the range one number too long', 'Loses the last home of the range', 'Counts everybody on that floor', 'Counts all up to d floors below', 'Counts d from the front door', 'Takes the home numbers for the walk'] },
    { name: 'Largest size, many below one shaft', size: 200000, make: (r, n) => hill(r, n, (i) => Math.min(i - 1, n >> 1), n, () => { const v = r.int(0, n >> 6); return [v, (n >> 1) + 1 - v] }), breaks: 'Climbing down the whole shaft for each question. That is nearly 100,000 ladders every time.', catches: ['floor-by-floor'] },
    { name: 'Largest size, one long shaft', size: 200000, make: (r, n) => hill(r, n, (i) => i - 1, n, () => { const v = r.int(0, n >> 2); return [v, r.int(n >> 1, n - 1)] }), breaks: 'A function that calls itself from home to home, 200,000 calls deep. And climbing down anew for each question.', catches: ['floor-by-floor'] },
    { name: 'Largest size, two ladders everywhere', size: 200000, make: (r, n) => hill(r, n, (i) => (i - 1) >> 1, n, () => [r.int(0, 30), r.int(11, 17)]), breaks: 'Looking at each home on the way down. Here there are few floors, but tens of thousands of homes on the lower ones.', catches: ['floor-by-floor'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => hill(r, n, (i) => r.int(Math.max(0, i - 2000), i - 1), n, () => [r.int(0, n - 1), r.int(0, 9)]), breaks: 'Going through a whole floor for each question. Some floors have more than a thousand homes.' },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5)
    return hill(r, n, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1), n > 8 ? n : r.int(1, 5), () => [r.int(0, n - 1), r.int(0, 3)])
  },
  worst: (n) => ({ above: range(-1, n - 1), asks: range(0, n).map(() => [0, n - 1]) }),

  approaches: [
    {
      id: 'floor-by-floor',
      name: 'Climb down floor by floor',
      time: 'O(n + q · n)', space: 'O(n)', growth: false,
      cost: 'q is the number of questions. Each one may pass all homes below its own. At the top of a shaft of 100,000 homes, 200,000 questions make 20 billion steps.',
      idea: [
        'Note for each home where its ladders lead. Then take the questions one by one.',
        'Begin with a group that holds only the home of the question. Replace the group by everybody who lives right below one of its homes, and do this d times. If the group is empty, nobody lives deeper, and you can stop.',
      ],
      right: 'After k rounds the group holds exactly the homes that are k ladders below the start: each of them is right below one that is k - 1 ladders below it. And no home is in the group twice, because only one ladder leads into each.',
      use: 'For a few questions, or when you want to know who lives there and not only how many.',
      views: { tree: TREE, answers: ANSWERS },
      *steps({ above, asks }) {
        const { kids, tree } = dug(above), answers = []
        yield { at: 'begin', say: 'Note for each home which ladders lead down from it.', vars: {}, tree: tree(), answers: { cells: [] } }
        for (const [home, d] of asks) {
          let group = [home]
          for (let k = 1; k <= d; k++) {
            const passed = group
            group = group.flatMap((v) => kids[v])
            yield { at: 'down', say: `${k === 1 ? `Start in ${home} and go down` : 'Down once more'}: ${group.length ? `${said(group)}.` : `no ladder leads down from ${said(passed)}.`}`, vars: { home, d }, tree: tree({ kept: k === 1 ? [] : [home], now: group, pair: group.length ? passed : passed.filter((v) => v !== home) }), answers: { cells: [...answers] } }
            if (!group.length) break
          }
          answers.push(group.length)
          yield { at: 'answer', say: `${d === 0 ? `No ladder at all, so it is ${home} itself` : `Exactly ${floors(d)} below ${home}`}: ${homes(group.length)}.`, vars: { home, d }, tree: tree({ kept: [home], good: group }), answers: { cells: [...answers], tone: { good: [answers.length - 1] } } }
        }
        return answers
      },
      code: {
        python: `
def count_below(above, asks):
    below = [[] for _ in above]                   #@ begin
    for v in range(1, len(above)):
        below[above[v]].append(v)
    answers = []
    for home, d in asks:
        group = [home]
        for _ in range(d):
            group = [w for v in group for w in below[v]]  #@ down
            if not group:
                break
        answers.append(len(group))                #@ answer
    return answers
`,
        js: `
function countBelow(above, asks) {
  const below = above.map(() => []);              //@ begin
  for (let v = 1; v < above.length; v++) below[above[v]].push(v);
  const answers = [];
  for (const [home, d] of asks) {
    let group = [home];
    for (let k = 0; k < d && group.length > 0; k++) {
      const next = [];
      for (const v of group) for (const w of below[v]) next.push(w);
      group = next;                               //@ down
    }
    answers.push(group.length);                   //@ answer
  }
  return answers;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] countBelow(int[] above, int[][] asks) {
    List<List<Integer>> below = new ArrayList<>(); //@ begin
    for (int v = 0; v < above.length; v++) below.add(new ArrayList<>());
    for (int v = 1; v < above.length; v++) below.get(above[v]).add(v);
    int[] answers = new int[asks.length];
    for (int q = 0; q < asks.length; q++) {
      List<Integer> group = List.of(asks[q][0]);
      for (int k = 0; k < asks[q][1] && !group.isEmpty(); k++) {
        List<Integer> next = new ArrayList<>();
        for (int v : group) next.addAll(below.get(v));
        group = next;                             //@ down
      }
      answers[q] = group.size();                  //@ answer
    }
    return answers;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> countBelow(const vector<int>& above, const vector<vector<int>>& asks) {
  vector<vector<int>> below(above.size());        //@ begin
  for (int v = 1; v < (int)above.size(); v++) below[above[v]].push_back(v);
  vector<int> answers;
  for (const vector<int>& ask : asks) {
    vector<int> group = {ask[0]};
    for (int k = 0; k < ask[1] && !group.empty(); k++) {
      vector<int> next;
      for (int v : group) for (int w : below[v]) next.push_back(w);
      group = next;                               //@ down
    }
    answers.push_back(group.size());              //@ answer
  }
  return answers;
}
`,
      },
    },
    {
      id: 'two-searches-on-a-floor',
      name: 'Number the homes and search on one floor',
      time: 'O(n + q · log n)', space: 'O(n)', growth: false,
      cost: 'Numbers and floors are made once, in a few rounds over all homes. After that a question needs two searches in a sorted list, at most 18 looks each.',
      idea: [
        'Number the homes in the order of a walk that finishes one branch before it begins the next. Then a home and everything below it have numbers in one row: from its own number on, as many as there are homes in the branch.',
        'Sort the homes by floor, and keep on each floor only the numbers, in the order of the walk. So every floor is a sorted list.',
        'A question for home v and d looks at the floor d below that of v. Of this list it needs the numbers that lie in the range of v. Search where the range begins and where it ends. The difference is the answer.',
      ],
      right: 'A home lives below v exactly when its number lies in the range of v, because the walk stays in the branch of v until all of it is numbered. And whoever lives below v and on the floor that is d deeper is exactly d ladders away. So the numbers of this floor inside the range are just the homes that are asked for.',
      use: 'When the questions come one after the other and each one wants its answer at once.',
      views: { tree: { type: 'tree', label: 'below each home: its number in the walk' }, floor: { type: 'row', label: 'the walk numbers on the floor asked for' }, answers: ANSWERS },
      *steps({ above, asks }) {
        const { deep, tree } = dug(above), { enter, order, last } = walked(above), answers = [], most = Math.max(...deep)
        const on = range(0, most + 1).map((f) => order.filter((v) => deep[v] === f).map((v) => enter[v]))
        yield { at: 'number', say: `Walk through the homes, one branch after the other, and number them: ${order.length > 1 ? said(order) : '0'}.`, vars: {}, tree: tree({}, enter), floor: { cells: [] }, answers: { cells: [] } }
        yield { at: 'floors', say: most ? `Write the numbers of each floor into a list of its own, in the order of the walk. Floor ${most > 1 ? 2 : 1} has ${said(on[most > 1 ? 2 : 1])}.` : 'There is only floor 0, with a single number.', vars: {}, tree: tree({ pair: range(0, above.length).filter((v) => deep[v] === Math.min(most, 2)) }, enter), floor: { cells: on[Math.min(most, 2)] }, answers: { cells: [] } }
        for (const [home, d] of asks) {
          const f = deep[home] + d, inside = below(dug(above), home), list = on[f] ?? []
          yield { at: 'take', say: `Home ${home} and all below it have the numbers ${enter[home]} to ${last[home]}. Home ${home} is on floor ${deep[home]}, so look at floor ${f}${list.length ? '' : ', which does not exist'}.`, vars: { home, d, floor: f }, tree: tree({ now: inside }, enter), floor: { cells: list }, answers: { cells: [...answers] } }
          const from = list.filter((e) => e < enter[home]).length, to = list.filter((e) => e <= last[home]).length
          answers.push(to - from)
          if (!list.length) { yield { at: 'none', say: 'Nobody lives that deep. The answer is 0.', vars: { home, d, floor: f }, tree: tree({ now: inside }, enter), floor: { cells: [] }, answers: { cells: [...answers], tone: { good: [answers.length - 1] } } }; continue }
          yield { at: 'answer', say: `On this floor ${from === 0 ? 'no number is' : from === 1 ? '1 number is' : `${from} numbers are`} smaller than ${enter[home]}, and ${to === 0 ? 'none is' : to === 1 ? '1 is' : `${to} are`} at most ${last[home]}. ${to} - ${from} = ${to - from}.`, vars: { home, d, floor: f }, tree: tree({ now: [home], good: inside.filter((v) => deep[v] === f) }, enter), floor: { cells: list, tone: { good: range(from, to) } }, answers: { cells: [...answers], tone: { good: [answers.length - 1] } } }
        }
        return answers
      },
      code: {
        python: `
from bisect import bisect_left, bisect_right

def count_below(above, asks):
    n = len(above)
    size, depth = [1] * n, [0] * n
    for v in range(n - 1, 0, -1):
        size[above[v]] += size[v]
    enter, free, order = [0] * n, [1] * n, [0] * n
    for v in range(1, n):
        p = above[v]
        depth[v] = depth[p] + 1
        enter[v] = free[p]                        #@ number
        free[p] += size[v]
        free[v] = enter[v] + 1
        order[enter[v]] = v
    floors = [[] for _ in range(max(depth) + 1)]
    for v in order:
        floors[depth[v]].append(enter[v])         #@ floors
    answers = []
    for home, d in asks:
        floor = depth[home] + d                   #@ take
        if floor >= len(floors):
            answers.append(0)                     #@ none
            continue
        begin = bisect_left(floors[floor], enter[home])  #@ answer
        end = bisect_right(floors[floor], enter[home] + size[home] - 1)
        answers.append(end - begin)               #@ answer
    return answers
`,
        js: `
function smallerThan(list, x) {
  let low = 0, high = list.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (list[mid] < x) low = mid + 1;
    else high = mid;
  }
  return low;
}

function countBelow(above, asks) {
  const n = above.length;
  const size = Array(n).fill(1), depth = Array(n).fill(0);
  for (let v = n - 1; v > 0; v--) size[above[v]] += size[v];
  const enter = Array(n).fill(0), free = Array(n).fill(1), order = Array(n).fill(0);
  for (let v = 1; v < n; v++) {
    const p = above[v];
    depth[v] = depth[p] + 1;
    enter[v] = free[p];                           //@ number
    free[p] += size[v];
    free[v] = enter[v] + 1;
    order[enter[v]] = v;
  }
  const floors = [];
  for (const v of order) {
    if (depth[v] === floors.length) floors.push([]);
    floors[depth[v]].push(enter[v]);              //@ floors
  }
  const answers = [];
  for (const [home, d] of asks) {
    const floor = depth[home] + d;                //@ take
    if (floor >= floors.length) {
      answers.push(0);                            //@ none
      continue;
    }
    const begin = smallerThan(floors[floor], enter[home]); //@ answer
    const end = smallerThan(floors[floor], enter[home] + size[home]);
    answers.push(end - begin);                    //@ answer
  }
  return answers;
}
`,
        java: `
import java.util.*;

class Solution {
  static int smallerThan(int[] list, int x) {
    int low = 0, high = list.length;
    while (low < high) {
      int mid = (low + high) / 2;
      if (list[mid] < x) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  static int[] countBelow(int[] above, int[][] asks) {
    int n = above.length, deepest = 0;
    int[] size = new int[n], depth = new int[n], many = new int[n];
    Arrays.fill(size, 1);
    for (int v = n - 1; v > 0; v--) size[above[v]] += size[v];
    int[] enter = new int[n], free = new int[n], order = new int[n];
    free[0] = 1;
    many[0] = 1;
    for (int v = 1; v < n; v++) {
      int p = above[v];
      depth[v] = depth[p] + 1;
      enter[v] = free[p];                         //@ number
      free[p] += size[v];
      free[v] = enter[v] + 1;
      order[enter[v]] = v;
      many[depth[v]]++;
      deepest = Math.max(deepest, depth[v]);
    }
    int[][] floors = new int[deepest + 1][];
    for (int f = 0; f <= deepest; f++) floors[f] = new int[many[f]];
    int[] used = new int[deepest + 1];
    for (int v : order) {
      floors[depth[v]][used[depth[v]]++] = enter[v]; //@ floors
    }
    int[] answers = new int[asks.length];
    for (int q = 0; q < asks.length; q++) {
      int home = asks[q][0], floor = depth[home] + asks[q][1]; //@ take
      if (floor > deepest) {
        answers[q] = 0;                           //@ none
        continue;
      }
      int begin = smallerThan(floors[floor], enter[home]); //@ answer
      int end = smallerThan(floors[floor], enter[home] + size[home]);
      answers[q] = end - begin;                   //@ answer
    }
    return answers;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int smallerThan(const vector<int>& list, int x) {
  return lower_bound(list.begin(), list.end(), x) - list.begin();
}

vector<int> countBelow(const vector<int>& above, const vector<vector<int>>& asks) {
  int n = above.size();
  vector<int> size(n, 1), depth(n, 0), enter(n, 0), freeNumber(n, 1), order(n, 0);
  for (int v = n - 1; v > 0; v--) size[above[v]] += size[v];
  for (int v = 1; v < n; v++) {
    int p = above[v];
    depth[v] = depth[p] + 1;
    enter[v] = freeNumber[p];                     //@ number
    freeNumber[p] += size[v];
    freeNumber[v] = enter[v] + 1;
    order[enter[v]] = v;
  }
  vector<vector<int>> floors(*max_element(depth.begin(), depth.end()) + 1);
  for (int v : order) floors[depth[v]].push_back(enter[v]); //@ floors
  vector<int> answers;
  for (const vector<int>& ask : asks) {
    int home = ask[0], floor = depth[home] + ask[1]; //@ take
    if (floor >= (int)floors.size()) {
      answers.push_back(0);                       //@ none
      continue;
    }
    int begin = smallerThan(floors[floor], enter[home]); //@ answer
    int end = smallerThan(floors[floor], enter[home] + size[home]);
    answers.push_back(end - begin);               //@ answer
  }
  return answers;
}
`,
      },
    },
    {
      id: 'count-before-and-after',
      name: 'One walk that counts before and after',
      time: 'O(n + q)', space: 'O(n + q)', growth: false,
      cost: 'One walk over all homes. Each question is looked at twice: when the walk comes to its home, and when it has seen everything below. Nothing is searched.',
      idea: [
        'If all questions are known from the beginning, you need no lists of numbers. Put each question to its home, and keep only one counter for each floor: how many homes of this floor has the walk seen so far?',
        'When the walk comes to the home of a question, look at the counter of the floor that is asked for and take this number away from the answer. When everything below the home has been seen, look at the same counter again and add it.',
        'What has come in between are the homes of this floor that lie below. All others were seen before or come later.',
      ],
      right: 'Between the two looks the walk sees the home itself and everything below it, and nothing else. So the counter of a floor grows in this time by exactly the number of homes on it that lie below the home of the question.',
      use: 'When all questions are there at the start. The trick of looking before and after works for everything that can be counted while walking, not only for floors.',
      views: { tree: { type: 'tree', label: 'the walk through the hill' }, seen: { type: 'row', label: 'homes seen on each floor, from 0 on' }, answers: { type: 'row', label: 'answers, not finished before the second look' } },
      *steps({ above, asks }) {
        const { n, deep, tree } = dug(above), { order, last } = walked(above), most = Math.max(...deep)
        const seen = Array(most + 1).fill(0), answers = Array(asks.length).fill(0), late = range(0, asks.length).filter((q) => deep[asks[q][0]] + asks[q][1] >= n), asked = range(0, n).map((v) => range(0, asks.length).filter((q) => asks[q][0] === v && !late.includes(q))), met = []
        const count = (f) => seen[f] ?? 0, shown = (f, t) => ({ cells: [...seen], tone: f <= most ? { [t]: [f] } : {} })
        yield { at: 'begin', say: `Put each question to its home.${late.length ? ` Number ${said(late.map((q) => q + 1))} asks for a floor that ${n === 1 ? '1 home' : `${n} homes`} cannot reach, so it stays 0.` : ''} The walk has seen nothing yet, so all counters are 0.`, vars: {}, tree: tree({ pair: range(0, n).filter((v) => asked[v].length) }), seen: shown(most + 1, 'now'), answers: { cells: [...answers] } }
        for (const v of order) {
          for (const q of asked[v]) {
            const f = deep[v] + asks[q][1]
            answers[q] -= count(f)
            yield { at: 'before', say: `The walk comes to ${v}. Question ${q + 1} is about floor ${f}: ${f > most ? 'there is none, so it stays at 0' : count(f) ? `${count(f)} seen there so far, but not below ${v}. Take ${count(f) === 1 ? 'it' : 'them'} away` : 'nothing seen there so far'}.`, vars: { home: v, d: asks[q][1] }, tree: tree({ kept: [...met], now: [v] }), seen: shown(f, 'now'), answers: { cells: [...answers], tone: { now: [q] } } }
          }
          seen[deep[v]]++
          met.push(v)
          const ready = []
          for (let w = v; w >= 0 && last[w] === met.length - 1; w = above[w]) ready.push(w)
          const done = ready.filter((w) => asked[w].length)
          yield { at: 'see', say: `Home ${v} is on floor ${deep[v]}, count it.${done.length ? ` With it, everything below ${said(done)} has been seen.` : ''}`, vars: {}, tree: tree({ kept: met.slice(0, -1), now: [v] }), seen: shown(deep[v], 'good'), answers: { cells: [...answers] } }
          for (const w of done) for (const q of asked[w]) {
            const f = deep[w] + asks[q][1], old = answers[q]
            answers[q] += count(f)
            yield { at: 'after', say: `Question ${q + 1}, home ${w}, floor ${f}: ${f > most ? 'nobody lives there. It stays 0' : `now ${count(f)} ${count(f) === 1 ? 'has' : 'have'} been seen, and ${count(f)} ${old ? `- ${-old}` : '- 0'} = ${answers[q]}`}.`, vars: { home: w, d: asks[q][1] }, tree: tree({ kept: [...met], now: [w], good: below(dug(above), w).filter((u) => deep[u] === f) }), seen: shown(f, 'now'), answers: { cells: [...answers], tone: { good: [q] } } }
          }
        }
        return answers
      },
      code: {
        python: `
def count_below(above, asks):
    n = len(above)
    size, depth = [1] * n, [0] * n
    for v in range(n - 1, 0, -1):
        size[above[v]] += size[v]
    enter, free, order = [0] * n, [1] * n, [0] * n
    for v in range(1, n):
        p = above[v]
        depth[v] = depth[p] + 1
        enter[v] = free[p]
        free[p] += size[v]
        free[v] = enter[v] + 1
        order[enter[v]] = v
    asked = [[] for _ in range(n)]                #@ begin
    for q, (home, d) in enumerate(asks):
        if depth[home] + d < n:
            asked[home].append(q)
    seen = [0] * n
    answers = [0] * len(asks)
    for i, v in enumerate(order):
        for q in asked[v]:
            answers[q] -= seen[depth[v] + asks[q][1]]  #@ before
        seen[depth[v]] += 1                       #@ see
        while v >= 0 and enter[v] + size[v] - 1 == i:
            for q in asked[v]:
                answers[q] += seen[depth[v] + asks[q][1]]  #@ after
            v = above[v]
    return answers
`,
        js: `
function countBelow(above, asks) {
  const n = above.length;
  const size = Array(n).fill(1), depth = Array(n).fill(0);
  for (let v = n - 1; v > 0; v--) size[above[v]] += size[v];
  const enter = Array(n).fill(0), free = Array(n).fill(1), order = Array(n).fill(0);
  for (let v = 1; v < n; v++) {
    const p = above[v];
    depth[v] = depth[p] + 1;
    enter[v] = free[p];
    free[p] += size[v];
    free[v] = enter[v] + 1;
    order[enter[v]] = v;
  }
  const asked = above.map(() => []);              //@ begin
  asks.forEach(([home, d], q) => {
    if (depth[home] + d < n) asked[home].push(q);
  });
  const seen = Array(n).fill(0);
  const answers = asks.map(() => 0);
  for (let i = 0; i < n; i++) {
    let v = order[i];
    for (const q of asked[v]) {
      answers[q] -= seen[depth[v] + asks[q][1]];  //@ before
    }
    seen[depth[v]]++;                             //@ see
    while (v >= 0 && enter[v] + size[v] - 1 === i) {
      for (const q of asked[v]) {
        answers[q] += seen[depth[v] + asks[q][1]]; //@ after
      }
      v = above[v];
    }
  }
  return answers;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] countBelow(int[] above, int[][] asks) {
    int n = above.length;
    int[] size = new int[n], depth = new int[n];
    Arrays.fill(size, 1);
    for (int v = n - 1; v > 0; v--) size[above[v]] += size[v];
    int[] enter = new int[n], free = new int[n], order = new int[n];
    free[0] = 1;
    for (int v = 1; v < n; v++) {
      int p = above[v];
      depth[v] = depth[p] + 1;
      enter[v] = free[p];
      free[p] += size[v];
      free[v] = enter[v] + 1;
      order[enter[v]] = v;
    }
    List<List<Integer>> asked = new ArrayList<>(); //@ begin
    for (int v = 0; v < n; v++) asked.add(new ArrayList<>());
    for (int q = 0; q < asks.length; q++) {
      if (depth[asks[q][0]] + asks[q][1] < n) asked.get(asks[q][0]).add(q);
    }
    int[] seen = new int[n];
    int[] answers = new int[asks.length];
    for (int i = 0; i < n; i++) {
      int v = order[i];
      for (int q : asked.get(v)) {
        answers[q] -= seen[depth[v] + asks[q][1]]; //@ before
      }
      seen[depth[v]]++;                           //@ see
      while (v >= 0 && enter[v] + size[v] - 1 == i) {
        for (int q : asked.get(v)) {
          answers[q] += seen[depth[v] + asks[q][1]]; //@ after
        }
        v = above[v];
      }
    }
    return answers;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> countBelow(const vector<int>& above, const vector<vector<int>>& asks) {
  int n = above.size();
  vector<int> size(n, 1), depth(n, 0), enter(n, 0), freeNumber(n, 1), order(n, 0);
  for (int v = n - 1; v > 0; v--) size[above[v]] += size[v];
  for (int v = 1; v < n; v++) {
    int p = above[v];
    depth[v] = depth[p] + 1;
    enter[v] = freeNumber[p];
    freeNumber[p] += size[v];
    freeNumber[v] = enter[v] + 1;
    order[enter[v]] = v;
  }
  vector<vector<int>> asked(n);                   //@ begin
  for (int q = 0; q < (int)asks.size(); q++) {
    if (depth[asks[q][0]] + asks[q][1] < n) asked[asks[q][0]].push_back(q);
  }
  vector<int> seen(n, 0), answers(asks.size(), 0);
  for (int i = 0; i < n; i++) {
    int v = order[i];
    for (int q : asked[v]) answers[q] -= seen[depth[v] + asks[q][1]]; //@ before
    seen[depth[v]]++;                             //@ see
    while (v >= 0 && enter[v] + size[v] - 1 == i) {
      for (int q : asked[v]) answers[q] += seen[depth[v] + asks[q][1]]; //@ after
      v = above[v];
    }
  }
  return answers;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Does not count the home itself',
      js: `
function countBelow(above, asks) {
  const below = above.map(() => []);
  for (let v = 1; v < above.length; v++) below[above[v]].push(v);
  return asks.map(([home, d]) => {
    if (d === 0) return 0;
    let group = [home];
    for (let k = 0; k < d && group.length > 0; k++) group = group.flatMap((v) => below[v]);
    return group.length;
  });
}
`,
    },
    {
      name: 'Counts everybody on that floor',
      js: `
function countBelow(above, asks) {
  const depth = [0], many = Array(2 * above.length).fill(0);
  many[0] = 1;
  for (let v = 1; v < above.length; v++) { depth[v] = depth[above[v]] + 1; many[depth[v]]++; }
  return asks.map(([home, d]) => many[depth[home] + d] ?? 0);
}
`,
    },
    {
      name: 'Counts all up to d floors below',
      js: `
function countBelow(above, asks) {
  const below = above.map(() => []);
  for (let v = 1; v < above.length; v++) below[above[v]].push(v);
  return asks.map(([home, d]) => {
    let group = [home], all = d === 0 ? 1 : 0;
    for (let k = 0; k < d && group.length > 0; k++) {
      group = group.flatMap((v) => below[v]);
      all += group.length;
    }
    return all;
  });
}
`,
    },
    {
      name: 'Counts d from the front door',
      js: `
function countBelow(above, asks) {
  const n = above.length, below = above.map(() => []), depth = [0];
  for (let v = 1; v < n; v++) { below[above[v]].push(v); depth[v] = depth[above[v]] + 1; }
  return asks.map(([home, d]) => {
    let group = [home];
    for (let k = depth[home]; k < d && group.length > 0; k++) group = group.flatMap((v) => below[v]);
    return depth[home] > d ? 0 : group.length;
  });
}
`,
    },
    ...[
      ['Takes the home numbers for the walk', 'v', 'from + size[home]'],
      ['Makes the range one number too long', 'enter[v]', 'from + size[home] + 1'],
      ['Loses the last home of the range', 'enter[v]', 'from + Math.max(1, size[home] - 1)'],
    ].map(([name, number, to]) => ({
      name,
      js: `
function countBelow(above, asks) {
  const n = above.length, size = Array(n).fill(1), depth = Array(n).fill(0);
  for (let v = n - 1; v > 0; v--) size[above[v]] += size[v];
  const enter = Array(n).fill(0), free = Array(n).fill(1), floors = [[]];
  for (let v = 1; v < n; v++) {
    const p = above[v];
    depth[v] = depth[p] + 1;
    enter[v] = free[p];
    free[p] += size[v];
    free[v] = enter[v] + 1;
  }
  for (let v = 0; v < n; v++) (floors[depth[v]] ??= []).push(${number});
  for (const list of floors) list.sort((a, b) => a - b);
  const smallerThan = (list, x) => {
    let low = 0, high = list.length;
    while (low < high) { const mid = (low + high) >> 1; if (list[mid] < x) low = mid + 1; else high = mid; }
    return low;
  };
  return asks.map(([home, d]) => {
    const list = floors[depth[home] + d] ?? [], from = ${number.replace('v', 'home')};
    return smallerThan(list, ${to}) - smallerThan(list, from);
  });
}
`,
    })),
  ],
  mistakes: [
    { title: 'One number too many', text: 'A branch with 4 homes that begins at number 5 ends at 8, not at 9. Number 9 belongs to the next branch. You only notice it when d is 0: then the next home on the same floor slips in.', wrong: 'Makes the range one number too long', shows: { above: [-1, 0, 0], asks: [[1, 0]] } },
    { title: 'Counting the whole floor', text: 'The floor is right, but not everybody on it lives below the home. Those in the other branches have to go, and that is what the numbers of the walk are for.', wrong: 'Counts everybody on that floor', shows: { above: [-1, 0, 0, 1, 2], asks: [[1, 1]] } },
    { title: 'Using the home numbers as they are', text: 'That a ladder always comes from a smaller number does not put a branch in one row. Home 1 can have home 3 below it, while 2 belongs to another branch.', wrong: 'Takes the home numbers for the walk', shows: { above: [-1, 0, 0, 1], asks: [[1, 1]] } },
    { title: 'A floor that does not exist', text: 'The floor of the home plus d can be far below the deepest one. In Python, Java and C++ looking it up ends in an error or in a number from somewhere else. Check first, and answer 0.' },
  ],
  questions: [
    { q: 'Why does the order within a floor come out sorted by itself?', a: 'The homes are put into the lists in the order of the walk. So on each floor the numbers can only grow, and nothing has to be sorted.' },
    { q: 'How are the numbers made without a walk that calls itself?', a: 'Every ladder comes from a smaller number. So one round backwards adds up how many homes each branch has. One round forwards gives each home the first free number of the home above it and keeps as many free as its branch needs.' },
    { q: 'Would numbers in the order of the floors do as well?', a: 'Yes. Number the homes floor by floor, and those below a home are next to each other on every floor. But then you have to find the first and the last of them for each d anew. With the numbers of the walk a single range serves for all floors.' },
    { q: 'Could I ask for a colour or a name instead of a floor?', a: 'Yes, and nothing changes but the lists. Keep the walk numbers of each colour, and two searches count how often it occurs below a home.' },
  ],
  related: ['size-of-every-subtree', 'pairs-of-leaves-close-to-each-other', 'how-many-leaves-hang-below-each-node', 'numbers-above-x-in-a-range'],
}
