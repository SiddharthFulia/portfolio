const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]
const LIMIT = 9000000000000000
const rising = (list) => [...list].sort((a, b) => a - b)
const grown = (buttons, limit) => { const rows = [1]; for (const p of buttons) for (let i = 0; i < rows.length; i++) if (rows[i] <= Math.floor(limit / p)) rows.push(rows[i] * p); return rows }
const everyOther = (buttons, from) => rising(buttons).filter((_, i) => i % 2 === from)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const limitFor = (n) => (n >= 18 ? LIMIT : Math.floor(LIMIT ** (n / 18)))

// Lines of nine cells, so that a phone shows all of them
const inLines = (list, tones = {}) => ({ rows: range(0, Math.ceil(list.length / 9)).map((r) => list.slice(9 * r, 9 * r + 9)), tone: Object.fromEntries(Object.entries(tones).map(([name, at]) => [name, at.map((i) => [Math.floor(i / 9), i % 9])])) })

// Both halves as JavaScript, with the places open where people go wrong
const halves = ({ cap = '', end = 'rows.length', sort = 'Float64Array.from(rows).sort()', best = 'Math.max(best, x * first[fit - 1])', after = '' } = {}) => `
function grow(buttons, limit) {
  const rows = [1];
  for (const p of buttons) {
    const most = Math.floor(limit / p), end = rows.length;
    for (let i = 0; i < ${end}; i++) if (rows[i] <= most) rows.push(rows[i] * p);
  }
  return ${sort};
}

function longestRow(buttons, limit) {
  ${cap}
  const keys = [...buttons].sort((a, b) => a - b);
  const first = grow(keys.filter((_, i) => i % 2 === 0), limit);
  const second = grow(keys.filter((_, i) => i % 2 === 1), limit);
  let fit = first.length, count = 0, best = 0;
  for (const x of second) {
    const most = Math.floor(limit / x);
    while (first[fit - 1] > most) fit--;
    count += fit;
    best = ${best};
  }
  ${after}
  return [best, count];
}
`

const GROW = {
  python: `
def grow(buttons, limit):
    rows = [1]
    for p in buttons:
        most = limit // p
        for x in rows:                   # new rows are read as well
            if x <= most:
                rows.append(x * p)       #@ grow
    return rows
`,
  js: `
function grow(buttons, limit) {
  const rows = [1];
  for (const p of buttons) {
    const most = Math.floor(limit / p);
    for (let i = 0; i < rows.length; i++) {   // new rows are read as well
      if (rows[i] <= most) rows.push(rows[i] * p);   //@ grow
    }
  }
  return rows;
}
`,
  java: (step) => `
  static long[] grow(int[] buttons, ${step === 2 ? 'int from, ' : ''}long limit) {
    long[] rows = {1};
    int size = 1;
    for (int b = ${step === 2 ? 'from' : '0'}; b < buttons.length; b${step === 2 ? ' += 2' : '++'}) {
      long most = limit / buttons[b];
      for (int i = 0; i < size; i++) {   // new rows are read as well
        if (rows[i] > most) continue;
        if (size == rows.length) rows = Arrays.copyOf(rows, 2 * size);
        rows[size++] = rows[i] * buttons[b];   //@ grow
      }
    }
    return Arrays.copyOf(rows, size);
  }
`,
  cpp: (step) => `
vector<long long> grow(const vector<int>& buttons, ${step === 2 ? 'size_t from, ' : ''}long long limit) {
  vector<long long> rows = {1};
  for (size_t b = ${step === 2 ? 'from' : '0'}; b < buttons.size(); b${step === 2 ? ' += 2' : '++'}) {
    long long most = limit / buttons[b];
    for (size_t i = 0; i < rows.size(); i++) {   // new rows are read as well
      if (rows[i] <= most) rows.push_back(rows[i] * buttons[b]);   //@ grow
    }
  }
  return rows;
}
`,
}

export default {
  rank: 25014,
  title: 'Largest number below a limit made of given factors',
  known: ['smooth numbers', 'meet in the middle'],
  also: ['largest smooth number up to a limit', 'count numbers with only given prime factors', 'numbers whose prime factors are all in a set', 'prime set products'],
  level: 'very hard',
  sections: ['offline-methods', 'binary-search'],
  parts: { numbers: 'prime-factors' },
  tags: ['meet in the middle', 'sorting', 'two pointers'],
  topics: [],
  about: 'Each button copies a row of tiles a prime number of times. Find the longest row that fits, and count all lengths.',

  task: [
    'In a drawing program a row begins as a single tile. Each button carries a prime number p, and pressing it puts p copies of the row one behind the other. You may press the buttons as often as you like, in any order. But a row that would get longer than `limit` tiles is refused.',
    'You get the list `buttons` with different prime numbers, and the `limit`. Return a list of two numbers: the length of the **longest row** that can be made, and **how many different lengths** there are.',
    'The single tile counts as a length too. So for the buttons 2, 5, 7 and 11 and the limit 45 the answer is `[44, 18]`.',
  ],
  call: {
    name: 'longestRow',
    takes: {
      buttons: { type: 'int[]', label: 'Numbers on the buttons', min: 2, max: 97, least: 1, upTo: 18, most: 4 },
      limit: { type: 'long', label: 'Longest row allowed', min: 1, max: LIMIT, most: 100 },
    },
    gives: 'long[]',
    valid: ({ buttons }) => (buttons.some((p) => !PRIMES.includes(p)) ? 'Only prime numbers below 100 can stand on a button.' : new Set(buttons).size < buttons.length ? 'Each prime number stands on one button only.' : undefined),
  },
  examples: [
    { in: { buttons: [2, 5, 7, 11], limit: 45 }, out: [44, 18], why: '44 is 2 · 2 · 11. The number 45 would need a 3. The lengths are 1, 2, 4, 5, 7, 8, 10, 11, 14, 16, 20, 22, 25, 28, 32, 35, 40 and 44.' },
    { in: { buttons: [5, 3], limit: 50 }, out: [45, 8], why: '45 is 3 · 3 · 5. The other lengths are 1, 3, 5, 9, 15, 25 and 27. To press the 5 twice first leads to 25, and no button fits after that.' },
    { in: { buttons: [13], limit: 12 }, out: [1, 1], why: 'The only button makes 13 tiles of the one, and that is too long. So the single tile stays.' },
  ],
  limits: [
    { is: '1 to 18 buttons, each with another prime from 2 to 97', so: 'With the 18 smallest primes there are about 401 million lengths. To visit or to store all of them is too much.' },
    { is: 'The limit goes up to 9,000,000,000,000,000', so: 'Lengths need 64 bits, and a decimal number in JavaScript still holds them exactly. But the product of two lengths may not fit anywhere.' },
  ],
  hints: [
    'Each length is a product of buttons, and the order does not matter. So you can split each length into two parts: what the first nine buttons give, and what the other nine give.',
    'Make two lists, one with all lengths of each half of the buttons. Both are short, about a million entries at most. For one length from the second list, which ones of the first list go with it?',
    'All those up to `limit / x`. If the first list is sorted, they stand at its beginning. How many they are is half of the answer, and the last of them gives the longest row with this x.',
  ],
  asks: {
    views: { row: { type: 'grid', label: 'the row of tiles, nine in a line' }, all: { type: 'grid', label: 'lengths' } },
    *steps() {
      const tiles = (n, tone) => ({ rows: range(0, 5).map((r) => range(0, 9).map((c) => (9 * r + c < n ? 9 * r + c + 1 : ''))), tone: { [tone]: range(0, Math.min(45, n)).map((i) => [Math.floor(i / 9), i % 9]) } })
      const all = rising(grown([2, 5, 7, 11], 45))
      yield { say: 'There is one tile, and room for 45. The buttons are 2, 5, 7 and 11.', vars: { limit: 45, length: 1 }, row: tiles(1, 'now'), all: inLines([1]) }
      yield { say: 'Press 11: eleven copies of one tile are 11 tiles.', vars: { limit: 45, length: 11 }, row: tiles(11, 'now'), all: inLines([1, 11]) }
      yield { say: 'Press 5 now? That would be 55 tiles, more than 45. The program refuses.', vars: { limit: 45, length: 11 }, row: tiles(11, 'bad'), all: inLines([1, 11]) }
      yield { say: 'Press 2 and once more 2: 22 tiles, then 44. Nothing fits after that.', vars: { limit: 45, length: 44 }, row: tiles(44, 'good'), all: inLines([1, 11, 22, 44]) }
      yield { say: '45 is not possible, because it needs the 3. So 44 is the longest row.', vars: { limit: 45, longest: 44 }, row: tiles(44, 'good'), all: inLines([1, 11, 22, 44], { good: [3] }) }
      yield { say: 'With all orders of the buttons there are 18 different lengths, the single tile among them. Return 44 and 18.', vars: { longest: 44, lengths: 18 }, row: tiles(44, 'good'), all: inLines(all, { kept: range(0, 17), good: [17] }) }
    },
  },
  hidden: [
    { name: 'Room for one tile', in: { buttons: [2, 3], limit: 1 }, breaks: 'Returning nothing because no button fits. The single tile is there from the beginning, so there is one length.', catches: ['Returns nothing when no button fits'] },
    { name: 'Every button is too large', in: { buttons: [97, 89], limit: 80 }, breaks: 'Believing that at least one button can be pressed. Here the answer is the single tile again.', catches: ['Returns nothing when no button fits'] },
    { name: 'The limit is hit exactly', in: { buttons: [7], limit: 49 }, breaks: 'Allowing only rows that are shorter than the limit. 7 · 7 is 49, and that still fits.', catches: ['Stays below the limit'] },
    { name: 'Small steps reach further', in: { buttons: [2, 7], limit: 33 }, breaks: 'Always pressing the largest button that fits. It leads to 7, 14 and 28, but five times the 2 gives 32.', catches: ['Always the largest button that fits'] },
    { name: 'Powers of two', in: { buttons: [2], limit: 1100 }, breaks: 'Sorting the lengths as texts. 8 comes after 64 and after 512 then, and it takes the place of the largest.', catches: ['Sorts as text', 'Each button only once'] },
    { name: 'Three large primes', in: { buttons: [89, 97, 83], limit: 7387 }, breaks: 'Pressing a button once at most. 83 · 89 is the limit itself, but 83 · 83 is a length as well.', catches: ['Each button only once', 'Stays below the limit'] },
    { name: 'Buttons in a wild order', in: { buttons: [13, 2, 11, 3, 7], limit: 2000 }, breaks: 'Taking the last pair that fits instead of the best one. The largest part of one half leaves a lot of room.', catches: ['Keeps the last one instead of the best', 'Always the largest button that fits'] },
    { name: 'A limit beyond 32 bits', in: { buttons: [3, 2], limit: 5000000000 }, breaks: 'Reading the limit into 32 bits. Of 5,000,000,000 only 705,032,704 is left then.', catches: ['Cuts the limit to 32 bits', 'Sorts as text'] },
    { name: 'The 18 smallest primes', size: 18, make: 'worst', want: ({ limit, buttons }) => (limit === LIMIT && buttons.length === 18 ? [LIMIT, 401445611] : undefined), breaks: 'A list of all lengths. There are 401,445,611 of them, more than three gigabytes.', catches: ['multiply-them-all-out', 'Cuts the limit to 32 bits'] },
    { name: 'One tile less room', size: 18, make: (r, n) => ({ buttons: r.shuffle(PRIMES.slice(0, Math.min(n, 18))), limit: limitFor(n) - 1 }), breaks: 'Comparing with decimal numbers that are off by one. Here the limit itself cannot be reached any more.', catches: ['multiply-them-all-out', 'Each button only once'] },
    { name: 'Two buttons and a large limit', size: 18, make: (r, n) => ({ buttons: [2, 3], limit: limitFor(n) - r.int(0, Math.floor(limitFor(n) / 10)) }), breaks: 'Multiplying a length of one half by one of the other. With both near the limit 64 bits are too few.', catches: ['Cuts the limit to 32 bits', 'Keeps the last one instead of the best'] },
    { name: 'Only large primes', size: 18, make: (r, n) => ({ buttons: r.shuffle(PRIMES.slice(-Math.min(n, 18))), limit: limitFor(n) - r.int(0, Math.floor(limitFor(n) / 10)) }), breaks: 'Pressing the largest button as long as it fits. What is left at the end is a large gap.', catches: ['Always the largest button that fits'] },
    { name: 'Many buttons, by chance', size: 18, make: 'random', breaks: 'Every way that visits all lengths one by one.', catches: ['multiply-them-all-out', 'Keeps the last one instead of the best'] },
  ],
  random: (r, size) => {
    if (!size) { const buttons = r.shuffle(PRIMES.slice(0, 7)).slice(0, r.int(1, 4)); let limit = r.int(1, 100); if (r.chance(0.3)) { limit = 1; for (let i = r.int(1, 3); i; i--) { const p = r.pick(buttons); if (limit * p <= 100) limit *= p } } return { buttons, limit } }
    const k = Math.min(size, 18), small = Math.min(k, 6), top = limitFor(size)
    return { buttons: r.shuffle([...PRIMES.slice(0, small), ...r.shuffle(PRIMES.slice(6)).slice(0, k - small)]), limit: r.int(Math.ceil(top * 0.8), top) }
  },
  worst: (n) => ({ buttons: PRIMES.slice(0, Math.min(n, 18)), limit: limitFor(n) }),

  approaches: [
    {
      id: 'multiply-them-all-out',
      name: 'Make a list of all lengths',
      time: 'O(m)', space: 'O(m)', growth: false,
      cost: 'With m for the number of different lengths. For the 18 smallest primes and the largest limit that is 401 million, and a list of them takes more than three gigabytes.',
      idea: [
        'Begin with the list `[1]`. Then take the buttons one after the other. For each button `p` go through the list and add `x · p` at its end, for every `x` where that still fits.',
        'The list gets longer while you read it, and that is intended: the new entry `x · p` comes up later, and then `x · p · p` is added too. So a button can be used any number of times.',
        'At the end the list holds each length once. Its largest entry and its size are the answer.',
      ],
      right: 'A length is fixed by how often each button was pressed, because a number has only one way to be split into primes. With the buttons taken in order, each length is made from exactly one other: the one with its last button pressed one time less. So nothing is missing and nothing comes twice.',
      use: 'As long as there are at most some ten million lengths. Both other ways build their two lists just like this.',
      views: { rows: { type: 'grid', label: 'new lengths for each button' } },
      *steps({ buttons, limit }) {
        const groups = [[1]], names = ['–'], flat = () => groups.flat()
        const draw = (tone) => { const wide = Math.min(8, Math.max(...groups.map((g) => g.length))); const lines = groups.flatMap((g, i) => range(0, Math.max(1, Math.ceil(g.length / wide))).map((l) => ({ name: l ? '' : names[i], own: i, cells: range(0, wide).map((c) => g[l * wide + c] ?? '') }))); return { rows: lines.map((l) => l.cells), left: lines.map((l) => l.name), tone: { [tone]: lines.flatMap((l, r) => l.cells.flatMap((x, c) => (x !== '' && (tone === 'good' ? x === Math.max(...flat()) : l.own === groups.length - 1) ? [[r, c]] : []))) } } }
        yield { at: 'begin', say: `Begin with the single tile. The limit is ${limit}.`, vars: { lengths: 1 }, rows: draw('now') }
        for (const p of buttons) {
          const before = flat(), most = Math.floor(limit / p)
          const list = [...before]
          for (let i = 0; i < list.length; i++) if (list[i] <= most) list.push(list[i] * p)
          const fresh = list.slice(before.length)
          groups.push(fresh); names.push(p)
          yield { at: fresh.length ? 'grow' : [], say: fresh.length ? `Button ${p}: each length up to ${most} gives a new one, ${p} times as long. ${fresh.length === 1 ? 'One is' : `${fresh.length} are`} added${fresh.some((x) => x % (p * p) === 0) ? `, and ${p} · ${p} is among their factors too` : ''}.` : `Button ${p}: only lengths up to ${most} could be copied, and there is none. Nothing is added.`, vars: { p, most, lengths: list.length }, rows: draw('now') }
        }
        const list = flat(), best = Math.max(...list)
        yield { at: 'end', say: `The list has ${list.length} ${list.length === 1 ? 'entry' : 'entries'}, and the largest is ${best}. Return ${best} and ${list.length}.`, vars: { longest: best, lengths: list.length }, rows: draw('good') }
        return [best, list.length]
      },
      code: {
        python: `
def longest_row(buttons, limit):
    rows = [1]                           #@ begin
    for p in buttons:
        most = limit // p
        for x in rows:                   # new rows are read as well
            if x <= most:
                rows.append(x * p)       #@ grow
    return [max(rows), len(rows)]        #@ end
`,
        js: `
function longestRow(buttons, limit) {
  const rows = [1];                      //@ begin
  for (const p of buttons) {
    const most = Math.floor(limit / p);
    for (let i = 0; i < rows.length; i++) {   // new rows are read as well
      if (rows[i] <= most) rows.push(rows[i] * p);   //@ grow
    }
  }
  let best = 1;
  for (const x of rows) best = Math.max(best, x);   //@ end
  return [best, rows.length];            //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] longestRow(int[] buttons, long limit) {
    long[] rows = {1};                   //@ begin
    int size = 1;                        //@ begin
    for (int p : buttons) {
      long most = limit / p;
      for (int i = 0; i < size; i++) {   // new rows are read as well
        if (rows[i] > most) continue;
        if (size == rows.length) rows = Arrays.copyOf(rows, 2 * size);
        rows[size++] = rows[i] * p;      //@ grow
      }
    }
    long best = 1;
    for (int i = 0; i < size; i++) best = Math.max(best, rows[i]);   //@ end
    return new long[] {best, size};      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> longestRow(vector<int> buttons, long long limit) {
  vector<long long> rows = {1};          //@ begin
  for (int p : buttons) {
    long long most = limit / p;
    for (size_t i = 0; i < rows.size(); i++) {   // new rows are read as well
      if (rows[i] <= most) rows.push_back(rows[i] * p);   //@ grow
    }
  }
  long long best = *max_element(rows.begin(), rows.end());   //@ end
  return {best, (long long) rows.size()};   //@ end
}
`,
      },
    },
    {
      id: 'two-halves-and-a-search',
      name: 'Two halves and a binary search',
      time: 'O(h · log h)', space: 'O(h)', growth: false,
      cost: 'With h for the longer of the two lists. In the largest case they have 950,000 and 432,000 entries, and together they stand for 401 million lengths.',
      idea: [
        'Split the buttons into two halves and make a list of lengths for each, just as before. Every length is one entry `x` of the second list times one entry `y` of the first.',
        'So go through the second list only. To an `x` belong all `y` up to `limit / x`. In the sorted first list they stand at the beginning, and a **binary search** finds where they end. Their number goes to the count, and the last of them gives the longest row with this `x`.',
        'Sort the buttons and deal them out in turns, one here, one there. If the small primes were all in one half, that list would be very long.',
      ],
      right: 'Each length has one way to be split into primes. The part made of the first half of the buttons and the part made of the second are fixed by it, so each length belongs to exactly one pair. Both parts are at most `limit`, so both stand in the lists. And for a given `x` a longer `y` gives a longer row, so the last one that fits is the best.',
      use: 'When the number of pairs is huge, but each half is small. It also works if the questions for many limits come one after the other, because the lists can stay.',
      views: { first: { type: 'grid', label: 'first list' }, second: { type: 'grid', label: 'second list' } },
      *steps({ buttons, limit }) {
        const [one, two] = [everyOther(buttons, 0), everyOther(buttons, 1)]
        const unsorted = grown(one, limit), first = rising(unsorted), second = grown(two, limit)
        yield { at: unsorted.length > 1 ? ['grow', 'halves'] : 'halves', say: `The first half has the ${one.length === 1 ? 'button' : 'buttons'} ${listed(one)}. That gives ${unsorted.length} ${unsorted.length === 1 ? 'length' : 'lengths'} up to ${limit}.`, vars: { limit }, first: inLines(unsorted), second: inLines([1]) }
        yield { at: second.length > 1 ? ['grow', 'halves'] : 'halves', say: two.length ? `The second half has ${listed(two)}, and that gives ${second.length} ${second.length === 1 ? 'length' : 'lengths'}.` : 'The second half has no button, so there is only the single tile.', vars: { limit }, first: inLines(unsorted), second: inLines(second) }
        yield { at: 'sort', say: 'Sort the first list. The second one may stay as it is.', vars: { limit }, first: inLines(first), second: inLines(second) }
        let count = 0, best = 0
        for (const [i, x] of second.entries()) {
          const most = Math.floor(limit / x), fit = first.filter((y) => y <= most).length, was = best
          count += fit; best = Math.max(best, x * first[fit - 1])
          yield { at: ['search', 'count'], say: `For ${x} the other part may be up to ${limit} / ${x}, that is ${most}. ${fit} ${fit === 1 ? 'entry fits' : 'entries fit'}, and the last one gives ${x} · ${first[fit - 1]} = ${x * first[fit - 1]}.${was && best === was ? ` ${best} stays the best.` : ''}`, vars: { x, most, count, best }, first: inLines(first, { kept: range(0, fit - 1), now: [fit - 1] }), second: inLines(second, { now: [i], gone: range(0, i) }) }
        }
        yield { at: 'end', say: `Every entry of the second list had its turn. Return ${best} and ${count}.`, vars: { best, count }, first: inLines(first), second: inLines(second, { gone: range(0, second.length) }) }
        return [best, count]
      },
      code: {
        python: `
from bisect import bisect_right
${GROW.python}
def longest_row(buttons, limit):
    keys = sorted(buttons)
    first = grow(keys[0::2], limit)      #@ halves
    second = grow(keys[1::2], limit)     #@ halves
    first.sort()                         #@ sort
    count = best = 0
    for x in second:
        fit = bisect_right(first, limit // x)   #@ search
        count += fit                     #@ count
        best = max(best, x * first[fit - 1])   #@ count
    return [best, count]                 #@ end
`,
        js: `${GROW.js}
function longestRow(buttons, limit) {
  const keys = [...buttons].sort((a, b) => a - b);
  const half = (from) => grow(keys.filter((_, i) => i % 2 === from), limit);
  const first = Float64Array.from(half(0)), second = half(1);   //@ halves
  first.sort();                          //@ sort
  let count = 0, best = 0;
  for (const x of second) {
    const most = Math.floor(limit / x);  //@ search
    let fit = 0, high = first.length;    //@ search
    while (fit < high) {
      const mid = (fit + high) >> 1;
      if (first[mid] <= most) fit = mid + 1;
      else high = mid;
    }
    count += fit;                        //@ count
    best = Math.max(best, x * first[fit - 1]);   //@ count
  }
  return [best, count];                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {${GROW.java(2)}
  static long[] longestRow(int[] buttons, long limit) {
    int[] keys = buttons.clone();
    Arrays.sort(keys);
    long[] first = grow(keys, 0, limit);   //@ halves
    long[] second = grow(keys, 1, limit);   //@ halves
    Arrays.sort(first);                  //@ sort
    long count = 0, best = 0;
    for (long x : second) {
      int at = Arrays.binarySearch(first, limit / x);   //@ search
      int fit = at < 0 ? -at - 1 : at + 1;   //@ search
      count += fit;                      //@ count
      best = Math.max(best, x * first[fit - 1]);   //@ count
    }
    return new long[] {best, count};     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;
${GROW.cpp(2)}
vector<long long> longestRow(vector<int> buttons, long long limit) {
  sort(buttons.begin(), buttons.end());
  auto first = grow(buttons, 0, limit);    //@ halves
  auto second = grow(buttons, 1, limit);   //@ halves
  sort(first.begin(), first.end());      //@ sort
  long long count = 0, best = 0;
  for (long long x : second) {
    auto end = upper_bound(first.begin(), first.end(), limit / x);   //@ search
    long long fit = end - first.begin();   //@ search
    count += fit;                        //@ count
    best = max(best, x * first[fit - 1]);   //@ count
  }
  return {best, count};                  //@ end
}
`,
      },
    },
    {
      id: 'two-halves-against-each-other',
      name: 'One finger on each list',
      time: 'O(h · log h)', space: 'O(h)', growth: false,
      cost: 'The lists are as long as before, and both are sorted now. After that each finger passes its list once, so 1.4 million steps are enough for 401 million lengths.',
      idea: [
        'Sort both lists. Imagine a table with a row for each `x` of the second list and a column for each `y` of the first. In it stand the products, growing to the right and downwards. So the products that fit form a **staircase**.',
        'Walk along its edge. Begin in the top row behind the last column. Go left until the product fits. All columns up to there count, and the last one is the longest row with this `x`.',
        'Then go one row down. The `x` is larger there, so what did not fit above will not fit here either. The finger goes on from where it stands, and only ever to the left.',
      ],
      right: 'If `x · y` is too long, then a larger `x` makes it longer still. So the columns left behind never come back, and the finger always stands at the last column that fits. The pairs are the same as before: each length is exactly one cell of the table.',
      use: 'When both sides can be sorted and the edge moves in one direction only. The same walk finds pairs with a given sum in two lists.',
      views: { table: { type: 'grid', label: 'products that fit, nine columns at a time' } },
      *steps({ buttons, limit }) {
        const [one, two] = [everyOther(buttons, 0), everyOther(buttons, 1)]
        const first = rising(grown(one, limit)), second = rising(grown(two, limit)), done = []
        const draw = (i, fit, tone) => {
          const start = Math.max(0, Math.min(fit - 5, first.length - 9)), cols = first.slice(start, start + 9), shown = second.slice(0, 9)
          const cell = (r, c) => shown[r] * cols[c] <= limit
          return { rows: shown.map((x, r) => cols.map((y, c) => (cell(r, c) ? x * y : '–'))), top: cols, left: shown, tone: { gone: shown.flatMap((_, r) => cols.flatMap((_y, c) => (cell(r, c) ? [] : [[r, c]]))), kept: shown.flatMap((_, r) => cols.flatMap((_y, c) => (r < done.length && c + start < done[r] && !(r === i && c + start === fit - 1) ? [[r, c]] : []))), ...(tone && i < shown.length && fit - 1 >= start && fit - 1 < start + 9 ? { [tone]: [[i, fit - 1 - start]] } : {}) } }
        }
        yield { at: ['halves', ...(first.length > 1 || second.length > 1 ? ['grow'] : [])], say: `The buttons ${listed(one)} give the ${first.length} columns. ${two.length ? `${listed(two)} ${two.length === 1 ? 'gives' : 'give'}` : 'No button is left for'} the ${second.length} ${second.length === 1 ? 'row' : 'rows'}.`, vars: { limit }, table: draw(0, first.length) }
        yield { at: 'sort', say: 'Both lists are sorted. So the products grow to the right and downwards, and those that fit form a staircase.', vars: { limit, count: 0, best: 0 }, table: draw(0, first.length) }
        let fit = first.length, count = 0, best = 0, bestAt = [0, 0]
        for (const [i, x] of second.entries()) {
          const most = Math.floor(limit / x), from = fit
          while (first[fit - 1] > most) fit--
          count += fit; done.push(fit)
          if (x * first[fit - 1] > best) { best = x * first[fit - 1]; bestAt = [i, fit] }
          yield { at: fit < from ? ['move', 'count'] : 'count', say: `Row ${x}: ${fit < from ? `go left until the column is at most ${limit} / ${x}, that is ${most}.` : `column ${first[fit - 1]} fits at once.`} ${fit} ${fit === 1 ? 'product fits' : 'products fit'}, the longest is ${x} · ${first[fit - 1]} = ${x * first[fit - 1]}.`, vars: { x, fit, count, best }, table: draw(i, fit, 'now') }
        }
        yield { at: 'end', say: `The last row is done. ${count} ${count === 1 ? 'product fits' : 'products fit'}, and the longest is ${best}.`, vars: { best, count }, table: draw(bestAt[0], bestAt[1], 'good') }
        return [best, count]
      },
      code: {
        python: `${GROW.python}
def longest_row(buttons, limit):
    keys = sorted(buttons)
    first = grow(keys[0::2], limit)      #@ halves
    second = grow(keys[1::2], limit)     #@ halves
    first.sort()                         #@ sort
    second.sort()                        #@ sort
    fit, count, best = len(first), 0, 0
    for x in second:
        most = limit // x
        while first[fit - 1] > most:
            fit -= 1                     #@ move
        count += fit                     #@ count
        best = max(best, x * first[fit - 1])   #@ count
    return [best, count]                 #@ end
`,
        js: `${GROW.js}
function longestRow(buttons, limit) {
  const keys = [...buttons].sort((a, b) => a - b);
  const half = (from) => grow(keys.filter((_, i) => i % 2 === from), limit);
  const first = Float64Array.from(half(0)).sort();    //@ halves sort
  const second = Float64Array.from(half(1)).sort();   //@ halves sort
  let fit = first.length, count = 0, best = 0;
  for (const x of second) {
    const most = Math.floor(limit / x);
    while (first[fit - 1] > most) {
      fit--;                             //@ move
    }
    count += fit;                        //@ count
    best = Math.max(best, x * first[fit - 1]);   //@ count
  }
  return [best, count];                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {${GROW.java(2)}
  static long[] longestRow(int[] buttons, long limit) {
    int[] keys = buttons.clone();
    Arrays.sort(keys);
    long[] first = grow(keys, 0, limit);   //@ halves
    long[] second = grow(keys, 1, limit);   //@ halves
    Arrays.sort(first);                  //@ sort
    Arrays.sort(second);                 //@ sort
    int fit = first.length;
    long count = 0, best = 0;
    for (long x : second) {
      long most = limit / x;
      while (first[fit - 1] > most) {
        fit--;                           //@ move
      }
      count += fit;                      //@ count
      best = Math.max(best, x * first[fit - 1]);   //@ count
    }
    return new long[] {best, count};     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;
${GROW.cpp(2)}
vector<long long> longestRow(vector<int> buttons, long long limit) {
  sort(buttons.begin(), buttons.end());
  auto first = grow(buttons, 0, limit);    //@ halves
  auto second = grow(buttons, 1, limit);   //@ halves
  sort(first.begin(), first.end());      //@ sort
  sort(second.begin(), second.end());    //@ sort
  size_t fit = first.size();
  long long count = 0, best = 0;
  for (long long x : second) {
    long long most = limit / x;
    while (first[fit - 1] > most) {
      fit--;                             //@ move
    }
    count += fit;                        //@ count
    best = max(best, x * first[fit - 1]);   //@ count
  }
  return {best, count};                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Each button only once', js: halves({ end: 'end' }) },
    { name: 'Keeps the last one instead of the best', js: halves({ best: 'x * first[fit - 1]' }) },
    { name: 'Returns nothing when no button fits', js: halves({ cap: 'if (Math.min(...buttons) > limit) return [0, 0];' }) },
    { name: 'Stays below the limit', js: halves({ cap: 'limit = limit - 1;' }) },
    { name: 'Always the largest button that fits', js: halves({ after: 'best = 1;\n  for (const p of keys.reverse()) while (best * p <= limit) best *= p;' }) },
    { name: 'Sorts as text', js: halves({ sort: 'rows.sort()' }) },
    { name: 'Cuts the limit to 32 bits', js: halves({ cap: 'limit = limit | 0;' }) },
  ],
  mistakes: [
    { title: 'Using each button once', text: 'If you note the length of the list before you read it, the new entries are not read any more. Then 3 · 3 is missing. The loop has to run over the entries it has just added.', wrong: 'Each button only once', shows: { buttons: [3], limit: 30 } },
    { title: 'The last is not the best', text: 'The longest rows of the single parts go up and down. For the buttons 2 and 3 and the limit 13 they are 8, 12 and 9. So keep the largest of them, not the one that came last.', wrong: 'Keeps the last one instead of the best', shows: { buttons: [2, 3], limit: 13 } },
    { title: 'Sorting numbers as texts', text: 'In JavaScript a plain `sort()` compares texts, and there 16 comes before 2. Give it a rule for numbers, or use a typed array.', wrong: 'Sorts as text', shows: { buttons: [2], limit: 20 } },
    { title: 'Multiplying before comparing', text: 'Two parts near the limit have a product with more than 30 digits. It does not fit into 64 bits and may come out small or below zero. So divide: compare `y` with `limit / x`.' },
    { title: 'All small primes in one half', text: 'If the first nine primes stay together, their list has several million entries, and the other half has only a few thousand. Nothing is wrong then, but it is slow. Deal the sorted primes out in turns.' },
  ],
  questions: [
    { q: 'Is the long list needed, if one only wants to count?', a: 'No, a recursion can visit all lengths and store nothing. But it still makes 401 million visits. That took a program in C++ almost two seconds, and it would take Python minutes.' },
    { q: 'Would three parts be better than two?', a: 'No. Three lists are shorter, but then you have to go through all pairs of two of them, and that is more work than before. The edge of the staircase is what saves the time, and it needs two sorted sides.' },
    { q: 'How do you find the k-th smallest length with this?', a: 'Guess a limit and count the lengths up to it. With too few go higher, with enough go lower. That is a binary search around the walk, with about 53 rounds for the largest numbers. The lists are made only once.' },
    { q: 'Where are such numbers used?', a: 'A fast Fourier transform is quickest for lengths with small prime factors only. Programs that work with sound or pictures therefore look for the next such number and fill up with zeros.' },
    { q: 'Why must the numbers on the buttons be primes?', a: 'Because then each length has only one way to be made. With buttons 2 and 4 the length 8 would be 2 · 4 and also 2 · 2 · 2, and it would be counted several times.' },
  ],
  related: ['numbers-made-of-two-three-and-five', 'reach-a-sum-with-forty-numbers', 'k-th-number-of-the-times-table', 'split-a-number-into-primes'],
}
