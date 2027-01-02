const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// Sample 1: the check-in on the left, the planes on the right
const SPOTS = { '7;0,1,4,4;0,3,3,1;1,4,5,4;3,4,9,1;0,2,6,0;4,6,5,5;2,4,5,0;1,5,7,0;5,6,8,0': [[0, 1.1], [1.25, 0], [1.35, 1.1], [1.25, 2.2], [2.3, 1.5], [2.5, 0], [3.5, 0.8]] }
const drawer = (places, belts) => {
  const pos = SPOTS[[places, ...belts].join(';')]
  return (tone = {}, paths = {}, most = []) => ({
    nodes: upTo(places), edges: belts.map(([a, b, room, now]) => [a, b, `${now}/${room}`]), ...(pos ? { pos } : {}), tone, paths,
    notes: Object.fromEntries(most.flatMap((x, i) => (i && x ? [[i, String(x)]] : []))),
  })
}
// Ring by ring: who is reached, with how much, and over which belt
const ringsOf = (places, belts) => {
  const most = Array(places).fill(0), by = Array(places).fill(null), rings = [[0]]
  most[0] = Infinity
  while (!most[places - 1]) {
    const fresh = new Map()
    belts.forEach(([a, b, room, now]) => { for (const [x, y, free, back] of [[a, b, room - now, false], [b, a, now, true]]) if (free > 0 && most[x] && !most[y]) { const got = Math.min(most[x], free), old = fresh.get(y); if (!old || got > old.got) fresh.set(y, { got, x, belt: [a, b], back, ways: (old?.ways ?? 0) + 1 }); else old.ways++ } })
    if (!fresh.size) break
    for (const [y, f] of fresh) { most[y] = f.got; by[y] = f }
    rings.push([...fresh.keys()].sort((p, q) => p - q))
  }
  const way = []
  for (let y = places - 1; most[places - 1] && y; y = by[y].x) way.unshift({ ...by[y], y })
  return { most, by, rings, way }
}
const tell = ({ y, got, x, back, ways }) => `${y} with ${got}${back ? `, which are taken off the belt from ${y} to ${x}` : ways > 1 ? `, over ${x}` : ''}`
const shown = (way) => ({ good: way.filter((w) => !w.back).map((w) => w.belt), bad: way.filter((w) => w.back).map((w) => w.belt) })
const BELTS = { type: 'graph', label: 'on each belt: now / room', directed: true }

export default {
  rank: 17016,
  title: 'Room for more suitcases on the belts',
  known: ['augmenting path', 'one step of the Edmonds–Karp algorithm'],
  also: ['augmenting path in a flow network', 'shortest augmenting path', 'residual network'],
  level: 'medium',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'flow-and-cut', 'graph-search': 'fewest-steps' },
  tags: ['flow', 'breadth-first search', 'graph'],
  topics: ['graphs', 'graph-traversal'],
  about: 'Belts carry suitcases through an airport. By how many can you raise the number if you may change one single way?',

  task: [
    'Belts carry suitcases from the check-in at place `0` to the planes at the last place, `places - 1`. A belt `[a, b, room, now]` runs from `a` to `b`. It can carry `room` suitcases a minute, and `now` of them are on it at the moment. At every place in between, as many arrive as leave.',
    'More have to get through, but you may change only **one way** from the first place to the last. Each of its steps leads along a belt that is not full and puts more on it, or it leads **against** a belt and takes some off, at most as many as are on it.',
    'Take a way with the fewest steps, and among those the one that allows the most. Return how many more suitcases a minute arrive then, or 0 if there is no such way.',
  ],
  call: {
    name: 'moreSuitcases',
    takes: {
      places: { type: 'int', label: 'Places', min: 2, max: 50000, most: 8 },
      belts: { type: 'int[][]', label: 'Belts: from, to, room, now', min: 0, max: 1000000000, least: 0, upTo: 100000, most: 10 },
    },
    gives: 'int',
    valid({ places, belts }) {
      if (belts.some((x) => x.length !== 4)) return 'Each belt needs four numbers, such as [0, 1, 5, 3].'
      const balance = Array(places).fill(0)
      for (const [a, b, room, now] of belts) {
        if (a >= places || b >= places) return `There is no place ${Math.max(a, b)}. With ${places} places the last one is ${places - 1}.`
        if (a === b) return 'A belt has to lead to another place.'
        if (now > room) return `On the belt from ${a} to ${b} are ${now} suitcases, but it only has room for ${room}.`
        balance[a] -= now
        balance[b] += now
      }
      const off = upTo(places).find((x) => x > 0 && x < places - 1 && balance[x] !== 0)
      if (off !== undefined) return `At place ${off} there ${balance[off] > 0 ? 'arrive more than leave' : 'leave more than arrive'}.`
    },
  },
  examples: [
    { in: { places: 7, belts: [[0, 1, 4, 4], [0, 3, 3, 1], [1, 4, 5, 4], [3, 4, 9, 1], [0, 2, 6, 0], [4, 6, 5, 5], [2, 4, 5, 0], [1, 5, 7, 0], [5, 6, 8, 0]] }, out: 4, why: 'Send 4 more over 2 to 4. From 4 the belt is full, but 4 suitcases come to it from place 1. Take these off and send them from 1 over 5 to the planes.' },
    { in: { places: 3, belts: [[0, 1, 9, 6], [1, 2, 7, 6], [1, 2, 5, 0]] }, out: 3, why: 'From 0 to 1 there is room for 3 more. From 1 you can take the second belt, which is empty and has room for 5.' },
    { in: { places: 4, belts: [[0, 1, 2, 2], [1, 3, 8, 2], [2, 3, 6, 0]] }, out: 0, why: 'The only belt that leaves place 0 is full, and none comes back to it.' },
  ],
  limits: [
    { is: '2 to 50,000 places, up to 100,000 belts', so: 'A way can have 49,999 steps. Going through all belts for each step would make 5 billion looks.' },
    { is: '0 to 1,000,000,000 suitcases', so: 'The answer fits into 32 bits, as it is never more than the room of a single belt.' },
  ],
  hints: [
    'Forget the word belt for a moment. For each two places that are joined: how much more could go from the one to the other, and how much back?',
    'A belt from a to b with 3 of 5 on it means 2 more from a to b. And from b to a it means 3, as so many can be held back.',
    'Walk in rings from place 0. All places of a ring are done before the next ring begins. So what do you know about the best amount of a place when its turn comes?',
  ],
  asks: {
    views: { belts: BELTS },
    *steps({ places, belts }) {
      const draw = drawer(places, belts)
      yield { say: 'From 0 to 6. 5/5 means: 5 suitcases are on the belt, and it has room for 5. At the moment 5 a minute arrive at 6.', belts: draw({ now: [0, 6] }) }
      yield { say: 'Over 2 there is room for 5 more as far as 4. But the belt from 4 to 6 is full.', belts: draw({ now: [0, 2, 4] }, { now: [[0, 2], [2, 4]], bad: [[4, 6]] }) }
      yield { say: 'At 4 arrive 4 from place 1. If they are held back, 4 others can take their place on the full belt.', belts: draw({ now: [1, 4] }, { bad: [[1, 4]], now: [[0, 2], [2, 4]] }) }
      yield { say: 'And the 4 that are held back go from 1 over 5. This is one way with five steps, and one of them leads against a belt.', belts: draw({ good: [0, 2, 4, 1, 5, 6] }, { good: [[0, 2], [2, 4], [1, 5], [5, 6]], bad: [[1, 4]] }) }
      yield { say: 'More than 4 cannot be taken off the belt from 1 to 4, as there are no more on it. So the answer is 4.', belts: draw({ now: [1, 4] }, { bad: [[1, 4]] }) }
    },
  },
  hidden: [
    { name: 'No belts', in: { places: 2, belts: [] }, breaks: 'Code that takes at least one way for granted. Without belts nothing arrives, neither now nor later.' },
    { name: 'One very large belt', in: { places: 2, belts: [[0, 1, 1000000000, 0]] }, breaks: 'Beginning with a limit that is too small for "as many as you like". The whole 1,000,000,000 fit on the belt.' },
    { name: 'Two belts side by side', in: { places: 3, belts: [[0, 1, 9, 2], [0, 1, 4, 0], [1, 2, 20, 2]] }, breaks: 'Adding up what comes over different belts. One way uses one belt at each step, so 7 get through and not 11.', catches: ['Adds up the ways that meet'] },
    { name: 'The long way has more room', in: { places: 4, belts: [[0, 3, 3, 1], [0, 1, 8, 0], [1, 2, 9, 0], [2, 3, 7, 0]] }, breaks: 'Looking for the widest way of all. Over 1 and 2 there is room for 7, but the direct belt has fewer steps.', catches: ['Looks for the widest way, however long'] },
    { name: 'Two steps or three', in: { places: 5, belts: [[0, 1, 9, 1], [1, 4, 4, 1], [1, 2, 8, 0], [2, 4, 8, 0], [3, 2, 5, 0], [0, 3, 2, 0]] }, breaks: 'Looking for the widest way of all. From 1 a detour over 2 allows 8, but the way with two steps comes first, and it allows 3.', catches: ['Looks for the widest way, however long'] },
    { name: 'Three ways of two steps', in: { places: 5, belts: [[0, 1, 3, 0], [1, 4, 9, 0], [0, 2, 8, 0], [2, 4, 2, 0], [2, 1, 8, 0], [0, 3, 8, 2], [3, 4, 7, 2]] }, breaks: 'Keeping the first way that is found. Of the ways with two steps the one over 3 allows the most. And 0, 2, 1, 4 has three steps.', catches: ['Takes the first way it finds', 'Adds up the ways that meet', 'Looks for the widest way, however long'] },
    { name: 'Only by holding back', in: { places: 6, belts: [[0, 2, 3, 3], [2, 1, 3, 3], [1, 5, 3, 3], [0, 3, 4, 0], [3, 1, 6, 0], [2, 4, 5, 0], [4, 5, 9, 0]] }, breaks: 'Going along the belts only. All the 3 suitcases between 2 and 1 have to be held back here.', catches: ['Never goes against a belt'] },
    { name: 'Two on a wide belt', in: { places: 4, belts: [[0, 1, 2, 2], [1, 2, 9, 2], [2, 3, 2, 2], [0, 2, 7, 0], [1, 3, 6, 0]] }, breaks: 'Taking off as many as the belt has room for. Only 2 are on it, and no more than these can be held back.', catches: ['Takes off more than is on the belt', 'Never goes against a belt'] },
    { name: 'Stuck in a corner', in: { places: 5, belts: [[0, 1, 6, 2], [1, 4, 2, 2], [1, 2, 5, 0], [2, 3, 5, 0], [3, 1, 4, 0]] }, breaks: 'Counting the whole room of a belt. The one into the last place is full, so the walk goes round in a circle and ends.', catches: ['Counts the whole room, also where it is taken'] },
    { name: 'Largest size, one long row', size: 50000, make: (r, n) => row(r, n), want: through, breaks: 'Going through all belts for each step. The way has 49,999 steps, and about half of them lead against a belt.', catches: ['belt-after-belt', 'Never goes against a belt'] },
    { name: 'Largest size, side by side', size: 50000, make: (r, n) => ({ places: n, belts: r.shuffle(upTo(n - 2).flatMap((i) => [[0, i + 1, r.int(1, 1000000000), 0], [i + 1, n - 1, r.int(1, 1000000000), 0]])) }), want: ({ places, belts }) => { const narrow = Array(places).fill(Infinity); for (const [a, b, room] of belts) narrow[a || b] = Math.min(narrow[a || b], room); return narrow.reduce((x, y) => (y < Infinity && y > x ? y : x), 0) }, breaks: 'Keeping the first way. There are 49,998 of them, all with two steps, and only one allows the most.', catches: ['Takes the first way it finds', 'Adds up the ways that meet'] },
    { name: 'Largest size, by chance', size: 50000, make: (r, n) => airport(r, n, 2 * n, 500000000, 4), breaks: 'Whatever goes wrong only when full, empty and half full belts come together.', catches: ['Counts the whole room, also where it is taken'] },
  ],
  random(r, n) {
    if (n) return airport(r, n, 2 * n, 1000)
    return r.chance(0.3) ? crossed(r) : airport(r, r.int(2, 7), r.int(1, 10), 9)
  },
  worst: (n) => ({ places: n, belts: upTo(n - 1).reverse().flatMap((i) => [[i, i + 1, 5, 5], [i + 1, i, 9, 5]]) }),

  approaches: [
    {
      id: 'belt-after-belt',
      name: 'Go through all belts once for each step',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'Each round looks at all m belts and moves on by one step. If the places stand in a long row, that takes n - 1 rounds. With 50,000 places and 100,000 belts it makes 5 billion looks.',
      idea: [
        'For each place remember how many more suitcases can get there, and 0 for places that are not reached yet. At the beginning only place 0 is reached, with no limit.',
        'In each round go through all belts. If one end is reached and the other one is not, more can go over: along the belt as much as there is room, against it as much as is on it. For each new place keep the largest amount of this round.',
        'Stop when the last place is reached, or when a round finds nothing new.',
      ],
      right: 'After k rounds exactly the places are reached to which a way of at most k steps leads. A place gets its number in the round in which it is found, from places with one step less, whose numbers are final by then. So the number belongs to the best way with the fewest steps.',
      use: 'For small networks, when you only have the list of belts and do not want to build anything.',
      views: { belts: { type: 'graph', label: 'small numbers: how many more get here', directed: true } },
      *steps({ places, belts }) {
        const draw = drawer(places, belts), { most, by, rings, way } = ringsOf(places, belts), known = Array(places).fill(0)
        yield { at: 'start', say: 'Only place 0 is reached, and as many suitcases as you like wait there.', vars: {}, belts: draw({ good: [0] }) }
        for (const [k, ring] of rings.entries()) {
          if (!k) continue
          const old = upTo(places).filter((x) => x === 0 || known[x])
          for (const y of ring) known[y] = most[y]
          const few = ring.length < 3 && ring.filter((y) => by[y].back).length < 2
          yield { at: ['look', 'keep'], say: `Round ${k}, all ${belts.length === 1 ? '1 belt' : `${belts.length} belts`}: new ${ring.length > 1 ? 'are' : 'is'} ${few ? list(ring.map((y) => tell({ ...by[y], y }))) : list(ring.map((y) => `${y} with ${most[y]}`))}.`, vars: {}, belts: draw({ good: old, now: ring }, { now: ring.filter((y) => !by[y].back).map((y) => by[y].belt), bad: ring.filter((y) => by[y].back).map((y) => by[y].belt) }, known) }
        }
        if (!way.length) { yield { at: 'stuck', say: `The next round finds nothing new, and ${places - 1} is not reached. No more can get through.`, vars: {}, belts: draw({ good: upTo(places).filter((x) => x === 0 || known[x]), bad: [places - 1] }, {}, known) }; return 0 }
        yield { at: 'end', say: `The last place is reached: ${most[places - 1]} more.`, vars: {}, belts: draw({ good: [0, ...way.map((w) => w.y)] }, shown(way), known) }
        return most[places - 1]
      },
      code: {
        python: `
def more_suitcases(places, belts):
    most = [float('inf')] + [0] * (places - 1)    #@ start
    while most[-1] == 0:
        fresh = {}
        for a, b, room, now in belts:
            for x, y, free in ((a, b, room - now), (b, a, now)):   #@ look
                if free > 0 and most[x] > 0 and most[y] == 0:
                    fresh[y] = max(fresh.get(y, 0), min(most[x], free))   #@ keep
        if not fresh:
            return 0                              #@ stuck
        for y, amount in fresh.items():
            most[y] = amount
    return most[-1]                               #@ end
`,
        js: `
function moreSuitcases(places, belts) {
  const most = Array(places).fill(0);
  most[0] = Infinity;                             //@ start
  while (most[places - 1] === 0) {
    const fresh = new Map();
    for (const [a, b, room, now] of belts) {
      look(a, b, room - now);                     //@ look
      look(b, a, now);                            //@ look
    }
    if (fresh.size === 0) return 0;               //@ stuck
    for (const [y, amount] of fresh) most[y] = amount;

    function look(x, y, free) {
      if (free === 0 || most[x] === 0 || most[y] > 0) return;
      fresh.set(y, Math.max(fresh.get(y) ?? 0, Math.min(most[x], free)));   //@ keep
    }
  }
  return most[places - 1];                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int moreSuitcases(int places, int[][] belts) {
    int[] most = new int[places];
    most[0] = Integer.MAX_VALUE;                  //@ start
    while (most[places - 1] == 0) {
      Map<Integer, Integer> fresh = new HashMap<>();
      for (int[] belt : belts) {
        look(belt[0], belt[1], belt[2] - belt[3], most, fresh);   //@ look
        look(belt[1], belt[0], belt[3], most, fresh);             //@ look
      }
      if (fresh.isEmpty()) return 0;              //@ stuck
      fresh.forEach((y, amount) -> most[y] = amount);
    }
    return most[places - 1];                      //@ end
  }

  static void look(int x, int y, int free, int[] most, Map<Integer, Integer> fresh) {
    if (free == 0 || most[x] == 0 || most[y] > 0) return;
    fresh.merge(y, Math.min(most[x], free), Math::max);   //@ keep
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <unordered_map>
#include <vector>
using namespace std;

int moreSuitcases(int places, const vector<vector<int>>& belts) {
  vector<int> most(places, 0);
  most[0] = INT_MAX;                              //@ start
  while (most[places - 1] == 0) {
    unordered_map<int, int> fresh;
    auto look = [&](int x, int y, int free) {
      if (free == 0 || most[x] == 0 || most[y] > 0) return;
      fresh[y] = max(fresh[y], min(most[x], free));   //@ keep
    };
    for (const auto& belt : belts) {
      look(belt[0], belt[1], belt[2] - belt[3]);  //@ look
      look(belt[1], belt[0], belt[3]);            //@ look
    }
    if (fresh.empty()) return 0;                  //@ stuck
    for (auto [y, amount] : fresh) most[y] = amount;
  }
  return most[places - 1];                        //@ end
}
`,
      },
    },
    {
      id: 'rings-with-amounts',
      name: 'Walk in rings, each place with its amount',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Every place is taken from the queue once, and then only its own belts are looked at. So each belt counts twice, once from each end. That is about 200,000 looks for 100,000 belts.',
      idea: [
        'For each place write down where you can go on, and with how many suitcases: along a belt with its free room, and against a belt with the number that is on it. Leave out whatever is 0.',
        'Now walk in rings from place 0 with a queue. A place that is found for the first time belongs to the next ring. If it is found again from the same ring as before, its amount may still grow: it is the best of all these ways.',
      ],
      right: [
        'A way carries as much as its narrowest step. So the best amount for a place is the largest of all numbers min(amount of the place before, free room of the step), over all places of the ring before.',
        'The queue takes all places of one ring before the first one of the next. So when a place goes on, its own amount cannot grow any more. And after such a change the numbers at each place still fit: what the way brings there, it also takes on.',
      ],
      use: 'This is the heart of finding the largest flow: repeat it until there is no way left.',
      views: { belts: { type: 'graph', label: 'small numbers: how many more get here', directed: true }, queue: { type: 'queue', label: 'places whose turn will come' } },
      *steps({ places, belts }) {
        const draw = drawer(places, belts), near = upTo(places).map(() => []), ring = Array(places).fill(-1), most = Array(places).fill(0), by = Array(places).fill(null), line = [0]
        for (const [a, b, room, now] of belts) { if (now < room) near[a].push([b, room - now, [a, b], false]); if (now > 0) near[b].push([a, now, [a, b], true]) }
        ring[0] = 0
        most[0] = Infinity
        yield { at: 'start', say: 'For each place it is written down where more can go. The walk begins at place 0, with as many as you like.', vars: {}, belts: draw({ now: [0] }), queue: { cells: [0] } }
        for (let i = 0; i < line.length && line[i] !== places - 1; i++) {
          const x = line[i], found = [], better = [], worse = [], seen = []
          for (const [y, free, belt, back] of near[x]) {
            const got = Math.min(most[x], free), first = ring[y] < 0
            if (first) { ring[y] = ring[x] + 1; line.push(y) }
            if (ring[y] !== ring[x] + 1) { if (!seen.includes(y)) seen.push(y); continue }
            if (got > most[y]) { (first ? found : better).push(y); most[y] = got; by[y] = { x, y, got, belt, back } } else if (!first) worse.push(y)
          }
          const one = (y) => `${y} with ${most[y]}${by[y].back ? ' held back' : ''}`, news = [...new Set([...found, ...better])]
          const text = [found.length ? `reaches ${list(found.map(one))}` : '', better.filter((y) => !found.includes(y)).length ? `raises ${list([...new Set(better)].filter((y) => !found.includes(y)).map((y) => `${y} to ${most[y]}`))}` : ''].filter(Boolean).join(' and ')
          const rest = worse.filter((y) => !news.includes(y))
          yield { at: text ? ['take', 'reach', 'best'] : 'take', say: `${x}${x ? `, ${ring[x] === 1 ? '1 step' : `${ring[x]} steps`} from the start,` : ''} ${text || (rest.length ? `brings no more to ${list([...new Set(rest)])}` : 'finds nothing new')}.`, vars: {}, belts: draw({ good: upTo(places).filter((p) => most[p] && !news.includes(p) && p !== x), now: [x], pair: news }, { now: news.filter((y) => !by[y].back).map((y) => by[y].belt), bad: news.filter((y) => by[y].back).map((y) => by[y].belt) }, most), queue: { cells: line.slice(i + 1) } }
        }
        const way = []
        for (let y = places - 1; most[places - 1] && y; y = by[y].x) way.unshift(by[y])
        yield { at: 'end', say: way.length ? `${places - 1} is reached with ${most[places - 1]}, after ${way.length === 1 ? '1 step' : `${way.length} steps`}. All places one step before it have had their turn.` : `The queue is empty, and ${places - 1} was never reached. So nothing more gets through.`, vars: {}, belts: draw(way.length ? { good: [0, ...way.map((w) => w.y)] } : { good: upTo(places).filter((p) => most[p]), bad: [places - 1] }, shown(way), most), queue: { cells: line.slice(line.indexOf(places - 1) < 0 ? line.length : line.indexOf(places - 1)) } }
        return most[places - 1]
      },
      code: {
        python: `
def more_suitcases(places, belts):
    near = [[] for _ in range(places)]
    for a, b, room, now in belts:
        if now < room:
            near[a].append((b, room - now))
        if now > 0:
            near[b].append((a, now))

    ring, most = [-1] * places, [0] * places
    ring[0], most[0] = 0, float('inf')
    queue = [0]                                   #@ start
    for x in queue:                               #@ take
        for y, free in near[x]:
            if ring[y] < 0:
                ring[y] = ring[x] + 1             #@ reach
                queue.append(y)                   #@ reach
            if ring[y] == ring[x] + 1:
                most[y] = max(most[y], min(most[x], free))   #@ best
    return most[-1]                               #@ end
`,
        js: `
function moreSuitcases(places, belts) {
  const near = Array.from({ length: places }, () => []);
  for (const [a, b, room, now] of belts) {
    if (now < room) near[a].push([b, room - now]);
    if (now > 0) near[b].push([a, now]);
  }

  const ring = Array(places).fill(-1), most = Array(places).fill(0);
  ring[0] = 0;
  most[0] = Infinity;
  const queue = [0];                              //@ start
  for (const x of queue) {                        //@ take
    for (const [y, free] of near[x]) {
      if (ring[y] < 0) {
        ring[y] = ring[x] + 1;                    //@ reach
        queue.push(y);                            //@ reach
      }
      if (ring[y] === ring[x] + 1) most[y] = Math.max(most[y], Math.min(most[x], free));   //@ best
    }
  }
  return most[places - 1];                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int moreSuitcases(int places, int[][] belts) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < places; i++) near.add(new ArrayList<>());
    for (int[] belt : belts) {
      int a = belt[0], b = belt[1], room = belt[2], now = belt[3];
      if (now < room) near.get(a).add(new int[] {b, room - now});
      if (now > 0) near.get(b).add(new int[] {a, now});
    }

    int[] ring = new int[places], most = new int[places];
    Arrays.fill(ring, -1);
    ring[0] = 0;
    most[0] = Integer.MAX_VALUE;
    Deque<Integer> queue = new ArrayDeque<>(List.of(0));   //@ start
    while (!queue.isEmpty()) {
      int x = queue.poll();                       //@ take
      for (int[] step : near.get(x)) {
        int y = step[0], free = step[1];
        if (ring[y] < 0) {
          ring[y] = ring[x] + 1;                  //@ reach
          queue.add(y);                           //@ reach
        }
        if (ring[y] == ring[x] + 1) {
          most[y] = Math.max(most[y], Math.min(most[x], free));   //@ best
        }
      }
    }
    return most[places - 1];                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <utility>
#include <vector>
using namespace std;

int moreSuitcases(int places, const vector<vector<int>>& belts) {
  vector<vector<pair<int, int>>> near(places);
  for (const auto& belt : belts) {
    int a = belt[0], b = belt[1], room = belt[2], now = belt[3];
    if (now < room) near[a].push_back({b, room - now});
    if (now > 0) near[b].push_back({a, now});
  }

  vector<int> ring(places, -1), most(places, 0);
  ring[0] = 0;
  most[0] = INT_MAX;
  vector<int> line = {0};                         //@ start
  for (size_t i = 0; i < line.size(); i++) {
    int x = line[i];                              //@ take
    for (auto [y, free] : near[x]) {
      if (ring[y] < 0) {
        ring[y] = ring[x] + 1;                    //@ reach
        line.push_back(y);                        //@ reach
      }
      if (ring[y] == ring[x] + 1) {
        most[y] = max(most[y], min(most[x], free));   //@ best
      }
    }
  }
  return most[places - 1];                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Never goes against a belt', js: walkWith({ back: '' }) },
    { name: 'Takes the first way it finds', js: walkWith({ again: 'most[y] === 0' }) },
    { name: 'Takes off more than is on the belt', js: walkWith({ back: 'if (now > 0) near[b].push([a, room]);' }) },
    { name: 'Counts the whole room, also where it is taken', js: walkWith({ forth: 'near[a].push([b, room]);' }) },
    { name: 'Looks for the widest way, however long', js: `
function moreSuitcases(places, belts) {
  const near = Array.from({ length: places }, () => []);
  for (const [a, b, room, now] of belts) {
    if (now < room) near[a].push([b, room - now]);
    if (now > 0) near[b].push([a, now]);
  }
  const most = Array(places).fill(0), queue = [0];
  most[0] = Infinity;
  for (const x of queue) {
    for (const [y, free] of near[x]) {
      const got = Math.min(most[x], free);
      if (got > most[y]) { most[y] = got; queue.push(y); }
    }
  }
  return most[places - 1];
}
` },
    { name: 'Adds up the ways that meet', js: walkWith({ best: 'most[y] += Math.min(most[x], free);' }) },
  ],
  mistakes: [
    { title: 'Looking only for belts with free room', text: 'If nothing more fits anywhere in front of the planes, you seem to be stuck. But suitcases that are on a belt already can be sent another way, and their place gets free. Walking against a belt means exactly that: put fewer on it.', wrong: 'Never goes against a belt', shows: { places: 5, belts: [[0, 1, 4, 4], [1, 2, 4, 4], [2, 4, 4, 4], [0, 2, 5, 0], [1, 3, 3, 0], [3, 4, 9, 0]] } },
    { title: 'Mixing up the two numbers of a belt', text: 'Along a belt the free part counts, `room - now`. Against it the number that is on it counts, `now`, and the room does not matter at all. An empty belt cannot be used backwards.', wrong: 'Takes off more than is on the belt', shows: { places: 4, belts: [[0, 2, 1, 1], [2, 1, 8, 1], [1, 3, 1, 1], [0, 1, 5, 0], [2, 3, 4, 0]] } },
    { title: 'Fixing the amount too early', text: 'When a place is found, its ring is settled, but not its amount. Other places of the same ring may still bring more. Only when it is its turn in the queue can the amount no longer change.', wrong: 'Takes the first way it finds', shows: { places: 4, belts: [[0, 1, 2, 0], [0, 2, 6, 0], [1, 3, 5, 0], [2, 3, 5, 0]] } },
  ],
  questions: [
    { q: 'How do you go on to the largest number of all?', a: 'Change the belts along the way that was found, and look for the next one. When there is none left, no plan brings more. With the fewest steps each time, the number of repeats depends only on the size of the net, and not on how much the belts can carry.' },
    { q: 'Why the fewest steps, and not the widest way?', a: 'Both work in the end. For the fewest steps a walk in rings is enough, and there is a firm limit for the number of repeats. The widest way needs a heap, but often fewer repeats.' },
    { q: 'How do you get the way itself?', a: 'When an amount is raised, also write down from where and over which belt. Then go back from the last place to the first, and change each belt: add the amount to it if you went along, take it off if you went against it.' },
    { q: 'Is the plan still right after the change?', a: 'Yes. Every place on the way gets the amount once and passes it on once. That also holds where the way leads against a belt: either less arrives there and something else arrives instead, or less leaves that way and more leaves on another.' },
  ],
  related: ['how-much-flows-through', 'cheapest-roads-to-close', 'ways-that-share-no-road', 'many-pickers-on-one-field'],
}

/** Whole ways from the first place to the last that carry something, and empty belts. So as many arrive everywhere as leave. */
function airport(r, places, count, most, deep = 0) {
  const belts = [], beside = new Map(), pair = (a, b) => `${Math.min(a, b)},${Math.max(a, b)}`
  // In a small picture there is only space for a few belts between the same two places
  const fits = (some) => some.every(([a, b]) => (beside.get(pair(a, b)) ?? 0) < (places > 3 ? 2 : 1))
  const add = (some) => { for (const x of some) { belts.push(x); beside.set(pair(...x), (beside.get(pair(...x)) ?? 0) + 1) } }
  for (let k = 0; k < count && belts.length < count / 2; k++) {
    const now = r.int(1, most), stops = places > 2 ? [...new Set(r.list(r.int(deep, deep + Math.min(4, places - 2)), () => r.int(1, places - 2)))] : [], way = [0, ...stops, places - 1]
    const some = way.slice(1).map((b, i) => [way[i], b, now + (r.chance(0.55) ? 0 : r.int(1, most)), now])
    if (belts.length + some.length <= count && fits(some)) add(some)
  }
  for (let k = 0; k < 3 * count && belts.length < count; k++) {
    const a = r.int(0, places - 1), b = r.int(0, places - 2), one = [[a, b < a ? b : b + 1, r.int(1, most), 0]]
    if (fits(one)) add(one)
  }
  return { places, belts: r.shuffle(belts) }
}
/** One full way, and two empty pieces beside it. They only help if something on the full way is held back. */
function crossed(r) {
  const places = r.int(4, 7), last = places - 1, [a, b, c, d] = r.shuffle(upTo(places).slice(1, -1)), now = r.int(1, 6), free = () => r.int(1, 9)
  const belts = [[0, a, now, now], [a, b, now + r.int(0, 4), now], [b, last, now, now]]
  belts.push(...(c === undefined ? [[0, b, free(), 0]] : [[0, c, free(), 0], [c, b, free(), 0]]), ...(d === undefined ? [[a, last, free(), 0]] : [[a, d, free(), 0], [d, last, free(), 0]]))
  return { places, belts: r.shuffle(belts) }
}
/** A long row. Between two neighbours one belt leads there and one back, and at some of them nothing more fits on the first. */
function row(r, n) {
  const belts = []
  for (let i = 0; i + 1 < n; i++) {
    const now = r.int(400, 1000)
    belts.push([i, i + 1, now + (r.chance(0.5) ? 0 : r.int(400, 1000)), now], [i + 1, i, now + r.int(0, 2000), now])
  }
  return { places: n, belts: r.shuffle(belts) }
}
/** How much gets through such a row: the narrowest of its steps, each with its better belt. */
function through({ places, belts }) {
  const best = Array(places - 1).fill(0)
  for (const [a, b, room, now] of belts) { const i = Math.min(a, b); best[i] = Math.max(best[i], a < b ? room - now : now) }
  return best.reduce((x, y) => Math.min(x, y))
}
// The quick way with one thing changed, for the answers that are wrong
function walkWith({ forth = 'if (now < room) near[a].push([b, room - now]);', back = 'if (now > 0) near[b].push([a, now]);', again = 'ring[y] === ring[x] + 1', best = 'most[y] = Math.max(most[y], Math.min(most[x], free));' }) {
  return `
function moreSuitcases(places, belts) {
  const near = Array.from({ length: places }, () => []);
  for (const [a, b, room, now] of belts) {
    ${forth}
    ${back}
  }
  const ring = Array(places).fill(-1), most = Array(places).fill(0);
  ring[0] = 0;
  most[0] = Infinity;
  const queue = [0];
  for (const x of queue) {
    for (const [y, free] of near[x]) {
      if (ring[y] < 0) { ring[y] = ring[x] + 1; queue.push(y); }
      if (${again}) ${best}
    }
  }
  return most[places - 1];
}
`
}
