const rising = (xs) => [...xs].sort((a, b) => a - b)
const plus = (xs) => xs.join(' + ')
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const picks = (n) => (n === 1 ? '1 selection' : `${n} selections`)

// The choices so far as a tree that grows. A red circle is a branch nobody enters, its note says how many selections hang there.
function sprout() {
  const cells = [''], kids = [[]], notes = {}
  const add = (under, text, note) => { const id = cells.push(text) - 1; kids.push([]); kids[under].push(id); if (note) notes[id] = `−${note}`; return id }
  // With more than nine ends only what hangs beside the way down stays open, or a phone is too narrow
  const draw = (way, tone) => {
    const shown = kids.filter((k) => !k.length).length > 9 ? kids.map((k, id) => (way.includes(id) ? k : [])) : kids, seen = new Set([0, ...shown.flat()])
    return { cells, kids: shown, notes, tone: Object.fromEntries(Object.entries(tone).map(([name, ids]) => [name, ids.filter((id) => seen.has(id))])) }
  }
  return { add, draw }
}

export default {
  rank: 546,
  title: 'Each number at most once for a target',
  known: ['subset sum'],
  also: ['combination sum ii', 'combinations without reuse', 'pay exactly with coupons'],
  level: 'medium',
  tags: ['backtracking', 'recursion', 'sorting', 'prefix sums'],
  topics: ['stacks'],
  about: 'List all different ways to make a sum when every number of the list may be used once and some are equal.',

  task: [
    'You have a drawer full of vouchers for a bookshop. `vouchers` names their values, and some values are there more than once. The shop gives no change, so you want to pay the `price` of a book exactly.',
    'Return all ways to do it, each as a list of values. Every voucher can be handed over once. Two vouchers with the same value are as good as each other: ways with the same values are the same way and may be listed only once. If the price cannot be made, return an empty list.',
  ],
  call: {
    name: 'exactPayments',
    takes: {
      vouchers: { type: 'int[]', label: 'Vouchers', min: 1, max: 50, least: 1, upTo: 16, most: 6 },
      price: { type: 'int', label: 'Price', min: 1, max: 400 },
    },
    gives: 'int[][]',
  },
  examples: [
    { in: { vouchers: [8, 4, 9, 6, 4], price: 14 }, out: [[4, 4, 6], [6, 8]], why: '4 + 4 + 6 and 6 + 8 make 14. Beginning with the 9 leads nowhere: with a 4 it is 13, and there is no voucher of 1.' },
    { in: { vouchers: [3, 5, 3], price: 8 }, out: [[3, 5]], why: 'Either of the two 3s goes with the 5. That is one way, not two.' },
    { in: { vouchers: [7, 2, 10, 5], price: 24 }, out: [[2, 5, 7, 10]], why: 'All four together are worth exactly 24.' },
    { in: { vouchers: [6, 11, 6], price: 18 }, out: [], why: '6 + 6 is 12 and 6 + 11 is 17. A third 6 would do, but there are only two.' },
  ],
  limits: [
    { is: '1 to 16 vouchers', so: 'Each one is handed over or not, which makes up to 65,536 selections.' },
    { is: 'Values from 1 to 50, price from 1 to 400', so: 'No voucher is worth nothing. So the sum rises with each one, and what lies in the drawer has a fixed worth.', met: ({ vouchers, price }) => vouchers.includes(50) && price === 400 },
  ],
  hints: [
    'Sort the vouchers and choose them from left to right. When is a value too large, and what does that say about all behind it?',
    'You have chosen a 4, given it back, and the next voucher is a 4 as well. What would you find with it that you have not found already?',
    'You are still missing 10, and only a 9 is left. How could you have known that before trying it, for any place in the list?',
  ],
  asks: {
    views: { vouchers: { type: 'row', label: 'the drawer', index: false }, ways: { type: 'set', label: 'ways to pay 14' } },
    *steps({ vouchers }) {
      const all = ['6 8', '4 4 6'], draw = (say, tone, n, good = []) => ({ say, vouchers: { cells: vouchers, tone }, ways: { cells: all.slice(0, n), tone: { good } } })
      yield draw('Five vouchers lie in the drawer. A book costs 14, and the shop gives no change.', {}, 0)
      yield draw('8 and 6 make exactly 14. That is one way.', { good: [0, 3] }, 1, ['6 8'])
      yield draw('9 and 4 make only 13, and another 4 would make 17. Neither is a way to pay.', { bad: [2, 1] }, 1)
      yield draw('4, 6 and the other 4 make 14 as well. Equal values may go together.', { good: [1, 3, 4] }, 2, ['4 4 6'])
      yield draw('Three times the 4 is not possible. There are two of them, and each can be used once.', { bad: [1, 4] }, 2)
      yield draw('There are no other ways. Return both, in any order.', {}, 2, all)
    },
  },
  hidden: [
    { name: 'One voucher, exactly the price', in: { vouchers: [9], price: 9 }, breaks: 'Code that stops although the rest is just enough.', catches: ['Stops although the rest is just enough'] },
    { name: 'One voucher, too small', in: { vouchers: [9], price: 10 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Every voucher is too large', in: { vouchers: [20, 15, 30], price: 12 }, breaks: 'Code that takes a voucher before it looks whether it still fits.' },
    { name: 'All together are needed', in: { vouchers: [6, 1, 2], price: 9 }, breaks: 'Code that hands the same voucher over several times.', catches: ['Hands the same voucher over several times', 'Stops although the rest is just enough'] },
    { name: 'All together are not enough', in: { vouchers: [5, 5, 4], price: 15 }, breaks: 'Code that hands the same voucher over several times.', catches: ['Hands the same voucher over several times'] },
    { name: 'Four alike, three needed', in: { vouchers: [7, 7, 7, 7], price: 21 }, breaks: 'Code that never puts two equal vouchers together.', catches: ['Lists a way again for each equal voucher', 'Never puts two equal vouchers together'] },
    { name: 'Two pairs', in: { vouchers: [1, 2, 1, 2], price: 3 }, breaks: 'Code that lists a way again for each equal voucher.', catches: ['Lists a way again for each equal voucher', 'Hands the same voucher over several times'] },
    { name: 'Values with one and two digits', in: { vouchers: [12, 3, 9, 10, 2], price: 12 }, breaks: 'Code that stops although the rest is just enough, or that hands the same voucher over several times.', catches: ['Hands the same voucher over several times', 'Stops although the rest is just enough'] },
    { name: 'Large values, high price', in: { vouchers: [50, 50, 50, 50, 50, 50, 50, 50, 50, 49], price: 400 }, breaks: 'Code that never puts two equal vouchers together, or that lists a way again for each equal voucher.', catches: ['Lists a way again for each equal voucher', 'Never puts two equal vouchers together'] },
    { name: 'The smallest price', in: { vouchers: [1, 1, 2], price: 1 }, breaks: 'Code that lists the same way twice, once for each of the two equal vouchers.', catches: ['Lists a way again for each equal voucher'] },
    { name: 'Random, size 16', size: 16, make: 'random', breaks: 'Code that never puts two equal vouchers together, or that lists a way again for each equal voucher.', catches: ['Lists a way again for each equal voucher', 'Hands the same voucher over several times', 'Never puts two equal vouchers together', 'Stops although the rest is just enough'] },
    { name: 'Hardest, size 16', size: 16, make: 'worst', breaks: 'Code that stops although the rest is just enough.', catches: ['Stops although the rest is just enough'] },
  ],
  same: 'any order inside too',
  random: (r, n = r.int(1, 6)) => {
    const vouchers = r.ints(n, 1, n > 8 ? 30 : r.pick([4, 9])), sum = vouchers.reduce((a, b) => a + b)
    return { vouchers, price: r.chance(0.2) ? sum : r.int(1, Math.max(1, sum - 1)) }
  },
  worst: (n) => ({ vouchers: Array.from({ length: n }, (_, i) => i + 1), price: Math.max(1, Math.floor((n * (n + 1)) / 4)) }),

  approaches: [
    {
      id: 'every-selection',
      name: 'Try every selection, drop repeats',
      time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)',
      cost: 'There are 2ⁿ selections, and adding one up takes n steps. For 16 vouchers that is 65,536 sums, also when no more than one of them is right.',
      idea: [
        'Every voucher is handed over or stays in the drawer. A number with n bits says it for all of them: bit 1 means handed over. So counting from 0 to 2ⁿ − 1 brings each selection once.',
        'Add up each selection and keep those that make the price. Because equal vouchers can stand in for each other, the same values may come up several times. Put the vouchers in order first, and a set can tell that two selections look the same.',
      ],
      right: 'Each way to pay is a selection, and every selection is looked at. The vouchers were sorted before, so two selections with the same values also have them in the same order. The set therefore sees them as equal and keeps one.',
      use: 'For up to about 15 vouchers, or to check a quicker solution. The price plays no part in what is tried.',
      views: { sorted: { type: 'row', label: 'sorted vouchers, coloured when handed over' }, found: { type: 'set', label: 'ways to pay' } },
      *steps({ vouchers, price }) {
        const sorted = rising(vouchers), n = sorted.length, found = new Map(), all = 2 ** n
        const draw = (at, say, vars, tone, chips = {}) => ({ at, say, vars, sorted: { cells: sorted, tone }, found: { cells: [...found.keys()], tone: chips } })
        yield draw('sort', `${n === 1 ? 'There is one voucher' : `The vouchers in order: ${sorted.join(', ')}`}. ${all} selections are possible, and mask counts through all of them.`, { mask: 0, price }, {})
        let wrong = 0, last = 0
        for (let mask = 0; mask < all; mask++) {
          const places = sorted.map((_, i) => i).filter((i) => (mask >> i) & 1), values = places.map((i) => sorted[i]), sum = values.reduce((a, b) => a + b, 0), key = values.join(' ')
          if (sum !== price) {
            wrong++
            last = sum
            if (mask < 4 && n > 2) yield draw('pick', `Selection ${mask}: ${values.length ? `${plus(values)}${values.length > 1 ? ` makes ${sum}` : ''}` : 'nothing at all'}, not ${price}. Next one.`, { mask, sum }, { bad: places })
            continue
          }
          if (wrong > 1 || (wrong && n <= 2)) yield draw('pick', `So far ${wrong} of the sums were wrong, the last one was ${last}.`, { mask: mask - 1, sum: last }, {})
          const known = found.has(key)
          found.set(key, values)
          yield draw(['pick', 'keep'], `Selection ${mask}: ${plus(values)} ${values.length > 1 ? `makes ${price}` : 'is the price'}. ${known ? 'The same values are there already, from another voucher.' : 'Keep it.'}`, { mask, sum }, { [known ? 'pair' : 'good']: places }, { [known ? 'pair' : 'good']: [key] })
        }
        yield draw('end', `All ${all} selections are added up, ${wrong} of them for nothing. ${found.size ? `${ways(found.size)} to pay ${found.size === 1 ? 'is' : 'are'} left` : `None makes ${price}`}.`, { price }, {}, { good: [...found.keys()] })
        return [...found.values()]
      },
      code: {
        python: `
def exact_payments(vouchers, price):
    vouchers = sorted(vouchers)                                   #@ sort
    found = set()
    for mask in range(1 << len(vouchers)):
        picked = [v for i, v in enumerate(vouchers) if mask >> i & 1]   #@ pick
        if sum(picked) == price:
            found.add(tuple(picked))                              #@ keep
    return [list(way) for way in found]                           #@ end
`,
        js: `
function exactPayments(vouchers, price) {
  const sorted = [...vouchers].sort((a, b) => a - b);     //@ sort
  const n = sorted.length, found = new Map();
  for (let mask = 0; mask < 1 << n; mask++) {
    const picked = [];
    let sum = 0;
    for (let i = 0; i < n; i++) {
      if (mask >> i & 1) { picked.push(sorted[i]); sum += sorted[i]; }   //@ pick
    }
    if (sum === price) found.set(picked.join(), picked);  //@ keep
  }
  return [...found.values()];                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> exactPayments(int[] vouchers, int price) {
    int[] sorted = vouchers.clone();
    Arrays.sort(sorted);                                  //@ sort
    Set<List<Integer>> found = new HashSet<>();
    for (int mask = 0; mask < 1 << sorted.length; mask++) {
      List<Integer> picked = new ArrayList<>();
      int sum = 0;
      for (int i = 0; i < sorted.length; i++) {
        if ((mask >> i & 1) == 1) { picked.add(sorted[i]); sum += sorted[i]; }   //@ pick
      }
      if (sum == price) found.add(picked);                //@ keep
    }
    return new ArrayList<>(found);                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <vector>
using namespace std;

vector<vector<int>> exactPayments(vector<int> vouchers, int price) {
  sort(vouchers.begin(), vouchers.end());                 //@ sort
  int n = vouchers.size();
  set<vector<int>> found;
  for (int mask = 0; mask < 1 << n; mask++) {
    vector<int> picked;
    int sum = 0;
    for (int i = 0; i < n; i++) {
      if (mask >> i & 1) { picked.push_back(vouchers[i]); sum += vouchers[i]; }   //@ pick
    }
    if (sum == price) found.insert(picked);               //@ keep
  }
  return vector<vector<int>>(found.begin(), found.end());   //@ end
}
`,
      },
    },
    {
      id: 'too-much-or-too-little',
      name: 'Stop when the rest is too much or too little',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'The bound stays, but the search is rarely near it. With one list of 16 vouchers, worth 126 in all, and a price of 110 it chose 471 times. Without the stop for too little it was 20,678 times.',
      idea: [
        'Sort the vouchers and choose from left to right. After each choice go on behind it, and give it back when everything behind it has been tried.',
        'Two looks tell that a row of choices is dead. The next voucher is worth more than what is missing: then so is each one behind it. Or all vouchers from here on together are worth less than what is missing: then no selection of them can do.',
        'The second look works only because every voucher is there once. It needs the sum from each place to the end, which is written down once, before the search.',
        'And as always with equal values: if a voucher was given back, a twin of it cannot bring anything new at the same place.',
      ],
      right: 'What is cut away holds no answer. A sum with a voucher that is too large stays too large, and a rest whose whole worth is too small has no selection that is large enough. A skipped twin could only begin ways that its left neighbour has begun already. Everything else is tried.',
      use: 'Whenever things run out: ask not only whether you have too much, but also whether what is left can still be enough. If each value could be used again and again, the second question would be useless.',
      views: {
        sorted: { type: 'row', label: 'sorted vouchers' }, rest: { type: 'row', label: 'worth of this one and all behind it', index: false },
        tree: { type: 'tree', label: 'vouchers chosen, red: never tried' },
      },
      *steps({ vouchers, price }) {
        const sorted = rising(vouchers), n = sorted.length, rest = sorted.map((_, i) => sorted.slice(i).reduce((a, b) => a + b))
        const hand = [], way = [0], found = [], tree = sprout(), cut = [], fruitful = [], barren = []
        let tries = 0, saved = 0
        const draw = (at, say, from, missing, tone, look = {}, end = false) => ({
          at, say, vars: { missing, from },
          sorted: { cells: sorted, at: from < n ? { from } : {}, tone: { [tone]: hand.map(([, i]) => i), ...look } }, rest: { cells: rest, tone: look.bad && at.includes('little') ? { bad: [look.bad[0]] } : {} },
          tree: tree.draw(way, { [end ? 'good' : 'kept']: fruitful, gone: barren, bad: cut, [tone]: way.slice(1) }),
        })
        const values = () => hand.map(([v]) => v), here = () => (hand.length ? `Back at ${plus(values())}` : 'Back at the start')
        const from = (i) => Array.from({ length: n - i }, (_, k) => i + k)
        yield draw(['sort', 'rest'], `Sort the vouchers. Below each one stands what it is worth together with all behind it. ${price} ${price === 1 ? 'is' : 'are'} missing at the start.`, 0, price, 'now')
        if (sorted[0] > price) yield draw('much', `Even the smallest voucher, ${sorted[0]}, is worth more than ${price}. Nothing can be done.`, 0, price, 'now', { bad: from(0) })
        else if (rest[0] < price) yield draw('little', `All vouchers together are worth ${rest[0]}, less than ${price}. No selection has to be tried.`, 0, price, 'now', { bad: from(0) })
        function* choose(start, missing) {
          for (let i = start; i < n; i++) {
            const v = sorted[i], before = found.length
            if (v > missing) {
              if (i > start) yield draw(['back', 'much'], `${here()}, ${missing} missing. The ${v} is more than that, and so ${i === n - 1 ? 'nothing else fits' : 'is all behind it'}.`, i, missing, 'now', { bad: from(i) })
              return
            }
            if (rest[i] < missing) {
              const lost = 2 ** (n - i) - 1
              saved += lost
              cut.push(tree.add(way.at(-1), i < n - 1 ? `${v}+` : v, lost))
              if (i > start) yield draw(['back', 'little'], `${here()}, ${missing} missing. ${i === n - 1 ? `The ${v} is all that is left` : `All from place ${i} on are worth only ${rest[i]}`}: too little. ${picks(lost)} never tried.`, i, missing, 'now', { bad: from(i) })
              return
            }
            if (i > start && v === sorted[i - 1]) {
              const lost = 2 ** (n - 1 - i)
              saved += lost
              cut.push(tree.add(way.at(-1), v, lost))
              yield draw(['back', 'twin'], `${here()}. The next ${v} would begin the same ways as the ${v} just given back. Skip it, and ${picks(lost)} with it.`, i, missing, 'now', { pair: [i - 1, i] })
              continue
            }
            const left = missing - v, id = tree.add(way.at(-1), v), swap = i > start && sorted[i - 1] !== v ? `Give the ${sorted[i - 1]} back and take the ${v}` : `Take ${start ? 'also ' : ''}the ${v}`
            tries++
            hand.push([v, i]); way.push(id)
            if (!left) {
              found.push(values())
              yield draw(['take', 'found'], `${swap}. Nothing is missing any more: ${plus(values())} makes ${price}. Write it down.`, i + 1, 0, 'good')
            } else if (sorted[i + 1] > left) yield draw(['take', 'much'], `${swap}. ${left} ${left === 1 ? 'is' : 'are'} missing, but the next voucher is worth ${sorted[i + 1]}. Nothing fits here, so go back.`, i + 1, left, 'now', { bad: from(i + 1) })
            else {
              yield draw('take', `${swap}. ${left} ${left === 1 ? 'is' : 'are'} missing, and ${rest[i + 1]} lie behind it. That can still work.`, i + 1, left, 'now')
              yield* choose(i + 1, left)
            }
            hand.pop(); way.pop();
            (found.length > before ? fruitful : barren).push(id)
          }
        }
        yield* choose(0, price)
        yield draw('end', `Done, ${found.length ? ways(found.length) : 'and no way'} found with ${tries === 1 ? '1 choice' : `${tries} choices`}.${saved ? ` ${picks(saved)} hang${saved === 1 ? 's' : ''} at the red circles and ${saved === 1 ? 'was' : 'were'} never tried.` : ''}`, 0, price, 'now', {}, true)
        return found
      },
      code: {
        python: `
def exact_payments(vouchers, price):
    vouchers = sorted(vouchers)                          #@ sort
    n = len(vouchers)
    rest = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        rest[i] = rest[i + 1] + vouchers[i]              #@ rest
    ways, hand = [], []

    def choose(start, missing):
        if missing == 0:
            ways.append(hand[:])                         #@ found
            return
        for i in range(start, n):
            if vouchers[i] > missing:                    #@ much
                break
            if rest[i] < missing:                        #@ little
                break
            if i > start and vouchers[i] == vouchers[i - 1]:   #@ twin
                continue
            hand.append(vouchers[i])                     #@ take
            choose(i + 1, missing - vouchers[i])
            hand.pop()                                   #@ back

    choose(0, price)
    return ways                                          #@ end
`,
        js: `
function exactPayments(vouchers, price) {
  const sorted = [...vouchers].sort((a, b) => a - b);    //@ sort
  const n = sorted.length, rest = Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    rest[i] = rest[i + 1] + sorted[i];                   //@ rest
  }
  const ways = [], hand = [];

  function choose(from, missing) {
    if (missing === 0) {
      ways.push([...hand]);                              //@ found
      return;
    }
    for (let i = from; i < n; i++) {
      if (sorted[i] > missing) break;                    //@ much
      if (rest[i] < missing) break;                      //@ little
      if (i > from && sorted[i] === sorted[i - 1]) continue;   //@ twin
      hand.push(sorted[i]);                              //@ take
      choose(i + 1, missing - sorted[i]);
      hand.pop();                                        //@ back
    }
  }

  choose(0, price);
  return ways;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sorted, rest;

  static List<List<Integer>> exactPayments(int[] vouchers, int price) {
    sorted = vouchers.clone();
    Arrays.sort(sorted);                                 //@ sort
    rest = new int[sorted.length + 1];
    for (int i = sorted.length - 1; i >= 0; i--) {
      rest[i] = rest[i + 1] + sorted[i];                 //@ rest
    }
    List<List<Integer>> ways = new ArrayList<>();
    choose(0, price, new ArrayList<>(), ways);
    return ways;                                         //@ end
  }

  static void choose(int from, int missing, List<Integer> hand, List<List<Integer>> ways) {
    if (missing == 0) {
      ways.add(new ArrayList<>(hand));                   //@ found
      return;
    }
    for (int i = from; i < sorted.length; i++) {
      if (sorted[i] > missing) break;                    //@ much
      if (rest[i] < missing) break;                      //@ little
      if (i > from && sorted[i] == sorted[i - 1]) continue;   //@ twin
      hand.add(sorted[i]);                               //@ take
      choose(i + 1, missing - sorted[i], hand, ways);
      hand.remove(hand.size() - 1);                      //@ back
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void choose(const vector<int>& sorted, const vector<int>& rest, int from, int missing,
            vector<int>& hand, vector<vector<int>>& ways) {
  if (missing == 0) {
    ways.push_back(hand);                                //@ found
    return;
  }
  for (int i = from; i < (int)sorted.size(); i++) {
    if (sorted[i] > missing) break;                      //@ much
    if (rest[i] < missing) break;                        //@ little
    if (i > from && sorted[i] == sorted[i - 1]) continue;   //@ twin
    hand.push_back(sorted[i]);                           //@ take
    choose(sorted, rest, i + 1, missing - sorted[i], hand, ways);
    hand.pop_back();                                     //@ back
  }
}

vector<vector<int>> exactPayments(vector<int> vouchers, int price) {
  sort(vouchers.begin(), vouchers.end());                //@ sort
  int n = vouchers.size();
  vector<int> rest(n + 1, 0), hand;
  for (int i = n - 1; i >= 0; i--) {
    rest[i] = rest[i + 1] + vouchers[i];                 //@ rest
  }
  vector<vector<int>> ways;
  choose(vouchers, rest, 0, price, hand, ways);
  return ways;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lists a way again for each equal voucher',
      js: `
function exactPayments(vouchers, price) {
  const sorted = [...vouchers].sort((a, b) => a - b), ways = [], hand = [];
  const choose = (from, missing) => {
    if (missing === 0) { ways.push([...hand]); return; }
    for (let i = from; i < sorted.length && sorted[i] <= missing; i++) { hand.push(sorted[i]); choose(i + 1, missing - sorted[i]); hand.pop(); }
  };
  choose(0, price);
  return ways;
}
`,
    },
    {
      name: 'Hands the same voucher over several times',
      js: `
function exactPayments(vouchers, price) {
  const sorted = [...new Set(vouchers)].sort((a, b) => a - b), ways = [], hand = [];
  const choose = (from, missing) => {
    if (missing === 0) { ways.push([...hand]); return; }
    for (let i = from; i < sorted.length && sorted[i] <= missing; i++) { hand.push(sorted[i]); choose(i, missing - sorted[i]); hand.pop(); }
  };
  choose(0, price);
  return ways;
}
`,
    },
    {
      name: 'Never puts two equal vouchers together',
      js: `
function exactPayments(vouchers, price) {
  const sorted = [...vouchers].sort((a, b) => a - b), ways = [], hand = [];
  const choose = (from, missing) => {
    if (missing === 0) { ways.push([...hand]); return; }
    for (let i = from; i < sorted.length && sorted[i] <= missing; i++) {
      if (i > 0 && sorted[i] === sorted[i - 1]) continue;
      hand.push(sorted[i]); choose(i + 1, missing - sorted[i]); hand.pop();
    }
  };
  choose(0, price);
  return ways;
}
`,
    },
    {
      name: 'Stops although the rest is just enough',
      js: `
function exactPayments(vouchers, price) {
  const sorted = [...vouchers].sort((a, b) => a - b), ways = [], hand = [];
  const worth = (i) => sorted.slice(i).reduce((a, b) => a + b, 0);
  const choose = (from, missing) => {
    if (missing === 0) { ways.push([...hand]); return; }
    for (let i = from; i < sorted.length && sorted[i] <= missing && worth(i) > missing; i++) {
      if (i > from && sorted[i] === sorted[i - 1]) continue;
      hand.push(sorted[i]); choose(i + 1, missing - sorted[i]); hand.pop();
    }
  };
  choose(0, price);
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that vouchers can be equal', text: 'With 3, 5 and 3 the search finds 3 + 5 twice, once with each of the two 3s. On the counter nobody sees a difference. Skip a voucher when its left neighbour has the same value and was just given back.', wrong: 'Lists a way again for each equal voucher', shows: { vouchers: [3, 5, 3], price: 8 } },
    { title: 'Going on at the same place', text: 'The next choice has to begin at `i + 1`. With `i` a voucher can be used again and again, and 18 would be made of three 6s although there are two.', wrong: 'Hands the same voucher over several times', shows: { vouchers: [6, 11, 6], price: 18 } },
    { title: 'Skipping every equal neighbour', text: 'The test needs `i > from`, not `i > 0`. A twin is useless in place of the first one, but beside it it is welcome: 4 + 4 + 6 needs both.', wrong: 'Never puts two equal vouchers together', shows: { vouchers: [4, 4, 6], price: 14 } },
    { title: 'Cutting when the rest is exactly enough', text: 'If 9 are missing and the rest is worth 9, there is one way: take them all. Only a rest that is worth less may be cut.', wrong: 'Stops although the rest is just enough', shows: { vouchers: [6, 1, 2], price: 9 } },
  ],
  questions: [
    { q: 'What changes against numbers that may be used again?', a: 'The next choice begins one place further on, and equal numbers have to be skipped. In return you gain a second reason to stop: the numbers run out, so you know what the rest is worth at most.' },
    { q: 'When does the stop for too little save the most?', a: 'When the price is close to the worth of all vouchers. Then only a few may stay in the drawer, and the search ends soon after leaving out too many. With a low price the other stop does the work.' },
    { q: 'Why sort at all?', a: 'For three reasons. Equal vouchers lie side by side, all behind one that is too large are too large as well, and the ways come out in a form that is easy to compare.' },
    { q: 'What if I only need to know whether some way exists?', a: 'Then a table is better: for each sum up to the price note whether it can be reached. That takes the number of vouchers times the price in steps and lists nothing.' },
    { q: 'Does it work with values below zero?', a: 'Not like this. With negative values the sum can fall again, so neither too much nor too little would be final. Both stops rest on every voucher being worth something.' },
  ],
  related: ['numbers-that-add-up-to-a-target', 'selections-with-equal-values', 'can-some-numbers-reach-the-sum', 'reach-a-sum-with-forty-numbers'],
}
