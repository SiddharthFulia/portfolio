const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const rising = (xs) => [...xs].sort((a, b) => a - b)
// Sample 1: three stations in a ring, and two more that only write to each other
const SPOTS = { '0,2;2,1;1,0;2,4;4,3;3,4': [[0, 0], [0.8, 1.3], [1.6, 0], [4.6, 0], [3.1, 0]] }
const houseOf = (stations, tubes) => {
  const pos = SPOTS[tubes.join(';')]
  return (tone = {}, paths = {}) => ({ nodes: upTo(stations), edges: tubes, ...(pos?.length === stations ? { pos } : {}), tone, paths })
}
const TUBES = { type: 'graph', directed: true, label: 'stations and tubes' }

export default {
  rank: 17007,
  title: 'Tube post from everywhere to everywhere',
  known: ['checking strong connectivity'],
  also: ['is a directed graph strongly connected', 'can everybody reach everybody', 'two walks, forward and backward'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'strong-components', 'graph-search': 'bfs-and-dfs' },
  tags: ['graph', 'depth-first search', 'strong components'],
  topics: ['graphs', 'graph-traversal'],
  about: 'In an old hospital capsules with letters shoot through tubes, each in one direction only. Can every station write to every other one?',

  task: [
    'An old hospital still has its tube post: capsules with letters shoot through tubes from station to station. The `stations` stations are numbered from 0. Each entry `[a, b]` of `tubes` is a tube from `a` to `b`, and capsules go through it in this direction only.',
    'A letter can pass through several stations. Whoever gets a capsule that is not for him sends it on.',
    'Return `true` if a letter can get from **every** station to **every** other one, otherwise `false`. With only one station the answer is `true`.',
  ],
  call: {
    name: 'everybodyCanWrite',
    takes: {
      stations: { type: 'int', label: 'Stations', min: 1, max: 1000, most: 7 },
      tubes: { type: 'int[][]', label: 'Tubes (from, to)', min: 0, max: 999, least: 0, upTo: 2000, most: 11 },
    },
    gives: 'bool',
    valid({ stations, tubes }) {
      if (tubes.some((t) => t.length !== 2)) return 'Each tube needs two stations, such as [0, 3].'
      const far = tubes.flat().find((s) => s >= stations)
      if (far !== undefined) return `There is no station ${far}. With ${stations} ${stations === 1 ? 'station' : 'stations'} the last one is ${stations - 1}.`
    },
  },
  examples: [
    { in: { stations: 5, tubes: [[0, 2], [2, 1], [1, 0], [2, 4], [4, 3], [3, 4]] }, out: false, why: 'Station 0 can write to everybody. But from 3 and 4 a letter only gets to 4 and 3, and never back to the others.' },
    { in: { stations: 5, tubes: [[1, 0], [0, 3], [3, 1], [0, 4], [4, 2], [2, 0]] }, out: true, why: 'There are two rings, and both pass station 0. From 1 to 2, for example, a letter goes through 0 and 4.' },
    { in: { stations: 4, tubes: [[0, 1], [1, 2], [2, 0]] }, out: false, why: 'The first three can all write to each other. But station 3 has no tube at all.' },
  ],
  limits: [
    { is: '1 to 1,000 stations', so: 'For each station you can look where its letters get to. A function that calls itself may go 1,000 calls deep, and Python stops at about that.' },
    { is: '0 to 2,000 tubes', so: 'A search from one station looks at each tube once at most. That makes up to 2 million looks for all searches together.' },
  ],
  hints: [
    'Begin with a smaller question: where do letters from station 0 get to? A list of stations that are still to be looked at is enough to find out.',
    'You can ask this for each station. If one of them does not reach everybody, the answer is `false`.',
    'It also works with less: if everybody can write to station 0, and station 0 can write to everybody, then how does a letter get from 7 to 5?',
  ],
  asks: {
    views: { house: TUBES },
    *steps({ stations, tubes }) {
      const draw = houseOf(stations, tubes)
      yield { say: 'Five stations. An arrow is a tube, and capsules fly only in its direction.', house: draw() }
      yield { say: 'From 0 a letter gets to 2, and from there to 1 and to 4, and on to 3. So 0 reaches everybody.', house: draw({ now: [0], good: [1, 2, 3, 4] }, { good: [[0, 2], [2, 1], [2, 4], [4, 3]] }) }
      yield { say: 'From 4 a letter gets to 3, and from 3 only back to 4. That is all.', house: draw({ now: [4], good: [3], bad: [0, 1, 2] }, { now: [[4, 3], [3, 4]] }) }
      yield { say: '3 and 4 cannot write to 0, 1 and 2. So the answer is false.', house: draw({ bad: [3, 4] }) }
    },
  },
  hidden: [
    { name: 'Only one station', in: { stations: 1, tubes: [] }, breaks: 'Code that expects a tube. There is nobody to write to, so nothing is missing.', catches: ['Is content with as many tubes as stations'] },
    { name: 'Two stations and one tube', in: { stations: 2, tubes: [[1, 0]] }, breaks: 'Asking only whether everybody can write to station 0. Nobody can write to station 1.', catches: ['Asks only who can write to station 0', 'Lets capsules fly in both directions'] },
    { name: 'Everything leads away from 0', in: { stations: 5, tubes: [[0, 3], [3, 1], [0, 2], [3, 4], [2, 4]] }, breaks: 'Searching only from station 0. It reaches everybody, and nobody can answer.', catches: ['Searches only from station 0', 'Is content with as many tubes as stations', 'Lets capsules fly in both directions'] },
    { name: 'Two rings apart', in: { stations: 6, tubes: [[4, 1], [1, 2], [2, 4], [0, 5], [5, 3], [3, 0]] }, breaks: 'Looking only whether each station has a tube in and a tube out. Here all have both, and the two rings still know nothing of each other.', catches: ['Looks only for a tube in and a tube out'] },
    { name: 'Two rings and one tube between them', in: { stations: 6, tubes: [[0, 1], [1, 0], [5, 4], [4, 3], [3, 2], [2, 5], [4, 0]] }, breaks: 'Asking only whether everybody can write to station 0. They can, but 0 and 1 cannot answer the others.', catches: ['Asks only who can write to station 0', 'Looks only for a tube in and a tube out'] },
    { name: 'The first and the last reach everybody', in: { stations: 5, tubes: [[4, 0], [0, 4], [4, 1], [1, 3], [3, 1], [0, 2], [2, 0]] }, breaks: 'Trying only the first and the last station. Both can write to everybody, but letters from 1 and 3 never get away from these two.', catches: ['Searches only from station 0', 'Looks only for a tube in and a tube out'] },
    { name: 'One ring against the numbers', in: { stations: 7, tubes: [[6, 5], [5, 4], [4, 3], [3, 2], [2, 1], [1, 0], [0, 6]] }, breaks: 'Going on only to higher numbers. There is one ring through all seven stations, and it is enough.' },
    { name: 'A station nobody thinks of', in: { stations: 5, tubes: [[0, 1], [1, 0], [1, 3], [3, 1], [0, 3], [4, 0], [1, 4]] }, breaks: 'Looking only at stations that come up in the list of tubes. Station 2 has no tube, and it counts as well.', catches: ['Forgets stations without a tube', 'Is content with as many tubes as stations'] },
    { name: 'Largest size, a large ring', size: 1000, make: (r, n) => hospital(r, n, 'ring'), breaks: 'A function that calls itself from station to station. The ring is 1,000 stations long.' },
    { name: 'Largest size, two halves', size: 1000, make: (r, n) => hospital(r, n, 'halves'), breaks: 'Searching only from station 0, which reaches everybody. Only one tube joins the halves, and none leads back.', catches: ['Searches only from station 0', 'Looks only for a tube in and a tube out'] },
    { name: 'Largest size, no way into one half', size: 1000, make: (r, n) => hospital(r, n, 'into'), breaks: 'Asking only whether everybody can write to station 0. They can, but nobody from the half of station 0 can write to the other half.', catches: ['Asks only who can write to station 0', 'Looks only for a tube in and a tube out'] },
    { name: 'Largest size, one station without a tube', size: 1000, make: (r, n) => hospital(r, n, 'alone'), breaks: 'Looking only at stations that come up in the list of tubes. One of the 1,000 does not.', catches: ['Forgets stations without a tube', 'Is content with as many tubes as stations'] },
  ],
  random(r, n) {
    if (n) return hospital(r, n, 'ring')
    const stations = r.int(1, 7), order = r.shuffle(upTo(stations)), tubes = []
    const add = (a, b) => { if (a !== b && !tubes.some((t) => t[0] === a && t[1] === b) && (stations > 3 || !tubes.some((t) => t[0] === b && t[1] === a))) tubes.push([a, b]) }
    if (stations > 1 && r.chance(0.75)) for (let i = 0; i < stations; i++) add(order[i], order[(i + 1) % stations])
    for (let k = r.int(0, 4); k > 0; k--) add(r.int(0, stations - 1), r.int(0, stations - 1))
    if (r.chance(0.25)) tubes.splice(0, 1)
    return { stations, tubes: r.shuffle(tubes) }
  },
  worst: (n) => ({ stations: n, tubes: upTo(2 * n).map((i) => [i >> 1, ((i >> 1) + 1 + (i % 2)) % n]) }),

  approaches: [
    {
      id: 'search-from-everywhere',
      name: 'Search from every station',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'One search looks at each of the n stations and m tubes once at most, and there are n searches. For 1,000 stations and 2,000 tubes that is 3 million steps, which is fine here.',
      idea: [
        'Take one station and find out where its letters get to. Put it on a stack. Then take a station from the stack again and again, look along its tubes, and put each station on the stack that you see for the first time.',
        'If this search finds all stations, go on with the next start. If not, the answer is `false`.',
      ],
      right: 'This is the question itself, asked once for each station. A search finds exactly the stations that letters can get to, because it follows every tube of every station it finds. So the answer is `true` only if no start leaves anybody out.',
      use: 'For small networks, and when you also want to know who cannot reach whom.',
      views: { house: TUBES, reached: { type: 'set', label: 'found by this search' } },
      *steps({ stations, tubes }) {
        const draw = houseOf(stations, tubes)
        for (const start of upTo(stations)) {
          const { seen, used } = searchOf(stations, tubes, start), all = seen.length === stations, missing = upTo(stations).filter((s) => !seen.includes(s))
          yield { at: all ? 'start' : ['start', 'missing'], say: all ? `Search from ${start}: ${stations === 1 ? 'there is nobody else' : `it finds all ${stations} stations`}. Go on.` : `Search from ${start}: it finds ${seen.length === 1 ? 'nobody else' : `only ${list(rising(seen.slice(1)))}`}. ${list(missing)} ${missing.length > 1 ? 'are' : 'is'} missing. Return false.`, vars: { start }, house: draw({ now: [start], good: seen.slice(1), bad: missing }, { good: used }), reached: { cells: rising(seen), tone: { now: [start] } } }
          if (!all) return false
        }
        yield { at: 'end', say: `All ${stations === 1 ? 'searches' : `${stations} searches`} found everybody. Return true.`.replace('All searches found', 'The only search found'), vars: {}, house: draw({ good: upTo(stations) }), reached: { cells: upTo(stations), tone: { good: upTo(stations) } } }
        return true
      },
      code: {
        python: `
def everybody_can_write(stations, tubes):
    goals = [[] for _ in range(stations)]
    for a, b in tubes:
        goals[a].append(b)

    def reaches_all(start):
        seen = [False] * stations
        seen[start] = True
        stack = [start]
        found = 1
        while stack:
            for other in goals[stack.pop()]:
                if not seen[other]:
                    seen[other] = True
                    found += 1
                    stack.append(other)
        return found == stations

    for start in range(stations):
        if not reaches_all(start):                #@ start
            return False                          #@ missing
    return True                                   #@ end
`,
        js: `
function everybodyCanWrite(stations, tubes) {
  const goals = Array.from({ length: stations }, () => []);
  for (const [a, b] of tubes) goals[a].push(b);

  function reachesAll(start) {
    const seen = Array(stations).fill(false), stack = [start];
    seen[start] = true;
    let found = 1;
    while (stack.length) {
      for (const other of goals[stack.pop()]) {
        if (seen[other]) continue;
        seen[other] = true;
        found++;
        stack.push(other);
      }
    }
    return found === stations;
  }

  for (let start = 0; start < stations; start++) {
    if (!reachesAll(start)) {                     //@ start
      return false;                               //@ missing
    }
  }
  return true;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean reachesAll(List<List<Integer>> goals, int start) {
    boolean[] seen = new boolean[goals.size()];
    Deque<Integer> stack = new ArrayDeque<>();
    seen[start] = true;
    stack.push(start);
    int found = 1;
    while (!stack.isEmpty()) {
      for (int other : goals.get(stack.pop())) {
        if (seen[other]) continue;
        seen[other] = true;
        found++;
        stack.push(other);
      }
    }
    return found == goals.size();
  }

  static boolean everybodyCanWrite(int stations, int[][] tubes) {
    List<List<Integer>> goals = new ArrayList<>();
    for (int i = 0; i < stations; i++) goals.add(new ArrayList<>());
    for (int[] tube : tubes) goals.get(tube[0]).add(tube[1]);
    for (int start = 0; start < stations; start++) {
      if (!reachesAll(goals, start)) {            //@ start
        return false;                             //@ missing
      }
    }
    return true;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool reachesAll(const vector<vector<int>>& goals, int start) {
  vector<bool> seen(goals.size(), false);
  vector<int> waiting = {start};
  seen[start] = true;
  size_t found = 1;
  while (!waiting.empty()) {
    int station = waiting.back();
    waiting.pop_back();
    for (int other : goals[station]) {
      if (seen[other]) continue;
      seen[other] = true;
      found++;
      waiting.push_back(other);
    }
  }
  return found == goals.size();
}

bool everybodyCanWrite(int stations, const vector<vector<int>>& tubes) {
  vector<vector<int>> goals(stations);
  for (const auto& tube : tubes) goals[tube[0]].push_back(tube[1]);
  for (int start = 0; start < stations; start++) {
    if (!reachesAll(goals, start)) {              //@ start
      return false;                               //@ missing
    }
  }
  return true;                                    //@ end
}
`,
      },
    },
    {
      id: 'there-and-back',
      name: 'Two searches from station 0, there and back',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'There are only two searches, and each looks at every station and every tube once at most. Together that is 6,000 steps instead of 3 million.',
      idea: [
        'Search from station 0 **with** the tubes. This shows to whom station 0 can write.',
        'Then turn all tubes round and search from station 0 once more. What is found now are the stations that can write **to** station 0, because you walk their way backwards.',
        'If both searches find everybody, the answer is `true`.',
      ],
      right: 'If everybody can write to 0, and 0 can write to everybody, then a letter from any station to any other one can go through station 0. So nobody is left out. And if one of the searches misses a station, there is a pair that cannot write: this station and 0, in one direction or the other.',
      use: 'Always when only yes or no is asked for. It is quick for networks with millions of arrows too.',
      views: { house: TUBES, reached: { type: 'set', label: 'found by this search' } },
      *steps({ stations, tubes }) {
        const draw = houseOf(stations, tubes), turned = tubes.map(([a, b]) => [b, a])
        for (const back of [false, true]) {
          const net = back ? turned : tubes, seen = [0], used = [], stack = [0], real = (pairs) => (back ? pairs.map(([a, b]) => [b, a]) : pairs)
          yield { at: back ? 'back' : 'there', say: back ? 'Now the same against the arrows: who can write to station 0?' : 'First search: to whom can station 0 write?', vars: {}, house: draw({ now: [0] }), reached: { cells: [0], tone: { now: [0] } } }
          while (stack.length) {
            const s = stack.pop(), fresh = []
            for (const [a, b] of net) if (a === s && !seen.includes(b)) { seen.push(b); stack.push(b); fresh.push(b); used.push([a, b]) }
            const lead = fresh.length > 1 ? 'Tubes lead' : 'A tube leads'
            yield { at: 'look', say: fresh.length ? (back ? `${lead} from ${list(fresh)} to ${s}, so ${fresh.length > 1 ? 'they' : fresh[0]} can write to 0.` : `${lead} from ${s} to ${list(fresh)}.`) : net.some((t) => t[0] === s) ? `The tubes ${back ? 'to' : 'from'} ${s} show nobody new.` : `No tube leads ${back ? 'to' : 'from'} ${s}.`, vars: {}, house: draw({ now: [s], pair: fresh, good: seen.filter((x) => x !== s && !fresh.includes(x)) }, { good: real(used), now: real(fresh.map((b) => [s, b])) }), reached: { cells: rising(seen), tone: { now: fresh } } }
          }
          const missing = upTo(stations).filter((s) => !seen.includes(s))
          if (missing.length) {
            yield { at: back ? 'missing' : 'left', say: `${list(missing)} ${missing.length > 1 ? 'were' : 'was'} not found. So ${back ? `${missing.length > 1 ? 'they' : 'it'} cannot write to 0` : `0 cannot write to ${missing.length > 1 ? 'them' : 'it'}`}. Return false.`, vars: {}, house: draw({ bad: missing, good: seen }, { good: real(used) }), reached: { cells: rising(seen) } }
            return false
          }
        }
        yield { at: 'end', say: 'Both searches found everybody. Any letter can go through station 0: return true.', vars: {}, house: draw({ good: upTo(stations) }), reached: { cells: upTo(stations), tone: { good: upTo(stations) } } }
        return true
      },
      code: {
        python: `
def everybody_can_write(stations, tubes):
    goals = [[] for _ in range(stations)]
    origins = [[] for _ in range(stations)]
    for a, b in tubes:
        goals[a].append(b)
        origins[b].append(a)

    def finds_all(near):
        seen = [False] * stations
        seen[0] = True
        stack = [0]
        found = 1
        while stack:
            for other in near[stack.pop()]:       #@ look
                if not seen[other]:
                    seen[other] = True
                    found += 1
                    stack.append(other)
        return found == stations

    if not finds_all(goals):                      #@ there
        return False                              #@ left
    if not finds_all(origins):                    #@ back
        return False                              #@ missing
    return True                                   #@ end
`,
        js: `
function everybodyCanWrite(stations, tubes) {
  const goals = Array.from({ length: stations }, () => []);
  const origins = Array.from({ length: stations }, () => []);
  for (const [a, b] of tubes) {
    goals[a].push(b);
    origins[b].push(a);
  }

  function findsAll(near) {
    const seen = Array(stations).fill(false), stack = [0];
    seen[0] = true;
    let found = 1;
    while (stack.length) {
      for (const other of near[stack.pop()]) {    //@ look
        if (seen[other]) continue;
        seen[other] = true;
        found++;
        stack.push(other);
      }
    }
    return found === stations;
  }

  if (!findsAll(goals)) return false;             //@ there left
  if (!findsAll(origins)) return false;           //@ back missing
  return true;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean findsAll(List<List<Integer>> near) {
    boolean[] seen = new boolean[near.size()];
    Deque<Integer> stack = new ArrayDeque<>();
    seen[0] = true;
    stack.push(0);
    int found = 1;
    while (!stack.isEmpty()) {
      for (int other : near.get(stack.pop())) {   //@ look
        if (seen[other]) continue;
        seen[other] = true;
        found++;
        stack.push(other);
      }
    }
    return found == near.size();
  }

  static boolean everybodyCanWrite(int stations, int[][] tubes) {
    List<List<Integer>> goals = new ArrayList<>(), origins = new ArrayList<>();
    for (int i = 0; i < stations; i++) {
      goals.add(new ArrayList<>());
      origins.add(new ArrayList<>());
    }
    for (int[] tube : tubes) {
      goals.get(tube[0]).add(tube[1]);
      origins.get(tube[1]).add(tube[0]);
    }
    if (!findsAll(goals)) return false;           //@ there left
    if (!findsAll(origins)) return false;         //@ back missing
    return true;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool findsAll(const vector<vector<int>>& near) {
  vector<bool> seen(near.size(), false);
  vector<int> waiting = {0};
  seen[0] = true;
  size_t found = 1;
  while (!waiting.empty()) {
    int station = waiting.back();
    waiting.pop_back();
    for (int other : near[station]) {             //@ look
      if (seen[other]) continue;
      seen[other] = true;
      found++;
      waiting.push_back(other);
    }
  }
  return found == near.size();
}

bool everybodyCanWrite(int stations, const vector<vector<int>>& tubes) {
  vector<vector<int>> goals(stations), origins(stations);
  for (const auto& tube : tubes) {
    goals[tube[0]].push_back(tube[1]);
    origins[tube[1]].push_back(tube[0]);
  }
  if (!findsAll(goals)) return false;             //@ there left
  if (!findsAll(origins)) return false;           //@ back missing
  return true;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Searches only from station 0', js: postWith({ answer: 'finds(goals, 0)' }) },
    { name: 'Asks only who can write to station 0', js: postWith({ answer: 'finds(origins, 0)' }) },
    { name: 'Lets capsules fly in both directions', js: postWith({ both: 'goals[b].push(a);', answer: 'finds(goals, 0)' }) },
    { name: 'Looks only for a tube in and a tube out', js: postWith({ answer: 'stations === 1 || goals.every((x, i) => x.length && origins[i].length)' }) },
    { name: 'Forgets stations without a tube', js: postWith({ count: 'goals.filter((x, i) => x.length || origins[i].length).length || 1', answer: 'finds(goals, tubes[0]?.[0] ?? 0) && finds(origins, tubes[0]?.[0] ?? 0)' }) },
    { name: 'Is content with as many tubes as stations', js: postWith({ answer: 'tubes.length >= stations' }) },
  ],
  mistakes: [
    { title: 'Only one search', text: 'From station 0 everything can be reached, and still a letter may never come back. One search shows half of the answer. The other half is a search **against** the tubes.', wrong: 'Searches only from station 0', shows: { stations: 3, tubes: [[0, 1], [0, 2], [1, 2]] } },
    { title: 'A tube in and a tube out is not enough', text: 'A station without a tube out cannot write, that is true. But two rings that have nothing to do with each other pass this test as well. You have to follow the tubes, and not only count them.', wrong: 'Looks only for a tube in and a tube out', shows: { stations: 4, tubes: [[0, 2], [2, 0], [1, 3], [3, 1]] } },
    { title: 'Counting the wrong number of stations', text: 'If you collect the stations from the list of tubes, one without any tube is never counted. Compare what you found with `stations`.', wrong: 'Forgets stations without a tube', shows: { stations: 5, tubes: [[0, 1], [1, 0], [1, 2], [2, 1]] } },
  ],
  questions: [
    { q: 'Why may the second search begin at station 0 again?', a: 'Because one station in the middle is enough. Every letter can take the way through it. Any other station would do as well, if both searches begin at the same one.' },
    { q: 'And if the answer is false, who belongs together?', a: 'Then the stations fall into groups, and inside a group everybody can write to everybody. There is a walk that finds all groups in one go, also in time O(n + m). Some programs do it with two walks, one with the arrows and one against them.' },
    { q: 'How few tubes are enough for n stations?', a: 'One ring through all of them, so n tubes. With fewer there is a station that no tube leaves, unless there is only one station. But n tubes are no guarantee, they also have to lie in the right way.' },
    { q: 'Does it matter whether I use a stack or a queue?', a: 'Not here. Both find the same stations, only in another order. With a queue you also learn how many tubes a letter has to take at least.' },
  ],
  related: ['strongly-connected-groups', 'fewest-arrows-until-all-are-connected', 'do-the-maps-lead-to-every-island', 'one-way-streets-that-cut-nobody-off'],
}

/** Stations that one search finds, and the tubes it used. */
function searchOf(stations, tubes, start) {
  const seen = [start], used = [], stack = [start]
  while (stack.length) { const s = stack.pop(); for (const [a, b] of tubes) if (a === s && !seen.includes(b)) { seen.push(b); stack.push(b); used.push([a, b]) } }
  return { seen, used }
}
/** Twice as many tubes as stations. A ring through all, or two halves with one tube between them, or a ring that leaves one out. */
function hospital(r, n, kind) {
  const order = [0, ...r.shuffle(upTo(n).slice(1))], half = n >> 1, tubes = []
  const groups = kind === 'halves' || kind === 'into' ? [order.slice(0, half), order.slice(half)] : [kind === 'alone' ? order.slice(0, -1) : order]
  for (const g of groups) for (let i = 0; i < g.length && g.length > 1; i++) tubes.push([g[i], g[(i + 1) % g.length]])
  if (groups[1]) tubes.push([r.pick(groups[kind === 'into' ? 1 : 0]), r.pick(groups[kind === 'into' ? 0 : 1])])
  while (n > 1 && tubes.length < 2 * n) { const g = r.pick(groups); tubes.push([r.pick(g), r.pick(g)]) }
  return { stations: n, tubes: r.shuffle(tubes) }
}
// The quick way with one thing changed, for the answers that are wrong
function postWith({ both = '', count = 'stations', answer }) {
  return `
function everybodyCanWrite(stations, tubes) {
  const goals = Array.from({ length: stations }, () => []), origins = Array.from({ length: stations }, () => []);
  for (const [a, b] of tubes) { goals[a].push(b); origins[b].push(a); ${both} }
  const all = ${count};
  const finds = (near, start) => {
    const seen = new Set([start]), stack = [start];
    while (stack.length) for (const other of near[stack.pop()]) if (!seen.has(other)) { seen.add(other); stack.push(other); }
    return seen.size === all;
  };
  return Boolean(${answer});
}
`
}
