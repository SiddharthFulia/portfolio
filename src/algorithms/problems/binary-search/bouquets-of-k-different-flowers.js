const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const name = (i) => String.fromCharCode(65 + i)
const many = (n, one, more = `${one}s`) => (n === 1 ? `1 ${one}` : `${n} ${more}`)
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const plus = (list) => (list.length > 1 && list.length < 7 && Math.max(...list) < 100 ? `${list.join(' + ')} = ${sum(list)}` : `${sum(list)}`)

// the bouquets as a table: one column for each bouquet, filled row by row, one kind after the other
function deal(gives, wide, deep) {
  if (wide < 1 || wide > 9 || deep > 5) return { rows: [['']], tone: {}, left: [''] }
  const all = gives.flatMap((n, i) => Array(n).fill(name(i))).slice(0, wide * deep)
  const rows = range(0, deep).map((r) => range(0, wide).map((c) => all[r * wide + c] ?? '')), places = rows.flatMap((row, r) => row.map((x, c) => [r, c]))
  return { rows, left: range(1, deep + 1).map(String), tone: { good: all.length === wide * deep ? places : [], bad: places.slice(all.length) } }
}
// the letter of each kind under its bar
const letters = (order) => Object.fromEntries(order.map((kind, place) => [name(kind), place]))
const stock = (flowers, gives, tone = {}) => ({ rows: [flowers, gives ?? flowers.map(() => '')], top: flowers.map((_, i) => name(i)), left: ['has', 'gives'], tone })

export default {
  rank: 8010,
  title: 'Bouquets of k different flowers',
  known: ['binary search on the answer'],
  also: ['groups of k different kinds', 'sum of min(a, t) at least k times t', 'maximum running time with k at once'],
  level: 'medium',
  sections: ['greedy', 'sorting'],
  parts: { 'binary-search': 'on-the-answer' },
  tags: ['binary search', 'greedy', 'sorting'],
  topics: ['searching', 'sorting'],
  about: 'Every bouquet needs k flowers, all of different kinds. From the number of flowers of each kind, find out how many bouquets can be tied.',

  task: [
    'A flower stall has several kinds of flowers, and `flowers[i]` is the number of flowers of kind `i`. For a bouquet you take `k` flowers of `k` different kinds. Each flower goes into one bouquet only.',
    'Return the largest number of bouquets that can be tied at the same time. The bouquets need not look alike. If there are fewer than `k` kinds, the answer is 0.',
  ],
  call: {
    name: 'mostBouquets',
    takes: {
      flowers: { type: 'int[]', label: 'Flowers of each kind', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 7 },
      k: { type: 'int', label: 'Flowers in a bouquet, k', min: 1, max: 100000, most: 5 },
    },
    gives: 'long',
  },
  examples: [
    { in: { flowers: [3, 12, 2, 7, 1], k: 3 }, out: 6, why: 'The 12 and the 7 give one flower to each of 6 bouquets. The third place is filled by the other kinds, 3 + 2 + 1. All 25 flowers would do for 8 bouquets, but six of the 12 cannot be used.' },
    { in: { flowers: [4, 5, 4], k: 2 }, out: 6, why: 'There are more bouquets than flowers of any kind, because the pairs change: 6 bouquets use 12 of the 13 flowers.' },
    { in: { flowers: [30, 8], k: 3 }, out: 0, why: 'With two kinds no bouquet can have three different flowers.' },
  ],
  limits: [
    { is: '1 to 100,000 kinds of flowers', so: 'One look at all kinds is cheap. A few dozen looks are cheap as well.' },
    { is: '1 to 1,000,000,000 flowers of each kind', so: 'Together up to 100 trillion. That needs more than 32 bits, and there is no time to tie the bouquets one at a time.' },
    { is: 'k from 1 to 100,000', so: 'With k = 1 every flower is a bouquet of its own, so the answer is the sum.' },
  ],
  hints: [
    'Somebody asks for exactly 6 bouquets. How many flowers of a kind with 12 can you use for them at most, and how many of a kind with 2?',
    'Add up what all kinds can give for these 6 bouquets. Is it enough to have `k` flowers for each bouquet, or can something still go wrong? Try to deal them out in a table.',
    'If 6 bouquets work, 5 do as well. So there is one border between possible and impossible, and it can be found by halving.',
  ],
  asks: {
    views: { flowers: { type: 'row', label: 'flowers of each kind', bars: true, index: false }, tied: { type: 'grid', label: 'bouquets, one in each column', look: 'map' } },
    *steps({ flowers, k }) {
      const none = [['', '', ''], ['', '', ''], ['', '', '']]
      yield { say: 'Five kinds of flowers, A to E. There are 3 flowers of kind A, 12 of kind B, and so on.', vars: { k }, flowers: { cells: flowers, at: letters(range(0, flowers.length)) }, tied: { rows: none } }
      yield { say: 'k = 3: a bouquet takes three flowers from three different kinds. Here A, B and D.', vars: { k }, flowers: { cells: [2, 11, 2, 6, 1], at: letters([0, 1, 2, 3, 4]), tone: { now: [0, 1, 3] } }, tied: { rows: [['A', '', ''], ['B', '', ''], ['D', '', '']], tone: { good: [[0, 0], [1, 0], [2, 0]] } } }
      yield { say: 'The next one may take other kinds: B, C and D.', vars: { k }, flowers: { cells: [2, 10, 1, 5, 1], at: letters([0, 1, 2, 3, 4]), tone: { now: [1, 2, 3] } }, tied: { rows: [['A', 'B', ''], ['B', 'C', ''], ['D', 'D', '']], tone: { good: [[0, 1], [1, 1], [2, 1]] } } }
      yield { say: 'This is not a bouquet: two flowers of kind B. So the many flowers of B do not help on their own.', vars: { k }, flowers: { cells: [2, 8, 1, 4, 1], at: letters([0, 1, 2, 3, 4]), tone: { bad: [1] } }, tied: { rows: [['A', 'B', 'B'], ['B', 'C', 'B'], ['D', 'D', 'D']], tone: { bad: [[0, 2], [1, 2]] } } }
      yield { say: 'With a good choice 6 bouquets can be tied, and no more than that. The answer is 6.', vars: { k }, flowers: { cells: flowers, at: letters([0, 1, 2, 3, 4]), tone: {} }, tied: deal([3, 6, 2, 6, 1], 6, 3) }
    },
  },
  hidden: [
    { name: 'One flower', in: { flowers: [1], k: 1 }, breaks: 'Asking for more flowers than needed. One flower is exactly enough for one bouquet of one.', catches: ['Wants to have a flower left over'] },
    { name: 'One flower makes a bouquet', in: { flowers: [4, 3], k: 1 }, breaks: 'Searching only up to the fullest kind. All 7 flowers are bouquets of their own, more than the 4 of the first kind.', catches: ['Looks no higher than the fullest kind', 'Stays with the k fullest kinds'] },
    { name: 'Too few kinds', in: { flowers: [50, 60, 40], k: 4 }, breaks: 'Dividing all flowers by k. 150 flowers, but no fourth kind for a single bouquet.', catches: ['Divides all flowers by k'] },
    { name: 'Equal kinds', in: { flowers: [6, 6, 6, 6, 6], k: 4 }, breaks: 'Staying with the first four kinds until they are used up. Changing them each time gives 7 bouquets and not 6.', catches: ['Stays with the k fullest kinds', 'Empties one of the k fullest kinds at once'] },
    { name: 'Two kinds tower above the rest', in: { flowers: [90, 3, 100, 2], k: 3 }, breaks: 'Limiting only the fullest kind. Without the 100 there are 95 flowers for two places, but 90 of them are of one kind too.', catches: ['Limits only the fullest kind', 'Divides all flowers by k'] },
    { name: 'Not a single flower over', in: { flowers: [2, 9, 5, 5], k: 3 }, breaks: 'Taking “just enough” for too little. 6 bouquets need 18 flowers, and that is what the kinds can give.', catches: ['Wants to have a flower left over'] },
    { name: 'Every kind is needed', in: { flowers: [8, 3, 9], k: 3 }, breaks: 'Believing that many flowers help. With three kinds and k = 3 the scarcest kind decides, so it is 3.', catches: ['Divides all flowers by k'] },
    { name: 'Six kinds with a billion each', size: 6, make: (r, n) => ({ flowers: Array(n).fill(1000000000), k: Math.max(1, n - 1) }), want: ({ flowers, k }) => Math.floor((flowers.length * 1000000000) / k), breaks: 'Sums in 32 bits. Six kinds already make 6 billion flowers.', catches: ['one-by-one', 'Empties one of the k fullest kinds at once'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Tying the bouquets one at a time and sorting the kinds again after each.', catches: ['one-by-one', 'Divides all flowers by k'] },
    { name: 'Largest size, from few to many', size: 100000, make: 'worst', breaks: 'Limiting one kind and then stopping. Here thousands of kinds have more flowers than there are bouquets.', catches: ['one-by-one', 'Limits only the fullest kind'] },
    { name: 'Largest numbers everywhere', size: 100000, make: (r, n) => ({ flowers: Array(n).fill(1000000000), k: 1 }), want: ({ flowers }) => flowers.length * 1000000000, breaks: 'An upper end of 32 bits for the search. 100 trillion bouquets of one flower each.', catches: ['one-by-one', 'Looks no higher than the fullest kind'] },
    { name: 'Largest size, every kind in each one', size: 100000, make: (r, n) => ({ flowers: r.ints(n, 500000000, 1000000000), k: n }), want: ({ flowers }) => flowers.reduce((a, b) => Math.min(a, b)), breaks: 'Going through the numbers from 1 upwards. The scarcest kind has hundreds of millions of flowers.', catches: ['one-by-one', 'Divides all flowers by k'] },
  ],
  random(r, n = r.int(1, 7)) {
    if (n > 7) return { flowers: r.ints(n, 1, 1000000000), k: r.int(Math.ceil(n / 2), Math.ceil(n * 0.9)) }
    const top = r.pick([4, 9, 20])
    return { flowers: r.ints(n, 1, top), k: r.int(1, Math.min(5, n + 1)) }
  },
  // kind i has i times as many flowers as the first one
  worst(n) { const each = Math.floor(1000000000 / n); return { flowers: range(1, n + 1).map((i) => i * each), k: Math.ceil(n * 0.6) } },

  approaches: [
    {
      id: 'one-by-one',
      name: 'Tie each bouquet from the fullest kinds',
      time: 'O(a · n log n)', space: 'O(n)',
      growth: false,
      cost: 'a is the answer, n the number of kinds. Each bouquet sorts the kinds once. That is fine for a few hundred bouquets, but with a billion flowers of each kind there can be trillions.',
      idea: [
        'A kind that is used up is lost for all later bouquets. So spare the small ones: take each bouquet from the `k` kinds of which the most flowers are left.',
        'Tie one, sort the kinds again, tie the next one. As soon as one of the `k` fullest kinds is empty, there are fewer than `k` kinds left, and that is the end.',
      ],
      right: 'Take any plan for the remaining flowers and look at its next bouquet. If it uses a smaller kind x and leaves out a fuller kind y, some later bouquet has y and not x, or there are flowers of y left over. Swap the two flowers, and the plan is as good as before. So taking the fullest kinds first never costs a bouquet.',
      use: 'When you need the bouquets themselves, and there are not too many of them.',
      views: { flowers: { type: 'row', label: 'flowers left of each kind', bars: true, index: false }, tied: { type: 'row', label: 'bouquets', index: false } },
      *steps({ flowers, k }) {
        const left = [...flowers], tied = []
        yield { at: 'begin', say: `Always tie the next bouquet from the ${k === 1 ? 'kind' : `${k} kinds`} with the most flowers left.`, vars: { k, bouquets: 0 }, flowers: { cells: [...left], at: letters(range(0, left.length)) }, tied: { cells: [] } }
        while (true) {
          const full = range(0, left.length).sort((a, b) => left[b] - left[a]).slice(0, k), good = full.length === k && left[full.at(-1)] > 0
          if (!good) {
            const kinds = left.filter((x) => x > 0).length
            yield { at: ['fullest', 'done'], say: `${kinds ? `Only ${many(kinds, 'kind')} ${kinds === 1 ? 'has' : 'have'} flowers left, and a bouquet needs ${k}.` : 'No flower is left.'} So the answer is ${tied.length}.`, vars: { k, bouquets: tied.length }, flowers: { cells: [...left], at: letters(range(0, left.length)), tone: { bad: range(0, left.length).filter((i) => left[i] > 0) } }, tied: { cells: [...tied].slice(-9), tone: { good: range(0, Math.min(9, tied.length)) } } }
            return tied.length
          }
          const had = full.map((i) => left[i])
          for (const i of full) left[i]--
          const label = [...full].sort((a, b) => a - b).map(name).join('')
          tied.push(label)
          if (tied.length < 40) yield { at: ['fullest', 'tie'], say: `Bouquet ${tied.length}: the most ${had.length === 1 ? 'is' : 'are'} ${and(had)}. Take one of ${and([...full].sort((a, b) => a - b).map(name))}.`, vars: { k, bouquets: tied.length }, flowers: { cells: [...left], at: letters(range(0, left.length)), tone: { now: full } }, tied: { cells: [...tied].slice(-9), tone: { now: [Math.min(8, tied.length - 1)] } } }
        }
      },
      code: {
        python: `
def most_bouquets(flowers, k):
    left, bouquets = list(flowers), 0      #@ begin
    while True:
        left.sort(reverse=True)            #@ fullest
        if len(left) < k or left[k - 1] == 0:
            return bouquets                #@ done
        for i in range(k):
            left[i] -= 1                   #@ tie
        bouquets += 1                      #@ tie
`,
        js: `
function mostBouquets(flowers, k) {
  const left = [...flowers];               //@ begin
  let bouquets = 0;                        //@ begin
  while (true) {
    left.sort((a, b) => b - a);            //@ fullest
    if (left.length < k || left[k - 1] === 0) return bouquets;   //@ done
    for (let i = 0; i < k; i++) left[i]--;   //@ tie
    bouquets++;                            //@ tie
  }
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long mostBouquets(int[] flowers, int k) {
    int[] left = flowers.clone();          //@ begin
    int n = left.length;
    long bouquets = 0;                     //@ begin
    while (true) {
      Arrays.sort(left);                   //@ fullest
      if (n < k || left[n - k] == 0) return bouquets;   //@ done
      for (int i = n - k; i < n; i++) left[i]--;   //@ tie
      bouquets++;                          //@ tie
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

long long mostBouquets(const vector<int>& flowers, int k) {
  vector<int> left = flowers;              //@ begin
  long long bouquets = 0;                  //@ begin
  while (true) {
    sort(left.begin(), left.end(), greater<int>());   //@ fullest
    if ((int)left.size() < k || left[k - 1] == 0) return bouquets;   //@ done
    for (int i = 0; i < k; i++) left[i]--;   //@ tie
    bouquets++;                            //@ tie
  }
}
`,
      },
    },
    {
      id: 'guess-and-add-up',
      name: 'Guess the number and add up what each kind gives',
      time: 'O(n · log S)', space: 'O(1)',
      cost: 'S is the number of all flowers. Halving up to 100 trillion takes 47 rounds, and each one looks at every kind once. For 100,000 kinds that makes about 5 million steps.',
      idea: [
        'Guess the number of bouquets, say 6. Then a kind can give at most 6 flowers, one to each. So it gives all it has, or 6 if it has more. The rest is of no use.',
        'Add that up over all kinds. If the sum is at least 6 · k, the bouquets can be tied, otherwise there are too few flowers for them. No other condition is needed.',
        'So each guess gets a yes or a no from one sum, and halving finds the last yes.',
      ],
      right: 'Too small a sum is a clear no. Why is a large one a yes? Draw a table with one column for each of the 6 bouquets and k rows, and fill it row by row, one kind after the other. A kind gives at most 6 flowers, so when it goes on in the next row it stops before it gets below its own first flower. No column has a kind twice, and every column is full. And whoever can tie 6 can tie 5, so halving is allowed.',
      use: 'When somebody names a number and the check is a single sum. It needs no sorting, and the kinds may stay in their order.',
      views: { range: { type: 'line', label: 'number of bouquets' }, kinds: { type: 'grid', label: 'what each kind gives', look: 'table' }, tied: { type: 'grid', label: 'a column for each bouquet, filled row by row', look: 'map' } },
      *steps({ flowers, k }) {
        let lo = 0, hi = Math.floor(sum(flowers) / k)
        const scale = { from: 0, to: Math.max(1, hi) }, empty = deal([], Math.min(hi, 9), k)
        const line = (more = {}) => ({ ...scale, points: [...new Set([lo, hi])], at: lo === hi ? { lo } : { lo, hi }, span: { open: [lo, hi] }, ...more })
        yield { at: 'begin', say: `There are ${plus(flowers)} flowers${k > 1 ? `, and each bouquet takes ${k}` : ''}. So no more than ${many(hi, 'bouquet')} ${hi === 1 ? 'is' : 'are'} possible.`, vars: { k, lo, hi }, range: line(), kinds: stock(flowers), tied: { ...empty, tone: {} } }
        let round = 0
        while (lo < hi) {
          const guess = Math.floor((lo + hi + 1) / 2), gives = flowers.map((n) => Math.min(n, guess)), given = sum(gives), need = guess * k, cut = range(0, flowers.length).filter((i) => flowers[i] > guess)
          yield { at: ['guess', 'give'], say: `${round++ ? 'Now guess' : 'Guess'} ${guess}. ${cut.length ? `A kind gives one flower to each bouquet at most, so ${and(cut.map(name))} ${cut.length === 1 ? 'gives' : 'give'} only ${guess}.` : `No kind has more than ${guess}, so each gives all it has.`}`, vars: { guess, given, need }, range: line({ points: [...new Set([lo, guess, hi])], at: { guess }, tone: { now: [guess] } }), kinds: stock(flowers, gives, { now: cut.map((i) => [1, i]) }), tied: { ...deal([], guess, k), tone: {} } }
          const ok = given >= need
          if (ok) lo = guess; else hi = guess - 1
          yield { at: ok ? ['give', 'yes'] : ['give', 'no'], say: ok ? `Together ${plus(gives)}, and ${need} ${need === 1 ? 'is' : 'are'} needed. ${k > 1 && guess > 1 ? 'Dealt out row by row, no column gets a kind twice' : 'That is enough'}. lo goes up to ${guess}.` : `Together only ${plus(gives)}, but ${guess} · ${k} = ${need} are needed. Places stay empty, so hi comes down to ${hi}.`, vars: { guess, given, need, lo, hi }, range: line({ points: [...new Set([lo, hi, guess])], tone: ok ? { good: [guess] } : { bad: [guess] } }), kinds: stock(flowers, gives, { [ok ? 'good' : 'bad']: range(0, flowers.length).map((i) => [1, i]) }), tied: deal(gives, guess, k) }
        }
        const gives = flowers.map((n) => Math.min(n, lo)), last = deal(gives, lo, k)
        yield { at: 'done', say: lo ? `lo and hi have met: ${many(lo, 'bouquet')} can be tied, and one more cannot.` : `Not even one bouquet of ${k} is possible. The answer is 0.`, vars: { k, lo, hi }, range: line({ points: [lo], at: { lo }, tone: { good: [lo] }, span: {} }), kinds: stock(flowers, gives), tied: last }
        return lo
      },
      code: {
        python: `
def most_bouquets(flowers, k):
    lo, hi = 0, sum(flowers) // k                          #@ begin
    while lo < hi:
        guess = (lo + hi + 1) // 2                         #@ guess
        given = sum([min(n, guess) for n in flowers])      #@ give
        if given >= guess * k:
            lo = guess                                     #@ yes
        else:
            hi = guess - 1                                 #@ no
    return lo                                              #@ done
`,
        js: `
function mostBouquets(flowers, k) {
  let all = 0;
  for (const n of flowers) all += n;                       //@ begin
  let lo = 0, hi = Math.floor(all / k);                    //@ begin
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);           //@ guess
    let given = 0;
    for (const n of flowers) given += Math.min(n, guess);   //@ give
    if (given >= guess * k) lo = guess;                    //@ yes
    else hi = guess - 1;                                   //@ no
  }
  return lo;                                               //@ done
}
`,
        java: `
class Solution {
  static long mostBouquets(int[] flowers, int k) {
    long all = 0;
    for (int n : flowers) all += n;                        //@ begin
    long lo = 0, hi = all / k;                             //@ begin
    while (lo < hi) {
      long guess = (lo + hi + 1) / 2;                      //@ guess
      long given = 0;
      for (int n : flowers) given += Math.min(n, guess);   //@ give
      if (given >= guess * k) lo = guess;                  //@ yes
      else hi = guess - 1;                                 //@ no
    }
    return lo;                                             //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long mostBouquets(const vector<int>& flowers, int k) {
  long long all = 0;
  for (int n : flowers) all += n;                          //@ begin
  long long lo = 0, hi = all / k;                          //@ begin
  while (lo < hi) {
    long long guess = (lo + hi + 1) / 2;                   //@ guess
    long long given = 0;
    for (int n : flowers) given += min<long long>(n, guess);   //@ give
    if (given >= guess * k) lo = guess;                    //@ yes
    else hi = guess - 1;                                   //@ no
  }
  return lo;                                               //@ done
}
`,
      },
    },
    {
      id: 'settle-the-fullest',
      name: 'Settle the fullest kinds first',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The kinds are sorted once, and then a single walk over them does it. For 100,000 kinds that is about 1.7 million comparisons, however many flowers there are.',
      idea: [
        'Divide all flowers by `k`. That is the number of bouquets if nothing goes to waste, and so never too small.',
        'If the fullest kind has more flowers than that, it has more than enough: it gives one to every bouquet, and the rest of it is of no use. So take it out. Now each bouquet has one place less to fill, and the other kinds have to fill them.',
        'Go on with the next fullest kind in the same way. As soon as one is not too large any more, all smaller ones are not either, and the division gives the answer.',
      ],
      right: 'The division of the flowers left by the places left is never below the true number. A kind above it can therefore give one flower to each bouquet, whatever the true number is, and taking it out with one place per bouquet changes nothing for the others. When the fullest kind left is not above the quotient, no kind has more flowers than bouquets. Then all of them can be used, as the table that is filled row by row shows, and the quotient is reached.',
      use: 'When the numbers are huge and you have room to sort. The answer comes from one division, with no search at all.',
      views: { kinds: { type: 'row', label: 'kinds, the fullest first', bars: true, index: false }, tied: { type: 'grid', label: 'a column for each bouquet', look: 'map' } },
      *steps({ flowers, k }) {
        const order = range(0, flowers.length).sort((a, b) => flowers[b] - flowers[a] || a - b), cells = order.map((i) => flowers[i])
        let rest = sum(cells), places = k, i = 0
        yield { at: ['all', 'sort'], say: `Put the fullest kinds first. There are ${rest} flowers, and every bouquet has ${many(k, 'place')}.`, vars: { rest, k }, kinds: { cells, at: letters(order) }, tied: { ...deal([], Math.min(9, Math.floor(rest / k)), k), tone: {} } }
        while (i < cells.length) {
          const most = Math.floor(rest / places), wide = Math.min(most, 9), rows = range(0, k).map((r) => range(0, Math.max(1, wide)).map(() => (r < i && wide ? name(order[r]) : '')))
          const table = (filled, tone) => (k > 5 || most > 9 || !most ? { rows: [['']], left: [''], tone: {} } : { rows: rows.map((row, r) => (r === filled ? row.map(() => name(order[filled])) : row)), left: range(1, k + 1).map(String), tone })
          if (cells[i] <= most) break
          const was = rest
          rest -= cells[i]
          places--
          yield { at: ['large', 'out'], say: `${was} flowers for ${many(places + 1, 'place')}: at most ${many(most, 'bouquet')}. ${name(order[i])} has ${cells[i]}, more than that, so it fills one place in all of them. ${rest} flowers and ${many(places, 'place')} are left.`, vars: { rest, k: places, most }, kinds: { cells, at: letters(order), tone: { now: [i], gone: range(0, i) } }, tied: table(i, { now: range(0, Math.max(1, wide)).map((c) => [i, c]), kept: range(0, i).flatMap((r) => range(0, Math.max(1, wide)).map((c) => [r, c])) }) }
          i++
        }
        const answer = Math.floor(rest / places), out = i
        const small = deal(order.slice(i).flatMap((id) => [cells[order.indexOf(id)]]), answer, places)
        const all = answer && answer <= 9 && k <= 5 ? { rows: [...range(0, out).map((r) => Array(answer).fill(name(order[r]))), ...small.rows.map((row) => row.map((x) => (x ? name(order[out + x.charCodeAt(0) - 65]) : '')))], left: range(1, k + 1).map(String) } : { rows: [['']], left: [''] }
        const before = all.rows.length > 1 || all.rows[0][0] ? { rows: all.rows.map((row, r) => row.map((x) => (r < out ? x : ''))), left: all.left, tone: { kept: range(0, out).flatMap((r) => range(0, answer).map((c) => [r, c])) } } : { rows: [['']], left: [''], tone: {} }
        if (i < cells.length) yield { at: 'large', say: `${many(rest, 'flower')} for ${many(places, 'place')}: at most ${many(answer, 'bouquet')}. ${name(order[i])} has ${cells[i]}, and that is not too many. Then no smaller kind has too many either.`, vars: { rest, k: places, most: answer }, kinds: { cells, at: letters(order), tone: { good: range(i, cells.length), gone: range(0, i) } }, tied: before }
        yield { at: 'done', say: i < cells.length ? `So ${rest} divided by ${places} is the answer: ${answer}. ${out ? `${and(range(0, out).map((r) => name(order[r])))} ${out === 1 ? 'fills a row' : 'fill a row each'}, the others share the rest.` : 'The kinds fill the rows one after the other.'}` : 'No kind is left, but there are still places to fill. Not one bouquet is possible.', vars: { rest, k: places }, kinds: { cells, at: letters(order), tone: { good: range(i, cells.length), gone: range(0, i) } }, tied: { ...all, tone: { good: all.rows.flatMap((row, r) => row.flatMap((x, c) => (x ? [[r, c]] : []))) } } }
        return answer
      },
      code: {
        python: `
def most_bouquets(flowers, k):
    rest = sum(flowers)                            #@ all
    for n in sorted(flowers, reverse=True):        #@ sort
        if n <= rest // k:                         #@ large
            break
        rest -= n                                  #@ out
        k -= 1                                     #@ out
    return rest // k                               #@ done
`,
        js: `
function mostBouquets(flowers, k) {
  let rest = 0;
  for (const n of flowers) rest += n;              //@ all
  const order = Float64Array.from(flowers).sort().reverse();   //@ sort
  for (const n of order) {
    if (n <= Math.floor(rest / k)) break;          //@ large
    rest -= n;                                     //@ out
    k--;                                           //@ out
  }
  return Math.floor(rest / k);                     //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long mostBouquets(int[] flowers, int k) {
    long rest = 0;
    for (int n : flowers) rest += n;               //@ all
    int[] order = flowers.clone();
    Arrays.sort(order);                            //@ sort
    for (int i = order.length - 1; i >= 0; i--) {
      if (order[i] <= rest / k) break;             //@ large
      rest -= order[i];                            //@ out
      k--;                                         //@ out
    }
    return rest / k;                               //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

long long mostBouquets(const vector<int>& flowers, int k) {
  long long rest = 0;
  for (int n : flowers) rest += n;                 //@ all
  vector<int> order = flowers;
  sort(order.begin(), order.end(), greater<int>());   //@ sort
  for (int n : order) {
    if (n <= rest / k) break;                      //@ large
    rest -= n;                                     //@ out
    k--;                                           //@ out
  }
  return rest / k;                                 //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Divides all flowers by k',
      js: `
function mostBouquets(flowers, k) {
  let all = 0;
  for (const n of flowers) all += n;
  return Math.floor(all / k);
}
`,
    },
    {
      name: 'Stays with the k fullest kinds',
      js: `
function mostBouquets(flowers, k) {
  const order = [...flowers].sort((a, b) => b - a);
  return order[k - 1] ?? 0;
}
`,
    },
    {
      name: 'Empties one of the k fullest kinds at once',
      js: `
function mostBouquets(flowers, k) {
  let left = [...flowers], bouquets = 0;
  while (left.length >= k) {
    left.sort((a, b) => b - a);
    const many = left[k - 1];
    bouquets += many;
    left = left.map((n, i) => (i < k ? n - many : n)).filter((n) => n > 0);
  }
  return bouquets;
}
`,
    },
    {
      name: 'Limits only the fullest kind',
      js: `
function mostBouquets(flowers, k) {
  let all = 0, most = 0;
  for (const n of flowers) { all += n; most = Math.max(most, n); }
  if (k > flowers.length) return 0;
  if (most <= Math.floor(all / k)) return Math.floor(all / k);
  return Math.floor((all - most) / (k - 1));
}
`,
    },
    {
      name: 'Looks no higher than the fullest kind',
      js: `
function mostBouquets(flowers, k) {
  let lo = 0, hi = 0;
  for (const n of flowers) hi = Math.max(hi, n);
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    let given = 0;
    for (const n of flowers) given += Math.min(n, guess);
    if (given >= guess * k) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Wants to have a flower left over',
      js: `
function mostBouquets(flowers, k) {
  let all = 0;
  for (const n of flowers) all += n;
  let lo = 0, hi = Math.floor(all / k);
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    let given = 0;
    for (const n of flowers) given += Math.min(n, guess);
    if (given > guess * k) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Dividing all flowers by k', text: 'This counts flowers that cannot be used. A kind with 12 flowers gives 6 of them to 6 bouquets, and the other 6 stay behind, because a second one of the same kind is not allowed.', wrong: 'Divides all flowers by k', shows: { flowers: [3, 12, 2, 7, 1], k: 3 } },
    { title: 'Staying with the same kinds', text: 'The bouquets need not look alike. If you always take the same k kinds, the other ones stay at the stall, although they could stand in for a kind that runs out.', wrong: 'Stays with the k fullest kinds', shows: { flowers: [6, 6, 6, 6, 6], k: 4 } },
    { title: 'Tying many equal bouquets in one go', text: 'Going on with the same kinds until one of them is empty is quick, but wrong. Then one kind is left alone with many flowers at the end. Change the kinds after every bouquet, or do not tie them at all and only count.', wrong: 'Empties one of the k fullest kinds at once', shows: { flowers: [4, 5, 4], k: 2 } },
    { title: 'Stopping after the fullest kind', text: 'When the fullest kind is taken out, the number of possible bouquets gets smaller. Now the next kind can be too large, which it was not before. So compare again each time.', wrong: 'Limits only the fullest kind', shows: { flowers: [90, 3, 100, 2], k: 3 } },
    { title: 'An upper end that is too low', text: 'There can be more bouquets than flowers of any single kind. The safe upper end for halving is the number of all flowers divided by k.', wrong: 'Looks no higher than the fullest kind', shows: { flowers: [4, 3], k: 1 } },
    { title: 'Counting in 32 bits', text: 'The sum goes up to 100 trillion. In Java and C++ the sum, the guess and the product guess · k need `long` or `long long`. In JavaScript halve with `Math.floor`, since a shift cuts off at 32 bits.' },
  ],
  questions: [
    { q: 'Why is it enough to compare two sums?', a: 'Because the flowers can always be dealt out. Fill a table row by row, one kind after the other, with a column for each bouquet. A kind has at most as many flowers as there are columns, so it never gets under itself.' },
    { q: 'Why is halving allowed here?', a: 'If 6 bouquets can be tied, leave one out and you have 5. So every number up to the answer is possible and none above it. One guess tells on which side of the border you are.' },
    { q: 'Where else does this question appear?', a: 'With batteries that are swapped between devices: k devices run at once, each battery can feed only one at a time, and minutes take the place of flowers. Also with groups of people from k different clubs, or with jobs of which k run side by side.' },
    { q: 'Why may k not reach 0 when kinds are taken out?', a: 'With one place left, the quotient is the number of all flowers left. No kind has more than that, so the loop stops. If there are fewer kinds than k, the list ends first.' },
    { q: 'How do I get the bouquets themselves?', a: 'Work out the number first. Then limit each kind to it and deal the flowers out in turn: flower number p goes into bouquet p modulo the number of bouquets. Each bouquet gets k different kinds.' },
  ],
  related: ['tasks-with-a-pause-between-equal-ones', 'machines-that-make-k-pieces', 'split-a-list-so-the-largest-part-is-small'],
}
