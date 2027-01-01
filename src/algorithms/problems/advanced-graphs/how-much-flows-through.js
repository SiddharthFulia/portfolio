const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const litres = (k) => (k === 1 ? '1 litre' : `${k} litres`)
// The pipes of the first sample: an upper and a lower way, and one pipe that leads across
const SPOTS = { '[[2,0,4],[0,1,3],[2,5,3],[0,3,2],[5,1,3],[1,4,3],[3,4,3]]': [[1.1, 0], [2.5, 2], [0, 1], [2.5, 0], [3.6, 1], [1.1, 2]] }
const spotsOf = (pipes) => SPOTS[JSON.stringify(pipes)]

// The pipes with what can be sent through each in both directions. Line 2 · i is pipe i, line 2 · i + 1 its way back
function netOf(n, pipes) {
  const to = [], room = [], out = upTo(n).map(() => [])
  for (const [a, b, limit] of pipes) { out[a].push(to.length); to.push(b); room.push(limit); out[b].push(to.length); to.push(a); room.push(0) }
  return { to, room, out }
}
// How a state of the pipes is drawn: "3/4" are 3 litres in a pipe for 4
function painter(n, pipes, net) {
  const nodes = upTo(n), pos = spotsOf(pipes)
  const pipeOf = (e) => (e % 2 ? [net.to[e], net.to[e - 1]] : [net.to[e + 1], net.to[e]])
  return (tone = {}, way = [], notes) => ({
    nodes, pos, tone, ...(notes ? { notes } : {}),
    edges: pipes.map(([a, b, limit], i) => [a, b, `${net.room[2 * i + 1]}/${limit}`]),
    paths: { now: way.filter((e) => e % 2 === 0).map(pipeOf), bad: way.filter((e) => e % 2).map(pipeOf) },
  })
}
const arrow = (net, e) => `${net.to[e ^ 1]} → ${net.to[e]}`
// What to say about a way, and what has changed after sending something through it
function aboutWay(net, way, sent, spring) {
  const back = way.filter((e) => e % 2), points = [spring, ...way.map((e) => net.to[e])]
  if (!back.length) return `The way ${points.join(', ')} has room for ${list(way.map((e) => net.room[e]))}. The narrowest place decides: ${litres(sent)}.`
  const e = back[0]
  return `A way is ${points.join(', ')}. From ${net.to[e ^ 1]} to ${net.to[e]} it goes against the arrow: ${net.room[e]} ${net.room[e] === 1 ? 'flows' : 'flow'} there and can be taken back. The narrowest place allows ${sent}.`
}
function aboutSent(net, way, sent, total) {
  const back = way.filter((e) => e % 2), full = way.filter((e) => e % 2 === 0 && net.room[e] === 0)
  if (back.length) { const e = back[0]; return `Send ${litres(sent)}. Junction ${net.to[e]} now passes ${sent === 1 ? 'it' : 'them'} on elsewhere, and junction ${net.to[e ^ 1]} gets as much from the new way instead. So ${litres(total)} arrive.` }
  return `Send ${sent}. ${full.length ? `${full.length === 1 ? 'Full is' : 'Full are'} now ${list(full.map((e) => arrow(net, e)))}. ` : ''}${litres(total)} ${total === 1 ? 'arrives' : 'arrive'} so far.`
}
// The points that still can be reached, and the full pipes around them: the proof that no more gets through
function border(n, pipes, net, spring) {
  const seen = [spring]
  for (const x of seen) for (const e of net.out[x]) if (net.room[e] > 0 && !seen.includes(net.to[e])) seen.push(net.to[e])
  const cut = pipes.flatMap(([a, b], i) => (seen.includes(a) && !seen.includes(b) ? [2 * i] : []))
  return { seen: seen.sort((a, b) => a - b), cut }
}
function aboutEnd(net, pipes, { seen, cut }, total) {
  if (!cut.length) return `There is no way from the spring to the village at all. The answer is ${total}.`
  const sum = cut.map((e) => pipes[e / 2][2])
  return `No way is left. You still get to ${seen.length > 5 ? `${seen.length} points` : list(seen)}, but every pipe that leads on is full: ${cut.length > 4 ? `${cut.length} pipes with ${total} in all` : `${list(cut.map((e) => arrow(net, e)))}${cut.length > 1 ? `, ${sum.join(' + ')} = ${total}` : ''}`}. That is the answer.`
}

export default {
  rank: 320,
  title: 'How much flows through the pipes',
  known: ['maximum flow', 'Ford–Fulkerson method', 'Dinic’s algorithm'],
  also: ['Edmonds–Karp algorithm', 'max flow min cut', 'residual network'],
  level: 'hard',
  tags: ['flow', 'graph', 'breadth-first search', 'depth-first search'],
  topics: ['graphs', 'graph-traversal'],
  about: 'Water runs from a spring to a village through many pipes, each with a limit. How many litres per second can arrive at most?',

  task: [
    'A spring supplies a village through a net of pipes with `n` junctions, numbered from 0 to `n - 1`. A pipe `[a, b, limit]` leads from `a` to `b`, and at most `limit` litres per second fit through it. Water cannot run back in it.',
    'The spring at junction `spring` has more than enough water. At all other junctions nothing is stored or lost: what comes in has to go out again, and it may be split up in any way. Only the `village` keeps what arrives.',
    'Return how many litres per second can arrive in the village at most.',
  ],
  call: {
    name: 'mostWater',
    takes: {
      n: { type: 'int', label: 'Junctions', min: 2, max: 500, most: 7 },
      pipes: { type: 'int[][]', label: 'Pipes (from, to, limit)', min: 0, max: 1000, least: 0, upTo: 5000, most: 10 },
      spring: { type: 'int', label: 'Spring', min: 0, max: 499, most: 6 },
      village: { type: 'int', label: 'Village', min: 0, max: 499, most: 6 },
    },
    gives: 'int',
    valid({ n, pipes, spring, village }) {
      if (pipes.some((p) => p.length !== 3)) return 'Each pipe needs two junctions and a limit, such as [0, 3, 5].'
      if (pipes.some(([a, b]) => a === b)) return 'A pipe has to lead to another junction.'
      const far = [...pipes.flatMap(([a, b]) => [a, b]), spring, village].find((x) => x >= n)
      if (far !== undefined) return `There is no junction ${far}. With ${n} junctions the last one is ${n - 1}.`
      if (pipes.some((p) => p[2] < 1)) return 'A pipe has to let through at least 1 litre.'
      if (spring === village) return 'Spring and village have to be two different junctions.'
      if (new Set(pipes.map(([a, b]) => a * n + b)).size < pipes.length) return 'There may be only one pipe from one junction to the same other one.'
    },
  },
  examples: [
    { in: { n: 6, pipes: [[2, 0, 4], [0, 1, 3], [2, 5, 3], [0, 3, 2], [5, 1, 3], [1, 4, 3], [3, 4, 3]], spring: 2, village: 4 }, out: 5, why: '2 litres run over 0 and 3, and 3 litres over 5 and 1. More is impossible: all water has to go through 0 → 3 or 1 → 4, and these take 2 and 3.' },
    { in: { n: 3, pipes: [[1, 0, 7], [0, 2, 5], [1, 2, 4]], spring: 1, village: 2 }, out: 9, why: '5 litres go over 0, because the second pipe is narrower than the first, and 4 go directly.' },
    { in: { n: 4, pipes: [[0, 1, 6], [2, 1, 3], [2, 3, 8]], spring: 0, village: 3 }, out: 0, why: 'Water gets as far as 1, but the pipe between 1 and 2 leads in the wrong direction.' },
  ],
  limits: [
    { is: '2 to 500 junctions, 0 to 5,000 pipes', so: 'There can be more ways through the net than anybody could count. So do not go through all of them.' },
    { is: 'No pipe lets through more than 1,000 litres per second', so: 'The answer can be large. A method that adds one litre at a time takes long for it.' },
  ],
  hints: [
    'Find any way on which every pipe has room left. How much can you send through it, and which pipe decides?',
    'After a few ways nothing may be possible any more, although a better division exists. Which decision would you like to take back, and how could you allow that?',
    'Imagine that 3 litres run from A to B. If B gets a litre from elsewhere, A can send its litre to another place. So for the search it is as if a pipe led from B to A.',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'on each pipe: litres now / limit', directed: true } },
    *steps({ n, pipes, spring, village }) {
      const net = netOf(n, pipes), paint = painter(n, pipes, net), base = { good: [spring], kept: [village] }
      const put = (flows) => flows.forEach((f, i) => { net.room[2 * i] = pipes[i][2] - f; net.room[2 * i + 1] = f })
      yield { say: 'The spring is at 2, the village at 4. Every pipe has a limit: 0/4 means that nothing flows yet and 4 litres per second would fit.', net: paint(base) }
      yield { say: 'Wanted is the largest amount that can arrive at 4 in every second.', net: paint({ good: [spring], now: [village] }) }
      put([3, 3, 0, 0, 0, 3, 0])
      yield { say: 'Send 3 litres over 0 and 1. The pipe 2 → 0 would take 4, but the other two only take 3.', net: paint(base, [0, 2, 10]) }
      put([4, 3, 0, 1, 0, 3, 1])
      yield { say: 'One more litre fits over 0 and 3. That makes 4, and now 2 → 0 is full. From 5 you get to 1, but 1 → 4 is full as well.', net: paint(base, [0, 6, 12]) }
      put([4, 2, 1, 2, 1, 3, 2])
      yield { say: 'It gets better if 0 sends one litre to 3 instead of 1. Then 1 has room for a litre from 5, and 5 litres arrive.', net: paint(base, [4, 8]) }
      yield { say: 'What comes in at a junction goes out again: at 0 come in 4, and 2 go to 1 and 2 to 3.', net: paint({ ...base, pair: [0] }, [0, 2, 6]) }
      yield { say: 'More is impossible. All water has to pass 0 → 3 or 1 → 4, and both are full: 2 + 3 = 5. That is the answer.', net: paint({ good: [2, 0, 5, 1], kept: [3, 4] }, [6, 10]) }
    },
  },
  hidden: [
    { name: 'No pipes', in: { n: 2, pipes: [], spring: 0, village: 1 }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'A single pipe', in: { n: 2, pipes: [[1, 0, 8]], spring: 1, village: 0 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One narrow place for all', in: { n: 6, pipes: [[0, 1, 9], [0, 2, 9], [1, 3, 9], [2, 3, 9], [3, 4, 4], [4, 5, 20]], spring: 0, village: 5 }, breaks: 'Code that compares only what leaves the spring and what enters the village.', catches: ['Compares only what leaves the spring and what enters the village'] },
    { name: 'A narrow pipe leads across', in: { n: 4, pipes: [[0, 1, 50], [0, 2, 50], [1, 2, 1], [1, 3, 50], [2, 3, 50]], spring: 0, village: 3 }, breaks: 'Code that never takes anything back.', catches: ['Never takes anything back', 'Uses only the widest single way'] },
    { name: 'Water in a circle does not help', in: { n: 5, pipes: [[0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 1, 5], [2, 4, 3]], spring: 0, village: 4 }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Two decisions have to be taken back', in: { n: 7, pipes: [[0, 1, 1], [1, 2, 1], [2, 6, 1], [0, 3, 1], [3, 2, 1], [1, 4, 1], [4, 5, 1], [5, 6, 1]], spring: 0, village: 6 }, breaks: 'Code that uses every pipe for one way only.', catches: ['Never takes anything back', 'Uses only the widest single way', 'Uses every pipe for one way only'] },
    { name: 'Pipes in both directions', in: { n: 4, pipes: [[0, 1, 3], [0, 2, 2], [1, 2, 4], [2, 1, 4], [1, 3, 1], [2, 3, 6]], spring: 0, village: 3 }, breaks: 'Code that uses only the widest single way.', catches: ['Uses only the widest single way', 'Uses every pipe for one way only'] },
    { name: 'More comes in than goes out', in: { n: 5, pipes: [[4, 0, 6], [4, 1, 7], [4, 2, 5], [0, 3, 2], [1, 3, 3], [2, 3, 4]], spring: 4, village: 3 }, breaks: 'Code that uses only the widest single way.', catches: ['Uses only the widest single way'] },
    { name: 'Random, size 500', size: 500, make: 'random', breaks: 'Code that uses every pipe for one way only, or that uses only the widest single way.', catches: ['Uses only the widest single way', 'Uses every pipe for one way only'] },
    { name: 'Hardest, size 500', size: 500, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Send water along any way with room” runs out of time here in Python.', catches: ['any-way-with-room: python', 'Never takes anything back', 'Compares only what leaves the spring and what enters the village', 'Uses only the widest single way', 'Uses every pipe for one way only'], near: ['any-way-with-room: js, java, cpp'] },
  ],
  random(r, n) {
    const size = n || r.int(2, 7), pipes = new Map(), mix = r.shuffle(upTo(size))
    const add = (a, b, limit) => { if (a !== b) pipes.set(a * size + b, [mix[a], mix[b], limit]) }
    if (n) {
      const reach = Math.ceil(n / 12) + 12
      while (pipes.size < Math.min(10 * n, (n * (n - 1)) / 2)) { const a = r.int(0, n - 1); add(a, Math.min(n - 1, Math.max(0, a + r.int(-2, reach))), r.int(1, 1000)) }
    } else {
      for (let tries = r.int(size, 10); tries > 0; tries--) { const a = r.int(0, size - 1), b = r.int(0, size - 1); add(r.chance(0.8) ? Math.min(a, b) : a, r.chance(0.8) ? Math.max(a, b) : b, r.int(1, 9)) }
    }
    return { n: size, pipes: r.shuffle([...pipes.values()]), spring: mix[0], village: mix[size - 1] }
  },
  // Layers of junctions, every one with pipes to several of the next layer
  worst(n) {
    const wide = Math.max(1, Math.floor(Math.sqrt(n - 2))), rows = Math.max(1, Math.floor((n - 2) / wide)), pipes = [], at = (i, k) => 1 + i * wide + k
    for (let k = 0; k < wide; k++) {
      pipes.push([0, at(0, k), 1000], [at(rows - 1, k), n - 1, 1000])
      for (let i = 0; i + 1 < rows; i++) for (let s = 0; s < Math.min(wide, 8); s++) pipes.push([at(i, k), at(i + 1, (k + s) % wide), 1 + ((i * 131 + k * 37 + s * 71) % 300)])
    }
    return { n, pipes, spring: 0, village: n - 1 }
  },

  approaches: [
    {
      id: 'any-way-with-room',
      name: 'Send water along any way with room',
      time: 'O(m · F)', space: 'O(n + m)',
      growth: false,
      cost: 'F is the answer. Every way adds at least 1 litre, so there are F ways at most, and the search for one looks at each of the m pipes once.',
      idea: [
        'Look for a way from the spring to the village on which every pipe has room left. Send as much through it as its narrowest place allows. Then look for the next way, until there is none.',
        'That alone can end too early, because a first way may take a pipe that others need. So allow the search to **take water back**: where 3 litres run from A to B, the search may also go from B to A, with a room of 3.',
        'In the code every pipe is stored as two lines next to each other: `room` of the first is what still fits, `room` of the second what can be taken back. Sending something makes one smaller and the other larger. `e ^ 1` flips the last bit of `e` and gives its partner: 0 and 1 belong together, 2 and 3, and so on.',
      ],
      right: 'Taking back does not break any rule: A sends the litre elsewhere, and B gets it from the new way. When no way is left, draw a line around all junctions you still can reach. Every pipe that leads out of it is full, and nothing comes back in. So no other division can get more water across this line.',
      use: 'When the answer is a small number, for example when every pipe has the limit 1. With large limits an unlucky choice of ways can take very long.',
      views: { net: { type: 'graph', label: 'on each pipe: litres now / limit', directed: true } },
      *steps({ n, pipes, spring, village }) {
        const net = netOf(n, pipes), paint = painter(n, pipes, net), base = { good: [spring], kept: [village] }
        let total = 0
        yield { at: 'begin', say: `Wanted is the largest amount that can run from ${spring} to ${village}. As long as there is a way with room in every pipe, send something along it.`, vars: { total }, net: paint(base) }
        for (;;) {
          const seen = new Set()
          const find = (at) => {
            if (at === village) return []
            seen.add(at)
            for (const e of net.out[at]) if (net.room[e] > 0 && !seen.has(net.to[e])) { const rest = find(net.to[e]); if (rest) return [e, ...rest] }
            return null
          }
          const way = find(spring)
          if (!way) break
          const sent = Math.min(...way.map((e) => net.room[e])), on = [...new Set(way.map((e) => net.to[e]))].filter((x) => x !== village)
          yield { at: 'way', say: aboutWay(net, way, sent, spring), vars: { total }, net: paint({ ...base, pair: on }, way) }
          for (const e of way) { net.room[e] -= sent; net.room[e ^ 1] += sent }
          total += sent
          yield { at: 'send', say: aboutSent(net, way, sent, total), vars: { total }, net: paint({ ...base, pair: on }, way) }
        }
        const edge = border(n, pipes, net, spring)
        yield { at: 'end', say: aboutEnd(net, pipes, edge, total), vars: { total }, net: paint({ good: edge.seen, kept: [village] }, edge.cut) }
        return total
      },
      code: {
        python: `
def most_water(n, pipes, spring, village):
    out = [[] for _ in range(n)]
    to, room = [], []
    for a, b, limit in pipes:
        out[a].append(len(to))
        to.append(b)
        room.append(limit)
        out[b].append(len(to))     # the way back, with nothing to take back yet
        to.append(a)
        room.append(0)

    def push(at, amount, seen):
        if at == village:
            return amount                      #@ way
        seen.add(at)
        for e in out[at]:
            if room[e] > 0 and to[e] not in seen:   #@ way
                sent = push(to[e], min(amount, room[e]), seen)   #@ way
                if sent > 0:
                    room[e] -= sent            #@ send
                    room[e ^ 1] += sent        #@ send
                    return sent
        return 0

    total = 0
    while True:                                #@ begin
        sent = push(spring, 10 ** 9, set())
        if sent == 0:                          #@ end
            return total                       #@ end
        total += sent
`,
        js: `
function mostWater(n, pipes, spring, village) {
  const out = Array.from({ length: n }, () => []);
  const to = [], room = [];
  for (const [a, b, limit] of pipes) {
    out[a].push(to.length);
    to.push(b);
    room.push(limit);
    out[b].push(to.length);        // the way back, with nothing to take back yet
    to.push(a);
    room.push(0);
  }

  function push(at, amount, seen) {
    if (at === village) return amount;         //@ way
    seen.add(at);
    for (const e of out[at]) {
      if (room[e] === 0 || seen.has(to[e])) continue;   //@ way
      const sent = push(to[e], Math.min(amount, room[e]), seen);   //@ way
      if (sent > 0) {
        room[e] -= sent;                       //@ send
        room[e ^ 1] += sent;                   //@ send
        return sent;
      }
    }
    return 0;
  }

  let total = 0;
  while (true) {                               //@ begin
    const sent = push(spring, Infinity, new Set());
    if (sent === 0) return total;              //@ end
    total += sent;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> out;
  static int[] to, room;

  static int push(int at, int village, int amount, boolean[] seen) {
    if (at == village) return amount;          //@ way
    seen[at] = true;
    for (int e : out.get(at)) {
      if (room[e] == 0 || seen[to[e]]) continue;   //@ way
      int sent = push(to[e], village, Math.min(amount, room[e]), seen);   //@ way
      if (sent > 0) {
        room[e] -= sent;                       //@ send
        room[e ^ 1] += sent;                   //@ send
        return sent;
      }
    }
    return 0;
  }

  static int mostWater(int n, int[][] pipes, int spring, int village) {
    out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    to = new int[2 * pipes.length];
    room = new int[2 * pipes.length];
    for (int i = 0; i < pipes.length; i++) {
      out.get(pipes[i][0]).add(2 * i);
      to[2 * i] = pipes[i][1];
      room[2 * i] = pipes[i][2];
      out.get(pipes[i][1]).add(2 * i + 1);   // the way back, with nothing to take back yet
      to[2 * i + 1] = pipes[i][0];
    }

    int total = 0;
    while (true) {                             //@ begin
      int sent = push(spring, village, Integer.MAX_VALUE, new boolean[n]);
      if (sent == 0) return total;             //@ end
      total += sent;
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

struct Net {
  vector<vector<int>> out;
  vector<int> to, room;
  int village;

  int push(int at, int amount, vector<bool>& seen) {
    if (at == village) return amount;          //@ way
    seen[at] = true;
    for (int e : out[at]) {
      if (room[e] == 0 || seen[to[e]]) continue;   //@ way
      int sent = push(to[e], min(amount, room[e]), seen);   //@ way
      if (sent > 0) {
        room[e] -= sent;                       //@ send
        room[e ^ 1] += sent;                   //@ send
        return sent;
      }
    }
    return 0;
  }
};

int mostWater(int n, const vector<vector<int>>& pipes, int spring, int village) {
  Net net;
  net.out.resize(n);
  net.village = village;
  for (const auto& pipe : pipes) {
    net.out[pipe[0]].push_back(net.to.size());
    net.to.push_back(pipe[1]);
    net.room.push_back(pipe[2]);
    net.out[pipe[1]].push_back(net.to.size());   // the way back, nothing to take back yet
    net.to.push_back(pipe[0]);
    net.room.push_back(0);
  }

  int total = 0;
  while (true) {                               //@ begin
    vector<bool> seen(n, false);
    int sent = net.push(spring, INT_MAX, seen);
    if (sent == 0) return total;               //@ end
    total += sent;
  }
}
`,
      },
    },
    {
      id: 'shortest-way-with-room',
      name: 'Always take a way with the fewest pipes',
      time: 'O(n · m²)', space: 'O(n + m)',
      growth: false,
      cost: 'Each of the m pipes can be the narrowest place about n / 2 times at most, so there are n · m ways at most, and finding one costs m steps. In practice it is far less.',
      idea: [
        'The first method can be unlucky: two ways may use the same narrow pipe again and again, forwards and backwards, one litre each time. This cannot happen if you always take a way with as few pipes as possible.',
        'You find it by going outward in rings: first all junctions one pipe away, then two, and so on. `cameBy` remembers over which line each junction was reached. When the village is reached, go back over these notes, find the narrowest place and send.',
        'The lines for taking back are there as before, and they count as pipes too.',
      ],
      right: 'It ends for the same reason: when the village is not reached, all pipes around the reached junctions are full. It is quick, because the shortest way never gets shorter again. A pipe that was the narrowest place can be so once more only when the way has become longer by two pipes.',
      use: 'When limits are large or not even whole numbers. Then the first method has no good bound, and this one still has.',
      views: { net: { type: 'graph', label: 'on each pipe: litres now / limit', directed: true }, line: { type: 'row', label: 'junctions in the order they were reached', index: false } },
      *steps({ n, pipes, spring, village }) {
        const net = netOf(n, pipes), paint = painter(n, pipes, net), base = { good: [spring], kept: [village] }
        let total = 0
        yield { at: 'begin', say: `Wanted is the largest amount that can run from ${spring} to ${village}. Search outward from ${spring}, ring by ring, only through pipes with room left.`, vars: { total }, net: paint(base), line: { cells: [spring], tone: { good: [0] } } }
        for (;;) {
          const cameBy = Array(n).fill(-1), line = [spring]
          for (const at of line) {
            if (cameBy[village] >= 0) break
            for (const e of net.out[at]) if (net.room[e] > 0 && cameBy[net.to[e]] < 0 && net.to[e] !== spring) { cameBy[net.to[e]] = e; line.push(net.to[e]) }
          }
          if (cameBy[village] < 0) {
            const edge = border(n, pipes, net, spring)
            yield { at: ['search', 'end'], say: aboutEnd(net, pipes, edge, total), vars: { total }, net: paint({ good: edge.seen, kept: [village] }, edge.cut), line: { cells: line } }
            return total
          }
          const way = []
          for (let at = village; at !== spring; at = net.to[way[0] ^ 1]) way.unshift(cameBy[at])
          const sent = Math.min(...way.map((e) => net.room[e])), on = [...new Set(way.map((e) => net.to[e]))].filter((x) => x !== village)
          const cells = { cells: line, tone: { now: line.flatMap((x, i) => (x === village ? [i] : [])), pair: line.flatMap((x, i) => (on.includes(x) ? [i] : [])) } }
          yield { at: ['search', 'way'], say: aboutWay(net, way, sent, spring).replace('The way', `The village is reached after ${way.length} ${way.length === 1 ? 'pipe' : 'pipes'}. The way`).replace('A way is', `After ${way.length} pipes:`), vars: { total }, net: paint({ ...base, pair: on }, way), line: cells }
          for (const e of way) { net.room[e] -= sent; net.room[e ^ 1] += sent }
          total += sent
          yield { at: 'send', say: aboutSent(net, way, sent, total), vars: { total }, net: paint({ ...base, pair: on }, way), line: cells }
        }
      },
      code: {
        python: `
def most_water(n, pipes, spring, village):
    out = [[] for _ in range(n)]
    to, room = [], []
    for a, b, limit in pipes:
        for start, end, free in ((a, b, limit), (b, a, 0)):
            out[start].append(len(to))
            to.append(end)
            room.append(free)

    total = 0
    while True:                                #@ begin
        came_by = [-1] * n
        line = [spring]
        for at in line:                        #@ search
            for e in out[at]:
                other = to[e]
                if room[e] > 0 and came_by[other] < 0 and other != spring:   #@ search
                    came_by[other] = e         #@ search
                    line.append(other)
            if came_by[village] >= 0:
                break
        if came_by[village] < 0:               #@ end
            return total                       #@ end

        way = []
        at = village
        while at != spring:                    #@ way
            way.append(came_by[at])            #@ way
            at = to[came_by[at] ^ 1]
        sent = min(room[e] for e in way)       #@ way
        for e in way:
            room[e] -= sent                    #@ send
            room[e ^ 1] += sent                #@ send
        total += sent                          #@ send
`,
        js: `
function mostWater(n, pipes, spring, village) {
  const out = Array.from({ length: n }, () => []);
  const to = [], room = [];
  for (const [a, b, limit] of pipes) {
    for (const [start, end, free] of [[a, b, limit], [b, a, 0]]) {
      out[start].push(to.length);
      to.push(end);
      room.push(free);
    }
  }

  let total = 0;
  while (true) {                               //@ begin
    const cameBy = Array(n).fill(-1);
    const line = [spring];
    for (const at of line) {                   //@ search
      for (const e of out[at]) {
        const other = to[e];
        if (room[e] === 0 || cameBy[other] >= 0 || other === spring) continue;   //@ search
        cameBy[other] = e;                     //@ search
        line.push(other);
      }
      if (cameBy[village] >= 0) break;
    }
    if (cameBy[village] < 0) return total;     //@ end

    const way = [];
    for (let at = village; at !== spring; at = to[cameBy[at] ^ 1]) {   //@ way
      way.push(cameBy[at]);                    //@ way
    }
    const sent = Math.min(...way.map((e) => room[e]));   //@ way
    for (const e of way) {
      room[e] -= sent;                         //@ send
      room[e ^ 1] += sent;                     //@ send
    }
    total += sent;                             //@ send
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostWater(int n, int[][] pipes, int spring, int village) {
    List<List<Integer>> out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    int[] to = new int[2 * pipes.length], room = new int[2 * pipes.length];
    for (int i = 0; i < pipes.length; i++) {
      out.get(pipes[i][0]).add(2 * i);
      out.get(pipes[i][1]).add(2 * i + 1);
      to[2 * i] = pipes[i][1];
      to[2 * i + 1] = pipes[i][0];
      room[2 * i] = pipes[i][2];
    }

    int total = 0;
    while (true) {                             //@ begin
      int[] cameBy = new int[n];
      Arrays.fill(cameBy, -1);
      Deque<Integer> line = new ArrayDeque<>(List.of(spring));
      while (!line.isEmpty() && cameBy[village] < 0) {
        for (int e : out.get(line.poll())) {   //@ search
          int other = to[e];
          if (room[e] == 0 || cameBy[other] >= 0 || other == spring) continue;   //@ search
          cameBy[other] = e;                   //@ search
          line.add(other);
        }
      }
      if (cameBy[village] < 0) return total;   //@ end

      int sent = Integer.MAX_VALUE;
      for (int at = village; at != spring; at = to[cameBy[at] ^ 1]) {   //@ way
        sent = Math.min(sent, room[cameBy[at]]);   //@ way
      }
      for (int at = village; at != spring; at = to[cameBy[at] ^ 1]) {
        room[cameBy[at]] -= sent;              //@ send
        room[cameBy[at] ^ 1] += sent;          //@ send
      }
      total += sent;                           //@ send
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int mostWater(int n, const vector<vector<int>>& pipes, int spring, int village) {
  vector<vector<int>> out(n);
  vector<int> to, room;
  for (const auto& pipe : pipes) {
    out[pipe[0]].push_back(to.size());
    to.push_back(pipe[1]);
    room.push_back(pipe[2]);
    out[pipe[1]].push_back(to.size());
    to.push_back(pipe[0]);
    room.push_back(0);
  }

  int total = 0;
  while (true) {                               //@ begin
    vector<int> cameBy(n, -1), line{spring};
    for (size_t i = 0; i < line.size() && cameBy[village] < 0; i++) {
      for (int e : out[line[i]]) {             //@ search
        int other = to[e];
        if (room[e] == 0 || cameBy[other] >= 0 || other == spring) continue;   //@ search
        cameBy[other] = e;                     //@ search
        line.push_back(other);
      }
    }
    if (cameBy[village] < 0) return total;     //@ end

    int sent = INT_MAX;
    for (int at = village; at != spring; at = to[cameBy[at] ^ 1]) {   //@ way
      sent = min(sent, room[cameBy[at]]);      //@ way
    }
    for (int at = village; at != spring; at = to[cameBy[at] ^ 1]) {
      room[cameBy[at]] -= sent;                //@ send
      room[cameBy[at] ^ 1] += sent;            //@ send
    }
    total += sent;                             //@ send
  }
}
`,
      },
    },
    {
      id: 'all-ways-of-a-level-plan',
      name: 'One plan of levels for many ways',
      time: 'O(n² · m)', space: 'O(n + m)',
      growth: false,
      cost: 'There are n rounds at most, since the ways get longer from round to round. In a round there are m ways at most, each with up to n steps. Real nets need only a few rounds.',
      idea: [
        'Searching anew after every single way is a waste, since the rings hardly change. So search once, write down for every junction its `level`, the number of pipes from the spring, and use this plan for as many ways as possible.',
        'On these ways only go from one level to the next. `turn` remembers for each junction which of its pipes is being tried. A pipe that was of no use once is never tried again in this round, because in this plan nothing can become free again.',
        'When no way is left in the plan, make a new one with the changed pipes. If the village gets no level any more, you are done.',
      ],
      right: 'Skipping a used up pipe is safe: in one round water runs only from lower to higher levels, so what is taken back would lead down, and this plan has no use for it. In the next round all shortest ways of the old length are gone, therefore the village lies further away. That can happen n times at most.',
      use: 'The usual choice for real tasks: large nets, and pairs between two sides, for which it needs only about √n rounds.',
      views: { net: { type: 'graph', label: 'below each junction: its level in this round', directed: true } },
      *steps({ n, pipes, spring, village }) {
        const net = netOf(n, pipes), paint = painter(n, pipes, net), base = { good: [spring], kept: [village] }
        let total = 0, round = 0
        yield { at: 'begin', say: `Wanted is the largest amount that can run from ${spring} to ${village}. In every round first make a plan with levels, then use it for several ways.`, vars: { round, total }, net: paint(base) }
        for (;;) {
          round++
          const level = Array(n).fill(-1), line = [spring]
          level[spring] = 0
          for (const at of line) for (const e of net.out[at]) if (net.room[e] > 0 && level[net.to[e]] < 0) { level[net.to[e]] = level[at] + 1; line.push(net.to[e]) }
          const notes = level.map((l) => (l < 0 ? '' : l))
          if (level[village] < 0) {
            const edge = border(n, pipes, net, spring)
            yield { at: ['level', 'end'], say: aboutEnd(net, pipes, edge, total).replace('No way is left.', `Round ${round}: the village gets no level.`), vars: { round, total }, net: paint({ good: edge.seen, kept: [village] }, edge.cut, notes) }
            return total
          }
          yield { at: 'level', say: `Round ${round}: count the pipes from ${spring} on, using only those with room. The village gets level ${level[village]}, so every way of this round has ${level[village]} ${level[village] === 1 ? 'pipe' : 'pipes'}.`, vars: { round, total }, net: paint(base, [], notes) }
          const turn = Array(n).fill(0)
          const find = (at) => {
            if (at === village) return []
            for (; turn[at] < net.out[at].length; turn[at]++) {
              const e = net.out[at][turn[at]]
              if (net.room[e] === 0 || level[net.to[e]] !== level[at] + 1) continue
              const rest = find(net.to[e])
              if (rest) return [e, ...rest]
            }
            return null
          }
          let used = 0
          for (let way = find(spring); way; way = find(spring)) {
            const sent = Math.min(...way.map((e) => net.room[e])), on = [...new Set(way.map((e) => net.to[e]))].filter((x) => x !== village), points = [spring, ...way.map((e) => net.to[e])], back = way.some((e) => e % 2)
            for (const e of way) { net.room[e] -= sent; net.room[e ^ 1] += sent }
            total += sent
            used++
            yield { at: ['push', 'send'], say: `${used === 1 ? `From level to level: ${points.join(', ')}` : `The same plan has another way: ${points.join(', ')}`}. ${back ? `One pipe is used against the arrow, so ${sent} ${sent === 1 ? 'is' : 'are'} taken back there. ` : ''}Send ${sent}, that makes ${total}.`, vars: { round, total }, net: paint({ ...base, pair: on }, way, notes) }
          }
          yield { at: 'push', say: `No other way leads from level to level any more. Every pipe that was of no use was tried only once. Make a new plan.`, vars: { round, total }, net: paint(base, [], notes) }
        }
      },
      code: {
        python: `
def most_water(n, pipes, spring, village):
    out = [[] for _ in range(n)]
    to, room = [], []
    for a, b, limit in pipes:
        for start, end, free in ((a, b, limit), (b, a, 0)):
            out[start].append(len(to))
            to.append(end)
            room.append(free)

    def push(at, amount):
        if at == village:
            return amount
        while turn[at] < len(out[at]):
            e = out[at][turn[at]]
            if room[e] > 0 and level[to[e]] == level[at] + 1:   #@ push
                sent = push(to[e], min(amount, room[e]))   #@ push
                if sent > 0:
                    room[e] -= sent            #@ send
                    room[e ^ 1] += sent        #@ send
                    return sent
            turn[at] += 1                      #@ push
        return 0

    total = 0
    while True:                                #@ begin
        level = [-1] * n
        level[spring] = 0
        line = [spring]
        for at in line:
            for e in out[at]:
                if room[e] > 0 and level[to[e]] < 0:   #@ level
                    level[to[e]] = level[at] + 1   #@ level
                    line.append(to[e])
        if level[village] < 0:                 #@ end
            return total                       #@ end

        turn = [0] * n
        sent = push(spring, 10 ** 9)
        while sent > 0:
            total += sent
            sent = push(spring, 10 ** 9)
`,
        js: `
function mostWater(n, pipes, spring, village) {
  const out = Array.from({ length: n }, () => []);
  const to = [], room = [];
  for (const [a, b, limit] of pipes) {
    for (const [start, end, free] of [[a, b, limit], [b, a, 0]]) {
      out[start].push(to.length);
      to.push(end);
      room.push(free);
    }
  }
  let level, turn, total = 0;

  function push(at, amount) {
    if (at === village) return amount;
    for (; turn[at] < out[at].length; turn[at]++) {   //@ push
      const e = out[at][turn[at]];
      if (room[e] === 0 || level[to[e]] !== level[at] + 1) continue;   //@ push
      const sent = push(to[e], Math.min(amount, room[e]));   //@ push
      if (sent > 0) {
        room[e] -= sent;                       //@ send
        room[e ^ 1] += sent;                   //@ send
        return sent;
      }
    }
    return 0;
  }

  while (true) {                               //@ begin
    level = Array(n).fill(-1);
    level[spring] = 0;
    const line = [spring];
    for (const at of line) {
      for (const e of out[at]) {
        if (room[e] === 0 || level[to[e]] >= 0) continue;   //@ level
        level[to[e]] = level[at] + 1;          //@ level
        line.push(to[e]);
      }
    }
    if (level[village] < 0) return total;      //@ end

    turn = Array(n).fill(0);
    for (let sent = push(spring, Infinity); sent > 0; sent = push(spring, Infinity)) {
      total += sent;
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> out;
  static int[] to, room, level, turn;

  static int push(int at, int village, int amount) {
    if (at == village) return amount;
    for (; turn[at] < out.get(at).size(); turn[at]++) {   //@ push
      int e = out.get(at).get(turn[at]);
      if (room[e] == 0 || level[to[e]] != level[at] + 1) continue;   //@ push
      int sent = push(to[e], village, Math.min(amount, room[e]));   //@ push
      if (sent > 0) {
        room[e] -= sent;                       //@ send
        room[e ^ 1] += sent;                   //@ send
        return sent;
      }
    }
    return 0;
  }

  static int mostWater(int n, int[][] pipes, int spring, int village) {
    out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    to = new int[2 * pipes.length];
    room = new int[2 * pipes.length];
    for (int i = 0; i < pipes.length; i++) {
      out.get(pipes[i][0]).add(2 * i);
      out.get(pipes[i][1]).add(2 * i + 1);
      to[2 * i] = pipes[i][1];
      to[2 * i + 1] = pipes[i][0];
      room[2 * i] = pipes[i][2];
    }

    int total = 0;
    while (true) {                             //@ begin
      level = new int[n];
      Arrays.fill(level, -1);
      level[spring] = 0;
      Deque<Integer> line = new ArrayDeque<>(List.of(spring));
      while (!line.isEmpty()) {
        int at = line.poll();
        for (int e : out.get(at)) {
          if (room[e] == 0 || level[to[e]] >= 0) continue;   //@ level
          level[to[e]] = level[at] + 1;        //@ level
          line.add(to[e]);
        }
      }
      if (level[village] < 0) return total;    //@ end

      turn = new int[n];
      int sent = push(spring, village, Integer.MAX_VALUE);
      while (sent > 0) {
        total += sent;
        sent = push(spring, village, Integer.MAX_VALUE);
      }
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

struct Net {
  vector<vector<int>> out;
  vector<int> to, room, level;
  vector<size_t> turn;
  int village;

  int push(int at, int amount) {
    if (at == village) return amount;
    for (; turn[at] < out[at].size(); turn[at]++) {   //@ push
      int e = out[at][turn[at]];
      if (room[e] == 0 || level[to[e]] != level[at] + 1) continue;   //@ push
      int sent = push(to[e], min(amount, room[e]));   //@ push
      if (sent > 0) {
        room[e] -= sent;                       //@ send
        room[e ^ 1] += sent;                   //@ send
        return sent;
      }
    }
    return 0;
  }
};

int mostWater(int n, const vector<vector<int>>& pipes, int spring, int village) {
  Net net;
  net.out.resize(n);
  net.village = village;
  for (const auto& pipe : pipes) {
    net.out[pipe[0]].push_back(net.to.size());
    net.to.push_back(pipe[1]);
    net.room.push_back(pipe[2]);
    net.out[pipe[1]].push_back(net.to.size());
    net.to.push_back(pipe[0]);
    net.room.push_back(0);
  }

  int total = 0;
  while (true) {                               //@ begin
    net.level.assign(n, -1);
    net.level[spring] = 0;
    vector<int> line{spring};
    for (size_t i = 0; i < line.size(); i++) {
      for (int e : net.out[line[i]]) {
        int other = net.to[e];
        if (net.room[e] == 0 || net.level[other] >= 0) continue;   //@ level
        net.level[other] = net.level[line[i]] + 1;   //@ level
        line.push_back(other);
      }
    }
    if (net.level[village] < 0) return total;  //@ end

    net.turn.assign(n, 0);
    int sent = net.push(spring, INT_MAX);
    while (sent > 0) {
      total += sent;
      sent = net.push(spring, INT_MAX);
    }
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never takes anything back',
      js: `
function mostWater(n, pipes, spring, village) {
  const room = pipes.map((p) => p[2]);
  let total = 0;
  for (;;) {
    const seen = new Set();
    const push = (at, amount) => {
      if (at === village) return amount;
      seen.add(at);
      for (let i = 0; i < pipes.length; i++) {
        const [a, b] = pipes[i];
        if (a !== at || !room[i] || seen.has(b)) continue;
        const sent = push(b, Math.min(amount, room[i]));
        if (sent) { room[i] -= sent; return sent; }
      }
      return 0;
    };
    const sent = push(spring, Infinity);
    if (!sent) return total;
    total += sent;
  }
}
`,
    },
    {
      name: 'Compares only what leaves the spring and what enters the village',
      js: `
function mostWater(n, pipes, spring, village) {
  let out = 0, into = 0;
  for (const [a, b, limit] of pipes) { if (a === spring) out += limit; if (b === village) into += limit; }
  return Math.min(out, into);
}
`,
    },
    {
      name: 'Uses only the widest single way',
      js: `
function mostWater(n, pipes, spring, village) {
  const best = Array(n).fill(0);
  best[spring] = Infinity;
  for (let round = 0; round < n; round++) for (const [a, b, limit] of pipes) best[b] = Math.max(best[b], Math.min(best[a], limit));
  return best[village];
}
`,
    },
    {
      name: 'Uses every pipe for one way only',
      js: `
function mostWater(n, pipes, spring, village) {
  const free = pipes.map(() => true);
  let total = 0;
  for (;;) {
    const by = Array(n).fill(-1), line = [spring];
    for (const at of line) pipes.forEach(([a, b], i) => { if (a === at && free[i] && by[b] < 0 && b !== spring) { by[b] = i; line.push(b); } });
    if (by[village] < 0) return total;
    let sent = Infinity;
    for (let at = village; at !== spring; at = pipes[by[at]][0]) { sent = Math.min(sent, pipes[by[at]][2]); free[by[at]] = false; }
    total += sent;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Not being able to change your mind', text: 'If water stays where it was sent first, a clumsy first way can block a better division. The lines for taking back are what makes the method right, not a refinement.', wrong: 'Never takes anything back', shows: { n: 4, pipes: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 2, 1], [1, 3, 1]], spring: 0, village: 3 } },
    { title: 'Looking only at both ends', text: 'What the spring gives and what the village can take are only two of many borders. The narrow place may lie anywhere in between.', wrong: 'Compares only what leaves the spring and what enters the village', shows: { n: 4, pipes: [[0, 1, 9], [1, 2, 2], [2, 3, 9]], spring: 0, village: 3 } },
    { title: 'Closing a pipe that is only half full', text: 'After sending 3 litres through a pipe for 5, there is still room for 2. Subtract what was sent, and close the pipe only when nothing is left.', wrong: 'Uses every pipe for one way only', shows: { n: 4, pipes: [[0, 1, 5], [1, 2, 2], [1, 3, 3], [2, 3, 2]], spring: 0, village: 3 } },
    { title: 'Confusing the widest way with the largest flow', text: 'Water can be split up. So several narrow ways together can bring more than the best single one.', wrong: 'Uses only the widest single way', shows: { n: 3, pipes: [[0, 1, 2], [1, 2, 2], [0, 2, 3]], spring: 0, village: 2 } },
  ],
  questions: [
    { q: 'How do I see that the answer cannot be larger?', a: 'Draw a line that separates spring and village, and add up the limits of all pipes that lead across. No flow can be larger than that. At the end the method has found a line whose sum is exactly the flow, so both are the best possible. This is the theorem of the largest flow and the smallest cut.' },
    { q: 'What if there are several springs or villages?', a: 'Add one new spring with a very wide pipe to each of the real ones, and in the same way one new village behind the others. Then the method works without any change.' },
    { q: 'What if a junction has a limit too?', a: 'Make two of it, one for the water that comes in and one for what goes out, and join them by a pipe with this limit.' },
    { q: 'What else can be solved with it?', a: 'Many tasks that do not look like water: sharing out jobs, finding ways that have no link in common, planning games of a league, or cutting a picture into foreground and background.' },
    { q: 'Why does the way with the fewest pipes help so much?', a: 'Take the case with a pipe of width 1 across and four of width 50. If every way runs through the narrow one, forwards and backwards in turn, you need 100 ways. The shortest ways avoid it, and two are enough.' },
  ],
  related: ['most-pairs-between-two-sides', 'links-that-hold-the-network-together', 'walk-a-graph-in-rings'],
}
