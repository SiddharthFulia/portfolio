const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const rooms = (xs) => (xs.length === 1 ? `room ${xs[0]}` : `rooms ${sayAll(xs)}`)
const linksOf = (west, east, passages) => { const links = upTo(west + east).map(() => []); for (const [a, b] of passages) { links[a].push(b); links[b].push(a) } return links }
// West wing above, east wing below
function castle(west, east, passages) {
  const wide = Math.max(west, east, 2) - 1, at = (i, k) => (k === 1 ? wide / 2 : (i * wide) / (k - 1))
  return { nodes: upTo(west + east).map(String), edges: passages.map(([a, b]) => [a, b]), pos: [...upTo(west).map((i) => [at(i, west), 0]), ...upTo(east).map((i) => [at(i, east), 1.7])] }
}
// As many pairs as possible, each room with one partner at most. One room may be left out
function pairUp(links, west, without = -1) {
  const mate = links.map(() => -1)
  for (let start = 0; start < west; start++) {
    if (start === without) continue
    const came = links.map(() => -1), queue = [start]
    let end = -1
    for (let i = 0; i < queue.length && end < 0; i++) for (const b of links[queue[i]]) {
      if (b === without || came[b] >= 0) continue
      came[b] = queue[i]
      if (mate[b] < 0) { end = b; break }
      queue.push(mate[b])
    }
    while (end >= 0) { const a = came[end], next = mate[a]; mate[a] = end; mate[end] = a; end = next }
  }
  return mate
}
const pairsIn = (mate) => mate.flatMap((m, i) => (m > i ? [[i, m]] : []))
const different = (passages) => { const seen = new Set(); return passages.filter(([a, b]) => !seen.has(`${a} ${b}`) && seen.add(`${a} ${b}`)) }
const CASTLE = { type: 'graph', label: 'west wing above, east wing below' }

export default {
  rank: 23039,
  title: 'Nobody may come back',
  known: ['undirected vertex geography'],
  also: ['geography game on an undirected graph', 'game on a bipartite graph', 'vertices in every maximum matching', 'essential vertices', 'moving a token without repeating a vertex'],
  level: 'very hard',
  sections: ['advanced-graphs'],
  parts: { games: 'positions' },
  tags: ['game theory', 'matching', 'graph', 'breadth-first search'],
  topics: ['graphs', 'graph-traversal'],
  about: 'Two watchmen carry a lantern through a castle, and each room they leave is locked for good. In which rooms does the first one want to begin?',

  task: [
    'A castle has two wings. The rooms of the west wing are numbered from 0 to `west - 1`, the `east` rooms of the other wing go on from `west`. Each entry `[a, b]` in `passages` joins room `a` of the west wing with room `b` of the east wing. No passage stays within a wing.',
    'Two watchmen make their round together with one lantern and turn it into a game. In turn each of them leads the way through a passage into a room where they **have not been** yet. A room that they leave is locked. Whoever finds no such passage loses.',
    'The first watchman leads the way out of the room where they start. Return all rooms, in rising order, from which he can win for certain.',
  ],
  call: {
    name: 'starts',
    takes: {
      west: { type: 'int', label: 'Rooms in the west wing', min: 1, max: 700 },
      east: { type: 'int', label: 'Rooms in the east wing', min: 1, max: 700 },
      passages: { type: 'int[][]', label: 'Passages (west, east)', min: 0, max: 1399, least: 0, upTo: 7000, most: 9 },
    },
    gives: 'int[]',
    valid: ({ west, east, passages }) => (passages.some((p) => p.length !== 2 || p[0] >= west || p[1] < west || p[1] >= west + east) ? 'Each passage leads from a room of the west wing to one of the east wing.' : different(passages).length < passages.length ? 'Each passage stands in the list only once.' : undefined),
  },
  examples: [
    { in: { west: 3, east: 2, passages: [[0, 3], [1, 3], [1, 4], [2, 4]] }, out: [3, 4], why: 'From 3 he leads to 0, and there the way ends. In the same way he goes from 4 to 2. But from 0 he has to go to 3, and the other one goes on to 1. Then he must take 4, and the other one takes 2.' },
    { in: { west: 3, east: 3, passages: [[0, 3], [1, 3], [2, 3], [2, 4], [2, 5]] }, out: [2, 3], why: 'Rooms 2 and 3 both have a dead end next to them. From each dead end he is led into room 2 or 3, and the other one leads him into the next dead end.' },
    { in: { west: 3, east: 3, passages: [[0, 3], [0, 4], [1, 3], [1, 4], [2, 5]] }, out: [0, 1, 2, 3, 4, 5], why: 'All rooms can be put into pairs: 0 and 3, 1 and 4, 2 and 5. The first watchman always leads to the partner of the room they are in.' },
  ],
  limits: [
    { is: '1 to 700 rooms in each wing', so: 'The rooms they have already seen can form more sets than there are atoms. So the answer has to come without remembering such sets.' },
    { is: 'Up to 7,000 passages, all different', so: 'To look for pairs once costs a few million steps at worst. To do it again for each room makes billions of them.' },
  ],
  hints: [
    'Draw a castle in which each room has a partner, so that partners are joined by a passage. Who wins there, and with what rule? It is enough to have an answer for whatever the other one does.',
    'Now choose as many pairs as possible, and some rooms are left over. Let him start in such a room. Can he ever lead into a second room that is left over? What would that say about the number of pairs?',
    'So he wins exactly from the rooms that belong to every largest choice of pairs. From one such choice you get the others by exchanging: a free room takes a neighbour, and the partner of that neighbour becomes free.',
  ],
  asks: {
    views: { castle: CASTLE },
    *steps({ west, east, passages }) {
      const draw = castle(west, east, passages), show = (say, tone, way = []) => ({ say, castle: { ...draw, tone, paths: way.length ? { now: way } : {} } })
      yield show('Three rooms in the west wing, two in the east wing, and four passages.', {})
      yield show('They start in room 0. The first watchman can only lead to room 3.', { gone: [0], now: [3] }, [[0, 3]])
      yield show('Room 0 is locked. The other one leads to 1, and the first one has to take 4.', { gone: [0, 3, 1], now: [4] }, [[0, 3], [1, 3], [1, 4]])
      yield show('The other one leads to 2. From there only room 4 could follow, but it is locked. The first one loses.', { gone: [0, 3, 1, 4], now: [2] }, [[0, 3], [1, 3], [1, 4], [2, 4]])
      yield show('From room 3 he leads to 0, and the other one is stuck. So 3 is a good start, and 4 is one too.', { good: [3, 4], now: [0, 2] }, [[0, 3], [2, 4]])
      yield show('From 1 he goes to 3 or 4, and the other one answers with 0 or 2. So only two rooms are good. Return [3, 4].', { good: [3, 4], gone: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'No passage at all', in: { west: 2, east: 1, passages: [] }, breaks: 'A start without a way out. The first watchman is stuck at once, so the list is empty.' },
    { name: 'A single way through all rooms', in: { west: 4, east: 3, passages: [[0, 4], [1, 4], [1, 5], [2, 5], [2, 6], [3, 6]] }, breaks: 'Choosing pairs once and calling all rooms in them good. Each of the four west rooms can be the one that is left over.', catches: ['Trusts one choice of pairs', 'Takes each room with a passage'] },
    { name: 'A hall with three doors', in: { west: 1, east: 4, passages: [[0, 1], [0, 3], [0, 4]] }, breaks: 'A wing with a single room, and a room without any passage. Only the hall is a good start.', catches: ['Walks only from the west wing'] },
    { name: 'Rooms left over in the east', in: { west: 2, east: 4, passages: [[0, 2], [0, 3], [1, 3], [1, 4], [1, 5]] }, breaks: 'Looking for free rooms in one wing only. Here two rooms of the east wing have no partner, and they can change with the others.', catches: ['Walks only from the west wing'] },
    { name: 'Partners have to change', in: { west: 3, east: 3, passages: [[0, 3], [0, 4], [1, 3], [2, 4], [2, 5]] }, breaks: 'Giving each room the first free partner. Room 0 would take 3, and then room 1 has none although all six rooms can be paired.', catches: ['Never changes a partner'] },
    { name: 'Two parts of a castle', in: { west: 4, east: 3, passages: [[0, 4], [1, 4], [2, 5], [2, 6], [3, 5]] }, breaks: 'One answer for the whole castle. In one part all rooms are good, in the other only room 4.', catches: ['Never changes a partner'] },
    { name: 'A tail at a ring', in: { west: 4, east: 3, passages: [[0, 4], [0, 5], [1, 4], [1, 5], [1, 6], [2, 6], [3, 6]] }, breaks: 'Marking the rooms in between as bad too. On the walk from a free room only every second room becomes free.', catches: ['Marks the partners as well'] },
    { name: 'A chain of squares', size: 260, make: (r, n) => { const k = Math.max(1, Math.round(n / 5)), west = 2 * k + 1; return { west, east: 2 * k, passages: upTo(k).flatMap((i) => [[2 * i, west + 2 * i], [2 * i, west + 2 * i + 1], [2 * i + 1, west + 2 * i], [2 * i + 1, west + 2 * i + 1], [2 * i + 2, west + 2 * i + 1]]) } }, breaks: 'Trying all ways. In each square there are two ways round, so their number doubles fifty times.', catches: ['try-all-ways', 'Trusts one choice of pairs'] },
    { name: 'A large castle, by chance', size: 2000, make: 'random', breaks: 'Trying all ways. With more than five passages for each room there is no end of them.', catches: ['try-all-ways', 'Never changes a partner'] },
    { name: 'Few rooms in great demand', size: 7000, make: 'worst', breaks: 'Looking for the pairs again for each room. 600 rooms search in vain for a partner each time, and every search goes through the whole middle of the castle.', catches: ['try-all-ways', 'leave-out-each-room'] },
  ],
  random: (r, n) => {
    const west = n ? Math.min(700, Math.ceil(n / 5)) : r.int(1, 4), east = n ? west : r.int(1, 4)
    return { west, east, passages: different(r.list(n || r.int(0, 9), () => [r.int(0, west - 1), west + r.int(0, east - 1)])) }
  },
  worst: (n) => {
    const west = Math.max(2, Math.floor(n / 10)), core = Math.max(1, Math.floor(west / 7)), deep = Math.max(1, Math.min(core, Math.floor((n - west + core) / core)))
    return { west, east: west, passages: upTo(west).flatMap((a) => (a < core ? upTo(deep).map((j) => [a, 2 * west - 1 - ((a + j) % core)]) : [[a, 2 * west - 1 - (a % core)]])) }
  },

  approaches: [
    {
      id: 'try-all-ways',
      name: 'Try all ways with the rooms that are locked',
      time: 'O(n · dⁿ)', space: 'O(n)', growth: false,
      cost: 'n is the number of rooms and d the number of passages of a room. Each room on the way multiplies the number of ways, and after some thirty rooms nobody can wait for the end.',
      idea: [
        'Whoever is to lead the way wins if one of the open neighbours is a room from which the **next** one loses. If there is no open neighbour, or if the next one wins from all of them, he loses.',
        'So write a function that answers this for one room, and let it call itself for the neighbours. On the way in it locks the room, on the way out it opens it again, because other ways may use it.',
        'Ask the function for each room as a start and collect those from which the first one wins.',
      ],
      right: 'The function follows the rules word for word. With each step one more room is locked, so each way ends. The locked rooms are those on the way that leads here, and they are open again when this way is given up.',
      use: 'For a castle with about twenty rooms, and as a judge for the quick ways.',
      views: { castle: CASTLE },
      *steps({ west, east, passages }) {
        const links = linksOf(west, east, passages), draw = castle(west, east, passages), good = []
        const show = (tone, way = []) => ({ ...draw, tone, paths: way.length > 1 ? { now: way.slice(1).map((b, i) => [way[i], b]) } : {} })
        function* wins(room, way) {
          for (const next of links[room]) {
            if (way.includes(next) || (yield* wins(next, [...way, next]))) continue
            if (way.length < 4) yield { at: 'win', say: `${way.length > 1 ? `Way ${way.join(', ')}` : `Start in ${room}`}: lead to room ${next}, and the other one loses from there. So room ${room} wins here.`, vars: {}, castle: show({ gone: way.slice(0, -1), good: [room], now: [next] }, way) }
            return true
          }
          const open = links[room].filter((b) => !way.includes(b))
          if (way.length < 4) yield { at: 'lose', say: `${way.length > 1 ? `Way ${way.join(', ')}` : `Start in ${room}`}: ${open.length ? `the other one wins from ${rooms(open)}` : 'no open room is next to it'}. So room ${room} loses here.`, vars: {}, castle: show({ gone: way.slice(0, -1), now: [room] }, way) }
          return false
        }
        for (const room of links.keys()) if (yield* wins(room, [room])) good.push(room)
        yield { at: 'end', say: `Return [${good.join(', ')}].`, vars: {}, castle: show({ good }) }
        return good
      },
      code: {
        python: `
def starts(west, east, passages):
    links = [[] for _ in range(west + east)]
    for a, b in passages:
        links[a].append(b)
        links[b].append(a)
    locked = [False] * (west + east)

    def wins(room):
        locked[room] = True
        good = False
        for further in links[room]:
            if not locked[further] and not wins(further):
                good = True                          #@ win
                break
        locked[room] = False                         #@ lose
        return good

    return [room for room in range(west + east) if wins(room)]   #@ end
`,
        js: `
function starts(west, east, passages) {
  const links = Array.from({ length: west + east }, () => []);
  for (const [a, b] of passages) {
    links[a].push(b);
    links[b].push(a);
  }
  const locked = new Array(west + east).fill(false);
  function wins(room) {
    locked[room] = true;
    let good = false;
    for (const further of links[room]) {
      if (!locked[further] && !wins(further)) {
        good = true;                                 //@ win
        break;
      }
    }
    locked[room] = false;                            //@ lose
    return good;
  }
  const out = [];
  for (let room = 0; room < west + east; room++) if (wins(room)) out.push(room);
  return out;                                        //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static List<List<Integer>> links;
  static boolean[] locked;

  static boolean wins(int room) {
    locked[room] = true;
    boolean good = false;
    for (int further : links.get(room)) {
      if (!locked[further] && !wins(further)) {
        good = true;                                 //@ win
        break;
      }
    }
    locked[room] = false;                            //@ lose
    return good;
  }

  static int[] starts(int west, int east, int[][] passages) {
    links = new ArrayList<>();
    locked = new boolean[west + east];
    for (int i = 0; i < west + east; i++) links.add(new ArrayList<>());
    for (int[] p : passages) {
      links.get(p[0]).add(p[1]);
      links.get(p[1]).add(p[0]);
    }
    List<Integer> out = new ArrayList<>();
    for (int room = 0; room < west + east; room++) if (wins(room)) out.add(room);
    return out.stream().mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Castle {
  vector<vector<int>> links;
  vector<bool> locked;

  bool wins(int room) {
    locked[room] = true;
    bool good = false;
    for (int further : links[room]) {
      if (!locked[further] && !wins(further)) {
        good = true;                                 //@ win
        break;
      }
    }
    locked[room] = false;                            //@ lose
    return good;
  }
};

vector<int> starts(int west, int east, const vector<vector<int>>& passages) {
  Castle castle{vector<vector<int>>(west + east), vector<bool>(west + east, false)};
  for (const auto& p : passages) {
    castle.links[p[0]].push_back(p[1]);
    castle.links[p[1]].push_back(p[0]);
  }
  vector<int> out;
  for (int room = 0; room < west + east; room++) if (castle.wins(room)) out.push_back(room);
  return out;                                        //@ end
}
`,
      },
    },
    {
      id: 'leave-out-each-room',
      name: 'Leave out each room and count the pairs again',
      time: 'O(n² · m)', space: 'O(n + m)', growth: false,
      cost: 'n is the number of rooms, m the number of passages. To find as many pairs as possible costs up to n · m, and here it is done once for each room and once more.',
      idea: [
        'Put rooms into **pairs** that are joined by a passage, as many pairs as possible. Suppose the start has a partner in every such choice. Then the first watchman takes one choice and always leads to the partner of the room they are in.',
        'If some largest choice leaves the start without a partner, the other one uses the same rule and wins. So the question is: which rooms belong to **every** largest choice of pairs?',
        'To find out, lock a room from the beginning and count the most pairs without it. If the number is smaller than before, the room was needed, and it is a good start.',
      ],
      right: [
        'Say the start is in every largest choice, and the first one follows his rule. Could the other one lead into a room without a partner? Then all pairs along the way could be shifted by one room, and there would be an equally large choice without the start. That cannot be, so there is always an answer.',
        'Say a largest choice leaves the start free. Then each room into which the first one leads has a partner that is still open: otherwise the shifting would even give one pair more. So it is the other one who always has an answer.',
      ],
      use: 'For castles with up to some hundred rooms. It needs nothing but a function that finds the most pairs.',
      views: { castle: CASTLE },
      *steps({ west, east, passages }) {
        const links = linksOf(west, east, passages), draw = castle(west, east, passages), good = []
        const first = pairsIn(pairUp(links, west))
        yield { at: 'all', say: first.length ? `With all rooms at most ${first.length} ${first.length === 1 ? 'pair is' : 'pairs are'} possible: ${sayAll(first.map(([a, b]) => `${a}–${b}`))}.` : 'There is no passage, so no pair is possible.', vars: { most: first.length }, castle: { ...draw, paths: { good: first } } }
        for (const room of links.keys()) {
          const left = pairsIn(pairUp(links, west, room)), needed = left.length < first.length
          if (needed) good.push(room)
          yield { at: needed ? ['without', 'needed'] : 'without', say: `Without room ${room} the most is ${left.length}. ${needed ? 'That is fewer, so this room is in every largest choice. It is a good start.' : 'That is as many as before, so he loses from this room.'}`, vars: { most: first.length, room }, castle: { ...draw, tone: { gone: [room], good: good.filter((g) => g !== room) }, paths: { good: left } } }
        }
        yield { at: 'end', say: `Return [${good.join(', ')}].`, vars: { most: first.length }, castle: { ...draw, tone: { good } } }
        return good
      },
      code: {
        python: `
def count_pairs(links, west, without):
    mate, pairs = [-1] * len(links), 0
    for start in range(west):
        if start == without:
            continue
        came, queue, end = [-1] * len(links), [start], -1
        for a in queue:                  # the queue grows while it is read
            for b in links[a]:
                if b != without and came[b] < 0:
                    came[b] = a
                    if mate[b] < 0:
                        end = b
                        break
                    queue.append(mate[b])
            if end >= 0:
                break
        pairs += end >= 0
        while end >= 0:                  # change partners on the way back
            a = came[end]
            mate[end], mate[a], end = a, end, mate[a]
    return pairs


def starts(west, east, passages):
    links = [[] for _ in range(west + east)]
    for a, b in passages:
        links[a].append(b)
        links[b].append(a)
    most, out = count_pairs(links, west, -1), []     #@ all
    for room in range(west + east):
        if count_pairs(links, west, room) < most:    #@ without
            out.append(room)                         #@ needed
    return out                                       #@ end
`,
        js: `
function countPairs(links, west, without) {
  const mate = new Int32Array(links.length).fill(-1);
  let pairs = 0;
  for (let start = 0; start < west; start++) {
    if (start === without) continue;
    const came = new Int32Array(links.length).fill(-1), queue = [start];
    let end = -1;
    for (let i = 0; i < queue.length && end < 0; i++) {
      for (const b of links[queue[i]]) {
        if (b === without || came[b] >= 0) continue;
        came[b] = queue[i];
        if (mate[b] < 0) { end = b; break; }
        queue.push(mate[b]);
      }
    }
    if (end >= 0) pairs++;
    while (end >= 0) {   // change partners on the way back
      const a = came[end], before = mate[a];
      mate[a] = end;
      mate[end] = a;
      end = before;
    }
  }
  return pairs;
}

function starts(west, east, passages) {
  const links = Array.from({ length: west + east }, () => []);
  for (const [a, b] of passages) {
    links[a].push(b);
    links[b].push(a);
  }
  const most = countPairs(links, west, -1), out = [];   //@ all
  for (let room = 0; room < west + east; room++) {
    if (countPairs(links, west, room) < most) {      //@ without
      out.push(room);                                //@ needed
    }
  }
  return out;                                        //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int countPairs(List<List<Integer>> links, int west, int without) {
    int n = links.size(), pairs = 0;
    int[] mate = new int[n], came = new int[n], queue = new int[n];
    Arrays.fill(mate, -1);
    for (int start = 0; start < west; start++) {
      if (start == without) continue;
      Arrays.fill(came, -1);
      int size = 0, end = -1;
      queue[size++] = start;
      for (int i = 0; i < size && end < 0; i++) {
        for (int b : links.get(queue[i])) {
          if (b == without || came[b] >= 0) continue;
          came[b] = queue[i];
          if (mate[b] < 0) { end = b; break; }
          queue[size++] = mate[b];
        }
      }
      if (end >= 0) pairs++;
      while (end >= 0) {   // change partners on the way back
        int a = came[end], before = mate[a];
        mate[a] = end;
        mate[end] = a;
        end = before;
      }
    }
    return pairs;
  }

  static int[] starts(int west, int east, int[][] passages) {
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < west + east; i++) links.add(new ArrayList<>());
    for (int[] p : passages) {
      links.get(p[0]).add(p[1]);
      links.get(p[1]).add(p[0]);
    }
    int most = countPairs(links, west, -1);          //@ all
    List<Integer> out = new ArrayList<>();
    for (int room = 0; room < west + east; room++) {
      if (countPairs(links, west, room) < most) {    //@ without
        out.add(room);                               //@ needed
      }
    }
    return out.stream().mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countPairs(const vector<vector<int>>& links, int west, int without) {
  const int n = (int)links.size();
  int pairs = 0;
  vector<int> mate(n, -1);
  for (int start = 0; start < west; start++) {
    if (start == without) continue;
    vector<int> came(n, -1), queue{start};
    int end = -1;
    for (size_t i = 0; i < queue.size() && end < 0; i++) {
      const int a = queue[i];
      for (int b : links[a]) {
        if (b == without || came[b] >= 0) continue;
        came[b] = a;
        if (mate[b] < 0) { end = b; break; }
        queue.push_back(mate[b]);
      }
    }
    if (end >= 0) pairs++;
    while (end >= 0) {   // change partners on the way back
      const int a = came[end], before = mate[a];
      mate[a] = end;
      mate[end] = a;
      end = before;
    }
  }
  return pairs;
}

vector<int> starts(int west, int east, const vector<vector<int>>& passages) {
  vector<vector<int>> links(west + east);
  for (const auto& p : passages) {
    links[p[0]].push_back(p[1]);
    links[p[1]].push_back(p[0]);
  }
  const int most = countPairs(links, west, -1);      //@ all
  vector<int> out;
  for (int room = 0; room < west + east; room++) {
    if (countPairs(links, west, room) < most) {      //@ without
      out.push_back(room);                           //@ needed
    }
  }
  return out;                                        //@ end
}
`,
      },
    },
    {
      id: 'walk-from-the-free-rooms',
      name: 'Find the pairs once and walk from the free rooms',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'n is the number of rooms, m the number of passages. The pairs are looked for once. The walk afterwards enters each room at most once and looks at its passages once.',
      idea: [
        'Take one largest choice of pairs. The rooms without a partner are bad starts. All other bad starts can be found by **exchanging**: a free room f takes a neighbour b, and so the former partner of b becomes free. The number of pairs stays the same.',
        'So begin with all free rooms in a queue. For each room taken out, look at its neighbours. The partner of each neighbour can be made free as well: mark it as bad and put it into the queue, if it is not marked yet.',
        'The neighbours themselves are not marked by this. They keep a partner in each exchange. At the end every room without a mark belongs to all largest choices, and these are the good starts.',
      ],
      right: [
        'Each marked room is free in some largest choice, because the exchanges that lead to it can be made one after the other. So nobody is marked wrongly.',
        'And no bad start is missed: compare our choice with one that leaves room v free. Where the two differ, the passages form ways on which they take turns. The one from v must end in a room that is free in ours, or else one of the two choices would be larger. The walk goes along exactly this way, in the other direction.',
      ],
      use: 'For this game on any network with two sides. The same walk tells which workers or machines a plan cannot do without.',
      views: { castle: CASTLE, queue: { type: 'queue', label: 'rooms that can be made free' } },
      *steps({ west, east, passages }) {
        const links = linksOf(west, east, passages), draw = castle(west, east, passages), mate = pairUp(links, west), pairs = pairsIn(mate)
        const queue = upTo(west + east).filter((v) => mate[v] < 0), bad = new Set(queue)
        yield { at: 'pairs', say: pairs.length ? `One choice with the most pairs: ${sayAll(pairs.map(([a, b]) => `${a}–${b}`))}.` : 'There is no passage, so there are no pairs.', vars: {}, castle: { ...draw, paths: { good: pairs } }, queue: { cells: [] } }
        yield { at: 'free', say: queue.length ? `${queue.length === 1 ? 'Room' : 'Rooms'} ${sayAll(queue)} ${queue.length === 1 ? 'has' : 'have'} no partner. Mark ${queue.length === 1 ? 'it' : 'them'} as bad.` : 'No room is without a partner.', vars: {}, castle: { ...draw, tone: { gone: [...bad] }, paths: { good: pairs } }, queue: { cells: [...queue] } }
        for (let i = 0; i < queue.length; i++) {
          const v = queue[i], fresh = []
          for (const b of links[v]) if (!bad.has(mate[b])) { bad.add(mate[b]); queue.push(mate[b]); fresh.push([b, mate[b]]) }
          yield { at: fresh.length ? ['take', 'mark'] : 'take', say: `Take room ${v}. ${fresh.length ? fresh.map(([b, m]) => `It could take ${b}, then ${m} is free.`).join(' ') : links[v].length ? 'The partners of its neighbours are marked already.' : 'It has no neighbours.'}`, vars: { v }, castle: { ...draw, tone: { gone: [...bad].filter((x) => x !== v && !fresh.some(([, m]) => m === x)), now: [v], pair: fresh.map(([b]) => b), good: [] }, paths: { good: pairs, now: fresh.map(([b]) => [v, b]) } }, queue: { cells: queue.slice(i + 1) } }
        }
        const good = upTo(west + east).filter((v) => !bad.has(v))
        yield { at: 'end', say: good.length ? `${good.length === 1 ? 'Room' : 'Rooms'} ${sayAll(good)} ${good.length === 1 ? 'has' : 'have'} no mark. Return [${good.join(', ')}].` : 'Every room is marked. Return an empty list.', vars: {}, castle: { ...draw, tone: { good, gone: [...bad] }, paths: { good: pairs } }, queue: { cells: [] } }
        return good
      },
      code: {
        python: `
def find_mates(links, west):
    mate = [-1] * len(links)
    for start in range(west):
        came, queue, end = [-1] * len(links), [start], -1
        for a in queue:                  # the queue grows while it is read
            for b in links[a]:
                if came[b] < 0:
                    came[b] = a
                    if mate[b] < 0:
                        end = b
                        break
                    queue.append(mate[b])
            if end >= 0:
                break
        while end >= 0:                  # change partners on the way back
            a = came[end]
            mate[end], mate[a], end = a, end, mate[a]
    return mate


def starts(west, east, passages):
    links = [[] for _ in range(west + east)]
    for a, b in passages:
        links[a].append(b)
        links[b].append(a)
    mate = find_mates(links, west)                   #@ pairs
    queue = [room for room in range(west + east) if mate[room] < 0]   #@ free
    bad = [partner < 0 for partner in mate]
    for v in queue:                                  #@ take
        for b in links[v]:
            if not bad[mate[b]]:
                bad[mate[b]] = True                  #@ mark
                queue.append(mate[b])
    return [room for room in range(west + east) if not bad[room]]   #@ end
`,
        js: `
function findMates(links, west) {
  const mate = new Int32Array(links.length).fill(-1);
  for (let start = 0; start < west; start++) {
    const came = new Int32Array(links.length).fill(-1), queue = [start];
    let end = -1;
    for (let i = 0; i < queue.length && end < 0; i++) {
      for (const b of links[queue[i]]) {
        if (came[b] >= 0) continue;
        came[b] = queue[i];
        if (mate[b] < 0) { end = b; break; }
        queue.push(mate[b]);
      }
    }
    while (end >= 0) {   // change partners on the way back
      const a = came[end], before = mate[a];
      mate[a] = end;
      mate[end] = a;
      end = before;
    }
  }
  return mate;
}

function starts(west, east, passages) {
  const links = Array.from({ length: west + east }, () => []);
  for (const [a, b] of passages) {
    links[a].push(b);
    links[b].push(a);
  }
  const mate = findMates(links, west);               //@ pairs
  const queue = [], bad = new Array(west + east).fill(false), out = [];
  mate.forEach((partner, room) => {
    if (partner < 0) { bad[room] = true; queue.push(room); }   //@ free
  });
  for (let i = 0; i < queue.length; i++) {
    const v = queue[i];                              //@ take
    for (const b of links[v]) {
      if (bad[mate[b]]) continue;
      bad[mate[b]] = true;                           //@ mark
      queue.push(mate[b]);
    }
  }
  bad.forEach((mark, room) => { if (!mark) out.push(room); });
  return out;                                        //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int[] findMates(List<List<Integer>> links, int west) {
    int n = links.size();
    int[] mate = new int[n], came = new int[n], queue = new int[n];
    Arrays.fill(mate, -1);
    for (int start = 0; start < west; start++) {
      Arrays.fill(came, -1);
      int size = 0, end = -1;
      queue[size++] = start;
      for (int i = 0; i < size && end < 0; i++) {
        for (int b : links.get(queue[i])) {
          if (came[b] >= 0) continue;
          came[b] = queue[i];
          if (mate[b] < 0) { end = b; break; }
          queue[size++] = mate[b];
        }
      }
      while (end >= 0) {   // change partners on the way back
        int a = came[end], before = mate[a];
        mate[a] = end;
        mate[end] = a;
        end = before;
      }
    }
    return mate;
  }

  static int[] starts(int west, int east, int[][] passages) {
    int n = west + east;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] p : passages) {
      links.get(p[0]).add(p[1]);
      links.get(p[1]).add(p[0]);
    }
    int[] mate = findMates(links, west);             //@ pairs
    boolean[] bad = new boolean[n];
    List<Integer> queue = new ArrayList<>(), out = new ArrayList<>();
    for (int room = 0; room < n; room++) {
      if (mate[room] < 0) { bad[room] = true; queue.add(room); }   //@ free
    }
    for (int i = 0; i < queue.size(); i++) {
      int v = queue.get(i);                          //@ take
      for (int b : links.get(v)) {
        if (bad[mate[b]]) continue;
        bad[mate[b]] = true;                         //@ mark
        queue.add(mate[b]);
      }
    }
    for (int room = 0; room < n; room++) if (!bad[room]) out.add(room);
    return out.stream().mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> findMates(const vector<vector<int>>& links, int west) {
  const int n = (int)links.size();
  vector<int> mate(n, -1);
  for (int start = 0; start < west; start++) {
    vector<int> came(n, -1), queue{start};
    int end = -1;
    for (size_t i = 0; i < queue.size() && end < 0; i++) {
      const int a = queue[i];
      for (int b : links[a]) {
        if (came[b] >= 0) continue;
        came[b] = a;
        if (mate[b] < 0) { end = b; break; }
        queue.push_back(mate[b]);
      }
    }
    while (end >= 0) {   // change partners on the way back
      const int a = came[end], before = mate[a];
      mate[a] = end;
      mate[end] = a;
      end = before;
    }
  }
  return mate;
}

vector<int> starts(int west, int east, const vector<vector<int>>& passages) {
  const int n = west + east;
  vector<vector<int>> links(n);
  for (const auto& p : passages) {
    links[p[0]].push_back(p[1]);
    links[p[1]].push_back(p[0]);
  }
  const vector<int> mate = findMates(links, west);   //@ pairs
  vector<bool> bad(n, false);
  vector<int> queue, out;
  for (int room = 0; room < n; room++) {
    if (mate[room] < 0) { bad[room] = true; queue.push_back(room); }   //@ free
  }
  for (size_t i = 0; i < queue.size(); i++) {
    const int v = queue[i];                          //@ take
    for (int b : links[v]) {
      if (bad[mate[b]]) continue;
      bad[mate[b]] = true;                           //@ mark
      queue.push_back(mate[b]);
    }
  }
  for (int room = 0; room < n; room++) if (!bad[room]) out.push_back(room);
  return out;                                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes each room with a passage',
      js: `
function starts(west, east, passages) {
  return [...new Set(passages.flat())].sort((a, b) => a - b);
}
`,
    },
    ...[
      ['Trusts one choice of pairs', 'true', 'i < 0', 'bad[mate[b]] = true;'],
      ['Walks only from the west wing', 'true', 'i < queue.length', 'bad[mate[b]] = true;', 'room < west'],
      ['Marks the partners as well', 'true', 'i < queue.length', 'bad[mate[b]] = bad[b] = true;'],
      ['Never changes a partner', 'queue.length < 1', 'i < queue.length', 'bad[mate[b]] = true;'],
    ].map(([name, change, loop, mark, who = 'true']) => ({
      name,
      js: `
function starts(west, east, passages) {
  const n = west + east, links = Array.from({ length: n }, () => []), mate = Array(n).fill(-1);
  for (const [a, b] of passages) { links[a].push(b); links[b].push(a); }
  for (let start = 0; start < west; start++) {
    const came = Array(n).fill(-1), queue = [start];
    let end = -1;
    for (let i = 0; i < queue.length && end < 0; i++) {
      for (const b of links[queue[i]]) {
        if (came[b] >= 0) continue;
        came[b] = queue[i];
        if (mate[b] < 0) { end = b; break; }
        if (${change}) queue.push(mate[b]);
      }
    }
    while (end >= 0) { const a = came[end], before = mate[a]; mate[a] = end; mate[end] = a; end = before; }
  }
  const bad = mate.map((m, room) => m < 0), queue = [...bad.keys()].filter((room) => bad[room] && ${who});
  for (let i = 0; ${loop}; i++) {
    for (const b of links[queue[i]]) if (mate[b] >= 0 && !bad[mate[b]]) { ${mark} queue.push(mate[b]); }
  }
  return [...bad.keys()].filter((room) => !bad[room]);
}
`,
    })),
  ],
  mistakes: [
    { title: 'Trusting a single choice of pairs', text: 'A room that has a partner in your choice may be left over in another one that is just as large. Then the other watchman plays by that other choice and wins. Only rooms that have a partner in every largest choice are good.', wrong: 'Trusts one choice of pairs', shows: { west: 3, east: 1, passages: [[0, 3], [1, 3], [2, 3]] } },
    { title: 'Forgetting one wing', text: 'Rooms can be left over in both wings at the same time, for example in two separate parts of the castle. Begin the walk with the free rooms of both wings.', wrong: 'Walks only from the west wing', shows: { west: 1, east: 2, passages: [[0, 1], [0, 2]] } },
    { title: 'Marking the neighbour too', text: 'In an exchange the free room takes the neighbour as its partner, so the neighbour has one before and after. Only the former partner becomes free. Whoever marks both loses all good starts next to a free room.', wrong: 'Marks the partners as well', shows: { west: 2, east: 1, passages: [[0, 2], [1, 2]] } },
    { title: 'Pairs that are never changed', text: 'If each room takes the first free partner and keeps it, some pairs are missing at the end. Then rooms count as free that are not, and the walk spreads from there to good starts.', wrong: 'Never changes a partner', shows: { west: 2, east: 2, passages: [[0, 2], [0, 3], [1, 2]] } },
  ],
  questions: [
    { q: 'How does the first watchman play from a good start?', a: 'He fixes one largest choice of pairs at the beginning and always leads to the partner of the room they are in. This partner cannot be locked: he himself enters only partners, and each time both rooms of a pair are used up one right after the other.' },
    { q: 'Does it matter that the castle has two wings?', a: 'Not for the rule. In every network the first one wins exactly from the points that belong to all largest choices of pairs. But with rings of odd length the search for pairs is much harder, so the two wings are what keeps the program short.' },
    { q: 'What if they lock the passages instead of the rooms?', a: 'Then it is another game. They may come back to a room through a new passage, and pairs of rooms say nothing about that. For this version no quick way is known for networks in general.' },
    { q: 'Why is the partner of a neighbour never missing in the walk?', a: 'If a room that can be made free had a neighbour without a partner, these two could form a pair in addition. Then the choice would not have been the largest one. That is why the program may use the partner without asking first.' },
  ],
  related: ['token-on-a-network-of-arrows', 'one-token-on-a-board-with-holes', 'copy-your-opponent'],
}
