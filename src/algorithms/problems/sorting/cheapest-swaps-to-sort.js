const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const few = (xs) => (xs.length > 5 ? `${xs.slice(0, 4).join(', ')} and ${xs.length - 4} more` : listed(xs))
const often = (k) => (k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`)
const sumOf = (xs) => xs.reduce((a, b) => a + b, 0)
const byWeight = (row) => [...row].sort((a, b) => a - b)

export default {
  rank: 7002,
  title: 'Cheapest swaps to sort',
  known: ['cycles of a permutation'],
  also: ['sorting with weighted swaps', 'minimum cost to sort by swaps', 'swap cost is the sum', 'weighted transposition sort'],
  level: 'hard',
  sections: ['graph-search', 'greedy'],
  parts: { sorting: 'swaps-and-flips' },
  tags: ['cycle finding', 'sorting', 'greedy', 'graph'],
  topics: ['sorting', 'graphs'],
  about: 'Heavy statues change places in pairs, and each swap costs as much as the two weigh. Put them in order for the lowest price.',

  task: [
    'Statues stand on a row of plinths in a park. `statues` holds their weights from left to right, and no two weigh the same. They should stand by weight, the lightest on the far left.',
    'A crane swaps two statues at a time, and the two may be far apart. For one swap the company charges as many coins as the two statues weigh together.',
    'Return the lowest price for which all statues get to their places. If they already stand in order, that is 0.',
  ],
  call: {
    name: 'lowestPrice',
    takes: { statues: { type: 'int[]', label: 'Weights from left to right', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 8 } },
    gives: 'long',
    valid: ({ statues }) => (new Set(statues).size === statues.length ? undefined : 'No two statues may weigh the same.'),
  },
  examples: [
    { in: { statues: [12, 3, 47, 50, 44, 40] }, out: 251, why: 'Swapping 12 and 3 costs 15. The four heavy ones cost 236 more, if the light 3 comes over, takes part in each swap and goes home at the end.' },
    { in: { statues: [14, 6, 20, 17] }, out: 57, why: 'Two swaps do it, 14 with 6 and 20 with 17. Together that is 20 + 37.' },
    { in: { statues: [5, 11, 19] }, out: 0, why: 'All three stand rightly, so nothing is lifted.' },
  ],
  limits: [
    { is: '1 to 200,000 statues', so: 'Looking for the right statue by walking along the row costs 20 billion steps. You need to know at once where each one stands.' },
    { is: 'Each weight between 1 and 1,000,000,000', so: 'The price can reach 400,000,000,000,000. It needs 64 bits.' },
  ],
  hints: [
    'Which statue stands in the place of which? Follow that from one to the next. Where do you get to, and do the statues you meet have anything to do with the others?',
    'Some statues have to be lifted more than once. Which of them would you choose for it?',
    'The cheapest helper does not have to come from the same group. But what does it cost to fetch it and to bring it back?',
  ],
  asks: {
    views: { statues: { type: 'row', label: 'statues', index: false } },
    *steps({ statues }) {
      const draw = (say, cells, tone = {}) => ({ say, statues: { cells, tone } })
      yield draw('Six statues. The number is the weight.', statues)
      yield draw('A swap may reach over any distance. Swapping 47 and 40 costs 47 + 40 = 87 coins.', statues, { now: [2, 5] })
      yield draw('After that 40 stands rightly, but 47 does not yet.', [12, 3, 40, 50, 44, 47], { good: [2], bad: [5] })
      yield draw('Filling the places from left to right like this costs 293 coins. That sorts the row, but for too much money.', byWeight(statues), { kept: range(0, 6) })
      yield draw('It can be done for 251 coins and not for less. Return only the price, not the swaps.', byWeight(statues), { good: range(0, 6) })
    },
  },
  hidden: [
    { name: 'A single statue', in: { statues: [42] }, breaks: 'Charging for a statue that has nobody to change places with. It stands rightly and costs nothing.' },
    { name: 'All four in one ring', in: { statues: [9, 21, 7, 16] }, breaks: 'Putting the right statue on each place from the left. The heavy 21 is then lifted twice, where the light 7 could do it.', catches: ['Fills the places from left to right'] },
    { name: 'Help that is too dear', in: { statues: [8, 31, 30] }, breaks: 'Fetching the lightest statue in any case. 30 and 31 need one swap, and no helper makes that cheaper.', catches: ['Always borrows the lightest of all'] },
    { name: 'The lightest one comes to help', in: { statues: [1, 91, 92, 93, 90] }, breaks: 'Staying inside the ring of four heavy statues. 1 costs next to nothing, even with the way there and back.', catches: ['Never borrows the lightest of all', 'Fills the places from left to right'] },
    { name: 'The way back has a price', in: { statues: [10, 23, 25, 27, 21] }, breaks: 'Forgetting that the helper has to go home. With the way back the help costs 167 and not 136, and the four do it alone for 138.', catches: ['Leaves the helper where it is', 'Always borrows the lightest of all'] },
    { name: 'One ring needs help, one does not', in: { statues: [10, 12, 13, 11, 61, 63, 60, 62] }, breaks: 'Deciding once for the whole row. The light ring of three works alone, and the heavy ring of four borrows the 10.', catches: ['Decides once for the whole row', 'Never borrows the lightest of all', 'Always borrows the lightest of all'] },
    { name: 'A pair and a heavy ring', in: { statues: [2, 19, 15, 72, 73, 74, 71] }, breaks: 'Taking the helper to all rings or to none. 15 and 19 need one swap, and only the four behind them want the 2.', catches: ['Decides once for the whole row', 'Never borrows the lightest of all', 'Always borrows the lightest of all'] },
    { name: 'Three of the heaviest', in: { statues: [1000000000, 999999998, 999999999] }, breaks: 'Adding up in 32 bits. Four lifts of about a billion make 3,999,999,995, and that no longer fits.' },
    { name: 'Lightest and heaviest', in: { statues: [1000000000, 1, 2] }, breaks: 'Lifting the billion twice. The 1 moves from place to place, and the heavy one flies only a single time.', catches: ['Fills the places from left to right'] },
    { name: 'Already in order', in: { statues: [2, 3, 5, 8, 13] }, breaks: 'Adding the price of a helper for statues that do not have to move.' },
    { name: 'Two thousand by chance', size: 2000, make: (r, n) => ({ statues: [1, ...r.shuffle(r.list(n - 1, (i) => 400000 + 7 * i + r.int(0, 6)))] }), breaks: 'Never fetching the 1. It stands at home, and every larger ring is cheaper with it.', catches: ['Never borrows the lightest of all', 'Fills the places from left to right'] },
    { name: 'Many pairs and one long ring', size: 2000, make: (r, n) => { const pairs = (n - 1) >> 2, w = r.list(n - 1, (i) => 200000 + 9 * i + r.int(0, 8)), long = w.slice(2 * pairs); return { statues: [1, ...w.slice(0, 2 * pairs).map((_, i) => w[i ^ 1]), ...long.slice(1), long[0]] } }, breaks: 'One decision for the whole row. 499 pairs need no helper, and the ring of 1,001 saves more than 200 million with one.', catches: ['Decides once for the whole row', 'Never borrows the lightest of all', 'Always borrows the lightest of all'] },
    { name: 'Largest size, one ring of heavy ones', size: 200000, make: (r, n) => ({ statues: r.list(n, (i) => 1000000000 - ((2 * n - 2 - i) % n)) }), want: ({ statues }) => sumOf(statues) + (statues.length - 2) * statues.reduce((a, b) => Math.min(a, b)), breaks: 'Searching the row for each statue that is needed next. And the price is about 400 trillion, far more than 32 bits.', catches: ['make-the-swaps'] },
    { name: 'Largest size, backwards', size: 200000, make: (r, n) => ({ statues: r.list(n, (i) => 3 * (n - i) + 1) }), want: ({ statues }) => sumOf(statues), breaks: 'Copying or searching the whole row for every ring. Here there are 100,000 rings of two.', catches: ['make-the-swaps'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Searching the row for every statue: 200,000 searches of 100,000 places on average.', catches: ['make-the-swaps'] },
  ],
  // A light one among heavy ones, so that it often pays to borrow it
  random(r, n = r.int(1, 8)) {
    if (n > 8) return { statues: r.shuffle(r.list(n, (i) => 4000 * i + r.int(1, 4000))) }
    const from = r.pick([3, 10, 10, 30, 60]), heavy = r.list(n - 1, (i) => from + 3 * i + r.int(0, 2)), light = r.int(1, 2 + (from >> 2))
    if (n > 6 && r.chance(0.5)) { const [a, b, c, ...rest] = heavy; return { statues: [light, b, a, ...rest, c] } }
    return { statues: r.chance(0.5) ? r.shuffle([light, ...heavy]) : [light, ...r.shuffle(heavy)] }
  },
  worst: (n) => ({ statues: Array.from({ length: n }, (_, i) => (i === n - 1 ? 1 : i + 2)) }),

  approaches: [
    {
      id: 'make-the-swaps',
      name: 'Make the swaps and add up the bill',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Before each swap the row is searched for the statue that belongs here. With one long ring that is up to 600,000 searches of up to 200,000 places.',
      idea: [
        'Take a place with a wrong statue and ask which one belongs there. That one stands in the place of another, and so on, until you are back. These statues form a ring and can sort out their places among themselves.',
        'Let one of them be the helper. It always changes places with the statue that belongs where the helper stands. So each swap brings one statue home, and only the helper is lifted again and again. It should be the lightest of the ring.',
        'Perhaps a guest is cheaper still. Put the lightest statue of all in place of the lightest of the ring, let it do the work, and it ends up at home by itself. Do both on paper and pay the smaller bill.',
      ],
      right: 'Every swap with the helper brings one statue to its final place, and the last one brings the helper home too, so no swap is wasted. All others are lifted just once, which nobody can avoid, and the rest is done by the lightest one. Both plans are really carried out here, so the two bills are right to the last coin. The ring with the lightest statue of all comes first, because that one belongs on the far left. After that it always stands at home and can be lent out.',
      use: 'When the list of swaps is wanted and the row has no more than a few thousand statues.',
      views: { row: { type: 'row', label: 'row', index: false }, goal: { type: 'row', label: 'in order', index: false } },
      *steps({ statues }) {
        const goal = byWeight(statues), n = goal.length, home = () => range(0, n).filter((i) => row[i] === goal[i])
        let row = [...statues], total = 0
        yield { at: 'goal', say: home().length === n ? 'The row is in order already.' : `Below stands the row as it should be. ${home().length ? 'The violet ones are where they belong already.' : 'Nobody is in the right place yet.'}`, vars: { total }, row: { cells: [...row], tone: { kept: home() } }, goal: { cells: goal } }
        const pay = function* (cells, place, price, mark, done) {
          while (cells[place] !== goal[place]) {
            const other = cells.indexOf(goal[place]), helper = cells[place], guest = cells[other]
            price += helper + guest;
            [cells[place], cells[other]] = [guest, helper]
            const back = cells[other] === goal[other]
            yield { at: [...mark, 'swap'], say: `${guest} belongs where ${helper} stands: swap them for ${helper + guest} coins. ${back ? `${helper} is home as well. That makes ${price}${done(price)}` : `${price} so far.`}`, vars: { total, price }, row: { cells: [...cells], tone: { kept: range(0, n).filter((i) => cells[i] === goal[i] && i !== place && i !== other), good: [place, ...(back ? [other] : [])], now: back ? [] : [other] } } }
            place = other
          }
          return price
        }
        for (let start = 0; start < n; start++) {
          if (row[start] === goal[start]) continue
          const places = []
          for (let p = start; !places.includes(p); p = row.indexOf(goal[p])) places.push(p)
          const best = places.reduce((a, b) => (row[b] < row[a] ? b : a)), at = row.indexOf(goal[0]), ring = places.map((p) => row[p])
          yield { at: 'ring', say: `${few(ring)} stand in each other’s places. ${row[best]}, the lightest of them, begins as the helper.`, vars: { total }, row: { cells: [...row], tone: { kept: home(), pair: places.filter((p) => p !== best), now: [best] } } }
          const lent = [...row], alone = at === best, own = yield* pay(row, best, 0, [], () => (alone ? '.' : ' for the ring alone.'))
          let price = own
          if (!alone) {
            price = lent[best] + lent[at];
            [lent[best], lent[at]] = [lent[at], lent[best]]
            yield { at: 'lend', say: `Now the other plan. ${lent[best]}, the lightest of all, comes over and stands in for ${lent[at]}. That costs ${price} coins.`, vars: { total, price }, row: { cells: [...lent], tone: { kept: range(0, n).filter((i) => lent[i] === goal[i]), pair: [...places.filter((p) => p !== best), at], now: [best] } } }
            price = yield* pay(lent, best, price, ['lend'], (p) => (p < own ? `, less than ${own}.` : p === own ? ', just as much.' : `, more than ${own}.`))
          }
          total += Math.min(own, price)
        }
        yield { at: [...(total ? ['add'] : []), 'end'], say: `${total ? `All rings are done. The cheaper bills add up to ${total} coins` : 'Nothing was lifted, so the price is 0'}.`, vars: { total }, row: { cells: goal, tone: { good: range(0, n) } } }
        return total
      },
      code: {
        python: `
def pay(row, goal, place, price):
    while row[place] != goal[place]:
        other = row.index(goal[place])                   #@ swap
        price += row[place] + row[other]                 #@ swap
        row[place], row[other] = row[other], row[place]  #@ swap
        place = other                                    #@ swap
    return price

def lowest_price(statues):
    row, goal, total = list(statues), sorted(statues), 0 #@ goal
    for start in range(len(row)):
        if row[start] == goal[start]:
            continue
        best, place = start, row.index(goal[start])      #@ ring
        while place != start:                            #@ ring
            if row[place] < row[best]:                   #@ ring
                best = place                             #@ ring
            place = row.index(goal[place])               #@ ring
        lent, at = list(row), row.index(goal[0])         #@ ring
        own = pay(row, goal, best, 0)
        price = lent[best] + lent[at]                    #@ lend
        lent[best], lent[at] = lent[at], lent[best]      #@ lend
        price = pay(lent, goal, best, price)             #@ lend
        total += min(own, price)                         #@ add
    return total                                         #@ end
`,
        js: `
function pay(row, goal, place, price) {
  while (row[place] !== goal[place]) {
    const other = row.indexOf(goal[place]);              //@ swap
    price += row[place] + row[other];                    //@ swap
    [row[place], row[other]] = [row[other], row[place]]; //@ swap
    place = other;                                       //@ swap
  }
  return price;
}

function lowestPrice(statues) {
  const row = [...statues];                              //@ goal
  const goal = [...statues].sort((a, b) => a - b);       //@ goal
  let total = 0;                                         //@ goal
  for (let start = 0; start < row.length; start++) {
    if (row[start] === goal[start]) continue;
    let best = start, place = row.indexOf(goal[start]);  //@ ring
    while (place !== start) {                            //@ ring
      if (row[place] < row[best]) best = place;          //@ ring
      place = row.indexOf(goal[place]);                  //@ ring
    }
    const lent = [...row], at = row.indexOf(goal[0]);    //@ ring
    const own = pay(row, goal, best, 0);
    let price = lent[best] + lent[at];                   //@ lend
    [lent[best], lent[at]] = [lent[at], lent[best]];     //@ lend
    price = pay(lent, goal, best, price);                //@ lend
    total += Math.min(own, price);                       //@ add
  }
  return total;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int find(int[] row, int weight) {
    int place = 0;
    while (row[place] != weight) place++;
    return place;
  }

  static void swap(int[] row, int a, int b) {
    int weight = row[a];                                 //@ swap
    row[a] = row[b];                                     //@ swap
    row[b] = weight;                                     //@ swap
  }

  static long pay(int[] row, int[] goal, int place, long price) {
    while (row[place] != goal[place]) {
      int other = find(row, goal[place]);                //@ swap
      price += row[place] + row[other];                  //@ swap
      swap(row, place, other);                           //@ swap
      place = other;                                     //@ swap
    }
    return price;
  }

  static long lowestPrice(int[] statues) {
    int[] row = statues.clone(), goal = statues.clone(); //@ goal
    Arrays.sort(goal);                                   //@ goal
    long total = 0;                                      //@ goal
    for (int start = 0; start < row.length; start++) {
      if (row[start] == goal[start]) continue;
      int best = start, place = find(row, goal[start]);  //@ ring
      while (place != start) {                           //@ ring
        if (row[place] < row[best]) best = place;        //@ ring
        place = find(row, goal[place]);                  //@ ring
      }
      int[] lent = row.clone();                          //@ ring
      int at = find(row, goal[0]);                       //@ ring
      long own = pay(row, goal, best, 0);
      long price = lent[best] + lent[at];                //@ lend
      swap(lent, best, at);                              //@ lend
      price = pay(lent, goal, best, price);              //@ lend
      total += Math.min(own, price);                     //@ add
    }
    return total;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int place_of(const vector<int>& row, int weight) {
  return find(row.begin(), row.end(), weight) - row.begin();
}

long long pay(vector<int>& row, const vector<int>& goal, int place, long long price) {
  while (row[place] != goal[place]) {
    int other = place_of(row, goal[place]);              //@ swap
    price += row[place] + row[other];                    //@ swap
    swap(row[place], row[other]);                        //@ swap
    place = other;                                       //@ swap
  }
  return price;
}

long long lowestPrice(const vector<int>& statues) {
  vector<int> row = statues, goal = statues;             //@ goal
  sort(goal.begin(), goal.end());                        //@ goal
  long long total = 0;                                   //@ goal
  for (int start = 0; start < (int)row.size(); start++) {
    if (row[start] == goal[start]) continue;
    int best = start, place = place_of(row, goal[start]);   //@ ring
    while (place != start) {                             //@ ring
      if (row[place] < row[best]) best = place;          //@ ring
      place = place_of(row, goal[place]);                //@ ring
    }
    vector<int> lent = row;                              //@ ring
    int at = place_of(row, goal[0]);                     //@ ring
    long long own = pay(row, goal, best, 0);
    long long price = lent[best] + lent[at];             //@ lend
    swap(lent[best], lent[at]);                          //@ lend
    price = pay(lent, goal, best, price);                //@ lend
    total += min(own, price);                            //@ add
  }
  return total;                                          //@ end
}
`,
      },
    },
    {
      id: 'count-the-lifts',
      name: 'Count how often each statue is lifted',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting 200,000 places takes about 3.5 million comparisons. Each place then belongs to one ring and is visited once, and two sums decide about each ring.',
      idea: [
        'Do not think of swaps but of lifts: the price is the sum of all lifted weights. Each statue that stands wrong is lifted at least once, there is no way around that.',
        'A ring of 4 statues needs 3 swaps, and that is 6 lifts. One lift for each statue makes 4, so 2 more are left. The lightest statue of the ring should take them all.',
        'Or the lightest statue of all comes as a guest. The ring is then larger by one, and there is one swap to fetch the guest and one to bring it back. The lightest of the ring is lifted twice, and the guest once more than the ring has statues. Compare the two sums for each ring.',
      ],
      right: 'A swap can only join two rings or cut one in two. So a ring of k statues that stays alone needs k − 1 swaps or more. That is 2k − 2 lifts: one for each statue, and k − 2 more that cost at least the lightest of the ring each. If statues from outside take part, two rings have to be joined first, which costs two swaps more. At the joining a statue of the ring is carried out of it and has to come back, so one of them is lifted twice, at best the lightest. None of the other lifts costs less than the lightest of all. Both sums reach these bounds exactly, so nothing is cheaper.',
      use: 'For every size. The same two sums also tell you which statue has to do the work.',
      views: { statues: { type: 'row', label: 'statues', index: false }, own: { type: 'row', label: 'lifts, when the ring stays alone', index: false }, lent: { type: 'row', label: 'lifts, when the lightest of all helps', index: false } },
      *steps({ statues }) {
        const n = statues.length, order = [...statues.keys()].sort((a, b) => statues[a] - statues[b]), lightest = statues[order[0]], seen = Array(n).fill(false), blank = Array(n).fill(''), done = []
        let total = 0
        yield { at: 'sort', say: `${lightest} is the lightest of all${n > 1 ? ', perhaps it can help the others' : ', and the only one'}. Now find the rings: who stands in whose place?`, vars: { total }, statues: { cells: statues, tone: { now: [order[0]] } }, own: { cells: blank }, lent: { cells: blank } }
        for (let start = 0; start < n; start++) {
          if (seen[start]) continue
          const ring = []
          for (let place = start; !seen[place]; place = order[place]) { seen[place] = true; ring.push(place) }
          const size = ring.length, sum = sumOf(ring.map((i) => statues[i])), at = ring.reduce((a, b) => (statues[b] < statues[a] ? b : a)), least = statues[at], own = sum + (size - 2) * least, price = sum + least + (size + 1) * lightest, guest = order[0]
          const before = [...done]
          done.push(...ring)
          if (size === 1) { yield { at: ['ring', 'own', 'lent', 'add'], say: `${statues[start]} stands where it belongs. It is a ring of its own and is not lifted.`, vars: { sum, size, total }, statues: { cells: statues, tone: { kept: before, good: ring } }, own: { cells: blank.map((_, i) => (i === start ? 0 : '')), tone: { good: ring } }, lent: { cells: blank } }; continue }
          const mine = blank.map((_, i) => (!ring.includes(i) ? '' : i === at ? size - 1 : 1)), rest = ring.filter((i) => i !== at), extra = size > 2 ? ` + ${size > 3 ? `${size - 2} · ` : ''}${least}` : ''
          yield { at: ['ring', 'own'], say: `Ring of ${size}: ${few(ring.map((i) => statues[i]))}. ${size === 2 ? `One swap, each is lifted once: ${own}` : `If ${least} works, it is lifted ${often(size - 1)}, the others once: ${sum}${extra} = ${own}`}.`, vars: { sum, least, size, own, total }, statues: { cells: statues, tone: { kept: before, pair: rest, now: [at] } }, own: { cells: mine, tone: { pair: rest, now: [at] } }, lent: { cells: blank } }
          total += Math.min(own, price)
          if (at === guest) { yield { at: ['lent', 'add'], say: `${least} is the lightest of all, so nobody could do it cheaper. ${total} coins so far.`, vars: { sum, least, size, own, total }, statues: { cells: statues, tone: { kept: before, good: ring } }, own: { cells: mine, tone: { good: ring } }, lent: { cells: blank } }; continue }
          const help = blank.map((_, i) => (i === guest ? size + 1 : i === at ? 2 : ring.includes(i) ? 1 : '')), cheaper = price < own
          yield { at: ['lent', 'add'], say: `If ${lightest} helps, it is lifted ${often(size + 1)}, ${least} twice, the other${size > 2 ? 's' : ''} once: ${sum} + ${least} + ${size + 1} · ${lightest} = ${price}. ${cheaper ? 'That is cheaper' : price === own ? 'The same price' : 'That is dearer'}. ${total} so far.`, vars: { sum, least, size, own, lent: price, total }, statues: { cells: statues, tone: { kept: before.filter((i) => i !== guest), pair: ring, now: [guest] } }, own: { cells: mine, tone: { [cheaper ? 'gone' : 'good']: ring } }, lent: { cells: help, tone: { [cheaper ? 'good' : 'gone']: [...ring, guest] } } }
        }
        yield { at: 'end', say: `All rings are seen. The lowest price is ${total}.`, vars: { total }, statues: { cells: statues, tone: { good: range(0, n) } }, own: { cells: blank }, lent: { cells: blank } }
        return total
      },
      code: {
        python: `
def lowest_price(statues):
    n, total = len(statues), 0                           #@ sort
    order = sorted(range(n), key=lambda i: statues[i])   #@ sort
    lightest, seen = statues[order[0]], [False] * n      #@ sort
    for start in range(n):
        if seen[start]:
            continue
        place, sum, least, size = start, 0, statues[start], 0   #@ ring
        while not seen[place]:                           #@ ring
            seen[place] = True                           #@ ring
            sum += statues[place]                        #@ ring
            least = min(least, statues[place])           #@ ring
            size += 1                                    #@ ring
            place = order[place]                         #@ ring
        own = sum + (size - 2) * least                   #@ own
        lent = sum + least + (size + 1) * lightest       #@ lent
        total += min(own, lent)                          #@ add
    return total                                         #@ end
`,
        js: `
function lowestPrice(statues) {
  const n = statues.length;                              //@ sort
  const order = [...statues.keys()].sort((a, b) => statues[a] - statues[b]);   //@ sort
  const lightest = statues[order[0]], seen = new Array(n).fill(false);   //@ sort
  let total = 0;                                         //@ sort
  for (let start = 0; start < n; start++) {
    if (seen[start]) continue;
    let sum = 0, least = statues[start], size = 0;       //@ ring
    for (let place = start; !seen[place]; place = order[place]) {   //@ ring
      seen[place] = true;                                //@ ring
      sum += statues[place];                             //@ ring
      least = Math.min(least, statues[place]);           //@ ring
      size++;                                            //@ ring
    }
    const own = sum + (size - 2) * least;                //@ own
    const lent = sum + least + (size + 1) * lightest;    //@ lent
    total += Math.min(own, lent);                        //@ add
  }
  return total;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long lowestPrice(int[] statues) {
    int n = statues.length;                              //@ sort
    long[] order = new long[n];                          //@ sort
    for (int i = 0; i < n; i++) order[i] = (long) statues[i] * n + i;   //@ sort
    Arrays.sort(order);                                  //@ sort
    long lightest = order[0] / n, total = 0;             //@ sort
    boolean[] seen = new boolean[n];                     //@ sort
    for (int start = 0; start < n; start++) {
      if (seen[start]) continue;
      long sum = 0, least = statues[start], size = 0;    //@ ring
      for (int place = start; !seen[place]; place = (int) (order[place] % n)) {   //@ ring
        seen[place] = true;                              //@ ring
        sum += statues[place];                           //@ ring
        least = Math.min(least, statues[place]);         //@ ring
        size++;                                          //@ ring
      }
      long own = sum + (size - 2) * least;               //@ own
      long lent = sum + least + (size + 1) * lightest;   //@ lent
      total += Math.min(own, lent);                      //@ add
    }
    return total;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

long long lowestPrice(const vector<int>& statues) {
  int n = statues.size();                                //@ sort
  vector<int> order(n);                                  //@ sort
  iota(order.begin(), order.end(), 0);                   //@ sort
  sort(order.begin(), order.end(), [&](int a, int b) { return statues[a] < statues[b]; });   //@ sort
  long long lightest = statues[order[0]], total = 0;     //@ sort
  vector<bool> seen(n, false);                           //@ sort
  for (int start = 0; start < n; start++) {
    if (seen[start]) continue;
    long long sum = 0, least = statues[start], size = 0; //@ ring
    for (int place = start; !seen[place]; place = order[place]) {   //@ ring
      seen[place] = true;                                //@ ring
      sum += statues[place];                             //@ ring
      least = min(least, (long long)statues[place]);     //@ ring
      size++;                                            //@ ring
    }
    long long own = sum + (size - 2) * least;            //@ own
    long long lent = sum + least + (size + 1) * lightest;   //@ lent
    total += min(own, lent);                             //@ add
  }
  return total;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Fills the places from left to right',
      js: `
function lowestPrice(statues) {
  const row = [...statues], goal = [...statues].sort((a, b) => a - b);
  let total = 0;
  for (let i = 0; i < row.length; i++) {
    if (row[i] === goal[i]) continue;
    const other = row.indexOf(goal[i]);
    total += row[i] + row[other];
    row[other] = row[i];
    row[i] = goal[i];
  }
  return total;
}
`,
    },
    {
      name: 'Never borrows the lightest of all',
      js: `
function lowestPrice(statues) {
  const order = [...statues.keys()].sort((a, b) => statues[a] - statues[b]), seen = [];
  let total = 0;
  for (let start = 0; start < statues.length; start++) {
    let sum = 0, least = Infinity, size = 0;
    for (let place = start; !seen[place]; place = order[place]) {
      seen[place] = true;
      sum += statues[place];
      least = Math.min(least, statues[place]);
      size++;
    }
    if (size > 1) total += sum + (size - 2) * least;
  }
  return total;
}
`,
    },
    {
      name: 'Always borrows the lightest of all',
      js: `
function lowestPrice(statues) {
  const order = [...statues.keys()].sort((a, b) => statues[a] - statues[b]), seen = [];
  const lightest = statues[order[0]];
  let total = 0;
  for (let start = 0; start < statues.length; start++) {
    let sum = 0, least = Infinity, size = 0;
    for (let place = start; !seen[place]; place = order[place]) {
      seen[place] = true;
      sum += statues[place];
      least = Math.min(least, statues[place]);
      size++;
    }
    if (size < 2) continue;
    total += least === lightest ? sum + (size - 2) * least : sum + least + (size + 1) * lightest;
  }
  return total;
}
`,
    },
    {
      name: 'Leaves the helper where it is',
      js: `
function lowestPrice(statues) {
  const order = [...statues.keys()].sort((a, b) => statues[a] - statues[b]), seen = [];
  const lightest = statues[order[0]];
  let total = 0;
  for (let start = 0; start < statues.length; start++) {
    let sum = 0, least = Infinity, size = 0;
    for (let place = start; !seen[place]; place = order[place]) {
      seen[place] = true;
      sum += statues[place];
      least = Math.min(least, statues[place]);
      size++;
    }
    if (size > 1) total += Math.min(sum + (size - 2) * least, sum + size * lightest);
  }
  return total;
}
`,
    },
    {
      name: 'Decides once for the whole row',
      js: `
function lowestPrice(statues) {
  const order = [...statues.keys()].sort((a, b) => statues[a] - statues[b]), seen = [];
  const lightest = statues[order[0]];
  let alone = 0, helped = 0;
  for (let start = 0; start < statues.length; start++) {
    let sum = 0, least = Infinity, size = 0;
    for (let place = start; !seen[place]; place = order[place]) {
      seen[place] = true;
      sum += statues[place];
      least = Math.min(least, statues[place]);
      size++;
    }
    if (size < 2) continue;
    alone += sum + (size - 2) * least;
    helped += least === lightest ? sum + (size - 2) * least : sum + least + (size + 1) * lightest;
  }
  return Math.min(alone, helped);
}
`,
    },
  ],
  mistakes: [
    { title: 'Putting the right one on each place in turn', text: 'That needs the fewest swaps, but it does not look at who is lifted. In the first example 50 is carried twice, and the row costs 293 instead of 251.', wrong: 'Fills the places from left to right', shows: { statues: [12, 3, 47, 50, 44, 40] } },
    { title: 'Each ring on its own', text: 'The lightest of a ring is the best helper inside it, but a statue from outside can be cheaper, even though two more swaps are needed. In this row 1 does it for 461 in place of 546.', wrong: 'Never borrows the lightest of all', shows: { statues: [1, 91, 92, 93, 90] } },
    { title: 'Help at any price', text: 'Fetching the guest and bringing it back costs two swaps. A ring of two statues is done with a single one, so help never pays there.', wrong: 'Always borrows the lightest of all', shows: { statues: [8, 31, 30] } },
    { title: 'Forgetting the way home', text: 'The guest has left its own place to another statue. At the end the two have to change back, and that swap has to be paid too.', wrong: 'Leaves the helper where it is', shows: { statues: [10, 23, 25, 27, 21] } },
    { title: 'One decision for all', text: 'Each ring may choose its own plan, because the guest always comes home before the next ring begins.', wrong: 'Decides once for the whole row', shows: { statues: [10, 12, 13, 11, 61, 63, 60, 62] } },
  ],
  questions: [
    { q: 'Does the cheapest plan also need the fewest swaps?', a: 'Not always. A borrowed helper costs two swaps more than the ring would need alone. They are worth it when the helper is light enough.' },
    { q: 'Why does one helper suffice for each ring?', a: 'All lifts beyond the first one of each statue can be given to the same statue. Then it is best to give them all to the lightest one you can get.' },
    { q: 'Could the two lightest of all help together?', a: 'They could, but every further helper has to be fetched and brought back as well, and no lift gets cheaper than with the lightest one.' },
    { q: 'What changes if two statues may weigh the same?', a: 'Then it is not clear which of them belongs on which place, and the choice decides how the rings look. Finding the best choice is a much harder question.' },
  ],
  related: ['fewest-swaps-to-sort', 'join-ropes-at-the-lowest-cost'],
}
