const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const daysOf = (days) => (days.length ? `${days.length > 1 ? 'days' : 'day'} ${list(days)}` : 'no day')
const DAYS = { type: 'row', label: 'price of each day' }
const RIVER = { type: 'graph', directed: true, label: 'river: boats/room, jumps: price of the day' }
/** The days as points on a bend of the river. A jump cuts the bend short. The last piece is longer, because the last day jumps along it. */
function river(prices, k) {
  const n = prices.length, wide = (1.25 * Math.max(3, n)) / 4.2
  const pos = upTo(n + 1).map((i) => { const turn = Math.PI * (1.17 - (1.34 * (i < n ? i : n + 0.5)) / (n + 0.5)); return [wide * (1 + Math.cos(turn)), wide * (1 - Math.sin(turn))] })
  return (flow, { tone = {}, paths = {}, notes } = {}) => ({
    nodes: upTo(n + 1), pos, tone, paths, ...(notes ? { notes } : {}),
    edges: prices.flatMap((p, d) => [[d, d + 1, `${flow.river[d]}/${flow.room[d]}`], [d, Math.min(d + k, n), p]]),
  })
}

export default {
  rank: 17032,
  title: 'Somebody to water the garden',
  known: ['minimum-cost flow', 'successive shortest paths'],
  also: ['enough helpers in every window', 'at least a and at most b in every window of k', 'min cost flow on a line', 'consecutive ones constraints'],
  level: 'very hard',
  sections: ['sliding-window', 'dp-advanced'],
  parts: { 'advanced-graphs': 'flow-and-cut', 'sliding-window': 'fixed-size', 'dp-advanced': 'bitmask-dp' },
  tags: ['flow', 'shortest path', 'sliding window', 'graph'],
  topics: ['graphs', 'dijkstra-bellman'],
  about: 'Your neighbour waters the garden, for a different price each day. In every k days it must happen often enough, but not too often. What does it cost?',

  task: [
    'You are away for a while, and the garden has to be watered. A neighbour can do it, once a day at most. On day `i`, counted from 0, that costs `prices[i]`.',
    'In **every** `k` days in a row the garden must be watered at least `least` times, or it dries out, and at most `most` times, or the roots rot.',
    'Choose the days and return the lowest total price. Only stretches of `k` days that lie completely within your absence count. There is always a choice that works.',
  ],
  call: {
    name: 'cheapestWatering',
    takes: {
      prices: { type: 'int[]', label: 'Price of each day', min: 1, max: 1000000, least: 1, upTo: 1000, most: 7 },
      k: { type: 'int', label: 'Days in a stretch', min: 1, max: 100, most: 5 },
      least: { type: 'int', label: 'At least', min: 0, max: 50 },
      most: { type: 'int', label: 'At most', min: 1, max: 50 },
    },
    gives: 'int',
    valid({ prices, k, least, most }) {
      if (k > prices.length) return `A stretch of ${k} days does not fit into ${prices.length}.`
      if (most > k) return 'The garden is watered once a day at most, so `most` cannot be above `k`.'
      if (least > most) return '`least` cannot be above `most`.'
    },
  },
  examples: [
    { in: { prices: [1, 9, 5, 8, 2, 6], k: 3, least: 1, most: 2 }, out: 7, why: 'Water on days 2 and 4, for 5 + 2. Every three days in a row contain at least one of them. Day 0 is cheap, but then another day would be needed for the days 1 to 3.' },
    { in: { prices: [5, 1, 2, 7], k: 2, least: 1, most: 1 }, out: 7, why: 'Exactly one of every two neighbouring days, so it is every other day: 5 + 2 or 1 + 7. Days 1 and 2 for 3 would be twice in a row.' },
    { in: { prices: [4, 3, 6], k: 2, least: 0, most: 1 }, out: 0, why: 'It rains often enough. Nobody has to come.' },
  ],
  limits: [
    { is: '1 to 1,000 days', so: 'All choices together are 2 to the power of 1,000. Some hundred passes over all days are no problem.' },
    { is: '`k` from 1 to 100, and never more than the days', so: 'A table with every pattern of the last `k` days would be endless.' },
    { is: '`most` from 1 to 50 and never more than `k`, `least` from 0 to `most`', so: 'Work for each single watering of a stretch is fine: 50 rounds over all days.' },
    { is: 'Prices from 1 to 1,000,000', so: 'The total is a billion at most, so it fits into 32 bits.' },
  ],
  hints: [
    'Compare two neighbouring stretches. They differ by one day that drops out and one that comes in. So what matters is when a day drops out again: exactly `k` days after it has come in.',
    'Imagine a river along the days, and `most` boats on it. Watering on day `d` lifts one boat out, and it is put back at day `d + k`. How many boats are out of the water at any time? And what does it mean if only a few may stay in the river?',
    'So you look for the cheapest way to bring all boats from the first day to the end. Send them one after the other, each on its cheapest way. A later boat may change the way of an earlier one, and then a price is given back.',
  ],
  asks: {
    views: { days: DAYS },
    *steps({ prices }) {
      yield { say: 'Six days with their prices. In every three days in a row the garden needs water once or twice.', days: { cells: prices, span: { 'three days': [0, 2] } } }
      yield { say: 'Day 0 is the cheapest one. But it only helps the first three days. The days 1 to 3 need water too, and there the cheapest is 5.', days: { cells: prices, tone: { good: [0], now: [2] }, span: { 'three days': [1, 3] } } }
      yield { say: 'Day 2 belongs to three stretches at once, and day 4 to the last two. Together they cost 5 + 2 = 7.', days: { cells: prices, tone: { good: [2, 4] }, span: { 'three days': [3, 5] } } }
      yield { say: 'Every stretch has one or two of these days, and nothing else is cheaper. The answer is 7.', days: { cells: prices, tone: { good: [2, 4] } } }
    },
  },
  hidden: [
    { name: 'A single day', in: { prices: [6], k: 1, least: 1, most: 1 }, breaks: 'Code that takes it for granted that there is a second day to compare with.' },
    { name: 'Every day', in: { prices: [3, 8, 2, 5], k: 1, least: 1, most: 1 }, breaks: 'Any choice at all. With stretches of one day nothing is left to choose.', catches: ['Looks only at stretches side by side'] },
    { name: 'The last day is the cheap one', in: { prices: [9, 8, 7, 1], k: 2, least: 1, most: 2 }, breaks: 'Leaving out days whose boat would only come back after the end. Day 3 is needed here.', catches: ['Leaves out the last days'] },
    { name: 'Cheap days side by side', in: { prices: [9, 8, 1, 1, 7, 9], k: 3, least: 1, most: 1 }, breaks: 'Forgetting that too much water does harm too. Two cheap days lie next to each other, but only one of them is allowed.', catches: ['Forgets the upper limit'] },
    { name: 'Nothing for the first days', in: { prices: [9, 9, 2, 9, 9, 3], k: 3, least: 1, most: 2 }, breaks: 'Asking for water before the first stretch is complete. Day 2 is early enough.', catches: ['Asks for water before k days are over'] },
    { name: 'As late as possible is dear', in: { prices: [2, 3, 9, 2, 4, 8], k: 3, least: 1, most: 1 }, breaks: 'Waiting until the last day on which it still works, whatever it costs.', catches: ['Waits as long as possible'] },
    { name: 'The stretch is the whole time', in: { prices: [5, 3, 8, 1, 7], k: 5, least: 3, most: 4 }, breaks: 'Bounds that are off by one. There is only one stretch, so the three cheapest days are enough.', catches: ['Asks for water before k days are over', 'Waits as long as possible'] },
    { name: 'Middle size, by chance', size: 300, make: 'random', breaks: 'A table with all patterns of the last days. For stretches of 75 days there are far too many.', catches: ['table-of-the-last-days', 'Takes the cheapest day whenever one is missing'] },
    { name: 'Largest size, by chance', size: 1000, make: 'random', breaks: 'A table with all patterns of the last days, or a choice stretch by stretch.', catches: ['table-of-the-last-days', 'Takes the cheapest day whenever one is missing', 'Waits as long as possible'] },
    { name: 'Largest size, cheap weeks', size: 1000, make: (r, n) => cheapWeeks(r, n), breaks: 'Forgetting the upper limit. Long cheap weeks tempt you to water every day, and that is too much.', catches: ['table-of-the-last-days', 'Forgets the upper limit'] },
    { name: 'Largest size, an exact number', size: 1000, make: (r, n) => ({ ...season(n), least: season(n).most, prices: r.ints(n, 1, 1000000) }), breaks: 'Choosing stretch by stretch. Exactly 50 of every 100 days means that the first 100 days decide about all the others.', catches: ['table-of-the-last-days', 'Forgets the upper limit'] },
    { name: 'Largest size, every day at the top price', size: 1000, make: (r, n) => ({ prices: Array(n).fill(1000000), k: Math.min(50, n), least: Math.min(50, n), most: Math.min(50, n) }), want: ({ prices }) => 1000000 * prices.length, breaks: 'A start value for “very dear” that is too small. The total is a whole billion.', catches: ['table-of-the-last-days', 'Leaves out the last days'] },
  ],
  random(r, n) {
    if (n) return { ...season(n), prices: r.ints(n, 1, 1000000) }
    const days = r.int(1, 7), k = r.int(1, Math.min(4, days)), most = r.int(1, k)
    return { prices: r.ints(days, 1, 9), k, least: r.int(0, most), most }
  },
  worst: (n) => ({ ...season(n), prices: upTo(n).map((i) => ((i * 7919) % 99991) + 1) }),

  approaches: [
    {
      id: 'table-of-the-last-days',
      name: 'A table with every pattern of the last days',
      time: 'O(n · 2ᵏ)', space: 'O(2ᵏ)',
      growth: false,
      cost: 'For each day there is an entry for every pattern of the last k − 1 days. With k = 10 that is about 500, with k = 30 more than 500 million.',
      idea: [
        'Whether you may water today depends only on the last `k − 1` days. So for every pattern of these days, keep the lowest price so far. `1` stands for a day with water, `0` for one without.',
        'For the next day, put a `0` or a `1` behind each pattern. If that makes `k` days, count the ones: they must lie between `least` and `most`. Then drop the oldest day, and if two patterns have become the same, the cheaper one stays.',
      ],
      right: 'Two choices with the same last days can be continued in the same ways at the same prices. So only the cheaper one matters. Each stretch is checked on its last day, so none is forgotten, and at the end the lowest entry is the answer.',
      use: 'For short stretches, up to about 15 days. Then it is quick and short.',
      views: { days: DAYS, table: { type: 'grid', look: 'table', label: 'last days (1: water) and lowest price' } },
      *steps({ prices, k, least, most }) {
        let table = new Map([['', 0]])
        const draw = () => { const rows = [...table].sort((a, b) => a[1] - b[1]).slice(0, 8); return { rows: rows.length ? rows.map(([p, c]) => [p || '–', c]) : [['–', '–']], top: ['days', 'price'] } }
        yield { at: 'begin', say: 'Before the first day there is one pattern, the empty one, and nothing has been paid.', days: { cells: prices }, table: draw() }
        for (const [day, price] of prices.entries()) {
          const next = new Map()
          let dropped = 0
          for (const [pattern, paid] of table) for (const water of [0, 1]) {
            const days = pattern + water, ones = [...days].filter((c) => c === '1').length
            if (ones > most || (days.length === k && ones < least)) { dropped++; continue }
            const key = days.length === k ? days.slice(1) : days, cost = paid + water * price
            if (cost < (next.get(key) ?? Infinity)) next.set(key, cost)
          }
          table = next
          const full = day >= k - 1
          yield { at: ['check', 'keep'], say: `Day ${day} costs ${price}. ${full ? `Days ${day - k + 1} to ${day} are a whole stretch. ` : ''}${dropped ? `${dropped} ${dropped > 1 ? 'choices have' : 'choice has'} too much or too little water and ${dropped > 1 ? 'are' : 'is'} dropped. ` : ''}${table.size > 1 ? `${table.size} patterns` : 'One pattern'} left.`, vars: { day, price }, days: { cells: prices, tone: { now: [day] }, ...(full ? { span: { stretch: [day - k + 1, day] } } : {}) }, table: draw() }
        }
        const best = Math.min(...table.values())
        yield { at: 'end', say: `The last day is over. The lowest price in the table is ${best}.`, days: { cells: prices }, table: draw() }
        return best
      },
      code: {
        python: `
def cheapest_watering(prices, k, least, most):
    table = {"": 0}                            #@ begin
    for price in prices:
        following = {}
        for pattern, paid in table.items():
            for water in (0, 1):
                days = pattern + str(water)
                ones = days.count("1")
                if ones > most or (len(days) == k and ones < least):   #@ check
                    continue
                if len(days) == k:
                    days = days[1:]
                cost = paid + water * price
                if cost < following.get(days, float("inf")):   #@ keep
                    following[days] = cost
        table = following
    return min(table.values())                 #@ end
`,
        js: `
function cheapestWatering(prices, k, least, most) {
  let table = new Map([['', 0]]);              //@ begin
  for (const price of prices) {
    const following = new Map();
    for (const [pattern, paid] of table) {
      for (const water of [0, 1]) {
        let days = pattern + water;
        const ones = days.split('1').length - 1;
        if (ones > most || (days.length === k && ones < least)) continue;   //@ check
        if (days.length === k) days = days.slice(1);
        const cost = paid + water * price;
        if (cost < (following.get(days) ?? Infinity)) following.set(days, cost);   //@ keep
      }
    }
    table = following;
  }
  let best = Infinity;
  for (const cost of table.values()) best = Math.min(best, cost);
  return best;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int cheapestWatering(int[] prices, int k, int least, int most) {
    Map<String, Integer> table = new HashMap<>();
    table.put("", 0);                          //@ begin
    for (int price : prices) {
      Map<String, Integer> following = new HashMap<>();
      for (Map.Entry<String, Integer> entry : table.entrySet()) {
        for (int water = 0; water <= 1; water++) {
          String days = entry.getKey() + water;
          int ones = (int) days.chars().filter((c) -> c == '1').count();
          if (ones > most || (days.length() == k && ones < least)) continue;   //@ check
          if (days.length() == k) days = days.substring(1);
          following.merge(days, entry.getValue() + water * price, Math::min);   //@ keep
        }
      }
      table = following;
    }
    return Collections.min(table.values());    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int cheapestWatering(const vector<int>& prices, int k, int least, int most) {
  unordered_map<string, int> table = {{"", 0}};   //@ begin
  for (int price : prices) {
    unordered_map<string, int> following;
    for (const auto& [pattern, paid] : table) {
      for (int water = 0; water <= 1; water++) {
        string days = pattern + to_string(water);
        int ones = count(days.begin(), days.end(), '1'), length = days.size();
        if (ones > most || (length == k && ones < least)) continue;   //@ check
        if (length == k) days = days.substr(1);
        int cost = paid + water * price;
        auto [entry, isNew] = following.try_emplace(days, cost);
        if (!isNew) entry->second = min(entry->second, cost);   //@ keep
      }
    }
    table = move(following);
  }
  int best = INT_MAX;
  for (const auto& [_, cost] : table) best = min(best, cost);
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'boats-on-a-river',
      name: 'Send boats down a river, each on its cheapest way',
      time: 'O(b · n log n)', space: 'O(n)',
      growth: false,
      cost: 'b is `most`, the number of boats. Each round brings at least one of them to the end. A round is one search over n + 1 points with 4n arrows, so 50 rounds over 1,000 days are a few million steps.',
      idea: [
        'The days are points on a river, with one more for the end, and `most` boats start at day 0. Watering on day `d` costs `prices[d]`, lifts one boat out and puts it back at day `d + k`, or at the end. In the river everything is free.',
        'Behind each day, as many boats are out of the water as there were waterings in the last `k` days. That is never more than `most`. For **at least** `least`, only `most − least` boats may stay in the river, as soon as `k` days are over.',
        'Send the boats one after the other on the cheapest way that has room. It may go against an arrow: then an earlier boat changes its way, and a price can be given back.',
        'Dijkstra’s algorithm does not allow negative prices. So each point remembers its `height`, the lowest price to get there in the last round. Measured from height to height, no arrow is below 0.',
      ],
      right: [
        'Every choice that is allowed gives a way for the boats: lift one out on each chosen day. In the river there are always between 0 and `most − least` left, so there is room. The other way round, the days on which boats are lifted out are an allowed choice. Both cost the same.',
        'Sending boats on cheapest ways gives the cheapest journey for 1, 2, 3 and more boats. If a journey could still be made cheaper, there would be a circle with a price below 0. But along a cheapest way no such circle can arise, so after the last boat nothing can be saved.',
      ],
      use: 'Whenever in every stretch of a row something may happen so many times at least and so many times at most. The same river works for shifts, for adverts in a programme and for machines that need a rest.',
      views: { days: DAYS, river: RIVER },
      *steps({ prices, k, least, most }) {
        const n = prices.length, draw = river(prices, k), flow = { river: Array(n).fill(0), jump: Array(n).fill(0), room: upTo(n).map((d) => (d < k - 1 ? most : most - least)) }
        const hired = () => upTo(n).filter((d) => flow.jump[d]), land = (d) => Math.min(d + k, n), jumps = () => hired().map((d) => [d, land(d)]), days = (tone = {}) => ({ cells: prices, tone: { good: hired(), ...tone } })
        let total = 0, boats = most
        yield { at: 'river', say: `The days are points on a river, and ${n} is the end. ${most === 1 ? 'One boat starts' : `${most} boats start`} at 0. ${n >= k ? `From day ${k - 1} on there is room for only ${most - least}, so at least ${least} must be out of the water.` : ''}`, vars: { total, boats }, days: days(), river: draw(flow, { tone: { now: [0], good: [n] } }) }
        yield { at: 'jump', say: `Watering on day 0 costs ${prices[0]}. It lifts a boat out and puts it back at ${land(0) === n ? 'the end' : `day ${land(0)}`}, ${k === 1 ? 'one day' : `${k} days`} later. Every day has such a jump.`, vars: { total, boats }, days: days({ now: [0] }), river: draw(flow, { tone: { now: [0], pair: [land(0)] }, paths: { now: [[0, land(0)]] } }) }
        while (boats > 0) {
          // The cheapest way as the code finds it, here with the real prices: kind, day, direction
          const far = Array(n + 1).fill(Infinity), came = Array(n + 1).fill(null)
          far[0] = 0
          for (let again = true; again;) {
            again = false
            const go = (a, b, price, step) => { if (far[a] + price < far[b]) { far[b] = far[a] + price; came[b] = step; again = true } }
            for (let d = 0; d < n; d++) {
              if (flow.river[d] < flow.room[d]) go(d, d + 1, 0, ['river', d, 1])
              if (flow.river[d] > 0) go(d + 1, d, 0, ['river', d, -1])
              if (!flow.jump[d]) go(d, land(d), prices[d], ['jump', d, 1])
              else go(land(d), d, -prices[d], ['jump', d, -1])
            }
          }
          const way = []
          for (let p = n; p; ) { const [kind, d, turn] = came[p]; way.unshift(came[p]); p = turn > 0 ? d : kind === 'river' ? d + 1 : land(d) }
          const ends = ([kind, d]) => [d, kind === 'river' ? d + 1 : land(d)], stops = [0, ...way.map((w) => ends(w)[w[2] > 0 ? 1 : 0])]
          const paths = { now: way.filter((w) => w[2] > 0).map(ends), bad: way.filter((w) => w[2] < 0).map(ends) }, notes = Object.fromEntries(far.map((x, p) => [p, x === Infinity ? '∞' : `${x}`]))
          const back = way.filter((w) => w[2] < 0), paid = way.filter((w) => w[0] === 'jump' && w[2] > 0).map((w) => w[1]), freed = back.filter((w) => w[0] === 'jump').map((w) => w[1])
          yield { at: 'find', say: `The small numbers are the lowest price to get to each point. The cheapest way to the end is ${stops.length > 9 ? 'marked' : stops.join(', ')}, for ${far[n]}.${back.length && !freed.length ? ` From ${ends(back[0])[1]} to ${ends(back[0])[0]} it goes against the river.` : ''}`, vars: { total, boats }, days: days(), river: draw(flow, { tone: { now: [0], good: [n] }, paths, notes }) }
          const amount = Math.min(boats, ...way.map(([kind, d, turn]) => (kind === 'jump' ? 1 : turn > 0 ? flow.room[d] - flow.river[d] : flow.river[d])))
          for (const [kind, d, turn] of way) flow[kind][d] += turn * amount
          boats -= amount
          total += amount * far[n]
          yield { at: 'send', say: `${amount > 1 ? `${amount} boats go` : 'One boat goes'} this way.${paid.length ? ` Water on ${daysOf(paid)}.` : ' Nobody waters anything for that.'}${freed.length ? ` In return ${daysOf(freed)} ${freed.length > 1 ? 'are' : 'is'} given back.` : ''}${back.length && !freed.length ? ' An earlier boat leaves the river here and makes the jump instead.' : ''} ${boats ? `${boats} ${boats > 1 ? 'boats are' : 'boat is'} left.` : 'That was the last one.'}`, vars: { total, boats }, days: days(), river: draw(flow, { tone: { good: [n] }, paths: { good: jumps() } }) }
        }
        yield { at: 'end', say: `All boats are at the end. They were lifted out on ${daysOf(hired())}${hired().length > 1 ? `, for ${hired().map((d) => prices[d]).join(' + ')} = ${total}` : `, for ${total}`}.`, vars: { total }, days: days(), river: draw(flow, { tone: { good: [n] }, paths: { good: jumps() } }) }
        return total
      },
      code: {
        python: `
from heapq import heappop, heappush

def cheapest_watering(prices, k, least, most):
    n = len(prices)
    out = [[] for _ in range(n + 1)]
    to, room, cost = [], [], []                # arrow e ^ 1 is arrow e backwards

    def link(a, b, boats, price):
        for start, end, free, money in ((a, b, boats, price), (b, a, 0, -price)):
            out[start].append(len(to))
            to.append(end)
            room.append(free)
            cost.append(money)

    for day, price in enumerate(prices):
        link(day, day + 1, most if day < k - 1 else most - least, 0)   #@ river
        link(day, min(day + k, n), 1, price)   #@ jump

    total, boats, height = 0, most, [0] * (n + 1)
    while boats > 0:
        far, came = [float("inf")] * (n + 1), [-1] * (n + 1)
        far[0] = 0
        heap = [(0, 0)]
        while heap:
            d, p = heappop(heap)
            if d > far[p]:
                continue
            for e in out[p]:
                q = to[e]
                ahead = d + cost[e] + height[p] - height[q]
                if room[e] > 0 and ahead < far[q]:   #@ find
                    far[q], came[q] = ahead, e   #@ find
                    heappush(heap, (ahead, q))
        for p in range(n + 1):
            height[p] += min(far[p], far[n])

        way, p = [], n
        while p != 0:
            way.append(came[p])
            p = to[came[p] ^ 1]
        amount = min(boats, min(room[e] for e in way))
        boats -= amount                        #@ send
        total += amount * height[n]            #@ send
        for e in way:
            room[e] -= amount                  #@ send
            room[e ^ 1] += amount              #@ send
    return total                               #@ end
`,
        js: `
function cheapestWatering(prices, k, least, most) {
  const n = prices.length, out = Array.from({ length: n + 1 }, () => []);
  const to = [], room = [], cost = [];         // arrow e ^ 1 is arrow e backwards

  function link(a, b, boats, price) {
    out[a].push(to.length);
    out[b].push(to.length + 1);
    to.push(b, a);
    room.push(boats, 0);
    cost.push(price, -price);
  }
  for (let day = 0; day < n; day++) {
    link(day, day + 1, day < k - 1 ? most : most - least, 0);   //@ river
    link(day, Math.min(day + k, n), 1, prices[day]);   //@ jump
  }

  let total = 0, boats = most;
  const height = Array(n + 1).fill(0);
  while (boats > 0) {
    const far = Array(n + 1).fill(Infinity), came = Array(n + 1).fill(-1);
    const done = Array(n + 1).fill(false);
    far[0] = 0;
    for (let round = 0; round <= n; round++) {
      let p = -1;
      for (let x = 0; x <= n; x++) if (!done[x] && (p < 0 || far[x] < far[p])) p = x;
      if (far[p] === Infinity) break;
      done[p] = true;
      for (const e of out[p]) {
        const ahead = far[p] + cost[e] + height[p] - height[to[e]];
        if (room[e] === 0 || ahead >= far[to[e]]) continue;   //@ find
        far[to[e]] = ahead;                    //@ find
        came[to[e]] = e;                       //@ find
      }
    }
    for (let p = 0; p <= n; p++) height[p] += Math.min(far[p], far[n]);

    const way = [];
    for (let p = n; p !== 0; p = to[came[p] ^ 1]) way.push(came[p]);
    const amount = Math.min(boats, ...way.map((e) => room[e]));
    boats -= amount;                           //@ send
    total += amount * height[n];               //@ send
    for (const e of way) {
      room[e] -= amount;                       //@ send
      room[e ^ 1] += amount;                   //@ send
    }
  }
  return total;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> out;
  static int[] to, room, cost;                 // arrow e ^ 1 is arrow e backwards
  static int count;

  static void link(int a, int b, int boats, int price) {
    out.get(a).add(count);
    out.get(b).add(count + 1);
    to[count] = b;
    to[count + 1] = a;
    room[count] = boats;
    cost[count] = price;
    cost[count + 1] = -price;
    count += 2;
  }

  static int cheapestWatering(int[] prices, int k, int least, int most) {
    int n = prices.length, total = 0, boats = most;
    out = new ArrayList<>();
    for (int p = 0; p <= n; p++) out.add(new ArrayList<>());
    to = new int[4 * n];
    room = new int[4 * n];
    cost = new int[4 * n];
    count = 0;
    for (int day = 0; day < n; day++) {
      link(day, day + 1, day < k - 1 ? most : most - least, 0);   //@ river
      link(day, Math.min(day + k, n), 1, prices[day]);   //@ jump
    }

    long[] height = new long[n + 1], far = new long[n + 1];
    int[] came = new int[n + 1];
    while (boats > 0) {
      Arrays.fill(far, Long.MAX_VALUE / 4);
      far[0] = 0;
      PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
      heap.add(new long[] {0, 0});
      while (!heap.isEmpty()) {
        long[] top = heap.poll();
        int p = (int) top[1];
        if (top[0] > far[p]) continue;
        for (int e : out.get(p)) {
          long ahead = far[p] + cost[e] + height[p] - height[to[e]];
          if (room[e] == 0 || ahead >= far[to[e]]) continue;   //@ find
          far[to[e]] = ahead;                  //@ find
          came[to[e]] = e;                     //@ find
          heap.add(new long[] {ahead, to[e]});
        }
      }
      for (int p = 0; p <= n; p++) height[p] += Math.min(far[p], far[n]);

      int amount = boats;
      for (int p = n; p != 0; p = to[came[p] ^ 1]) amount = Math.min(amount, room[came[p]]);
      boats -= amount;                         //@ send
      total += amount * (int) height[n];       //@ send
      for (int p = n; p != 0; p = to[came[p] ^ 1]) {
        room[came[p]] -= amount;               //@ send
        room[came[p] ^ 1] += amount;           //@ send
      }
    }
    return total;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

struct River {
  vector<vector<int>> out;
  vector<int> to, room, cost;                  // arrow e ^ 1 is arrow e backwards

  void link(int a, int b, int boats, int price) {
    out[a].push_back(to.size());
    out[b].push_back(to.size() + 1);
    to.insert(to.end(), {b, a});
    room.insert(room.end(), {boats, 0});
    cost.insert(cost.end(), {price, -price});
  }
};

int cheapestWatering(const vector<int>& prices, int k, int least, int most) {
  int n = prices.size(), total = 0, boats = most;
  River river;
  river.out.resize(n + 1);
  for (int day = 0; day < n; day++) {
    river.link(day, day + 1, day < k - 1 ? most : most - least, 0);   //@ river
    river.link(day, min(day + k, n), 1, prices[day]);   //@ jump
  }
  auto& [out, to, room, cost] = river;

  vector<long long> height(n + 1, 0);
  while (boats > 0) {
    vector<long long> far(n + 1, LLONG_MAX / 4);
    vector<int> came(n + 1, -1);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
    far[0] = 0;
    heap.push({0, 0});
    while (!heap.empty()) {
      auto [d, p] = heap.top();
      heap.pop();
      if (d > far[p]) continue;
      for (int e : out[p]) {
        long long ahead = d + cost[e] + height[p] - height[to[e]];
        if (room[e] == 0 || ahead >= far[to[e]]) continue;   //@ find
        far[to[e]] = ahead;                    //@ find
        came[to[e]] = e;                       //@ find
        heap.push({ahead, to[e]});
      }
    }
    for (int p = 0; p <= n; p++) height[p] += min(far[p], far[n]);

    int amount = boats;
    for (int p = n; p != 0; p = to[came[p] ^ 1]) amount = min(amount, room[came[p]]);
    boats -= amount;                           //@ send
    total += amount * (int)height[n];          //@ send
    for (int p = n; p != 0; p = to[came[p] ^ 1]) {
      room[came[p]] -= amount;                 //@ send
      room[came[p] ^ 1] += amount;             //@ send
    }
  }
  return total;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the cheapest day whenever one is missing', js: `
function cheapestWatering(prices, k, least, most) {
  const wet = prices.map(() => false);
  let total = 0;
  for (let i = 0; i + k <= prices.length; i++) {
    const days = Array.from({ length: k }, (_, j) => i + j);
    const dry = days.filter((d) => !wet[d]).sort((a, b) => prices[a] - prices[b]);
    for (let missing = least - (k - dry.length), j = 0; j < missing; j++) { wet[dry[j]] = true; total += prices[dry[j]]; }
  }
  return total;
}
` },
    { name: 'Waits as long as possible', js: `
function cheapestWatering(prices, k, least, most) {
  const wet = prices.map(() => false);
  let total = 0;
  for (let i = k - 1; i < prices.length; i++) {
    let count = 0;
    for (let d = i - k + 1; d <= i; d++) if (wet[d]) count++;
    for (let d = i; count < least; d--) if (!wet[d]) { wet[d] = true; total += prices[d]; count++; }
  }
  return total;
}
` },
    { name: 'Looks only at stretches side by side', js: `
function cheapestWatering(prices, k, least, most) {
  let total = 0;
  for (let i = 0; i + k <= prices.length; i += Math.max(k, 2)) {
    total += prices.slice(i, i + k).sort((a, b) => a - b).slice(0, least).reduce((a, b) => a + b, 0);
  }
  return total;
}
` },
    { name: 'Forgets the upper limit', js: boatsWith({ boats: 'k', later: 'k - least' }) },
    { name: 'Asks for water before k days are over', js: boatsWith({ early: 'most - least', jumps: 2 }) },
    { name: 'Leaves out the last days', js: boatsWith({ last: 'day + k > n ? 0 : 1' }) },
  ],
  mistakes: [
    { title: 'Deciding stretch by stretch', text: 'Taking the cheapest day of a stretch that still needs one sounds sensible. But a dearer day a little later can serve several stretches at once and save the next one.', wrong: 'Takes the cheapest day whenever one is missing', shows: { prices: [2, 3, 8, 3], k: 2, least: 1, most: 2 } },
    { title: 'Forgetting the upper limit', text: 'With cheap days side by side, the lowest price can mean too much water. The upper limit is in the number of boats: only `most` of them exist, so never more can be out of the river.', wrong: 'Forgets the upper limit', shows: { prices: [8, 1, 1, 8], k: 2, least: 1, most: 1 } },
    { title: 'The lower limit from the first day on', text: 'Before `k` days are over, no stretch is complete, and nothing is asked for. There all boats may stay in the river. The narrow part begins behind day `k − 1`.', wrong: 'Asks for water before k days are over', shows: { prices: [7, 2], k: 2, least: 1, most: 1 } },
    { title: 'Jumps that lead beyond the end', text: 'For the last days, `d + k` lies behind the end. These days can be needed all the same. Let their boats land at the end point.', wrong: 'Leaves out the last days', shows: { prices: [7, 2], k: 2, least: 1, most: 1 } },
  ],
  questions: [
    { q: 'Why is this a flow at all?', a: 'Write the conditions of two neighbouring stretches below each other and subtract. Then one day remains with a plus and one with a minus. In such a system every day stands in two lines, once with each sign, and that is what an arrow between two points does.' },
    { q: 'Can a general program for linear optimisation do it?', a: 'Yes, and it even gives whole numbers by itself, because of this special form. It is only slower, and you need such a program.' },
    { q: 'What if some day is impossible or already fixed?', a: 'For an impossible day leave out its jump. For a fixed one give the jump a price far below 0, and add the same number again at the end. Then it is always used.' },
    { q: 'Why is there no heap in the JavaScript version?', a: 'The language has none of its own. So it looks for the nearest point in a loop, 1,000 points for each of 1,000 points. Fifty times that is 50 million simple steps, which is still quick. For longer rivers write a heap.' },
    { q: 'When is the simple table better?', a: 'For short stretches. With k up to 10 or 12 it is quick, and you can add any rule you like about the last days, also rules that do not fit a river.' },
  ],
  related: ['how-much-flows-through', 'pipes-that-need-a-least-amount', 'shortest-path-with-negative-lengths', 'fastest-way-to-bring-everybody-to-a-shelter'],
}

// The limits for n days: stretches of up to 100 days, half of them with water at most and a quarter at least
function season(n) {
  const k = Math.max(1, Math.min(100, n >> 2)), most = Math.max(1, k >> 1)
  return { k, least: most >> 1, most }
}
// Weeks with low prices and weeks with high ones, each half a stretch and a little more
function cheapWeeks(r, n) {
  const { k, most } = season(n), long = Math.max(1, Math.ceil(k * 0.7))
  return { prices: upTo(n).map((d) => (Math.floor(d / long) % 2 ? r.int(1, 1000) : r.int(500000, 1000000))), k, least: most, most }
}
// The river with one thing changed, for the answers that are wrong
function boatsWith({ boats = 'most', early = boats, later = 'most - least', last = '1', jumps = 1 }) {
  return `
function cheapestWatering(prices, k, least, most) {
  const n = prices.length, out = Array.from({ length: n + 1 }, () => []), to = [], room = [], cost = [];
  const link = (a, b, free, price) => { out[a].push(to.length); out[b].push(to.length + 1); to.push(b, a); room.push(free, 0); cost.push(price, -price); };
  for (let day = 0; day < n; day++) {
    link(day, day + 1, day < k - 1 ? ${early} : ${later}, 0);
    for (let i = 0; i < ${jumps}; i++) link(day, Math.min(day + k, n), ${last}, prices[day]);
  }
  let total = 0, boats = ${boats};
  while (boats > 0) {
    const far = Array(n + 1).fill(Infinity), came = Array(n + 1).fill(-1), waits = Array(n + 1).fill(false), line = [0];
    far[0] = 0;
    for (const p of line) {
      waits[p] = false;
      for (const e of out[p]) if (room[e] > 0 && far[p] + cost[e] < far[to[e]]) {
        far[to[e]] = far[p] + cost[e]; came[to[e]] = e;
        if (!waits[to[e]]) { waits[to[e]] = true; line.push(to[e]); }
      }
    }
    if (far[n] === Infinity) return total;
    let amount = boats;
    for (let p = n; p; p = to[came[p] ^ 1]) amount = Math.min(amount, room[came[p]]);
    for (let p = n; p; p = to[came[p] ^ 1]) { room[came[p]] -= amount; room[came[p] ^ 1] += amount; }
    boats -= amount;
    total += amount * far[n];
  }
  return total;
}
`
}
