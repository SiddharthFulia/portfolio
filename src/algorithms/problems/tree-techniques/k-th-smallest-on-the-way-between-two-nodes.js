const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const th = (k) => `${k}${k % 100 > 10 && k % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] ?? 'th'}`
const upTo = (v, back, out = []) => { for (; v >= 0; v = back[v]) out.push(v); return out }
// The inns from a up to the meeting point and down to b
function wayOf(back, a, b) {
  const one = [a], two = [b]
  while (one.at(-1) !== two.at(-1)) { const x = one.at(-1), y = two.at(-1); if (x > y) one.push(back[x]); else two.push(back[y]) }
  return { way: [...one, ...two.slice(0, -1).reverse()], meet: one.at(-1) }
}
function valley(back, price) {
  const kids = back.map(() => [])
  back.forEach((p, i) => kids[p]?.push(i))
  return (tone = {}) => ({ cells: range(0, back.length), kids, root: 0, notes: price.map(String), tone })
}
// The tree of counters over the sorted prices: each part has the stretch lo to hi and is cut in the middle
function halves(size) {
  const span = [], kids = []
  const build = (lo, hi) => { const id = span.length; span.push([lo, hi]); kids.push([]); if (hi - lo > 1) { const mid = (lo + hi) >> 1; kids[id].push(build(lo, mid)); kids[id].push(build(mid, hi)) } return id }
  build(0, size)
  return { span, kids }
}
const inns = (r, n, on, most, trips, ends = () => r.int(0, n - 1)) => {
  const back = range(0, n).map((i) => (i ? on(i) : -1)), deep = [0]
  for (let i = 1; i < n; i++) deep[i] = deep[back[i]] + 1
  const jump = back.map((p) => Math.max(p, 0)), ups = [jump]
  while (1 << ups.length < n) { const last = ups.at(-1); ups.push(last.map((p) => last[p])) }
  const meet = (a, b) => {
    if (deep[a] < deep[b]) [a, b] = [b, a]
    for (let j = ups.length - 1; j >= 0; j--) if (deep[a] - deep[b] >= 1 << j) a = ups[j][a]
    if (a === b) return a
    for (let j = ups.length - 1; j >= 0; j--) if (ups[j][a] !== ups[j][b]) { a = ups[j][a]; b = ups[j][b] }
    return back[a]
  }
  return { back, price: range(0, n).map(() => r.int(1, most)), trips: range(0, trips).map(() => { const a = ends(), b = ends(); return [a, b, r.int(1, deep[a] + deep[b] - 2 * deep[meet(a, b)] + 1)] }) }
}
const MAP = { type: 'tree', label: 'below each inn: price of its soup' }

export default {
  rank: 14032,
  title: 'K-th smallest on the way between two nodes',
  known: ['persistent segment tree'],
  also: ['kth smallest on a tree path', 'k-th number on a path', 'count on a tree', 'order statistic on tree path'],
  level: 'very hard',
  sections: ['range-queries', 'search-trees'],
  parts: { 'tree-techniques': 'paths-between-nodes' },
  tags: ['tree', 'segment tree', 'lowest common ancestor', 'binary search', 'coordinate compression'],
  topics: ['trees', 'segment-trees'],
  about: 'Every inn in a valley sells soup at its own price. For many hikes say what the k-th cheapest soup on the way costs.',

  task: [
    'In a valley there are inns, numbered from 0. From every other inn `i` a trail leads back to the inn `back[i]`, which has a smaller number. For inn 0 the list says -1. There are no other trails, so there is only one way between any two inns.',
    'Every inn has soup. At inn `i` it costs `price[i]`.',
    'Each trip `[a, b, k]` in `trips` is a hike from inn `a` to inn `b` on the direct way. Return for each trip the price of the k-th cheapest soup among all inns on it, `a` and `b` included. If several inns have the same price, each of them counts. `k` is never larger than the number of inns on the way, and `a` and `b` may be the same inn.',
  ],
  call: {
    name: 'kthSoups',
    takes: {
      back: { type: 'int[]', label: 'Trail back to inn', min: -1, max: 49999, least: 1, upTo: 50000, most: 8 },
      price: { type: 'int[]', label: 'Price of the soup', min: 1, max: 1000000000, least: 1, upTo: 50000, most: 8 },
      trips: { type: 'int[][]', label: 'Trips: from, to, k', min: 0, max: 50000, least: 1, upTo: 50000, most: 4 },
    },
    gives: 'int[]',
    valid({ back, price, trips }) {
      const n = back.length
      if (back[0] !== -1) return 'Inn 0 has no trail back, so its entry is -1.'
      const odd = back.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `The trail from inn ${odd} has to lead back to an inn with a smaller number, 0 to ${odd - 1}.`
      if (price.length !== n) return `There are ${n} inns, so ${n} prices are needed.`
      if (trips.some((t) => t.length !== 3)) return 'Each trip needs three numbers: from, to and k.'
      if (trips.some(([a, b]) => a >= n || b >= n)) return `Trips: the last inn is number ${n - 1}.`
      if (trips.some((t) => t[2] < 1)) return 'Trips: k is at least 1.'
      if (n > 300) return undefined
      const short = trips.find(([a, b, k]) => wayOf(back, a, b).way.length < k)
      return short ? `On the way from ${short[0]} to ${short[1]} there are fewer than ${short[2]} inns.` : undefined
    },
  },
  examples: [
    { in: { back: [-1, 0, 0, 1, 1, 2, 4, 4], price: [5, 8, 3, 9, 3, 5, 8, 3], trips: [[6, 5, 4], [3, 7, 4], [2, 2, 1]] }, out: [5, 9, 3], why: 'From 6 to 5 you pass 6, 4, 1, 0, 2 and 5 with the prices 8, 3, 8, 5, 3 and 5. In order that is 3, 3, 5, 5, 8, 8, and the fourth is 5. From 3 to 7 the prices are 9, 8, 3 and 3, so the fourth is 9. The last trip is a single inn.' },
    { in: { back: [-1, 0, 1, 2], price: [40, 7, 100, 12], trips: [[3, 0, 3], [1, 3, 3]] }, out: [40, 100], why: 'The whole way costs 7, 12, 40 and 100, so the third is 40. Without inn 0 only 7, 12 and 100 are left, and the third is 100.' },
  ],
  limits: [
    { is: '1 to 50,000 inns, 1 to 50,000 trips', so: 'On one long trail a trip passes about 17,000 inns on average, in the worst case 50,000. Collecting and sorting them for each trip takes minutes.' },
    { is: '1 to 1,000,000,000 for a price', so: 'A counter for each possible price is out of the question. But there are at most 50,000 different ones.' },
  ],
  hints: [
    'For a trip one number would help: how many soups on the way cost at most x? How do you find the answer with it?',
    'Count only ways that begin at inn 0. If you know this for the way to `a` and for the way to `b`, which inns have been counted that do not belong to the trip, and how often?',
    'Keep a tree of counters over the sorted prices for each inn. It differs from that of the inn before it at one price only. What does that mean for the memory, and how can you go down in four such trees at the same time?',
  ],
  asks: {
    views: { map: MAP, soups: { type: 'row', label: 'prices on the way, cheapest first' } },
    *steps({ back, price, trips }) {
      const map = valley(back, price), [[a, b, k], [c, d, m]] = trips, one = wayOf(back, a, b).way, two = wayOf(back, c, d).way
      const sorted = (way) => way.map((v) => price[v]).sort((x, y) => x - y)
      yield { say: 'Eight inns. Below each one stands the price of its soup.', map: map(), soups: { cells: [] } }
      yield { say: `First trip: from ${a} to ${b}. You pass six inns, both ends included.`, map: map({ now: [a, b], pair: one.slice(1, -1) }), soups: { cells: [] } }
      yield { say: `In order the prices are ${sorted(one).join(', ')}. With k = ${k} the answer is ${sorted(one)[k - 1]}.`, map: map({ now: [a, b], pair: one.slice(1, -1) }), soups: { cells: sorted(one), tone: { good: [k - 1] } } }
      yield { say: 'The price 3 is there twice, and both count. Whoever takes only different prices has no fourth one.', map: map({ bad: one.filter((v) => price[v] === 3) }), soups: { cells: sorted(one), tone: { bad: [0, 1] } } }
      yield { say: `Second trip: from ${c} to ${d}. Inn 0 is not on the way, you turn at inn 1. The ${th(m)} is ${sorted(two)[m - 1]}.`, map: map({ now: [c, d], pair: two.slice(1, -1), gone: [0] }), soups: { cells: sorted(two), tone: { good: [m - 1] } } }
      yield { say: 'Third trip: from 2 to 2. One inn, one price. Return 5, 9 and 3.', map: map({ now: [2] }), soups: { cells: [price[2]], tone: { good: [0] } } }
    },
  },
  hidden: [
    { name: 'A single inn', in: { back: [-1], price: [1000000000], trips: [[0, 0, 1]] }, breaks: 'Leaving out the inn where both ends meet. There is no other one.', catches: ['Leaves out the inn where the ways meet'] },
    { name: 'The turn is in the middle', in: { back: [-1, 0, 0], price: [2, 7, 4], trips: [[1, 2, 2], [2, 1, 3]] }, breaks: 'Counting the inn where the two halves meet once for each half. Then 2 is there twice, and the second is 2.', catches: ['Counts the inn where the ways meet twice', 'Takes the k-th most expensive one'] },
    { name: 'The same price everywhere', in: { back: [-1, 0, 0, 1], price: [6, 6, 6, 6], trips: [[3, 2, 4], [3, 2, 1], [0, 3, 3]] }, breaks: 'Sorting only the different prices. Here there is just one of them, but four soups.', catches: ['Counts equal prices only once'] },
    { name: 'Far away from inn 0', in: { back: [-1, 0, 1, 1], price: [1, 20, 30, 10], trips: [[2, 3, 1]] }, breaks: 'Counting everything between the two inns and inn 0. The cheapest soup is there, but nobody passes it.', catches: ['Counts all the way to inn 0'] },
    { name: 'Nine and a hundred', in: { back: [-1, 0, 1], price: [100, 9, 25], trips: [[0, 2, 1], [2, 0, 3]] }, breaks: 'Sorting the prices as texts. Then 100 comes first and 9 last.', catches: ['Sorts the prices as texts'] },
    { name: 'Straight down', in: { back: [-1, 0, 1, 2, 3], price: [5, 1, 4, 2, 3], trips: [[1, 4, 1], [1, 4, 4], [4, 1, 2]] }, breaks: 'A trip whose upper end is the turning point itself. It belongs to the way, and exactly once.', catches: ['Counts the inn where the ways meet twice', 'Leaves out the inn where the ways meet'] },
    { name: 'A thousand by chance', size: 1000, make: (r, n) => inns(r, n, (i) => r.int(Math.max(0, i - 4), i - 1), 1e9, n), breaks: 'Every slip at the turning point, on a thousand ways of all lengths.', catches: ['Counts the inn where the ways meet twice', 'Leaves out the inn where the ways meet', 'Counts all the way to inn 0'] },
    { name: 'Largest size, one long trail', size: 50000, make: (r, n) => inns(r, n, (i) => i - 1, 1e9, n, () => (r.chance(0.5) ? r.int(0, n >> 4) : r.int(n - (n >> 4) - 1, n - 1))), breaks: 'Collecting the prices of each trip and sorting them. Half of the trips pass more than 40,000 inns.', catches: ['collect-and-sort'] },
    { name: 'Largest size, two long arms', size: 50000, make: (r, n) => inns(r, n, (i) => Math.max(0, i - 2), 1e9, n, () => r.int(n - (n >> 3) - 1, n - 1)), breaks: 'Sorting each way. Half of them go up one arm to inn 0 and down the other one, past more than 40,000 inns.', catches: ['collect-and-sort'] },
    { name: 'Largest size, few prices', size: 50000, make: (r, n) => inns(r, n, (i) => i - 1, 3, n, () => (r.chance(0.5) ? r.int(0, n >> 4) : r.int(n - (n >> 4) - 1, n - 1))), breaks: 'Sorting each way anew. That the prices are only 1, 2 and 3 does not make the 40,000 inns on it fewer.', catches: ['collect-and-sort'] },
    { name: 'Largest size, by chance', size: 50000, make: (r, n) => inns(r, n, (i) => r.int(0, i - 1), 1e9, n), breaks: 'A way to the meeting point that only works when one end lies above the other.' },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5)
    return inns(r, n, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1), r.pick([4, 9, 120]), r.int(1, 4))
  },
  worst: (n) => ({ back: range(-1, n - 1), price: range(0, n).map((i) => ((i * 7919) % 100003) + 1), trips: range(0, n).map((i) => [0, n - 1, (i % n) + 1]) }),

  approaches: [
    {
      id: 'collect-and-sort',
      name: 'Collect the prices of each way and sort them',
      time: 'O(q · h log h)', space: 'O(n)', growth: false,
      cost: 'q is the number of trips and h the number of inns on the longest way. On a flat map h is small and this is quick. On one long trail h is 50,000, and 50,000 trips would have to sort up to 2.5 billion prices.',
      idea: [
        'Put one finger on `a` and one on `b`. Each inn has a smaller number than those behind it, so the finger on the larger number can never stand above the other one. Move that finger one trail back, and go on until both stand on the same inn.',
        'Every inn a finger leaves belongs to the way, and so does the last one, once. Sort the prices and take the k-th.',
      ],
      right: 'The inn with the larger number does not lie on the way from the other one back to inn 0, because the numbers only get smaller there. So it lies before the turning point and can be left. That way no finger ever moves past the meeting point.',
      use: 'For a handful of trips, or when the map is flat. And to check the other way.',
      views: { map: MAP, soups: { type: 'row', label: 'prices found on the way' }, answers: { type: 'row', label: 'answers' } },
      *steps({ back, price, trips }) {
        const map = valley(back, price), answers = []
        for (const [a, b, k] of trips) {
          let x = a, y = b
          const soups = [], seen = []
          yield { at: 'begin', say: `Trip from ${a} to ${b}, k = ${k}. One finger on each end.`, vars: { a, b, k }, map: map({ now: [a, b] }), soups: { cells: [] }, answers: { cells: [...answers] } }
          while (x !== y) {
            const one = x > y, v = one ? x : y
            soups.push(price[v]); seen.push(v)
            if (one) x = back[x]; else y = back[y]
            yield { at: one ? 'one' : 'two', say: `${v} is the larger number, so it cannot lie above ${one ? y : x}. Note its price ${price[v]} and go back to ${one ? x : y}.`, vars: { a: x, b: y, k }, map: map({ now: [x, y], pair: [...seen] }), soups: { cells: [...soups], tone: { now: [soups.length - 1] } } }
          }
          soups.push(price[x]); soups.sort((p, q) => p - q); answers.push(soups[k - 1])
          yield { at: 'answer', say: `Both fingers are at ${x}. Its price ${price[x]} counts once. Sorted, the ${th(k)} is ${soups[k - 1]}.`, vars: { a: x, b: y, k }, map: map({ good: [x], pair: seen }), soups: { cells: [...soups], tone: { good: [k - 1] } }, answers: { cells: [...answers] } }
        }
        yield { at: 'end', say: 'All trips are done.', vars: {}, map: map(), soups: { cells: [] }, answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def kth_soups(back, price, trips):
    answers = []
    for a, b, k in trips:
        soups = []                                #@ begin
        while a != b:
            if a > b:
                soups.append(price[a])            #@ one
                a = back[a]                       #@ one
            else:
                soups.append(price[b])            #@ two
                b = back[b]                       #@ two
        soups.append(price[a])
        soups.sort()
        answers.append(soups[k - 1])              #@ answer
    return answers                                #@ end
`,
        js: `
function kthSoups(back, price, trips) {
  const answers = [];
  for (let [a, b, k] of trips) {
    const soups = [];                             //@ begin
    while (a !== b) {
      if (a > b) {
        soups.push(price[a]);                     //@ one
        a = back[a];                              //@ one
      } else {
        soups.push(price[b]);                     //@ two
        b = back[b];                              //@ two
      }
    }
    soups.push(price[a]);
    soups.sort((x, y) => x - y);
    answers.push(soups[k - 1]);                   //@ answer
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] kthSoups(int[] back, int[] price, int[][] trips) {
    int[] answers = new int[trips.length], soups = new int[back.length];
    for (int i = 0; i < trips.length; i++) {
      int a = trips[i][0], b = trips[i][1], k = trips[i][2];
      int size = 0;                               //@ begin
      while (a != b) {
        if (a > b) {
          soups[size++] = price[a];               //@ one
          a = back[a];                            //@ one
        } else {
          soups[size++] = price[b];               //@ two
          b = back[b];                            //@ two
        }
      }
      soups[size++] = price[a];
      Arrays.sort(soups, 0, size);
      answers[i] = soups[k - 1];                  //@ answer
    }
    return answers;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> kthSoups(const vector<int>& back, const vector<int>& price,
                     const vector<vector<int>>& trips) {
  vector<int> answers;
  for (const vector<int>& t : trips) {
    int a = t[0], b = t[1], k = t[2];
    vector<int> soups;                            //@ begin
    while (a != b) {
      if (a > b) {
        soups.push_back(price[a]);                //@ one
        a = back[a];                              //@ one
      } else {
        soups.push_back(price[b]);                //@ two
        b = back[b];                              //@ two
      }
    }
    soups.push_back(price[a]);
    sort(soups.begin(), soups.end());
    answers.push_back(soups[k - 1]);              //@ answer
  }
  return answers;                                 //@ end
}
`,
      },
    },
    {
      id: 'four-trees-of-counters',
      name: 'Go down in four trees of counters at once',
      time: 'O((n + q) log n)', space: 'O(n log n)',
      cost: 'For each inn up to 17 counters are new, all others are shared with the inn before it. A trip goes down 16 levels and reads four counters on each. For 50,000 inns and trips that is about 4 million steps.',
      idea: [
        'Imagine that each inn keeps a tree of counters for the way from inn 0 to it. The root says how many soups there are, its left child how many of them cost less than the middle price, and so on down to single prices. An inn differs from the one before it by one soup. So only the counters on one way down are new, and the rest is borrowed.',
        'Now a trip from `a` to `b` that turns at `m`. Add the counters of `a` and `b`. All inns from 0 down to `m` are in both. They have to go, only `m` itself should stay once. So take away those of `m` and those of the inn before `m`.',
        'This sum is right for every single counter. So go down in all four trees at once. If at least k soups are in the left half, the answer is there. Otherwise take their number off k and go right.',
      ],
      right: 'An inn on the way is counted in exactly one of the trees of `a` and `b`, and never taken away. An inn before `m` is in all four, twice with plus and twice with minus. `m` is in both plus trees and in one of the others, so it counts once. Everything else is in none. So each counter shows how many soups of its prices lie on the way, and the walk down keeps to the half with the k-th one.',
      use: 'For counting and for the k-th value on ways in a tree or in stretches of a row, when nothing changes in between. If a price changes, all inns behind it need new counters.',
      views: { map: MAP, counters: { type: 'tree', label: 'counters, below: for which prices' }, answers: { type: 'row', label: 'answers' } },
      *steps({ back, price, trips }) {
        const sorted = [...new Set(price)].sort((x, y) => x - y), { span, kids } = halves(sorted.length), map = valley(back, price), answers = [], n = back.length
        const count = (v, [lo, hi]) => upTo(v, back).filter((u) => price[u] >= sorted[lo] && price[u] <= sorted[hi - 1]).length
        const named = span.map(([lo, hi]) => (hi - lo > 1 ? `${sorted[lo]}-${sorted[hi - 1]}` : `${sorted[lo]}`))
        const counters = (cells, tone = {}) => ({ cells, kids, root: 0, notes: named, tone })
        const path = (x) => range(0, span.length).filter((i) => x >= sorted[span[i][0]] && x <= sorted[span[i][1] - 1])
        yield { at: 'begin', say: `The different prices in order: ${sorted.join(', ')}. Each counter below stands for a stretch of them. At first all are 0.`, vars: {}, map: map(), counters: counters(span.map(() => 0)), answers: { cells: [] } }
        for (let v = 0; v < n; v++) {
          const fresh = path(price[v])
          if (v > 2 && v < n - 1) continue
          yield { at: 'fresh', say: v > 3 ? `The others follow in the same way. The last is inn ${v}: for its soup it writes ${fresh.length} new counters, all others it borrows from inn ${back[v]}.` : `Inn ${v}: the soup for ${price[v]} adds 1 to ${fresh.length === 1 ? 'the one counter' : `${fresh.length} counters`}. ${fresh.length === span.length ? 'None is' : 'The others are'} borrowed from ${v ? `inn ${back[v]}` : 'the empty tree'}.`, vars: { v }, map: map({ now: [v], pair: upTo(v, back).slice(1) }), counters: counters(span.map((s) => count(v, s)), { now: fresh, kept: range(0, span.length).filter((i) => !fresh.includes(i)) }) }
        }
        for (const [a, b, k0] of trips) {
          const { meet, way } = wayOf(back, a, b), before = back[meet], four = (s) => [count(a, s), count(b, s), count(meet, s), before >= 0 ? count(before, s) : 0]
          const total = span.map((s) => { const [p, q, x, y] = four(s); return p + q - x - y })
          let k = k0, at = 0
          yield { at: 'meet', say: `Trip from ${a} to ${b}: the ways meet at ${meet}. Counters of ${a} plus ${b}, minus ${meet}${before >= 0 ? `, minus ${before}` : ', and nothing lies before it'}. ${total[0] === 1 ? 'The one soup' : `All ${total[0]} soups`} of the way ${total[0] === 1 ? 'is' : 'are'} left.`, vars: { meet, k }, map: map({ now: [a, b], pair: way.filter((v) => ![a, b, meet].includes(v)), good: [meet].filter((v) => v !== a && v !== b) }), counters: counters(total), answers: { cells: [...answers] } }
          while (kids[at].length) {
            const [l, r] = kids[at], [p, q, x, y] = four(span[l]), less = total[l], left = k <= less, old = k
            if (!left) k -= less
            at = left ? l : r
            yield { at: ['less', left ? 'left' : 'right'], say: `${kids[l].length ? 'Prices' : 'Price'} ${named[l]}: ${p} + ${q} - ${x} - ${y} = ${less}. ${left ? `The ${th(old)} soup is among them, so go left.` : `The ${th(old)} is not among them. Go right and look for the ${th(k)} there.`}`, vars: { less, k }, counters: counters(total, { now: [at], gone: [left ? r : l] }) }
          }
          answers.push(sorted[span[at][0]])
          yield { at: 'answer', say: `Only one price is left: the answer is ${answers.at(-1)}.`, vars: { k }, counters: counters(total, { good: [at] }), answers: { cells: [...answers], tone: { now: [answers.length - 1] } } }
        }
        yield { at: 'end', say: 'No trip has looked at the single inns on its way.', vars: {}, map: map(), counters: counters(span.map((s) => count(0, s))), answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def kth_soups(back, price, trips):
    n = len(back)
    sorted_prices = sorted(set(price))
    place = {x: i for i, x in enumerate(sorted_prices)}
    left, right, count = [0], [0], [0]            #@ begin
    root = [0] * n
    for v in range(n):
        old = root[back[v]] if v else 0
        root[v] = len(count)
        at, lo, hi = place[price[v]], 0, len(sorted_prices)
        while True:
            count.append(count[old] + 1)          #@ fresh
            if hi - lo == 1:
                left.append(0)
                right.append(0)
                break
            mid = (lo + hi) // 2
            if at < mid:
                left.append(len(count))
                right.append(right[old])
                old, hi = left[old], mid
            else:
                left.append(left[old])
                right.append(len(count))
                old, lo = right[old], mid
    size, heavy, head = [1] * n, [0] * n, [0] * n
    for v in range(n - 1, 0, -1):
        size[back[v]] += size[v]
    for v in range(1, n):
        if size[v] > size[heavy[back[v]]] or heavy[back[v]] == 0:
            heavy[back[v]] = v
    for v in range(1, n):
        head[v] = head[back[v]] if heavy[back[v]] == v else v
    answers = []
    for a, b, k in trips:
        x, y = a, b
        while head[x] != head[y]:
            if head[x] > head[y]:
                x = back[head[x]]
            else:
                y = back[head[y]]
        meet = min(x, y)                          #@ meet
        p, q, r = root[a], root[b], root[meet]
        s = root[back[meet]] if meet else 0
        lo, hi = 0, len(sorted_prices)
        while hi - lo > 1:
            lp, lq, lr, ls = left[p], left[q], left[r], left[s]
            less = count[lp] + count[lq] - count[lr] - count[ls]  #@ less
            mid = (lo + hi) // 2
            if k <= less:
                p, q, r, s, hi = lp, lq, lr, ls, mid  #@ left
            else:
                k -= less                         #@ right
                p, q, r, s, lo = right[p], right[q], right[r], right[s], mid
        answers.append(sorted_prices[lo])         #@ answer
    return answers                                #@ end
`,
        js: `
function kthSoups(back, price, trips) {
  const n = back.length;
  const sorted = Int32Array.from(new Set(price)).sort();
  const place = new Map();
  sorted.forEach((x, i) => place.set(x, i));
  const left = [0], right = [0], count = [0];     //@ begin
  const root = [];
  for (let v = 0; v < n; v++) {
    let old = v ? root[back[v]] : 0, lo = 0, hi = sorted.length;
    const at = place.get(price[v]);
    root.push(count.length);
    while (true) {
      count.push(count[old] + 1);                 //@ fresh
      if (hi - lo === 1) {
        left.push(0);
        right.push(0);
        break;
      }
      const mid = (lo + hi) >> 1;
      if (at < mid) {
        left.push(count.length);
        right.push(right[old]);
        old = left[old];
        hi = mid;
      } else {
        left.push(left[old]);
        right.push(count.length);
        old = right[old];
        lo = mid;
      }
    }
  }
  const size = back.map(() => 1), heavy = back.map(() => 0), head = back.map(() => 0);
  for (let v = n - 1; v > 0; v--) size[back[v]] += size[v];
  for (let v = 1; v < n; v++) {
    const best = heavy[back[v]];
    if (best === 0 || size[v] > size[best]) heavy[back[v]] = v;
  }
  for (let v = 1; v < n; v++) head[v] = heavy[back[v]] === v ? head[back[v]] : v;
  const answers = [];
  for (let [a, b, k] of trips) {
    let x = a, y = b;
    while (head[x] !== head[y]) {
      if (head[x] > head[y]) x = back[head[x]];
      else y = back[head[y]];
    }
    const meet = Math.min(x, y);                  //@ meet
    let p = root[a], q = root[b], r = root[meet], s = meet ? root[back[meet]] : 0;
    let lo = 0, hi = sorted.length;
    while (hi - lo > 1) {
      const less = count[left[p]] + count[left[q]] - count[left[r]] - count[left[s]]; //@ less
      const mid = (lo + hi) >> 1;
      if (k <= less) {
        p = left[p], q = left[q], r = left[r], s = left[s]; //@ left
        hi = mid;
      } else {
        k -= less;                                //@ right
        p = right[p], q = right[q], r = right[r], s = right[s];
        lo = mid;
      }
    }
    answers.push(sorted[lo]);                     //@ answer
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] kthSoups(int[] back, int[] price, int[][] trips) {
    int n = back.length, used = 1;
    int[] sorted = Arrays.stream(price).sorted().distinct().toArray();
    int[] left = new int[18 * n + 1], right = new int[18 * n + 1];
    int[] count = new int[18 * n + 1], root = new int[n]; //@ begin
    for (int v = 0; v < n; v++) {
      int old = v > 0 ? root[back[v]] : 0, lo = 0, hi = sorted.length;
      int at = Arrays.binarySearch(sorted, price[v]);
      root[v] = used;
      while (true) {
        count[used] = count[old] + 1;             //@ fresh
        if (hi - lo == 1) {
          used++;
          break;
        }
        int mid = (lo + hi) / 2;
        if (at < mid) {
          left[used] = used + 1;
          right[used++] = right[old];
          old = left[old];
          hi = mid;
        } else {
          left[used] = left[old];
          right[used] = used + 1;
          used++;
          old = right[old];
          lo = mid;
        }
      }
    }
    int[] size = new int[n], heavy = new int[n], head = new int[n];
    Arrays.fill(size, 1);
    for (int v = n - 1; v > 0; v--) size[back[v]] += size[v];
    for (int v = 1; v < n; v++) {
      int best = heavy[back[v]];
      if (best == 0 || size[v] > size[best]) heavy[back[v]] = v;
    }
    for (int v = 1; v < n; v++) head[v] = heavy[back[v]] == v ? head[back[v]] : v;
    int[] answers = new int[trips.length];
    for (int i = 0; i < trips.length; i++) {
      int a = trips[i][0], b = trips[i][1], k = trips[i][2], x = a, y = b;
      while (head[x] != head[y]) {
        if (head[x] > head[y]) x = back[head[x]];
        else y = back[head[y]];
      }
      int meet = Math.min(x, y);                  //@ meet
      int p = root[a], q = root[b], r = root[meet], s = meet > 0 ? root[back[meet]] : 0;
      int lo = 0, hi = sorted.length;
      while (hi - lo > 1) {
        int less = count[left[p]] + count[left[q]] - count[left[r]] - count[left[s]]; //@ less
        int mid = (lo + hi) / 2;
        if (k <= less) {
          p = left[p];                            //@ left
          q = left[q];
          r = left[r];
          s = left[s];
          hi = mid;
        } else {
          k -= less;                              //@ right
          p = right[p];
          q = right[q];
          r = right[r];
          s = right[s];
          lo = mid;
        }
      }
      answers[i] = sorted[lo];                    //@ answer
    }
    return answers;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> kthSoups(const vector<int>& back, const vector<int>& price,
                     const vector<vector<int>>& trips) {
  int n = back.size();
  vector<int> sorted = price;
  sort(sorted.begin(), sorted.end());
  sorted.erase(unique(sorted.begin(), sorted.end()), sorted.end());
  vector<int> left = {0}, right = {0}, count = {0}; //@ begin
  vector<int> root(n);
  for (int v = 0; v < n; v++) {
    int old = v ? root[back[v]] : 0, lo = 0, hi = sorted.size();
    int at = lower_bound(sorted.begin(), sorted.end(), price[v]) - sorted.begin();
    root[v] = count.size();
    while (true) {
      count.push_back(count[old] + 1);            //@ fresh
      if (hi - lo == 1) {
        left.push_back(0);
        right.push_back(0);
        break;
      }
      int mid = (lo + hi) / 2, fresh = count.size();
      int l = left[old], r = right[old];
      if (at < mid) {
        left.push_back(fresh);
        right.push_back(r);
        old = l;
        hi = mid;
      } else {
        left.push_back(l);
        right.push_back(fresh);
        old = r;
        lo = mid;
      }
    }
  }
  vector<int> size(n, 1), heavy(n, 0), head(n, 0);
  for (int v = n - 1; v > 0; v--) size[back[v]] += size[v];
  for (int v = 1; v < n; v++) {
    int best = heavy[back[v]];
    if (best == 0 || size[v] > size[best]) heavy[back[v]] = v;
  }
  for (int v = 1; v < n; v++) head[v] = heavy[back[v]] == v ? head[back[v]] : v;
  vector<int> answers;
  for (const vector<int>& t : trips) {
    int a = t[0], b = t[1], k = t[2], x = a, y = b;
    while (head[x] != head[y]) {
      if (head[x] > head[y]) x = back[head[x]];
      else y = back[head[y]];
    }
    int meet = min(x, y);                         //@ meet
    int p = root[a], q = root[b], r = root[meet], s = meet ? root[back[meet]] : 0;
    int lo = 0, hi = sorted.size();
    while (hi - lo > 1) {
      int less = count[left[p]] + count[left[q]] - count[left[r]] - count[left[s]]; //@ less
      int mid = (lo + hi) / 2;
      if (k <= less) {
        p = left[p], q = left[q], r = left[r], s = left[s]; //@ left
        hi = mid;
      } else {
        k -= less;                                //@ right
        p = right[p], q = right[q], r = right[r], s = right[s];
        lo = mid;
      }
    }
    answers.push_back(sorted[lo]);                //@ answer
  }
  return answers;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the inn where the ways meet twice',
      js: `
function kthSoups(back, price, trips) {
  return trips.map(([a, b, k]) => {
    const soups = [];
    while (a !== b) {
      if (a > b) { soups.push(price[a]); a = back[a]; } else { soups.push(price[b]); b = back[b]; }
    }
    soups.push(price[a], price[b]);
    return soups.sort((x, y) => x - y)[k - 1];
  });
}
`,
    },
    {
      name: 'Leaves out the inn where the ways meet',
      js: `
function kthSoups(back, price, trips) {
  return trips.map(([a, b, k]) => {
    const soups = [];
    while (a !== b) {
      if (a > b) { soups.push(price[a]); a = back[a]; } else { soups.push(price[b]); b = back[b]; }
    }
    return soups.sort((x, y) => x - y)[k - 1] ?? 0;
  });
}
`,
    },
    {
      name: 'Counts equal prices only once',
      js: `
function kthSoups(back, price, trips) {
  return trips.map(([a, b, k]) => {
    const soups = new Set();
    while (a !== b) {
      if (a > b) { soups.add(price[a]); a = back[a]; } else { soups.add(price[b]); b = back[b]; }
    }
    soups.add(price[a]);
    return [...soups].sort((x, y) => x - y)[k - 1] ?? 0;
  });
}
`,
    },
    {
      name: 'Counts all the way to inn 0',
      js: `
function kthSoups(back, price, trips) {
  return trips.map(([a, b, k]) => {
    const inns = new Set();
    for (; a >= 0; a = back[a]) inns.add(a);
    for (; b >= 0; b = back[b]) inns.add(b);
    return [...inns].map((v) => price[v]).sort((x, y) => x - y)[k - 1];
  });
}
`,
    },
    {
      name: 'Sorts the prices as texts',
      js: `
function kthSoups(back, price, trips) {
  return trips.map(([a, b, k]) => {
    const soups = [];
    while (a !== b) {
      if (a > b) { soups.push(price[a]); a = back[a]; } else { soups.push(price[b]); b = back[b]; }
    }
    soups.push(price[a]);
    return soups.sort()[k - 1];
  });
}
`,
    },
    {
      name: 'Takes the k-th most expensive one',
      js: `
function kthSoups(back, price, trips) {
  return trips.map(([a, b, k]) => {
    const soups = [];
    while (a !== b) {
      if (a > b) { soups.push(price[a]); a = back[a]; } else { soups.push(price[b]); b = back[b]; }
    }
    soups.push(price[a]);
    return soups.sort((x, y) => y - x)[k - 1];
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking away the inn before the turn twice', text: 'Plus `a`, plus `b`, minus twice the inn before `m`: this looks tidy, but then `m` itself is left two times. Once it has to go, so one of the two minus trees is that of `m`.', wrong: 'Counts the inn where the ways meet twice', shows: { back: [-1, 0, 0], price: [3, 8, 6], trips: [[1, 2, 2]] } },
    { title: 'Taking away the turn twice', text: 'The opposite slip: minus twice `m`. This is the right formula for lengths, because there the trails are counted. But soups are at the inns, and the one at the turn has to stay.', wrong: 'Leaves out the inn where the ways meet', shows: { back: [-1, 0, 0], price: [3, 8, 6], trips: [[1, 2, 1]] } },
    { title: 'A set for the prices', text: 'For the list of different prices a set is right. For the counting it is not: two inns with the same price are two soups.', wrong: 'Counts equal prices only once', shows: { back: [-1, 0, 1], price: [4, 4, 7], trips: [[0, 2, 2]] } },
    { title: 'Changing counters that others use', text: 'Somebody adds 1 to the counters of the inn before instead of writing new ones. Then all inns that borrowed them are wrong, among them every other branch. A counter that has been written once is never touched again.' },
  ],
  questions: [
    { q: 'Why not one counter for every price and every inn?', a: 'That would be 50,000 times 50,000 numbers. Most of them would be the same as at the inn before. The tree of counters writes down only what is new, 17 numbers for each inn at most.' },
    { q: 'How does this work in a row instead of a tree?', a: 'A row is one long trail. For the stretch from place l to r you need only two trees, that of r minus that of l - 1. In a tree the way bends, and so there are four.' },
    { q: 'How is the turning point found so quickly?', a: 'Every inn goes on in the branch with the most inns, and such stretches form long strings. From any inn you leave at most 16 strings before you are at inn 0, because the branch at least doubles each time. So `a` and `b` jump from string to string until they are on the same one.' },
    { q: 'Could I search for the price instead of walking down the tree?', a: 'Yes: try a middle price and count how many soups on the way are not dearer. But each try then needs a count of its own, and that costs another factor of 16.' },
    { q: 'What if the prices change between the trips?', a: 'Then the borrowed counters do not help, because one change would touch all inns behind it. Usually one reads all changes and trips first and halves the prices for all of them together.' },
  ],
  related: ['distance-between-many-pairs', 'common-ancestor-for-many-pairs', 'largest-line-between-two-nodes', 'k-th-smallest-in-a-range'],
}
