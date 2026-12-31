const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const show = (x) => String(Math.round(x * 100) / 100)
const kg = (n) => `${n} kg`
// The sacks as a table: one column each, its place in the list on top
const table = (sacks, places, tone = {}) => ({
  rows: [sacks.map((s) => s[0]), sacks.map((s) => s[1]), sacks.map((s) => show(s[1] / s[0]))],
  top: places.map(String), left: ['kg', 'value', 'per kg'],
  tone: Object.fromEntries(Object.entries(tone).map(([name, columns]) => [name, columns.flatMap((c) => [[0, c], [1, c], [2, c]])])),
})
// The bag as a line of kilos: [kilos, name of the piece]
const packed = (pieces, tone = {}) => {
  let at = 0
  return { bars: pieces.map(([kilos, name]) => [at, (at += kilos), name]), row: pieces.map(() => 0), tone }
}

export default {
  rank: 98,
  title: 'Fill a bag with parts of items',
  known: ['fractional knapsack'],
  also: ['continuous knapsack', 'greedy knapsack'],
  level: 'medium',
  tags: ['greedy', 'sorting', 'divide and conquer'],
  topics: ['greedy-knapsack', 'sorting'],
  about: 'Of every sack you may take as much as you like. Fill a bag of limited weight so that it is worth as much as possible.',

  task: [
    'There are sacks of loose goods such as rice, nuts and tea. `sacks` names each as `[weight, value]`: how many kilos it holds and what all of it is worth. Your bag carries at most `limit` kilos.',
    'You may take a sack whole, leave it, or fill in only a part of it. Half of the kilos are worth half of the value. Return the largest value the bag can have. A deviation of a millionth is accepted.',
  ],
  call: {
    name: 'fillBag',
    takes: {
      sacks: { type: 'int[][]', label: 'Sacks as [weight, value]', min: 0, max: 10000, least: 0, upTo: 100000, most: 6 },
      limit: { type: 'int', label: 'The bag carries (kg)', min: 0, max: 100000000, most: 99 },
    },
    gives: 'double',
    valid({ sacks }) {
      const odd = sacks.find((s) => s.length !== 2 || s[0] < 1 || s[0] > 1000)
      if (odd) return `[${odd.join(', ')}] is no sack. Write its weight, 1 to 1000, and then its value.`
    },
  },
  examples: [
    { in: { sacks: [[8, 40], [4, 28], [5, 30], [2, 4], [3, 9]], limit: 10 }, out: 63, why: 'All of the 4 kg and all of the 5 kg are worth 58. The last kilo comes from the first sack and adds 5.' },
    { in: { sacks: [[4, 10]], limit: 3 }, out: 7.5, why: 'Three of the four kilos fit, so three quarters of the value.' },
    { in: { sacks: [[2, 6], [1, 5]], limit: 5 }, out: 11, why: 'Everything fits, and two kilos of room are left over.' },
  ],
  limits: [
    { is: '0 to 100,000 sacks', so: 'Looking for the best one again and again is up to 10 billion steps. Sorting takes about 1.7 million.' },
    { is: 'Weights from 1 to 1,000, values from 0 to 10,000', so: 'A weight is never 0, so you can always divide by it.', met: ({ sacks }) => sacks.some((s) => s[0] === 1000) && sacks.some((s) => s[1] === 10000) },
    { is: 'The bag carries 0 to 100,000,000 kg', so: 'Far too many for a table with one entry for each kilo.' },
  ],
  hints: [
    'If only a single kilo fitted into the bag, from which sack would you take it?',
    'And the second kilo? What does the answer depend on: the value of the sack, its weight, or both?',
    'Order the sacks by value per kilo. How many of them can be in the bag only in part?',
  ],
  asks: {
    views: { sacks: { type: 'grid', label: 'sacks' }, bag: { type: 'intervals', label: 'bag, in kilos' } },
    *steps({ sacks }) {
      const draw = (say, tone, pieces = [], mark) => ({ say, sacks: table(sacks, range(0, sacks.length), tone), bag: packed(pieces, mark ? { [mark]: range(0, pieces.length) } : {}) })
      yield draw('Five sacks. Sack 0 holds 8 kg and is worth 40 in all, so 5 for each kilo. The bag carries 10 kg.', { now: [0] })
      yield draw('Sacks 0 and 2 do not fit together as a whole: 8 and 5 are 13 kg.', { bad: [0, 2] }, [[8, 'sack 0'], [5, 'sack 2']], 'bad')
      yield draw('But you may take a part. 2 of the 5 kg of sack 2 are worth 12 of its 30.', { now: [2], pair: [0] }, [[8, 'sack 0'], [2, '2']], 'pair')
      yield draw('The bag is full now and worth 40 + 12 = 52. There are better ways to fill it.', { pair: [0, 2] }, [[8, 'sack 0'], [2, '2']], 'pair')
      yield draw('The most that is possible is 63. Asked for is this number, not the way to it.', {}, [])
    },
  },
  cases: [
    { name: 'No sack', in: { sacks: [], limit: 10 } },
    { name: 'The bag carries nothing', in: { sacks: [[3, 9], [2, 8]], limit: 0 } },
    { name: 'More room than goods', in: { sacks: [[1000, 10000], [1, 1]], limit: 100000000 } },
    { name: 'The same price per kilo', in: { sacks: [[2, 6], [4, 12], [1, 3], [6, 18]], limit: 7 } },
    { name: 'A valuable but heavy sack', in: { sacks: [[10, 60], [2, 20], [3, 27]], limit: 6 } },
    { name: 'A light one that is worth little', in: { sacks: [[1, 1], [5, 40], [6, 42]], limit: 8 } },
    { name: 'Prices that differ only after the point', in: { sacks: [[2, 7], [3, 11], [4, 15]], limit: 5 } },
    { name: 'Exactly full with whole sacks', in: { sacks: [[3, 12], [4, 20], [5, 5]], limit: 7 } },
    { name: 'A worthless one', in: { sacks: [[4, 0], [3, 7]], limit: 6 } },
    { name: 'Thirds', in: { sacks: [[3, 10], [7, 5]], limit: 2 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 6)) => ({ sacks: r.list(n, () => (n > 6 ? [r.int(1, 1000), r.int(0, 10000)] : [r.int(1, 8), r.int(0, 30)])), limit: n > 6 ? r.int(1, 500 * n) : r.int(0, 20) }),
  worst(n) {
    const sacks = range(0, n).map((i) => [1 + ((i * 7919) % 1000), 1 + ((i * 6007) % 9973)])
    return { sacks, limit: sacks.reduce((sum, s) => sum + s[0], 0) - 1 }
  },

  approaches: [
    {
      id: 'search-the-best-each-time',
      name: 'Search the best price again and again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each sack that goes into the bag, all others are looked at once. With enough room that is n rounds of n steps.',
      idea: [
        'What counts is the value of a single kilo, the value of the sack divided by its weight. Work it out for all sacks.',
        'Then pick the sack with the best price that has not been used and fill in as much of it as the room allows. Repeat until the bag is full or the sacks are used up.',
      ],
      right: 'Think of any filled bag in which some kilo is cheaper than one that still lies outside. Exchange the two: the weight stays the same and the value rises. So such a bag was not the best one. Only a bag without such a pair can be, and this is the one that takes the dearest kilos first.',
      use: 'For a handful of sacks, or if the bag is so small that it is full after two or three.',
      views: { sacks: { type: 'grid', label: 'sacks' }, bag: { type: 'intervals', label: 'bag in kilos, with the price per kg' } },
      *steps({ sacks, limit }) {
        const price = sacks.map((s) => s[1] / s[0]), used = [], pieces = [], places = range(0, sacks.length)
        let room = limit, value = 0
        const draw = (at, say, tone = {}, last) => ({ at, say, vars: { room, total: show(value) }, sacks: table(sacks, places, { kept: used.filter((i) => !tone.now?.includes(i)), ...tone }), bag: packed(pieces, last ? { [last]: [pieces.length - 1] } : { kept: range(0, pieces.length) }) })
        yield draw('price', sacks.length ? `Divide each value by its weight. That gives the price of a kilo, for sack 0 it is ${show(price[0])}.` : 'There is no sack, so there is nothing to put in.')
        while (room > 0 && used.length < sacks.length) {
          let best = -1
          for (const i of places) if (!used.includes(i) && (best < 0 || price[i] > price[best])) best = i
          yield draw('search', used.length === sacks.length - 1 ? `Only sack ${best} is left, at ${show(price[best])} per kilo.` : `The best price among the ${sacks.length - used.length} unused sacks is ${show(price[best])}, that of sack ${best}.`, { now: [best] })
          const [weight, worth] = sacks[best], kilos = Math.min(weight, room)
          used.push(best)
          pieces.push([kilos, show(price[best])])
          value += (worth * kilos) / weight
          room -= kilos
          yield draw('take', kilos === weight ? `All ${kg(weight)} fit. The value rises by ${worth}, and ${kg(room)} of room ${room === 1 ? 'is' : 'are'} left.` : `Only ${kg(kilos)} of its ${weight} ${kilos === 1 ? 'fits' : 'fit'}. ${kilos} · ${show(price[best])} adds ${show((worth * kilos) / weight)}, and the bag is full.`, { now: [best] }, 'now')
        }
        yield draw('end', room ? `Nothing is left to put in. The bag is worth ${show(value)}.` : `The bag is full and worth ${show(value)}.`)
        return value
      },
      code: {
        python: `
def fill_bag(sacks, limit):
    price = [value / weight for weight, value in sacks]     #@ price
    used = [False] * len(sacks)
    room, total = limit, 0.0
    for _ in sacks:
        if room == 0:
            break
        best = -1                                           #@ search
        for i in range(len(sacks)):                         #@ search
            if not used[i] and (best < 0 or price[i] > price[best]):    #@ search
                best = i                                    #@ search
        weight, value = sacks[best]
        kilos = min(weight, room)                           #@ take
        total += value * kilos / weight                     #@ take
        room -= kilos                                       #@ take
        used[best] = True
    return total                                            #@ end
`,
        js: `
function fillBag(sacks, limit) {
  const price = sacks.map(([weight, value]) => value / weight);   //@ price
  const used = sacks.map(() => false);
  let room = limit, total = 0;
  for (let round = 0; round < sacks.length && room > 0; round++) {
    let best = -1;                                          //@ search
    for (let i = 0; i < sacks.length; i++) {                //@ search
      if (!used[i] && (best < 0 || price[i] > price[best])) best = i;   //@ search
    }
    const [weight, value] = sacks[best];
    const kilos = Math.min(weight, room);                   //@ take
    total += value * kilos / weight;                        //@ take
    room -= kilos;                                          //@ take
    used[best] = true;
  }
  return total;                                             //@ end
}
`,
        java: `
class Solution {
  static double fillBag(int[][] sacks, int limit) {
    int n = sacks.length, room = limit;
    double[] price = new double[n];
    for (int i = 0; i < n; i++) price[i] = (double) sacks[i][1] / sacks[i][0];    //@ price
    boolean[] used = new boolean[n];
    double total = 0;
    for (int round = 0; round < n && room > 0; round++) {
      int best = -1;                                        //@ search
      for (int i = 0; i < n; i++) {                         //@ search
        if (!used[i] && (best < 0 || price[i] > price[best])) best = i;   //@ search
      }
      int weight = sacks[best][0], value = sacks[best][1];
      int kilos = Math.min(weight, room);                   //@ take
      total += (double) value * kilos / weight;             //@ take
      room -= kilos;                                        //@ take
      used[best] = true;
    }
    return total;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

double fillBag(const vector<vector<int>>& sacks, int limit) {
  int n = sacks.size(), room = limit;
  vector<double> price;
  for (const auto& sack : sacks) price.push_back(1.0 * sack[1] / sack[0]);    //@ price
  vector<bool> used(n, false);
  double total = 0;
  for (int round = 0; round < n && room > 0; round++) {
    int best = -1;                                          //@ search
    for (int i = 0; i < n; i++) {                           //@ search
      if (!used[i] && (best < 0 || price[i] > price[best])) best = i;   //@ search
    }
    int weight = sacks[best][0], value = sacks[best][1];
    int kilos = min(weight, room);                          //@ take
    total += 1.0 * value * kilos / weight;                  //@ take
    room -= kilos;                                          //@ take
    used[best] = true;
  }
  return total;                                             //@ end
}
`,
      },
    },
    {
      id: 'sort-by-price-per-kilo',
      name: 'Sort by price per kilo',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Almost all of it is sorting. Filling the bag afterwards touches each sack once at most.',
      idea: [
        'The order in which the sacks are used never changes: from the dearest kilo to the cheapest. So one sorting replaces all the searching.',
        'Go through the sorted sacks and pour in each one whole, as long as it fits. The first one that does not fit is cut: take exactly as many kilos of it as there is room. After that the bag is full.',
      ],
      right: 'Compare the bag with any other one of the same weight, kilo by kilo, both from dear to cheap. Ours holds the dearest kilos there are, so in every place its kilo is worth at least as much as the other one. No cut is wasted: since any part may be taken, the bag is full to the last kilo or all goods are inside.',
      use: 'The usual way. It also tells you what to pack: everything up to one sack, and a part of that.',
      views: { sacks: { type: 'grid', label: 'sacks, by price per kg' }, bag: { type: 'intervals', label: 'bag in kilos, with the price per kg' } },
      *steps({ sacks, limit }) {
        const places = range(0, sacks.length).sort((a, b) => sacks[b][1] * sacks[a][0] - sacks[a][1] * sacks[b][0]), list = places.map((i) => sacks[i]), pieces = []
        let room = limit, value = 0
        const draw = (at, say, i, tone = 'now') => ({ at, say, vars: { room, total: show(value) }, sacks: table(list, places, i === undefined ? { kept: range(0, pieces.length) } : { kept: range(0, i), [tone]: [i] }), bag: packed(pieces, i === undefined ? { kept: range(0, pieces.length) } : { [tone]: [pieces.length - 1] }) })
        yield draw('sort', list.length ? `Sort by price per kilo, the dearest first. Sack ${places[0]} leads with ${show(list[0][1] / list[0][0])}.` : 'There is nothing to sort.')
        for (let i = 0; i < list.length && room > 0; i++) {
          const [weight, worth] = list[i], kilos = Math.min(weight, room), part = (worth * kilos) / weight
          pieces.push([kilos, show(worth / weight)])
          value += part
          room -= kilos
          yield draw('take', kilos === weight ? `Sack ${places[i]}: all ${kg(weight)} go in. That adds ${worth}. Room for ${kg(room)} is left.` : `Sack ${places[i]} has ${kg(weight)}, but there is room for ${kilos} only. Cut it: ${kilos} · ${show(worth / weight)} adds ${show(part)}.`, i, kilos === weight ? 'now' : 'good')
        }
        yield draw('end', room ? `All sacks are in the bag. It is worth ${show(value)}.` : `Full. All that is left outside costs no more per kilo than what is inside. The value is ${show(value)}.`)
        return value
      },
      code: {
        python: `
def fill_bag(sacks, limit):
    dearest_first = sorted(sacks, key=lambda s: s[1] / s[0], reverse=True)    #@ sort
    room, total = limit, 0.0
    for weight, value in dearest_first:
        if room == 0:
            break
        kilos = min(weight, room)                           #@ take
        total += value * kilos / weight                     #@ take
        room -= kilos                                       #@ take
    return total                                            #@ end
`,
        js: `
function fillBag(sacks, limit) {
  const dearestFirst = [...sacks].sort((x, y) => y[1] / y[0] - x[1] / x[0]);    //@ sort
  let room = limit, total = 0;
  for (const [weight, value] of dearestFirst) {
    if (room === 0) break;
    const kilos = Math.min(weight, room);                   //@ take
    total += value * kilos / weight;                        //@ take
    room -= kilos;                                          //@ take
  }
  return total;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static double fillBag(int[][] sacks, int limit) {
    int[][] dearestFirst = sacks.clone();
    Arrays.sort(dearestFirst, (x, y) -> Integer.compare(y[1] * x[0], x[1] * y[0]));   //@ sort
    int room = limit;
    double total = 0;
    for (int[] sack : dearestFirst) {
      if (room == 0) break;
      int kilos = Math.min(sack[0], room);                  //@ take
      total += (double) sack[1] * kilos / sack[0];          //@ take
      room -= kilos;                                        //@ take
    }
    return total;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

double fillBag(vector<vector<int>> sacks, int limit) {
  sort(sacks.begin(), sacks.end(), [](const vector<int>& x, const vector<int>& y) {   //@ sort
    return x[1] * y[0] > y[1] * x[0];                       //@ sort
  });
  int room = limit;
  double total = 0;
  for (const auto& sack : sacks) {
    if (room == 0) break;
    int kilos = min(sack[0], room);                         //@ take
    total += 1.0 * sack[1] * kilos / sack[0];               //@ take
    room -= kilos;                                          //@ take
  }
  return total;                                             //@ end
}
`,
      },
    },
    {
      id: 'find-the-price-where-it-is-full',
      name: 'Find the price at which the bag is full',
      time: 'O(n)', space: 'O(n)',
      cost: 'That holds on average. If about half of the sacks drop out in each round, n + n/2 + n/4 and so on stays below 2n. With bad luck in the choice of the measure it can become n².',
      idea: [
        'The exact order does not matter. All you need is the price at which the bag becomes full: everything dearer goes in whole, everything cheaper stays outside.',
        'Take any sack as a measure and split the others into dearer, equally dear and cheaper ones. If the dearer ones alone fill the bag, go on searching among them. If they do not, but together with the equal ones they do, the price is found. Otherwise all of those go in, and the search goes on among the cheaper ones with the room that is left.',
      ],
      right: 'It fills the same bag as sorting does. In each round only sacks are put aside whose fate is certain: the cheaper ones, because the bag is full before their turn comes, or the dearer ones, because they fit in whole. The measure itself drops out in every round, so the search ends.',
      use: 'For very many sacks, when only the value is wanted. In practice sorting is often just as quick.',
      views: { sacks: { type: 'grid', label: 'sacks' }, bag: { type: 'intervals', label: 'bag in kilos, with the price per kg' } },
      *steps({ sacks, limit }) {
        let rest = range(0, sacks.length), room = limit, value = 0
        const all = rest, price = sacks.map((s) => s[1] / s[0]), pieces = [], inside = []
        const sum = (list, k) => list.reduce((s, i) => s + sacks[i][k], 0), many = (n) => `${n} ${n === 1 ? 'sack' : 'sacks'}`
        const pour = (list) => { for (const i of list) { pieces.push([sacks[i][0], show(price[i])]); inside.push(i) } value += sum(list, 1); room -= sum(list, 0) }
        const draw = (at, say, tone = {}) => ({ at, say, vars: { room, total: show(value) }, sacks: table(sacks, all, { gone: all.filter((i) => !rest.includes(i) && !inside.includes(i)), kept: inside, ...tone }), bag: packed(pieces, { kept: range(0, pieces.length) }) })
        while (rest.length && room > 0) {
          const middle = rest[rest.length >> 1], measure = price[middle]
          const better = rest.filter((i) => price[i] > measure), same = rest.filter((i) => price[i] === measure), worse = rest.filter((i) => price[i] < measure)
          yield draw('split', `Measure with sack ${middle}, ${show(measure)} per kilo. ${better.length ? `${better.length === 1 ? 'One is' : `${better.length} are`} dearer: ${kg(sum(better, 0))}.` : 'None of the others is dearer.'}`, { now: same, good: better, bad: worse })
          if (sum(better, 0) >= room) {
            const full = sum(better, 0)
            rest = better
            yield draw('dearer', `${kg(full)} of dearer goods for ${kg(room)} of room: the bag is full before sack ${middle} has its turn. ${better.length === 1 ? 'Look only at the dearer one' : `Look only at the ${better.length} dearer ones`}.`, { pair: better })
            continue
          }
          pour(better)
          if (sum(same, 0) >= room) {
            const kilos = room, before = value
            pieces.push([kilos, show(measure)])
            value += kilos * measure
            room = 0
            rest = []
            yield draw('found', `This is the price at which it is full. ${kg(kilos)} at ${show(measure)} each: ${show(before)} + ${show(kilos * measure)} = ${show(value)}.`, { good: same, kept: inside })
            return value
          }
          pour(same)
          rest = worse
          yield draw('cheaper', `${many(better.length + same.length)} fit whole. There is still room for ${kg(room)}, so go on with ${worse.length ? `the ${worse.length} cheaper` : 'nothing: no cheaper'} ${worse.length === 1 ? 'one' : 'ones'}.`.replace('fit whole', better.length + same.length === 1 ? 'fits whole' : 'fit whole'), { pair: worse })
        }
        yield draw('end', !sacks.length ? 'There is no sack, so the value is 0.' : value ? `Everything is in the bag. It is worth ${show(value)}.` : 'The value stays 0.')
        return value
      },
      code: {
        python: `
def fill_bag(sacks, limit):
    rest, room, total = sacks, limit, 0.0
    while rest and room > 0:
        weight, value = rest[len(rest) // 2]                #@ split
        price = value / weight                              #@ split
        better = [s for s in rest if s[1] / s[0] > price]   #@ split
        same = [s for s in rest if s[1] / s[0] == price]    #@ split
        worse = [s for s in rest if s[1] / s[0] < price]    #@ split
        heavy = sum(s[0] for s in better)
        if heavy >= room:                                   #@ dearer
            rest = better                                   #@ dearer
            continue
        total += sum(s[1] for s in better)                  #@ found cheaper
        room -= heavy                                       #@ found cheaper
        heavy = sum(s[0] for s in same)
        if heavy >= room:                                   #@ found
            return total + room * price                     #@ found
        total += sum(s[1] for s in same)                    #@ cheaper
        room -= heavy                                       #@ cheaper
        rest = worse                                        #@ cheaper
    return total                                            #@ end
`,
        js: `
function fillBag(sacks, limit) {
  const sum = (list, k) => list.reduce((s, sack) => s + sack[k], 0);
  let rest = sacks, room = limit, total = 0;
  while (rest.length > 0 && room > 0) {
    const [weight, value] = rest[rest.length >> 1];         //@ split
    const price = value / weight;                           //@ split
    const better = rest.filter((s) => s[1] / s[0] > price);     //@ split
    const same = rest.filter((s) => s[1] / s[0] === price);     //@ split
    const worse = rest.filter((s) => s[1] / s[0] < price);      //@ split
    if (sum(better, 0) >= room) {                           //@ dearer
      rest = better;                                        //@ dearer
      continue;
    }
    total += sum(better, 1);                                //@ found cheaper
    room -= sum(better, 0);                                 //@ found cheaper
    if (sum(same, 0) >= room) return total + room * price;  //@ found
    total += sum(same, 1);                                  //@ cheaper
    room -= sum(same, 0);                                   //@ cheaper
    rest = worse;                                           //@ cheaper
  }
  return total;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static double fillBag(int[][] sacks, int limit) {
    List<int[]> rest = Arrays.asList(sacks);
    int room = limit;
    double total = 0;
    while (!rest.isEmpty() && room > 0) {
      int[] middle = rest.get(rest.size() / 2);             //@ split
      double price = (double) middle[1] / middle[0];        //@ split
      List<int[]> better = new ArrayList<>(), same = new ArrayList<>();
      List<int[]> worse = new ArrayList<>();
      for (int[] s : rest) {                                //@ split
        double own = (double) s[1] / s[0];                  //@ split
        (own > price ? better : own < price ? worse : same).add(s);     //@ split
      }
      if (sum(better, 0) >= room) {                         //@ dearer
        rest = better;                                      //@ dearer
        continue;
      }
      total += sum(better, 1);                              //@ found cheaper
      room -= sum(better, 0);                               //@ found cheaper
      if (sum(same, 0) >= room) return total + room * price;    //@ found
      total += sum(same, 1);                                //@ cheaper
      room -= sum(same, 0);                                 //@ cheaper
      rest = worse;                                         //@ cheaper
    }
    return total;                                           //@ end
  }

  static int sum(List<int[]> list, int k) {
    int sum = 0;
    for (int[] s : list) sum += s[k];
    return sum;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int sum(const vector<vector<int>>& list, int k) {
  int sum = 0;
  for (const auto& s : list) sum += s[k];
  return sum;
}

double fillBag(const vector<vector<int>>& sacks, int limit) {
  vector<vector<int>> rest = sacks;
  int room = limit;
  double total = 0;
  while (!rest.empty() && room > 0) {
    const auto& middle = rest[rest.size() / 2];             //@ split
    double price = 1.0 * middle[1] / middle[0];             //@ split
    vector<vector<int>> better, same, worse;
    for (const auto& s : rest) {                            //@ split
      double own = 1.0 * s[1] / s[0];                       //@ split
      (own > price ? better : own < price ? worse : same).push_back(s);   //@ split
    }
    if (sum(better, 0) >= room) {                           //@ dearer
      rest = better;                                        //@ dearer
      continue;
    }
    total += sum(better, 1);                                //@ found cheaper
    room -= sum(better, 0);                                 //@ found cheaper
    if (sum(same, 0) >= room) return total + room * price;  //@ found
    total += sum(same, 1);                                  //@ cheaper
    room -= sum(same, 0);                                   //@ cheaper
    rest = worse;                                           //@ cheaper
  }
  return total;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the most valuable sack first',
      js: `
function fillBag(sacks, limit) {
  let total = 0;
  for (const [w, v] of [...sacks].sort((x, y) => y[1] - x[1])) {
    const kilos = Math.min(w, limit);
    total += v * kilos / w;
    limit -= kilos;
  }
  return total;
}
`,
    },
    {
      name: 'Takes the lightest sack first',
      js: `
function fillBag(sacks, limit) {
  let total = 0;
  for (const [w, v] of [...sacks].sort((x, y) => x[0] - y[0])) {
    const kilos = Math.min(w, limit);
    total += v * kilos / w;
    limit -= kilos;
  }
  return total;
}
`,
    },
    {
      name: 'Never cuts a sack',
      js: `
function fillBag(sacks, limit) {
  let total = 0;
  for (const [w, v] of [...sacks].sort((x, y) => y[1] / y[0] - x[1] / x[0])) {
    if (w <= limit) { total += v; limit -= w; }
  }
  return total;
}
`,
    },
    {
      name: 'Rounds the price per kilo down',
      js: `
function fillBag(sacks, limit) {
  let total = 0;
  for (const [w, v] of [...sacks].sort((x, y) => Math.floor(y[1] / y[0]) - Math.floor(x[1] / x[0]))) {
    const kilos = Math.min(w, limit);
    total += v * kilos / w;
    limit -= kilos;
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting with the most valuable sack', text: 'A sack worth 40 looks better than one worth 28. But it also uses up twice the room. Compare what a kilo is worth, not the whole sack.', wrong: 'Takes the most valuable sack first', shows: { sacks: [[8, 40], [4, 28]], limit: 4 } },
    { title: 'Starting with the lightest sack', text: 'Many light sacks in the bag are of no use if their contents are cheap. The number of sacks does not count here.', wrong: 'Takes the lightest sack first', shows: { sacks: [[1, 1], [5, 40]], limit: 5 } },
    { title: 'Stopping at the first sack that does not fit', text: 'The room that is left can always be filled, as long as there are goods. Here the last sack is cut, and only this one.', wrong: 'Never cuts a sack', shows: { sacks: [[4, 10]], limit: 3 } },
    { title: 'Dividing whole numbers', text: 'In Java and C++ `11 / 3` and `7 / 2` are both 3, and the order between them is lost. Turn one side into a `double` first, or compare 11 · 2 with 7 · 3 and do without dividing.', wrong: 'Rounds the price per kilo down', shows: { sacks: [[2, 7], [3, 11]], limit: 3 } },
  ],
  questions: [
    { q: 'Does the same rule work if nothing may be cut?', a: 'No. Take a bag for 10 kg and three pieces: 6 kg worth 42, and twice 5 kg worth 30 each. The rule packs the 6 kg at 7 per kilo, and nothing else fits: 42. The other two together are worth 60. With whole pieces you need a table over all weights.' },
    { q: 'Why is at most one sack cut?', a: 'A sack is cut only when the bag is full in the middle of it, and then you are done. All sacks before it went in whole, all after it stay outside.' },
    { q: 'What if two sacks have the same price per kilo?', a: 'Then their order does not matter. Each kilo of the one is worth as much as a kilo of the other, so the bag has the same value either way.' },
    { q: 'Why is a tiny deviation accepted?', a: 'A third of 10 cannot be written exactly as a `double`. Depending on the order in which the parts are added, the last digits differ. Both results are right.' },
    { q: 'How can I pick the measure without bad luck?', a: 'Choose it at random in every round. Then no fixed input can be bad each time, and about 2n to 4n looks are to be expected.' },
  ],
}
