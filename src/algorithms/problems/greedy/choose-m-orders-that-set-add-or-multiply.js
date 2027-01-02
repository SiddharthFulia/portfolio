const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const MOD = 1000000007n
const rest = (xs) => Number(xs.reduce((a, b) => (a * BigInt(b)) % MOD, 1n))
const short = (v) => (v >= 10000 ? `${Math.round(v / 1000)}k` : v)
const two = (x) => `${Math.round(x * 100) / 100}`
const one = (x) => `${x < 100 ? Math.round(x * 10) / 10 : short(Math.round(x))}`
const signOf = ([kind, , v]) => `${['', '=', '+', '×'][kind]}${short(v)}`
// Each order as an addition or a multiplication. `of` is its place in the list, and a set order that is no use is left out
function usefulOnes(strength, orders) {
  const best = new Map(), out = []
  orders.forEach(([kind, i, v], of) => {
    if (kind === 1) { if (v > strength[i] && !(best.has(i) && orders[best.get(i)][2] >= v)) best.set(i, of) }
    else out.push({ of, i, gain: kind === 2 ? v : v - 1, times: kind === 3 ? v : 0 })
  })
  for (const [i, of] of best) out.push({ of, i, gain: orders[of][2] - strength[i], times: 0 })
  return out.sort((a, b) => a.of - b.of)
}
// A second way to the answer for the large tests: whole numbers of 24 places in place of fractions
function byPlaces({ strength, orders, m }) {
  const all = usefulOnes(strength, orders).sort((a, b) => b.gain - a.gain), size = [...strength], sums = [...strength], kept = []
  for (const o of all) { o.key = (BigInt(o.gain) * 10n ** 24n) / BigInt(o.times ? 1 : size[o.i]); if (!o.times) size[o.i] += o.gain }
  all.sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : 0))
  for (const o of all.slice(0, m)) { if (o.times) kept.push(o.times); else sums[o.i] += o.gain }
  return rest([...kept, ...sums])
}
// Two amplifiers that both grow very large. Of their last additions only one is allowed, and the two products differ by 1.
// The one that must stay away belongs to amplifier `less`
function twins(r, n, less = 0) {
  const k = (n - 2) >> 1, x = 900000, t = Math.round((k * 950000) / x), strength = [r.int(1, 1000), r.int(1, 1000)], orders = []
  for (const i of [0, 1]) {
    const own = i === less ? x : x + 1, total = 1 + t * own - strength[i], base = Math.floor(total / k), adds = range(0, k).map((j) => base + (j < total - base * k ? 1 : 0))
    for (let j = 0; j + 1 < k; j += 2) { const d = r.int(0, 30000); adds[j] += d; adds[j + 1] -= d }
    orders.push([2, i, own], ...adds.map((a) => [2, i, a]))
  }
  // In the list it stands in front of its twin, so whoever finds them equal and takes the first one is wrong
  const list = r.shuffle(orders), [a, b] = [less, 1 - less].map((i) => list.reduce((best, o, at) => (o[1] === i && (best < 0 || o[2] <= list[best][2]) ? at : best), -1))
  if (a > b) [list[a], list[b]] = [list[b], list[a]]
  return { strength, orders: list, m: 2 * k + 1 }
}
// All additions but one: leave out the smallest of the first amplifier or that of the second
const twinsWant = ({ strength, orders }) => {
  const sums = [...strength], least = [Infinity, Infinity]
  for (const [, i, v] of orders) { sums[i] += v; least[i] = Math.min(least[i], v) }
  const [p, q] = [[sums[0] - least[0], sums[1]], [sums[0], sums[1] - least[1]]]
  return rest(BigInt(p[0]) * BigInt(p[1]) > BigInt(q[0]) * BigInt(q[1]) ? p : q)
}
const STRENGTH = { type: 'row', label: 'strength of each amplifier' }

// The right way, but the factors are compared by whatever number `rate` gives. Among equal ones the first of the list wins
const WITH = (rate) => `
function largestProduct(strength, orders, m) {
  const target = new Map(), adds = strength.map(() => []), all = [];
  const rate = (size, gain) => ${rate};
  orders.forEach(([kind, i, value], at) => {
    if (kind === 2) adds[i].push([value, at]);
    else if (kind === 3) all.push([rate(1, value - 1), at, i, 0, value]);
    else if (value > (target.get(i) ?? [strength[i]])[0]) target.set(i, [value, at]);
  });
  for (const [i, [value, at]] of target) adds[i].push([value - strength[i], at]);
  for (let i = 0; i < strength.length; i++) {
    let size = strength[i];
    for (const [gain, at] of adds[i].sort((a, b) => b[0] - a[0])) {
      all.push([rate(size, gain), at, i, gain, 1]);
      size += gain;
    }
  }
  const sums = [...strength];
  let product = 1n;
  for (const [, , i, gain, times] of all.sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, m)) {
    sums[i] += gain;
    product = (product * BigInt(times)) % 1000000007n;
  }
  for (const s of sums) product = (product * BigInt(s)) % 1000000007n;
  return Number(product);
}
`

export default {
  rank: 22008,
  title: 'Choose m orders that set, add or multiply',
  known: ['Greedy by ratio'],
  also: ['assign add multiply operations', 'maximise the product with at most m upgrades', 'turn additions into multiplications', 'compare fractions exactly'],
  level: 'very hard',
  sections: ['sorting', 'numbers'],
  parts: { greedy: 'sort-and-pair', sorting: 'custom-order', numbers: 'powers-and-sequences' },
  tags: ['greedy', 'sorting', 'maths', 'remainders'],
  topics: ['sorting'],
  about: 'Three kinds of orders make amplifiers stronger, and only some of them may be carried out. Which ones give the largest product?',

  task: [
    'The signal of a radio telescope runs through a chain of amplifiers. Amplifier `i` makes it `strength[i]` times as strong, so the whole chain has the **product** of all strengths.',
    'There is a list of `orders` for the workshop, each `[kind, i, value]`. Kind 1 **sets** the strength of amplifier `i` to `value`, kind 2 **adds** `value` to it, and kind 3 **multiplies** it by `value`.',
    'Carry out at most `m` of the orders, each once at most and in any order you like. Return the largest product that is possible, as the remainder after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'largestProduct',
    takes: {
      strength: { type: 'int[]', label: 'Strength of each amplifier', min: 1, max: 1000000, least: 1, upTo: 100000, most: 4 },
      orders: { type: 'int[][]', label: 'Orders: kind, amplifier, value', min: 0, max: 1000000, least: 0, upTo: 100000, most: 7 },
      m: { type: 'int', label: 'Orders allowed', min: 0, max: 100000 },
    },
    gives: 'int',
    valid({ strength, orders }) {
      const odd = orders.find((o) => o.length !== 3 || o[0] < 1 || o[0] > 3 || o[1] >= strength.length || o[2] < 1)
      if (odd) return `[${odd.join(', ')}] is no order. Write a kind from 1 to 3, an amplifier from 0 to ${strength.length - 1} and a value of 1 or more.`
    },
  },
  examples: [
    { in: { strength: [3, 2, 4], orders: [[2, 1, 3], [3, 2, 3], [2, 1, 8], [1, 1, 12], [2, 2, 3], [1, 1, 11], [3, 2, 2]], m: 4 }, out: 1512, why: 'Set amplifier 1 to 12. Add 3 to amplifier 2 and only then multiply it by 3 and by 2, which makes 42. The product is 3 · 12 · 42.' },
    { in: { strength: [7], orders: [[1, 0, 5]], m: 1 }, out: 7, why: 'The only order would make the amplifier weaker, and nobody has to carry it out.' },
    { in: { strength: [5000, 40, 5000], orders: [[3, 1, 2]], m: 1 }, out: 999999993, why: 'The largest product is 2,000,000,000. That its remainder is smaller than the product without any order does not matter.' },
  ],
  limits: [
    { is: '1 to 100,000 amplifiers, 0 to 100,000 orders', so: 'Looking through all orders for the next one each time would be 5 billion steps.' },
    { is: 'Strengths and values from 1 to 1,000,000', so: 'One amplifier can grow to 10 to the power of 11, and two fractions multiplied crosswise reach 10 to the power of 17. That needs 64 bits.' },
  ],
  hints: [
    'Say you have chosen the orders already. In which order do you carry out setting, adding and multiplying on the same amplifier?',
    'How many set orders for one amplifier can be of use? And if one is, which addition would do the same?',
    'An amplifier of strength 4 gets 2 more. By how much is the whole product multiplied? Then compare that with an order that multiplies.',
  ],
  asks: {
    views: { strength: STRENGTH, orders: { type: 'grid', label: 'orders' } },
    *steps({ strength, orders, m }) {
      const grid = (tone = {}) => ({ rows: [orders.map((o) => o[1]), orders.map(signOf)], left: ['for', 'order'], tone }), cols = (list) => list.flatMap((c) => [[0, c], [1, c]])
      yield { say: `Three amplifiers, and the signal runs through all of them: 3 · 2 · 4 = 24. Of the seven orders ${m} are allowed.`, strength: { cells: strength }, orders: grid() }
      yield { say: 'The two that multiply are for amplifier 2. Both together make the product 6 times as large.', strength: { cells: [3, 2, 24], tone: { now: [2] } }, orders: grid({ now: cols([1, 6]) }) }
      yield { say: 'Adding 3 to amplifier 2 should come before that: (4 + 3) · 6 = 42, and not 4 · 6 + 3 = 27.', strength: { cells: [3, 2, 42], tone: { now: [2] } }, orders: grid({ now: cols([4]), kept: cols([1, 6]) }) }
      yield { say: 'For amplifier 1 the last one is best: set to 12. It had 2, so this is as good as adding 10.', strength: { cells: [3, 12, 42], tone: { now: [1] } }, orders: grid({ now: cols([3]), kept: cols([1, 4, 6]) }) }
      yield { say: 'Adding 8 to amplifier 1 looks large, but it has 12 by now. 20 for 12 is less than 7 for 4. So 1512 it is.', strength: { cells: [3, 12, 42], tone: { good: [0, 1, 2] } }, orders: grid({ bad: cols([2]), good: cols([1, 3, 4, 6]) }) }
    },
  },
  hidden: [
    { name: 'A step backwards', in: { strength: [9, 1], orders: [[1, 0, 4], [2, 1, 1]], m: 2 }, breaks: 'Using all orders that are allowed. Setting 9 to 4 is a loss, so here one order is enough.', catches: ['The largest numbers first', 'Multiplying first of all'] },
    { name: 'Set twice', in: { strength: [2, 3], orders: [[1, 0, 8], [1, 0, 7], [2, 1, 1]], m: 2 }, breaks: 'Two set orders for the same amplifier. After 8 the other one, 7, is worth nothing, and the small addition is better.', catches: ['Several set orders for one'] },
    { name: 'The second one counts less', in: { strength: [2, 3], orders: [[2, 0, 4], [2, 0, 3], [2, 1, 2]], m: 2 }, breaks: 'Measuring every addition by the strength at the start. After 2 + 4 = 6 another 3 is only half as much again.', catches: ['Measures additions by the first strength'] },
    { name: 'In the wrong turn', in: { strength: [5], orders: [[3, 0, 2], [2, 0, 3]], m: 2 }, breaks: 'Carrying the orders out as they stand in the list. Doubling first makes 13, adding first makes 16.', catches: ['Carries them out as they are listed'] },
    { name: 'Adding or doubling', in: { strength: [2, 2], orders: [[3, 1, 2], [2, 0, 3]], m: 1 }, breaks: 'Comparing 2 with 3 / 2. Doubling makes the product 2 times as large, and adding 3 to 2 makes it 5 / 2 times as large.', catches: ['Multiplying first of all'] },
    { name: 'Nothing in the list', in: { strength: [1000000, 1000000, 3], orders: [], m: 100000 }, breaks: 'Counting up to m although there are no orders, and forgetting the remainder when nothing is changed.' },
    { name: 'Nothing allowed', in: { strength: [6, 7], orders: [[3, 0, 9], [1, 1, 50]], m: 0 }, breaks: 'Taking the first factor before looking at m.' },
    { name: 'Nearly the same', in: { strength: [1000000, 999999], orders: [[2, 0, 1], [2, 1, 1]], m: 1 }, breaks: 'Numbers with too few places. 1.000001 and 1.000001000001 are the same as `float`, but only the second one is right.', catches: ['Compares the factors as float'] },
    { name: 'A few hundred orders', size: 300, make: 'random', breaks: 'Whatever is right only for a handful of orders. Both ways have to agree here.', catches: ['The largest numbers first', 'Multiplying first of all', 'Measures additions by the first strength', 'Carries them out as they are listed', 'Takes the largest remainder'] },
    { name: 'A thousand for a single one', size: 1002, make: (r, n) => ({ strength: [7, 3], orders: r.shuffle([...range(0, n - 2).map(() => [2, 0, 1000000]), [2, 0, 500000], [2, 1, 1]]), m: n + 5 }), breaks: 'Dividing by a remainder. The first strength is exactly 1,000,000,007 on the way, and nobody can divide by the remainder 0.' },
    { name: 'Alike for many digits', size: 20002, make: (r, n) => twins(r, n), want: twinsWant, breaks: 'Comparing the factors or their logarithms as `double`. The last two are equal in 17 places, and the products differ by 1.', catches: ['best-next: python', 'Compares the factors as double', 'Compares the factors as float'], near: ['best-next: js, java, cpp'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', want: byPlaces, breaks: 'Searching the largest factor among all orders again and again.', catches: ['best-next'] },
    { name: 'Largest size, alike to the end', size: 100000, make: (r, n) => twins(r, n), want: twinsWant, breaks: 'Comparing gain by strength as `double` and stopping there. Only the products multiplied crosswise differ, and they reach 4 · 10 to the power of 16.', catches: ['best-next', 'Compares the factors as double', 'Compares the factors as float'] },
    { name: 'Largest size, alike the other way round', size: 100000, make: (r, n) => twins(r, n, 1), want: twinsWant, breaks: 'Being right in the test before by luck. Whoever finds both equal and takes the amplifier with the larger number is wrong here.', catches: ['best-next', 'Compares the factors as double', 'Compares the factors as float'] },
    { name: 'Largest size, all the same', size: 100000, make: (r, n) => ({ strength: Array(n).fill(10), orders: r.shuffle(range(0, n)).map((i) => [2, i, 5]), m: n >> 1 }), want: ({ strength: { length: n } }) => rest([...Array(n >> 1).fill(15), ...Array(n - (n >> 1)).fill(10)]), breaks: 'A comparison that is slow or never ends when all factors are equal.', catches: ['best-next'] },
  ],
  random(r, n = r.int(0, 7)) {
    const many = n > 7, a = many ? n : r.int(1, 4), top = many ? 1000000 : 12
    return { strength: r.ints(a, 1, many ? 1000000 : 9), orders: range(0, n).map(() => { const kind = r.int(1, 3); return [kind, r.int(0, a - 1), r.int(1, kind === 3 && r.chance(0.8) ? 4 : top)] }), m: many ? n >> 1 : r.int(0, n + 1) }
  },
  worst: (n) => ({ strength: range(0, n).map((i) => 1 + ((i * 7919) % 1000)), orders: range(0, n).map((i) => [1 + (i % 3), (i * 31) % n, 1 + ((i * 104729) % 1000000)]), m: n >> 1 }),

  approaches: [
    {
      id: 'best-next',
      name: 'Take the best order, then look again',
      time: 'O(q · m)', space: 'O(n + q)',
      growth: false,
      cost: 'q is the number of orders, and n that of amplifiers. Each of the m rounds looks at all orders that are left. With 1,000 orders that is half a million looks at most, with 100,000 already 5 billion.',
      idea: [
        'First it must be clear what comes when: setting, then adding, then multiplying. Setting wipes out what was added before, and a multiplication should have as much as possible to work on.',
        'So for each amplifier only the largest set order can be of use, and only if it is above the strength at the start. Then it is the same as an **addition** of the difference.',
        'Now each order multiplies the whole product by something. Adding g to a strength of s makes it (s + g) / s times as large. Take the order with the largest factor, change the strength, and look again: for the other additions to this amplifier the factor is smaller now.',
      ],
      right: [
        'Look at the additions to one amplifier. If two of them are carried out, the order does not matter for the sum, so we may say that the larger one came first. Counted like this, each further factor of one amplifier is smaller than the one before.',
        'Now take any best choice that leaves out the largest factor there is, and swap it in for a smaller one. Nothing that was chosen needs the smaller one before it, so this is allowed, and the product does not get smaller. In this way every best choice can be turned into ours.',
      ],
      use: 'For a few thousand orders, or when new orders arrive between two rounds.',
      views: { strength: STRENGTH, orders: { type: 'grid', label: 'orders, and the factor of each right now' } },
      *steps({ strength, orders, m }) {
        const all = usefulOnes(strength, orders), size = [...strength], times = strength.map(() => 1), done = new Set(), useful = new Set(all.map((o) => o.of))
        const factor = (o) => (o.times ? o.times : (size[o.i] + o.gain) / size[o.i]), now = (k) => { const o = all.find((a) => a.of === k); return !o ? '-' : done.has(k) ? '' : one(factor(o)) }
        const grid = (tone = {}) => ({ rows: [orders.map((o) => o[1]), orders.map(signOf), orders.map((_, k) => { const o = all.find((a) => a.of === k); return !o ? '-' : o.times ? `×${short(o.times)}` : `+${short(o.gain)}` }), orders.map((_, k) => now(k))], left: ['for', 'order', 'as', 'times'], tone: { gone: orders.flatMap((_, k) => (useful.has(k) ? [] : range(0, 4).map((r) => [r, k]))), kept: [...done].flatMap((k) => range(0, 4).map((r) => [r, k])), ...tone } })
        const row = (tone = {}) => ({ cells: size.map((s, i) => short(s * times[i])), tone })
        const sets = orders.filter((o) => o[0] === 1).length, kept = all.filter((o) => orders[o.of][0] === 1)
        yield { at: 'begin', say: !orders.length ? 'There is no order at all.' : !sets ? 'No order sets anything, so all of them add or multiply.' : !kept.length ? 'To set an amplifier to less than it has is of no use. That order is out.' : `Only the largest order that sets an amplifier is of use. ${kept.slice(0, 2).map((o) => `From ${strength[o.i]} to ${orders[o.of][2]} is as good as adding ${o.gain}`).join('. ')}.`, vars: {}, strength: row(), orders: grid({ now: kept.map((o) => [2, o.of]) }) }
        for (let round = 0; round < m && done.size < all.length; round++) {
          const open = all.filter((o) => !done.has(o.of)), best = open.reduce((a, b) => (factor(b) > factor(a) ? b : a)), f = two(factor(best)), from = size[best.i]
          done.add(best.of)
          if (best.times) times[best.i] *= best.times; else size[best.i] += best.gain
          const others = best.times ? [] : open.filter((o) => o !== best && o.i === best.i && !o.times)
          yield { at: ['search', best.times ? 'multiply' : 'add'], say: `The largest factor is ${f}. ${best.times ? `Amplifier ${best.i} is multiplied by ${best.times}` : `Amplifier ${best.i} gets ${best.gain} more, from ${from} to ${size[best.i]}${times[best.i] > 1 ? ' before it is multiplied' : ''}`}.${others.length ? ` ${others.length === 1 ? 'The other addition' : 'The other additions'} to it ${others.length === 1 ? 'is' : 'are'} worth less now.` : ''}`, vars: { round }, strength: row({ now: [best.i] }), orders: grid({ now: [[3, best.of]], pair: others.map((o) => [3, o.of]) }) }
        }
        const sums = size.map((s, i) => s * times[i])
        yield { at: 'end', say: `${done.size === all.length && done.size < m ? 'No useful order is left' : `${done.size} ${done.size === 1 ? 'order is' : 'orders are'} carried out`}. The product is ${sums.join(' · ')}${sums.length > 1 ? ` = ${sums.reduce((a, b) => a * b, 1)}` : ''}${sums.reduce((a, b) => a * b, 1) > 1e9 + 6 ? `, and the remainder ${rest(sums)}` : ''}.`, vars: {}, strength: row({ good: range(0, size.length) }), orders: grid() }
        return rest(sums)
      },
      code: {
        python: `
def largest_product(strength, orders, m):
    size, target, left, product = strength[:], {}, [], 1   #@ begin
    for kind, i, value in orders:                      #@ begin
        if kind > 1:
            left.append((kind, i, value))
        elif value > max(strength[i], target.get(i, 0)):
            target[i] = value
    for i, value in target.items():                    #@ begin
        left.append((2, i, value - strength[i]))
    for round in range(min(m, len(left))):
        pick, top, below = 0, -1, 1                    #@ search
        for k, (kind, i, value) in enumerate(left):    #@ search
            gain, base = (value, size[i]) if kind == 2 else (value - 1, 1)   #@ search
            if gain * below > top * base:              #@ search
                pick, top, below = k, gain, base       #@ search
        kind, i, value = left.pop(pick)                #@ search
        if kind == 2:
            size[i] += value                           #@ add
        else:
            product = product * value % 1000000007     #@ multiply
    for s in size:                                     #@ end
        product = product * s % 1000000007             #@ end
    return product                                     #@ end
`,
        js: `
function largestProduct(strength, orders, m) {
  const size = [...strength], target = new Map(), left = [];   //@ begin
  for (const [kind, i, value] of orders) {             //@ begin
    if (kind > 1) left.push([kind, i, value]);
    else if (value > Math.max(strength[i], target.get(i) ?? 0)) target.set(i, value);
  }
  for (const [i, value] of target) left.push([2, i, value - strength[i]]);   //@ begin
  let product = 1n;                                    //@ begin
  for (let round = 0; round < m && left.length > 0; round++) {
    let pick = 0, top = -1, below = 1;                 //@ search
    for (let k = 0; k < left.length; k++) {            //@ search
      const [kind, i, value] = left[k];                //@ search
      const gain = kind === 2 ? value : value - 1, base = kind === 2 ? size[i] : 1;   //@ search
      if (larger(gain, base, top, below)) [pick, top, below] = [k, gain, base];   //@ search
    }
    const [[kind, i, value]] = left.splice(pick, 1);   //@ search
    if (kind === 2) {
      size[i] += value;                                //@ add
    } else {
      product = (product * BigInt(value)) % 1000000007n;   //@ multiply
    }
  }
  for (const s of size) product = (product * BigInt(s)) % 1000000007n;   //@ end
  return Number(product);                              //@ end
}

// Is a / b larger than c / d? Only if both look the same, the exact way is needed.
function larger(a, b, c, d) {
  const x = a / b, y = c / d;
  return x !== y ? x > y : BigInt(a) * BigInt(d) > BigInt(c) * BigInt(b);
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestProduct(int[] strength, int[][] orders, int m) {
    int n = strength.length;
    long[] size = new long[n];                         //@ begin
    int[] target = strength.clone();                   //@ begin
    long product = 1;                                  //@ begin
    List<int[]> left = new ArrayList<>();              //@ begin
    for (int[] o : orders) {                           //@ begin
      if (o[0] > 1) left.add(o);
      else target[o[1]] = Math.max(target[o[1]], o[2]);
    }
    for (int i = 0; i < n; i++) {                      //@ begin
      size[i] = strength[i];                           //@ begin
      if (target[i] > strength[i]) left.add(new int[] {2, i, target[i] - strength[i]});
    }
    for (int round = 0; round < m && !left.isEmpty(); round++) {
      int pick = 0;                                    //@ search
      long top = -1, below = 1;                        //@ search
      for (int k = 0; k < left.size(); k++) {          //@ search
        int[] o = left.get(k);                         //@ search
        long gain = o[0] == 2 ? o[2] : o[2] - 1, base = o[0] == 2 ? size[o[1]] : 1;   //@ search
        if (gain * below > top * base) {               //@ search
          pick = k;
          top = gain;
          below = base;
        }
      }
      int[] best = left.remove(pick);                  //@ search
      if (best[0] == 2) {
        size[best[1]] += best[2];                      //@ add
      } else {
        product = product * best[2] % 1000000007;      //@ multiply
      }
    }
    for (long s : size) product = product * (s % 1000000007) % 1000000007;   //@ end
    return (int) product;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int largestProduct(const vector<int>& strength, const vector<vector<int>>& orders, int m) {
  const int n = strength.size();
  vector<long long> size(strength.begin(), strength.end());   //@ begin
  vector<int> target = strength;                       //@ begin
  vector<vector<int>> left;                            //@ begin
  long long product = 1;                               //@ begin
  for (const auto& o : orders) {                       //@ begin
    if (o[0] > 1) left.push_back(o);
    else target[o[1]] = max(target[o[1]], o[2]);
  }
  for (int i = 0; i < n; i++) {                        //@ begin
    if (target[i] > strength[i]) left.push_back({2, i, target[i] - strength[i]});
  }
  for (int round = 0; round < m && !left.empty(); round++) {
    size_t pick = 0;                                   //@ search
    long long top = -1, below = 1;                     //@ search
    for (size_t k = 0; k < left.size(); k++) {         //@ search
      const auto& o = left[k];                         //@ search
      long long gain = o[0] == 2 ? o[2] : o[2] - 1;    //@ search
      long long base = o[0] == 2 ? size[o[1]] : 1;     //@ search
      if (gain * below > top * base) {                 //@ search
        pick = k;
        top = gain;
        below = base;
      }
    }
    const vector<int> best = left[pick];               //@ search
    left.erase(left.begin() + pick);                   //@ search
    if (best[0] == 2) {
      size[best[1]] += best[2];                        //@ add
    } else {
      product = product * best[2] % 1000000007;        //@ multiply
    }
  }
  for (long long s : size) product = product * (s % 1000000007) % 1000000007;   //@ end
  return product;                                      //@ end
}
`,
      },
    },
    {
      id: 'one-row-of-factors',
      name: 'All factors in one sorted row',
      time: 'O(q log q)', space: 'O(n + q)',
      growth: false,
      cost: 'Each order is sorted twice: once among the additions to its amplifier, and once among all factors. For 100,000 orders that is less than 4 million comparisons. Going over the n amplifiers comes on top.',
      idea: [
        'Nobody has to look again after each step. The largest addition to an amplifier is certainly used before the smaller ones, so the factor of each is known from the beginning: sort the additions from large to small and let the strength grow along with them.',
        'Then there is only one kind of thing left: **factors**. Sort all of them and take the first m.',
        'Compare the fractions exactly. Both have a 1 in them, so gain by strength is enough, and a / b is larger than c / d if a · d is larger than c · b. And do not multiply the factors in the end, as remainders cannot be divided. Add the chosen gains to each strength, and multiply only then.',
      ],
      right: 'For one amplifier the gains fall and the strengths grow, so its factors fall too. The first m of the whole row therefore never hold an addition without the larger ones to the same amplifier. So they really can be carried out with just these factors, and no m factors have a larger product than the m largest.',
      use: 'For any number of orders, and as a pattern: bring different kinds of choices to the same unit first, then sort.',
      views: { strength: STRENGTH, orders: { type: 'grid', label: 'orders, turned into factors' }, row: { type: 'row', label: 'factors, the largest first' } },
      *steps({ strength, orders, m }) {
        const all = usefulOnes(strength, orders), useful = new Set(all.map((o) => o.of)), known = new Map()
        const as = (k) => { const o = all.find((a) => a.of === k); return !o ? '-' : o.times ? `×${short(o.times)}` : `+${short(o.gain)}` }
        const grid = (tone = {}) => ({ rows: [orders.map((o) => o[1]), orders.map(signOf), orders.map((_, k) => as(k)), orders.map((_, k) => (useful.has(k) ? known.get(k) ?? '' : '-'))], left: ['for', 'order', 'as', 'times'], tone: { gone: orders.flatMap((_, k) => (useful.has(k) ? [] : range(0, 4).map((r) => [r, k]))), ...tone } })
        const kept = all.filter((o) => orders[o.of][0] === 1), multiply = all.filter((o) => o.times)
        multiply.forEach((o) => known.set(o.of, one(o.times)))
        const sets = orders.filter((o) => o[0] === 1).length
        yield { at: 'begin', say: !orders.length ? 'There is no order at all, so the row of factors stays empty.' : `${!sets ? 'No order sets anything.' : !kept.length ? 'To set an amplifier to less than it has is of no use.' : `${kept.slice(0, 2).map((o) => `To set amplifier ${o.i} to ${orders[o.of][2]} is as good as adding ${o.gain}`).join('. ')}.`}${multiply.length ? ' What multiplies is a factor already.' : ''}`, vars: {}, strength: { cells: strength.map(short) }, orders: grid({ now: [...kept.map((o) => [2, o.of]), ...multiply.map((o) => [3, o.of])] }), row: { cells: [] } }
        const factors = multiply.map((o) => ({ ...o, f: o.times }))
        for (let i = 0; i < strength.length; i++) {
          const adds = all.filter((o) => o.i === i && !o.times).sort((a, b) => b.gain - a.gain)
          if (!adds.length) continue
          let size = strength[i]
          const text = adds.map((o) => { const f = (size + o.gain) / size, t = `${o.gain} on ${size} makes ${two(f)}`; factors.push({ ...o, f }); known.set(o.of, one(f)); size += o.gain; return t })
          yield { at: 'adds', say: `Additions to amplifier ${i}, the largest first: ${text.slice(0, 4).join(', then ')}${text.length > 4 ? ' and so on' : ''}.`, vars: { i }, strength: { cells: strength.map(short), tone: { now: [i] } }, orders: grid({ now: adds.map((o) => [3, o.of]) }), row: { cells: [] } }
        }
        factors.sort((a, b) => b.f - a.f)
        const pick = factors.slice(0, m), cells = factors.map((o) => two(o.f)), sums = [...strength], times = strength.map(() => 1)
        yield { at: 'sort', say: !factors.length ? 'Nothing is there to be sorted.' : `All factors in one row, sorted. ${m === 0 ? 'None is allowed' : factors.length <= m ? 'All of them may be used' : `The first ${m === 1 ? 'one is' : `${m} are`} used, whatever kind of order they come from`}.`, vars: {}, strength: { cells: strength.map(short) }, orders: grid({ good: pick.map((o) => [3, o.of]) }), row: { cells, tone: { good: range(0, pick.length) } } }
        for (const o of pick) { if (o.times) times[o.i] *= o.times; else sums[o.i] += o.gain }
        const final = sums.map((s, i) => s * times[i]), product = final.reduce((a, b) => a * b, 1), out = rest(final)
        yield { at: 'end', say: `First the additions, then the multiplications. The strengths are ${final.join(', ')} then${final.length > 1 ? `, and the product is ${product}` : ''}${product > 1e9 + 6 ? `, the remainder ${out}` : ''}.`, vars: { product: out }, strength: { cells: final.map(short), tone: { good: range(0, final.length) } }, orders: grid({ good: pick.map((o) => [3, o.of]) }), row: { cells, tone: { good: range(0, pick.length) } } }
        return out
      },
      code: {
        python: `
def largest_product(strength, orders, m):
    target, adds = {}, [[] for _ in strength]          #@ begin
    factors, product = [], 1                           #@ begin
    for kind, i, value in orders:                      #@ begin
        if kind == 2:
            adds[i].append(value)
        elif kind == 3:
            factors.append(((value - 1) * 10 ** 24, i, 0, value))
        elif value > max(strength[i], target.get(i, 0)):
            target[i] = value
    for i, value in target.items():                    #@ begin
        adds[i].append(value - strength[i])
    for i, gains in enumerate(adds):
        size = strength[i]
        for gain in sorted(gains, reverse=True):
            # 24 places are enough to tell any two of these fractions apart
            factors.append((gain * 10 ** 24 // size, i, gain, 1))   #@ adds
            size += gain                               #@ adds
    factors.sort(reverse=True)                         #@ sort
    sums = strength[:]                                 #@ end
    for _, i, gain, times in factors[:m]:              #@ end
        sums[i] += gain
        product = product * times % 1000000007
    for s in sums:                                     #@ end
        product = product * s % 1000000007             #@ end
    return product                                     #@ end
`,
        js: `
function largestProduct(strength, orders, m) {
  const target = new Map(), adds = strength.map(() => []), factors = [];   //@ begin
  for (const [kind, i, value] of orders) {             //@ begin
    const gain = value - 1;
    if (kind === 2) adds[i].push(value);
    else if (kind === 3) factors.push({ rate: gain, gain, size: 1, i, times: value });
    else if (value > Math.max(strength[i], target.get(i) ?? 0)) target.set(i, value);
  }
  for (const [i, value] of target) adds[i].push(value - strength[i]);   //@ begin
  for (let i = 0; i < strength.length; i++) {
    let size = strength[i];
    for (const gain of adds[i].sort((a, b) => b - a)) {
      factors.push({ rate: gain / size, gain, size, i, times: 0 });   //@ adds
      size += gain;                                    //@ adds
    }
  }
  factors.sort((a, b) => b.rate - a.rate || exact(a, b));   //@ sort
  const sums = [...strength];                          //@ end
  let product = 1n;                                    //@ end
  for (const { gain, i, times } of factors.slice(0, m)) {   //@ end
    if (times > 0) product = (product * BigInt(times)) % 1000000007n;
    else sums[i] += gain;
  }
  for (const s of sums) product = (product * BigInt(s)) % 1000000007n;   //@ end
  return Number(product);                              //@ end
}

// Two rates can look the same and still differ far behind the point.
function exact(a, b) {
  if (a.gain === b.gain && a.size === b.size) return 0;
  const x = BigInt(a.gain) * BigInt(b.size), y = BigInt(b.gain) * BigInt(a.size);
  return x > y ? -1 : x < y ? 1 : 0;
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestProduct(int[] strength, int[][] orders, int m) {
    int n = strength.length;
    int[] target = strength.clone();                   //@ begin
    List<List<Integer>> adds = new ArrayList<>();      //@ begin
    List<long[]> factors = new ArrayList<>();          //@ begin
    for (int i = 0; i < n; i++) adds.add(new ArrayList<>(2));   //@ begin
    for (int[] o : orders) {                           //@ begin
      if (o[0] == 1) target[o[1]] = Math.max(target[o[1]], o[2]);
      else if (o[0] == 2) adds.get(o[1]).add(o[2]);
      else factors.add(new long[] {o[2] - 1, 1, o[1], o[2]});
    }
    for (int i = 0; i < n; i++) {
      if (target[i] > strength[i]) adds.get(i).add(target[i] - strength[i]);
      adds.get(i).sort(Comparator.reverseOrder());
      long size = strength[i];
      for (int gain : adds.get(i)) {
        factors.add(new long[] {gain, size, i, 0});    //@ adds
        size += gain;                                  //@ adds
      }
    }
    factors.sort((a, b) -> Long.compare(b[0] * a[1], a[0] * b[1]));   //@ sort
    long product = 1;                                  //@ end
    long[] sums = new long[n];                         //@ end
    for (int k = 0; k < Math.min(m, factors.size()); k++) {   //@ end
      long[] f = factors.get(k);
      if (f[3] > 0) product = product * f[3] % 1000000007;
      else sums[(int) f[2]] += f[0];
    }
    for (int i = 0; i < n; i++) {                      //@ end
      product = product * ((sums[i] + strength[i]) % 1000000007) % 1000000007;   //@ end
    }
    return (int) product;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

struct Factor {
  long long gain, size;
  int i, times;
  bool operator<(const Factor& b) const { return gain * b.size > b.gain * size; }
};

int largestProduct(const vector<int>& strength, const vector<vector<int>>& orders, int m) {
  const int n = strength.size();
  vector<int> target = strength;                       //@ begin
  vector<vector<int>> adds(n);                         //@ begin
  vector<Factor> factors;                              //@ begin
  for (const auto& o : orders) {                       //@ begin
    if (o[0] == 1) target[o[1]] = max(target[o[1]], o[2]);
    else if (o[0] == 2) adds[o[1]].push_back(o[2]);
    else factors.push_back({o[2] - 1, 1, o[1], o[2]});
  }
  for (int i = 0; i < n; i++) {
    if (target[i] > strength[i]) adds[i].push_back(target[i] - strength[i]);
    sort(adds[i].begin(), adds[i].end(), greater<int>());
    long long size = strength[i];
    for (int gain : adds[i]) {
      factors.push_back({gain, size, i, 0});           //@ adds
      size += gain;                                    //@ adds
    }
  }
  sort(factors.begin(), factors.end());                //@ sort
  long long product = 1;                               //@ end
  vector<long long> sums(strength.begin(), strength.end());   //@ end
  for (int k = 0; k < min<int>(m, factors.size()); k++) {   //@ end
    const Factor& f = factors[k];
    if (f.times > 0) product = product * f.times % 1000000007;
    else sums[f.i] += f.gain;
  }
  for (long long s : sums) product = product * (s % 1000000007) % 1000000007;   //@ end
  return product;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'The largest numbers first',
      js: `
function largestProduct(strength, orders, m) {
  const size = [...strength], chosen = [...orders].sort((a, b) => b[2] - a[2]).slice(0, m);
  for (const [, i, value] of chosen.filter((o) => o[0] === 1).sort((a, b) => a[2] - b[2])) size[i] = value;
  for (const [, i, value] of chosen.filter((o) => o[0] === 2)) size[i] += value;
  let product = 1n;
  for (const [, , value] of chosen.filter((o) => o[0] === 3)) product = (product * BigInt(value)) % 1000000007n;
  for (const s of size) product = (product * BigInt(s)) % 1000000007n;
  return Number(product);
}
`,
    },
    {
      name: 'Multiplying first of all',
      js: `
function largestProduct(strength, orders, m) {
  const size = [...strength], chosen = [...orders].sort((a, b) => b[0] - a[0] || b[2] - a[2]).slice(0, m);
  for (const [, i, value] of chosen.filter((o) => o[0] === 1).sort((a, b) => a[2] - b[2])) size[i] = value;
  for (const [, i, value] of chosen.filter((o) => o[0] === 2)) size[i] += value;
  let product = 1n;
  for (const [, , value] of chosen.filter((o) => o[0] === 3)) product = (product * BigInt(value)) % 1000000007n;
  for (const s of size) product = (product * BigInt(s)) % 1000000007n;
  return Number(product);
}
`,
    },
    {
      name: 'Measures additions by the first strength',
      js: `
function largestProduct(strength, orders, m) {
  const target = new Map(), all = [];
  for (const [kind, i, value] of orders) {
    if (kind === 2) all.push([value / strength[i], i, value, 1]);
    else if (kind === 3) all.push([value - 1, i, 0, value]);
    else if (value > Math.max(strength[i], target.get(i) ?? 0)) target.set(i, value);
  }
  for (const [i, value] of target) all.push([(value - strength[i]) / strength[i], i, value - strength[i], 1]);
  const size = [...strength];
  let product = 1n;
  for (const [, i, gain, times] of all.sort((a, b) => b[0] - a[0]).slice(0, m)) {
    size[i] += gain;
    product = (product * BigInt(times)) % 1000000007n;
  }
  for (const s of size) product = (product * BigInt(s)) % 1000000007n;
  return Number(product);
}
`,
    },
    {
      name: 'Several set orders for one',
      js: `
function largestProduct(strength, orders, m) {
  const adds = strength.map(() => []), all = [];
  for (const [kind, i, value] of orders) {
    if (kind === 2) adds[i].push([value, 0]);
    else if (kind === 3) all.push([value - 1, i, 0, value, 0]);
    else if (value > strength[i]) adds[i].push([value - strength[i], value]);
  }
  for (let i = 0; i < strength.length; i++) {
    let size = strength[i];
    for (const [gain, set] of adds[i].sort((a, b) => b[0] - a[0])) {
      all.push([gain / size, i, set ? 0 : gain, 1, set]);
      size += gain;
    }
  }
  const chosen = all.sort((a, b) => b[0] - a[0]).slice(0, m), size = [...strength];
  let product = 1n;
  for (const [, i, , , set] of chosen) if (set > size[i]) size[i] = set;
  for (const [, i, gain, times] of chosen) {
    size[i] += gain;
    product = (product * BigInt(times)) % 1000000007n;
  }
  for (const s of size) product = (product * BigInt(s)) % 1000000007n;
  return Number(product);
}
`,
    },
    {
      name: 'Carries them out as they are listed',
      js: `
function largestProduct(strength, orders, m) {
  const target = new Map(), adds = strength.map(() => []), all = [];
  orders.forEach(([kind, i, value], id) => {
    if (kind === 2) adds[i].push([value, id]);
    else if (kind === 3) all.push([value - 1, id]);
    else if (value > Math.max(strength[i], target.get(i)?.[0] ?? 0)) target.set(i, [value, id]);
  });
  for (const [i, [value, id]] of target) adds[i].push([value - strength[i], id]);
  for (let i = 0; i < strength.length; i++) {
    let size = strength[i];
    for (const [gain, id] of adds[i].sort((a, b) => b[0] - a[0])) {
      all.push([gain / size, id]);
      size += gain;
    }
  }
  const chosen = all.sort((a, b) => b[0] - a[0]).slice(0, m).map((o) => o[1]).sort((a, b) => a - b);
  const size = strength.map(BigInt);
  for (const id of chosen) {
    const [kind, i, value] = orders[id];
    if (kind === 1) size[i] = BigInt(value);
    else size[i] = (kind === 2 ? size[i] + BigInt(value) : size[i] * BigInt(value)) % 1000000007n;
  }
  let product = 1n;
  for (const s of size) product = (product * s) % 1000000007n;
  return Number(product);
}
`,
    },
    {
      name: 'Takes the largest remainder',
      js: `
function largestProduct(strength, orders, m) {
  const P = 1000000007n, target = new Map(), left = [], size = strength.map(BigInt);
  for (const [kind, i, value] of orders) {
    if (kind > 1) left.push([kind, i, BigInt(value)]);
    else if (value > Math.max(strength[i], target.get(i) ?? 0)) target.set(i, value);
  }
  for (const [i, value] of target) left.push([2, i, BigInt(value - strength[i])]);
  const times = strength.map(() => 1n), all = () => size.reduce((a, s, i) => (((a * s) % P) * times[i]) % P, 1n);
  let best = all();
  for (let round = 0; round < m && left.length > 0; round++) {
    let pick = -1;
    for (let k = 0; k < left.length; k++) {
      const [kind, i, value] = left[k], s = size[i], t = times[i];
      if (kind === 2) size[i] += value;
      else times[i] = (t * value) % P;
      const now = all();
      if (now > best) [best, pick] = [now, k];
      size[i] = s;
      times[i] = t;
    }
    if (pick < 0) break;
    const [[kind, i, value]] = left.splice(pick, 1);
    if (kind === 2) size[i] += value;
    else times[i] = (times[i] * value) % P;
  }
  return Number(best);
}
`,
    },
    {
      name: 'Compares the factors as float',
      js: WITH('Math.fround((size + gain) / size)'),
    },
    {
      name: 'Compares the factors as double',
      js: WITH('(size + gain) / size'),
    },
  ],
  mistakes: [
    { title: 'Looking at the numbers alone', text: 'Adding 8 to a strength of 12 is worth less than adding 3 to a strength of 4. What counts is how many times as large the product gets.', wrong: 'The largest numbers first', shows: { strength: [12, 4], orders: [[2, 0, 8], [2, 1, 3]], m: 1 } },
    { title: 'Measuring only once', text: 'The second addition to the same amplifier meets a larger strength, so its factor is smaller. That is why they are sorted first and then measured one after the other.', wrong: 'Measures additions by the first strength', shows: { strength: [2, 3], orders: [[2, 0, 4], [2, 0, 3], [2, 1, 2]], m: 2 } },
    { title: 'Trusting a rounded fraction', text: 'With strengths of some billions two factors can be equal in 17 places. A `double` calls them the same, and then the order in the list decides. Multiply crosswise in whole numbers, or carry 24 places along.', wrong: 'Compares the factors as float', shows: { strength: [9999, 9998], orders: [[2, 0, 1], [2, 1, 1]], m: 1 } },
    { title: 'Comparing remainders', text: 'A remainder says nothing about how large a number is. Choose by the factors, and use the remainder only when the product is worked out.', wrong: 'Takes the largest remainder', shows: { strength: [5000, 40, 5000], orders: [[3, 1, 2]], m: 1 } },
    { title: 'Dividing by a remainder', text: 'Multiplying by (s + g) / s needs the inverse of s. An amplifier can reach exactly 1,000,000,007, and then there is none. Adding up the gains first needs no division at all.' },
  ],
  questions: [
    { q: 'Why may the two 1s be left out of the comparison?', a: '(s + g) / s is 1 + g / s, and a multiplication by v is 1 + (v - 1) / 1. Each factor has the same 1 in it, so the larger fraction belongs to the larger factor. The numbers to multiply crosswise stay smaller, too.' },
    { q: 'Why are 24 places enough?', a: 'Two different fractions with the strengths s and t below them differ by at least 1 / (s · t). A strength stays below 1.1 · 10 to the power of 11, so that is more than 10 to the power of -23. With 24 places the two whole numbers cannot be the same.' },
    { q: 'How do I return the orders themselves?', a: 'Keep the number of the order with each factor. Write down the chosen ones in three groups: first all that set, then all that add, then all that multiply.' },
    { q: 'What if strengths may be 0?', a: 'Then the product is 0 until each of these amplifiers has got something. These orders have to be chosen before all others, and if there are more zeros than orders allowed, the answer is 0.' },
  ],
  related: ['order-tasks-with-weights', 'best-ratio-from-k-chosen-pairs', 'largest-sum-after-k-sign-changes', 'chores-in-a-tree-that-cost-money-while-they-wait'],
}
