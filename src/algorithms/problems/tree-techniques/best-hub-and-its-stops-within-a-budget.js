const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
function sea(ferryFrom) {
  const kids = ferryFrom.map(() => [])
  ferryFrom.forEach((p, i) => kids[p]?.push(i))
  const beyond = (v) => [v, ...kids[v].flatMap(beyond)]
  return { kids, beyond, tree: (notes, tone = {}) => ({ cells: range(0, ferryFrom.length), kids, root: 0, notes: notes.map(String), tone }) }
}
const isles = (r, n, on, dear, famous, budget) => ({ ferryFrom: range(0, n).map((i) => (i ? on(i) : -1)), rent: range(0, n).map(() => r.int(1, dear)), rating: range(0, n).map(() => r.int(1, famous)), budget })

export default {
  rank: 14030,
  title: 'Best hub and its stops within a budget',
  known: ['small to large merging'],
  also: ['dispatching', 'leftist tree', 'mergeable heap on a tree', 'small to large on trees', 'manager and team with a budget'],
  level: 'very hard',
  sections: ['heaps', 'binary-trees'],
  parts: { 'tree-techniques': 'subtrees' },
  tags: ['tree', 'heap', 'greedy'],
  topics: ['trees', 'heaps'],
  about: 'An ice-cream kitchen on one island, stands on the islands beyond it, and a budget for the rents. Where is the kitchen worth most?',

  task: [
    'Ferries run from island 0 out into the sea. Every other island `i` is reached from island `ferryFrom[i]`, which has a smaller number. For island 0 the list says -1.',
    'You make ice cream. You choose one island for the kitchen, and from there the ferries take the ice further out. So stands are possible on the kitchen island itself and on all islands beyond it, at any distance, with at most one stand on each. A stand on island `i` costs `rent[i]`. All rents together may not be higher than `budget`.',
    'The kitchen costs nothing, and its island does not need a stand. Each island has a rating, and a kitchen on island `i` is worth `rating[i]` times the number of stands. Return the largest worth. If you cannot pay for any stand, it is 0.',
  ],
  call: {
    name: 'bestWorth',
    takes: {
      ferryFrom: { type: 'int[]', label: 'Ferry comes from island', min: -1, max: 99998, least: 1, upTo: 100000, most: 8 },
      rent: { type: 'int[]', label: 'Rent of a stand', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 8 },
      rating: { type: 'int[]', label: 'Rating as kitchen', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 8 },
      budget: { type: 'int', label: 'Budget for all rents', min: 1, max: 1000000000 },
    },
    gives: 'long',
    valid({ ferryFrom, rent, rating }) {
      const n = ferryFrom.length
      if (ferryFrom[0] !== -1) return 'No ferry goes to island 0, so its entry is -1.'
      const odd = ferryFrom.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `The ferry to island ${odd} has to come from an island with a smaller number, 0 to ${odd - 1}.`
      return rent.length !== n || rating.length !== n ? `There are ${n} islands, so ${n} rents and ${n} ratings are needed.` : undefined
    },
  },
  examples: [
    { in: { ferryFrom: [-1, 0, 0, 1, 1, 4, 2, 6], rent: [4, 9, 5, 2, 3, 6, 1, 7], rating: [3, 8, 4, 5, 2, 1, 6, 9], budget: 11 }, out: 24, why: 'The kitchen is on island 1. On 1, 3, 4 and 5 the rents are 9, 2, 3 and 6. Take the three cheap ones for 11, without a stand at the kitchen. That is worth 8 × 3 = 24.' },
    { in: { ferryFrom: [-1, 0, 1, 2], rent: [2, 2, 2, 2], rating: [1, 3, 7, 10], budget: 5 }, out: 14, why: 'For 5 you get two stands. Island 3 has the best name but only room for one, which gives 10. Island 2 has two, which gives 14.' },
    { in: { ferryFrom: [-1, 0, 0], rent: [8, 7, 9], rating: [5, 6, 4], budget: 6 }, out: 0, why: 'Every stand costs more than the budget.' },
  ],
  limits: [
    { is: '1 to 100,000 islands', so: 'With one long chain of islands, collecting everything beyond each kitchen makes 5 billion steps, even before sorting.' },
    { is: '1 to 1,000,000,000 for rent, rating and budget', so: 'The worth can come near 100,000,000,000,000. Rents that are added before something is thrown out do not fit into 32 bits either.' },
  ],
  hints: [
    'Suppose the kitchen is fixed. Which stands do you take to get as many as possible?',
    'Go from the outer islands inwards. A stand was too dear for the kitchen on island 4, because enough cheaper ones were there. Can the same stand be of use for a kitchen further in?',
    'So each island hands a bag of stands on to the one before it, and what was thrown out stays out. Two bags have to become one again and again. Which one do you empty into the other so that no stand is moved too often?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'below each island: its rent' } },
    *steps({ ferryFrom, rent, rating, budget }) {
      const { tree, beyond } = sea(ferryFrom)
      yield { say: `Eight islands. Below each stands the rent of a stand there. You have ${budget} for all rents together.`, tree: tree(rent) }
      yield { say: `Kitchen on island 1: stands are possible on 1, 3, 4 and 5, and nowhere else.`, tree: tree(rent, { now: [1], pair: beyond(1).slice(1), gone: [0, 2, 6, 7] }) }
      yield { say: `With a stand at the kitchen, 9 + 2 uses up the budget. Two stands times ${rating[1]} is 16.`, tree: tree(rent, { bad: [1], pair: [3], gone: [0, 2, 6, 7] }) }
      yield { say: 'The kitchen needs no stand. 2 + 3 + 6 = 11 pays for three, and that is worth 24.', tree: tree(rent, { now: [1], good: [3, 4, 5], gone: [0, 2, 6, 7] }) }
      yield { say: `From island 0 you reach everything and can pay for four stands. But its rating is only ${rating[0]}, and 12 is less.`, tree: tree(rent, { now: [0], pair: [3, 4, 6] }) }
      yield { say: 'No other island comes to 24 either. Return 24.', tree: tree(rent, { now: [1], good: [3, 4, 5] }) }
    },
  },
  hidden: [
    { name: 'One island', in: { ferryFrom: [-1], rent: [6], rating: [1000000000], budget: 6 }, breaks: 'Looking only at the islands beyond the kitchen. The kitchen island may have a stand too, and the budget may be used up completely.', catches: ['Leaves out the kitchen island'] },
    { name: 'Nothing to be had', in: { ferryFrom: [-1, 0], rent: [1000000000, 2], rating: [3, 5], budget: 1 }, breaks: 'Counting at least one stand for every kitchen. Nobody can pay the rent here.' },
    { name: 'A dear kitchen', in: { ferryFrom: [-1, 0, 0, 0], rent: [10, 3, 4, 3], rating: [5, 1, 1, 1], budget: 10 }, breaks: 'Insisting on a stand at the kitchen. It alone uses up the budget, while the three others fit in together.', catches: ['Wants a stand at the kitchen'] },
    { name: 'Two arms', in: { ferryFrom: [-1, 0, 0, 1, 2], rent: [9, 1, 2, 2, 1], rating: [4, 1, 1, 1, 1], budget: 6 }, breaks: 'Keeping only the better one of two arms. Together they give four stands.', catches: ['Takes only the best arm', 'Counts only islands one ferry away'] },
    { name: 'The dear ones come first', in: { ferryFrom: [-1, 0, 0, 0, 0], rent: [5, 3, 1, 1, 1], rating: [2, 1, 1, 1, 1], budget: 8 }, breaks: 'Taking the stands in the order of their numbers. Then 5 and 3 use up the budget, and the cheap ones stay away.', catches: ['Takes the stands in the order of their numbers'] },
    { name: 'More than one has to go', in: { ferryFrom: [-1, 0, 0, 0], rent: [1, 6, 6, 6], rating: [7, 1, 1, 1], budget: 8 }, breaks: 'Throwing out one stand at most. With one 6 less the rents still come to 13.', catches: ['Throws out only one stand'] },
    { name: 'Great names', in: { ferryFrom: [-1, 0, 1, 2], rent: [1, 1, 1, 1], rating: [999999999, 900000000, 3, 1000000000], budget: 1000000000 }, breaks: 'Multiplying in 32 bits. The worth is nearly 4 billion.', catches: ['Multiplies in 32 bits'] },
    { name: 'Everything is dear', in: { ferryFrom: [-1, 0, 0, 0, 0, 0], rent: [1000000000, 333333333, 1000000000, 333333333, 333333333, 1000000000], rating: [1000000000, 1, 2, 3, 4, 5], budget: 1000000000 }, breaks: 'Adding the rents in 32 bits. Before the three dear ones fall out they come to 4 billion, and the worth is 3 billion.', catches: ['Multiplies in 32 bits'] },
    { name: 'Two thousand by chance', size: 2000, make: (r, n) => isles(r, n, (i) => r.int(Math.max(0, i - 6), i - 1), 1e6, 1e9, 5e7), breaks: 'A bag that gets another sum than its stands have, after many of them were thrown out.', catches: ['Wants a stand at the kitchen', 'Throws out only one stand', 'Takes the stands in the order of their numbers'] },
    { name: 'Largest size, one long chain', size: 100000, make: (r, n) => isles(r, n, (i) => i - 1, 1e4, 1e9, 1e9), breaks: 'Collecting and sorting everything beyond each island. That is 5 billion rents.', catches: ['collect-for-every-kitchen'] },
    { name: 'Largest size, a bush at the end', size: 100000, make: (r, n) => isles(r, n, (i) => Math.min(i - 1, n >> 1), 1e9, 1e9, 1e9), breaks: 'Going through the bush of 50,000 islands again for each of the 50,000 islands before it.', catches: ['collect-for-every-kitchen'] },
    { name: 'Largest size, a comb', size: 100000, make: (r, n) => isles(r, n, (i) => (i % 2 ? i - 1 : Math.max(0, i - 2)), 9e3, 1e9, 1e9), breaks: 'Emptying the large bag into the small one. On this comb that moves up to 100,000 stands for each tooth.', catches: ['collect-for-every-kitchen'] },
    { name: 'Largest size, two ferries everywhere', size: 100000, make: (r, n) => isles(r, n, (i) => (i - 1) >> 1, 9e3, 1e9, 1e9), breaks: 'Two bags of the same size meet on every island. So half of the stands move each time, and nothing is thrown out.' },
    { name: 'Largest size, all from island 0', size: 100000, make: (r, n) => isles(r, n, () => 0, 1e9, 1e9, 1e9), breaks: 'Adding the rents of all bags in 32 bits before anything is thrown out.' },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5), dear = r.pick([4, 9, 30])
    return isles(r, n, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1), dear, n > 8 ? 1e9 : r.pick([9, 30, 400]), r.int(1, dear * Math.ceil(n / 2)))
  },
  worst: (n) => ({ ferryFrom: range(-1, n - 1), rent: range(0, n).map((i) => ((i * 37) % 101) + 1), rating: range(0, n).map((i) => (i % 7) + 1), budget: 1e9 }),

  approaches: [
    {
      id: 'collect-for-every-kitchen',
      name: 'Collect and sort the rents for every kitchen',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'Each island is collected once for every island before it. On a chain of 100,000 islands that makes 5 billion rents, and they have to be sorted too.',
      idea: [
        'Try each island as the kitchen. Walk to everything beyond it and write down the rents, its own one as well.',
        'What counts is only how many stands you get, not where they are. So take the cheapest first and go on as long as the budget lasts. Multiply by the rating and keep the largest result.',
      ],
      right: 'With the kitchen fixed, each stand is worth the same. If a choice leaves out a cheap stand and has a dearer one, swap them: the number stays, and the rents only get lower. So no choice has more stands than the one with the cheapest.',
      use: 'When the chains are short, or to check the quick way on small maps.',
      views: { tree: { type: 'tree', label: 'below each island: its rent' }, rents: { type: 'row', label: 'rents from the kitchen on, sorted' } },
      *steps({ ferryFrom, rent, rating, budget }) {
        const { tree, beyond } = sea(ferryFrom)
        let best = 0
        yield { at: 'begin', say: `Try every island as the kitchen. The budget is ${budget} each time.`, vars: { best }, tree: tree(rent), rents: { cells: [] } }
        for (let kitchen = 0; kitchen < rent.length; kitchen++) {
          const isle = beyond(kitchen).sort((a, b) => rent[a] - rent[b] || a - b)
          let left = budget, stands = 0
          while (stands < isle.length && rent[isle[stands]] <= left) left -= rent[isle[stands++]]
          const worth = rating[kitchen] * stands, better = worth > best
          if (better) best = worth
          yield { at: ['worth'], say: `Kitchen on ${kitchen}: ${many(stands, 'stand')} for ${budget - left}${stands < isle.length ? ', the next one is too dear' : ', and there are no more islands'}. ${rating[kitchen]} × ${stands} = ${worth}${better ? ', the best so far.' : '.'}`, vars: { kitchen, stands, best }, tree: tree(rent, { now: [kitchen].filter((v) => !isle.slice(0, stands).includes(v)), good: isle.slice(0, stands) }), rents: { cells: isle.map((v) => rent[v]), tone: { good: range(0, stands), bad: range(stands, isle.length) } } }
        }
        yield { at: 'end', say: `The best kitchen brings ${best}.`, vars: { best }, tree: tree(rent), rents: { cells: [] } }
        return best
      },
      code: {
        python: `
def best_worth(ferry_from, rent, rating, budget):
    further = [[] for _ in rent]
    for i in range(1, len(rent)):
        further[ferry_from[i]].append(i)
    best = 0                                      #@ begin
    for kitchen in range(len(rent)):
        beyond = [kitchen]
        for v in beyond:
            beyond.extend(further[v])
        left, stands = budget, 0
        for cost in sorted(rent[v] for v in beyond):
            if cost > left:
                break
            left -= cost
            stands += 1
        best = max(best, rating[kitchen] * stands)  #@ worth
    return best                                   #@ end
`,
        js: `
function bestWorth(ferryFrom, rent, rating, budget) {
  const further = rent.map(() => []);
  for (let i = 1; i < rent.length; i++) further[ferryFrom[i]].push(i);
  let best = 0;                                   //@ begin
  for (let kitchen = 0; kitchen < rent.length; kitchen++) {
    const beyond = [kitchen];
    for (const v of beyond) {
      for (const w of further[v]) beyond.push(w);
    }
    const rents = beyond.map((v) => rent[v]).sort((a, b) => a - b);
    let left = budget, stands = 0;
    while (stands < rents.length && rents[stands] <= left) left -= rents[stands++];
    best = Math.max(best, rating[kitchen] * stands); //@ worth
  }
  return best;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long bestWorth(int[] ferryFrom, int[] rent, int[] rating, int budget) {
    int n = rent.length;
    List<List<Integer>> further = new ArrayList<>();
    for (int i = 0; i < n; i++) further.add(new ArrayList<>());
    for (int i = 1; i < n; i++) further.get(ferryFrom[i]).add(i);
    int[] beyond = new int[n], rents = new int[n];
    long best = 0;                                //@ begin
    for (int kitchen = 0; kitchen < n; kitchen++) {
      int size = 1;
      beyond[0] = kitchen;
      for (int i = 0; i < size; i++) {
        rents[i] = rent[beyond[i]];
        for (int w : further.get(beyond[i])) beyond[size++] = w;
      }
      Arrays.sort(rents, 0, size);
      int left = budget, stands = 0;
      while (stands < size && rents[stands] <= left) left -= rents[stands++];
      best = Math.max(best, (long) rating[kitchen] * stands); //@ worth
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long bestWorth(const vector<int>& ferryFrom, const vector<int>& rent,
                    const vector<int>& rating, int budget) {
  int n = rent.size();
  vector<vector<int>> further(n);
  for (int i = 1; i < n; i++) further[ferryFrom[i]].push_back(i);
  long long best = 0;                             //@ begin
  vector<int> beyond, rents;
  for (int kitchen = 0; kitchen < n; kitchen++) {
    beyond = {kitchen};
    rents.clear();
    for (size_t i = 0; i < beyond.size(); i++) {
      int v = beyond[i];
      rents.push_back(rent[v]);
      for (int w : further[v]) beyond.push_back(w);
    }
    sort(rents.begin(), rents.end());
    int left = budget;
    size_t stands = 0;
    while (stands < rents.size() && rents[stands] <= left) left -= rents[stands++];
    best = max(best, (long long)rating[kitchen] * (long long)stands); //@ worth
  }
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'empty-the-small-bag',
      name: 'Hand bags inwards, the small one into the large one',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'A stand that changes its bag lands in one at least twice as large. So 100,000 stands make fewer than two million moves in all, and each of them takes up to 17 steps in the heap. Nothing is ever sorted.',
      idea: [
        'Go from the last island to island 0. Each one has a bag with the stands that are still in question: what came in from beyond, and its own. If the bag costs more than the budget, throw out the dearest stand until it fits. What is left are the most stands a kitchen can have here.',
        'Then hand the bag on to the island the ferry comes from. A stand that was thrown out never comes back, because there are even more to choose from further in.',
        'The bag is a heap with the dearest stand on top. To join two bags, take the stands out of the smaller one and put them into the larger one, whichever of the two islands it belongs to.',
      ],
      right: 'A stand is thrown out only when the cheaper ones in the bag cannot be paid together with it. All of those are still there for every kitchen further in, so it would not be taken there either. So each bag always holds the cheapest stands beyond its island, as many as the budget allows, and that is the best choice for this kitchen.',
      use: 'When each branch needs its own collection of things and the collections only grow together. The same pouring works with sets, maps and counters.',
      views: { tree: { type: 'tree', label: 'below each island: stands in its bag' }, bag: { type: 'row', label: 'this bag, dearest first' } },
      *steps({ ferryFrom, rent, rating, budget }) {
        const { tree } = sea(ferryFrom), n = rent.length, bags = rent.map(() => []), cost = Array(n).fill(0), notes = rent.map(() => '')
        let best = 0
        yield { at: 'begin', say: 'Begin with the last island. At first all bags are empty.', vars: { best }, tree: tree(notes), bag: { cells: [] } }
        for (let i = n - 1; i >= 0; i--) {
          const bag = bags[i].concat(rent[i]).sort((a, b) => b - a), all = cost[i] + rent[i]
          let out = 0
          cost[i] = all
          while (cost[i] > budget) cost[i] -= bag[out++]
          bags[i] = bag.slice(out)
          const stands = bags[i].length, worth = rating[i] * stands, better = worth > best
          const p = ferryFrom[i], whole = i > 0 && !bags[p].length
          if (better) best = worth
          notes[i] = String(stands)
          yield {
            at: ['own', ...(out ? ['out'] : []), 'worth', ...(whole && stands ? ['swap'] : []), ...(whole ? ['pour'] : [])],
            say: `Island ${i} adds its ${rent[i]}. ${out ? `${all} is over ${budget}, so ${bag.slice(0, out).join(' and ')} ${out === 1 ? 'falls' : 'fall'} out. ` : `${all} is not over ${budget}. `}${many(stands, 'stand')} × ${rating[i]} = ${worth}${better ? ', the best so far.' : '.'}${whole ? ` The whole bag goes on to ${p}.` : ''}`,
            vars: { i, best }, tree: tree(notes, { now: [i] }), bag: { cells: bag, tone: { bad: range(0, out), good: range(out, bag.length) } },
          }
          if (!i) break
          const own = bags[i].length, there = bags[p].length, swap = own > there
          bags[p] = bags[p].concat(bags[i]).sort((a, b) => b - a)
          cost[p] += cost[i]
          bags[i] = []
          notes[i] = ''
          if (bags[p].length) notes[p] = String(bags[p].length)
          if (!whole) yield { at: [...(swap ? ['swap'] : []), 'pour'], say: `The bag of ${i} has ${own}, that of ${p} has ${there}. ${Math.min(own, there) === 1 ? 'Only 1 stand is' : `Only ${Math.min(own, there)} stands are`} moved into the larger bag.`, vars: { i, best }, tree: tree(notes, { gone: [i], pair: [p] }), bag: { cells: [...bags[p]] } }
        }
        yield { at: 'end', say: `Island 0 was the last one. The largest worth is ${best}.`, vars: { best }, tree: tree(notes), bag: { cells: [] } }
        return best
      },
      code: {
        python: `
from heapq import heappop, heappush

def best_worth(ferry_from, rent, rating, budget):
    bags = [[] for _ in rent]                     #@ begin
    cost = [0] * len(rent)
    best = 0                                      #@ begin
    for i in range(len(rent) - 1, -1, -1):
        bag = bags[i]
        heappush(bag, -rent[i])                   #@ own
        cost[i] += rent[i]                        #@ own
        while cost[i] > budget:
            cost[i] += heappop(bag)               #@ out
        best = max(best, rating[i] * len(bag))    #@ worth
        if i == 0:
            break
        p = ferry_from[i]
        if len(bag) > len(bags[p]):
            bag, bags[p] = bags[p], bag           #@ swap
        for stand in bag:
            heappush(bags[p], stand)
        cost[p] += cost[i]                        #@ pour
        bags[i] = []
    return best                                   #@ end
`,
        js: `
function push(heap, x) {
  let i = heap.length;
  heap.push(x);
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (heap[up] >= x) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = x;
}

function pop(heap) {
  const top = heap[0], x = heap.pop(), size = heap.length;
  if (size === 0) return top;
  let i = 0;
  while (2 * i + 1 < size) {
    let kid = 2 * i + 1;
    if (kid + 1 < size && heap[kid + 1] > heap[kid]) kid++;
    if (heap[kid] <= x) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = x;
  return top;
}

function bestWorth(ferryFrom, rent, rating, budget) {
  const bags = rent.map(() => []);                //@ begin
  const cost = rent.map(() => 0);
  let best = 0;                                   //@ begin
  for (let i = rent.length - 1; i >= 0; i--) {
    let bag = bags[i];
    push(bag, rent[i]);                           //@ own
    cost[i] += rent[i];                           //@ own
    while (cost[i] > budget) cost[i] -= pop(bag); //@ out
    best = Math.max(best, rating[i] * bag.length); //@ worth
    if (i === 0) break;
    const p = ferryFrom[i];
    if (bag.length > bags[p].length) {
      [bag, bags[p]] = [bags[p], bag];            //@ swap
    }
    for (const stand of bag) push(bags[p], stand);
    cost[p] += cost[i];                           //@ pour
    bags[i] = [];
  }
  return best;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long bestWorth(int[] ferryFrom, int[] rent, int[] rating, int budget) {
    int n = rent.length;
    List<PriorityQueue<Integer>> bags = new ArrayList<>(); //@ begin
    for (int i = 0; i < n; i++) bags.add(null);
    long[] cost = new long[n];
    long best = 0;                                //@ begin
    for (int i = n - 1; i >= 0; i--) {
      PriorityQueue<Integer> bag = bags.get(i);
      if (bag == null) bag = new PriorityQueue<>(Comparator.reverseOrder());
      bag.add(rent[i]);                           //@ own
      cost[i] += rent[i];                         //@ own
      while (cost[i] > budget) cost[i] -= bag.poll(); //@ out
      best = Math.max(best, (long) rating[i] * bag.size()); //@ worth
      if (i == 0) break;
      int p = ferryFrom[i];
      PriorityQueue<Integer> other = bags.get(p);
      if (other == null || bag.size() > other.size()) {
        PriorityQueue<Integer> large = bag;       //@ swap
        bag = other;
        other = large;
      }
      if (bag != null) other.addAll(bag);
      bags.set(p, other);
      cost[p] += cost[i];                         //@ pour
      bags.set(i, null);
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <vector>
using namespace std;

long long bestWorth(const vector<int>& ferryFrom, const vector<int>& rent,
                    const vector<int>& rating, int budget) {
  int n = rent.size();
  vector<priority_queue<int>> bags(n);            //@ begin
  vector<long long> cost(n, 0);
  long long best = 0;                             //@ begin
  for (int i = n - 1; i >= 0; i--) {
    priority_queue<int>& bag = bags[i];
    bag.push(rent[i]);                            //@ own
    cost[i] += rent[i];                           //@ own
    while (cost[i] > budget) {
      cost[i] -= bag.top();                       //@ out
      bag.pop();                                  //@ out
    }
    best = max(best, (long long)rating[i] * (long long)bag.size()); //@ worth
    if (i == 0) break;
    int p = ferryFrom[i];
    if (bag.size() > bags[p].size()) {
      swap(bag, bags[p]);                         //@ swap
    }
    while (!bag.empty()) {
      bags[p].push(bag.top());
      bag.pop();
    }
    cost[p] += cost[i];                           //@ pour
  }
  return best;                                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Wants a stand at the kitchen',
      js: `
function bestWorth(ferryFrom, rent, rating, budget) {
  let best = 0;
  const bags = rent.map((x) => [x]);
  for (let i = rent.length - 1; i >= 0; i--) {
    if (i) bags[ferryFrom[i]].push(...bags[i]);
    let left = budget - rent[i], stands = 1;
    if (left < 0) continue;
    const others = bags[i].slice(1).sort((a, b) => a - b);
    for (const x of others) { if (x > left) break; left -= x; stands++; }
    best = Math.max(best, rating[i] * stands);
  }
  return best;
}
`,
    },
    {
      name: 'Leaves out the kitchen island',
      js: `
function bestWorth(ferryFrom, rent, rating, budget) {
  let best = 0;
  const bags = rent.map(() => []);
  for (let i = rent.length - 1; i >= 0; i--) {
    const rents = [...bags[i]].sort((a, b) => a - b);
    let left = budget, stands = 0;
    for (const x of rents) { if (x > left) break; left -= x; stands++; }
    best = Math.max(best, rating[i] * stands);
    if (i) bags[ferryFrom[i]].push(...bags[i], rent[i]);
  }
  return best;
}
`,
    },
    {
      name: 'Counts only islands one ferry away',
      js: `
function bestWorth(ferryFrom, rent, rating, budget) {
  let best = 0;
  const bags = rent.map((x) => [x]);
  for (let i = 1; i < rent.length; i++) bags[ferryFrom[i]].push(rent[i]);
  bags.forEach((bag, i) => {
    let left = budget, stands = 0;
    for (const x of bag.sort((a, b) => a - b)) { if (x > left) break; left -= x; stands++; }
    best = Math.max(best, rating[i] * stands);
  });
  return best;
}
`,
    },
    {
      name: 'Takes only the best arm',
      js: `
function bestWorth(ferryFrom, rent, rating, budget) {
  let best = 0;
  const arm = rent.map(() => []);
  for (let i = rent.length - 1; i >= 0; i--) {
    const bag = [];
    let left = budget;
    for (const x of [...arm[i], rent[i]].sort((a, b) => a - b)) { if (x > left) break; left -= x; bag.push(x); }
    best = Math.max(best, rating[i] * bag.length);
    if (i && bag.length > arm[ferryFrom[i]].length) arm[ferryFrom[i]] = bag;
  }
  return best;
}
`,
    },
    {
      name: 'Takes the stands in the order of their numbers',
      js: `
function bestWorth(ferryFrom, rent, rating, budget) {
  let best = 0;
  const bags = rent.map((x) => [x]);
  for (let i = rent.length - 1; i >= 0; i--) {
    let left = budget, stands = 0;
    for (const x of bags[i]) if (x <= left) { left -= x; stands++; }
    best = Math.max(best, rating[i] * stands);
    if (i) bags[ferryFrom[i]].splice(1, 0, ...bags[i]);
  }
  return best;
}
`,
    },
    {
      name: 'Throws out only one stand',
      js: `
function bestWorth(ferryFrom, rent, rating, budget) {
  let best = 0;
  const bags = rent.map(() => []), cost = rent.map(() => 0);
  for (let i = rent.length - 1; i >= 0; i--) {
    const bag = [...bags[i], rent[i]].sort((a, b) => a - b);
    cost[i] += rent[i];
    if (cost[i] > budget) cost[i] -= bag.pop();
    best = Math.max(best, rating[i] * bag.length);
    if (i) { bags[ferryFrom[i]].push(...bag); cost[ferryFrom[i]] += cost[i]; }
  }
  return best;
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function bestWorth(ferryFrom, rent, rating, budget) {
  let best = 0;
  const bags = rent.map((x) => [x]);
  for (let i = rent.length - 1; i >= 0; i--) {
    let left = budget, stands = 0;
    for (const x of bags[i].sort((a, b) => a - b)) { if (x > left) break; left -= x; stands++; }
    best = Math.max(best, Math.imul(rating[i], stands));
    if (i) bags[ferryFrom[i]].push(...bags[i]);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'A stand at the kitchen by habit', text: 'The kitchen only has to exist. If the rent on its island is high, it is better to leave it without a stand and pay for two cheap ones further out.', wrong: 'Wants a stand at the kitchen', shows: { ferryFrom: [-1, 0, 0], rent: [9, 4, 5], rating: [6, 1, 1], budget: 9 } },
    { title: 'Throwing out with if instead of while', text: 'After two bags have been joined they can be far over the budget. One stand less may not be enough, so go on until the sum fits.', wrong: 'Throws out only one stand', shows: { ferryFrom: [-1, 0, 0, 0], rent: [7, 5, 5, 4], rating: [2, 1, 1, 1], budget: 9 } },
    { title: 'Always emptying the outer bag', text: 'The bag from beyond is often the large one, above all on a long chain. Whoever empties it each time moves everything again on every island. That is as slow as collecting anew. Compare the sizes first, and swap the bags if needed.' },
    { title: 'Numbers that are too small', text: 'A rating of a billion and three stands is more than 32 bits can hold. And at island 0 the rents of up to 99,999 bags are added before the first stand falls out. Both need 64 bits.' },
  ],
  questions: [
    { q: 'Why is no stand moved too often?', a: 'A stand only moves when its bag is the smaller one, so afterwards its bag is at least twice as large. If nothing were thrown out, that could happen 16 times at most. Every stand that falls out makes its bag smaller again, but each does that only once. All of them together add fewer than two moves for each stand.' },
    { q: 'Can a stand that was thrown out become useful again?', a: 'No. It went because the cheaper ones with it were too much for the budget. Further in there are the same cheaper ones, and maybe more. The budget does not grow.' },
    { q: 'Are there heaps that can be joined faster?', a: 'Yes, leftist heaps and others join two bags in about 17 steps, whatever their sizes. Then the whole task takes O(n log n). They need a structure of your own, while the small bag into the large one works with the heap every language has.' },
    { q: 'Does it have to go from the last number to the first?', a: 'Any order in which an island comes after all those beyond it is fine. As every ferry starts at a smaller number, going down the numbers is such an order.' },
    { q: 'What if each stand had a worth of its own?', a: 'Then the cheapest ones are not always the best, and throwing out for good is no longer safe. That is the problem of packing a bag, which needs a table over the budget.' },
  ],
  related: ['smallest-missing-number-below-every-node', 'different-colours-below-every-node', 'courses-before-their-deadline', 'k-ways-from-the-top-that-collect-the-most'],
}
