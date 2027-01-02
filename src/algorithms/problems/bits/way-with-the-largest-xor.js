const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const TOP = 1000000000
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const count = (n, one, many) => (n === 1 ? `1 ${one}` : `${n} ${many}`)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const widthOf = (corridors) => Math.max(3, ...corridors.map(([, , x]) => x.toString(2).length))
// Fixed places for the picture of the first sample, so that no two corridors cross
const spots = (corridors) => (String(corridors) === '0,1,4,1,5,13,0,2,7,2,3,1,3,0,10,1,4,2,4,5,5' ? { pos: [[0.6, 0.9], [1.7, 0.9], [0, 1.9], [1.2, 1.9], [2.3, 0], [2.9, 0.9]] } : {})
// A tree over all rooms, then more corridors by chance
const maze = (r, n, m, number) => r.shuffle([...range(1, n).map((i) => [r.int(0, i - 1), i, number()]), ...range(0, m - n + 1).map(() => [r.int(0, n - 1), r.int(0, n - 1), number()])])

export default {
  rank: 27013,
  title: 'Way with the largest XOR',
  also: ['maximum xor walk', 'maximum xor path in a graph', 'xor of cycles', 'linear basis of cycles', 'xor spanning walk'],
  level: 'very hard',
  sections: ['graph-search', 'tree-techniques'],
  parts: { bits: 'xor-with-more', 'graph-search': 'cycles' },
  tags: ['bit tricks', 'graph', 'breadth-first search', 'union-find', 'maths'],
  topics: ['graph-traversal', 'dsu', 'graphs'],
  about: 'Each corridor of a labyrinth changes the number on your card. Walk as long as you like and leave with the largest number possible.',

  task: [
    'A labyrinth has `rooms` rooms, numbered from 0. Each entry `[a, b, number]` of `corridors` is a corridor between the rooms a and b, open in both directions. Two rooms may be joined by several corridors, and a corridor may lead back into the room where it begins.',
    'You start in room 0 with a card that shows 0. Whenever you walk through a corridor, a reader replaces the number on your card by its XOR with the number of the corridor. You may use rooms and corridors as often as you like, and each time the reader does its work again.',
    'The exit is in the last room. You may pass it and come back later. Return the largest number that the card can show when you leave, or −1 if the exit cannot be reached.',
  ],
  call: {
    name: 'bestCard',
    takes: {
      rooms: { type: 'int', label: 'Rooms', min: 1, max: 50000 },
      corridors: { type: 'int[][]', label: 'Corridors: room, room, number', min: 0, max: TOP, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'int',
    valid: ({ rooms, corridors }) => {
      if (rooms > 6 && rooms < 20 && corridors.length <= 8) return 'The picture has room for six rooms.'
      for (const c of corridors) {
        if (c.length !== 3) return 'A corridor has three numbers: two rooms and its own number.'
        if (c[0] >= rooms || c[1] >= rooms) return `The rooms go from 0 to ${rooms - 1}.`
      }
    },
  },
  examples: [
    { in: { rooms: 6, corridors: [[0, 1, 4], [1, 5, 13], [0, 2, 7], [2, 3, 1], [3, 0, 10], [1, 4, 2], [4, 5, 5]] }, out: 15, why: 'Go round by 2 and 3 first, which leaves 12 in room 0. Then by 1 and 4 to room 5: 8, 10, 15. All four digits are ones, so nothing larger is possible.' },
    { in: { rooms: 4, corridors: [[0, 1, 5], [2, 3, 6], [2, 3, 1]] }, out: -1, why: 'Room 3 can only be reached from room 2, and no corridor leads there from room 0 or 1.' },
    { in: { rooms: 4, corridors: [[0, 3, 2], [0, 3, 5], [1, 2, 4], [1, 2, 8]] }, out: 5, why: 'One corridor leaves 2, the other one 5. To use both, you would have to come back: 2, then 7 in room 0, and 5 or 2 again at the exit.' },
  ],
  limits: [
    { is: '1 to 50,000 rooms and 1 to 100,000 corridors', so: 'There are endlessly many walks, so they cannot be listed. And a labyrinth may be one long line of rooms, too deep for a function that calls itself.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'They have 30 places. The card may show more than any corridor, up to 1,073,741,823, which still fits into 32 bits.' },
  ],
  hints: [
    'What does the card show if you walk through a corridor and straight back again? And what if you walk a long way to some place, go round in a circle there, and take the same way back?',
    'So the way to a circle costs nothing, wherever it is. What remains of a walk is one way to the exit, and some circles. Does it matter which way to the exit you take?',
    'Walk through the labyrinth once and note the card for each room. Every corridor you did not need closes a circle, and its number is quickly worked out. All others are made up of these. Then the question is which of them to join to the way.',
  ],
  asks: {
    views: { maze: { type: 'graph', label: 'room 0 is the start, 5 the exit' }, card: { type: 'row', label: 'the card after each corridor', index: false } },
    *steps({ rooms, corridors }) {
      const draw = (say, walk = [], cells = [0], tone = {}, name = 'now') => ({ say, maze: { nodes: range(0, rooms), edges: corridors, ...spots(corridors), paths: walk.length ? { [name]: walk } : {}, tone }, card: { cells, tone: { now: [cells.length - 1] } } })
      yield draw('Six rooms. You start in room 0, and the card shows 0. Each corridor has a number.', [], [0], { now: [0] })
      yield draw('Straight to the exit: 0 XOR 4 is 4, and 4 XOR 13 is 9.', [[0, 1], [1, 5]], [0, 4, 9], { now: [5] })
      yield draw('Through a corridor and back again: 4 XOR 4 is 0. The reader works each time.', [[0, 1], [1, 0]], [0, 4, 0], { now: [0] }, 'bad')
      yield draw('You may also go round by 2 and 3. Back in room 0 the card shows 12.', [[0, 2], [2, 3], [3, 0]], [0, 7, 6, 12], { now: [0] })
      yield draw('From there by 1 and 4 to the exit. The card shows 15, and no walk leaves more.', [[0, 1], [1, 4], [4, 5]], [12, 8, 10, 15], { good: [5] }, 'good')
    },
  },
  hidden: [
    { name: 'Start and exit are one', in: { rooms: 1, corridors: [[0, 0, 5]] }, breaks: 'Leaving at once with 0, because the exit is right here. The corridor leads back into the same room and puts 5 on the card.' },
    { name: 'The exit is cut off', in: { rooms: 3, corridors: [[0, 1, 7], [0, 1, 2]] }, breaks: 'Returning the largest number on the card although no way leads to room 2.', catches: ['Does not notice that the exit is cut off'] },
    { name: 'A circle on the other side', in: { rooms: 4, corridors: [[0, 3, 0], [1, 2, 6], [1, 2, 8]] }, breaks: 'Using all circles of the labyrinth. Rooms 1 and 2 have one, but nobody who starts in room 0 gets there. So 0 is the best.', catches: ['Counts circles that nobody can reach'] },
    { name: 'Three corridors side by side', in: { rooms: 2, corridors: [[0, 1, 1], [0, 1, 9], [0, 1, 3]] }, breaks: 'Skipping each corridor that leads to the room you came from. Here you go by the first, back by the second and on by the third.', catches: ['Overlooks a second corridor between two rooms', 'Goes round one circle at most'] },
    { name: 'A circle far from the way', in: { rooms: 6, corridors: [[0, 5, 3], [0, 1, 9], [1, 2, 6], [2, 3, 1], [3, 4, 2], [4, 2, 11]] }, breaks: 'Leaving out circles that do not touch the way to the exit. The corridors to this one are used twice and cancel out.', catches: ['Leaves out circles that do not touch the way'] },
    { name: 'Each alone makes it worse', in: { rooms: 2, corridors: [[0, 1, 18], [0, 0, 24], [1, 1, 17]] }, breaks: 'Trying the circles one after the other. Joined to 18, each of them gives less, but both together give 27.', catches: ['Goes round one circle at most', 'Tries each circle once, the largest first', 'Chooses the circles without the way'] },
    { name: 'The good circle lies behind the exit', in: { rooms: 4, corridors: [[0, 3, 6], [3, 1, 2], [1, 2, 4], [2, 2, 9]] }, breaks: 'Stopping at the exit. You may pass it, go on to room 2 and through the corridor there, and then come back.', catches: ['Leaves out circles that do not touch the way'] },
    { name: 'More than any corridor', in: { rooms: 2, corridors: [[0, 1, 1000000000], [0, 0, 73741823]] }, breaks: 'Believing that the answer cannot be above 1,000,000,000. These two have no digit in common and make 1,073,741,823.' },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Remembering every number the card can show in every room. With 30 places there are a billion for each.', catches: ['every-card'] },
    { name: 'Largest size, one long line', size: 50000, make: (r, n) => ({ rooms: n, corridors: [...range(1, n).map((i) => [i - 1, i, r.int(0, TOP)]), ...range(0, n).map((i) => [n - 1 - (i % 7), i, r.int(0, TOP)])] }), breaks: 'A walk in depth with a function that calls itself. Here it would go 50,000 rooms deep.', catches: ['every-card'] },
    { name: 'Largest size, only thirty matter', size: 50000, make: (r, n) => {
      const own = range(0, n).map(() => r.int(0, TOP)), corridors = maze(r, n, 2 * n, () => 0).map(([a, b]) => [a, b, own[a] ^ own[b]])
      return { rooms: n, corridors: corridors.map(([a, b, x]) => [a, b, x > TOP ? 0 : x]).concat(range(0, 30).map((k) => [n - 1 - k, n - 1 - k, 2 ** k])).slice(30) }
    }, breaks: 'Keeping circles that are made of others. Nearly all of 50,000 circles add nothing new, and comparing each with all kept ones would take far too long.', catches: ['every-card'] },
    { name: 'Largest size, two numbers only', size: 50000, make: (r, n) => ({ rooms: n, corridors: maze(r, n, 2 * n, () => r.pick([0, 699050])) }), want: () => 699050, breaks: 'Going to each room only once. Most rooms can be reached with both numbers on the card.' },
    { name: 'Largest size, two by two', size: 50000, make: (r, n) => ({ rooms: n, corridors: range(0, 2 * (n - 1)).map((i) => [0, 1 + (i % (n - 1)), r.int(0, TOP)]) }), breaks: 'Overlooking the second corridor to a room. All circles are made of two corridors with the same ends.', catches: ['every-card', 'Overlooks a second corridor between two rooms'] },
    { name: 'Largest size, an island', size: 50000, make: (r, n) => { const half = Math.floor(n / 2), near = maze(r, half, n, () => r.int(0, 1000)), swap = (x) => (x === half - 1 ? n - 1 : x), far = maze(r, n - half, n, () => r.int(0, TOP)).map(([a, b, x]) => [a + half - 1, b + half - 1, x]); return { rooms: n, corridors: [...near.map(([a, b, x]) => [swap(a), swap(b), x]), ...far] } }, breaks: 'Joining circles of a part without any connection to the start. Here all large numbers lie on that island.', catches: ['every-card', 'Counts circles that nobody can reach'] },
    { name: 'Largest size, no way out', size: 50000, make: (r, n) => ({ rooms: n, corridors: [...maze(r, n - 1, 2 * n - 1, () => r.int(0, TOP)), [n - 1, n - 1, TOP]] }), want: () => -1, breaks: 'Forgetting to ask whether the exit was ever entered, after all that work with the circles.', catches: ['every-card', 'Does not notice that the exit is cut off'] },
  ],
  random: (r, n) => {
    if (n) return { rooms: n, corridors: maze(r, n, 2 * n, () => r.int(0, TOP)) }
    // Few corridors with the same ends, so that their numbers find room in the picture
    const rooms = r.int(2, 6), top = r.pick([3, 7]), pairs = r.shuffle(range(0, rooms).flatMap((a) => range(0, a).map((b) => [b, a])))
    const tree = r.chance(0.8) ? range(1, rooms).map((i) => [r.int(0, i - 1), i]) : [], more = pairs.filter(([a, b]) => !tree.some(([p, q]) => p === a && q === b)).slice(0, r.int(1, 7 - tree.length))
    const odd = r.chance(0.3) ? [[r.int(0, rooms - 1)]].map(([a]) => [a, a]) : r.chance(0.3) ? [pairs[0]] : []
    return { rooms, corridors: r.shuffle([...tree, ...more, ...odd].map(([a, b]) => [a, b, r.int(0, top)])) }
  },

  approaches: [
    {
      id: 'every-card',
      name: 'Visit each room with each number',
      time: 'O((n + m) · V)', space: 'O(n · V)', growth: false,
      cost: 'V is the number of values the card can have, 2³⁰ for the largest input. For 1,000 rooms and numbers below 16 these are 16,000 states at most, and each looks at its corridors once.',
      idea: [
        'Where you can go from here depends only on two things: the room, and the number on the card. How you got there does not matter any more. Take both together as one state.',
        'Go through the states in breadth, beginning with room 0 and the number 0. A state that was there before is not looked at again, so the search ends although the walks have no end. Of all states in the last room, keep the largest number.',
      ],
      right: 'Each walk is a row of states, and from each state on it all corridors are tried. So every pair of room and number that some walk can have is found. Among them are all the cards with which you can leave.',
      use: 'When the numbers are small. It also works if corridors are open in one direction only, where the other ways fail.',
      views: { maze: { type: 'graph', label: 'room 0 is the start, the last one the exit' }, cards: { type: 'grid', label: 'numbers found in each room' } },
      *steps({ rooms, corridors }) {
        const ways = range(0, rooms).map(() => []), had = range(0, rooms).map(() => []), queue = [[0, 0]]
        corridors.forEach(([a, b, x]) => { ways[a].push([b, x]); ways[b].push([a, x]) })
        had[0].push(0)
        const all = range(0, rooms).map(() => new Set()), wait = [[0, 0]]
        all[0].add(0)
        for (const [room, card] of wait) for (const [to, x] of ways[room]) if (!all[to].has(card ^ x)) { all[to].add(card ^ x); wait.push([to, card ^ x]) }
        const across = Math.max(...all.map((s) => s.size))
        let best = -1
        const draw = (at, say, tone, lit = {}) => ({ at, say, vars: { best }, maze: { nodes: range(0, rooms), edges: corridors, ...spots(corridors), tone }, cards: { rows: had.map((xs) => range(0, across).map((c) => xs[c] ?? '')), left: range(0, rooms).map((i) => (i === rooms - 1 ? `exit ${i}` : `room ${i}`)), tone: lit } })
        yield draw('begin', 'Begin in room 0 with 0 on the card. Nothing else is known yet.', { now: [0] }, { now: [[0, 0]] })
        for (const [room, card] of queue) {
          const fresh = []
          const exit = room === rooms - 1, better = exit && card > best
          if (exit) best = Math.max(best, card)
          for (const [to, x] of ways[room]) if (!had[to].includes(card ^ x)) { had[to].push(card ^ x); queue.push([to, card ^ x]); fresh.push([to, had[to].length - 1]) }
          yield draw([...(exit ? ['exit'] : []), ...(ways[room].length ? ['next'] : []), ...(fresh.length ? ['new'] : [])], `${exit ? `The exit with ${card}${better ? ', the best so far' : ''}.` : `Room ${room} with ${card}.`} ${fresh.length ? `New from here: ${list(fresh.map(([to, c]) => `${to} with ${had[to][c]}`))}.` : 'Nothing new from here.'}`, { now: [room], pair: [...new Set(fresh.map(([to]) => to))].filter((to) => to !== room) }, { now: [[room, had[room].indexOf(card)]], good: fresh })
        }
        yield draw('end', best < 0 ? 'Nothing is left to try, and the exit was never entered: −1.' : `Nothing is left to try. The largest number at the exit is ${best}.`, {}, best < 0 ? {} : { good: [[rooms - 1, had[rooms - 1].indexOf(best)]] })
        return best
      },
      code: {
        python: `
def best_card(rooms, corridors):
    ways = [[] for _ in range(rooms)]
    for a, b, number in corridors:
        ways[a].append((b, number))
        ways[b].append((a, number))
    queue, seen = [(0, 0)], {(0, 0)}
    best = -1                                  #@ begin
    for room, card in queue:
        if room == rooms - 1:
            best = max(best, card)             #@ exit
        for other, number in ways[room]:
            state = (other, card ^ number)     #@ next
            if state not in seen:
                seen.add(state)                #@ new
                queue.append(state)
    return best                                #@ end
`,
        js: `
function bestCard(rooms, corridors) {
  const ways = Array.from({ length: rooms }, () => []);
  for (const [a, b, number] of corridors) {
    ways[a].push([b, number]);
    ways[b].push([a, number]);
  }
  const queue = [[0, 0]], seen = new Set([0]);
  let best = -1;                               //@ begin
  for (const [room, card] of queue) {
    if (room === rooms - 1) best = Math.max(best, card);   //@ exit
    for (const [other, number] of ways[room]) {
      const state = [other, card ^ number];    //@ next
      const key = state[1] * rooms + other;
      if (!seen.has(key)) {
        seen.add(key);                         //@ new
        queue.push(state);
      }
    }
  }
  return best;                                 //@ end
}
`,
        java: `
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

class Solution {
  static int bestCard(int rooms, int[][] corridors) {
    List<List<int[]>> ways = new ArrayList<>();
    for (int i = 0; i < rooms; i++) ways.add(new ArrayList<>());
    for (int[] c : corridors) {
      ways.get(c[0]).add(new int[] {c[1], c[2]});
      ways.get(c[1]).add(new int[] {c[0], c[2]});
    }
    ArrayDeque<int[]> queue = new ArrayDeque<>();
    Set<Long> seen = new HashSet<>();
    queue.add(new int[] {0, 0});
    seen.add(0L);
    int best = -1;                             //@ begin
    while (!queue.isEmpty()) {
      int[] now = queue.poll();
      int room = now[0], card = now[1];
      if (room == rooms - 1) best = Math.max(best, card);   //@ exit
      for (int[] way : ways.get(room)) {
        int[] state = {way[0], card ^ way[1]};   //@ next
        if (seen.add((long) state[1] * rooms + state[0])) {
          queue.add(state);                    //@ new
        }
      }
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <unordered_set>
#include <vector>
using namespace std;

int bestCard(int rooms, const vector<vector<int>>& corridors) {
  vector<vector<pair<int, int>>> ways(rooms);
  for (const auto& c : corridors) {
    ways[c[0]].push_back({c[1], c[2]});
    ways[c[1]].push_back({c[0], c[2]});
  }
  queue<pair<int, int>> waiting;
  unordered_set<long long> seen = {0};
  waiting.push({0, 0});
  int best = -1;                               //@ begin
  while (!waiting.empty()) {
    const auto [room, card] = waiting.front();
    waiting.pop();
    if (room == rooms - 1) best = max(best, card);   //@ exit
    for (const auto& [other, number] : ways[room]) {
      const int next = card ^ number;          //@ next
      if (seen.insert((long long)next * rooms + other).second) {
        waiting.push({other, next});           //@ new
      }
    }
  }
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'one-way-and-circles',
      name: 'One way, and a circle for each other corridor',
      time: 'O(n + m · b)', space: 'O(n + m)', growth: false,
      cost: 'b is 30, the number of places. The walk sees each corridor twice. Then each of the m corridors is compared with at most 30 kept circles, which makes 3 million steps at most.',
      idea: [
        'Go through the labyrinth once and note for each room the card with which you first enter it. The corridors used for that form a tree, and the note of the last room is one way to the exit.',
        'Any corridor between a and b that is left over closes a circle: from room 0 to a, through the corridor, and from b back to 0. On the card this leaves note of a XOR number XOR note of b.',
        'Going there and back cancels out, so each circle can be joined to the way or left out, as you like. Many of them are made of others. Keep only circles that bring something new: take each kept one out of the new circle if that makes it smaller. What is not 0 at the end is kept.',
        'No two kept circles now have the same highest digit. So go from the largest to the smallest, and join each one that makes the card larger.',
      ],
      right: 'Take any walk from 0 to the exit. Replace each of its corridors (a, b) by: back from a to 0 on the tree, out again, through the corridor, to b, and back to 0. The detours cancel out in pairs, so the number is the same. But now the walk consists of the noted way and of circles that each belong to one corridor. So nothing but these has to be tried. And the highest digit of a kept circle cannot be changed by any smaller one, which is why each decision is final.',
      use: 'The usual way for walks with XOR in which everything may be used again. The same kept circles answer the question for any other pair of rooms, and also for the smallest number.',
      views: { maze: { type: 'graph', label: 'below each room: the card on entering it' }, base: { type: 'grid', label: 'kept circles and the card, in base two' } },
      *steps({ rooms, corridors }) {
        const width = widthOf(corridors), card = Array(rooms).fill(-1), ways = range(0, rooms).map(() => []), queue = [0], tree = [], base = []
        corridors.forEach(([a, b, x], i) => { ways[a].push([b, x, i]); ways[b].push([a, x, i]) })
        card[0] = 0
        let best = null
        const draw = (at, say, tone = {}, paths = {}, lit = {}, vars = {}, extra = null) => {
          const rows = [...base, ...(extra === null ? [] : [extra]), ...(best === null ? [] : [best])]
          return { at, say, vars, maze: { nodes: range(0, rooms), edges: corridors, ...spots(corridors), tone, paths: { kept: [...tree], ...paths }, notes: Object.fromEntries(card.flatMap((x, i) => (x < 0 ? [] : [[i, `${x}`]]))) }, base: { rows: rows.length ? rows.map((x) => bitsOf(x, width)) : [Array(width).fill('')], top: worthOf(width), left: rows.length ? [...base.map((x) => `${x}`), ...(extra === null ? [] : ['new']), ...(best === null ? [] : ['card'])] : [''], tone: lit } }
        }
        yield draw('begin', 'Go through the labyrinth once. In room 0 the card shows 0.', { now: [0] })
        for (const room of queue) {
          const fresh = []
          for (const [to, x] of ways[room]) if (card[to] < 0) { card[to] = card[room] ^ x; queue.push(to); tree.push([room, to]); fresh.push(to) }
          if (fresh.length) yield draw('enter', `From room ${room}, where the card shows ${card[room]}, into ${list(fresh.map((to) => `room ${to} with ${card[to]}`))}.`, { now: fresh, pair: [room] }, { now: fresh.map((to) => [room, to]) })
        }
        if (card[rooms - 1] < 0) { yield draw('cut', `Room ${rooms - 1} was never entered. The exit cannot be reached: −1.`, { bad: [rooms - 1] }); return -1 }
        const used = new Set()
        for (const [a, b, x] of corridors) {
          if (card[a] < 0) continue
          const start = card[a] ^ x ^ card[b], on = tree.findIndex(([p, q], i) => !used.has(i) && ((p === a && q === b) || (p === b && q === a)) && (card[p] ^ x) === card[q])
          if (on >= 0) { used.add(on); continue }
          const off = []
          let circle = start
          for (const kept of base) if ((circle ^ kept) < circle) { off.push(kept); circle ^= kept }
          const less = off.length ? ` Take out ${list(off)}: ${circle} is left.` : ''
          const say = `Corridor ${a} to ${b} was not used. Its circle: ${card[a]} XOR ${x} XOR ${card[b]} is ${start}.${start ? less : ''} ${circle ? 'Keep it.' : 'That brings nothing new.'}`
          if (circle) base.push(circle)
          yield draw(['circle', ...(circle ? ['keep'] : [])], say, {}, { [circle ? 'good' : 'bad']: [[a, b]] }, circle ? { good: range(0, width).map((c) => [base.length - 1, c]) } : {}, { circle })
        }
        best = card[rooms - 1]
        base.sort((p, q) => q - p)
        yield draw('way', `The noted way to the exit leaves ${best}. ${base.length ? 'Now join circles to it, the largest first.' : 'There is no circle to join.'}`, { now: [rooms - 1] }, {}, { now: range(0, width).map((c) => [base.length, c]) }, { best })
        for (const [i, circle] of base.entries()) {
          const old = best, joined = best ^ circle, better = joined > best
          best = Math.max(best, joined)
          yield draw(['better'], `${old} XOR ${circle} is ${joined}. ${better ? 'That is more, so go round this circle.' : 'That is less, so leave it out.'}`, {}, {}, { [better ? 'good' : 'gone']: range(0, width).map((c) => [i, c]), now: range(0, width).map((c) => [base.length, c]) }, { best })
        }
        yield draw('end', `All circles are decided. The largest number is ${best}.`, { good: [rooms - 1] }, {}, { good: range(0, width).map((c) => [base.length, c]) }, { best })
        return best
      },
      code: {
        python: `
def best_card(rooms, corridors):
    ways = [[] for _ in range(rooms)]
    for a, b, number in corridors:
        ways[a].append((b, number))
        ways[b].append((a, number))
    card = [-1] * rooms
    card[0] = 0                                #@ begin
    queue = [0]
    for room in queue:
        for other, number in ways[room]:
            if card[other] < 0:
                card[other] = card[room] ^ number   #@ enter
                queue.append(other)
    if card[rooms - 1] < 0:
        return -1                              #@ cut
    base = []
    for a, b, number in corridors:
        if card[a] >= 0:
            circle = card[a] ^ number ^ card[b]
            for kept in base:
                circle = min(circle, circle ^ kept)
            if circle > 0:                     #@ circle
                base.append(circle)            #@ keep
    best = card[rooms - 1]                     #@ way
    for circle in sorted(base, reverse=True):
        best = max(best, best ^ circle)        #@ better
    return best                                #@ end
`,
        js: `
function bestCard(rooms, corridors) {
  const ways = Array.from({ length: rooms }, () => []);
  for (const [a, b, number] of corridors) {
    ways[a].push([b, number]);
    ways[b].push([a, number]);
  }
  const card = new Array(rooms).fill(-1);
  card[0] = 0;                                 //@ begin
  const queue = [0];
  for (const room of queue) {
    for (const [other, number] of ways[room]) {
      if (card[other] < 0) {
        card[other] = card[room] ^ number;     //@ enter
        queue.push(other);
      }
    }
  }
  if (card[rooms - 1] < 0) return -1;          //@ cut
  const base = [];
  for (const [a, b, number] of corridors) {
    if (card[a] < 0) continue;
    let circle = card[a] ^ number ^ card[b];
    for (const kept of base) circle = Math.min(circle, circle ^ kept);   //@ circle
    if (circle > 0) base.push(circle);         //@ keep
  }
  let best = card[rooms - 1];                  //@ way
  for (const circle of base.sort((a, b) => b - a)) {
    best = Math.max(best, best ^ circle);      //@ better
  }
  return best;                                 //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

class Solution {
  static int bestCard(int rooms, int[][] corridors) {
    List<List<int[]>> ways = new ArrayList<>();
    for (int i = 0; i < rooms; i++) ways.add(new ArrayList<>());
    for (int[] c : corridors) {
      ways.get(c[0]).add(new int[] {c[1], c[2]});
      ways.get(c[1]).add(new int[] {c[0], c[2]});
    }
    int[] card = new int[rooms], queue = new int[rooms];
    Arrays.fill(card, -1);
    card[0] = 0;                               //@ begin
    for (int i = 0, size = 1; i < size; i++) {
      for (int[] way : ways.get(queue[i])) {
        if (card[way[0]] < 0) {
          card[way[0]] = card[queue[i]] ^ way[1];   //@ enter
          queue[size++] = way[0];
        }
      }
    }
    if (card[rooms - 1] < 0) return -1;        //@ cut
    List<Integer> base = new ArrayList<>();
    for (int[] c : corridors) {
      if (card[c[0]] < 0) continue;
      int circle = card[c[0]] ^ c[2] ^ card[c[1]];
      for (int kept : base) circle = Math.min(circle, circle ^ kept);   //@ circle
      if (circle > 0) base.add(circle);        //@ keep
    }
    int best = card[rooms - 1];                //@ way
    base.sort(Collections.reverseOrder());
    for (int circle : base) best = Math.max(best, best ^ circle);   //@ better
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

int bestCard(int rooms, const vector<vector<int>>& corridors) {
  vector<vector<pair<int, int>>> ways(rooms);
  for (const auto& c : corridors) {
    ways[c[0]].push_back({c[1], c[2]});
    ways[c[1]].push_back({c[0], c[2]});
  }
  vector<int> card(rooms, -1), queue = {0};
  card[0] = 0;                                 //@ begin
  for (size_t i = 0; i < queue.size(); i++) {
    const int room = queue[i];
    for (const auto& [other, number] : ways[room]) {
      if (card[other] < 0) {
        card[other] = card[room] ^ number;     //@ enter
        queue.push_back(other);
      }
    }
  }
  if (card[rooms - 1] < 0) return -1;          //@ cut
  vector<int> base;
  for (const auto& c : corridors) {
    if (card[c[0]] < 0) continue;
    int circle = card[c[0]] ^ c[2] ^ card[c[1]];
    for (int kept : base) circle = min(circle, circle ^ kept);   //@ circle
    if (circle > 0) base.push_back(circle);    //@ keep
  }
  int best = card[rooms - 1];                  //@ way
  sort(base.begin(), base.end(), greater<int>());
  for (int circle : base) best = max(best, best ^ circle);   //@ better
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'groups-that-know-the-way',
      name: 'Join groups that know the way to their top',
      time: 'O(m · (log n + b))', space: 'O(n + m)', growth: false,
      cost: 'b is 30, the number of places. Hanging the smaller group below the larger one keeps each climb at 16 steps or fewer. A corridor needs two climbs, and a circle is compared with 30 kept ones at most.',
      idea: [
        'Take the corridors one at a time, in any order, and keep the rooms in groups. Each room knows the room above it in its group, and what the card changes by on the way up there. Climbing to the top collects these numbers.',
        'A corridor between two groups joins them: one top is hung below the other. The number for this step is chosen so that the climb agrees with the corridor: climb of a XOR number XOR climb of b.',
        'A corridor inside a group closes a circle, and the very same formula gives its number. Write it down together with one of its rooms, since nobody knows yet whether this group will be the one of room 0.',
        'At the end the group of room 0 is fixed. Keep only its circles, leave out those made of others, and join them to the way from 0 to the exit, the largest first.',
      ],
      right: 'Two climbs of the same group, joined with XOR, give the number of a walk between the two rooms, because the part that both share cancels out. So if start and exit have the same top, one way is known, and if not, there is none. Each corridor either made its group larger or left one circle. These are as many circles as a walk through the finished labyrinth would leave, and every other circle is made of them.',
      use: 'When corridors come in one after the other and you want an answer in between, or when a list of neighbours for each room would take too much space.',
      views: { maze: { type: 'graph', label: 'corridors so far; below: number up to the top' }, notes: { type: 'grid', label: 'the room above, and the number up to it' }, circles: { type: 'row', label: 'circles', index: false } },
      *steps({ rooms, corridors }) {
        const above = range(0, rooms), size = Array(rooms).fill(1), step = Array(rooms).fill(0), circles = [], done = [], base = []
        let best = null, shown = null
        const climb = (room) => { let card = 0; while (above[room] !== room) { card ^= step[room]; room = above[room] } return [room, card] }
        const draw = (at, say, tone = {}, paths = {}, vars = {}, lit = {}, fresh) => ({
          at, say, vars, maze: { nodes: range(0, rooms), edges: [...done], ...spots(corridors), notes: Object.fromEntries(range(0, rooms).filter((i) => above[i] !== i).map((i) => [i, `${climb(i)[1]}`])), tone: { kept: range(0, rooms).filter((i) => above[i] === i && !Object.values(tone).flat().includes(i)), ...tone }, paths },
          notes: { rows: [above.map((x, i) => (x === i ? 'top' : x)), step.map((x, i) => (above[i] === i ? '' : x))], top: range(0, rooms), left: ['above', 'number'], tone: fresh === undefined ? {} : { now: [[0, fresh], [1, fresh]] } }, circles: { cells: shown ?? circles.map(([, x]) => x), tone: lit },
        })
        yield draw('begin', 'No corridor yet. Each room is a group of its own and its own top.')
        for (const [a, b, x] of corridors) {
          let [[top, p], [other, q]] = [climb(a), climb(b)]
          const circle = p ^ x ^ q
          done.push([a, b, x])
          if (top === other) {
            if (circle) circles.push([a, circle])
            yield draw(['climb', ...(circle ? ['circle'] : [])], `Corridor ${a} to ${b}: both have the top ${top}, so it closes a circle. ${p} XOR ${x} XOR ${q} is ${circle}${circle ? '' : ', which changes nothing'}.`, { now: [...new Set([a, b])] }, { now: [[a, b]] }, { circle }, circle ? { good: [circles.length - 1] } : {})
            continue
          }
          if (size[top] < size[other]) [top, other] = [other, top]
          above[other] = top
          step[other] = circle
          size[top] += size[other]
          yield draw(['climb', 'join'], `Corridor ${a} to ${b} joins two groups. Hang ${other} below ${top}, with ${p} XOR ${x} XOR ${q}, that is ${circle}.`, { now: [top, other] }, { now: [[a, b]] }, { circle }, {}, other)
        }
        const [[top, p], [other, q]] = [climb(0), climb(rooms - 1)]
        if (top !== other) { yield draw('cut', `Room 0 has the top ${top}, the exit has ${other}. No way leads from one to the other: −1.`, { bad: [0, rooms - 1] }); return -1 }
        for (const [room, start] of circles) {
          if (climb(room)[0] !== top) continue
          let circle = start
          for (const kept of base) circle = Math.min(circle, circle ^ kept)
          if (circle) base.push(circle)
        }
        best = p ^ q
        base.sort((x, y) => y - x)
        shown = [...base]
        yield draw('way', `Start and exit both have the top ${top}. The way between them leaves ${p} XOR ${q}, that is ${best}. ${base.length ? `Circles to choose from: ${list(base)}.` : 'No circle can be joined.'}`, { now: [...new Set([0, rooms - 1])] }, {}, { best })
        for (const [i, circle] of base.entries()) {
          const old = best, joined = best ^ circle, better = joined > best
          best = Math.max(best, joined)
          yield draw('better', `${old} XOR ${circle} is ${joined}${better ? ', which is more. Join this circle' : ', which is less. Leave this circle out'}.`, {}, {}, { best }, { [better ? 'good' : 'gone']: [i] })
        }
        yield draw('end', `${count(base.length, 'circle', 'circles')} decided. You leave with ${best} at most.`, { good: [rooms - 1] }, {}, { best })
        return best
      },
      code: {
        python: `
def best_card(rooms, corridors):
    above, size, step = list(range(rooms)), [1] * rooms, [0] * rooms   #@ begin

    def climb(room):
        card = 0
        while above[room] != room:
            card ^= step[room]
            room = above[room]
        return room, card

    circles = []
    for a, b, number in corridors:
        (top, x), (other, y) = climb(a), climb(b)
        circle = x ^ number ^ y                #@ climb
        if top == other:
            if circle > 0:
                circles.append((a, circle))    #@ circle
            continue
        if size[top] < size[other]:
            top, other = other, top
        above[other], step[other] = top, circle   #@ join
        size[top] += size[other]
    (top, x), (other, y) = climb(0), climb(rooms - 1)
    if top != other:
        return -1                              #@ cut
    base = []
    for room, circle in circles:
        if climb(room)[0] == top:
            for kept in base:
                circle = min(circle, circle ^ kept)
            if circle > 0:
                base.append(circle)
    best = x ^ y                               #@ way
    for circle in sorted(base, reverse=True):
        best = max(best, best ^ circle)        #@ better
    return best                                #@ end
`,
        js: `
function bestCard(rooms, corridors) {
  const above = Array.from({ length: rooms }, (_, i) => i);   //@ begin
  const size = new Array(rooms).fill(1), step = new Array(rooms).fill(0);
  const climb = (room) => {
    let card = 0;
    while (above[room] !== room) {
      card ^= step[room];
      room = above[room];
    }
    return [room, card];
  };
  const circles = [];
  for (const [a, b, number] of corridors) {
    let [[top, x], [other, y]] = [climb(a), climb(b)];
    const circle = x ^ number ^ y;             //@ climb
    if (top === other) {
      if (circle > 0) circles.push([a, circle]);   //@ circle
      continue;
    }
    if (size[top] < size[other]) [top, other] = [other, top];
    above[other] = top;                        //@ join
    step[other] = circle;                      //@ join
    size[top] += size[other];
  }
  const [[top, x], [other, y]] = [climb(0), climb(rooms - 1)];
  if (top !== other) return -1;                //@ cut
  const base = [];
  for (let [room, circle] of circles) {
    if (climb(room)[0] !== top) continue;
    for (const kept of base) circle = Math.min(circle, circle ^ kept);
    if (circle > 0) base.push(circle);
  }
  let best = x ^ y;                            //@ way
  for (const circle of base.sort((a, b) => b - a)) {
    best = Math.max(best, best ^ circle);      //@ better
  }
  return best;                                 //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

class Solution {
  static int[] above, step;

  static int bestCard(int rooms, int[][] corridors) {
    above = new int[rooms];
    step = new int[rooms];
    for (int i = 0; i < rooms; i++) above[i] = i;   //@ begin
    int[] size = new int[rooms];
    Arrays.fill(size, 1);
    List<int[]> circles = new ArrayList<>();
    for (int[] c : corridors) {
      int[] a = climb(c[0]), b = climb(c[1]);
      int top = a[0], other = b[0];
      int circle = a[1] ^ c[2] ^ b[1];         //@ climb
      if (top == other) {
        if (circle > 0) circles.add(new int[] {c[0], circle});   //@ circle
        continue;
      }
      if (size[top] < size[other]) {
        top = b[0];
        other = a[0];
      }
      above[other] = top;                      //@ join
      step[other] = circle;                    //@ join
      size[top] += size[other];
    }
    int[] start = climb(0), exit = climb(rooms - 1);
    if (start[0] != exit[0]) return -1;        //@ cut
    List<Integer> base = new ArrayList<>();
    for (int[] c : circles) {
      if (climb(c[0])[0] != start[0]) continue;
      int circle = c[1];
      for (int kept : base) circle = Math.min(circle, circle ^ kept);
      if (circle > 0) base.add(circle);
    }
    int best = start[1] ^ exit[1];             //@ way
    base.sort(Collections.reverseOrder());
    for (int circle : base) best = Math.max(best, best ^ circle);   //@ better
    return best;                               //@ end
  }

  static int[] climb(int room) {
    int card = 0;
    while (above[room] != room) {
      card ^= step[room];
      room = above[room];
    }
    return new int[] {room, card};
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <vector>
using namespace std;

int bestCard(int rooms, const vector<vector<int>>& corridors) {
  vector<int> above(rooms), size(rooms, 1), step(rooms);
  iota(above.begin(), above.end(), 0);         //@ begin
  auto climb = [&](int room) {
    int card = 0;
    while (above[room] != room) {
      card ^= step[room];
      room = above[room];
    }
    return pair<int, int>(room, card);
  };
  vector<pair<int, int>> circles;
  for (const auto& c : corridors) {
    auto [top, x] = climb(c[0]);
    auto [other, y] = climb(c[1]);
    const int circle = x ^ c[2] ^ y;           //@ climb
    if (top == other) {
      if (circle > 0) circles.push_back({c[0], circle});   //@ circle
      continue;
    }
    if (size[top] < size[other]) swap(top, other);
    above[other] = top;                        //@ join
    step[other] = circle;                      //@ join
    size[top] += size[other];
  }
  const auto [top, x] = climb(0);
  const auto [other, y] = climb(rooms - 1);
  if (top != other) return -1;                 //@ cut
  vector<int> base;
  for (auto [room, circle] : circles) {
    if (climb(room).first != top) continue;
    for (int kept : base) circle = min(circle, circle ^ kept);
    if (circle > 0) base.push_back(circle);
  }
  int best = x ^ y;                            //@ way
  sort(base.begin(), base.end(), greater<int>());
  for (int circle : base) best = max(best, best ^ circle);   //@ better
  return best;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts circles that nobody can reach',
      js: `
function bestCard(rooms, corridors) {
  const ways = Array.from({ length: rooms }, () => []), card = new Array(rooms).fill(-1);
  for (const [a, b, x] of corridors) { ways[a].push([b, x]); ways[b].push([a, x]); }
  for (let first = 0; first < rooms; first++) {
    if (card[first] >= 0) continue;
    if (first === rooms - 1 && first > 0) return -1;
    card[first] = 0;
    const queue = [first];
    for (const room of queue) for (const [to, x] of ways[room]) if (card[to] < 0) { card[to] = card[room] ^ x; queue.push(to); }
    if (first === 0 && card[rooms - 1] < 0) return -1;
  }
  const base = [];
  for (const [a, b, x] of corridors) {
    let circle = card[a] ^ x ^ card[b];
    for (const kept of base) circle = Math.min(circle, circle ^ kept);
    if (circle > 0) base.push(circle);
  }
  return base.sort((a, b) => b - a).reduce((best, circle) => Math.max(best, best ^ circle), card[rooms - 1]);
}
`,
    },
    {
      name: 'Goes round one circle at most',
      js: `
function bestCard(rooms, corridors) {
  const ways = Array.from({ length: rooms }, () => []), card = new Array(rooms).fill(-1), queue = [0];
  for (const [a, b, x] of corridors) { ways[a].push([b, x]); ways[b].push([a, x]); }
  card[0] = 0;
  for (const room of queue) for (const [to, x] of ways[room]) if (card[to] < 0) { card[to] = card[room] ^ x; queue.push(to); }
  const way = card[rooms - 1];
  if (way < 0) return -1;
  let best = way;
  for (const [a, b, x] of corridors) if (card[a] >= 0) best = Math.max(best, way ^ card[a] ^ x ^ card[b]);
  return best;
}
`,
    },
    {
      name: 'Tries each circle once, the largest first',
      js: `
function bestCard(rooms, corridors) {
  const ways = Array.from({ length: rooms }, () => []), card = new Array(rooms).fill(-1), queue = [0];
  for (const [a, b, x] of corridors) { ways[a].push([b, x]); ways[b].push([a, x]); }
  card[0] = 0;
  for (const room of queue) for (const [to, x] of ways[room]) if (card[to] < 0) { card[to] = card[room] ^ x; queue.push(to); }
  if (card[rooms - 1] < 0) return -1;
  const circles = corridors.filter(([a]) => card[a] >= 0).map(([a, b, x]) => card[a] ^ x ^ card[b]);
  return circles.sort((a, b) => b - a).reduce((best, circle) => Math.max(best, best ^ circle), card[rooms - 1]);
}
`,
    },
    {
      name: 'Chooses the circles without the way',
      js: `
function bestCard(rooms, corridors) {
  const ways = Array.from({ length: rooms }, () => []), card = new Array(rooms).fill(-1), queue = [0];
  for (const [a, b, x] of corridors) { ways[a].push([b, x]); ways[b].push([a, x]); }
  card[0] = 0;
  for (const room of queue) for (const [to, x] of ways[room]) if (card[to] < 0) { card[to] = card[room] ^ x; queue.push(to); }
  const way = card[rooms - 1], base = [];
  if (way < 0) return -1;
  for (const [a, b, x] of corridors) {
    if (card[a] < 0) continue;
    let circle = card[a] ^ x ^ card[b];
    for (const kept of base) circle = Math.min(circle, circle ^ kept);
    if (circle > 0) base.push(circle);
  }
  const round = base.sort((a, b) => b - a).reduce((best, circle) => Math.max(best, best ^ circle), 0);
  return Math.max(way, way ^ round);
}
`,
    },
    {
      name: 'Does not notice that the exit is cut off',
      js: `
function bestCard(rooms, corridors) {
  const ways = Array.from({ length: rooms }, () => []), card = new Array(rooms).fill(-1), queue = [0], base = [];
  for (const [a, b, x] of corridors) { ways[a].push([b, x]); ways[b].push([a, x]); }
  card[0] = 0;
  for (const room of queue) for (const [to, x] of ways[room]) if (card[to] < 0) { card[to] = card[room] ^ x; queue.push(to); }
  for (const [a, b, x] of corridors) {
    if (card[a] < 0) continue;
    let circle = card[a] ^ x ^ card[b];
    for (const kept of base) circle = Math.min(circle, circle ^ kept);
    if (circle > 0) base.push(circle);
  }
  return base.sort((a, b) => b - a).reduce((best, circle) => Math.max(best, best ^ circle), Math.max(0, card[rooms - 1]));
}
`,
    },
    {
      name: 'Overlooks a second corridor between two rooms',
      js: `
function bestCard(rooms, corridors) {
  const ways = Array.from({ length: rooms }, () => []), card = new Array(rooms).fill(-1), from = new Array(rooms).fill(-1), queue = [0], base = [];
  for (const [a, b, x] of corridors) { ways[a].push([b, x]); ways[b].push([a, x]); }
  card[0] = 0;
  for (const room of queue) for (const [to, x] of ways[room]) {
    if (card[to] < 0) { card[to] = card[room] ^ x; from[to] = room; queue.push(to); }
  }
  for (const [a, b, x] of corridors) {
    if (card[a] < 0 || from[a] === b || from[b] === a) continue;
    let circle = card[a] ^ x ^ card[b];
    for (const kept of base) circle = Math.min(circle, circle ^ kept);
    if (circle > 0) base.push(circle);
  }
  if (card[rooms - 1] < 0) return -1;
  return base.sort((a, b) => b - a).reduce((best, circle) => Math.max(best, best ^ circle), card[rooms - 1]);
}
`,
    },
    {
      name: 'Leaves out circles that do not touch the way',
      js: `
function bestCard(rooms, corridors) {
  const ways = Array.from({ length: rooms }, () => []), card = new Array(rooms).fill(-1), from = new Array(rooms).fill(-1), deep = new Array(rooms).fill(0), queue = [0], base = [];
  for (const [a, b, x] of corridors) { ways[a].push([b, x]); ways[b].push([a, x]); }
  card[0] = 0;
  for (const room of queue) for (const [to, x] of ways[room]) {
    if (card[to] < 0) { card[to] = card[room] ^ x; from[to] = room; deep[to] = deep[room] + 1; queue.push(to); }
  }
  if (card[rooms - 1] < 0) return -1;
  const way = new Set();
  for (let room = rooms - 1; room >= 0; room = from[room]) way.add(room);
  let left = 3000000;
  for (const [a, b, x] of corridors) {
    if (card[a] < 0) continue;
    let p = a, q = b, touches = way.has(a) || way.has(b);
    while (p !== q && left-- > 0) {
      if (deep[p] >= deep[q]) p = from[p]; else q = from[q];
      touches ||= way.has(p) || way.has(q);
    }
    if (!touches) continue;
    let circle = card[a] ^ x ^ card[b];
    for (const kept of base) circle = Math.min(circle, circle ^ kept);
    if (circle > 0) base.push(circle);
  }
  return base.sort((a, b) => b - a).reduce((best, circle) => Math.max(best, best ^ circle), card[rooms - 1]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for the best way without circles', text: 'Trying all ways that use no room twice misses most of the answer, and there are far too many of them. Going round changes the card, going there and back does not.', wrong: 'Goes round one circle at most', shows: { rooms: 2, corridors: [[0, 1, 4], [0, 0, 6], [0, 0, 5]] } },
    { title: 'Joining circles in the order of their size', text: 'With circles 12 and 10 and the card at 9, neither alone helps, but both together do. First clear them up, so that no two have the same highest digit. 12 and 10 become 12 and 6.', wrong: 'Tries each circle once, the largest first', shows: { rooms: 2, corridors: [[0, 1, 9], [1, 1, 12], [0, 0, 10]] } },
    { title: 'Making the circles as large as possible first', text: 'The largest number that circles can make alone is not what the way needs. Begin with the card of the way, and let each circle be judged by what it does to this card.', wrong: 'Chooses the circles without the way', shows: { rooms: 2, corridors: [[0, 1, 1], [0, 0, 2], [1, 1, 1]] } },
    { title: 'Recognising the way back by its room', text: 'In a walk you must not take the corridor you just came through for a circle. But compare the corridor and not the room, since a second one may lead to the same room.', wrong: 'Overlooks a second corridor between two rooms', shows: { rooms: 2, corridors: [[0, 1, 1], [1, 0, 6]] } },
    { title: 'Collecting circles everywhere', text: 'If you start a new walk in each room that was not entered yet, you also get circles of parts that have no connection to room 0. They must not be joined.', wrong: 'Counts circles that nobody can reach', shows: { rooms: 3, corridors: [[0, 2, 3], [1, 1, 12]] } },
  ],
  questions: [
    { q: 'Why does it not matter which way to the exit I take?', a: 'Two ways to the exit, one there and the other one back, form a circle. Its number is the XOR of both. So by joining this circle you turn the one way into the other.' },
    { q: 'Can I really go round only some of the circles?', a: 'Yes. Walk from the start to a circle, go round once, and take the same way back. The way there is used twice and leaves no trace, so only the circle counts. After that you are at the start again and free to choose the next one.' },
    { q: 'What changes if the smallest number is wanted?', a: 'Only the last step. Go through the kept circles and join one whenever it makes the card smaller. That also answers questions about shortest ways measured with XOR.' },
    { q: 'And if corridors were open in one direction only?', a: 'Then there is no way back, and the whole idea falls. You would have to search through pairs of room and number, which works only for small numbers.' },
    { q: 'How many different numbers can I leave with?', a: 'Two to the power of the number of kept circles. Each choice of them gives another number, because their highest digits are all different.' },
  ],
  related: ['largest-xor-of-a-selection', 'are-two-points-in-one-group', 'largest-xor-with-a-partner-from-a-range'],
}
