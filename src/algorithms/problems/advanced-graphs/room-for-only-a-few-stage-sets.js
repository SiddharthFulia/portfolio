const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const EVENINGS = { type: 'row', label: 'play on each evening' }
const BARS = { type: 'intervals', label: 'sets that could stay, and what that saves' }
/** One bar for each play that comes back: it covers the evenings in between. In the picture each bar stands in the first row with room. */
function barsOf(plays, prices) {
  const last = new Map(), bars = []
  plays.forEach((p, i) => { const e = last.get(p); last.set(p, i); if (e !== undefined && e < i - 1) bars.push({ from: e + 1, to: i, play: p, price: prices[p] }) })
  const ends = []
  for (const b of [...bars].sort((a, c) => a.from - c.from)) { let row = ends.findIndex((e) => e <= b.from); if (row < 0) row = ends.length; ends[row] = b.to; b.row = row }
  return bars
}
const strip = (bars, tone = {}) => ({ bars: bars.length ? bars.map((b) => [b.from, b.to, `${b.price}`]) : [[0, 1, 'none']], row: bars.length ? bars.map((b) => b.row) : [0], tone })

export default {
  rank: 17038,
  title: 'Room for only a few stage sets',
  known: ['weighted caching', 'minimum-cost flow', 'successive shortest paths'],
  also: ['keep k tools at hand when all orders are known', 'weighted paging offline', 'optimal page replacement with costs', 'k colourable intervals with largest weight'],
  level: 'very hard',
  sections: ['greedy', 'design'],
  parts: { 'advanced-graphs': 'flow-and-cut', greedy: 'interval-scheduling', design: 'hash-maps-and-caches' },
  tags: ['flow', 'shortest path', 'intervals', 'heap'],
  topics: ['graphs', 'dijkstra-bellman'],
  about: 'A theatre knows its programme, but has room for only a few stage sets. Which one has to go when a new one comes, if they all differ in price?',

  task: [
    'A small theatre shows one play every evening. On evening `i`, counted from 0, it is the play with the number `plays[i]`. Each play needs its own stage set, and building the one of play `p` costs `prices[p]`.',
    'The house has room for `k` sets, **the one on the stage counts too**. As long as a set stays in the house, it can be used again for nothing. If a new one comes and there is no room left, one of the others is thrown away. Should its play come again later, the set has to be built anew, at the full price.',
    'At first the house is empty, and the whole programme is known. Return the lowest total price for all evenings.',
  ],
  call: {
    name: 'lowestPrice',
    takes: {
      plays: { type: 'int[]', label: 'Play of each evening', min: 0, max: 999, least: 1, upTo: 1000, most: 10 },
      prices: { type: 'int[]', label: 'Price of each set', min: 0, max: 1000000, least: 1, upTo: 1000, most: 6 },
      k: { type: 'int', label: 'Room for sets', min: 1, max: 100, most: 5 },
    },
    gives: 'int',
    valid({ plays, prices }) {
      const far = plays.find((p) => p >= prices.length)
      if (far !== undefined) return `Play ${far} has no price. With ${prices.length} ${prices.length === 1 ? 'price' : 'prices'} the last play is ${prices.length - 1}.`
    },
  },
  examples: [
    { in: { plays: [3, 2, 0, 2, 1, 3, 4, 0, 4, 2], prices: [3, 3, 6, 7, 9], k: 3 }, out: 31, why: 'Every evening with a new set would cost 59. Set 2 stays from evening 1 to the end, set 3 from 0 to 5 and set 4 from 6 to 8. That saves 6 + 6 + 7 + 9. Set 0 is built twice.' },
    { in: { plays: [1, 1, 0, 1], prices: [4, 5], k: 1 }, out: 14, why: 'On evening 1 the set is still on the stage. Then it has to make way for set 0 and is built again: 5 + 4 + 5.' },
    { in: { plays: [0, 2, 1, 0, 2], prices: [2, 6, 3], k: 3 }, out: 11, why: 'There is room for all three sets, so each one is built once.' },
  ],
  limits: [
    { is: '1 to 1,000 evenings and up to 1,000 plays', so: 'You cannot try what goes on each evening. Some hundred passes over all evenings are fine.' },
    { is: '`k` from 1 to 100', so: 'With 200 plays the house can hold more different selections than there are atoms in the world. Work for each single place is fine.' },
    { is: 'Prices from 0 to 1,000,000', so: 'The total is a billion at most, which fits into 32 bits.' },
  ],
  hints: [
    'Do not ask what to throw away. Ask for each evening: should this set stay until its play comes again? What does that save, and which evenings does it concern?',
    'Draw a bar from one showing of a play to the next, over the evenings in between, and write the price on it. How many bars may lie over one evening?',
    'The `k − 1` other places go through all evenings side by side, and each picks up bars one after the other. Send them one by one on the way that saves most. A later place may take a bar away from an earlier one and give its price back.',
  ],
  asks: {
    views: { evenings: EVENINGS },
    *steps({ plays }) {
      yield { say: 'Ten evenings and the number of the play. The house has room for three sets, with the one on the stage.', evenings: { cells: plays } }
      yield { say: 'The first three evenings fill the house with the sets 3, 2 and 0. On evening 3, set 2 is still there and costs nothing.', evenings: { cells: plays, tone: { kept: [0, 1, 2], good: [3] } } }
      yield { say: 'Evening 4 needs set 1. One of the three has to go. Set 2 comes back last of all.', evenings: { cells: plays, tone: { now: [4], pair: [5, 7, 9] } } }
      yield { say: 'But set 0 costs only 3, and the others 6 and 7. So 0 is thrown away and built again on evening 7.', evenings: { cells: plays, tone: { now: [4], good: [5, 9], bad: [7] } } }
      yield { say: 'The green evenings cost nothing. All others together cost 31, and nobody can do it for less.', evenings: { cells: plays, tone: { good: [3, 5, 8, 9] } } }
    },
  },
  hidden: [
    { name: 'A single evening', in: { plays: [0], prices: [7], k: 1 }, breaks: 'Code that expects a second evening to compare with.' },
    { name: 'The same play every evening', in: { plays: [1, 1, 1, 1], prices: [3, 8], k: 1 }, breaks: 'Asking for a free place from one evening to the next. The set just stays on the stage, even if there is room for only one.', catches: ['Needs a place from one evening to the next'] },
    { name: 'Room for the stage only', in: { plays: [0, 1, 0, 0, 1], prices: [4, 6], k: 1 }, breaks: 'Forgetting that the set on the stage takes a place. With k = 1 nothing else can stay.', catches: ['Forgets the set on the stage'] },
    { name: 'The dear one comes back last', in: { plays: [0, 1, 2, 0, 1], prices: [2, 9, 4], k: 2 }, breaks: 'Throwing out what is needed again last. That is right when all prices are equal, but here it is the dear set.', catches: ['Throws out what is needed again last'] },
    { name: 'The cheapest one comes back first', in: { plays: [1, 2, 0, 1, 2, 0], prices: [9, 4, 7], k: 2 }, breaks: 'Throwing out the cheapest set each time. Then the dear ones are in the way, and in the end neither of them was worth it.', catches: ['Throws out the set with the lowest price'] },
    { name: 'The dear one blocks two others', in: { plays: [0, 1, 2, 1, 2, 0], prices: [5, 4, 4], k: 2 }, breaks: 'Keeping the dearest set. It would take up the only other place for four evenings, and the two cheaper ones save more together.', catches: ['Keeps the sets with the highest price first'] },
    { name: 'The second place changes the first', in: { plays: [0, 1, 2, 0, 3, 1, 2, 3], prices: [6, 2, 3, 8], k: 3 }, breaks: 'Filling the places one after the other for good. The second place would need a bar that the first one has taken.', catches: ['Fills one place after the other'] },
    { name: 'A new play every evening', in: { plays: [2, 0, 3, 1], prices: [5, 1, 8, 2], k: 2 }, breaks: 'Code that always finds something to keep. No play comes twice here.' },
    { name: 'Sets that cost nothing', in: { plays: [0, 2, 1, 0, 2, 1, 0], prices: [0, 7, 0], k: 2 }, breaks: 'Taking a price of 0 for “not built yet”, or dividing by a price.' },
    { name: 'A thousand evenings, six plays', size: 1000, make: (r, n) => programme(r, n, 6, 4), breaks: 'Any rule that looks at one price or one date alone. Over a long time each of them pays too much.', catches: ['Throws out what is needed again last', 'Throws out the set with the lowest price', 'Keeps the sets with the highest price first'] },
    { name: 'Largest size, by chance', size: 1000, make: (r, n) => programme(r, n, 200, 100), breaks: 'A table with all possible contents of the house. With 100 places and 200 plays it grows without end.', catches: ['every-content-of-the-house', 'Throws out what is needed again last'] },
    { name: 'Largest size, plays in turn', size: 1000, make: (r, n) => ({ ...programme(r, n, 150, 100), plays: upTo(n).map((i) => i % 150) }), breaks: 'A table with all contents. All 150 plays come back in the same order, so every bar is equally long and only the prices decide.', catches: ['every-content-of-the-house', 'Throws out what is needed again last'] },
    { name: 'Largest size, short and long bars', size: 1000, make: (r, n) => nested(r, n), breaks: 'Keeping the dearest sets first, or a table with all contents. The dear plays come back after a long time and block many others.', catches: ['every-content-of-the-house', 'Keeps the sets with the highest price first'] },
    { name: 'Largest size, all different', size: 1000, make: (r, n) => ({ plays: r.shuffle(upTo(n)), prices: Array(n).fill(1000000), k: 100 }), want: ({ plays }) => 1000000 * plays.length, breaks: 'A table with all contents, although nothing ever comes back. And a start value for “very dear” that is below a billion.', catches: ['every-content-of-the-house'] },
  ],
  random(r, n) {
    if (n) return programme(r, n, Math.max(2, Math.min(200, n >> 2)), Math.max(1, Math.min(100, n >> 3)))
    const kinds = r.int(1, 5)
    return { plays: r.ints(r.int(1, 10), 0, kinds - 1), prices: r.ints(kinds, 0, 9), k: r.int(1, 4) }
  },

  approaches: [
    {
      id: 'every-content-of-the-house',
      name: 'A table with every content of the house',
      time: 'O(n · k² · c)', space: 'O(k · c)',
      growth: false,
      cost: 'c is the number of different contents, up to “k − 1 out of all other plays”. With 6 plays and room for 4 that is 10. With 200 plays and room for 100 it has 59 digits.',
      idea: [
        'What you can do from tonight on depends only on the sets that are in the house. So keep, for every possible content, the lowest price that has led to it.',
        'Go through the evenings. If tonight’s set is in a content, it stays as it is. If not, pay its price. With room left, just add it. If the house is full, try for each other set what happens when that one goes. Of two ways to the same content the cheaper one stays.',
      ],
      right: 'Nothing is thrown away before the place is needed. That does no harm, as an extra set costs nothing while there is room. At the moment of need every choice is tried, so the best course of all evenings is among them, and the lowest entry after the last evening is its price.',
      use: 'For a handful of plays or places. It can also take extra rules, for example two sets that never fit in together.',
      views: { evenings: EVENINGS, table: { type: 'grid', look: 'table', label: 'sets in the house, lowest price so far' } },
      *steps({ plays, prices, k }) {
        let houses = new Map([['', 0]])
        const draw = () => { const rows = [...houses].sort((a, b) => a[1] - b[1]).slice(0, 7); return { left: rows.map((x) => x[0] || 'empty'), rows: rows.map((x) => [x[1]]), top: ['price'] } }
        yield { at: 'begin', say: 'Before the first evening the house is empty, and nothing has been paid.', vars: {}, evenings: { cells: plays }, table: draw() }
        for (const [i, play] of plays.entries()) {
          const next = new Map(), did = { stay: 0, room: 0, swap: 0 }
          const put = (sets, cost) => { const key = sets.sort((a, b) => a - b).join(' '); if (cost < (next.get(key) ?? Infinity)) next.set(key, cost) }
          for (const [key, cost] of houses) {
            const sets = key === '' ? [] : key.split(' ').map(Number)
            if (sets.includes(play)) { did.stay++; put(sets, cost) } else if (sets.length < k) { did.room++; put([...sets, play], cost + prices[play]) } else { did.swap++; for (const out of sets) put([...sets.filter((x) => x !== out), play], cost + prices[play]) }
          }
          const all = houses.size
          houses = next
          const text = did.stay === all ? `set ${play} is ${all > 1 ? 'there in each case' : 'in the house'}, so nothing is paid.` : did.room === all ? `build set ${play} for ${prices[play]}. There is still room.` : did.swap === all ? `build set ${play} for ${prices[play]}. ${k === 1 ? 'The one before has to go.' : 'For each other set, see what happens if it goes.'}` : `in ${did.stay} of ${all} cases set ${play} is there. In the others it is built for ${prices[play]}.`
          yield { at: Object.keys(did).filter((x) => did[x]), say: `Evening ${i}: ${text} ${houses.size === 1 ? 'The house can look in one way' : `The house can look in ${houses.size} ways`} now${houses.size > 7 ? ', the 7 cheapest are shown' : ''}.`, vars: {}, evenings: { cells: plays, tone: { now: [i], kept: upTo(i) } }, table: draw() }
        }
        const best = Math.min(...houses.values())
        yield { at: 'end', say: `After the last evening the lowest price in the table is ${best}.`, vars: {}, evenings: { cells: plays, tone: { kept: upTo(plays.length) } }, table: { ...draw(), tone: { good: [[0, 0]] } } }
        return best
      },
      code: {
        python: `
def lowest_price(plays, prices, k):
    houses = {(): 0}                               #@ begin
    for play in plays:
        following = {}

        def put(sets, cost):
            key = tuple(sorted(sets))
            if cost < following.get(key, float("inf")):
                following[key] = cost

        for sets, cost in houses.items():
            if play in sets:
                put(sets, cost)                    #@ stay
            elif len(sets) < k:
                put(sets + (play,), cost + prices[play])   #@ room
            else:
                for out in sets:
                    rest = tuple(x for x in sets if x != out)   #@ swap
                    put(rest + (play,), cost + prices[play])   #@ swap
        houses = following
    return min(houses.values())                    #@ end
`,
        js: `
function lowestPrice(plays, prices, k) {
  let houses = new Map([['', 0]]);                 //@ begin
  for (const play of plays) {
    const following = new Map();
    const put = (sets, cost) => {
      const key = sets.sort((a, b) => a - b).join(' ');
      if (cost < (following.get(key) ?? Infinity)) following.set(key, cost);
    };
    for (const [key, cost] of houses) {
      const sets = key === '' ? [] : key.split(' ').map(Number);
      if (sets.includes(play)) {
        put(sets, cost);                           //@ stay
      } else if (sets.length < k) {
        put([...sets, play], cost + prices[play]);   //@ room
      } else {
        for (const out of sets) {
          const rest = sets.filter((x) => x !== out);   //@ swap
          put([...rest, play], cost + prices[play]);   //@ swap
        }
      }
    }
    houses = following;
  }
  let best = Infinity;
  for (const cost of houses.values()) best = Math.min(best, cost);
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int lowestPrice(int[] plays, int[] prices, int k) {
    Map<TreeSet<Integer>, Integer> houses = new HashMap<>();
    houses.put(new TreeSet<>(), 0);                //@ begin
    for (int play : plays) {
      Map<TreeSet<Integer>, Integer> following = new HashMap<>();
      for (Map.Entry<TreeSet<Integer>, Integer> house : houses.entrySet()) {
        TreeSet<Integer> sets = house.getKey();
        int cost = house.getValue();
        if (sets.contains(play)) {
          following.merge(sets, cost, Math::min);   //@ stay
        } else if (sets.size() < k) {
          TreeSet<Integer> more = new TreeSet<>(sets);
          more.add(play);
          following.merge(more, cost + prices[play], Math::min);   //@ room
        } else {
          for (int out : sets) {
            TreeSet<Integer> rest = new TreeSet<>(sets);
            rest.remove(out);                      //@ swap
            rest.add(play);                        //@ swap
            following.merge(rest, cost + prices[play], Math::min);   //@ swap
          }
        }
      }
      houses = following;
    }
    return Collections.min(houses.values());       //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <map>
#include <set>
#include <vector>
using namespace std;

int lowestPrice(const vector<int>& plays, const vector<int>& prices, int k) {
  map<set<int>, int> houses = {{{}, 0}};           //@ begin
  for (int play : plays) {
    map<set<int>, int> following;
    auto put = [&](const set<int>& sets, int cost) {
      auto [place, isNew] = following.try_emplace(sets, cost);
      if (!isNew && cost < place->second) place->second = cost;
    };
    for (const auto& [sets, cost] : houses) {
      if (sets.count(play)) {
        put(sets, cost);                           //@ stay
      } else if ((int)sets.size() < k) {
        set<int> more = sets;
        more.insert(play);
        put(more, cost + prices[play]);            //@ room
      } else {
        for (int out : sets) {
          set<int> rest = sets;
          rest.erase(out);                         //@ swap
          rest.insert(play);                       //@ swap
          put(rest, cost + prices[play]);          //@ swap
        }
      }
    }
    houses = move(following);
  }
  int best = INT_MAX;
  for (const auto& [_, cost] : houses) if (cost < best) best = cost;
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'places-pick-up-bars',
      name: 'Send the places through the evenings, one by one',
      time: 'O(k · n log n)', space: 'O(n)',
      growth: false,
      cost: 'One search for each of the k − 1 places next to the stage. A search looks at n evenings, with at most four moves from each. With 1,000 evenings and 100 places that is 400,000 moves.',
      idea: [
        'Begin with the price of building every set anew each evening. Only a set that is on the stage two evenings in a row stays for nothing.',
        'If a play comes back later, its set **can** stay until then. That is a bar: it covers the evenings in between and saves the price. One place is taken by the stage, so at most `k − 1` bars may lie over an evening.',
        'Now each of these places goes from the first evening to the last. It moves on by one evening for nothing, or along a bar and saves its price. Send the first place on the way that saves most.',
        'The next ones may also undo: go back along a bar that is taken, and pay its price again. An earlier place then goes on there on its own. Stop when a place saves nothing any more.',
        'For the search use Dijkstra’s algorithm. It needs moves that never cost less than 0, so measure them from `height` to `height`, the lowest price to each evening in the round before.',
      ],
      right: [
        'A set that is thrown away before its next show might as well go at once. So for each bar there is only yes or no. And a choice with at most `k − 1` bars over each evening can always be dealt out: go from left to right, and when a bar begins, one of the places is free.',
        'Each round finds the best choice for one place more. If a better one existed, it would differ from the present one by rings of moves, and one ring would save something. But a way that saves most never leaves such a ring behind. And as each place saves at most as much as the one before, you may stop at the first 0.',
      ],
      use: 'When keeping things costs room and losing them costs different prices: pages in a memory, moulds in a workshop, rented machines.',
      views: { evenings: EVENINGS, bars: BARS },
      *steps({ plays, prices, k }) {
        const n = plays.length, bars = barsOf(plays, prices), goal = n - 1
        const free = plays.flatMap((p, i) => (i && plays[i - 1] === p ? [i] : []))
        let total = sum(plays.map((p, i) => (free.includes(i) ? 0 : prices[p])))
        const kept = bars.map(() => false), idle = Array(n).fill(0), mine = () => bars.flatMap((_, b) => (kept[b] ? [b] : []))
        const cells = (tone = {}) => ({ cells: plays, tone: { good: [...free, ...mine().map((b) => bars[b].to)], ...tone } })
        yield { at: 'total', say: `With a new set for every evening it costs ${total}.${free.length ? ` Only on ${list(free.map((i) => `evening ${i}`))} the set is still on the stage.` : ''}`, vars: { total }, evenings: cells(), bars: strip(bars, { gone: bars.map((_, b) => b) }) }
        if (!bars.length) { yield { at: 'end', say: `No play comes back after a break, so nothing can be saved. The answer is ${total}.`, vars: { total }, evenings: cells(), bars: strip([]) }; return total }
        const ex = bars[0]
        yield { at: ['total', 'bar'], say: `${bars.length === 1 ? 'One set' : `${bars.length} times a set`} could stay until its play comes back. Set ${ex.play} would be in the way ${ex.to - ex.from === 1 ? `on evening ${ex.from}` : `from evening ${ex.from} to ${ex.to - 1}`} and save ${ex.price}.`, vars: { total }, evenings: cells({ now: [ex.from - 1, ex.to] }), bars: strip(bars, { now: [0] }) }
        if (k === 1) yield { at: 'end', say: `But the stage takes the only place. So nothing can stay, and the answer is ${total}.`, vars: { total }, evenings: cells(), bars: strip(bars) }
        for (let place = 1; place < k; place++) {
          const far = Array(n).fill(Infinity), came = Array(n).fill(null)
          far[0] = 0
          for (let again = true; again;) {
            again = false
            const go = (u, t, cost, bar) => { if (far[u] + cost < far[t]) { far[t] = far[u] + cost; came[t] = [u, bar]; again = true } }
            for (let u = 0; u < n; u++) {
              if (u < goal) go(u, u + 1, 0, -1)
              if (u > 0 && idle[u - 1]) go(u, u - 1, 0, -1)
              bars.forEach((b, x) => { if (b.from === u && !kept[x]) go(u, b.to, -b.price, x); if (b.to === u && kept[x]) go(u, b.from, b.price, x) })
            }
          }
          if (far[goal] === 0) { yield { at: ['find', 'enough'], say: `Place ${place} would save nothing any more, so stop here.`, vars: { total }, evenings: cells(), bars: strip(bars, { good: mine() }) }; break }
          const taken = [], back = [], steps = []
          for (let t = goal; t; t = came[t][0]) { const [u, x] = came[t]; if (x >= 0) (u < t ? taken : back).unshift(x); steps.push([u, t, x]) }
          const price = (xs) => xs.map((x) => bars[x].price).join(' + ')
          yield { at: 'find', say: `Place ${place} goes through the evenings. ${back.length ? `It saves most if it takes ${price(taken)} and gives ${price(back)} back: ${-far[goal]}.` : taken.length > 1 ? `It saves most with the bars ${price(taken)}: ${-far[goal]}.` : `The best it can find is one bar, for ${-far[goal]}.`}`, vars: { total }, evenings: cells(), bars: strip(bars, { good: mine().filter((x) => !back.includes(x)), now: taken, bad: back }) }
          for (const [u, t, x] of steps) { if (x >= 0) kept[x] = u < t; else if (u < t) idle[u]++; else idle[t]-- }
          total += far[goal]
          yield { at: 'keep', say: `${back.length ? `The red bar${back.length > 1 ? 's make' : ' makes'} room, and now at most ${place} bars lie over each evening.` : `${taken.length > 1 ? 'These sets stay' : 'This set stays'} in the house.`} The total goes down to ${total}.`, vars: { total }, evenings: cells(), bars: strip(bars, { good: mine() }) }
        }
        if (k > 1) yield { at: 'end', say: `${mine().length ? `The green evenings cost nothing, as the set was still there.` : 'Nothing could be saved.'} The answer is ${total}.`, vars: { total }, evenings: cells(), bars: strip(bars, { good: mine(), gone: bars.flatMap((_, b) => (kept[b] ? [] : [b])) }) }
        return total
      },
      code: {
        python: `
from heapq import heappop, heappush

def lowest_price(plays, prices, k):
    n, total, goal = len(plays), 0, len(plays) - 1
    last, before, after = [-1] * len(prices), [-1] * n, [-1] * n
    for i, play in enumerate(plays):
        earlier, last[play] = last[play], i
        if earlier < 0 or earlier < i - 1:
            total += prices[play]                  #@ total
            if earlier >= 0:
                before[i] = earlier + 1            #@ bar
                after[earlier + 1] = i             #@ bar
    save = [prices[play] for play in plays]
    idle, kept, height = [0] * n, [False] * n, [0] * n
    for t in range(1, n):
        height[t] = height[t - 1]
        if before[t] >= 0:
            height[t] = min(height[t], height[before[t]] - save[t])

    for place in range(1, k):
        far, came, bar = [float("inf")] * n, [-1] * n, [False] * n
        far[0] = 0
        heap = [(0, 0)]
        while heap:
            d, u = heappop(heap)
            if d > far[u]:
                continue
            moves = []
            if u < goal:
                moves.append((u + 1, 0, False))
            if u > 0 and idle[u - 1] > 0:
                moves.append((u - 1, 0, False))
            if after[u] >= 0 and not kept[after[u]]:
                moves.append((after[u], -save[after[u]], True))
            if before[u] >= 0 and kept[u]:
                moves.append((before[u], save[u], True))
            for t, price, by_bar in moves:
                ahead = d + price + height[u] - height[t]
                if ahead < far[t]:
                    far[t], came[t], bar[t] = ahead, u, by_bar   #@ find
                    heappush(heap, (ahead, t))
        for t in range(n):
            height[t] += far[t]
        if height[goal] == 0:
            break                                  #@ enough
        total += height[goal]                      #@ keep
        t = goal
        while t > 0:
            u = came[t]
            if bar[t]:
                kept[max(u, t)] = u < t            #@ keep
            elif u < t:
                idle[u] += 1
            else:
                idle[t] -= 1
            t = u
    return total                                   #@ end
`,
        js: `
function lowestPrice(plays, prices, k) {
  const n = plays.length, goal = n - 1, last = Array(prices.length).fill(-1);
  const before = Array(n).fill(-1), after = Array(n).fill(-1);
  let total = 0;
  plays.forEach((play, i) => {
    const earlier = last[play];
    last[play] = i;
    if (earlier >= 0 && earlier === i - 1) return;
    total += prices[play];                         //@ total
    if (earlier < 0) return;
    before[i] = earlier + 1;                       //@ bar
    after[earlier + 1] = i;                        //@ bar
  });
  const save = plays.map((play) => prices[play]);
  const idle = Array(n).fill(0), kept = Array(n).fill(false), height = Array(n).fill(0);
  for (let t = 1; t < n; t++) {
    height[t] = height[t - 1];
    if (before[t] >= 0) height[t] = Math.min(height[t], height[before[t]] - save[t]);
  }

  for (let place = 1; place < k; place++) {
    const far = Array(n).fill(Infinity), came = Array(n).fill(-1);
    const bar = Array(n).fill(false), done = Array(n).fill(false);
    far[0] = 0;
    for (let round = 0; round < n; round++) {
      let u = -1;
      for (let t = 0; t < n; t++) if (!done[t] && (u < 0 || far[t] < far[u])) u = t;
      done[u] = true;
      const moves = [];
      if (u < goal) moves.push([u + 1, 0, false]);
      if (u > 0 && idle[u - 1] > 0) moves.push([u - 1, 0, false]);
      if (after[u] >= 0 && !kept[after[u]]) moves.push([after[u], -save[after[u]], true]);
      if (before[u] >= 0 && kept[u]) moves.push([before[u], save[u], true]);
      for (const [t, price, byBar] of moves) {
        const ahead = far[u] + price + height[u] - height[t];
        if (ahead >= far[t]) continue;
        far[t] = ahead;                            //@ find
        came[t] = u;                               //@ find
        bar[t] = byBar;                            //@ find
      }
    }
    for (let t = 0; t < n; t++) height[t] += far[t];
    if (height[goal] === 0) break;                 //@ enough
    total += height[goal];                         //@ keep
    for (let t = goal; t > 0; t = came[t]) {
      const u = came[t];
      if (bar[t]) kept[Math.max(u, t)] = u < t;    //@ keep
      else if (u < t) idle[u]++;
      else idle[t]--;
    }
  }
  return total;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int lowestPrice(int[] plays, int[] prices, int k) {
    int n = plays.length, goal = n - 1, total = 0;
    int[] last = new int[prices.length], before = new int[n], after = new int[n];
    Arrays.fill(last, -1);
    Arrays.fill(before, -1);
    Arrays.fill(after, -1);
    for (int i = 0; i < n; i++) {
      int earlier = last[plays[i]];
      last[plays[i]] = i;
      if (earlier >= 0 && earlier == i - 1) continue;
      total += prices[plays[i]];                   //@ total
      if (earlier < 0) continue;
      before[i] = earlier + 1;                     //@ bar
      after[earlier + 1] = i;                      //@ bar
    }
    int[] save = new int[n], idle = new int[n], height = new int[n], far = new int[n];
    int[] came = new int[n];
    boolean[] kept = new boolean[n], bar = new boolean[n];
    for (int t = 0; t < n; t++) save[t] = prices[plays[t]];
    for (int t = 1; t < n; t++) {
      height[t] = height[t - 1];
      if (before[t] >= 0) height[t] = Math.min(height[t], height[before[t]] - save[t]);
    }

    for (int place = 1; place < k; place++) {
      Arrays.fill(far, Integer.MAX_VALUE);
      far[0] = 0;
      PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> x[0] - y[0]);
      heap.add(new int[] {0, 0});
      while (!heap.isEmpty()) {
        int[] top = heap.poll();
        int u = top[1];
        if (top[0] > far[u]) continue;
        List<int[]> moves = new ArrayList<>();
        if (u < goal) moves.add(new int[] {u + 1, 0, 0});
        if (u > 0 && idle[u - 1] > 0) moves.add(new int[] {u - 1, 0, 0});
        if (after[u] >= 0 && !kept[after[u]]) {
          moves.add(new int[] {after[u], -save[after[u]], 1});
        }
        if (before[u] >= 0 && kept[u]) moves.add(new int[] {before[u], save[u], 1});
        for (int[] move : moves) {
          int t = move[0], ahead = far[u] + move[1] + height[u] - height[t];
          if (ahead >= far[t]) continue;
          far[t] = ahead;                          //@ find
          came[t] = u;                             //@ find
          bar[t] = move[2] == 1;                   //@ find
          heap.add(new int[] {ahead, t});
        }
      }
      for (int t = 0; t < n; t++) height[t] += far[t];
      if (height[goal] == 0) break;                //@ enough
      total += height[goal];                       //@ keep
      for (int t = goal; t > 0; t = came[t]) {
        int u = came[t];
        if (bar[t]) kept[Math.max(u, t)] = u < t;   //@ keep
        else if (u < t) idle[u]++;
        else idle[t]--;
      }
    }
    return total;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int lowestPrice(const vector<int>& plays, const vector<int>& prices, int k) {
  int n = plays.size(), goal = n - 1, total = 0;
  vector<int> last(prices.size(), -1), before(n, -1), after(n, -1);
  for (int i = 0; i < n; i++) {
    int earlier = last[plays[i]];
    last[plays[i]] = i;
    if (earlier >= 0 && earlier == i - 1) continue;
    total += prices[plays[i]];                     //@ total
    if (earlier < 0) continue;
    before[i] = earlier + 1;                       //@ bar
    after[earlier + 1] = i;                        //@ bar
  }
  vector<int> save(n), idle(n, 0), height(n, 0);
  vector<char> kept(n, 0);
  for (int t = 0; t < n; t++) save[t] = prices[plays[t]];
  for (int t = 1; t < n; t++) {
    height[t] = height[t - 1];
    if (before[t] >= 0) height[t] = min(height[t], height[before[t]] - save[t]);
  }

  for (int place = 1; place < k; place++) {
    vector<int> far(n, INT_MAX), came(n, -1);
    vector<char> bar(n, 0);
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> heap;
    far[0] = 0;
    heap.push({0, 0});
    while (!heap.empty()) {
      auto [d, u] = heap.top();
      heap.pop();
      if (d > far[u]) continue;
      vector<array<int, 3>> moves;
      if (u < goal) moves.push_back({u + 1, 0, 0});
      if (u > 0 && idle[u - 1] > 0) moves.push_back({u - 1, 0, 0});
      if (after[u] >= 0 && !kept[after[u]]) moves.push_back({after[u], -save[after[u]], 1});
      if (before[u] >= 0 && kept[u]) moves.push_back({before[u], save[u], 1});
      for (auto [t, price, byBar] : moves) {
        int ahead = d + price + height[u] - height[t];
        if (ahead >= far[t]) continue;
        far[t] = ahead;                            //@ find
        came[t] = u;                               //@ find
        bar[t] = byBar;                            //@ find
        heap.push({ahead, t});
      }
    }
    for (int t = 0; t < n; t++) height[t] += far[t];
    if (height[goal] == 0) break;                  //@ enough
    total += height[goal];                         //@ keep
    for (int t = goal; t > 0; t = came[t]) {
      int u = came[t];
      if (bar[t]) kept[max(u, t)] = u < t;         //@ keep
      else if (u < t) idle[u]++;
      else idle[t]--;
    }
  }
  return total;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Throws out what is needed again last', js: throwOut('const next = plays.indexOf(x, i); return next < 0 ? -Infinity : -next;') },
    { name: 'Throws out the set with the lowest price', js: throwOut('return plays.indexOf(x, i) < 0 ? -1 : prices[x];') },
    { name: 'Keeps the sets with the highest price first', js: barsIn(`
  const load = plays.map(() => 0);
  bars.sort((x, y) => y[2] - x[2]);
  for (const [a, b, price] of bars) {
    if (load.slice(a, b).some((many) => many >= k - 1)) continue;
    for (let t = a; t < b; t++) load[t]++;
    total -= price;
  }`) },
    { name: 'Fills one place after the other', js: barsIn(`
  for (let place = 1; place < k; place++) {
    const best = plays.map(() => 0), took = plays.map(() => null), ends = plays.map(() => null);
    for (const bar of bars) if (!bar.gone) ends[bar[1]] = bar;
    for (let t = 1; t < plays.length; t++) {
      best[t] = best[t - 1];
      if (ends[t] && best[ends[t][0]] + ends[t][2] > best[t]) { best[t] = best[ends[t][0]] + ends[t][2]; took[t] = ends[t]; }
    }
    total -= best[plays.length - 1];
    for (let t = plays.length - 1; t > 0;) { if (took[t]) { took[t].gone = true; t = took[t][0]; } else t--; }
  }`) },
    { name: 'Forgets the set on the stage', js: placesWith({ first: 0 }) },
    { name: 'Needs a place from one evening to the next', js: placesWith({ skip: 0 }) },
  ],
  mistakes: [
    { title: 'Throwing out what is needed again last', text: 'For equal prices this old rule is the best one. But if the set that comes back last is a dear one, it is better to lose a cheap one twice. The rule looks at the time only and never at the price.', wrong: 'Throws out what is needed again last', shows: { plays: [1, 0, 2, 1, 0], prices: [8, 2, 3], k: 2 } },
    { title: 'Looking at the price only', text: 'A cheap set that returns tomorrow takes up a place for a moment. A dear one that returns in a month blocks it for a month, and many others would have fitted in there. Neither “keep the dearest” nor “throw out the cheapest” sees that.', wrong: 'Keeps the sets with the highest price first', shows: { plays: [2, 0, 1, 0, 1, 2], prices: [3, 3, 4], k: 2 } },
    { title: 'Never taking anything back', text: 'The best way for one place need not be part of the best ways for two. So a later place must be able to take a bar from an earlier one. Without the moves backwards the first choice stays for ever, and it can be wrong.', wrong: 'Fills one place after the other', shows: { plays: [1, 0, 2, 1, 3, 0, 2, 3], prices: [1, 5, 2, 7], k: 3 } },
    { title: 'Counting the places wrongly', text: 'The set on the stage takes one of the `k` places, so only `k − 1` are left for waiting sets. On the other hand a set that is shown twice in a row does not wait at all. Its bar would cover no evening.', wrong: 'Forgets the set on the stage', shows: { plays: [0, 1, 0], prices: [3, 2], k: 1 } },
  ],
  questions: [
    { q: 'Why is it enough to throw out what comes last when all prices are equal?', a: 'Then only the number of bars counts, not which ones. The set that comes back last has the longest bar ahead, and it is in the way of all others. Exchange any other choice for this one and you never lose a bar.' },
    { q: 'What if the programme is not known in advance?', a: 'Then nobody can always find the best choice. A common rule gives each set a credit as high as its price. If room is needed, all credits go down by the same amount until one is 0, and that set goes. It never pays more than k times the best total.' },
    { q: 'Why are the moves never below 0 when measured by height?', a: 'The height of an evening is the lowest price to get there. No move can lead to a lower price than the lowest, so price plus height before minus height after is at least 0. On the best ways themselves it is exactly 0, and that is why it stays true when they are turned round.' },
    { q: 'Could I use a general program for flows?', a: 'Yes. Make a point for each evening, an arrow to the next one with room for k − 1 at price 0, and an arrow for each bar with room for 1 at minus its price. Then ask for the cheapest flow of k − 1 from the first to the last evening.' },
    { q: 'What if the sets have different sizes?', a: 'Then a place is no longer a place, and the choice becomes as hard as packing a bag in the best way, even for a single evening with many sets. For small houses the table with all contents still works.' },
  ],
  related: ['enough-helpers-in-every-window', 'how-much-flows-through', 'most-ranges-without-overlap', 'store-that-forgets-what-was-used-longest-ago'],
}

// A programme by chance with so many plays and so much room
function programme(r, n, kinds, k) {
  return { plays: r.ints(n, 0, kinds - 1), prices: r.ints(kinds, 1, 1000000), k }
}
// Many cheap plays that come back soon, and dear ones that come back late
function nested(r, n) {
  const dear = Math.max(1, Math.min(150, n >> 3)), cheap = Math.max(2, Math.min(60, n >> 3))
  return { plays: upTo(n).map((i) => (i % 3 ? dear + r.int(0, cheap - 1) : Math.floor(i / 3) % dear)), prices: [...r.ints(dear, 500000, 1000000), ...r.ints(cheap, 200000, 600000)], k: Math.max(2, Math.min(40, n >> 4)) }
}
// The house as it is, and a rule for what goes: the lowest worth
function throwOut(worth) {
  return `
function lowestPrice(plays, prices, k) {
  const house = new Set();
  let total = 0;
  plays.forEach((play, i) => {
    if (house.has(play)) return;
    total += prices[play];
    const worth = (x) => { ${worth} };
    if (house.size === k) house.delete([...house].reduce((a, b) => (worth(b) < worth(a) ? b : a)));
    house.add(play);
  });
  return total;
}
`
}
function barsIn(choose) {
  return `
function lowestPrice(plays, prices, k) {
  const last = new Map(), bars = [];
  let total = 0;
  plays.forEach((play, i) => {
    const earlier = last.get(play);
    last.set(play, i);
    if (earlier === i - 1) return;
    total += prices[play];
    if (earlier !== undefined) bars.push([earlier + 1, i, prices[play]]);
  });${choose}
  return total;
}
`
}
// The best way with one thing changed
function placesWith({ first = 1, skip = 1 }) {
  return `
function lowestPrice(plays, prices, k) {
  const n = plays.length + 1, last = new Map(), bars = [], idle = Array(n).fill(0);
  let total = 0;
  plays.forEach((play, i) => {
    const earlier = last.get(play);
    last.set(play, i);
    if (${skip} && earlier === i - 1) return;
    total += prices[play];
    if (earlier !== undefined) bars.push({ a: earlier + ${skip}, b: i, price: prices[play], kept: false });
  });
  const begin = Array(n).fill(null), end = Array(n).fill(null);
  for (const bar of bars) { begin[bar.a] = bar; end[bar.b] = bar; }
  for (let place = ${first}; place < k; place++) {
    const far = Array(n).fill(Infinity), came = Array(n).fill(null), waits = Array(n).fill(false), line = [0];
    far[0] = 0;
    const go = (u, t, price, bar) => {
      if (far[u] + price >= far[t]) return;
      far[t] = far[u] + price; came[t] = [u, bar];
      if (!waits[t]) { waits[t] = true; line.push(t); }
    };
    for (const u of line) {
      waits[u] = false;
      if (begin[u] && !begin[u].kept) go(u, begin[u].b, -begin[u].price, begin[u]);
      if (end[u] && end[u].kept) go(u, end[u].a, end[u].price, end[u]);
      if (u < n - 1) go(u, u + 1, 0, null);
      if (u > 0 && idle[u - 1] > 0) go(u, u - 1, 0, null);
    }
    if (far[n - 1] === 0) break;
    total += far[n - 1];
    for (let t = n - 1; t > 0; t = came[t][0]) {
      const [u, bar] = came[t];
      if (bar) bar.kept = u < t; else if (u < t) idle[u]++; else idle[t]--;
    }
  }
  return total;
}
`
}
