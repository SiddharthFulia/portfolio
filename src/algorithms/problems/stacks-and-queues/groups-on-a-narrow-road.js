const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const cart = (i) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i] ?? String(i)
const short = (hours) => String(Math.round(hours * 100) / 100)
const inHours = (hours) => `${short(hours)} ${hours === 1 ? 'hour' : 'hours'}`
const fromTheFront = (places) => range(0, places.length).sort((a, b) => places[b] - places[a])
const timesOf = ({ market, places, speeds }) => places.map((p, i) => (market - p) / speeds[i])

export default {
  rank: 742,
  title: 'Groups on a narrow road',
  also: ['car fleet', 'count the convoys', 'cars that cannot overtake'],
  level: 'medium',
  tags: ['stack', 'monotonic stack', 'sorting'],
  topics: ['stacks', 'sorting'],
  about: 'Ox carts roll to the market on a road that is too narrow to overtake. In how many groups do they arrive?',

  task: [
    'Ox carts are on their way to the market along a sunken road that is only one cart wide. The market lies at kilometre `market`. Cart `i` is at kilometre `places[i]` now and would do `speeds[i]` kilometres in an hour. No two carts are at the same place.',
    'Nobody can overtake. A cart that catches up with a slower one stays right behind it and from then on goes at its speed. Carts that arrive together are one group, also if they only meet at the very gate of the market. A cart that arrives alone is a group too. Return how many groups arrive.',
  ],
  call: {
    name: 'countGroups',
    takes: {
      market: { type: 'int', label: 'Place of the market', min: 1, max: 1000000 },
      places: { type: 'int[]', label: 'Place of each cart', least: 0, upTo: 50000, most: 7, min: 0, max: 999999 },
      speeds: { type: 'int[]', label: 'Speed of each cart', least: 0, upTo: 50000, most: 7, min: 1, max: 1000000 },
    },
    gives: 'int',
    valid({ market, places, speeds }) {
      if (places.length !== speeds.length) return 'Each cart needs a place and a speed, so both lists must have the same length.'
      if (places.some((p) => p >= market)) return 'Every cart must still be before the market.'
      if (new Set(places).size !== places.length) return 'Two carts cannot be at the same place.'
    },
  },
  examples: [
    { in: { market: 20, places: [5, 16, 10, 2, 14, 0], speeds: [3, 1, 4, 4, 3, 2] }, out: 3, why: 'The carts at 14 and 10 get stuck behind the one at 16. The one at 2 gets stuck behind the one at 5. The one at 0 comes alone.' },
    { in: { market: 9, places: [4, 1], speeds: [2, 2] }, out: 2, why: 'At equal speed the distance between them stays the same.' },
    { in: { market: 12, places: [6, 3], speeds: [2, 3] }, out: 1, why: 'Both need exactly 3 hours. They meet at the gate, and that counts as one group.' },
    { in: { market: 10, places: [6, 4], speeds: [3, 4] }, out: 2, why: 'The front one needs 4/3 hours, the other one 6/4. That is a little longer, so it does not catch up in time.' },
  ],
  limits: [
    { is: '0 to 50,000 carts', so: 'If each is compared with all carts ahead of it, that can be more than a billion comparisons.' },
    { is: 'Market up to kilometre 1,000,000', so: 'To play it hour by hour takes long and is not exact, because carts also meet in the middle of an hour.', met: ({ market }) => market === 1000000 },
    { is: 'Speeds from 1 to 1,000,000', so: 'Hours are seldom whole numbers. Two of them can differ by less than a billionth.', met: ({ speeds }) => speeds.includes(1) || speeds.includes(1000000) },
  ],
  hints: [
    'You do not have to find out where and when two carts meet. When would each one arrive if the road were free?',
    'A cart needs 3 hours on a free road, and one ahead of it needs 5. What must have happened when they arrive?',
    'Look at the carts from the front to the back. What do you have to know about all those ahead to decide about the next one?',
  ],
  asks: {
    views: { road: { type: 'line', label: 'the road, with the market at the end' }, carts: { type: 'grid', look: 'table', label: 'where they are now, and km in an hour' } },
    *steps({ market, places, speeds }) {
      const draw = (say, hour, names, tone = {}, cells = {}) => ({ say, vars: { hour }, road: { from: 0, to: market, points: Object.values(names), at: names, tone }, carts: { rows: [places, speeds], top: places.map((_, i) => cart(i)), left: ['place', 'speed'], tone: cells } })
      const column = (...list) => list.flatMap((c) => [[0, c], [1, c]])
      yield draw('Six ox carts on the way to the market at 20. The table says where each one is and how fast it can go.', 0, { F: 0, D: 2, A: 5, C: 10, E: 14, B: 16 })
      yield draw('After 1 hour E has caught up with B. It cannot overtake, so from now on it goes at the speed of B.', 1, { F: 2, D: 6, A: 8, C: 14, EB: 17 }, { pair: [17] }, { pair: column(1, 4) })
      yield draw('After 2 hours C has caught up with both. On a free road E would be at the market by now, out of reach for C.', 2, { F: 4, D: 10, A: 11, CEB: 18 }, { pair: [18] }, { pair: column(1, 2, 4) })
      yield draw('After 3 hours D has caught up with A. These two are the second group.', 3, { F: 6, DA: 14, CEB: 19 }, { now: [14], pair: [19] }, { now: column(0, 3), pair: column(1, 2, 4) })
      yield draw('After 5 hours two groups are at the market. F is only half way, and nobody is with it.', 5, { F: 10, 'all others': 20 }, { bad: [10], good: [20] }, { bad: column(5) })
      yield draw('A cart alone is a group as well. So the groups are B, E, C, then A, D, and then F. The answer is 3.', 10, { F: 20 }, { good: [20] }, { good: range(0, 6).flatMap((c) => column(c)) })
    },
  },
  cases: [
    { name: 'No carts', in: { market: 5, places: [], speeds: [] } },
    { name: 'One cart', in: { market: 5, places: [2], speeds: [1] } },
    { name: 'All stuck behind the first', in: { market: 10, places: [1, 3, 5, 8], speeds: [9, 8, 7, 1] } },
    { name: 'Nobody catches anybody', in: { market: 10, places: [8, 6, 3, 0], speeds: [4, 3, 2, 1] } },
    { name: 'Stuck behind one who is stuck', in: { market: 12, places: [10, 8, 2], speeds: [1, 4, 8] } },
    { name: 'The slow one starts last', in: { market: 30, places: [0, 10, 20], speeds: [1, 5, 2] } },
    { name: 'One group swallows two others', in: { market: 24, places: [20, 14, 16, 6, 0], speeds: [1, 5, 8, 9, 8] } },
    { name: 'Meet at the gate, three of them', in: { market: 12, places: [0, 8, 6], speeds: [6, 2, 3] } },
    { name: 'Almost at the same time', in: { market: 1000000, places: [1, 2], speeds: [1000000, 999999] } },
    { name: 'The shortest road', in: { market: 1, places: [0], speeds: [1] } },
    { name: 'Both arrive at the same moment', in: { market: 1000000, places: [999999, 0], speeds: [1, 1000000] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 7)) {
    if (n < 10 && r.chance(0.4)) { // whole hours, so that some arrive at the same time
      const speeds = r.shuffle(range(1, 9)).slice(0, n), places = speeds.map((v) => 24 - v * r.int(1, 3)), keep = range(0, n).filter((i) => places.indexOf(places[i]) === i)
      return { market: 24, places: keep.map((i) => places[i]), speeds: keep.map((i) => speeds[i]) }
    }
    const small = n < 10, market = small ? r.int(n + 1, 24) : 1000000
    if (small) return { market, places: r.shuffle(range(0, market)).slice(0, n), speeds: r.ints(n, 1, r.pick([3, 6, 12])) }
    // Nearly equal speeds, so that many groups are left
    const step = Math.floor(market / n), slow = r.int(100, 500)
    return { market, places: r.shuffle(range(0, n)).map((i) => i * step + r.int(0, step - 1)), speeds: r.ints(n, slow, slow + r.int(1, 9)) }
  },
  worst: (n) => ({ market: 1000000, places: range(0, n), speeds: Array(n).fill(1) }),

  approaches: [
    {
      id: 'ask-all-carts-ahead',
      name: 'Compare each cart with all carts ahead',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each cart the whole list is gone through, until a slower one ahead of it is found. If there is none, it is all n carts.',
      idea: [
        'Work out for each cart how many hours it would need **on a free road**: the way that is left, divided by its speed.',
        'A cart that needs longer than everybody ahead of it is held up by nobody. It leads a group. All others get stuck behind somebody. So count the carts that lead.',
      ],
      right: 'If somebody ahead needs as long as I do or longer, I cannot arrive before that cart, so I am right behind it or behind others who are stuck with it. If all ahead need less time, each of them arrives before me, and I never reach one of them on the way.',
      use: 'For a few hundred carts. The order of the list does not matter, so nothing has to be sorted.',
      views: { carts: { type: 'grid', look: 'table', label: 'one column for each cart' } },
      *steps(input) {
        const { places, speeds } = input, n = places.length, hours = timesOf(input), lead = []
        const draw = (at, say, tone = {}, full = true) => ({ at, say, vars: { groups: lead.length }, carts: { rows: [places, speeds, full ? hours.map(short) : hours.map(() => '')], top: places.map((_, i) => cart(i)), left: ['place', 'speed', 'hours'], tone } })
        if (!n) { yield { at: 'end', say: 'There are no carts, so no group arrives.', vars: { groups: 0 }, carts: { rows: [['none']], top: ['cart'] } }; return 0 }
        yield draw('hours', `How long would each cart need on a free road? ${cart(0)} has ${input.market - places[0]} km to go at ${speeds[0]} an hour, that is ${inHours(hours[0])}.`, { now: [[2, 0]] })
        for (let i = 0; i < n; i++) {
          const ahead = range(0, n).filter((j) => places[j] > places[i]), block = ahead.find((j) => hours[j] >= hours[i])
          if (block !== undefined) { yield draw('stuck', `${cart(i)} needs ${inHours(hours[i])}. ${cart(block)} is ahead of it and needs ${hours[block] === hours[i] ? 'just as long' : short(hours[block])}. So ${cart(i)} does not lead a group.`, { now: [[0, i], [1, i], [2, i]], bad: [[0, block], [2, block]], good: lead.map((j) => [2, j]) }); continue }
          lead.push(i)
          yield draw('lead', ahead.length ? `${cart(i)} needs ${inHours(hours[i])}. Ahead of it ${ahead.length === 1 ? `there is only ${cart(ahead[0])}` : `are ${listed(ahead.map(cart))}`}, and nobody needs that long. ${cart(i)} leads a group.` : `Nobody is ahead of ${cart(i)}, so nobody holds it up. It leads a group.`, { now: [[0, i], [1, i], [2, i]], pair: ahead.map((j) => [2, j]), good: lead.filter((j) => j !== i).map((j) => [2, j]) })
        }
        yield draw('end', `${lead.length === 1 ? 'Only one cart leads' : `${lead.length} carts lead`} a group: ${listed(lead.map(cart))}. The answer is ${lead.length}.`, { good: lead.map((j) => [2, j]) })
        return lead.length
      },
      code: {
        python: `
def count_groups(market, places, speeds):
    hours = [(market - p) / s for p, s in zip(places, speeds)]   #@ hours
    groups = 0
    for place, time in zip(places, hours):
        leads = True
        for p, t in zip(places, hours):
            if p > place and t >= time:
                leads = False                      #@ stuck
                break
        if leads:
            groups += 1                            #@ lead
    return groups                                  #@ end
`,
        js: `
function countGroups(market, places, speeds) {
  const n = places.length;
  const hours = places.map((p, i) => (market - p) / speeds[i]);   //@ hours
  let groups = 0;
  for (let i = 0; i < n; i++) {
    const place = places[i], time = hours[i];
    let leads = true;
    for (let j = 0; j < n && leads; j++) {
      if (places[j] > place && hours[j] >= time) leads = false;   //@ stuck
    }
    if (leads) groups++;                           //@ lead
  }
  return groups;                                   //@ end
}
`,
        java: `
class Solution {
  static int countGroups(int market, int[] places, int[] speeds) {
    int n = places.length, groups = 0;
    double[] hours = new double[n];
    for (int i = 0; i < n; i++) {
      hours[i] = (double) (market - places[i]) / speeds[i];   //@ hours
    }
    for (int i = 0; i < n; i++) {
      boolean leads = true;
      for (int j = 0; j < n && leads; j++) {
        if (places[j] > places[i] && hours[j] >= hours[i]) leads = false;   //@ stuck
      }
      if (leads) groups++;                         //@ lead
    }
    return groups;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countGroups(int market, const vector<int>& places, const vector<int>& speeds) {
  int n = places.size(), groups = 0;
  vector<double> hours(n);
  for (int i = 0; i < n; i++) {
    hours[i] = (double)(market - places[i]) / speeds[i];   //@ hours
  }
  for (int i = 0; i < n; i++) {
    bool leads = true;
    for (int j = 0; j < n && leads; j++) {
      if (places[j] > places[i] && hours[j] >= hours[i]) leads = false;   //@ stuck
    }
    if (leads) groups++;                           //@ lead
  }
  return groups;                                   //@ end
}
`,
      },
    },
    {
      id: 'stack-from-the-back',
      name: 'From the back, with a stack of groups',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes the most time. After that each cart goes onto the stack once and leaves it at most once.',
      idea: [
        'Sort the carts by place and begin with the last one. On the stack lie the groups found so far, the one farthest in front on top.',
        'Each cart that comes next is ahead of all of them. If it needs as long as the top group or longer, that group gets stuck behind it. It comes off, and the next one is asked. Then the cart goes on top as the leader of its group.',
      ],
      right: 'Whoever is ahead can only hold up those behind, never the other way round. A group behind that would arrive earlier than the new cart has to pass it on the way, and it cannot. So it joins. If the top group needs longer, all groups below need even longer, and none of them reaches the new cart.',
      use: 'When the carts come from the back to the front, one by one, and you want to know the groups at any time.',
      views: { hours: { type: 'intervals', label: 'hours on a free road, front cart on top' }, groups: { type: 'stack', label: 'leaders of the groups' } },
      *steps(input) {
        const { places } = input, n = places.length, hours = timesOf(input), order = fromTheFront(places), stack = [], out = []
        const at = (i) => order.indexOf(i)
        const draw = (say, mark, tone = {}, look = {}) => ({ at: mark, say, vars: {}, hours: { bars: n ? order.map((i) => [0, hours[i], `${cart(i)}: ${short(hours[i])}`]) : [[0, 1, 'none']], row: range(0, Math.max(n, 1)), tone: { good: stack.map(at), gone: out.map(at), ...tone } }, groups: { cells: stack.map(cart), tone: look } })
        if (!n) { yield draw('There are no carts, so no group arrives.', 'end'); return 0 }
        yield draw(`One bar for each cart, sorted by place. We begin at the bottom, with the last cart, ${cart(order.at(-1))}.`, 'sort')
        for (const i of [...order].reverse()) {
          while (stack.length && hours[stack.at(-1)] <= hours[i]) {
            const x = stack.pop()
            out.push(x)
            yield draw(`${cart(x)} would need ${inHours(hours[x])}, but ${cart(i)} is ahead and needs ${hours[x] === hours[i] ? 'just as long' : short(hours[i])}. So ${cart(x)} gets stuck behind ${cart(i)}.`, 'swallow', { now: [at(i)], bad: [at(x)], gone: out.filter((y) => y !== x).map(at) })
          }
          const top = stack.at(-1)
          stack.push(i)
          yield draw(top === undefined ? `${cart(i)} needs ${inHours(hours[i])}. No other group is left, so it leads ${out.length ? 'all carts up to here' : 'the first one'}.` : `${cart(i)} needs ${inHours(hours[i])}. ${cart(top)} behind it needs longer and does not reach it. So ${cart(i)} goes on top.`, 'group', { now: [at(i)], good: stack.filter((y) => y !== i).map(at) }, { now: [stack.length - 1] })
        }
        yield draw(`All carts are read. ${stack.length === 1 ? 'One leader is' : `${stack.length} leaders are`} on the stack, so the answer is ${stack.length}.`, 'end', {}, { good: range(0, stack.length) })
        return stack.length
      },
      code: {
        python: `
def count_groups(market, places, speeds):
    leaders = []
    for place, speed in sorted(zip(places, speeds)):   #@ sort
        time = (market - place) / speed
        while leaders and leaders[-1] <= time:
            leaders.pop()                          #@ swallow
        leaders.append(time)                       #@ group
    return len(leaders)                            #@ end
`,
        js: `
function countGroups(market, places, speeds) {
  const order = places.map((_, i) => i);
  order.sort((a, b) => places[a] - places[b]);     //@ sort
  const leaders = [];
  for (const i of order) {
    const time = (market - places[i]) / speeds[i];
    while (leaders.at(-1) <= time) {
      leaders.pop();                               //@ swallow
    }
    leaders.push(time);                            //@ group
  }
  return leaders.length;                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countGroups(int market, int[] places, int[] speeds) {
    Integer[] order = new Integer[places.length];
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, (a, b) -> places[a] - places[b]);   //@ sort
    Deque<Double> leaders = new ArrayDeque<>();
    for (int i : order) {
      double time = (double) (market - places[i]) / speeds[i];
      while (!leaders.isEmpty() && leaders.peek() <= time) {
        leaders.pop();                             //@ swallow
      }
      leaders.push(time);                          //@ group
    }
    return leaders.size();                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int countGroups(int market, const vector<int>& places, const vector<int>& speeds) {
  vector<pair<int, int>> carts;
  for (size_t i = 0; i < places.size(); i++) carts.push_back({places[i], speeds[i]});
  sort(carts.begin(), carts.end());                //@ sort
  vector<double> leaders;
  for (auto [place, speed] : carts) {
    double time = (double)(market - place) / speed;
    while (!leaders.empty() && leaders.back() <= time) {
      leaders.pop_back();                          //@ swallow
    }
    leaders.push_back(time);                       //@ group
  }
  return leaders.size();                           //@ end
}
`,
      },
    },
    {
      id: 'one-number-from-the-front',
      name: 'From the front, with a single number',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Again it is the sorting that takes time. The walk itself makes one comparison for each cart and keeps only the last group.',
      idea: [
        'Begin at the front instead. The first cart is held up by nobody. Whoever comes next can only get stuck in **the group right before it**, and that group will not change any more because of carts further back.',
        'So one time is enough, that of the last group. A cart that needs as long or less falls in. A cart that needs longer leads a new group, and its time is now the one that counts.',
        'To compare two times you need no division. `left / speed` is larger than `way / pace` exactly when `left · pace` is larger than `way · speed`. That way everything stays whole numbers.',
      ],
      right: 'Each new group needs longer than the one before it, so the last group has the longest time of all carts so far. If a cart needs longer than that, it reaches nobody. If not, it reaches the last group on the way or at the gate. That is the same question as in the first way, only that one number stands for all carts ahead.',
      use: 'The usual way. It is worth asking from which end to begin: from the back you need a stack, from the front a number will do.',
      views: { hours: { type: 'intervals', label: 'hours on a free road, front cart on top' } },
      *steps(input) {
        const { places } = input, n = places.length, hours = timesOf(input), order = fromTheFront(places), lead = [], out = []
        const draw = (say, mark, tone = {}, last = lead.at(-1)) => ({ at: mark, say, vars: { groups: lead.length }, hours: { bars: n ? order.map((i) => [0, hours[i], `${cart(i)}: ${short(hours[i])}`]) : [[0, 1, 'none']], row: range(0, Math.max(n, 1)), at: last === undefined ? {} : { group: hours[order[last]] }, tone: { good: lead, kept: out, ...tone } } })
        if (!n) { yield draw('There are no carts, so no group arrives.', 'end'); return 0 }
        yield draw('Sort the carts from the front to the back. Each bar shows how long a cart would need on a free road.', 'sort')
        for (let p = 0; p < n; p++) {
          const i = order[p], c = cart(i), t = hours[i], last = lead.at(-1)
          if (last === undefined) { lead.push(p); yield draw(`${c} is at the front and nobody holds it up. It leads the first group and needs ${inHours(t)}.`, 'lead', { now: [p], good: [] }); continue }
          const best = hours[order[last]], near = order[p - 1]
          if (t <= best) {
            const say = t === best ? `${c} needs exactly as long as the group before it, ${inHours(t)}. They meet at the gate, so it belongs to the group.` : p - 1 !== last && t > hours[near] ? `${c} needs ${inHours(t)}, longer than ${cart(near)} alone. But ${cart(near)} is stuck in a group that needs ${short(best)}. So ${c} falls in too.` : `${c} would need ${inHours(t)}, but the group before it needs ${short(best)}. So it catches up and falls in.`
            yield draw(say, 'join', { now: [p] })
            out.push(p)
            continue
          }
          lead.push(p)
          yield draw(`${c} needs ${inHours(t)}, longer than the ${short(best)} of the group before it. It never gets there and leads group ${lead.length}.`, 'lead', { now: [p], good: lead.slice(0, -1) }, last)
        }
        yield draw(`All carts are read. ${lead.length === 1 ? 'There is one group' : `There are ${lead.length} groups`}, led by ${listed(lead.map((p) => cart(order[p])))}.`, 'end')
        return lead.length
      },
      code: {
        python: `
def count_groups(market, places, speeds):
    groups, way, pace = 0, 0, 1
    carts = sorted(zip(places, speeds), reverse=True)   #@ sort
    for place, speed in carts:
        left = market - place
        if left * pace <= way * speed:
            continue                               #@ join
        groups += 1                                #@ lead
        way, pace = left, speed                    #@ lead
    return groups                                  #@ end
`,
        js: `
function countGroups(market, places, speeds) {
  const order = places.map((_, i) => i);
  order.sort((a, b) => places[b] - places[a]);     //@ sort
  let groups = 0, way = 0, pace = 1;
  for (const i of order) {
    const left = market - places[i];
    if (left * pace <= way * speeds[i]) continue;  //@ join
    groups++;                                      //@ lead
    way = left;                                    //@ lead
    pace = speeds[i];                              //@ lead
  }
  return groups;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countGroups(int market, int[] places, int[] speeds) {
    Integer[] order = new Integer[places.length];
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, (a, b) -> places[b] - places[a]);   //@ sort
    int groups = 0;
    long way = 0, pace = 1;
    for (int i : order) {
      long left = market - places[i];
      if (left * pace <= way * speeds[i]) continue;   //@ join
      groups++;                                    //@ lead
      way = left;                                  //@ lead
      pace = speeds[i];                            //@ lead
    }
    return groups;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int countGroups(int market, const vector<int>& places, const vector<int>& speeds) {
  vector<pair<int, int>> carts;
  for (size_t i = 0; i < places.size(); i++) carts.push_back({places[i], speeds[i]});
  sort(carts.rbegin(), carts.rend());              //@ sort
  int groups = 0;
  long long way = 0, pace = 1;
  for (auto [place, speed] : carts) {
    long long left = market - place;
    if (left * pace <= way * speed) continue;      //@ join
    groups++;                                      //@ lead
    way = left;                                    //@ lead
    pace = speed;                                  //@ lead
  }
  return groups;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only with the cart right ahead',
      js: `
function countGroups(market, places, speeds) {
  const carts = places.map((p, i) => [p, (market - p) / speeds[i]]).sort((a, b) => b[0] - a[0]);
  return carts.filter(([, time], i) => i === 0 || time > carts[i - 1][1]).length;
}
`,
    },
    {
      name: 'Compares speeds and not times',
      js: `
function countGroups(market, places, speeds) {
  const carts = places.map((p, i) => [p, speeds[i]]).sort((a, b) => b[0] - a[0]);
  let groups = 0, slowest = Infinity;
  for (const [, speed] of carts) if (speed < slowest) { groups++; slowest = speed; }
  return groups;
}
`,
    },
    {
      name: 'Counts those who meet at the gate as two groups',
      js: `
function countGroups(market, places, speeds) {
  const carts = places.map((p, i) => [p, (market - p) / speeds[i]]).sort((a, b) => b[0] - a[0]);
  let groups = 0, last = 0;
  for (const [, time] of carts) if (time >= last) { groups++; last = time; }
  return groups;
}
`,
    },
    {
      name: 'Rounds the hours down',
      js: `
function countGroups(market, places, speeds) {
  const carts = places.map((p, i) => [p, Math.floor((market - p) / speeds[i])]).sort((a, b) => b[0] - a[0]);
  let groups = 0, last = -1;
  for (const [, time] of carts) if (time > last) { groups++; last = time; }
  return groups;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the cart right ahead', text: 'That cart may be stuck itself and arrive much later than it would alone. What counts is when its group arrives.', wrong: 'Compares only with the cart right ahead', shows: { market: 10, places: [9, 8, 6], speeds: [1, 9, 8] } },
    { title: 'Comparing speeds', text: 'A faster cart does not always catch up. If the slower one is almost at the market, it gets there first. Way and speed only count together.', wrong: 'Compares speeds and not times', shows: { market: 10, places: [9, 0], speeds: [1, 2] } },
    { title: 'Making two groups of those who meet at the gate', text: 'If two carts need exactly the same time, they arrive together. So a new group begins only if a cart needs strictly longer.', wrong: 'Counts those who meet at the gate as two groups', shows: { market: 8, places: [4, 6], speeds: [2, 1] } },
    { title: 'Dividing whole numbers', text: 'In Java and C++ the division of two whole numbers cuts off everything behind the point. Then 4/3 and 6/4 both become 1. Compare products, or divide with decimals.', wrong: 'Rounds the hours down', shows: { market: 7, places: [5, 2], speeds: [2, 4] } },
    { title: 'Forgetting to sort', text: 'The list names the carts in any order. Which one is ahead is told only by the place, so sort by place, and take the speeds along.' },
  ],
  questions: [
    { q: 'Why can I leave out where the carts meet?', a: 'Only the arrival counts. If the one behind would arrive earlier or at the same time on a free road, it must have caught up somewhere, because it cannot pass. Whether that happens after one hour or at the gate makes no difference to the number of groups.' },
    { q: 'Is it wrong to compare the divided times?', a: 'With these limits it works, if you use numbers with double precision. Two different times differ by at least one part in a trillion, and double precision is finer than that. With larger numbers or with single precision two times can look equal. Products of whole numbers are safe in any case.' },
    { q: 'Can it be done without sorting?', a: 'Yes, if there is a list with one field for each kilometre. Write each cart into its field and walk over the fields from the market backwards. That takes as many steps as the road has kilometres, which pays when the road is short and full of carts.' },
    { q: 'How do I find the size of the largest group?', a: 'Count along: a cart that falls in makes the last group larger by one, a cart that leads begins again at one. Keep the largest count. With the stack each leader carries the size of its group, and it takes over the sizes of those it holds up.' },
  ],
  related: ['numbers-that-run-into-each-other', 'next-larger-value-to-the-right', 'numbers-larger-than-all-to-the-right'],
}
