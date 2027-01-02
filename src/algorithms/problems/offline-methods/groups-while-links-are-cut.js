const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const networks = (k) => (k === 1 ? 'one network' : `${k} networks`)
// The computers of the first sample: two triangles, a bridge between them, and one that stands alone. All others in a ring
const spots = (n) => range(0, n).map((i) => (n === 7 ? [[0, 0], [0, 1], [0.8, 0.5], [1.9, 0.5], [2.7, 0], [2.7, 1], [1.35, 1]][i] : [1.6 * Math.sin((2 * Math.PI * i) / n), -0.7 * Math.cos((2 * Math.PI * i) / n)]))
// The networks that are left, each as a sorted list of computers
function networksOf(computers, lines) {
  const seen = Array(computers).fill(false), groups = []
  for (let s = 0; s < computers; s++) {
    if (seen[s]) continue
    const group = [s]
    seen[s] = true
    for (const x of group) for (const [a, b] of lines) {
      const y = a === x ? b : b === x ? a : -1
      if (y >= 0 && !seen[y]) { seen[y] = true; group.push(y) }
    }
    groups.push(group.sort((a, b) => a - b))
  }
  return groups
}
const TONES = ['pair', 'kept', 'good']
// The room with the cables that are plugged in. Each network gets a colour, as far as there are some
function room(computers, cables, plugged, { now, cut } = {}) {
  const lines = plugged.map((c) => cables[c]), tone = {}
  networksOf(computers, lines).filter((g) => g.length > 1).slice(0, 3).forEach((g, k) => { tone[TONES[k]] = g })
  return { nodes: range(0, computers), pos: spots(computers), edges: cut === undefined ? lines : [...lines, cables[cut]], tone, paths: { ...(now === undefined ? {} : { now: [cables[now]] }), ...(cut === undefined ? {} : { bad: [cables[cut]] }) } }
}

// The quick way once more, with one slip in it: what people hand in who know the method and miss a detail
const slip = ({ left = 'computers', begin = 'if (!gone.has(c)) plug(c);', order = 'answers' }) => `
function networksLeft(computers, cables, pulled) {
  const parent = Array.from({ length: computers }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  let networks = ${left};
  const plug = (c) => {
    const a = top(cables[c][0]), b = top(cables[c][1]);
    if (a === b) return;
    parent[a] = b;
    networks--;
  };
  const gone = new Set(pulled), answers = new Array(pulled.length).fill(0);
  for (let c = 0; c < cables.length; c++) ${begin}
  for (let k = pulled.length - 1; k >= 0; k--) {
    answers[k] = networks;
    plug(pulled[k]);
  }
  return ${order};
}
`

export default {
  rank: 29018,
  title: 'Groups while links are cut',
  known: ['union-find', 'reverse processing'],
  also: ['offline edge deletion', 'decremental connectivity', 'number of components after each removal', 'reverse dsu'],
  level: 'medium',
  sections: ['graph-search'],
  parts: { 'offline-methods': 'offline-union-find' },
  tags: ['union-find', 'offline queries', 'graph', 'counting'],
  topics: ['dsu', 'graph-traversal'],
  about: 'An old computer room is taken apart, one cable after the other. Into how many networks has it fallen after each one?',

  task: [
    'An old computer room has `computers` machines, numbered from 0. Cable `c` joins the two machines `cables[c] = [a, b]`, and two machines may be joined by more than one cable. Machines that can reach each other over any number of cables form a network. A machine without a cable is a network of its own.',
    'The room is being cleared. `pulled` names the cables that are pulled out, in this order. Each of them is pulled only once, and some may stay in until the end.',
    'Return after each cable how many networks there are at that moment.',
  ],
  call: {
    name: 'networksLeft',
    takes: {
      computers: { type: 'int', label: 'Computers', min: 2, max: 200000, most: 8 },
      cables: { type: 'int[][]', label: 'Cables', min: 0, max: 199999, least: 1, upTo: 200000, most: 9 },
      pulled: { type: 'int[]', label: 'Numbers of the pulled cables', min: 0, max: 199999, least: 1, upTo: 200000, most: 9 },
    },
    gives: 'int[]',
    valid({ computers, cables, pulled }) {
      if (cables.some((c) => c.length !== 2)) return 'Cables: each one has two ends, such as [0, 3].'
      const far = cables.flat().find((x) => x >= computers)
      if (far !== undefined) return `Cables: there is no computer ${far}. The last one is ${computers - 1}.`
      if (cables.some(([a, b]) => a === b)) return 'Cables: no cable leads back to the same computer.'
      if (pulled.some((c) => c >= cables.length)) return `Pulled: the last cable has the number ${cables.length - 1}.`
      if (new Set(pulled).size < pulled.length) return 'Pulled: each cable can be pulled out only once.'
    },
  },
  examples: [
    { in: { computers: 7, cables: [[0, 1], [1, 2], [0, 2], [2, 3], [3, 4], [4, 5], [3, 5]], pulled: [0, 3, 1, 5] }, out: [2, 3, 4, 4], why: 'Computer 6 never had a cable, so there are two networks at first. Without cable 0 the machines 0 and 1 still meet over 2. Cable 3 is the only way from 2 to 3, so there are three. Cable 1 cuts off computer 1. After cable 5 machines 4 and 5 still meet over 3.' },
    { in: { computers: 3, cables: [[0, 1], [1, 2]], pulled: [1, 0] }, out: [2, 3], why: 'There is no way round here, so each cable makes one network more.' },
  ],
  limits: [
    { is: '2 to 200,000 computers', so: 'The machines without a cable count as well, each as a network.' },
    { is: '1 to 200,000 cables, and any number of them is pulled', so: 'Searching the whole room after each cable takes up to 80 billion steps.' },
  ],
  hints: [
    'Pulling a cable makes one network more, or none. To know which, you have to find out whether there is another way. What about plugging one in?',
    'Plugging in is quick to judge: either both ends are in the same network already, or two networks become one. Groups with a name for each do that in a few steps.',
    'So let the film run backwards. Which cables are in when it begins? And at which moment do you write down the number?',
  ],
  asks: {
    views: { room: { type: 'graph', label: 'one colour for each network' }, answers: { type: 'row', label: 'answers' } },
    *steps({ computers, cables, pulled }) {
      let plugged = range(0, cables.length), before = networksOf(computers, cables).length
      const answers = []
      yield { say: `${computers} computers and ${cables.length} cables: ${networks(before)} at the beginning.`, room: room(computers, cables, plugged), answers: { cells: [] } }
      for (const c of pulled.slice(0, 7)) {
        plugged = plugged.filter((x) => x !== c)
        const now = networksOf(computers, plugged.map((x) => cables[x])).length, [a, b] = cables[c]
        answers.push(now)
        yield { say: `Cable ${c} between ${a} and ${b} is pulled out. ${now > before ? `There is no other way, so the network falls apart: ${now}.` : `They still reach each other another way, so it stays at ${now}.`}`, room: room(computers, cables, plugged, { cut: c }), answers: { cells: [...answers], tone: { now: [answers.length - 1] } } }
        before = now
      }
    },
  },
  hidden: [
    { name: 'One cable', in: { computers: 2, cables: [[1, 0]], pulled: [0] }, breaks: 'Writing down the number before the cable is out. Afterwards both computers are alone, so there are two networks.' },
    { name: 'Two cables side by side', in: { computers: 2, cables: [[0, 1], [0, 1]], pulled: [1, 0] }, breaks: 'Counting one more network for each cable. The second one joins the same two computers, so the first pull changes nothing.', catches: ['Counts one more for each cable'] },
    { name: 'Cables that stay', in: { computers: 4, cables: [[0, 1], [1, 2], [2, 3]], pulled: [1] }, breaks: 'Beginning backwards with no cable at all. Two of the three are never pulled and have to be in from the start.', catches: ['Forgets the cables that stay'] },
    { name: 'Alone from the beginning', in: { computers: 5, cables: [[3, 1]], pulled: [0] }, breaks: 'Counting only computers that have a cable. Three of them never had one, and each is a network.', catches: ['Forgets computers without a cable'] },
    { name: 'A chain from the left', in: { computers: 4, cables: [[0, 1], [1, 2], [2, 3]], pulled: [0, 1, 2] }, breaks: 'Returning the answers in the order in which they are found backwards. They have to go up here: 2, 3, 4.', catches: ['Returns the answers from last to first'] },
    { name: 'A ring opens, then breaks', in: { computers: 5, cables: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]], pulled: [2, 4, 0] }, breaks: 'Counting one more network for each cable. The first pull only opens the ring.', catches: ['Counts one more for each cable'] },
    { name: 'Largest size, one long chain', size: 200000, make: (r, n) => ({ computers: n, cables: range(0, n - 1).map((i) => [i, i + 1]), pulled: r.shuffle(range(0, n - 1)) }), want: ({ pulled }) => pulled.map((_, k) => k + 2), breaks: 'Searching the room again after each cable. And groups without short ways to the top turn into a chain of 200,000 themselves.', catches: ['search-the-room-again', 'Returns the answers from last to first'] },
    { name: 'Largest size, half of them stay', size: 200000, make: (r, n) => ({ computers: n, cables: range(0, n).map(() => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] }), pulled: r.shuffle(range(0, n)).slice(0, n >> 1) }), breaks: 'Beginning backwards with no cable at all. 100,000 cables are never pulled here.', catches: ['search-the-room-again', 'Forgets the cables that stay'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Searching the room again after each cable: 200,000 times up to 400,000 machines and cables.', catches: ['search-the-room-again', 'Counts one more for each cable'] },
  ],
  random(r, size) {
    const computers = size ?? r.int(2, 7), count = size ?? r.int(1, 9)
    const cables = r.list(count, () => { const a = r.int(0, computers - 1); return [a, (a + r.int(1, computers - 1)) % computers] })
    return { computers, cables, pulled: r.shuffle(range(0, count)).slice(0, size ? count : r.int(1, count)) }
  },
  worst(size) {
    const n = Math.max(2, size)
    return { computers: n, cables: range(0, size).map((i) => [i % n, (i + 1) % n]), pulled: range(0, size) }
  },

  approaches: [
    {
      id: 'search-the-room-again',
      name: 'Search the room after each cable',
      time: 'O(q · (n + m))', space: 'O(n + m)', growth: false,
      cost: 'A search visits all n computers and looks at each of the m cables from both ends. After each of q = 200,000 cables that is 600,000 steps, 120 billion in all.',
      idea: [
        'Note for each computer which cables lead away from it. After a cable is pulled, begin at any computer that has not been seen and walk over all cables that are still in. Everybody you reach is one network.',
        'Then begin again at the next computer that has not been seen. The number of beginnings is the answer.',
      ],
      right: 'A walk reaches exactly the computers of its own network, since it follows every cable that is in. So each network is counted once, at its first computer.',
      use: 'For a handful of cables, or as a check for a quicker way.',
      views: { room: { type: 'graph', label: 'one colour for each network' }, starts: { type: 'set', label: 'where a search began' }, answers: { type: 'row', label: 'answers' } },
      *steps({ computers, cables, pulled }) {
        let plugged = range(0, cables.length)
        const answers = []
        yield { at: 'begin', say: 'All cables are in. Note for each computer where its cables lead.', vars: {}, room: room(computers, cables, plugged), starts: { cells: [] }, answers: { cells: [] } }
        for (const c of pulled) {
          plugged = plugged.filter((x) => x !== c)
          const groups = networksOf(computers, plugged.map((x) => cables[x])), starts = groups.map((g) => g[0])
          answers.push(groups.length)
          yield { at: ['pull', 'search', 'note'], say: `Cable ${c} is out. Search from ${words(starts)}: that is ${networks(groups.length)}, and all ${computers} computers were visited for it.`, vars: { c }, room: room(computers, cables, plugged, { cut: c }), starts: { cells: starts }, answers: { cells: [...answers], tone: { good: [answers.length - 1] } } }
        }
        yield { at: 'end', say: 'The last cable of the list is out.', vars: {}, room: room(computers, cables, plugged), starts: { cells: [] }, answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
def networks_left(computers, cables, pulled):
    ends = [[] for _ in range(computers)]             #@ begin
    for c, (a, b) in enumerate(cables):               #@ begin
        ends[a].append((b, c))                        #@ begin
        ends[b].append((a, c))                        #@ begin
    plugged, answers = [True] * len(cables), []       #@ begin
    for c in pulled:
        plugged[c] = False                            #@ pull
        seen, networks = [False] * computers, 0       #@ search
        for start in range(computers):                #@ search
            if seen[start]:
                continue
            networks += 1                             #@ search
            seen[start], stack = True, [start]        #@ search
            while stack:                              #@ search
                for other, cable in ends[stack.pop()]:  #@ search
                    if plugged[cable] and not seen[other]:  #@ search
                        seen[other] = True            #@ search
                        stack.append(other)           #@ search
        answers.append(networks)                      #@ note
    return answers                                    #@ end
`,
        js: `
function networksLeft(computers, cables, pulled) {
  const ends = Array.from({ length: computers }, () => []);  //@ begin
  cables.forEach(([a, b], c) => {                     //@ begin
    ends[a].push([b, c]);                             //@ begin
    ends[b].push([a, c]);                             //@ begin
  });
  const plugged = cables.map(() => true);             //@ begin
  return pulled.map((gone) => {                       //@ end
    plugged[gone] = false;                            //@ pull
    const seen = new Array(computers).fill(false);    //@ search
    let networks = 0;                                 //@ search
    for (let start = 0; start < computers; start++) { //@ search
      if (seen[start]) continue;
      networks++;                                     //@ search
      seen[start] = true;                             //@ search
      const stack = [start];                          //@ search
      while (stack.length) {                          //@ search
        for (const [other, c] of ends[stack.pop()]) { //@ search
          if (!plugged[c] || seen[other]) continue;   //@ search
          seen[other] = true;                         //@ search
          stack.push(other);                          //@ search
        }
      }
    }
    return networks;                                  //@ note
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] networksLeft(int computers, int[][] cables, int[] pulled) {
    List<List<int[]>> ends = new ArrayList<>();       //@ begin
    for (int i = 0; i < computers; i++) ends.add(new ArrayList<>());  //@ begin
    for (int c = 0; c < cables.length; c++) {         //@ begin
      ends.get(cables[c][0]).add(new int[] {cables[c][1], c});  //@ begin
      ends.get(cables[c][1]).add(new int[] {cables[c][0], c});  //@ begin
    }
    boolean[] out = new boolean[cables.length];       //@ begin
    int[] answers = new int[pulled.length], stack = new int[computers];  //@ begin
    for (int k = 0; k < pulled.length; k++) {
      out[pulled[k]] = true;                          //@ pull
      boolean[] seen = new boolean[computers];        //@ search
      for (int start = 0; start < computers; start++) {  //@ search
        if (seen[start]) continue;
        answers[k]++;                                 //@ note
        int size = 0;                                 //@ search
        seen[start] = true;                           //@ search
        stack[size++] = start;                        //@ search
        while (size > 0) {                            //@ search
          for (int[] end : ends.get(stack[--size])) { //@ search
            if (out[end[1]] || seen[end[0]]) continue;  //@ search
            seen[end[0]] = true;                      //@ search
            stack[size++] = end[0];                   //@ search
          }
        }
      }
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> networksLeft(int computers, const vector<vector<int>>& cables,
                         const vector<int>& pulled) {
  vector<vector<pair<int, int>>> ends(computers);     //@ begin
  for (int c = 0; c < (int)cables.size(); c++) {      //@ begin
    ends[cables[c][0]].push_back({cables[c][1], c});  //@ begin
    ends[cables[c][1]].push_back({cables[c][0], c});  //@ begin
  }
  vector<char> plugged(cables.size(), 1);             //@ begin
  vector<int> answers;                                //@ begin
  for (int gone : pulled) {
    plugged[gone] = 0;                                //@ pull
    vector<char> seen(computers);                     //@ search
    int networks = 0;                                 //@ search
    for (int start = 0; start < computers; start++) { //@ search
      if (seen[start]) continue;
      networks++;                                     //@ search
      seen[start] = 1;                                //@ search
      vector<int> stack{start};                       //@ search
      while (!stack.empty()) {                        //@ search
        int at = stack.back();                        //@ search
        stack.pop_back();                             //@ search
        for (auto [other, c] : ends[at]) {            //@ search
          if (!plugged[c] || seen[other]) continue;   //@ search
          seen[other] = 1;                            //@ search
          stack.push_back(other);                     //@ search
        }
      }
    }
    answers.push_back(networks);                      //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'plug-them-in-backwards',
      name: 'Run the film backwards and plug them in',
      time: 'O((n + m) log n)', space: 'O(n + m)', growth: false,
      cost: 'Each of the m cables is plugged in once. For that both ends look for the name of their group, which takes log n steps at the very most and two or three in practice. The n names are written once.',
      idea: [
        'Begin with the room as it is at the end. Every computer is a network, and then all cables that are never pulled go in.',
        'Plugging in a cable is quick to judge. If both ends belong to the same group, nothing changes. Otherwise two groups become one, and there is one network less.',
        'Now take the pulled cables from the last to the first. Before a cable goes back in, the number of networks is the answer for it, because exactly the cables pulled later are in again.',
      ],
      right: 'The room after the pull of cable k has all cables that are never pulled or are pulled later. Going backwards this is the room right before cable k goes back in. And a new cable lowers the number by one exactly if its ends were in two networks.',
      use: 'When things only fall apart and the whole order is known from the start. Joining is quick, cutting is not.',
      views: { room: { type: 'graph', label: 'one colour for each network' }, parent: { type: 'row', label: 'parent: above each computer in its group' }, answers: { type: 'row', label: 'answers' } },
      *steps({ computers, cables, pulled }) {
        const parent = range(0, computers), answers = pulled.map(() => null), gone = new Set(pulled), stay = range(0, cables.length).filter((c) => !gone.has(c)), plugged = []
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        let left = computers
        const plug = (c) => {
          const a = top(cables[c][0]), b = top(cables[c][1])
          plugged.push(c)
          if (a === b) return -1
          parent[a] = b
          left--
          return a
        }
        yield { at: 'begin', say: `No cable is in yet, so there are ${networks(left)}.`, vars: { networks: left }, room: room(computers, cables, []), parent: { cells: [...parent] }, answers: { cells: [...answers] } }
        if (stay.length) {
          stay.forEach(plug)
          yield { at: 'stay', say: `${stay.length === 1 ? `Cable ${stay[0]} is` : `Cables ${words(stay)} are`} never pulled, so ${stay.length === 1 ? 'it goes' : 'they go'} in first. That leaves ${networks(left)}.`, vars: { networks: left }, room: room(computers, cables, [...plugged]), parent: { cells: [...parent] }, answers: { cells: [...answers] } }
        }
        for (let k = pulled.length - 1; k >= 0; k--) {
          const c = pulled[k], [a, b] = cables[c]
          answers[k] = left
          const joined = plug(c)
          yield { at: ['note', 'back', ...(joined >= 0 ? ['join'] : ['same'])], say: `Answer ${k} is ${answers[k]}. Then cable ${c} goes back in. ${joined >= 0 ? `${a} and ${b} were in two networks, now there ${left === 1 ? 'is' : 'are'} ${left}.` : `${a} and ${b} are in the same network already, so nothing changes.`}`, vars: { k, c, networks: left }, room: room(computers, cables, [...plugged], { now: c }), parent: { cells: [...parent], tone: joined >= 0 ? { now: [joined] } : {} }, answers: { cells: [...answers], tone: { good: [k] } } }
        }
        yield { at: 'end', say: 'All cables are in again, and every answer stands at its place.', vars: {}, room: room(computers, cables, [...plugged]), parent: { cells: [...parent] }, answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
def networks_left(computers, cables, pulled):
    parent, networks = list(range(computers)), computers  #@ begin

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def plug(c):
        nonlocal networks
        a, b = top(cables[c][0]), top(cables[c][1])   #@ back
        if a != b:                                    #@ same
            parent[a] = b                             #@ join
            networks -= 1                             #@ join

    gone = set(pulled)
    for c in range(len(cables)):                      #@ stay
        if c not in gone:                             #@ stay
            plug(c)                                   #@ stay
    answers = [0] * len(pulled)
    for k in range(len(pulled) - 1, -1, -1):
        answers[k] = networks                         #@ note
        plug(pulled[k])                               #@ back
    return answers                                    #@ end
`,
        js: `
function networksLeft(computers, cables, pulled) {
  const parent = Array.from({ length: computers }, (_, i) => i);  //@ begin
  let networks = computers;                           //@ begin
  const top = (x) => {
    while (parent[x] !== x) x = parent[x] = parent[parent[x]];
    return x;
  };
  const plug = (c) => {
    const a = top(cables[c][0]), b = top(cables[c][1]);  //@ back
    if (a === b) return;                              //@ same
    parent[a] = b;                                    //@ join
    networks--;                                       //@ join
  };
  const gone = new Set(pulled), answers = new Array(pulled.length).fill(0);
  for (let c = 0; c < cables.length; c++) if (!gone.has(c)) plug(c);  //@ stay
  for (let k = pulled.length - 1; k >= 0; k--) {
    answers[k] = networks;                            //@ note
    plug(pulled[k]);                                  //@ back
  }
  return answers;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] parent;
  static int networks;

  static int top(int x) {
    while (parent[x] != x) x = parent[x] = parent[parent[x]];
    return x;
  }

  static void plug(int[] cable) {
    int a = top(cable[0]), b = top(cable[1]);         //@ back
    if (a == b) return;                               //@ same
    parent[a] = b;                                    //@ join
    networks--;                                       //@ join
  }

  static int[] networksLeft(int computers, int[][] cables, int[] pulled) {
    parent = new int[computers];                      //@ begin
    for (int i = 0; i < computers; i++) parent[i] = i;  //@ begin
    networks = computers;                             //@ begin
    boolean[] gone = new boolean[cables.length];
    for (int c : pulled) gone[c] = true;
    for (int c = 0; c < cables.length; c++) if (!gone[c]) plug(cables[c]);  //@ stay
    int[] answers = new int[pulled.length];
    for (int k = pulled.length - 1; k >= 0; k--) {
      answers[k] = networks;                          //@ note
      plug(cables[pulled[k]]);                        //@ back
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> networksLeft(int computers, const vector<vector<int>>& cables,
                         const vector<int>& pulled) {
  vector<int> parent(computers), answers(pulled.size());  //@ begin
  iota(parent.begin(), parent.end(), 0);              //@ begin
  int networks = computers;                           //@ begin
  auto top = [&](int x) {
    while (parent[x] != x) x = parent[x] = parent[parent[x]];
    return x;
  };
  auto plug = [&](int c) {
    int a = top(cables[c][0]), b = top(cables[c][1]); //@ back
    if (a == b) return;                               //@ same
    parent[a] = b;                                    //@ join
    networks--;                                       //@ join
  };
  vector<char> gone(cables.size());
  for (int c : pulled) gone[c] = 1;
  for (int c = 0; c < (int)cables.size(); c++) if (!gone[c]) plug(c);  //@ stay
  for (int k = (int)pulled.size() - 1; k >= 0; k--) {
    answers[k] = networks;                            //@ note
    plug(pulled[k]);                                  //@ back
  }
  return answers;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts one more for each cable',
      js: `
function networksLeft(computers, cables, pulled) {
  const parent = Array.from({ length: computers }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  let networks = computers;
  for (const [a, b] of cables) {
    if (top(a) === top(b)) continue;
    parent[top(a)] = top(b);
    networks--;
  }
  return pulled.map(() => ++networks);
}
`,
    },
    { name: 'Forgets the cables that stay', js: slip({ begin: 'if (gone.size < 0) plug(c);' }) },
    { name: 'Forgets computers without a cable', js: slip({ left: 'new Set(cables.flat()).size' }) },
    { name: 'Returns the answers from last to first', js: slip({ order: 'answers.reverse()' }) },
  ],
  mistakes: [
    { title: 'One more with each cable', text: 'A network falls apart only if the cable was the only way between its ends. In a ring the first pull changes nothing.', wrong: 'Counts one more for each cable', shows: { computers: 3, cables: [[2, 1], [0, 2], [1, 0]], pulled: [1] } },
    { title: 'An empty room at the end', text: 'The list names the cables that are pulled, and not all there are. The others are in the whole time, so they go in before the walk backwards begins.', wrong: 'Forgets the cables that stay', shows: { computers: 3, cables: [[0, 2], [2, 1]], pulled: [0] } },
    { title: 'Lonely computers', text: 'A computer without any cable does not appear in the list of cables. It is a network all the same. So begin with the number of computers, and not with what the cables name.', wrong: 'Forgets computers without a cable', shows: { computers: 4, cables: [[1, 3]], pulled: [0] } },
    { title: 'Writing after plugging in', text: 'The answer for a cable is the number without it. Going backwards, this number is there right before the cable goes back in. Afterwards it is one step too late.' },
  ],
  questions: [
    { q: 'Why can groups be joined but not cut?', a: 'Joining writes one computer above another. When a cable is pulled, the group does not know whether other cables hold it together, because it never kept them. To find out it would have to search.' },
    { q: 'What if cables are also plugged in between the pulls?', a: 'Then neither direction only joins. Work out for each cable from when to when it is in, hang these spans into a tree over time, and walk through it with groups that can take back their latest join. That costs about one more factor of log n.' },
    { q: 'What if the order is not known beforehand?', a: 'Then you cannot run it backwards. There are structures that keep a forest on several levels and look for a replacement when one of its links is cut. They need some hundred lines, so it is worth asking whether the questions can wait.' },
    { q: 'Can I get the size of the largest network as well?', a: 'Yes. Keep the size of each group at its top, and add both when two groups join. Going backwards the largest one only grows, so one number is enough.' },
  ],
  related: ['largest-group-after-each-link', 'links-that-come-and-go', 'largest-rest-after-each-removal', 'groups-with-an-undo-key'],
}
