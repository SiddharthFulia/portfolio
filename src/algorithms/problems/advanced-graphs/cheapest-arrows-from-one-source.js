const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const rising = (xs) => [...xs].sort((a, b) => a - b)
// The ski area of sample 1: two rings, and the valley station on the left
const AREAS = { '6;0,1,7;3,0,2;2,3,3;5,4,1;0,3,8;1,2,2;3,4,4;1,5,7;3,1,1;4,5,3;2,4,6': [[0, 1], [1.3, 0], [2.5, 0.9], [1.3, 2], [3.7, 2], [4.3, 0.2]] }
const areaOf = (stations, links) => (tone = {}, paths = {}, prices = links.map((l) => l[2])) => {
  const pos = AREAS[[stations, ...links].join(';')]
  return { nodes: upTo(stations), edges: links.map(([a, b], i) => [a, b, prices[i]]), ...(pos ? { pos } : {}), tone, paths }
}
const AREA = { type: 'graph', directed: true, label: 'lifts and slopes with prices, 0 is the valley' }

export default {
  rank: 17027,
  title: 'Cheapest opening of a ski area',
  known: ['minimum arborescence', 'Chu–Liu/Edmonds’ algorithm'],
  also: ['directed minimum spanning tree', 'optimum branching', 'cheapest out-tree from a root'],
  level: 'very hard',
  sections: ['shortest-paths', 'tree-techniques'],
  parts: { 'advanced-graphs': 'build-a-network', 'shortest-paths': 'minimum-spanning-tree', 'tree-techniques': 'parent-lists-and-codes' },
  tags: ['graph', 'spanning tree', 'greedy', 'cycle finding'],
  topics: ['graphs', 'mst', 'trees'],
  about: 'Lifts only go up and slopes only down. Which of them do you open, so that skiers from the valley get to every station for the least money?',

  task: [
    'A ski area has `stations` stations, numbered from 0 to `stations - 1`. Station 0 lies in the valley. An entry `[a, b, price]` of `links` is a lift or a slope **from `a` to `b`**. It cannot be used the other way round, and it costs `price` a day to keep it open. There can be several links between the same two stations.',
    'The season begins slowly, so only as much as needed is to be opened. Skiers start in the valley, and over the open links they must be able to get to **every station**. How they get back is not your concern.',
    'Return the smallest total price of a day, or −1 if some station cannot be reached at all.',
  ],
  call: {
    name: 'cheapestOpening',
    takes: {
      stations: { type: 'int', label: 'Stations', min: 1, max: 500, most: 6 },
      links: { type: 'int[][]', label: 'Links (from, to, price)', min: 0, max: 1000000000, least: 0, upTo: 5000, most: 12 },
    },
    gives: 'long',
    valid({ stations, links }) {
      if (links.some((l) => l.length !== 3)) return 'Each link needs two stations and a price, such as [0, 3, 5].'
      for (const [a, b, price] of links) {
        if (a >= stations || b >= stations) return `There is no station ${Math.max(a, b)}. With ${stations} ${stations === 1 ? 'station' : 'stations'} the last one is ${stations - 1}.`
        if (a === b) return 'A link has to lead to another station.'
        if (price < 1) return 'A link costs at least 1.'
      }
    },
  },
  examples: [
    { in: { stations: 6, links: [[0, 1, 7], [3, 0, 2], [2, 3, 3], [5, 4, 1], [0, 3, 8], [1, 2, 2], [3, 4, 4], [1, 5, 7], [3, 1, 1], [4, 5, 3], [2, 4, 6]] }, out: 18, why: 'Open 0 → 3 for 8, 3 → 1 for 1, 1 → 2 for 2, 3 → 4 for 4 and 4 → 5 for 3. To begin with the cheaper link 0 → 1 would make it 19.' },
    { in: { stations: 4, links: [[0, 2, 3], [2, 1, 6], [1, 2, 1], [1, 0, 2]] }, out: -1, why: 'No link leads to station 3, so nobody gets there.' },
    { in: { stations: 3, links: [[0, 1, 4], [0, 2, 9], [1, 2, 5], [2, 1, 1]] }, out: 9, why: 'Either 0 → 1 and 1 → 2 for 4 + 5. Or 0 → 2 and 2 → 1 for 9 + 1, which is 1 more.' },
  ],
  limits: [
    { is: '1 to 500 stations', so: 'If two links lead to each station, there are already 2 to the power of 499 choices. One round over all links for each station is fine.' },
    { is: '0 to 5,000 links', so: 'So about 2.5 million steps, if each round melts only one small ring.' },
    { is: 'Prices up to 1,000,000,000', so: '499 links can cost 499 billion together, far more than 32 bits hold.' },
  ],
  hints: [
    'Every station but the valley needs exactly one open link that leads to it. So let each one take the cheapest. When is that already the answer, and when not?',
    'If the chosen links form a ring, nobody gets into it. One station of the ring has to take a link from outside instead. What does that cost more than its link in the ring?',
    'Treat the whole ring as one station, and lower the prices of the links into it by what they replace. Then you have the same question again with fewer stations.',
  ],
  asks: {
    views: { area: AREA },
    *steps({ stations, links }) {
      const draw = areaOf(stations, links), cheap = upTo(stations).slice(1).map((x) => links.filter((l) => l[1] === x).reduce((p, l) => (l[2] < p[2] ? l : p)))
      const arrows = (ls) => ls.map(([a, b]) => [a, b])
      yield { say: 'Six stations. Each arrow is a lift or a slope, and its number is the price of a day.', area: draw({ now: [0] }) }
      yield { say: 'The cheapest link to each station costs 10 in all. But from the valley nobody gets anywhere: the arrows run in rings.', area: draw({ now: [0], bad: [1, 2, 3, 4, 5] }, { bad: arrows(cheap) }) }
      yield { say: 'With 0 → 1 as the way in, every station is reached. 7 + 2 + 3 + 4 + 3 = 19.', area: draw({ now: [0] }, { pair: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] }) }
      yield { say: '0 → 3 costs 8, but then 3 → 1 costs only 1. 8 + 1 + 2 + 4 + 3 = 18, and it cannot be done for less.', area: draw({ now: [0], good: [1, 2, 3, 4, 5] }, { good: [[0, 3], [3, 1], [1, 2], [3, 4], [4, 5]] }) }
    },
  },
  hidden: [
    { name: 'Only the valley', in: { stations: 1, links: [] }, breaks: 'Code that takes at least one link for granted. Nothing has to be opened.' },
    { name: 'A ring nobody gets into', in: { stations: 4, links: [[0, 3, 2], [1, 2, 3], [2, 1, 5], [2, 3, 1], [1, 0, 4]] }, breaks: 'Seeing that every station has a link and stopping there. 1 and 2 reach each other, but from the valley nobody reaches them.', catches: ['Skips what nobody can reach', 'Uses the links in both directions'] },
    { name: 'The dearer way in pays off', in: { stations: 4, links: [[0, 1, 5], [0, 2, 6], [2, 1, 1], [1, 3, 2]] }, breaks: 'Growing outwards from the valley, always by the cheapest link. 0 → 1 is taken first and is not needed in the end.', catches: ['Always adds the cheapest link outwards'] },
    { name: 'Short ways, high price', in: { stations: 5, links: [[0, 1, 3], [1, 2, 3], [2, 3, 3], [3, 4, 3], [0, 3, 8], [0, 4, 9], [0, 2, 5]] }, breaks: 'Opening the shortest way to each station. The row 0, 1, 2, 3, 4 costs 12 in all.', catches: ['Opens the shortest ways'] },
    { name: 'One ring, two ways in', in: { stations: 4, links: [[0, 1, 9], [3, 1, 5], [1, 2, 2], [2, 3, 4], [0, 3, 10]] }, breaks: 'Paying for a link into the ring and for the one it replaces. With 0 → 1 the link 3 → 1 is closed again.', catches: ['Does not lower the prices into a ring'] },
    { name: 'A ring within a ring', in: { stations: 5, links: [[0, 1, 6], [1, 2, 5], [2, 1, 1], [2, 3, 4], [3, 2, 1], [3, 4, 7], [4, 3, 1]] }, breaks: 'Melting the rings only once. A melted ring can be part of the next one.', catches: ['Melts rings only once'] },
    { name: 'Rings beside and in each other', in: { stations: 6, links: [[0, 5, 9], [5, 1, 3], [1, 5, 2], [1, 2, 6], [2, 1, 5], [0, 3, 8], [3, 4, 2], [4, 3, 1], [4, 2, 7]] }, breaks: 'Melting the rings only once. Here 1 joins with 5 first, and the two of them join with 2 only afterwards.', catches: ['Melts rings only once'] },
    { name: 'A cheap way down to the valley', in: { stations: 4, links: [[0, 2, 3], [2, 3, 4], [3, 0, 1], [3, 1, 5], [1, 0, 1]] }, breaks: 'Giving the valley a link too. Everybody starts there, so nothing has to lead to it.', catches: ['Gives the valley a link too'] },
    { name: 'Middle size, by chance', size: 60, make: (r, n) => byChance(r, n, 8 * n), breaks: 'Trying every choice. With about 8 links to each of 59 stations there are more of them than atoms in a human body.', catches: ['every-choice', 'Opens the shortest ways', 'Always adds the cheapest link outwards'] },
    { name: 'Largest size, ring after ring', size: 500, make: (r, n) => ringAfterRing(r, n), want: ({ links }) => links.filter(([a, b]) => b === a + 1).reduce((s, l) => s + l[2], 0), breaks: 'Every station is drawn to the one behind it, so 498 rings close one after the other. The prices add up to far more than 32 bits hold.', catches: ['every-choice', 'Melts rings only once', 'Takes the cheapest link to each station'] },
    { name: 'Largest size, by chance', size: 500, make: (r, n) => byChance(r, n, 10 * n), breaks: 'Trying every choice, and everything that goes wrong only where rings of many sizes lie in each other.', catches: ['every-choice', 'Does not lower the prices into a ring'] },
  ],
  random(r, n) {
    if (n) return byChance(r, n, 6 * n)
    const stations = r.int(1, 6), links = []
    for (let i = 1; i < stations; i++) if (!r.chance(0.06)) links.push([r.int(0, i - 1), i, r.int(2, 9)])
    if (stations > 1) for (let k = r.int(0, 7); k > 0; k--) { const a = r.int(0, stations - 1), c = r.int(0, stations - 2), b = c < a ? c : c + 1; if (links.filter((l) => l.slice(0, 2).includes(a) && l.slice(0, 2).includes(b)).length < 2) links.push([a, b, r.int(1, 9)]) }
    return { stations, links: r.shuffle(links) }
  },
  worst: (n) => ({ stations: n, links: upTo(n - 1).flatMap((i) => [[i, i + 1, 5], ...(i ? [[i + 1, i, 1]] : [])]) }),

  approaches: [
    {
      id: 'every-choice',
      name: 'Try every choice of one link for each station',
      time: 'O(dⁿ · n²)', space: 'O(n + m)',
      cost: 'd is the number of links that lead to a station. With 2 links to each of 30 stations there are about a billion choices, and each one has to be checked for rings.',
      idea: [
        'In a cheapest opening exactly one link leads to each station other than the valley. With none it is not reached, and a second one could be closed again.',
        'So go through all choices of one link for each station. A choice is good if you come to the valley when you walk back along the chosen links from any station. Keep the cheapest good one.',
      ],
      right: 'Take a cheapest opening. If two open links led to the same station, one of them would not be on any way that is needed first, and could be closed. So some choice of one link each is the best, and all of them are tried. Walking back from a station can only end in the valley or in a ring, as every other station has a link to go back by.',
      use: 'For up to about ten stations, and to check a faster program.',
      views: { area: { type: 'graph', directed: true, label: 'the chosen links' } },
      *steps({ stations, links }) {
        const draw = areaOf(stations, links), into = upTo(stations).map(() => [])
        for (const [a, b, price] of links) if (b) into[b].push([a, price])
        const lonely = upTo(stations).filter((x) => x && !into[x].length)
        if (lonely.length) { yield { at: 'none', say: `No link leads to ${list(lonely)}, so nobody gets there. Return −1.`, vars: {}, area: draw({ now: [0], bad: lonely }) }; return -1 }
        const many = into.slice(1).reduce((p, l) => p * l.length, 1)
        yield { at: 'into', say: stations === 1 ? 'There is only the valley. So there is one choice: to open nothing.' : `Write down the links to each station. With one link for each there ${many === 1 ? 'is 1 choice' : `are ${many} choices`}.`, vars: {}, area: draw({ now: [0] }) }
        const pick = Array(stations).fill(0)
        let best = -1, kept = [], tries = 0, last = 0
        while (true) {
          const chosen = upTo(stations).slice(1).map((x) => [into[x][pick[x]][0], x]), total = upTo(stations).slice(1).reduce((s, x) => s + into[x][pick[x]][1], 0)
          const ends = (x) => { let y = x; for (let k = 0; k < stations && y; k++) y = into[y][pick[y]][0]; return y }
          const lost = upTo(stations).filter((x) => x && ends(x)), good = !lost.length && (best < 0 || total < best)
          tries++
          if (good || tries === 1) {
            const skipped = tries - last - 1
            last = tries
            if (good) { best = total; kept = chosen }
            yield { at: good ? ['follow', 'best'] : 'follow', say: `${skipped ? `${skipped} more ${skipped === 1 ? 'choice was' : 'choices were'} no better. ` : ''}Choice ${tries} costs ${total}. ${good ? 'Back from every station you come to the valley. The best so far.' : `But back from ${list(lost)} you never come to the valley.`}`, vars: {}, area: draw({ now: [0], [good ? 'good' : 'bad']: good ? upTo(stations).slice(1) : lost }, { [good ? 'good' : 'bad']: chosen }) }
          }
          let x = 1
          while (x < stations && ++pick[x] === into[x].length) pick[x++] = 0
          if (x === stations) break
        }
        yield { at: 'end', say: best < 0 ? `All choices have been tried, and none reaches every station. Return −1.` : `All choices have been tried. The cheapest good one costs ${best}.`, vars: {}, area: draw({ now: [0] }, { good: kept }) }
        return best
      },
      code: {
        python: `
def cheapest_opening(stations, links):
    into = [[] for _ in range(stations)]
    for a, b, price in links:
        if b != 0:
            into[b].append((a, price))            #@ into
    if any(not into[x] for x in range(1, stations)):   #@ none
        return -1
    pick = [0] * stations
    best = -1
    while True:
        total, good = 0, True
        for x in range(1, stations):
            total += into[x][pick[x]][1]
            y = x
            for _ in range(stations):
                if y != 0:
                    y = into[y][pick[y]][0]       #@ follow
            if y != 0:
                good = False
        if good and (best < 0 or total < best):
            best = total                          #@ best
        x = 1
        while x < stations:
            pick[x] += 1
            if pick[x] < len(into[x]):
                break
            pick[x] = 0
            x += 1
        if x >= stations:
            return best                           #@ end
`,
        js: `
function cheapestOpening(stations, links) {
  const into = Array.from({ length: stations }, () => []);
  for (const [a, b, price] of links) {
    if (b !== 0) into[b].push([a, price]);        //@ into
  }
  for (let x = 1; x < stations; x++) {
    if (into[x].length === 0) return -1;          //@ none
  }
  const pick = Array(stations).fill(0);
  let best = -1;
  while (true) {
    let total = 0, good = true;
    for (let x = 1; x < stations; x++) {
      total += into[x][pick[x]][1];
      let y = x;
      for (let k = 0; k < stations && y !== 0; k++) {
        y = into[y][pick[y]][0];                  //@ follow
      }
      if (y !== 0) good = false;
    }
    if (good && (best < 0 || total < best)) best = total;   //@ best
    let x = 1;
    while (x < stations && ++pick[x] === into[x].length) pick[x++] = 0;
    if (x >= stations) return best;               //@ end
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static long cheapestOpening(int stations, int[][] links) {
    List<List<int[]>> into = new ArrayList<>();
    for (int x = 0; x < stations; x++) into.add(new ArrayList<>());
    for (int[] l : links) {
      if (l[1] != 0) into.get(l[1]).add(new int[] {l[0], l[2]});   //@ into
    }
    for (int x = 1; x < stations; x++) {
      if (into.get(x).isEmpty()) return -1;       //@ none
    }
    int[] pick = new int[stations];
    long best = -1;
    while (true) {
      long total = 0;
      boolean good = true;
      for (int x = 1; x < stations; x++) {
        total += into.get(x).get(pick[x])[1];
        int y = x;
        for (int k = 0; k < stations && y != 0; k++) {
          y = into.get(y).get(pick[y])[0];        //@ follow
        }
        if (y != 0) good = false;
      }
      if (good && (best < 0 || total < best)) best = total;   //@ best
      int x = 1;
      while (x < stations && ++pick[x] == into.get(x).size()) pick[x++] = 0;
      if (x >= stations) return best;             //@ end
    }
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

long long cheapestOpening(int stations, const vector<vector<int>>& links) {
  vector<vector<pair<int, int>>> into(stations);
  for (const auto& l : links) {
    if (l[1] != 0) into[l[1]].push_back({l[0], l[2]});   //@ into
  }
  for (int x = 1; x < stations; x++) {
    if (into[x].empty()) return -1;               //@ none
  }
  vector<size_t> pick(stations, 0);
  long long best = -1;
  while (true) {
    long long total = 0;
    bool good = true;
    for (int x = 1; x < stations; x++) {
      total += into[x][pick[x]].second;
      int y = x;
      for (int k = 0; k < stations && y != 0; k++) {
        y = into[y][pick[y]].first;               //@ follow
      }
      if (y != 0) good = false;
    }
    if (good && (best < 0 || total < best)) best = total;   //@ best
    int x = 1;
    while (x < stations && ++pick[x] == into[x].size()) pick[x++] = 0;
    if (x >= stations) return best;               //@ end
  }
}
`,
      },
    },
    {
      id: 'melt-the-rings',
      name: 'Take the cheapest link and melt the rings',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'A round looks at every link twice, and after it there is at least one station less. With 500 stations and 5,000 links that makes 2.5 million steps at worst. Mostly a few rounds are enough.',
      idea: [
        'Each station takes the cheapest link that leads to it. Pay for all of them. If there is no ring, everybody is reached, and that is the answer.',
        'If some stations form a ring, they become **one** station. Somebody in it has to take a link from outside, and his link in the ring is closed again. So a link into the ring costs only what it is dearer than the one it replaces: lower its price by that.',
        'Do the same once more with fewer stations and the new prices. What you pay in all rounds together is the answer.',
      ],
      right: [
        'Lower the prices of all links to a station by the same amount, and every opening gets cheaper by exactly that amount, as just one link to this station is open. So the best opening stays the best. Now each station has a link of price 0, and the amounts paid are a lower bound.',
        'If the links of price 0 form a ring, there is a best opening that enters the ring only once: open the ring at the first station somebody comes to, and use its links of price 0 for all others. That costs nothing and everybody in the ring is still reached. So the ring may be treated as one station.',
      ],
      use: 'Up to some thousand stations. With heaps that are joined when a ring melts, it takes about m · log n steps.',
      views: { area: { type: 'graph', directed: true, label: 'prices of this round, violet: melted' } },
      *steps({ stations, links }) {
        const draw = areaOf(stations, links), group = upTo(stations), prices = links.map((l) => l[2]), rounds = []
        let total = 0
        const members = (g) => upTo(stations).filter((x) => group[x] === g), name = (g) => members(g).join('+')
        const melted = () => upTo(stations).filter((x) => members(group[x]).length > 1)
        const inner = () => links.filter(([a, b]) => group[a] === group[b]).map(([a, b]) => [a, b])
        for (let round = 1; ; round++) {
          const points = rising(new Set(group)).filter((g) => g !== group[0]), choice = new Map()
          links.forEach(([a, b], i) => { if (group[a] !== group[b] && b !== 0 && group[b] !== group[0]) { const g = group[b]; if (!choice.has(g) || prices[i] < prices[choice.get(g)]) choice.set(g, i) } })
          const lonely = points.find((g) => !choice.has(g))
          if (lonely !== undefined) {
            yield { at: 'none', say: `${round > 1 ? `Round ${round}. ` : ''}No link leads to ${members(lonely).length > 1 ? `the ring ${name(lonely)} from outside` : `station ${lonely}`}. So nobody gets there. Return −1.`, vars: {}, area: draw({ now: [0], bad: members(lonely) }, { kept: inner() }, prices) }
            return -1
          }
          const paid = points.map((g) => prices[choice.get(g)]), taken = points.map((g) => choice.get(g)), pairs = taken.map((i) => links[i].slice(0, 2))
          total += paid.reduce((a, b) => a + b, 0)
          if (!points.length) { yield { at: 'end', say: 'There is only the valley, and nothing has to be opened. Return 0.', vars: {}, area: draw({ now: [0] }) }; return 0 }
          yield { at: ['cheapest', 'pay'], say: `Round ${round}. ${points.length > 1 ? 'Each one takes' : 'The last one takes'} the cheapest link that leads to it: ${points.length > 7 ? `${paid.length} links` : paid.join(' + ')}${points.length > 1 ? ` = ${paid.reduce((a, b) => a + b, 0)}` : ''}. Paid so far: ${total}.`, vars: { total }, area: draw({ now: [0], kept: melted() }, { kept: inner(), now: pairs }, prices) }
          const before = new Map(points.map((g) => [g, group[links[choice.get(g)][0]]])), rings = [], seen = new Map()
          for (const g of points) { let y = g; while (y !== group[0] && !seen.has(y)) { seen.set(y, g); y = before.get(y) } if (y !== group[0] && seen.get(y) === g) { const ring = [y]; for (let z = before.get(y); z !== y; z = before.get(z)) ring.push(z); rings.push(ring) } }
          rounds.push({ rings: rings.map((ring) => ring.map((g) => ({ stations: members(g), link: choice.get(g) }))), taken })
          if (!rings.length) {
            let open = rounds.at(-1).taken
            for (const { rings: old } of rounds.slice(0, -1).reverse()) for (const ring of old) for (const p of ring) if (!open.some((i) => p.stations.includes(links[i][1]))) open = [...open, p.link]
            yield { at: 'end', say: rounds.length > 1 ? `No ring is left. Unpack the rings: where somebody comes in, the link of the ring stays closed. Everybody is reached for ${total}.` : `There is no ring. So from the valley everybody is reached, for ${total}.`, vars: { total }, area: draw({ now: [0], good: upTo(stations).slice(1) }, { good: open.map((i) => links[i].slice(0, 2)) }) }
            return total
          }
          const names = rings.map((ring) => rising(ring.flatMap((g) => members(g))))
          yield { at: ['follow', 'ring'], say: `${names.map((n) => list(n)).join(', also ')} ${rings.length > 1 ? 'form rings' : 'form a ring'}. From the valley nobody gets in there.`, vars: { total }, area: draw({ now: [0], bad: names.flat() }, { bad: rings.flat().map((g) => links[choice.get(g)].slice(0, 2)) }, prices) }
          const best = new Map(points.map((g) => [g, prices[choice.get(g)]])), was = [...group], old = [...prices]
          links.forEach(([, b], i) => { if (b !== 0 && best.has(was[b]) && was[links[i][0]] !== was[b]) prices[i] -= best.get(was[b]) })
          for (const ring of rings) { const all = ring.flatMap((g) => members(g)), g = Math.min(...all); for (const x of all) group[x] = g }
          const example = links.findIndex(([a, b], i) => rings.flat().includes(was[b]) && group[a] !== group[b] && b !== 0 && old[i] !== prices[i])
          yield { at: 'melt', say: `Each ring becomes one station.${example < 0 ? ' Lower the prices of all links by what they replace.' : ` A link into it replaces another one and costs only the difference: ${links[example][0]} → ${links[example][1]} now costs ${old[example]} − ${old[example] - prices[example]} = ${prices[example]}.`}`, vars: { total }, area: draw({ now: [0], kept: melted() }, { kept: inner(), ...(example < 0 ? {} : { now: [links[example].slice(0, 2)] }) }, prices) }
        }
      },
      code: {
        python: `
def cheapest_opening(stations, links):
    n, start, total = stations, 0, 0
    arrows = [(a, b, price) for a, b, price in links if b != 0]
    while True:
        best, source = [0] * n, [-1] * n
        for a, b, price in arrows:
            if source[b] < 0 or price < best[b]:
                best[b] = price                   #@ cheapest
                source[b] = a                     #@ cheapest
        for x in range(n):
            if x != start:
                if source[x] < 0:                 #@ none
                    return -1
                total += best[x]                  #@ pay
        group, seen, count = [-1] * n, [-1] * n, 0
        for x in range(n):
            y = x
            while y != start and seen[y] < 0:
                seen[y] = x
                y = source[y]                     #@ follow
            if y != start and seen[y] == x:
                while group[y] < 0:
                    group[y] = count              #@ ring
                    y = source[y]
                count += 1
        if count == 0:
            return total                          #@ end
        for x in range(n):
            if group[x] < 0:
                group[x] = count
                count += 1
        arrows = [(group[a], group[b], price - best[b])   #@ melt
                  for a, b, price in arrows if group[a] != group[b]]
        n, start = count, group[start]
`,
        js: `
function cheapestOpening(stations, links) {
  let n = stations, start = 0, total = 0;
  let arrows = links.filter((l) => l[1] !== 0);
  while (true) {
    const best = Array(n).fill(0), source = Array(n).fill(-1);
    for (const [a, b, price] of arrows) {
      if (source[b] >= 0 && price >= best[b]) continue;
      best[b] = price;                            //@ cheapest
      source[b] = a;                              //@ cheapest
    }
    for (let x = 0; x < n; x++) {
      if (x === start) continue;
      if (source[x] < 0) return -1;               //@ none
      total += best[x];                           //@ pay
    }
    const group = Array(n).fill(-1), seen = Array(n).fill(-1);
    let count = 0;
    for (let x = 0; x < n; x++) {
      let y = x;
      while (y !== start && seen[y] < 0) {
        seen[y] = x;
        y = source[y];                            //@ follow
      }
      if (y === start || seen[y] !== x) continue;
      for (; group[y] < 0; y = source[y]) group[y] = count;   //@ ring
      count++;
    }
    if (count === 0) return total;                //@ end
    for (let x = 0; x < n; x++) if (group[x] < 0) group[x] = count++;
    const next = [];
    for (const [a, b, price] of arrows) {
      if (group[a] !== group[b]) next.push([group[a], group[b], price - best[b]]);   //@ melt
    }
    arrows = next;
    start = group[start];
    n = count;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static long cheapestOpening(int stations, int[][] links) {
    int n = stations, start = 0;
    long total = 0;
    List<long[]> arrows = new ArrayList<>();
    for (int[] l : links) if (l[1] != 0) arrows.add(new long[] {l[0], l[1], l[2]});
    while (true) {
      long[] best = new long[n];
      int[] source = new int[n], group = new int[n], seen = new int[n];
      Arrays.fill(source, -1);
      Arrays.fill(group, -1);
      Arrays.fill(seen, -1);
      for (long[] w : arrows) {
        int b = (int) w[1];
        if (source[b] >= 0 && w[2] >= best[b]) continue;
        best[b] = w[2];                           //@ cheapest
        source[b] = (int) w[0];                   //@ cheapest
      }
      for (int x = 0; x < n; x++) {
        if (x == start) continue;
        if (source[x] < 0) return -1;             //@ none
        total += best[x];                         //@ pay
      }
      int count = 0;
      for (int x = 0; x < n; x++) {
        int y = x;
        while (y != start && seen[y] < 0) {
          seen[y] = x;
          y = source[y];                          //@ follow
        }
        if (y == start || seen[y] != x) continue;
        for (; group[y] < 0; y = source[y]) group[y] = count;   //@ ring
        count++;
      }
      if (count == 0) return total;               //@ end
      for (int x = 0; x < n; x++) if (group[x] < 0) group[x] = count++;
      List<long[]> next = new ArrayList<>();
      for (long[] w : arrows) {
        int a = group[(int) w[0]], b = group[(int) w[1]];
        if (a != b) next.add(new long[] {a, b, w[2] - best[(int) w[1]]});   //@ melt
      }
      arrows = next;
      start = group[start];
      n = count;
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Arrow {
  int a, b;
  long long price;
};

long long cheapestOpening(int stations, const vector<vector<int>>& links) {
  int n = stations, start = 0;
  long long total = 0;
  vector<Arrow> arrows;
  for (const auto& l : links) if (l[1] != 0) arrows.push_back({l[0], l[1], l[2]});
  while (true) {
    vector<long long> best(n, 0);
    vector<int> source(n, -1), group(n, -1), seen(n, -1);
    for (const Arrow& w : arrows) {
      if (source[w.b] >= 0 && w.price >= best[w.b]) continue;
      best[w.b] = w.price;                        //@ cheapest
      source[w.b] = w.a;                          //@ cheapest
    }
    for (int x = 0; x < n; x++) {
      if (x == start) continue;
      if (source[x] < 0) return -1;               //@ none
      total += best[x];                           //@ pay
    }
    int count = 0;
    for (int x = 0; x < n; x++) {
      int y = x;
      while (y != start && seen[y] < 0) {
        seen[y] = x;
        y = source[y];                            //@ follow
      }
      if (y == start || seen[y] != x) continue;
      for (; group[y] < 0; y = source[y]) group[y] = count;   //@ ring
      count++;
    }
    if (count == 0) return total;                 //@ end
    for (int x = 0; x < n; x++) if (group[x] < 0) group[x] = count++;
    vector<Arrow> next;
    for (const Arrow& w : arrows) {
      int a = group[w.a], b = group[w.b];
      if (a != b) next.push_back({a, b, w.price - best[w.b]});   //@ melt
    }
    arrows = next;
    start = group[start];
    n = count;
  }
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the cheapest link to each station', js: meltWith({ rings: 'return total;' }) },
    { name: 'Uses the links in both directions', js: `
function cheapestOpening(stations, links) {
  const top = Array.from({ length: stations }, (_, i) => i);
  const find = (x) => { while (top[x] !== x) { top[x] = top[top[x]]; x = top[x]; } return x; };
  let total = 0, left = stations - 1;
  for (const [a, b, price] of [...links].sort((p, q) => p[2] - q[2])) {
    const x = find(a), y = find(b);
    if (x === y) continue;
    top[x] = y;
    total += price;
    left--;
  }
  return left > 0 ? -1 : total;
}
` },
    { name: 'Always adds the cheapest link outwards', js: `
function cheapestOpening(stations, links) {
  const sorted = [...links].sort((p, q) => p[2] - q[2]), there = new Set([0]);
  let total = 0;
  while (there.size < stations) {
    const next = sorted.find(([a, b]) => there.has(a) && !there.has(b));
    if (!next) return -1;
    there.add(next[1]);
    total += next[2];
  }
  return total;
}
` },
    { name: 'Opens the shortest ways', js: `
function cheapestOpening(stations, links) {
  const far = Array(stations).fill(Infinity), last = Array(stations).fill(0);
  far[0] = 0;
  for (let changed = true; changed;) {
    changed = false;
    for (const [a, b, price] of links) {
      if (far[a] + price >= far[b]) continue;
      far[b] = far[a] + price;
      last[b] = price;
      changed = true;
    }
  }
  return far.includes(Infinity) ? -1 : last.reduce((s, p) => s + p, 0);
}
` },
    { name: 'Does not lower the prices into a ring', js: meltWith({ price: 'price' }) },
    { name: 'Melts rings only once', js: meltWith({ rings: 'if (again) return total; again = true;' }) },
    { name: 'Gives the valley a link too', js: meltWith({ arrows: 'links', valley: 'if (x === start) { total += best[x]; continue; }' }) },
    { name: 'Skips what nobody can reach', js: meltWith({ none: 'if (source[x] < 0) { source[x] = start; continue; }' }) },
  ],
  mistakes: [
    { title: 'Forgetting the rings', text: 'The cheapest link to each station is a good beginning, and often more: what it costs is never too much. But if the chosen links run in a ring, no way from the valley leads into it. Walk back from each station, and you notice it.', wrong: 'Takes the cheapest link to each station', shows: { stations: 3, links: [[0, 2, 6], [1, 2, 2], [2, 1, 3], [0, 1, 8]] } },
    { title: 'Growing from the valley outwards', text: 'For roads that can be used both ways it is right to add the cheapest road that leads to somebody new. With arrows it is not: a dearer arrow can open a cheap way to a station that you have paid for already.', wrong: 'Always adds the cheapest link outwards', shows: { stations: 3, links: [[0, 1, 4], [0, 2, 5], [2, 1, 2]] } },
    { title: 'Paying twice at a ring', text: 'Who enters a ring at station b closes the link of the ring that led to b. So the link from outside must be counted without the price of that one. And it is a different amount at each station of the ring, so the cheapest link from outside need not be the best.', wrong: 'Does not lower the prices into a ring', shows: { stations: 3, links: [[0, 1, 7], [1, 2, 3], [2, 1, 4], [0, 2, 9]] } },
    { title: 'Melting the rings a single time', text: 'After melting, the new prices can make new rings, and a melted ring can be part of them. Go on until a round has no ring. There are at most as many rounds as stations.', wrong: 'Melts rings only once', shows: { stations: 4, links: [[0, 3, 7], [3, 2, 6], [2, 3, 2], [2, 1, 5], [1, 2, 1]] } },
  ],
  questions: [
    { q: 'How do you find the links to open, and not only the price?', a: 'Remember for each round which link every station took, and go through the rounds backwards. A link that leads into a melted ring ends at one of its stations. There it replaces the link of the ring, and all other links of the ring stay open.' },
    { q: 'What if the start is not given?', a: 'Add a new station with a very dear link to each of the others, and start there. The best opening then uses just one of the dear links, and it leads to the best start. Take its price off again in the end.' },
    { q: 'Is it faster than n · m?', a: 'Yes. Keep the links into each station in a heap and join the heaps when a ring melts. Lowering all prices of a heap is one number that you store beside it. That takes about m · log n steps, enough for 100,000 stations.' },
    { q: 'Why can the price of a day not be split fairly by ring?', a: 'Because the price of a link into the ring depends on where it ends. Only the difference to the link it replaces is a fair measure, and that is exactly what the lowered price says.' },
  ],
  related: ['cheapest-network-that-connects-all', 'fewest-arrows-until-all-are-connected', 'strongly-connected-groups', 'shortest-path-in-a-weighted-graph'],
}

// From everybody who can be reached already a link to the next one, and many more by chance
function byChance(r, n, count) {
  const at = [0, ...r.shuffle(upTo(n - 1)).map((x) => x + 1)], links = []
  for (let i = 1; i < n; i++) links.push([at[r.int(Math.max(0, i - 5), i - 1)], at[i], r.int(500000000, 1000000000)])
  while (links.length < count) { const i = r.int(1, n - 1), j = Math.min(n - 1, Math.max(0, i + r.int(-9, 9))); if (i !== j) links.push([at[i], at[j], r.int(1, 1000000000)]) }
  return { stations: n, links: r.shuffle(links).slice(0, 5000) }
}
// Forwards there is only one way, and it is dear. Each station is drawn to the one behind it
function ringAfterRing(r, n) {
  const links = upTo(n - 1).flatMap((i) => [[i, i + 1, i ? r.int(900000000, 1000000000) : 1000000000], ...(i ? [[i + 1, i, r.int(1, 9)]] : [])])
  while (links.length < 10 * n) { const i = r.int(1, n - 2), j = r.int(i + 1, n - 1); links.push([j, i, r.int(10, 1000)]) }
  return { stations: n, links: r.shuffle(links) }
}
// The best way with one thing changed, for the answers that are wrong
function meltWith({ rings = '', price = 'price - best[b]', arrows = 'links.filter((l) => l[1] !== 0)', valley = 'if (x === start) continue;', none = 'if (source[x] < 0) return -1;' }) {
  return `
function cheapestOpening(stations, links) {
  let n = stations, start = 0, total = 0, again = false;
  let arrows = ${arrows};
  while (true) {
    const best = Array(n).fill(0), source = Array(n).fill(-1);
    for (const [a, b, price] of arrows) {
      if (source[b] >= 0 && price >= best[b]) continue;
      best[b] = price;
      source[b] = a;
    }
    for (let x = 0; x < n; x++) {
      ${valley}
      ${none}
      total += best[x];
    }
    const group = Array(n).fill(-1), seen = Array(n).fill(-1);
    let count = 0;
    for (let x = 0; x < n; x++) {
      let y = x;
      while (y !== start && seen[y] < 0) {
        seen[y] = x;
        y = source[y];
      }
      if (y === start || seen[y] !== x) continue;
      for (; group[y] < 0; y = source[y]) group[y] = count;
      count++;
    }
    if (count === 0) return total;
    ${rings}
    for (let x = 0; x < n; x++) if (group[x] < 0) group[x] = count++;
    const next = [];
    for (const [a, b, price] of arrows) if (group[a] !== group[b]) next.push([group[a], group[b], ${price}]);
    arrows = next;
    start = group[start];
    n = count;
  }
}
`
}
