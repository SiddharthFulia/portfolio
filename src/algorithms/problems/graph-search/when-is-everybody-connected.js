const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const islands = (k) => (k === 1 ? '1 island' : `${k} islands`)
const FIRST = [[4, 5, 80], [0, 1, 20], [2, 5, 120], [1, 2, 30], [3, 0, 60], [3, 4, 90], [2, 3, 50]]
// Four islands in a square, two more to the right of them
const spotsOf = (banks) => (JSON.stringify(banks) === JSON.stringify(FIRST) ? [[0, 0.75], [0, 0], [1, 0], [1, 0.75], [2.2, 0.75], [2.2, 0]] : undefined)
const bySecond = (banks) => [...banks].sort((x, y) => x[2] - y[2])
// Every island that can be walked to from the first one
function walk(start, banks) {
  const seen = [start]
  for (const x of seen) for (const [a, b] of banks) {
    if (a === x && !seen.includes(b)) seen.push(b)
    if (b === x && !seen.includes(a)) seen.push(a)
  }
  return seen.sort((a, b) => a - b)
}

export default {
  rank: 439,
  title: 'When is everybody connected',
  known: ['union-find', 'bottleneck spanning tree'],
  also: ['earliest moment when everyone becomes friends', 'time until the graph is connected'],
  level: 'medium',
  sections: ['binary-search', 'offline-methods'],
  tags: ['union-find', 'binary search', 'sorting', 'graph'],
  topics: ['dsu', 'mst', 'sorting'],
  about: 'The tide goes out, and one sandbank after the other falls dry. From which moment on can you walk from every island to every other?',

  task: [
    'The tide goes out between `n` islands, numbered from 0 to `n - 1`. One sandbank after the other falls dry. `[a, b, second]` means that from this second on you can walk between the islands `a` and `b`, in both directions.',
    'Return the first second at which you can get from every island to every other on foot, also by way of other islands.',
    'If some island stays cut off even when all sandbanks are dry, return -1. A single island needs no sandbank, so there the answer is 0.',
  ],
  call: {
    name: 'allConnected',
    takes: {
      n: { type: 'int', label: 'Islands', min: 1, max: 8000, most: 7 },
      banks: { type: 'int[][]', label: 'Sandbanks (between, and, second)', min: 0, max: 21600, least: 0, upTo: 20000, most: 9 },
    },
    gives: 'int',
    valid({ n, banks }) {
      if (banks.some((x) => x.length !== 3)) return 'Each sandbank needs two islands and a second, such as [0, 3, 40].'
      const far = banks.flatMap(([a, b]) => [a, b]).find((x) => x >= n)
      if (far !== undefined) return `There is no island ${far}. With ${islands(n)} the last one is ${n - 1}.`
      if (banks.some(([a, b]) => a === b)) return 'A sandbank has to join two different islands.'
      if (banks.some((x) => x[2] < 1)) return 'The first sandbank falls dry in second 1 or later.'
    },
  },
  examples: [
    { in: { n: 6, banks: FIRST }, out: 90, why: 'After 80 seconds every island has a dry sandbank, but 4 and 5 are still on their own. In second 90 the bank between 3 and 4 joins them to the rest.' },
    { in: { n: 4, banks: [[0, 1, 35], [1, 2, 10], [2, 0, 70]] }, out: -1, why: 'No sandbank leads to island 3, so nobody will ever walk there.' },
    { in: { n: 4, banks: [[2, 3, 45], [0, 3, 95], [0, 1, 45], [1, 2, 45]] }, out: 45, why: 'Three sandbanks fall dry in the same second, and together they are enough. The last one is not needed.' },
  ],
  limits: [
    { is: '1 to 8,000 islands, 0 to 20,000 sandbanks', so: 'A walk over all islands after each new sandbank would add up to more than 200 million steps.' },
    { is: 'Seconds from 1 to 21,600, which is six hours of falling tide', so: 'Trying each second in turn means up to 21,600 walks, although there is a much quicker way to search.' },
    { is: 'The sandbanks come in no particular order', met: ({ banks }) => banks.some((x, i) => i && x[2] < banks[i - 1][2]) },
  ],
  hints: [
    'Suppose you can get everywhere at some moment. What does that say about all later moments, and what does a no say about all earlier ones?',
    'Count the groups of islands that hang together. How many are there at the beginning, how many at the end, and by how much can a single sandbank change that number?',
    'Take the sandbanks in the order in which they fall dry. Which of them change nothing, and how do you notice that without walking around?',
  ],
  asks: {
    views: { sea: { type: 'graph', label: 'the number on a sandbank: dry from this second' } },
    *steps({ n, banks }) {
      const nodes = upTo(n), pos = spotsOf(banks), dry = (t) => banks.filter((x) => x[2] <= t).map(([a, b]) => [a, b])
      const draw = (say, t, tone = {}, paths) => ({ say, sea: { nodes, edges: banks, pos, tone, paths: paths ?? { good: dry(t), gone: banks.filter((x) => x[2] > t).map(([a, b]) => [a, b]) } } })
      yield draw('Six islands and seven sandbanks. At high tide all of them lie under water, so nobody can walk anywhere.', 0)
      yield draw('Second 20: the bank between 0 and 1 is dry. It stays dry, because the water only falls.', 20, { now: [0, 1] })
      yield draw('Second 50: you get from 0 to 3, by way of 1 and 2. A detour is fine.', 50, { now: [0, 3], pair: [1, 2] })
      yield draw('Second 60 brings a second way from 0 to 3. That helps nobody: those four could visit each other before.', 60, { gone: [0, 1, 2, 3] })
      yield draw('Second 80: every island has a dry sandbank now. But that is not enough, there is no way from 0 to 4.', 80, { bad: [0, 4] })
      yield draw('Second 90: the bank between 3 and 4 is dry, and everybody can reach everybody. The answer is 90.', 90, { good: nodes })
      yield draw('The last bank falls dry in second 120. Nobody has to wait for it.', 120, { good: nodes })
    },
  },
  cases: [
    { name: 'One island', in: { n: 1, banks: [] } },
    { name: 'Two islands and no sandbank', in: { n: 2, banks: [] } },
    { name: 'The last sandbank decides', in: { n: 4, banks: [[0, 1, 3], [1, 2, 6], [2, 3, 21600]] } },
    { name: 'Two banks between the same islands', in: { n: 3, banks: [[0, 1, 50], [1, 0, 12], [1, 2, 30], [2, 1, 8]] } },
    { name: 'Two groups that never meet', in: { n: 5, banks: [[0, 1, 5], [1, 2, 6], [2, 0, 7], [3, 4, 9]] } },
    { name: 'Late banks stand first in the list', in: { n: 4, banks: [[0, 1, 90], [2, 3, 80], [0, 2, 70], [1, 3, 20], [0, 3, 10], [1, 2, 60]] } },
    { name: 'Many rings before the last island', in: { n: 5, banks: [[0, 1, 1], [1, 2, 2], [0, 2, 3], [2, 3, 4], [0, 3, 5], [1, 3, 6], [3, 4, 40]] } },
    { name: 'A ring closes before the last island', in: { n: 4, banks: [[0, 1, 1], [0, 2, 2], [1, 2, 3], [2, 3, 9]] } },
    { name: 'All in the first second', in: { n: 5, banks: [[4, 0, 1], [0, 3, 1], [3, 1, 1], [1, 2, 1]] } },
  ],
  large: [20000],
  random(r, n) {
    const m = n || r.int(1, 9), size = n ? Math.max(2, Math.floor(n * 0.4)) : r.int(2, 6), whole = r.chance(n ? 1 : 0.8), banks = []
    for (let i = 1; whole && i < size && banks.length < m; i++) banks.push([i, r.int(0, i - 1)])
    const often = (a, b) => !n && banks.filter(([x, y]) => (x === a && y === b) || (x === b && y === a)).length > 1
    while (banks.length < Math.min(m, n ? m : size * (size - 1))) { const a = r.int(0, size - 1), k = r.int(0, size - 2), b = k >= a ? k + 1 : k; if (!often(a, b)) banks.push([a, b]) }
    return { n: size, banks: r.shuffle(banks).map(([a, b]) => [a, b, r.int(1, n ? 21600 : r.pick([12, 99]))]) }
  },
  // The group around island 0 grows by one each time, then come banks inside it. The last island is joined at the very end
  worst(n) {
    const size = Math.max(2, Math.floor(n * 0.4)), banks = []
    for (let i = 0; i + 2 < size; i++) banks.push([i, i + 1])
    while (banks.length < n - 1) banks.push([banks.length % (size > 2 ? size - 2 : 1), Math.max(1, size - 2)])
    banks.push([0, size - 1])
    return { n: size, banks: banks.map(([a, b], i) => [a, b, i + 1]).reverse() }
  },

  approaches: [
    {
      id: 'walk-after-each-bank',
      name: 'Walk around again after each sandbank',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'There can be m walks, one for each sandbank, and every walk touches all n islands and all dry banks.',
      idea: [
        'Play the falling tide through. Sort the sandbanks by their second and let them fall dry one after the other.',
        'After each one start on island 0 and visit everything that can be reached. If that is all n islands, this second is the answer. If the last bank has fallen dry and some island is still missing, there is none.',
      ],
      right: 'Being able to walk goes both ways. So if you get from island 0 to every other, you also get from any island to any other, by way of 0. And since the moments are tried in their order, the first yes is the earliest one.',
      use: 'For a few islands, or as a check. It shows in plain sight what is asked for.',
      views: { sea: { type: 'graph', label: 'the walk from island 0 over dry banks' }, order: { type: 'row', label: 'seconds at which a bank falls dry, sorted', index: false } },
      *steps({ n, banks }) {
        const nodes = upTo(n), pos = spotsOf(banks), rows = bySecond(banks)
        const draw = (at, say, k, tone = {}, now = []) => ({ at, say, sea: { nodes, edges: banks, pos, tone, paths: { now, gone: rows.slice(k).map(([a, b]) => [a, b]) } }, order: { cells: rows.map((x) => x[2]), tone: k ? { kept: upTo(k - 1), [at === 'yes' ? 'good' : 'now']: [k - 1] } : {} } })
        if (n === 1) { yield draw('alone', 'There is only one island, so everybody is together from the start: 0.', 0, { good: [0] }); return 0 }
        yield draw('begin', `Wanted is the first second at which all ${n} islands hang together. Sort the banks by the second in which they fall dry.`, 0)
        for (let k = 1; k <= rows.length; k++) {
          const [a, b, second] = rows[k - 1], seen = walk(0, rows.slice(0, k)), left = nodes.filter((x) => !seen.includes(x))
          if (!left.length) { yield draw('yes', `Second ${second}, bank ${a} – ${b}: from 0 you get to all ${n} islands. It is the first time, so the answer is ${second}.`, k, { good: nodes }, [[a, b]]); return second }
          yield draw(['dry', 'walk'], `Second ${second}, bank ${a} – ${b}: from 0 you get to ${seen.length > 1 ? list(seen) : 'no other island'}. ${list(left)} ${left.length > 1 ? 'are' : 'is'} missing, so go on.`, k, { pair: seen, bad: left }, [[a, b]])
        }
        yield draw('never', 'All sandbanks are dry, and still not every island can be reached. The answer is -1.', rows.length, { bad: nodes.filter((x) => !walk(0, rows).includes(x)) })
        return -1
      },
      code: {
        python: `
def all_connected(n, banks):
    if n == 1:                                 #@ alone
        return 0                               #@ alone
    near = [[] for _ in range(n)]
    for a, b, second in sorted(banks, key=lambda bank: bank[2]):   #@ begin
        near[a].append(b)                      #@ dry
        near[b].append(a)                      #@ dry

        seen = {0}                             #@ walk
        line = [0]
        for island in line:                    #@ walk
            for other in near[island]:
                if other not in seen:
                    seen.add(other)
                    line.append(other)
        if len(seen) == n:                     #@ yes
            return second                      #@ yes
    return -1                                  #@ never
`,
        js: `
function allConnected(n, banks) {
  if (n === 1) return 0;                       //@ alone
  const near = Array.from({ length: n }, () => []);
  const order = [...banks].sort((x, y) => x[2] - y[2]);  //@ begin
  for (const [a, b, second] of order) {
    near[a].push(b);                           //@ dry
    near[b].push(a);                           //@ dry

    const seen = new Set([0]);                 //@ walk
    for (const island of seen) {               //@ walk
      for (const other of near[island]) seen.add(other);
    }
    if (seen.size === n) return second;        //@ yes
  }
  return -1;                                   //@ never
}
`,
        java: `
import java.util.*;

class Solution {
  static int allConnected(int n, int[][] banks) {
    if (n == 1) return 0;                      //@ alone
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    int[][] order = banks.clone();
    Arrays.sort(order, (x, y) -> x[2] - y[2]); //@ begin
    for (int[] bank : order) {
      near.get(bank[0]).add(bank[1]);          //@ dry
      near.get(bank[1]).add(bank[0]);          //@ dry

      boolean[] seen = new boolean[n];
      seen[0] = true;
      List<Integer> line = new ArrayList<>(List.of(0));  //@ walk
      for (int k = 0; k < line.size(); k++) {  //@ walk
        for (int other : near.get(line.get(k))) {
          if (!seen[other]) {
            seen[other] = true;
            line.add(other);
          }
        }
      }
      if (line.size() == n) return bank[2];    //@ yes
    }
    return -1;                                 //@ never
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int allConnected(int n, vector<vector<int>> banks) {
  if (n == 1) return 0;                        //@ alone
  vector<vector<int>> near(n);
  sort(banks.begin(), banks.end(),             //@ begin
       [](const auto& x, const auto& y) { return x[2] < y[2]; });
  for (const auto& bank : banks) {
    near[bank[0]].push_back(bank[1]);          //@ dry
    near[bank[1]].push_back(bank[0]);          //@ dry

    vector<bool> seen(n, false);
    seen[0] = true;
    vector<int> line{0};                       //@ walk
    for (size_t k = 0; k < line.size(); k++) { //@ walk
      for (int other : near[line[k]]) {
        if (!seen[other]) {
          seen[other] = true;
          line.push_back(other);
        }
      }
    }
    if ((int)line.size() == n) return bank[2]; //@ yes
  }
  return -1;                                   //@ never
}
`,
      },
    },
    {
      id: 'halve-the-moments',
      name: 'Halve the moments that are left',
      time: 'O((n + m) · log m)', space: 'O(n + m)',
      cost: 'Each walk halves the number of moments that are left. For 20,000 sandbanks that makes 15 walks and not 20,000.',
      idea: [
        'The water only falls, so what is connected stays connected. Up to some second the answer is no, and from then on it is always yes. Wanted is the first yes.',
        'So sort the moments and ask at the one in the middle: take only the banks that are dry by then, and walk from island 0. If you get everywhere, the first yes is here or further to the left. If not, it is further to the right. Either way half of the moments is out.',
        'Ask at the very last moment first. If the answer is no even there, it is -1.',
      ],
      right: 'A later moment has all sandbanks of an earlier one and perhaps some more. So a no in the middle rules out everything to its left as well, and a yes makes everything to its right too late. The first yes is never thrown away, and it is what is left when only one moment remains.',
      use: 'Whenever something can be checked quickly and, once true, stays true. It needs no structure for groups, only a walk with a limit.',
      views: { sea: { type: 'graph', label: 'the walk over banks that are dry by then' }, order: { type: 'row', label: 'the moments, sorted: red says no, green yes', index: false } },
      *steps({ n, banks }) {
        const nodes = upTo(n), pos = spotsOf(banks), moments = bySecond(banks).map((x) => x[2]), last = moments.length - 1, no = new Set(), yes = new Set()
        const draw = (at, say, limit, ends = {}, now) => {
          const open = banks.filter((x) => x[2] <= limit).map(([a, b]) => [a, b]), seen = walk(0, open), all = seen.length === n
          return { at, say, sea: { nodes, edges: banks, pos, tone: limit ? { [all ? 'good' : 'pair']: seen, ...(!all && { bad: nodes.filter((x) => !seen.includes(x)) }) } : {}, paths: { gone: banks.filter((x) => x[2] > limit).map(([a, b]) => [a, b]) } }, order: { cells: moments, at: ends, tone: { bad: [...no], good: [...yes], ...(now !== undefined && { now: [now] }) } } }
        }
        if (n === 1) { yield { ...draw('one', 'There is only one island, so everybody is together from the start: 0.', 0) }; return 0 }
        const reached = (limit) => walk(0, banks.filter((x) => x[2] <= limit))
        if (last < 0 || reached(moments[last]).length < n) {
          upTo(last + 1).forEach((i) => no.add(i))
          yield draw(['all', 'never'], 'Ask at the last moment first. Even with all banks dry some island is out of reach, so the answer is -1.', moments[last] ?? 0)
          return -1
        }
        yes.add(last)
        yield draw('all', `Wanted is the first second at which all ${n} islands hang together. With all banks dry, after ${moments[last]} seconds, they do. So there is an answer.`, moments[last])
        let low = 0, high = last
        while (low < high) {
          const mid = (low + high) >> 1, seen = reached(moments[mid]), left = nodes.filter((x) => !seen.includes(x))
          if (left.length) {
            for (let i = low; i <= mid; i++) no.add(i)
            yield draw(['ask', 'right'], `Second ${moments[mid]}, in the middle: ${list(left)} ${left.length > 1 ? 'are' : 'is'} out of reach. No, and before that even fewer banks were dry. So look to the right.`, moments[mid], { low, high, mid })
            low = mid + 1
          } else {
            for (let i = mid; i <= high; i++) yes.add(i)
            yield draw(['ask', 'left'], `Second ${moments[mid]}, in the middle: you get everywhere. Yes, and later on too. So look only at this moment and to the left.`, moments[mid], { low, high, mid })
            high = mid
          }
        }
        yes.add(low)
        yield draw('found', `Only second ${moments[low]} is left. It is the first yes, so this is the answer.`, moments[low], { low })
        return moments[low]
      },
      code: {
        python: `
def all_connected(n, banks):
    if n == 1:
        return 0                               #@ one
    near = [[] for _ in range(n)]
    for a, b, second in banks:
        near[a].append((b, second))
        near[b].append((a, second))

    def connected(limit):
        seen = {0}
        line = [0]
        for island in line:
            for other, second in near[island]:
                if second <= limit and other not in seen:
                    seen.add(other)
                    line.append(other)
        return len(seen) == n

    moments = sorted(second for _, _, second in banks)
    if not moments or not connected(moments[-1]):        #@ all
        return -1                              #@ never
    low, high = 0, len(moments) - 1
    while low < high:
        mid = (low + high) // 2
        if connected(moments[mid]):            #@ ask
            high = mid                         #@ left
        else:
            low = mid + 1                      #@ right
    return moments[low]                        #@ found
`,
        js: `
function allConnected(n, banks) {
  if (n === 1) return 0;                       //@ one
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, second] of banks) {
    near[a].push([b, second]);
    near[b].push([a, second]);
  }

  function connected(limit) {
    const seen = new Set([0]);
    for (const island of seen) {
      for (const [other, second] of near[island]) {
        if (second <= limit) seen.add(other);
      }
    }
    return seen.size === n;
  }

  const moments = banks.map((bank) => bank[2]).sort((x, y) => x - y);
  if (!moments.length || !connected(moments[moments.length - 1])) return -1;   //@ all never
  let low = 0, high = moments.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (connected(moments[mid])) {             //@ ask
      high = mid;                              //@ left
    } else {
      low = mid + 1;                           //@ right
    }
  }
  return moments[low];                         //@ found
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;

  static boolean connected(int n, int limit) {
    boolean[] seen = new boolean[n];
    seen[0] = true;
    List<Integer> line = new ArrayList<>(List.of(0));
    for (int k = 0; k < line.size(); k++) {
      for (int[] bank : near.get(line.get(k))) {
        if (bank[1] <= limit && !seen[bank[0]]) {
          seen[bank[0]] = true;
          line.add(bank[0]);
        }
      }
    }
    return line.size() == n;
  }

  static int allConnected(int n, int[][] banks) {
    if (n == 1) return 0;                      //@ one
    near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    int[] moments = new int[banks.length];
    for (int i = 0; i < banks.length; i++) {
      int a = banks[i][0], b = banks[i][1];
      moments[i] = banks[i][2];
      near.get(a).add(new int[] {b, moments[i]});
      near.get(b).add(new int[] {a, moments[i]});
    }

    Arrays.sort(moments);
    int low = 0, high = moments.length - 1;
    if (high < 0 || !connected(n, moments[high])) return -1;   //@ all never
    while (low < high) {
      int mid = (low + high) / 2;
      if (connected(n, moments[mid])) {        //@ ask
        high = mid;                            //@ left
      } else {
        low = mid + 1;                         //@ right
      }
    }
    return moments[low];                       //@ found
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

bool connected(const vector<vector<pair<int, int>>>& near, int limit) {
  vector<bool> seen(near.size(), false);
  seen[0] = true;
  vector<int> line{0};
  for (size_t k = 0; k < line.size(); k++) {
    for (auto [other, second] : near[line[k]]) {
      if (second <= limit && !seen[other]) {
        seen[other] = true;
        line.push_back(other);
      }
    }
  }
  return line.size() == near.size();
}

int allConnected(int n, const vector<vector<int>>& banks) {
  if (n == 1) return 0;                        //@ one
  vector<vector<pair<int, int>>> near(n);
  vector<int> moments;
  for (const auto& bank : banks) {
    near[bank[0]].push_back({bank[1], bank[2]});
    near[bank[1]].push_back({bank[0], bank[2]});
    moments.push_back(bank[2]);
  }

  sort(moments.begin(), moments.end());
  int low = 0, high = (int)moments.size() - 1;
  if (high < 0 || !connected(near, moments[high])) return -1;   //@ all never
  while (low < high) {
    int mid = (low + high) / 2;
    if (connected(near, moments[mid])) {       //@ ask
      high = mid;                              //@ left
    } else {
      low = mid + 1;                           //@ right
    }
  }
  return moments[low];                         //@ found
}
`,
      },
    },
    {
      id: 'count-the-groups-down',
      name: 'Count the groups down to one',
      time: 'O(n + m log m)', space: 'O(n + m)',
      cost: 'Nearly all the time goes into sorting the m banks, and the sorted copy needs m places. After that each bank costs two short ways up to a top.',
      idea: [
        'At high tide each island is a group of its own, so there are n groups. A sandbank between two different groups joins them, and there is one group less. A bank inside a group changes nothing.',
        'So take the banks in their order and only count: `groups` begins at n and has to come down to 1. The bank that makes it 1 falls dry at the second you are looking for.',
        'To see whether two islands are in one group, let every island point to a `parent` in its group, and follow the pointers up to the top. Same top, same group. To join two groups, let one top point to the other.',
      ],
      right: 'All islands hang together exactly when only one group is left. The number of groups changes by 1 at each useful bank and never grows again, so it reaches 1 at one single moment: with the bank number n - 1 of the useful ones. Before that moment at least two groups had no way to each other.',
      use: 'The usual choice when links only get added. It also tells after every bank how many groups are left, without any walk.',
      views: { sea: { type: 'graph', label: 'the two groups that a bank touches' }, tops: { type: 'row', label: 'for each island: the top of its group' }, order: { type: 'row', label: 'seconds, sorted: faint ones joined nothing', index: false } },
      *steps({ n, banks }) {
        const nodes = upTo(n), pos = spotsOf(banks), rows = bySecond(banks), parent = [...nodes], used = [], idle = []
        const top = (x) => { while (parent[x] !== x) x = parent[x]; return x }
        const group = (x) => nodes.filter((i) => top(i) === top(x))
        let groups = n
        const draw = (at, say, k, tone = {}, now = []) => ({ at, say, vars: { groups }, tops: { cells: nodes.map(top), tone }, sea: { nodes, edges: banks, pos, tone, paths: { now, gone: [...rows.slice(k), ...idle.map((i) => rows[i])].map(([a, b]) => [a, b]).filter(([a, b]) => !now.some(([x, y]) => x === a && y === b)) } }, order: { cells: rows.map((x) => x[2]), tone: { gone: idle, kept: used, ...(k && { now: [k - 1] }), ...(at.includes('done') && { good: [k - 1] }) } } })
        if (n === 1) { yield draw('begin', 'There is only one island and one group, so the answer is 0.', 0, { good: [0] }); return 0 }
        yield draw('begin', `Wanted is the second at which one group is left. At high tide there are ${n}: each island is alone and its own top.`, 0)
        for (let k = 1; k <= rows.length; k++) {
          const [a, b, second] = rows[k - 1], [x, y] = [top(a), top(b)]
          if (x === y) { idle.push(k - 1); yield draw(['next', 'tops'], `Second ${second}, bank ${a} – ${b}: both have the top ${x}, so they are in one group already. Still ${groups} groups.`, k, { gone: group(a) }, [[a, b]]); continue }
          const left = group(a), right = group(b)
          parent[x] = y
          groups--
          used.push(k - 1)
          if (groups === 1) { yield draw(['tops', 'join', 'done'], `Second ${second}, bank ${a} – ${b}: tops ${x} and ${y}. Joining them leaves a single group, so the answer is ${second}.`, k, { good: nodes }, [[a, b]]); return second }
          yield draw(['tops', 'join'], `Second ${second}, bank ${a} – ${b}: tops ${x} and ${y}, two groups. Let ${x} point to ${y}. One group less, ${groups} are left.`, k, { now: left, pair: right }, [[a, b]])
        }
        yield draw('never', `All banks are dry and ${groups} groups are left. They will never meet, so the answer is -1.`, rows.length, { bad: nodes })
        return -1
      },
      code: {
        python: `
def all_connected(n, banks):
    parent = list(range(n))                    #@ begin
    groups = n                                 #@ begin
    if groups == 1:
        return 0

    def top(island):
        while parent[island] != island:
            parent[island] = parent[parent[island]]
            island = parent[island]
        return island

    for a, b, second in sorted(banks, key=lambda bank: bank[2]):   #@ next
        x, y = top(a), top(b)                  #@ tops
        if x != y:
            parent[x] = y                      #@ join
            groups -= 1                        #@ join
            if groups == 1:
                return second                  #@ done
    return -1                                  #@ never
`,
        js: `
function allConnected(n, banks) {
  const parent = Array.from({ length: n }, (_, i) => i); //@ begin
  let groups = n;                              //@ begin
  if (groups === 1) return 0;

  function top(island) {
    while (parent[island] !== island) {
      parent[island] = parent[parent[island]];
      island = parent[island];
    }
    return island;
  }

  const order = [...banks].sort((x, y) => x[2] - y[2]);
  for (const [a, b, second] of order) {        //@ next
    const x = top(a), y = top(b);              //@ tops
    if (x !== y) {
      parent[x] = y;                           //@ join
      groups--;                                //@ join
      if (groups === 1) return second;         //@ done
    }
  }
  return -1;                                   //@ never
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] parent;

  static int top(int island) {
    while (parent[island] != island) {
      parent[island] = parent[parent[island]];
      island = parent[island];
    }
    return island;
  }

  static int allConnected(int n, int[][] banks) {
    parent = new int[n];
    for (int i = 0; i < n; i++) parent[i] = i; //@ begin
    int groups = n;                            //@ begin
    if (groups == 1) return 0;

    int[][] order = banks.clone();
    Arrays.sort(order, (x, y) -> x[2] - y[2]);
    for (int[] bank : order) {                 //@ next
      int x = top(bank[0]), y = top(bank[1]);  //@ tops
      if (x != y) {
        parent[x] = y;                         //@ join
        groups--;                              //@ join
        if (groups == 1) return bank[2];       //@ done
      }
    }
    return -1;                                 //@ never
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int top(vector<int>& parent, int island) {
  while (parent[island] != island) {
    parent[island] = parent[parent[island]];
    island = parent[island];
  }
  return island;
}

int allConnected(int n, vector<vector<int>> banks) {
  vector<int> parent(n);
  for (int i = 0; i < n; i++) parent[i] = i;   //@ begin
  int groups = n;                              //@ begin
  if (groups == 1) return 0;

  sort(banks.begin(), banks.end(),
       [](const auto& x, const auto& y) { return x[2] < y[2]; });
  for (const auto& bank : banks) {             //@ next
    int x = top(parent, bank[0]), y = top(parent, bank[1]);   //@ tops
    if (x != y) {
      parent[x] = y;                           //@ join
      groups--;                                //@ join
      if (groups == 1) return bank[2];         //@ done
    }
  }
  return -1;                                   //@ never
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Waits until every island has a dry sandbank',
      js: `
function allConnected(n, banks) {
  if (n === 1) return 0;
  const first = Array(n).fill(Infinity);
  for (const [a, b, second] of banks) { first[a] = Math.min(first[a], second); first[b] = Math.min(first[b], second); }
  const last = Math.max(...first);
  return last === Infinity ? -1 : last;
}
`,
    },
    {
      name: 'Takes the second of the sandbank number n - 1',
      js: `
function allConnected(n, banks) {
  if (n === 1) return 0;
  const seconds = banks.map((x) => x[2]).sort((a, b) => a - b);
  return seconds.length < n - 1 ? -1 : seconds[n - 2];
}
`,
    },
    {
      name: 'Joins the groups, but does not sort the sandbanks first',
      js: `
function allConnected(n, banks) {
  if (n === 1) return 0;
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let groups = n;
  for (const [a, b, second] of banks) {
    if (top(a) !== top(b)) { parent[top(a)] = top(b); if (--groups === 1) return second; }
  }
  return -1;
}
`,
    },
    {
      name: 'Forgets that some islands may never be reached',
      js: `
function allConnected(n, banks) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let answer = 0;
  for (const [a, b, second] of [...banks].sort((x, y) => x[2] - y[2])) {
    if (top(a) !== top(b)) { parent[top(a)] = top(b); answer = second; }
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at each island on its own', text: 'That no island is alone any more does not mean that all hang together. There can be two pairs with deep water between them. Count groups, not islands without a bank.', wrong: 'Waits until every island has a dry sandbank', shows: { n: 4, banks: [[0, 1, 5], [2, 3, 7], [1, 2, 9]] } },
    { title: 'Counting banks instead of joins', text: 'It is true that n islands need at least n - 1 sandbanks. But a bank between two islands that are together already is wasted. Only those that join two groups count.', wrong: 'Takes the second of the sandbank number n - 1', shows: { n: 4, banks: [[0, 1, 2], [1, 2, 3], [0, 2, 4], [2, 3, 8]] } },
    { title: 'Forgetting to sort', text: 'Joining groups works in any order, but the moment does not. In the wrong order a late bank may do the work of an early one, and the last join says nothing about the time.', wrong: 'Joins the groups, but does not sort the sandbanks first', shows: { n: 3, banks: [[0, 1, 9], [1, 2, 4], [0, 2, 6]] } },
    { title: 'Taking the last join for the answer', text: 'When the list ends, look at the number of groups. If more than one is left, there is no such moment, no matter when the last join took place.', wrong: 'Forgets that some islands may never be reached', shows: { n: 3, banks: [[0, 1, 9]] } },
  ],
  questions: [
    { q: 'What does this have to do with the cheapest network?', a: 'The banks that join two groups are exactly those that a cheapest spanning tree would take, with the seconds as prices. The answer is the largest price in it. No other way to connect everything gets by with a smaller largest price.' },
    { q: 'Why is halving allowed here?', a: 'Because the answers run no, no, no, yes, yes. A bank that is dry stays dry, so a yes never turns back into a no. Wherever that holds, the first yes can be found by asking in the middle.' },
    { q: 'What if links can also disappear again?', a: 'Then neither halving nor joining works, for a yes can become a no later on. In this case walk through the graph after each change, or use a structure that can take joins back.' },
    { q: 'How do I find out who joined last?', a: 'Keep the sandbank with which the number of groups came down to 1. Its two ends are in the two groups that found together last.' },
    { q: 'Do banks of the same second need special care?', a: 'No. In whatever order you take them, they carry the same second. If one of them completes the connection, the answer is this second in any case.' },
  ],
  related: ['largest-group-after-each-link', 'cheapest-network-that-connects-all', 'links-missing-to-connect-everything', 'widest-way'],
}
