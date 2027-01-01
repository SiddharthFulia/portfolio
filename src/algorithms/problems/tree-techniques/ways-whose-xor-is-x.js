const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
// What the badge shows in each room for somebody who comes from room 0, and over which room the way leads there
function tour(passages) {
  const n = passages.length + 1, links = range(0, n).map(() => []), badge = Array(n).fill(-1), from = Array(n).fill(-1), order = [0]
  for (const [a, b, code] of passages) { links[a]?.push([b, code]); links[b]?.push([a, code]) }
  badge[0] = 0
  for (const v of order) for (const [w, code] of links[v]) if (badge[w] < 0) { badge[w] = badge[v] ^ code; from[w] = v; order.push(w) }
  return { n, links, badge, from, order }
}
// The rooms as a map: room 0 on the left, every passage leads one place further right. Numbers are shown as lamps, 1 is on.
function plan(passages, x) {
  const t = tour(passages), kids = t.links.map(() => []), pos = [], digits = Math.max(x, ...passages.map((p) => p[2])).toString(2).length
  for (const v of t.order.slice(1)) kids[t.from[v]].push(v)
  let line = 0, deep = 0
  const walk = (v, far) => { deep = Math.max(deep, far); kids[v].forEach((k) => walk(k, far + 1)); pos[v] = [far, kids[v].length ? (pos[kids[v][0]][1] + pos[kids[v].at(-1)][1]) / 2 : line++] }
  walk(0, 0)
  if (deep > 3) for (const q of pos) q[1] += (q[0] % 2) * 0.9
  const lamps = (code) => (digits > 4 ? `${code}` : code.toString(2).padStart(Math.max(2, digits), '0')), nodes = range(0, t.n), edges = passages.map(([a, b, code]) => [a, b, lamps(code)])
  const way = (a, b) => { const up = (v) => { const out = [v]; while (t.from[v] >= 0) out.push(v = t.from[v]); return out }, p = up(a), q = up(b); while (p.length > 1 && q.length > 1 && p.at(-2) === q.at(-2)) { p.pop(); q.pop() } return [...p, ...q.slice(0, -1).reverse()] }
  return { ...t, lamps, way, linesOf: (list) => list.slice(1).map((v, i) => [list[i], v]), map: (state = {}) => ({ nodes, edges, pos, ...state }) }
}

export default {
  rank: 14012,
  title: 'Ways whose XOR is x',
  also: ['count paths with xor equal to k in a tree', 'number of tree paths with given xor', 'xor of edge weights between two nodes'],
  level: 'medium',
  sections: ['bits', 'hashing'],
  parts: { 'tree-techniques': 'paths-between-nodes' },
  tags: ['tree', 'depth-first search', 'hash map', 'bit tricks'],
  topics: ['trees', 'hash-tables'],
  about: 'Every passage of a museum switches lamps on a badge. Count the pairs of rooms between which exactly the wished lamps go on.',

  task: [
    'In a museum you wear a badge with 20 lamps. The rooms are numbered from 0 and joined by passages `[a, b, code]`. There is exactly one way from each room to each other one without turning back, so there is always one room more than there are passages.',
    'A passage switches some of the lamps, in both directions the same ones: what is off goes on, what is on goes off. Which ones, its `code` says in binary: each 1 stands for a lamp that is switched. So the badge shows the XOR of all codes on your way.',
    'You start in one room with a dark badge and walk to another one. Return for how many pairs of rooms the badge then shows exactly `x`. Both directions show the same, so a pair counts once.',
  ],
  call: {
    name: 'pairsThatShow',
    takes: {
      passages: { type: 'int[][]', label: 'Passages: room, room, code', min: 0, max: 1048575, least: 1, upTo: 99999, most: 7 },
      x: { type: 'int', label: 'The badge should show', min: 0, max: 1048575 },
    },
    gives: 'long',
    valid({ passages }) {
      const n = passages.length + 1
      if (passages.some((p) => p.length !== 3)) return 'Each passage needs three numbers: two rooms and its code.'
      if (passages.some(([a, b]) => a >= n || b >= n)) return `With ${many(n - 1, 'passage')} there are only the rooms 0 to ${n - 1}.`
      if (tour(passages).order.length < n) return 'Somewhere the passages form a circle, or a room cannot be reached. There has to be exactly one way between any two rooms.'
      return undefined
    },
  },
  examples: [
    { in: { passages: [[1, 3, 6], [0, 1, 5], [4, 0, 3], [2, 1, 3], [5, 4, 6], [4, 6, 5]], x: 6 }, out: 6, why: '6 is 110. Between 1 and 3 and between 4 and 5 one passage is enough. From 0 to 2 it is 101 XOR 011 = 110. The other three pairs are 0 and 6, 1 and 4, 3 and 5.' },
    { in: { passages: [[0, 1, 2], [1, 2, 2], [2, 3, 0]], x: 0 }, out: 3, why: 'The badge is dark between 0 and 2, because the same lamp goes on and off again. The passage between 2 and 3 switches nothing, so 2 and 3 fit, and 0 and 3 as well.' },
    { in: { passages: [[1, 0, 4]], x: 3 }, out: 0, why: 'There is only one pair, and for it the badge shows 4.' },
  ],
  limits: [
    { is: '1 to 99,999 passages', so: 'With 100,000 rooms there are 5 billion pairs. Nobody can walk them all, and the answer can be too large for 32 bits.' },
    { is: 'Codes and `x` from 0 to 1,048,575', so: 'That is every pattern of 20 lamps. With 0 no lamp is on or switched, and it may be asked for too.' },
  ],
  hints: [
    'Walk from room 0 to all others and note what the badge shows in each. What can you say about the way between two of them, if you only have these two notes?',
    'Both ways from room 0 share their first part. What happens to lamps that are switched by it twice?',
    'The way between two rooms shows the XOR of their two notes. So for a room with note b, which note must the other room have? And how do you find out quickly how many rooms have it?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'lamps that each passage switches' } },
    *steps({ passages, x }) {
      const p = plan(passages, x), draw = (say, a, b, tone = 'now') => { const way = a === undefined ? [] : p.way(a, b); return { say, map: p.map({ tone: { [tone]: way }, paths: { [tone]: p.linesOf(way) } }) } }
      yield draw('Seven rooms. Only three lamps are used here. 110 means: this passage switches the left and the middle one.')
      yield draw('Wanted is 6, that is 110. From 1 to 3 one passage is enough.', 1, 3, 'good')
      yield draw('From 0 to 2: first 101 is on. Then 011 switches the right lamp off and the middle one on. 110 is what we want.', 0, 2, 'good')
      yield draw('From 3 over 1 and 0 to 4: 110, then 011, then 000. The badge is dark, so this pair does not count.', 3, 4, 'bad')
      yield draw('From 1 to 4 it is 101 XOR 011 = 110. That fits, and from 4 to 1 it would be the same pair.', 1, 4, 'good')
      yield draw('The pairs 0 and 6, 4 and 5, 3 and 5 fit too. So 6 pairs of rooms show what we want.')
    },
  },
  hidden: [
    { name: 'Two rooms', in: { passages: [[0, 1, 5]], x: 5 }, breaks: 'Counting the pair from both of its ends. There are only two rooms, so the answer can be 1 at most.', catches: ['Counts every pair from both ends'] },
    { name: 'The dark badge', in: { passages: [[2, 0, 1], [1, 2, 3]], x: 0 }, breaks: 'Pairing a room with itself. Somebody who stays has a dark badge, but that is no pair of rooms, and the answer is 0.', catches: ['Pairs a room with itself when x is 0'] },
    { name: 'On and off again', in: { passages: [[0, 1, 9], [1, 2, 9]], x: 0 }, breaks: 'Adding the codes instead of switching. 9 and 9 make 18 when added, but the same lamps go on and off again.', catches: ['Adds the codes up'] },
    { name: 'No passage alone fits', in: { passages: [[1, 0, 2], [1, 2, 4], [1, 3, 7]], x: 6 }, breaks: 'Comparing `x` with the codes of single passages. No code is 6, but from 0 over 1 to 2 the lamps of 2 and of 4 are on together.' },
    { name: 'The way never comes near room 0', in: { passages: [[0, 1, 8], [1, 2, 16], [2, 3, 1], [2, 4, 2]], x: 3 }, breaks: 'Counting only ways that lead away from room 0. The only pair is 3 and 4, and its way turns back in room 2.', catches: ['Counts only the ways away from room 0', 'Counts only the ways that begin in room 0'] },
    { name: 'The far room stands first', in: { passages: [[3, 2, 1], [2, 1, 2], [1, 0, 4]], x: 7 }, breaks: 'Reading a passage only from its first room to its second. From room 0 nothing is in reach then.', catches: ['Takes each passage in one direction only'] },
    { name: 'All 20 lamps', in: { passages: [[0, 1, 1048575], [1, 2, 1048574], [2, 3, 1]], x: 1048575 }, breaks: 'A table that is one place too short for the largest code, or 1048575 that is taken for an edge nobody reaches.' },
    { name: 'A middle size, few different codes', size: 1500, make: (r, n) => ({ passages: range(1, n).map((i) => [r.int(Math.max(0, i - 4), i - 1), i, r.int(0, 7)]), x: 5 }), breaks: 'Mistakes that need many equal notes. About 190 rooms share each of the eight patterns.', catches: ['Counts only the ways away from room 0', 'Adds the codes up'] },
    { name: 'Largest size, nothing is switched', size: 100000, make: (r, n) => ({ passages: range(1, n).map((i) => [i, i - 1, 0]), x: 0 }), want: ({ passages: { length: n } }) => (n * (n + 1)) / 2, breaks: 'A count that is kept in 32 bits. All 4,999,950,000 pairs fit here. And a recursion would go 100,000 rooms deep.', catches: ['walk-from-every-room', 'Pairs a room with itself when x is 0'] },
    { name: 'Largest size, one hall with many doors', size: 100000, make: (r, n) => ({ passages: range(1, n).map((i) => [0, i, i % 2 ? 1 : 3]), x: 2 }), want: ({ passages: { length: n } }) => (n >> 1) * (n - (n >> 1)), breaks: 'Comparing all rooms that hang on the same room with each other. Room 0 has 99,999 neighbours.', catches: ['walk-from-every-room', 'Counts only the ways that begin in room 0'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Any way that needs more than one look for each room, now with codes of all sizes.', catches: ['walk-from-every-room'] },
  ],
  random(r, n = r.int(2, 8)) {
    const small = n <= 8, most = small ? 7 : 1048575, near = r.chance(0.5), names = r.shuffle(range(0, n))
    return { passages: r.shuffle(range(1, n).map((i) => { const ends = [names[r.int(near ? Math.max(0, i - 2) : 0, i - 1)], names[i]]; return [...(r.chance(0.5) ? ends : ends.reverse()), r.int(0, most)] })), x: r.int(0, most) }
  },
  worst: (n) => ({ passages: range(0, n).map((i) => [i, i + 1, i % 64]), x: 9 }),

  approaches: [
    {
      id: 'walk-from-every-room',
      name: 'Walk from every room',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n walks comes through all n rooms. With 100,000 rooms that is 10 billion steps.',
      idea: [
        'Begin in a room with a dark badge and walk to all other rooms, never straight back. With each passage switch its lamps. Whenever the badge shows `x`, you have found a pair.',
        'Do that from each room. A pair would turn up twice, once from either end. So count it only when the room you have come to has the larger number.',
      ],
      right: 'Without turning back there is exactly one way from the start to each other room, and the walk takes it. So in every room the badge shows the XOR of the codes on that way. Every pair is looked at from both of its rooms, and the comparison of the numbers lets exactly one of the two count.',
      use: 'For a few hundred rooms, or to check a faster solution.',
      views: { map: { type: 'graph', label: 'below each room: the badge there' } },
      *steps({ passages, x }) {
        const p = plan(passages, x), all = range(0, p.n)
        let pairs = 0
        yield { at: 'start', say: `Wanted is ${p.lamps(x)}. Begin in room 0 with a dark badge.`, vars: { pairs }, map: p.map({ tone: { now: [0] }, notes: all.map((v) => (v ? '' : p.lamps(0))) }) }
        for (const first of all) {
          const shows = all.map((v) => p.badge[v] ^ p.badge[first]), hit = all.filter((v) => v > first && shows[v] === x), twice = all.filter((v) => v < first && shows[v] === x)
          pairs += hit.length
          yield { at: ['start', 'walk', ...(hit.length ? ['count'] : [])], say: `From room ${first} ${hit.length ? `the badge shows ${p.lamps(x)} in ${hit.length === 1 ? 'room' : 'rooms'} ${said(hit)}` : 'no room with a larger number fits'}.${twice.length ? ` The ${twice.length === 1 ? 'pair' : 'pairs'} with ${said(twice)} ${twice.length === 1 ? 'was' : 'were'} counted before.` : ''}`, vars: { start: first, pairs }, map: p.map({ tone: { now: [first], good: hit, gone: twice }, paths: { good: hit.flatMap((v) => p.linesOf(p.way(first, v))) }, notes: shows.map(p.lamps) }) }
        }
        yield { at: 'end', say: `${p.n} walks through ${p.n} rooms each have found ${many(pairs, 'pair')}.`, vars: { pairs }, map: p.map({ notes: all.map(() => '') }) }
        return pairs
      },
      code: {
        python: `
def pairs_that_show(passages, x):
    links = [[] for _ in range(len(passages) + 1)]
    for a, b, code in passages:
        links[a].append((b, code))
        links[b].append((a, code))
    pairs = 0
    for start in range(len(links)):
        waiting = [(start, -1, 0)]                           #@ start
        while waiting:
            room, back, badge = waiting.pop()
            if badge == x and room > start:
                pairs += 1                                   #@ count
            for other, code in links[room]:
                if other != back:
                    waiting.append((other, room, badge ^ code))  #@ walk
    return pairs                                             #@ end
`,
        js: `
function pairsThatShow(passages, x) {
  const links = Array.from({ length: passages.length + 1 }, () => []);
  for (const [a, b, code] of passages) {
    links[a].push([b, code]);
    links[b].push([a, code]);
  }
  let pairs = 0;
  for (let start = 0; start < links.length; start++) {
    const waiting = [[start, -1, 0]];                        //@ start
    while (waiting.length > 0) {
      const [room, back, badge] = waiting.pop();
      if (badge === x && room > start) pairs++;              //@ count
      for (const [other, code] of links[room]) {
        if (other !== back) waiting.push([other, room, badge ^ code]);   //@ walk
      }
    }
  }
  return pairs;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long pairsThatShow(int[][] passages, int x) {
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i <= passages.length; i++) links.add(new ArrayList<>());
    for (int[] p : passages) {
      links.get(p[0]).add(new int[] {p[1], p[2]});
      links.get(p[1]).add(new int[] {p[0], p[2]});
    }
    long pairs = 0;
    for (int start = 0; start < links.size(); start++) {
      Deque<int[]> waiting = new ArrayDeque<>();
      waiting.push(new int[] {start, -1, 0});                //@ start
      while (!waiting.isEmpty()) {
        int[] now = waiting.pop();
        int room = now[0], back = now[1], badge = now[2];
        if (badge == x && room > start) pairs++;             //@ count
        for (int[] next : links.get(room)) {
          if (next[0] != back) waiting.push(new int[] {next[0], room, badge ^ next[1]});  //@ walk
        }
      }
    }
    return pairs;                                            //@ end
  }
}
`,
        cpp: `
#include <array>
#include <utility>
#include <vector>
using namespace std;

long long pairsThatShow(const vector<vector<int>>& passages, int x) {
  vector<vector<pair<int, int>>> links(passages.size() + 1);
  for (const vector<int>& p : passages) {
    links[p[0]].push_back({p[1], p[2]});
    links[p[1]].push_back({p[0], p[2]});
  }
  long long pairs = 0;
  for (int start = 0; start < (int)links.size(); start++) {
    vector<array<int, 3>> waiting = {{start, -1, 0}};        //@ start
    while (!waiting.empty()) {
      auto [room, back, badge] = waiting.back();
      waiting.pop_back();
      if (badge == x && room > start) pairs++;               //@ count
      for (auto [other, code] : links[room]) {
        if (other != back) waiting.push_back({other, room, badge ^ code});   //@ walk
      }
    }
  }
  return pairs;                                              //@ end
}
`,
      },
    },
    {
      id: 'one-note-for-each-room',
      name: 'One note for each room',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk writes the notes, and each room then needs one look into the map and one entry. With 100,000 rooms that is well below a million steps.',
      idea: [
        'Walk once from room 0 to all others and write down in each room what the badge shows there. Now take two rooms a and b. Their ways from room 0 may begin with the same passages. Put both notes together with XOR, and every lamp of this common part has been switched twice. It is as if nobody had been there.',
        'So the way from a to b shows `badge[a] ^ badge[b]`, wherever it turns. Nobody has to know where the two ways part.',
        'What is left is a question about a list of numbers: how many pairs have the XOR `x`? A room with the note b needs a partner with the note `b ^ x`. Go through the rooms, look into a map how many such partners came before, and then add the room itself.',
      ],
      right: 'The way from a to b is made of the two ways from room 0 without the part they share. This part is in both notes, and a number XOR itself is 0, so it vanishes. What remains is exactly the way between them. `badge[a] ^ badge[b] = x` holds exactly when `badge[a] = badge[b] ^ x`, so the map counts all partners and no others. Each pair is counted once, by the one of its two rooms that comes later.',
      use: 'For all questions about XOR along ways of a tree. With sums it does not work like this, because adding a number twice does not take it away.',
      views: { map: { type: 'graph', label: 'below each room: its note' }, seen: { type: 'map', label: 'seen: note, and how many rooms have it' } },
      *steps({ passages, x }) {
        const p = plan(passages, x), all = range(0, p.n), notes = all.map(() => ''), seen = new Map(), draw = (state = {}) => p.map({ notes: [...notes], ...state }), shown = () => [...seen].map(([k, c]) => [p.lamps(k), c])
        notes[0] = p.lamps(0)
        yield { at: 'begin', say: `Wanted is ${p.lamps(x)}. Walk from room 0, where the badge is still dark, and write in each room what it shows.`, vars: {}, map: draw({ tone: { now: [0] } }), seen: { pairs: [] } }
        const met = new Set([0])
        for (const v of p.order) {
          const next = p.links[v].filter(([w]) => !met.has(w))
          if (!next.length) continue
          for (const [w] of next) { met.add(w); notes[w] = p.lamps(p.badge[w]) }
          yield { at: 'note', say: next.length === 1 ? `From room ${v} to ${next[0][0]}: ${p.lamps(p.badge[v])} XOR ${p.lamps(next[0][1])} is ${p.lamps(p.badge[next[0][0]])}.` : `From room ${v}, with ${p.lamps(p.badge[v])} on, on to ${said(next.map(([w]) => w))}. Each passage switches its lamps.`, map: draw({ tone: { now: next.map(([w]) => w), pair: [v] }, paths: { now: next.map(([w]) => [v, w]) } }) }
        }
        // Two rooms whose ways from room 0 share a part, if there are any
        const two = all.flatMap((a) => all.filter((b) => b > a).map((b) => [a, b])).find(([a, b]) => { const way = p.way(a, b); return !way.includes(0) && way.length > 2 && way[0] === a && p.way(0, a).length > 2 && p.way(0, b).length > 2 && way.indexOf(p.way(0, a).find((v) => way.includes(v))) % (way.length - 1) })
        if (two) {
          const [a, b] = two, way = p.way(a, b), turn = p.way(0, a).find((v) => way.includes(v)), both = p.way(0, turn)
          yield { at: [], say: `Rooms ${a} and ${b}: the red part is in both notes and cancels itself. ${p.lamps(p.badge[a])} XOR ${p.lamps(p.badge[b])} = ${p.lamps(p.badge[a] ^ p.badge[b])} is just the way between them.`, map: draw({ tone: { bad: both.filter((v) => v !== turn), good: way }, paths: { bad: p.linesOf(both), good: p.linesOf(way) } }) }
        }
        let pairs = 0
        for (const v of p.order) {
          const need = p.badge[v] ^ x, found = seen.get(need) ?? 0, rooms = p.order.slice(0, p.order.indexOf(v)).filter((w) => p.badge[w] === need)
          pairs += found
          seen.set(p.badge[v], (seen.get(p.badge[v]) ?? 0) + 1)
          yield { at: ['look', 'put'], say: `Room ${v} has ${p.lamps(p.badge[v])} and needs ${p.lamps(need)}. ${found ? `${found === 1 ? 'One room before it has that' : `${found} rooms before it have that`}: ${said(rooms)}.` : 'No room before it has that.'} Then ${p.lamps(p.badge[v])} goes into the map.`, vars: { room: v, pairs }, map: draw({ tone: { now: [v], good: rooms } }), seen: { pairs: shown(), tone: { now: [p.lamps(p.badge[v])], ...(found && need !== p.badge[v] ? { good: [p.lamps(need)] } : {}) } } }
        }
        yield { at: 'end', say: `All rooms had their look into the map: ${many(pairs, 'pair')}.`, vars: { pairs }, map: draw(), seen: { pairs: shown() } }
        return pairs
      },
      code: {
        python: `
def pairs_that_show(passages, x):
    links = [[] for _ in range(len(passages) + 1)]
    for a, b, code in passages:
        links[a].append((b, code))
        links[b].append((a, code))
    badge = [-1] * len(links)
    badge[0] = 0                                     #@ begin
    rooms = [0]
    for room in rooms:
        for other, code in links[room]:
            if badge[other] < 0:
                badge[other] = badge[room] ^ code    #@ note
                rooms.append(other)
    seen, pairs = {}, 0
    for room in rooms:
        pairs += seen.get(badge[room] ^ x, 0)        #@ look
        seen[badge[room]] = seen.get(badge[room], 0) + 1     #@ put
    return pairs                                     #@ end
`,
        js: `
function pairsThatShow(passages, x) {
  const links = Array.from({ length: passages.length + 1 }, () => []);
  for (const [a, b, code] of passages) {
    links[a].push([b, code]);
    links[b].push([a, code]);
  }
  const badge = links.map(() => -1), rooms = [0];
  badge[0] = 0;                                      //@ begin
  for (const room of rooms) {
    for (const [other, code] of links[room]) {
      if (badge[other] >= 0) continue;
      badge[other] = badge[room] ^ code;             //@ note
      rooms.push(other);
    }
  }
  const seen = new Map();
  let pairs = 0;
  for (const room of rooms) {
    pairs += seen.get(badge[room] ^ x) ?? 0;         //@ look
    seen.set(badge[room], (seen.get(badge[room]) ?? 0) + 1);   //@ put
  }
  return pairs;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long pairsThatShow(int[][] passages, int x) {
    int n = passages.length + 1, end = 1;
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] p : passages) {
      links.get(p[0]).add(new int[] {p[1], p[2]});
      links.get(p[1]).add(new int[] {p[0], p[2]});
    }
    int[] badge = new int[n], rooms = new int[n];
    Arrays.fill(badge, -1);
    badge[0] = 0;                                    //@ begin
    for (int i = 0; i < end; i++) {
      int room = rooms[i];
      for (int[] next : links.get(room)) {
        if (badge[next[0]] >= 0) continue;
        badge[next[0]] = badge[room] ^ next[1];      //@ note
        rooms[end++] = next[0];
      }
    }
    Map<Integer, Integer> seen = new HashMap<>();
    long pairs = 0;
    for (int room : rooms) {
      pairs += seen.getOrDefault(badge[room] ^ x, 0);          //@ look
      seen.merge(badge[room], 1, Integer::sum);      //@ put
    }
    return pairs;                                    //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

long long pairsThatShow(const vector<vector<int>>& passages, int x) {
  vector<vector<pair<int, int>>> links(passages.size() + 1);
  for (const vector<int>& p : passages) {
    links[p[0]].push_back({p[1], p[2]});
    links[p[1]].push_back({p[0], p[2]});
  }
  vector<int> badge(links.size(), -1), rooms = {0};
  badge[0] = 0;                                      //@ begin
  for (size_t i = 0; i < rooms.size(); i++) {
    int room = rooms[i];
    for (auto [other, code] : links[room]) {
      if (badge[other] >= 0) continue;
      badge[other] = badge[room] ^ code;             //@ note
      rooms.push_back(other);
    }
  }
  unordered_map<int, int> seen;
  long long pairs = 0;
  for (int room : rooms) {
    auto found = seen.find(badge[room] ^ x);         //@ look
    if (found != seen.end()) pairs += found->second;
    seen[badge[room]]++;                             //@ put
  }
  return pairs;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts every pair from both ends',
      js: `
function pairsThatShow(passages, x) {
  const links = Array.from({ length: passages.length + 1 }, () => []);
  for (const [a, b, c] of passages) { links[a].push([b, c]); links[b].push([a, c]); }
  let pairs = 0;
  for (let s = 0; s < links.length; s++) {
    const waiting = [[s, -1, 0]];
    while (waiting.length) {
      const [v, back, shows] = waiting.pop();
      if (shows === x && v !== s) pairs++;
      for (const [w, c] of links[v]) if (w !== back) waiting.push([w, v, shows ^ c]);
    }
  }
  return pairs;
}
`,
    },
    {
      name: 'Pairs a room with itself when x is 0',
      js: `
function pairsThatShow(passages, x) {
  const links = Array.from({ length: passages.length + 1 }, () => []);
  for (const [a, b, c] of passages) { links[a].push([b, c]); links[b].push([a, c]); }
  const badge = links.map(() => -1), rooms = [0], seen = new Map();
  badge[0] = 0;
  for (const v of rooms) for (const [w, c] of links[v]) if (badge[w] < 0) { badge[w] = badge[v] ^ c; rooms.push(w); }
  let pairs = 0;
  for (const v of rooms) {
    seen.set(badge[v], (seen.get(badge[v]) ?? 0) + 1);
    pairs += seen.get(badge[v] ^ x) ?? 0;
  }
  return pairs;
}
`,
    },
    {
      name: 'Counts only the ways that begin in room 0',
      js: `
function pairsThatShow(passages, x) {
  const links = Array.from({ length: passages.length + 1 }, () => []);
  for (const [a, b, c] of passages) { links[a].push([b, c]); links[b].push([a, c]); }
  const badge = links.map(() => -1), rooms = [0];
  badge[0] = 0;
  for (const v of rooms) for (const [w, c] of links[v]) if (badge[w] < 0) { badge[w] = badge[v] ^ c; rooms.push(w); }
  return rooms.slice(1).filter((v) => badge[v] === x).length;
}
`,
    },
    {
      name: 'Counts only the ways away from room 0',
      js: `
function pairsThatShow(passages, x) {
  const links = Array.from({ length: passages.length + 1 }, () => []);
  for (const [a, b, c] of passages) { links[a].push([b, c]); links[b].push([a, c]); }
  const open = new Map(), waiting = [[0, -1, 0, false]];
  let pairs = 0;
  while (waiting.length) {
    const [v, back, shows, done] = waiting.pop();
    if (done) { open.set(shows, open.get(shows) - 1); continue; }
    pairs += open.get(shows ^ x) ?? 0;
    open.set(shows, (open.get(shows) ?? 0) + 1);
    waiting.push([v, back, shows, true]);
    for (const [w, c] of links[v]) if (w !== back) waiting.push([w, v, shows ^ c, false]);
  }
  return pairs;
}
`,
    },
    {
      name: 'Adds the codes up',
      js: `
function pairsThatShow(passages, x) {
  const links = Array.from({ length: passages.length + 1 }, () => []);
  for (const [a, b, c] of passages) { links[a].push([b, c]); links[b].push([a, c]); }
  const sum = links.map(() => -1), rooms = [0], seen = new Map();
  sum[0] = 0;
  for (const v of rooms) for (const [w, c] of links[v]) if (sum[w] < 0) { sum[w] = sum[v] + c; rooms.push(w); }
  let pairs = 0;
  for (const v of rooms) {
    pairs += seen.get(sum[v] ^ x) ?? 0;
    seen.set(sum[v], (seen.get(sum[v]) ?? 0) + 1);
  }
  return pairs;
}
`,
    },
    {
      name: 'Takes each passage in one direction only',
      js: `
function pairsThatShow(passages, x) {
  const links = Array.from({ length: passages.length + 1 }, () => []);
  for (const [a, b, c] of passages) links[a].push([b, c]);
  const badge = links.map(() => 0), rooms = [0], seen = new Map();
  for (const v of rooms) for (const [w, c] of links[v]) { badge[w] = badge[v] ^ c; rooms.push(w); }
  let pairs = 0;
  for (const v of rooms) {
    pairs += seen.get(badge[v] ^ x) ?? 0;
    seen.set(badge[v], (seen.get(badge[v]) ?? 0) + 1);
  }
  return pairs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Entering the room before the look into the map', text: 'With `x` = 0 a room looks for its own note. If it stands in the map already, it finds itself. Look first, then enter it.', wrong: 'Pairs a room with itself when x is 0', shows: { passages: [[2, 0, 1], [1, 2, 3]], x: 0 } },
    { title: 'Only ways that lead outwards', text: 'A way may go back towards room 0 first and then out again. Somebody who removes a note from the map when leaving a room, as for sums on the way down, misses all ways that turn.', wrong: 'Counts only the ways away from room 0', shows: { passages: [[0, 1, 1], [0, 2, 2]], x: 3 } },
    { title: 'Counting from both ends', text: 'From 3 to 5 and from 5 to 3 is one pair. In the map this happens by itself, because each room looks only at those before it. With a walk from every room you have to compare the numbers or halve the sum.', wrong: 'Counts every pair from both ends', shows: { passages: [[0, 1, 5]], x: 5 } },
    { title: 'Searching the room where both ways part', text: 'That is not wrong, only a lot of work for nothing. Whatever lies above this room stands in both notes, and with XOR it vanishes without anybody knowing where it ends.' },
  ],
  questions: [
    { q: 'Why does this work with XOR and not with sums?', a: 'A number XOR itself is 0, so the shared part vanishes when two notes are joined. In a sum it would stay there twice. To take it out you would have to know the sum at the room where the ways part, and that room is another one for each pair. Sums need the balance points of the tree.' },
    { q: 'Does it matter which room I start in?', a: 'No. Another start changes all notes by the same number, namely by what the badge shows between the two starts. In the XOR of two notes this number stands twice and vanishes.' },
    { q: 'How do I find the pair with the largest XOR instead?', a: 'The notes are the same. But instead of a map you need a tree of binary digits: it holds all notes, and for each one you walk down and choose the opposite digit wherever there is one. That costs 20 steps for each room.' },
    { q: 'Could a plain list replace the map?', a: 'Here yes. There are only 1,048,576 different notes, so a list with a counter for each is small enough and a little faster. With codes up to a billion you need the map, or you sort the notes.' },
  ],
  related: ['count-stretches-with-given-xor', 'distance-between-many-pairs', 'count-downward-paths-with-given-sum', 'count-pairs-at-distance-k'],
}
