const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const name = (q) => 'ABCDEFGH'[q]
const cards = (n) => (n === 1 ? '1 card' : `${n} cards`)
const nth = (n) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`
const place = (a, b) => (a === b ? `place ${a}` : `places ${a} to ${b}`)
const wish = (k) => (k === 1 ? 'the cheapest' : `the ${nth(k)} cheapest`)
const LABELS = { list: 'the prices in the catalogue', customers: 'who wants the k-th cheapest, and pays' }
// The customers as a table, one column each; `low` has one row, where the price takes the place of the wish
function table(customers, answer, tone = {}, low = false) {
  const at = (list = [], rows) => list.flatMap((q) => rows.map((r) => [r, q]))
  const wishes = customers.map((c) => nth(c[2])), rows = low ? [wishes.map((x, q) => answer[q] ?? x)] : [customers.map(([a, b]) => `${a}–${b}`), wishes, answer], last = rows.length - 1
  return { rows, top: customers.map((c, q) => name(q)), left: low ? undefined : ['places', 'wants', 'price'], tone: { now: at(tone.now, range(0, tone.good ? last : last + 1)), good: at(tone.good, [last]) } }
}

export default {
  rank: 784,
  title: 'The k-th smallest in a range',
  known: ['wavelet tree', 'order statistics'],
  also: ['kth smallest in a subarray', 'range k-th order statistic', 'k-th number in a range', 'persistent segment tree', 'merge sort tree', 'parallel binary search'],
  level: 'very hard',
  sections: ['range-queries'],
  tags: ['divide and conquer', 'prefix sums', 'sorting', 'counting'],
  topics: ['sorting', 'divide-conquer', 'searching'],
  about: 'Many questions about one list: which number would stand at place k if the part between two places were sorted?',

  task: [
    'A catalogue of presents is ordered by theme: toys, books, things for the kitchen and so on. `prices[i]` is the price of the present at place `i`, counted from 0.',
    'Every customer looks at one stretch of the catalogue only. Nobody wants to give the cheapest thing, so they ask for the second cheapest, or the third. `[first, last, k]` is a customer who looks at the places `first` to `last`, both included, and wants the `k`-th cheapest present there. The cheapest one has `k = 1`.',
    'Return the price for each entry of `customers`, in their order. Presents with the same price count one by one: of 4, 4 and 9 the second cheapest costs 4.',
  ],
  call: {
    name: 'kthCheapest',
    takes: {
      prices: { type: 'int[]', label: 'Prices, place by place', min: 1, max: 1000000000, least: 1, upTo: 20000, most: 8 },
      customers: { type: 'int[][]', label: 'Customers: [first, last, k]', min: 0, max: 20000, least: 1, upTo: 20000, most: 4 },
    },
    gives: 'int[]',
    valid({ prices, customers }) {
      for (const c of customers) {
        if (c.length !== 3) return 'Customers: each one needs three numbers, the first place, the last place and k.'
        const [first, last, k] = c
        if (first > last) return `Customers: ${first} to ${last} ends before it begins.`
        if (last >= prices.length) return `Customers: there is no place ${last}. The last one is ${prices.length - 1}.`
        if (k < 1 || k > last - first + 1) return `Customers: from ${first} to ${last} there ${last === first ? 'is 1 present' : `are ${last - first + 1} presents`}, so k = ${k} is not possible.`
      }
    },
  },
  examples: [
    { in: { prices: [60, 20, 70, 30, 50, 10, 80, 40], customers: [[1, 5, 2], [2, 6, 4], [5, 7, 2]] }, out: [20, 70, 40], why: 'Places 1 to 5 hold 20, 70, 30, 50 and 10. The cheapest costs 10, the second cheapest 20. Places 2 to 6 sorted are 10, 30, 50, 70, 80, and the fourth is 70.' },
    { in: { prices: [15, 15, 42, 15, 25], customers: [[0, 4, 2], [1, 3, 3], [2, 4, 2], [2, 2, 1]] }, out: [15, 42, 25, 42], why: 'Three presents cost 15, and each of them counts. So the second cheapest of all costs 15 as well.' },
  ],
  limits: [
    { is: '1 to 20,000 presents', so: 'Sorting a stretch of 20,000 prices takes about 300,000 comparisons.' },
    { is: '1 to 20,000 customers', so: 'If each of them has the stretch sorted anew, that can be 6 billion comparisons.' },
    { is: 'Prices from 1 to 1,000,000,000', so: 'Only the order of the prices matters, not how large they are.' },
  ],
  hints: [
    'All customers use the same prices. What could be sorted once for all of them, instead of once for each?',
    'Suppose you know that 3 of the 5 presents in a stretch belong to the cheaper half of the catalogue. The customer wants the second cheapest. Which presents need not be looked at any more?',
    'Deal the presents into a cheap and a dear pile, one after the other, without changing their order. Where do the presents of a stretch lie in the two piles?',
  ],
  asks: {
    views: { list: { type: 'row', label: LABELS.list }, sorted: { type: 'row', label: 'this stretch, sorted', index: false }, customers: { type: 'grid', label: LABELS.customers } },
    *steps({ prices, customers }) {
      const out = [20, 70, 40], draw = (say, q, cells, tone, known = [], own = {}) => ({ say, vars: {}, list: { cells: prices, span: q === null ? {} : { stretch: customers[q].slice(0, 2) }, tone: own }, sorted: { cells, tone }, customers: table(customers, out.map((x, i) => (known.includes(i) ? x : null)), q === null ? { good: known } : { now: [q], ...(known.includes(q) ? { good: [q] } : {}) }) })
      yield draw('Eight presents with their prices. Three customers ask, A to C.', null, [], {})
      yield draw('Customer A looks at places 1 to 5 and wants the 2nd cheapest present there.', 0, [], {})
      yield draw('Sorted, these five prices are 10, 20, 30, 50 and 70. The second one is 20.', 0, [10, 20, 30, 50, 70], { good: [1] }, [0], { good: [1] })
      yield draw('It does not count that 20 stands at the first place of the stretch. Only the price decides.', 0, [10, 20, 30, 50, 70], { good: [1] }, [0], { bad: [1] })
      yield draw('B wants the 4th cheapest of places 2 to 6. That is 70. The 60 lies outside of this stretch and does not count.', 1, [10, 30, 50, 70, 80], { good: [3] }, [0, 1], { good: [2], bad: [0] })
      yield draw('Return the price for each customer, in their order: 20, 70, 40.', null, [], {}, [0, 1, 2])
    },
  },
  cases: [
    { name: 'One present', in: { prices: [9], customers: [[0, 0, 1]] } },
    { name: 'All prices equal', in: { prices: [5, 5, 5, 5], customers: [[0, 3, 1], [0, 3, 4], [1, 2, 2]] } },
    { name: 'From cheap to dear', in: { prices: [11, 12, 13, 14, 15, 16], customers: [[0, 5, 1], [0, 5, 6], [2, 4, 2], [1, 5, 4]] } },
    { name: 'From dear to cheap', in: { prices: [16, 15, 14, 13, 12, 11], customers: [[0, 5, 1], [0, 5, 6], [2, 4, 2], [1, 5, 4]] } },
    { name: 'Cheapest and dearest of a stretch', in: { prices: [40, 90, 10, 70, 60, 30], customers: [[0, 1, 1], [0, 1, 2], [3, 5, 1], [3, 5, 3]] } },
    { name: 'Two prices only', in: { prices: [8, 3, 8, 3, 3, 8, 8], customers: [[0, 6, 3], [0, 6, 4], [1, 4, 3], [2, 5, 3]] } },
    { name: 'Prices with one, two and three digits', in: { prices: [100, 9, 25, 7, 110], customers: [[0, 4, 1], [0, 4, 2], [0, 4, 3], [0, 4, 4]] } },
    { name: 'The same stretch for everybody', in: { prices: [31, 77, 12, 58, 23, 90, 44], customers: [[1, 5, 1], [1, 5, 2], [1, 5, 3], [1, 5, 5]] } },
    { name: 'The largest price', in: { prices: [1000000000, 1, 999999999], customers: [[0, 2, 3], [0, 2, 2], [0, 1, 1]] } },
    { name: 'The same price twice at the end', in: { prices: [4, 2, 2], customers: [[0, 2, 2]] } },
  ],
  large: [1000, 20000],
  random(r, size) {
    const n = size ?? r.int(1, 8), top = size === undefined ? r.pick([4, 9, 60]) : r.pick([300, 1000000000])
    return {
      prices: r.list(n, () => r.int(1, top)),
      customers: r.list(size ?? r.int(1, 4), () => { const a = r.int(0, n - 1), b = r.int(0, n - 1), first = Math.min(a, b), last = Math.max(a, b); return [first, last, r.int(1, last - first + 1)] }),
    }
  },
  // All prices different and mixed, long stretches, and nearly the dearest one is wanted
  worst: (n) => ({ prices: range(0, n).map((i) => 1 + ((i * 7919) % 20011) * 40000), customers: range(0, n).map((q) => { const first = q % Math.max(1, Math.floor(n / 9)), last = n - 1 - (q % Math.max(1, Math.floor(n / 11))); return [first, last, last - first + 1 - (q % Math.max(1, Math.floor(n / 7)))] }) }),

  approaches: [
    {
      id: 'sort-each-stretch',
      name: 'Sort the stretch of each customer',
      time: 'O(q · n log n)', space: 'O(n)',
      cost: 'n is the number of presents, q the number of customers. Each customer may look at nearly the whole catalogue, and sorting it takes n log n comparisons.',
      idea: 'Copy the prices from `first` to `last`, sort the copy and take the `k`-th one. In a list that counts from 0 it stands at place `k - 1`. The catalogue itself stays as it is.',
      right: 'After sorting, exactly k - 1 presents of the stretch stand before the one that is taken, and none of them is dearer. That is what k-th cheapest means, also when prices are equal.',
      use: 'For a few customers or short stretches. It is two lines, and prices may change between two customers.',
      views: { list: { type: 'row', label: LABELS.list }, sorted: { type: 'row', label: 'this stretch, sorted', index: false }, customers: { type: 'grid', label: LABELS.customers } },
      *steps({ prices, customers }) {
        const answer = customers.map(() => null)
        let total = 0
        yield { at: 'begin', say: 'Wanted is the k-th cheapest present of a stretch. Take one customer after the other.', vars: {}, list: { cells: prices }, sorted: { cells: [] }, customers: table(customers, answer) }
        for (const [q, [first, last, k]] of customers.entries()) {
          const part = prices.slice(first, last + 1).sort((a, b) => a - b), x = part[k - 1]
          total += part.length
          answer[q] = x
          yield { at: ['sort', 'take'], say: `Customer ${name(q)}, ${place(first, last)}: ${part.length === 1 ? `the only price is ${x}.` : `sorted, the prices are ${words(part)}. The ${nth(k)} one is ${x}.`}`, vars: { k }, list: { cells: prices, span: { stretch: [first, last] }, tone: { now: range(first, last + 1) } }, sorted: { cells: part, tone: { good: [k - 1] } }, customers: table(customers, answer, { now: [q], good: [q] }) }
        }
        yield { at: 'end', say: `${total === 1 ? 'One price was' : `${total} prices were`} copied and sorted, although the catalogue has only ${prices.length}. The work for one customer did not help the next one.`, vars: {}, list: { cells: prices }, sorted: { cells: [] }, customers: table(customers, answer, { good: range(0, customers.length) }) }
        return answer
      },
      code: {
        python: `
def kth_cheapest(prices, customers):
    answer = []                                  #@ begin
    for first, last, k in customers:
        part = sorted(prices[first:last + 1])    #@ sort
        answer.append(part[k - 1])               #@ take
    return answer                                #@ end
`,
        js: `
function kthCheapest(prices, customers) {
  const answer = [];                             //@ begin
  for (const [first, last, k] of customers) {
    const part = prices.slice(first, last + 1).sort((a, b) => a - b);   //@ sort
    answer.push(part[k - 1]);                    //@ take
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] kthCheapest(int[] prices, int[][] customers) {
    int[] answer = new int[customers.length];    //@ begin
    for (int q = 0; q < customers.length; q++) {
      int[] part = Arrays.copyOfRange(prices, customers[q][0], customers[q][1] + 1);
      Arrays.sort(part);                         //@ sort
      answer[q] = part[customers[q][2] - 1];     //@ take
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> kthCheapest(const vector<int>& prices, const vector<vector<int>>& customers) {
  vector<int> answer;                            //@ begin
  for (const vector<int>& c : customers) {
    vector<int> part(prices.begin() + c[0], prices.begin() + c[1] + 1);
    sort(part.begin(), part.end());              //@ sort
    answer.push_back(part[c[2] - 1]);            //@ take
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'sort-once-count-off',
      name: 'Sort once, then count off the k-th',
      time: 'O(n log n + n · q)', space: 'O(n)',
      cost: 'The catalogue is sorted once. After that each customer walks along the sorted prices, in the worst case along all of them.',
      idea: [
        'The order of the prices is the same for all customers. So sort the presents once by price, and let each of them remember its place in the catalogue. That is the list `order`.',
        'A customer goes through this list from the cheapest present on and looks at the places. A place between `first` and `last` belongs to the stretch and is counted, all others are passed over. The `k`-th one that counts is the answer.',
      ],
      right: 'The presents of the stretch are met from cheap to dear, because the whole list is sorted that way. So the first one that counts is the cheapest of the stretch, the second one the second cheapest, and so on.',
      use: 'For some thousand presents and customers. The walk is only one comparison after the other, so it is quicker than it looks.',
      views: { order: { type: 'grid', label: 'all presents, sorted by price' }, customers: { type: 'grid', label: LABELS.customers } },
      *steps({ prices, customers }) {
        const order = range(0, prices.length).sort((a, b) => prices[a] - prices[b] || a - b), answer = customers.map(() => null)
        const sheet = (tone = {}) => ({ rows: [order.map((i) => prices[i]), order], left: ['price', 'place'], tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.flatMap((i) => [[0, i], [1, i]])])) })
        yield { at: 'order', say: 'Wanted is the k-th cheapest present of a stretch. Sort all presents by price, once for everybody. Each one keeps its place in the catalogue.', vars: {}, order: sheet(), customers: table(customers, answer) }
        let looks = 0
        for (const [q, [first, last, k]] of customers.entries()) {
          const hit = [], miss = []
          let i = 0
          for (; hit.length < k; i++) (order[i] >= first && order[i] <= last ? hit : miss).push(i)
          looks += i
          answer[q] = prices[order[i - 1]]
          yield { at: ['look', 'count', 'save'], say: `${name(q)} wants ${wish(k)} of ${place(first, last)}. From the left, ${words(hit.map((j) => prices[order[j]]))} ${k === 1 ? 'is the first price' : 'are prices'} from there. ${k === 1 ? 'It is the answer.' : `The ${nth(k)} is ${answer[q]}.`}`, vars: { first, last, k }, order: sheet({ gone: miss, pair: hit.slice(0, -1), good: hit.slice(-1) }), customers: table(customers, answer, { now: [q], good: [q] }) }
        }
        yield { at: 'end', say: `${looks === 1 ? 'One present was' : `${looks} presents were`} looked at, one at a time. It would be quicker to pass over many cheap ones at once and to know how many of them count.`, vars: {}, order: sheet(), customers: table(customers, answer, { good: range(0, customers.length) }) }
        return answer
      },
      code: {
        python: `
def kth_cheapest(prices, customers):
    order = sorted(range(len(prices)), key=lambda i: prices[i])   #@ order
    answer = []
    for first, last, k in customers:
        for place in order:
            if first <= place <= last:           #@ look
                k -= 1                           #@ count
                if k == 0:
                    answer.append(prices[place])   #@ save
                    break
    return answer                                #@ end
`,
        js: `
function kthCheapest(prices, customers) {
  const order = prices.map((_, i) => i).sort((a, b) => prices[a] - prices[b]);   //@ order
  const answer = [];
  for (const [first, last, k] of customers) {
    let i = 0, open = k;
    while (true) {
      const place = order[i];
      if (place >= first && place <= last) {     //@ look
        open--;                                  //@ count
        if (open === 0) break;
      }
      i++;
    }
    answer.push(prices[order[i]]);               //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] kthCheapest(int[] prices, int[][] customers) {
    Integer[] order = new Integer[prices.length];
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, Comparator.comparingInt(i -> prices[i]));   //@ order
    int[] answer = new int[customers.length];
    for (int q = 0; q < answer.length; q++) {
      int first = customers[q][0], last = customers[q][1], k = customers[q][2];
      for (int place : order) {
        if (place >= first && place <= last) {   //@ look
          k--;                                   //@ count
          if (k == 0) {
            answer[q] = prices[place];           //@ save
            break;
          }
        }
      }
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> kthCheapest(const vector<int>& prices, const vector<vector<int>>& customers) {
  vector<int> order(prices.size()), answer;
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) { return prices[a] < prices[b]; });   //@ order
  for (const vector<int>& c : customers) {
    int k = c[2];
    for (int place : order) {
      if (place >= c[0] && place <= c[1]) {      //@ look
        k--;                                     //@ count
        if (k == 0) {
          answer.push_back(prices[place]);       //@ save
          break;
        }
      }
    }
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'cheap-and-dear-piles',
      name: 'Deal the cards into cheap and dear piles',
      time: 'O((n + q) log n)', space: 'O(n log n)',
      cost: 'With 20,000 different prices every card is dealt 15 times at most. A customer takes one look at each deal, so 15 looks, however long the stretch is.',
      idea: [
        'Write each price on a card. Deal the cards one after the other: the cheaper half goes on the left pile, the dearer half on the right one. The order within a pile stays as it was. So **the cards of a stretch still lie side by side**, some in the left pile, the rest in the right one.',
        'Say 3 of 5 cards went left. Then the 2nd cheapest is among these 3, and the right pile is out. The 4th cheapest lies on the right, and there it is the 1st, because 3 cheaper cards are left behind.',
        'Each pile is dealt again in the same way, until all its cards have one price. `values` are the different prices in order, and a pile has those from place `lo` on, up to the one before `hi`.',
        '`before[i]` is noted while dealing: how many of the first `i` cards of the pile went left. With `a = before[first]` and `b = before[last + 1]`, `b - a` cards of the stretch are on the left. They lie there from `a` to `b - 1`.',
      ],
      right: 'A card in the left pile is cheaper than every card in the right one. So the cards of the stretch on the left are its cheapest ones, and comparing k with their number tells on which side the wanted card lies. As no card overtakes another within a pile, the cards of the stretch have no foreign card between them there. So the same question can be asked again about the smaller pile, until only one price is possible.',
      use: 'When a fixed list gets many questions with different stretches. They may come one at a time, for all piles are ready before the first one. It also tells how many numbers of a stretch are below a limit.',
      views: { deals: { type: 'grid', label: 'the cards after each deal' }, before: { type: 'row', label: 'before: cards gone left, in this pile' }, customers: { type: 'grid', label: 'what each customer wants, then the price' } },
      *steps({ prices, customers }) {
        const n = prices.length, values = [...new Set(prices)].sort((a, b) => a - b), answer = customers.map(() => null)
        // Every pile with its place in the picture: which row, where it begins
        const make = (pile, lo, hi, row, start) => {
          const own = { pile, lo, hi, row, start }
          if (hi - lo === 1) return own
          const mid = (lo + hi) >> 1, cheap = pile.filter((x) => x < values[mid]), dear = pile.filter((x) => x >= values[mid]), before = [0]
          for (const x of pile) before.push(before.at(-1) + (x < values[mid] ? 1 : 0))
          return Object.assign(own, { mid, before, cheap: make(cheap, lo, mid, row + 1, start), dear: make(dear, mid, hi, row + 1, start + cheap.length) })
        }
        const top = make(prices, 0, values.length, 0, 0), piles = []
        const collect = (p) => { if (!p) return; piles.push(p); collect(p.cheap); collect(p.dear) }
        collect(top)
        const deep = Math.max(...piles.map((p) => p.row)), rows = range(0, deep + 1).map(() => Array(n).fill(null))
        for (const p of piles) for (let r = p.row; r <= (p.before ? p.row : deep); r++) p.pile.forEach((x, i) => { rows[r][p.start + i] = x })
        let ready = 0, note = []
        const draw = (at, say, more = {}) => ({ at, say, vars: more.vars ?? {}, deals: { rows: rows.map((r, d) => (d <= ready ? r : Array(n).fill(null))), left: rows.map((_, d) => (d ? `deal ${d}` : 'list')), tone: more.tone ?? {} }, before: { cells: note, at: more.at ?? {}, tone: more.own ?? {} }, customers: table(customers, answer, more.look, true) })
        const cells = (p, from, to, row = p.row) => range(from, to + 1).map((i) => [row, p.start + i])
        yield draw('values', `Wanted is the k-th cheapest card of a stretch. Sort the ${values.length === 1 ? 'price' : `${values.length} different prices`} once, only to know which one is in the middle.`)
        for (let d = 1; d <= deep; d++) {
          ready = d
          const dealt = piles.filter((p) => p.row === d - 1 && p.before), blue = dealt.flatMap((p) => [...p.pile.flatMap((x, i) => (x < values[p.mid] ? [[d - 1, p.start + i]] : [])), ...cells(p.cheap, 0, p.cheap.pile.length - 1)])
          const middles = words(dealt.map((p) => values[p.mid]))
          yield draw('deal', d === 1 ? `Deal 1: ${top.mid} of the ${values.length} prices ${top.mid === 1 ? 'is' : 'are'} below ${middles}. These cards go left, the others right. In both piles the cards keep their order.`
            : `Deal ${d}: ${dealt.length === 1 ? `one pile still has several prices. It is halved again in the same way, at ${middles}` : `every pile with several prices is halved again in the same way, now at ${middles}`}.${d === deep ? ' Now the cards are sorted.' : ''}`, { tone: { pair: blue } })
        }
        note = top.before ?? []
        if (deep) yield draw('before', `While dealing, note after every card how many went left so far. Here it stands for deal 1: after all ${n} cards it is ${top.before.at(-1)}.`, { own: { pair: range(1, n + 1).filter((i) => top.before[i] > top.before[i - 1]) }, tone: { pair: prices.flatMap((x, i) => (x < values[top.mid] ? [[0, i]] : [])) } })
        for (const [q, customer] of customers.entries()) {
          let [first, last, k] = customer, p = top
          const outside = (keep) => rows.flatMap((r, d) => r.flatMap((_, i) => (keep.some(([y, x]) => y === d && x === i) ? [] : [[d, i]])))
          while (p.before) {
            const a = p.before[first], b = p.before[last + 1], left = b - a, all = last - first + 1, go = k <= left
            const isLeft = (i) => p.pile[i] < values[p.mid], own = range(first, last + 1), cheapOnes = [...own.filter(isLeft).map((i) => [p.row, p.start + i]), ...cells(p.cheap, a, b - 1)], dearOnes = [...own.filter((i) => !isLeft(i)).map((i) => [p.row, p.start + i]), ...cells(p.dear, first - a, last - b)]
            note = p.before
            const vars = { k, a, b }, at = { a: first, b: last + 1 }, tone = { [go ? 'now' : 'bad']: cheapOnes, [go ? 'bad' : 'now']: dearOnes, gone: outside([...cheapOnes, ...dearOnes]) }
            if (p === top) yield draw('count', `${name(q)} looks at ${place(first, last)}. Before them a = ${a} ${a === 1 ? 'card' : 'cards'} went left, up to their end b = ${b}. So ${b} − ${a} = ${left} of ${all === 1 ? 'this 1 card' : `these ${all} cards`} went left.`, { vars, at, tone: { pair: cheapOnes, now: dearOnes, gone: tone.gone }, look: { now: [q] } })
            const head = p === top ? '' : all === 1 ? `Dealt at ${values[p.mid]}, the only card left for ${name(q)} went ${left ? 'left' : 'right'}. ` : `Dealt at ${values[p.mid]}, ${left === 0 ? 'none' : left} of ${name(q)}’s ${all} cards went left. `
            const why = q === 0 && p === top ? `${left > 1 ? ' They lie side by side there.' : ''}${all > left ? ` ${all - left === 1 ? 'The one on the right is dearer and is' : `The ${all - left} on the right are dearer and are`} out.` : ''}` : ''
            yield draw(go ? 'left' : 'right', all === 1 && p !== top ? `${head}So go ${go ? 'left' : 'right'} as well.` : go ? `${head}${name(q)} wants ${wish(k)}, so it is ${left === 1 ? 'this one' : `among these ${left}`}. Go left.${why}`
              : `${head}${name(q)} wants ${wish(k)}, so it lies on the right. ${left ? `There it is ${wish(k - left)}, for ${left} cheaper ${left === 1 ? 'one stays' : 'ones stay'} behind.` : 'Go right with the same k.'}`, { vars, at, tone, look: { now: [q] } })
            if (go) { first = a; last = b - 1; p = p.cheap } else { first -= a; last -= b; k -= left; p = p.dear }
          }
          answer[q] = values[p.lo]
          const mine = range(p.row, deep + 1).flatMap((r) => cells(p, first, last, r))
          yield draw('save', `This pile has only the price ${values[p.lo]}. So ${name(q)} pays ${values[p.lo]}, ${wish(customer[2])} of ${place(customer[0], customer[1])}.`, { vars: { k }, tone: { good: mine, gone: outside(mine) }, look: { now: [q], good: [q] } })
        }
        yield draw('end', `No stretch was sorted. ${deep ? `Each customer took ${deep === 1 ? 'one look' : `at most ${deep} looks`}, one for each deal, however long the stretch is.` : 'With a single price there is nothing to deal.'}`, { look: { good: range(0, customers.length) } })
        return answer
      },
      code: {
        python: `
def kth_cheapest(prices, customers):
    values = sorted(set(prices))                 #@ values

    def deal(pile, lo, hi):
        if hi - lo == 1:
            return None
        mid = (lo + hi) // 2
        cheap, dear, before = [], [], [0]
        for price in pile:
            (cheap if price < values[mid] else dear).append(price)   #@ deal
            before.append(len(cheap))            #@ before
        return before, deal(cheap, lo, mid), deal(dear, mid, hi)

    top = deal(prices, 0, len(values))
    answer = []
    for first, last, k in customers:
        pile, lo, hi = top, 0, len(values)
        while hi - lo > 1:
            before, cheap, dear = pile
            mid = (lo + hi) // 2
            a, b = before[first], before[last + 1]   #@ count
            if k <= b - a:
                first, last, pile, hi = a, b - 1, cheap, mid   #@ left
            else:
                first, last, k = first - a, last - b, k - (b - a)   #@ right
                pile, lo = dear, mid             #@ right
        answer.append(values[lo])                #@ save
    return answer                                #@ end
`,
        js: `
function kthCheapest(prices, customers) {
  const values = [...new Set(prices)].sort((a, b) => a - b);   //@ values

  function deal(pile, lo, hi) {
    if (hi - lo === 1) return null;
    const mid = (lo + hi) >> 1, cheap = [], dear = [], before = [0];
    for (const price of pile) {
      (price < values[mid] ? cheap : dear).push(price);   //@ deal
      before.push(cheap.length);                 //@ before
    }
    return { before, cheap: deal(cheap, lo, mid), dear: deal(dear, mid, hi) };
  }

  const top = deal(prices, 0, values.length);
  return customers.map(([first, last, k]) => {   //@ end
    let pile = top, lo = 0, hi = values.length;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      const a = pile.before[first], b = pile.before[last + 1];   //@ count
      if (k <= b - a) {
        [first, last, pile, hi] = [a, b - 1, pile.cheap, mid];   //@ left
      } else {
        [first, last, k] = [first - a, last - b, k - (b - a)];   //@ right
        [pile, lo] = [pile.dear, mid];           //@ right
      }
    }
    return values[lo];                           //@ save
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static class Pile {
    int[] before;
    Pile cheap, dear;
  }

  static int[] values;

  static Pile deal(int[] cards, int lo, int hi) {
    if (hi - lo == 1) return null;
    int mid = (lo + hi) / 2, left = 0, right = 0;
    int[] cheap = new int[cards.length], dear = new int[cards.length];
    Pile pile = new Pile();
    pile.before = new int[cards.length + 1];
    for (int i = 0; i < cards.length; i++) {
      if (cards[i] < values[mid]) cheap[left++] = cards[i];   //@ deal
      else dear[right++] = cards[i];             //@ deal
      pile.before[i + 1] = left;                 //@ before
    }
    pile.cheap = deal(Arrays.copyOf(cheap, left), lo, mid);
    pile.dear = deal(Arrays.copyOf(dear, right), mid, hi);
    return pile;
  }

  static int[] kthCheapest(int[] prices, int[][] customers) {
    values = Arrays.stream(prices).distinct().sorted().toArray();   //@ values
    Pile top = deal(prices, 0, values.length);
    int[] answer = new int[customers.length];
    for (int q = 0; q < answer.length; q++) {
      int first = customers[q][0], last = customers[q][1], k = customers[q][2];
      int lo = 0, hi = values.length;
      Pile pile = top;
      while (hi - lo > 1) {
        int mid = (lo + hi) / 2;
        int a = pile.before[first], b = pile.before[last + 1];   //@ count
        if (k <= b - a) {
          first = a; last = b - 1; pile = pile.cheap; hi = mid;   //@ left
        } else {
          first -= a; last -= b; k -= b - a;     //@ right
          pile = pile.dear; lo = mid;            //@ right
        }
      }
      answer[q] = values[lo];                    //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <memory>
#include <vector>
using namespace std;

struct Pile {
  vector<int> before = {0};
  unique_ptr<Pile> cheap, dear;
};

vector<int> values;

unique_ptr<Pile> deal(const vector<int>& cards, int lo, int hi) {
  if (hi - lo == 1) return nullptr;
  int mid = (lo + hi) / 2;
  vector<int> cheap, dear;
  auto pile = make_unique<Pile>();
  for (int price : cards) {
    (price < values[mid] ? cheap : dear).push_back(price);   //@ deal
    pile->before.push_back(cheap.size());        //@ before
  }
  pile->cheap = deal(cheap, lo, mid);
  pile->dear = deal(dear, mid, hi);
  return pile;
}

vector<int> kthCheapest(const vector<int>& prices, const vector<vector<int>>& customers) {
  values = prices;
  sort(values.begin(), values.end());            //@ values
  values.erase(unique(values.begin(), values.end()), values.end());   //@ values
  int size = values.size();
  auto top = deal(prices, 0, size);
  vector<int> answer;
  for (const vector<int>& c : customers) {
    int first = c[0], last = c[1], k = c[2], lo = 0, hi = size;
    const Pile* pile = top.get();
    while (hi - lo > 1) {
      int mid = (lo + hi) / 2;
      int a = pile->before[first], b = pile->before[last + 1];   //@ count
      if (k <= b - a) {
        first = a; last = b - 1; pile = pile->cheap.get(); hi = mid;   //@ left
      } else {
        first -= a; last -= b; k -= b - a;       //@ right
        pile = pile->dear.get(); lo = mid;       //@ right
      }
    }
    answer.push_back(values[lo]);                //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the k-th cheapest of the whole catalogue',
      js: `
function kthCheapest(prices, customers) {
  const all = [...prices].sort((a, b) => a - b);
  return customers.map(([, , k]) => all[k - 1]);
}
`,
    },
    {
      name: 'Counts presents with the same price only once',
      js: `
function kthCheapest(prices, customers) {
  return customers.map(([first, last, k]) => { const part = [...new Set(prices.slice(first, last + 1))].sort((a, b) => a - b); return part[Math.min(k, part.length) - 1]; });
}
`,
    },
    {
      name: 'Goes to the dear pile with the old k',
      js: `
function kthCheapest(prices, customers) {
  const values = [...new Set(prices)].sort((a, b) => a - b);
  return customers.map(([first, last, k]) => {
    let part = prices.slice(first, last + 1), lo = 0, hi = values.length;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1, cheap = part.filter((x) => x < values[mid]);
      if (k <= cheap.length) { part = cheap; hi = mid; } else { part = part.filter((x) => x >= values[mid]); lo = mid; }
    }
    return values[lo];
  });
}
`,
    },
    {
      name: 'Takes the k-th present and not the k-th cheapest',
      js: `
function kthCheapest(prices, customers) {
  return customers.map(([first, , k]) => prices[first + k - 1]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the stretch', text: 'The cheapest present of the catalogue may stand on a page this customer does not look at. A price only counts if its place lies between `first` and `last`.', wrong: 'Takes the k-th cheapest of the whole catalogue', shows: { prices: [5, 20, 30], customers: [[1, 2, 1]] } },
    { title: 'Keeping k on the way to the right', text: 'In the input below one card is in the left pile, so the 2nd cheapest lies on the right. There it is the 1st. With the old k you go too far and end at the dearest card.', wrong: 'Goes to the dear pile with the old k', shows: { prices: [10, 20, 30, 40], customers: [[1, 3, 2]] } },
    { title: 'Losing equal prices', text: 'Two presents for 15 are two presents. If only the different prices of a stretch are sorted, everything behind the double one moves up.', wrong: 'Counts presents with the same price only once', shows: { prices: [15, 15, 40], customers: [[0, 2, 2]] } },
    { title: 'Mixing up place and price', text: 'k counts by price, not along the catalogue. Only in a list that is sorted already would both be the same.', wrong: 'Takes the k-th present and not the k-th cheapest', shows: { prices: [40, 10], customers: [[0, 1, 1]] } },
    { title: 'Dealing without keeping the order', text: 'If two cards of a pile change places, cards from outside can get between those of the stretch. Then two numbers, first and last, no longer describe it. Always put the next card at the end of its pile.' },
  ],
  questions: [
    { q: 'Why do the cards of a stretch stay side by side?', a: 'Take two cards of the stretch in the same pile. A card between them in the pile was also between them before the deal, because no card overtakes another. So it belongs to the stretch as well.' },
    { q: 'Can the same piles tell how many prices are below a limit?', a: 'Yes. Go down as before, but let the limit decide: if it is not above the middle price, go left. Otherwise add the cards of the stretch on the left to the count, for all of them are cheaper, and go right.' },
    { q: 'How do I get the middle value of a stretch?', a: 'Ask for the right k. With 5 cards it is the 3rd cheapest, with an even number there are two in the middle. If one price fills more than half of a stretch, it is always the middle one.' },
    { q: 'What if all customers are known from the start?', a: 'Then the piles need not be stored. Let the customers walk along while the cards are dealt, each one to the pile where their card lies, and forget a pile once it is dealt. That needs only as much room as the list and the customers.' },
    { q: 'What if prices change?', a: 'A changed price can move a card to another pile at every deal, and then all later counts there are wrong. Then other methods are used, for example blocks of the list that are sorted on their own.' },
  ],
  related: ['k-th-smallest-in-a-sorted-grid', 'numbers-above-x-in-a-range', 'value-that-fills-more-than-half-of-a-range', 'k-th-largest-number'],
}
