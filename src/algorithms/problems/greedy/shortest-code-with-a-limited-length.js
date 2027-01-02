const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const plus = (xs) => (xs.length > 1 ? `${xs.join(' + ')} = ${sum(xs)}` : `${xs[0]}`)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const bitsOf = (n) => (n === 1 ? '1 bit' : `${n} bits`)
const fib = (n) => { const all = [1, 1]; while (all.length < n) all.push(all.at(-1) + all.at(-2)); return all.slice(0, n) }
const floorsFor = (n) => Math.max(1, Math.ceil(Math.log2(n)))

export default {
  rank: 22004,
  title: 'Shortest code with a limited length',
  known: ['Package-merge algorithm', 'Huffman coding'],
  also: ['length-limited huffman codes', 'coin collector problem', 'larmore hirschberg', 'huffman code with maximum depth'],
  level: 'very hard',
  sections: ['heaps', 'binary-trees'],
  parts: { greedy: 'best-first', 'binary-trees': 'shapes-of-trees' },
  tags: ['greedy', 'sorting', 'tree', 'dynamic programming'],
  topics: ['greedy-knapsack', 'sorting'],
  about: 'Give every letter a code of zeros and ones that is never longer than a limit, and make the whole text as short as possible.',

  task: [
    'A small device shows texts that are stored as zeros and ones. Letter `i` occurs `counts[i]` times in the text, and each letter needs a code of its own with at least one bit. No code may be the beginning of another one, or nobody could tell where a letter ends.',
    'While it reads, the device can keep only `longest` bits in mind. So no code may have more bits than that.',
    'Return the fewest bits that the whole text can have: for each letter its count times the length of its code, added up. If there is no such code because there are too many letters, return -1.',
  ],
  call: {
    name: 'fewestBits',
    takes: {
      counts: { type: 'int[]', label: 'How often each letter occurs', min: 1, max: 1000000, least: 1, upTo: 50000, most: 6 },
      longest: { type: 'int', label: 'Most bits in a code', min: 1, max: 30, most: 5 },
    },
    gives: 'long',
  },
  examples: [
    { in: { counts: [6, 1, 10, 2, 5], longest: 3 }, out: 51, why: 'Two bits for the letters that occur 10, 6 and 5 times, three for the other two: 42 + 9. Without the limit 49 bits would do, but the two rarest letters would need 4 bits each.' },
    { in: { counts: [4, 4, 4, 4, 4], longest: 2 }, out: -1, why: 'Two bits give only four different codes, and there are five letters.' },
    { in: { counts: [9], longest: 4 }, out: 9, why: 'A single letter needs a bit as well, or nobody could count how often it occurs.' },
  ],
  limits: [
    { is: '1 to 50,000 letters', so: 'A table with a cell for each number of letters and of open ends would have more than a billion cells.' },
    { is: '`longest` from 1 to 30', so: 'With 30 bits there is room for a billion codes, but the best code can still be deeper than that.' },
    { is: 'Each count 1 to 1,000,000', so: 'The answer, and every sum on the way to it, stays below 1.5 trillion. That needs 64 bits.' },
  ],
  hints: [
    'A code with 1 bit uses up half of all the codes there are, one with 2 bits a quarter. How much may all letters use up together?',
    'Give every letter no bits at all at first. That is far too much room. Each bit for a letter now saves room and costs its count. How much does the first bit save, the second, the third? And how much has to be saved in all?',
    'So you buy coins of the sizes 1/2, 1/4, 1/8 and so on, with a price on each, until they make a whole number. How many of the smallest coins can be among them, an odd or an even number? What does that allow you to do with them?',
  ],
  asks: {
    views: { letters: { type: 'grid', label: 'letters, and a code for each' } },
    *steps({ counts }) {
      const draw = (say, codes = [], tone = {}) => ({ say, letters: { rows: [counts, range(0, 5).map((i) => codes[i] ?? '')], left: ['count', 'code'], top: [...'ABCDE'], tone } }), all = range(0, 5).map((i) => [1, i])
      yield draw('Five letters, and how often each one occurs in the text. No code may have more than 3 bits.')
      yield draw('Without the limit these codes would be best, with 49 bits for the text. But B and D need 4 bits.', ['01', '0000', '1', '0001', '001'], { bad: [[1, 1], [1, 3]] })
      yield draw('Leaving out their last bit does not help. Both would have the code 000, and nobody could tell them apart.', ['01', '000', '1', '000', '001'], { bad: [[1, 1], [1, 3]] })
      yield draw('This code fits. None is the beginning of another one, and none has more than 3 bits.', ['01', '110', '00', '111', '10'], { good: all })
      yield draw('Count times length: 2 · 21 for A, C and E and 3 · 3 for B and D make 51 bits. Asked for is only this number.', ['01', '110', '00', '111', '10'], { good: all })
    },
  },
  hidden: [
    { name: 'Only one letter', in: { counts: [1000000], longest: 1 }, breaks: 'Counting only what is joined or bought. One letter needs no joint at all, and still a code with one bit.' },
    { name: 'More letters than codes', in: { counts: [3, 9, 1], longest: 1 }, breaks: 'Not looking at the limit at all. One bit gives two codes, and there are three letters.', catches: ['Ignores the limit'] },
    { name: 'As many letters as codes', in: { counts: [2, 13, 30, 6], longest: 2 }, breaks: 'Joining the two lightest that still may be joined. Then one letter is left over, and nothing can be joined with it any more.', catches: ['Ignores the limit', 'Cuts off what is too long', 'Joins the lightest pair that the limit allows'] },
    { name: 'Lengthen the rarest ones', in: { counts: [11, 3, 24, 2, 15, 4], longest: 4 }, breaks: 'Cutting the long codes and then making the rarest letters longer until all fits. That is a right code, but it has 134 bits and not 132.', catches: ['Cuts, then lengthens the rarest'] },
    { name: 'One letter too many for a pair', in: { counts: [15, 10, 12], longest: 2 }, breaks: 'Taking the last coin of a shelf along although it has no partner. Then half a coin is used as if it were a whole one.', catches: ['Takes the coin without a partner along'] },
    { name: 'Six letters, equally often', in: { counts: [5, 5, 5, 5, 5, 5], longest: 3 }, breaks: 'Coins without a partner again. Equal counts hide it, because each coin on the shelf has the same price.', catches: ['Takes the coin without a partner along'] },
    { name: 'Five letters, three shelves', in: { counts: [14, 9, 17, 12, 11], longest: 3 }, breaks: 'Coins without a partner on two shelves, one after the other. Each time half a coin too much is counted as saved.', catches: ['Takes the coin without a partner along'] },
    { name: 'One letter in front of all pairs', in: { counts: [1, 30, 2], longest: 2 }, breaks: 'Going one coin too far when the pairs are made. The 30 has no partner, and whatever stands beside it lands in the middle of the next shelf.' },
    { name: 'The limit cuts one floor', in: { counts: fib(12), longest: 10 }, breaks: 'Taking the code without a limit. Its two longest codes have 11 bits, and the limit is 10.', catches: ['Ignores the limit', 'Cuts off what is too long'] },
    { name: 'The limit is never reached', in: { counts: fib(30), longest: 30 }, breaks: 'A code that is made flatter than it has to be. Here the best one has 29 bits for the rarest letters, and that is allowed.' },
    { name: 'A few hundred letters, tight limit', size: 400, make: (r, n) => ({ counts: r.ints(n, 1, 1000000), longest: floorsFor(n) + 1 }), breaks: 'Whatever is right only for a few letters. Two ways that have nothing in common have to agree here.', catches: ['Ignores the limit', 'Cuts off what is too long', 'Cuts, then lengthens the rarest'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'The table with a cell for each number of letters and open ends. It takes more memory than there is.', catches: ['floor-by-floor', 'Ignores the limit'] },
    { name: 'Largest size, as deep as it goes', size: 50000, make: 'worst', breaks: 'The same table again. Each of the 29 floors would go through more than a billion cells.', catches: ['floor-by-floor'] },
    { name: 'Largest size, one bit too few', size: 50000, make: (r, n) => ({ counts: r.ints(n, 1, 1000000), longest: floorsFor(n) - 1 }), want: () => -1, breaks: 'Code that only looks at the end whether everything fits. 15 bits give 32,768 codes, and there are 50,000 letters.', catches: ['floor-by-floor', 'Ignores the limit'] },
    { name: 'Largest size, all equally often', size: 50000, make: (r, n) => ({ counts: Array(n).fill(1000000), longest: 30 }), want: ({ counts }) => { const n = counts.length, d = Math.ceil(Math.log2(n)); return (n * d - (2 ** d - n)) * 1000000 }, breaks: 'Sums in 32 bits. This text has 784 billion bits.', catches: ['floor-by-floor'] },
  ],
  random(r, n = r.int(1, 6)) {
    if (n > 6) return { counts: r.ints(n, 1, 1000000), longest: floorsFor(n) + 1 }
    return { counts: r.ints(n, 1, r.pick([4, 12, 40])), longest: r.int(1, 5) }
  },
  worst: (n) => ({ counts: range(0, n).map((i) => 1 + ((i * i * 31 + i * 7919) % 99991) * (i % 7 ? 1 : 10)), longest: 30 }),

  approaches: [
    {
      id: 'floor-by-floor',
      name: 'Go down floor by floor',
      time: 'O(n² · L)', space: 'O(n²)',
      growth: false,
      cost: 'For n letters there are about n² / 2 pairs of letters that are left and ends that are open. Each of the L floors goes through all of them. 400 letters with 10 floors are about 720,000 steps, 50,000 letters are far too many.',
      idea: [
        'Draw the codes as a tree: 0 leads to the left, 1 to the right, and the letters hang at the ends. A letter on floor 3 has a code of 3 bits. Of two letters the more frequent one never hangs lower, or the two would change places. So the letters settle from the top to the bottom, the most frequent ones first.',
        'On each floor there are some open ends. The next letter can settle at one of them. Or all letters that are left go one floor deeper. Then each of them gets one more bit, and the number of open ends doubles.',
        'What the rest costs depends on two numbers only: how many letters are left and how many ends are open. Fill a table with it, from the lowest floor upwards.',
      ],
      right: 'Every code whose frequent letters are not longer than the rare ones is a walk through this table, and a best code is among them. More open ends than letters are of no use, so their number stops there. On the lowest floor nobody can go deeper: each letter that is left needs an end of its own, and if there are fewer ends, this walk does not count.',
      use: 'For a few hundred letters, or when a floor has a price of its own that the coins cannot express.',
      views: { letters: { type: 'row', label: 'counts, the rarest first' }, table: { type: 'grid', look: 'table', label: 'bits still to pay, a column per open end' } },
      *steps({ counts, longest }) {
        const c = [...counts].sort((a, b) => a - b), n = c.length, weight = [0]
        for (const x of c) weight.push(weight.at(-1) + x)
        const price = range(0, n + 1).map((r) => range(0, r + 1).map((k) => (k === r ? 0 : Infinity))), saved = { [longest]: price.map((row) => [...row]) }
        for (let floor = longest - 1; floor > 0; floor--) {
          for (let r = 1; r <= n; r++) for (let k = 1; k <= r; k++) price[r][k] = Math.min(weight[r] + price[r][Math.min(2 * k, r)], price[r - 1][k - 1])
          saved[floor] = price.map((row) => [...row])
        }
        // The best walk, from the top: with how many letters and ends it comes to a floor and leaves it
        const walk = {}, total = weight[n] + saved[1][n][Math.min(2, n)]
        let r = n, k = Math.min(2, n)
        if (total < Infinity) for (let floor = 1; floor <= longest && r > 0; floor++) {
          const from = [r, k]
          while (r > 0 && k > 0 && saved[floor][r][k] === saved[floor][r - 1][k - 1]) { r--; k-- }
          walk[floor] = { from, to: [r, k] }
          k = Math.min(2 * k, r)
        }
        const cell = ([a, b]) => [a - 1, b - 1], draw = (floor, tone = {}, arrows = []) => ({ rows: range(1, n + 1).map((a) => range(1, n + 1).map((b) => (b > a ? '' : saved[floor][a][b] === Infinity ? '–' : saved[floor][a][b]))), left: range(1, n + 1).map((a) => `${a} left`), top: range(1, n + 1).map((b) => `${b}`), tone, arrows })
        yield { at: 'begin', say: `The lowest floor is number ${longest}. Nobody can go deeper there, so each letter that is left needs an open end. Then nothing more is to pay.`, vars: { floor: longest }, letters: { cells: c }, table: draw(longest, { good: range(1, n + 1).map((a) => cell([a, a])) }) }
        for (let floor = longest - 1; floor > 0; floor--) {
          const w = walk[floor]
          if (!w) { yield { at: 'settle', say: `Floor ${floor}: ${total === Infinity ? 'with only a few open ends there is still no place for all letters.' : 'filled in the same way, but the best code does not get down this far.'}`, vars: { floor }, letters: { cells: c }, table: draw(floor) }; continue }
          const [a, b] = w.to, [x, y] = w.from
          if (a > 0) yield { at: 'deeper', say: `Floor ${floor}, ${a === 1 ? '1 letter' : `${a} letters`} left, ${b === 1 ? '1 end' : `${b} ends`} open. ${a === 1 ? 'It goes' : 'All go'} deeper: ${a > 3 ? weight[a] : plus(c.slice(0, a))} ${weight[a] === 1 ? 'bit' : 'bits'} now, ${saved[floor + 1][a][Math.min(2 * b, a)]} later.`, vars: { floor }, letters: { cells: c, tone: { now: range(0, a) } }, table: draw(floor, { now: [cell([a, b])] }) }
          if (x > a) yield { at: 'settle', say: `Floor ${floor} with ${x} letters and ${y} ends: ${x - a === 1 ? `the ${c[x - 1]} settles` : `${words(c.slice(a, x).reverse())} settle`} here for nothing.${a ? ` The others cost ${saved[floor][a][b]}, as before.` : ''}`, vars: { floor }, letters: { cells: c, tone: { good: range(a, x) } }, table: draw(floor, { now: [cell([x, y])], ...(a ? { pair: [cell([a, b])] } : {}) }, a ? [[cell([a, b]), cell([x, y])]] : []) }
        }
        const at = [n, Math.min(2, n)]
        yield { at: 'end', say: total === Infinity ? 'From the top floor no walk leads to an end. There are too many letters, so the answer is −1.' : `From the top ${n === 1 ? 'the letter goes' : `all ${n} letters go`} down once, for ${weight[n]} bits. The rest costs ${saved[1][at[0]][at[1]]}, that is ${total} in all.`, vars: {}, letters: { cells: c }, table: draw(1, { [total === Infinity ? 'bad' : 'good']: [cell(at)] }) }
        return total === Infinity ? -1 : total
      },
      code: {
        python: `
def fewest_bits(counts, longest):
    counts, n, far = sorted(counts), len(counts), float("inf")
    weight = [0]
    for count in counts:
        weight.append(weight[-1] + count)
    price = [[far] * r + [0] for r in range(n + 1)]    #@ begin
    for floor in range(longest - 1, 0, -1):
        for r in range(1, n + 1):
            for k in range(1, r + 1):
                deeper = weight[r] + price[r][min(2 * k, r)]   #@ deeper
                price[r][k] = min(deeper, price[r - 1][k - 1])   #@ settle
    bits = weight[n] + price[n][min(2, n)]             #@ end
    return -1 if bits == far else bits                 #@ end
`,
        js: `
function fewestBits(counts, longest) {
  const sorted = [...counts].sort((a, b) => a - b), n = sorted.length;
  const weight = [0];
  for (const count of sorted) weight.push(weight[weight.length - 1] + count);
  const price = [];
  for (let r = 0; r <= n; r++) {                       //@ begin
    price.push(new Array(r + 1).fill(Infinity));       //@ begin
    price[r][r] = 0;                                   //@ begin
  }
  for (let floor = longest - 1; floor > 0; floor--) {
    for (let r = 1; r <= n; r++) {
      for (let k = 1; k <= r; k++) {
        const deeper = weight[r] + price[r][Math.min(2 * k, r)];   //@ deeper
        price[r][k] = Math.min(deeper, price[r - 1][k - 1]);       //@ settle
      }
    }
  }
  const bits = weight[n] + price[n][Math.min(2, n)];   //@ end
  return bits === Infinity ? -1 : bits;                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long fewestBits(int[] counts, int longest) {
    int[] sorted = counts.clone();
    Arrays.sort(sorted);
    int n = sorted.length;
    long far = 1L << 50;
    long[] weight = new long[n + 1];
    for (int i = 0; i < n; i++) weight[i + 1] = weight[i] + sorted[i];
    long[][] price = new long[n + 1][];
    for (int r = 0; r <= n; r++) {                     //@ begin
      price[r] = new long[r + 1];                      //@ begin
      Arrays.fill(price[r], far);                      //@ begin
      price[r][r] = 0;                                 //@ begin
    }
    for (int floor = longest - 1; floor > 0; floor--) {
      for (int r = 1; r <= n; r++) {
        for (int k = 1; k <= r; k++) {
          long deeper = weight[r] + price[r][Math.min(2 * k, r)];   //@ deeper
          price[r][k] = Math.min(deeper, price[r - 1][k - 1]);      //@ settle
        }
      }
    }
    long bits = weight[n] + price[n][Math.min(2, n)];  //@ end
    return bits >= far ? -1 : bits;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long fewestBits(vector<int> counts, int longest) {
  sort(counts.begin(), counts.end());
  const int n = counts.size();
  const long long far = 1LL << 50;
  vector<long long> weight(n + 1, 0);
  for (int i = 0; i < n; i++) weight[i + 1] = weight[i] + counts[i];
  vector<vector<long long>> price;
  for (int r = 0; r <= n; r++) {                       //@ begin
    price.emplace_back(r + 1, far);                    //@ begin
    price[r][r] = 0;                                   //@ begin
  }
  for (int floor = longest - 1; floor > 0; floor--) {
    for (int r = 1; r <= n; r++) {
      for (int k = 1; k <= r; k++) {
        long long deeper = weight[r] + price[r][min(2 * k, r)];   //@ deeper
        price[r][k] = min(deeper, price[r - 1][k - 1]);           //@ settle
      }
    }
  }
  long long bits = weight[n] + price[n][min(2, n)];    //@ end
  return bits >= far ? -1 : bits;                      //@ end
}
`,
      },
    },
    {
      id: 'shelves-of-coins',
      name: 'Tie coins into pairs, shelf by shelf',
      time: 'O(n log n + n · L)', space: 'O(n)',
      growth: false,
      cost: 'Sorting the n counts once takes n log n steps. Each of the L shelves then has fewer than 2n coins, and laying the pairs among the letters is one walk over them. 50,000 letters and 30 shelves are 3 million steps.',
      idea: [
        'Think of a room that all codes share. A code with 1 bit takes half of it, because half of all rows of bits begin with it. One with 2 bits takes a quarter, one with 3 an eighth. Without any bit each letter would take the whole room, so n letters take n rooms. Only one is there, and n − 1 have to be saved.',
        'The first bit of a letter saves 1/2, the next one 1/4, then 1/8. Each costs the same, the count of the letter. So every letter offers one coin of each size, all at its own price. Buy coins worth n − 1 as cheaply as you can.',
        'Begin with the smallest coins. Tie the cheapest two together, then the next two, and lay these pairs on the next shelf among the coins of twice the size. If one is left over, forget it. On the top shelf all coins are halves, and you buy the 2n − 2 cheapest.',
      ],
      right: [
        'What you buy is worth a whole number, so there must be an even number of the smallest coins in it. Whoever takes four of them takes the four cheapest, and these are the first two pairs. So pairs are all that is ever needed, and a pair is as good as a coin of twice the size. The same is true on the next shelf, up to the top. There all sizes are equal, and only the price counts.',
        'Could somebody buy the third bit of a letter without the second? The coin for the second has the same price and saves twice as much, so it always goes first. And what is paid are exactly the bits: a letter with 3 coins has 3 bits, and each costs its count.',
      ],
      use: 'Whenever codes have to fit into a fixed number of bits. Common picture and archive formats allow 15 or 16.',
      views: { letters: { type: 'grid', label: 'letters, the rarest first' }, shelves: { type: 'grid', label: 'shelves, a coin of each size per letter' } },
      *steps({ counts, longest }) {
        const order = range(0, counts.length).sort((a, b) => counts[a] - counts[b]), c = order.map((i) => counts[i]), n = c.length, size = (d) => `1/${2 ** d}`, top = order.map((i) => 'ABCDEFGH'[i])
        const letters = (bits, tone = {}) => ({ rows: bits ? [c, bits] : [c], left: bits ? ['count', 'bits'] : ['count'], top, tone })
        const shelves = Array.from({ length: longest }, () => [])
        let width = n
        for (let d = 1; d < longest; d++) width = n + (width >> 1)
        const draw = (tone = {}, arrows = []) => ({ rows: shelves.map((s) => range(0, width).map((i) => s[i]?.price ?? '')), left: range(1, longest + 1).map(size), tone, arrows })
        if (n === 1) { yield { at: 'alone', say: `There is only one letter. It needs a code all the same, so the text has one bit for each time it occurs: ${c[0]}.`, vars: {}, letters: letters([1], { good: [[1, 0]] }), shelves: draw() }; return c[0] }
        if (2 ** longest < n) { yield { at: 'full', say: `${bitsOf(longest)} give${longest === 1 ? 's' : ''} ${2 ** longest} different codes, and there are ${n} letters. No code can do that.`, vars: {}, letters: letters(null, { bad: range(0, n).map((i) => [0, i]) }), shelves: draw() }; return -1 }
        yield { at: 'sort', say: `${n} letters without any bit would take ${n} rooms, and there is one. So coins worth ${n - 1} have to be bought.`, vars: {}, letters: letters(), shelves: draw() }
        let pairs = []
        for (let d = longest; d >= 1; d--) {
          const row = d - 1
          shelves[row] = [...c.map((price, i) => ({ price, has: [i] })), ...pairs].sort((a, b) => a.price - b.price)
          const there = range(0, shelves[row].length)
          if (pairs.length) yield { at: 'lay', say: `Shelf ${size(d)}: again a coin for each letter, and the ${pairs.length === 1 ? 'pair' : `${pairs.length} pairs`} from below among them, all in the order of the price.`, vars: {}, letters: letters(), shelves: draw({ now: there.filter((i) => pairs.includes(shelves[row][i])).map((i) => [row, i]), gone: shelves.flatMap((s, k) => (k > row ? s.map((_, i) => [k, i]) : [])) }) }
          else yield { at: d === longest ? 'sort' : 'lay', say: `Shelf ${size(d)}, the ${longest === 1 ? 'only' : 'smallest'} coins. There is one for each letter, and its price is the count.`, vars: {}, letters: letters(), shelves: draw({ now: there.map((i) => [row, i]) }) }
          if (d === 1) break
          const s = shelves[row], many = s.length >> 1
          pairs = range(0, many).map((i) => ({ price: s[2 * i].price + s[2 * i + 1].price, has: [...s[2 * i].has, ...s[2 * i + 1].has] }))
          const odd = s.length % 2 ? s.at(-1) : null
          yield { at: 'tie', say: `Tie two and two, the cheapest first: ${pairs.length > 3 ? `${words(pairs.map((p) => p.price))}` : pairs.map((p, i) => `${s[2 * i].price} + ${s[2 * i + 1].price} = ${p.price}`).join(', ')}.${odd ? ` The ${odd.price} at the end has no partner and is not needed.` : ''}`, vars: {}, letters: letters(), shelves: draw({ pair: range(0, 2 * many).filter((i) => i % 4 < 2).map((i) => [row, i]), kept: range(0, 2 * many).filter((i) => i % 4 > 1).map((i) => [row, i]), ...(odd ? { bad: [[row, s.length - 1]] } : {}), gone: shelves.flatMap((x, k) => (k > row ? x.map((_, i) => [k, i]) : [])) }) }
        }
        const bought = shelves[0].slice(0, 2 * n - 2), total = sum(bought.map((x) => x.price)), bits = range(0, n).map((i) => bought.flatMap((x) => x.has).filter((k) => k === i).length)
        yield { at: 'buy', say: `The top shelf has only halves. ${n - 1} ${n === 2 ? 'room is' : 'rooms are'} ${2 * n - 2} halves, so buy the ${2 * n - 2} cheapest. They cost ${total}.`, vars: {}, letters: letters(), shelves: draw({ good: bought.map((_, i) => [0, i]), gone: shelves.flatMap((x, k) => (k ? x.map((_, i) => [k, i]) : [])) }) }
        yield { at: 'buy', say: `Untie the pairs and count: that many coins of each letter were bought, and so many bits has its code. Together ${total} bits.`, vars: {}, letters: letters(bits, { good: range(0, n).map((i) => [1, i]) }), shelves: draw({ good: bought.map((_, i) => [0, i]), gone: shelves.flatMap((x, k) => (k ? x.map((_, i) => [k, i]) : [])) }) }
        return total
      },
      code: {
        python: `
def fewest_bits(counts, longest):
    n = len(counts)
    if n == 1:                                         #@ alone
        return counts[0]                               #@ alone
    if 2 ** longest < n:                               #@ full
        return -1                                      #@ full
    coins = sorted(counts)                             #@ sort
    shelf = coins                                      #@ sort
    for _ in range(longest - 1):
        pairs = [a + b for a, b in zip(shelf[::2], shelf[1::2])]   #@ tie
        shelf = sorted(coins + pairs)                  #@ lay
    return sum(shelf[:2 * n - 2])                      #@ buy
`,
        js: `
function fewestBits(counts, longest) {
  const n = counts.length;
  if (n === 1) return counts[0];                       //@ alone
  if (2 ** longest < n) return -1;                     //@ full
  const coins = [...counts].sort((a, b) => a - b);     //@ sort
  let shelf = coins;                                   //@ sort
  for (let step = 1; step < longest; step++) {
    const pairs = [];                                  //@ tie
    for (let i = 0; i + 1 < shelf.length; i += 2) {    //@ tie
      pairs.push(shelf[i] + shelf[i + 1]);             //@ tie
    }
    shelf = merge(coins, pairs);                       //@ lay
  }
  let bits = 0;                                        //@ buy
  for (let i = 0; i < 2 * n - 2; i++) bits += shelf[i];   //@ buy
  return bits;                                         //@ buy
}

function merge(a, b) {
  const all = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (j === b.length || (i < a.length && a[i] <= b[j])) all.push(a[i++]);
    else all.push(b[j++]);
  }
  return all;
}
`,
        java: `
import java.util.*;

class Solution {
  static long fewestBits(int[] counts, int longest) {
    int n = counts.length;
    if (n == 1) return counts[0];                      //@ alone
    if ((1L << longest) < n) return -1;                //@ full
    long[] coins = new long[n];                        //@ sort
    for (int i = 0; i < n; i++) coins[i] = counts[i];  //@ sort
    Arrays.sort(coins);                                //@ sort
    long[] shelf = coins;                              //@ sort
    for (int step = 1; step < longest; step++) {
      long[] pairs = new long[shelf.length / 2];       //@ tie
      for (int i = 0; i < pairs.length; i++) {         //@ tie
        pairs[i] = shelf[2 * i] + shelf[2 * i + 1];    //@ tie
      }
      shelf = merge(coins, pairs);                     //@ lay
    }
    long bits = 0;                                     //@ buy
    for (int i = 0; i < 2 * n - 2; i++) bits += shelf[i];   //@ buy
    return bits;                                       //@ buy
  }

  static long[] merge(long[] a, long[] b) {
    long[] all = new long[a.length + b.length];
    int i = 0, j = 0;
    for (int k = 0; k < all.length; k++) {
      if (j == b.length || (i < a.length && a[i] <= b[j])) all[k] = a[i++];
      else all[k] = b[j++];
    }
    return all;
  }
}
`,
        cpp: `
#include <algorithm>
#include <iterator>
#include <vector>
using namespace std;

long long fewestBits(const vector<int>& counts, int longest) {
  const int n = counts.size();
  if (n == 1) return counts[0];                        //@ alone
  if ((1LL << longest) < n) return -1;                 //@ full
  vector<long long> coins(counts.begin(), counts.end());   //@ sort
  sort(coins.begin(), coins.end());                    //@ sort
  vector<long long> shelf = coins;                     //@ sort
  for (int step = 1; step < longest; step++) {
    vector<long long> pairs, next;                     //@ tie
    for (size_t i = 0; i + 1 < shelf.size(); i += 2) {   //@ tie
      pairs.push_back(shelf[i] + shelf[i + 1]);        //@ tie
    }
    merge(coins.begin(), coins.end(), pairs.begin(), pairs.end(), back_inserter(next));   //@ lay
    shelf = move(next);                                //@ lay
  }
  long long bits = 0;                                  //@ buy
  for (int i = 0; i < 2 * n - 2; i++) bits += shelf[i];   //@ buy
  return bits;                                         //@ buy
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Ignores the limit',
      js: `
function fewestBits(counts, longest) {
  if (counts.length === 1) return counts[0];
  const plain = [...counts].sort((a, b) => a - b), joints = [];
  let i = 0, j = 0, bits = 0;
  const next = () => (j >= joints.length || (i < plain.length && plain[i] <= joints[j]) ? plain[i++] : joints[j++]);
  for (let k = 1; k < plain.length; k++) {
    const weight = next() + next();
    joints.push(weight);
    bits += weight;
  }
  return bits;
}
`,
    },
    {
      name: 'Cuts off what is too long',
      js: `
function fewestBits(counts, longest) {
  const n = counts.length;
  if (n === 1) return counts[0];
  if (2 ** longest < n) return -1;
  const weight = [...counts].sort((a, b) => a - b), parent = [];
  let i = 0, j = n;
  const next = () => (j >= weight.length || (i < n && weight[i] <= weight[j]) ? i++ : j++);
  while (weight.length < 2 * n - 1) {
    const a = next(), b = next();
    parent[a] = parent[b] = weight.length;
    weight.push(weight[a] + weight[b]);
  }
  const depth = new Array(2 * n - 1).fill(0);
  let bits = 0;
  for (let k = 2 * n - 3; k >= 0; k--) {
    depth[k] = depth[parent[k]] + 1;
    if (k < n) bits += weight[k] * Math.min(depth[k], longest);
  }
  return bits;
}
`,
    },
    {
      name: 'Cuts, then lengthens the rarest',
      js: `
function fewestBits(counts, longest) {
  const n = counts.length;
  if (n === 1) return counts[0];
  if (2 ** longest < n) return -1;
  const weight = [...counts].sort((a, b) => a - b), parent = [];
  let i = 0, j = n;
  const next = () => (j >= weight.length || (i < n && weight[i] <= weight[j]) ? i++ : j++);
  while (weight.length < 2 * n - 1) {
    const a = next(), b = next();
    parent[a] = parent[b] = weight.length;
    weight.push(weight[a] + weight[b]);
  }
  const depth = new Array(2 * n - 1).fill(0);
  for (let k = 2 * n - 3; k >= 0; k--) depth[k] = depth[parent[k]] + 1;
  const length = depth.slice(0, n).map((d) => Math.min(d, longest));
  let room = 2 ** longest;
  for (const d of length) room -= 2 ** (longest - d);
  for (let k = 0; room < 0; ) {
    if (length[k] === longest) {
      k++;
    } else {
      length[k]++;
      room += 2 ** (longest - length[k]);
    }
  }
  let bits = 0;
  for (let k = 0; k < n; k++) bits += weight[k] * length[k];
  return bits;
}
`,
    },
    {
      name: 'Joins the lightest pair that the limit allows',
      js: `
function fewestBits(counts, longest) {
  if (counts.length === 1) return counts[0];
  let trees = counts.map((weight) => ({ weight, floors: 0 })), bits = 0;
  while (trees.length > 1) {
    trees.sort((a, b) => a.weight - b.weight);
    const open = trees.filter((t) => t.floors < longest);
    if (open.length < 2) return -1;
    const [a, b] = open, weight = a.weight + b.weight;
    bits += weight;
    trees = trees.filter((t) => t !== a && t !== b);
    trees.push({ weight, floors: Math.max(a.floors, b.floors) + 1 });
  }
  return bits;
}
`,
    },
    {
      name: 'Takes the coin without a partner along',
      js: `
function fewestBits(counts, longest) {
  const n = counts.length;
  if (n === 1) return counts[0];
  if (2 ** longest < n) return -1;
  const coins = [...counts].sort((a, b) => a - b);
  let shelf = coins;
  for (let step = 1; step < longest; step++) {
    const pairs = [];
    for (let i = 0; i < shelf.length; i += 2) pairs.push(shelf[i] + (shelf[i + 1] ?? 0));
    shelf = [...coins, ...pairs].sort((a, b) => a - b);
  }
  return shelf.slice(0, 2 * n - 2).reduce((sum, price) => sum + price, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Cutting the long codes', text: 'The two rarest letters differ only in their last bit. Without it they have the same code. And the freed bits are needed: somewhere else another letter has to get longer, so the answer is never below the one without a limit.', wrong: 'Cuts off what is too long', shows: { counts: [2, 13, 30, 6], longest: 2 } },
    { title: 'Mending the cut code', text: 'After the cut the rarest letters are made longer until everything fits. Many programs do it that way, and the code is right. But sometimes it pays to lengthen a more frequent letter once in place of a rare one twice.', wrong: 'Cuts, then lengthens the rarest', shows: { counts: [11, 3, 24, 2, 15, 4], longest: 4 } },
    { title: 'Joining with an eye on the depth', text: 'The usual tree, but trees that are full are left out when two are joined. This runs into a dead end: a full tree and one letter remain, and they cannot be joined any more, although a flatter tree would have had room for all.', wrong: 'Joins the lightest pair that the limit allows', shows: { counts: [2, 13, 30, 6], longest: 2 } },
    { title: 'Keeping a coin without a partner', text: 'A single small coin is worth only half of a coin on the next shelf. Laid there as if it were a whole one, it pretends to save room that nobody has saved.', wrong: 'Takes the coin without a partner along', shows: { counts: [15, 10, 12], longest: 2 } },
  ],
  questions: [
    { q: 'How deep can the usual code tree get?', a: 'With the counts 1, 1, 2, 3, 5, 8 and so on each letter is joined alone with all rarer ones, and the tree gets one floor deeper every time. 30 letters with counts up to 832,040 then have codes of up to 29 bits.' },
    { q: 'How do I get the codes themselves?', a: 'Keep with every pair which letters are in it, or note on each shelf how many pairs were bought and go back down. The number of coins of a letter is the length of its code. From the lengths the codes follow: sort by length, and count upwards in binary.' },
    { q: 'Why are 2n − 2 coins always there?', a: 'Each shelf holds a coin for every letter and half as many pairs as there are coins on the shelf below. That comes to 2n − 2 or more exactly when 2 to the power of `longest` is at least n. If it is less, there is no code, and that case is sorted out before.' },
    { q: 'Is the answer the same as without a limit when the limit is large?', a: 'Yes. As soon as the usual tree is not deeper than the limit, its code is allowed, and nothing is shorter. The coins find the same sum then.' },
    { q: 'Where do such limits come from?', a: 'A reader that looks up codes in a table needs 2 to the power of the longest code as its size. And a code that fits into one 16-bit number can be read in one go. So formats fix a limit, and the few extra bits cost less than the time they save.' },
  ],
  related: ['shortest-code-for-letters', 'join-ropes-at-the-lowest-cost', 'merge-neighbouring-piles', 'search-tree-with-the-fewest-steps'],
}
