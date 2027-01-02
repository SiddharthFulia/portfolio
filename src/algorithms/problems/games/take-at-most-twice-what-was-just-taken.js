const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const count = (k, one, many = `${one}s`) => `${k.toLocaleString('en-US')} ${k === 1 ? one : many}`
// The numbers 1, 2, 3, 5, 8 … up to n
function rowTo(n) { const row = [1, 2]; while (row.at(-1) + row.at(-2) <= n) row.push(row.at(-1) + row.at(-2)); return row.filter((x) => x <= n) }
// The parts of n, the largest first. No two of them stand side by side in the row
function partsOf(n) { const out = []; for (const f of rowTo(n).reverse()) if (f <= n) { out.push(f); n -= f } return out }
const byParts = ({ stamps }) => { const parts = partsOf(stamps); return parts.length > 1 ? parts.at(-1) : 0 }
const ROLL = { type: 'line', label: 'the roll, cut into its parts' }

export default {
  rank: 23049,
  title: 'Take at most twice what was just taken',
  known: ['Fibonacci nim', "Zeckendorf's theorem"],
  also: ['whinihan game', 'take-away game', 'dynamic nim', 'fibonacci game', 'zeckendorf representation'],
  level: 'hard',
  sections: ['number-theory'],
  parts: { games: 'positions', 'number-theory': 'fibonacci' },
  tags: ['game theory', 'maths', 'dynamic programming', 'greedy'],
  topics: [],
  about: 'Two players tear stamps off a roll, each at most twice as many as the other one just did. Find the smallest first tear that wins.',

  task: [
    'A roll has `stamps` stamps. You and your cousin tear some off the end in turns, and you begin. Your first tear takes at least one stamp, but **not the whole roll**.',
    'After that everybody takes at least one and **at most twice as many** as the other one has just taken. Whoever gets the last stamp wins. Both of you play as well as you can.',
    'Return the smallest number of stamps with which your first tear wins. If your cousin wins whatever you do, return 0.',
  ],
  call: {
    name: 'firstTear',
    takes: { stamps: { type: 'long', label: 'Stamps on the roll', min: 2, max: 1000000000000000, most: 130 } },
    gives: 'long',
  },
  examples: [
    { in: { stamps: 11 }, out: 3, why: 'You tear off 3 and leave 8. Your cousin may take up to 6, and whatever it is, you can answer it. If you begin with 1, up to 2 of the other 10 are allowed, and with 2 stamps your cousin leaves 8 to you.' },
    { in: { stamps: 21 }, out: 0, why: 'No first tear wins. After 7 stamps or more the rest can be taken at once, and for each smaller number there is a good answer as well.' },
    { in: { stamps: 70 }, out: 2, why: 'After 2 stamps 68 are left, and your cousin may take up to 4. With 15 stamps you would win too, but 2 is less.' },
  ],
  limits: [
    { is: '2 to 1,000,000,000,000,000 stamps', so: 'No list with an entry for each length of the roll is possible. Only some 70 steps are, as the row of numbers that helps here grows that fast.' },
  ],
  hints: [
    'For a roll with r stamps ask only one thing: how many must a player be allowed to take to win? Call that the smallest winning take, and work it out for r = 1, 2, 3 and so on.',
    'Write down those lengths for which only taking everything wins: 1, 2, 3, 5, 8, 13. What do the other lengths have to do with them?',
    'Split 11 into 8 and 3, or 70 into 55, 13 and 2. Take the largest number of the row each time. What may your cousin do if you take the smallest part?',
  ],
  asks: {
    views: { roll: { type: 'line', label: 'stamps, counted from the beginning of the roll' } },
    *steps({ stamps }) {
      yield { say: `A roll with ${stamps} stamps. You tear first, but you may not take them all.`, roll: { from: 0, to: stamps, span: { roll: [0, 11] } } }
      yield { say: 'Say you take 1. Then your cousin may take 1 or 2.', roll: { from: 0, to: stamps, span: { left: [0, 10], you: [10, 11] } } }
      yield { say: 'With 2 stamps your cousin leaves 8, and you may take up to 4. That turns out badly for you.', roll: { from: 0, to: stamps, span: { left: [0, 8], cousin: [8, 10] }, points: [8], tone: { bad: [8] } } }
      yield { say: 'So take 3 at once. Now 8 are left for your cousin, with up to 6 allowed, which is not enough to end it.', roll: { from: 0, to: stamps, span: { left: [0, 8], you: [8, 11] } } }
      yield { say: 'Your cousin takes 2, for example. Then up to 4 are allowed, and you take 1 and leave 5.', roll: { from: 0, to: stamps, span: { left: [0, 5], you: [5, 6], cousin: [6, 8] } } }
      yield { say: 'From 5 your cousin may take 1 or 2. Either way you reach 3 or the end, and the last stamp is yours. Return 3.', roll: { from: 0, to: stamps, span: { left: [0, 5] }, points: [3], tone: { good: [3] } } }
    },
  },
  hidden: [
    { name: 'Two stamps', in: { stamps: 2 }, breaks: 'Taking the whole roll with the first tear. You have to take one, and your cousin takes the other.', catches: ['Takes the whole roll at once'] },
    { name: 'Four stamps', in: { stamps: 4 }, breaks: 'Calling every power of two lost. That belongs to the game where nobody may take more than the other one just did.', catches: ['Splits into powers of two'] },
    { name: 'A number of the row', in: { stamps: 34 }, breaks: 'Returning the smallest part even if it is the only one. That would be the whole roll.', catches: ['Takes the whole roll at once'] },
    { name: 'Three parts', in: { stamps: 12 }, breaks: 'Taking away everything beyond the largest part. 4 stamps allow 8 to your cousin, and that is the whole rest. 1 is right.', catches: ['Leaves the largest part'] },
    { name: 'Four parts', in: { stamps: 54 }, breaks: 'Leaving a multiple of 3, as if 1 or 2 were the only tears. The limit grows with every tear.', catches: ['Leaves a multiple of three'] },
    { name: 'A power of two', in: { stamps: 32 }, breaks: 'Calling every power of two lost. 32 is 21 and 8 and 3, so 3 stamps win.', catches: ['Splits into powers of two'] },
    { name: 'One below a number of the row', in: { stamps: 88 }, breaks: 'Stopping after the first two parts. 88 is 55, 21, 8, 3 and 1, every second number of the row.', catches: ['Leaves the largest part'] },
    { name: 'A longer roll', size: 200000, make: (r, n) => ({ stamps: n }), breaks: 'Working out the answer for every length and every limit. Two hundred thousand of both would be far too many pairs.' },
    { name: 'Largest number of the row', size: 806515533049393, make: (r, n) => ({ stamps: n }), want: () => 0, breaks: 'A list with an entry for every length of the roll. This length is the 72nd number of the row, and no first tear wins.', catches: ['list-of-lengths', 'Takes the whole roll at once'] },
    { name: 'Two parts far apart', size: 806515533049401, make: (r, n) => ({ stamps: n }), want: () => 8, breaks: 'Counting in 32 bits. The small part of 8 stamps is lost as soon as the large one is rounded.', catches: ['list-of-lengths', 'Counts in 32 bits'] },
    { name: 'Two large parts', size: 809020263831354, make: (r, n) => ({ stamps: n }), want: () => 2504730781961, breaks: 'Believing that the first tear is always small. Here more than two thousand billion stamps are needed.', catches: ['list-of-lengths', 'Counts in 32 bits'] },
    { name: 'Largest roll', size: 1000000000000000, make: (r, n) => ({ stamps: n }), want: () => 3, breaks: 'A list with an entry for every length of the roll. And the number does not fit into 32 bits.', catches: ['list-of-lengths', 'Counts in 32 bits'] },
  ],
  random: (r, n) => ({ stamps: n ? r.int(Math.max(2, n >> 1), Math.max(2, n)) : r.int(2, 130) }),
  worst: (n) => ({ stamps: Math.max(2, n) }),

  approaches: [
    {
      id: 'list-of-lengths',
      name: 'The smallest winning take for each length',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For each length the takes are tried from 1 upwards, and on average about twelve are enough. But the list has an entry for every length, and a thousand billion of them fit nowhere.',
      idea: [
        'Two numbers describe the game: how many stamps are left, and how many may be taken. But a larger limit never hurts. So for each length one number is enough: `need`, the smallest take that wins. Whoever is allowed that much wins, and whoever is not loses.',
        'A take t from r stamps wins if it ends the game, or if the other one, who may now take 2t, needs **more than 2t** for the rest. Try t = 1, 2, 3 and so on, and keep the first that wins.',
        'For the whole roll the same number is the answer, unless it is the whole roll itself, which the first tear may not take.',
      ],
      right: 'Each tear makes the roll shorter, so the entries for shorter rolls are known when they are needed. Taking all r stamps always wins, so the search for t comes to an end. Below the t that is found every take was tried and leaves the other one enough, so no smaller limit can win.',
      use: 'For short rolls, for other limits than twice as many, and to see the row of numbers come up by itself.',
      views: { need: { type: 'map', label: 'stamps left → need' } },
      *steps({ stamps }) {
        const need = [0], show = (tone = {}) => ({ pairs: new Map(need.map((x, r) => [r, x]).filter(([r]) => r > need.length - 12 || tone.pair?.includes(r))), tone })
        yield { at: 'start', say: 'need[r] is the smallest take that wins if r stamps are left. Begin with the shortest rest.', vars: {}, need: show() }
        for (let r = 1; r <= stamps; r++) {
          let t = 1
          while (t < r && need[r - t] <= 2 * t) t++
          need.push(t)
          if (r > 14 && r < stamps - 1) continue
          const why = t === r ? (r === 1 ? 'the last stamp' : `every smaller take leaves the other one enough`) : `it leaves ${r - t}, which needs ${need[r - t]}, and only ${2 * t} are allowed then`
          yield { at: ['try', 'keep'], say: t === r ? `${count(r, 'stamp')} left: only taking ${r === 1 ? 'it' : 'all of them'} wins, ${r === 1 ? 'and that is allowed' : why}.` : `${r} stamps left: ${t} wins, because ${why}.`, vars: { r, t }, need: show({ now: [r], pair: t < r ? [r - t] : [] }) }
        }
        const out = need[stamps] < stamps ? need[stamps] : 0
        yield { at: 'done', say: out ? `For ${stamps} stamps a take of ${out} is enough to win. Return ${out}.` : `For ${stamps} stamps only taking all of them would win, and the first tear may not do that. Return 0.`, vars: {}, need: show({ [out ? 'good' : 'bad']: [stamps] }) }
        return out
      },
      code: {
        python: `
def first_tear(stamps):
    need = [0]                                   #@ start
    for r in range(1, stamps + 1):
        t = 1
        while t < r and need[r - t] <= 2 * t:    #@ try
            t += 1
        need.append(t)                           #@ keep
    return need[stamps] if need[stamps] < stamps else 0   #@ done
`,
        js: `
function firstTear(stamps) {
  const need = [0];                              //@ start
  for (let r = 1; r <= stamps; r++) {
    let t = 1;
    while (t < r && need[r - t] <= 2 * t) t++;   //@ try
    need.push(t);                                //@ keep
  }
  return need[stamps] < stamps ? need[stamps] : 0;   //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static long firstTear(long stamps) {
    List<Integer> need = new ArrayList<>();
    need.add(0);                                 //@ start
    for (int r = 1; r <= stamps; r++) {
      int t = 1;
      while (t < r && need.get(r - t) <= 2 * t) t++;   //@ try
      need.add(t);                               //@ keep
    }
    int last = need.get((int) stamps);
    return last < stamps ? last : 0;             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long firstTear(long long stamps) {
  vector<long long> need = {0};                  //@ start
  for (long long r = 1; r <= stamps; r++) {
    long long t = 1;
    while (t < r && need[r - t] <= 2 * t) t++;   //@ try
    need.push_back(t);                           //@ keep
  }
  return need[stamps] < stamps ? need[stamps] : 0;   //@ done
}
`,
      },
    },
    {
      id: 'split-into-the-row',
      name: 'Split the roll into numbers of the row',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'The row grows by more than half with every number. So 72 numbers reach a thousand billion stamps, and each of them is looked at once.',
      idea: [
        'The lengths at which only the whole rest wins are 1, 2, 3, 5, 8, 13 and so on. Each number is the sum of the two before it. These are the **Fibonacci numbers**.',
        'Every other length can be split into such numbers: take the largest that fits, then the largest that fits into the rest. Two neighbours never come up, because together they would be the next number, and that one would have been taken.',
        'Tear off the **smallest part**. The next part is at least two places further in the row, so it is more than twice as large. Your cousin cannot finish it, and so can never be the one who ends a part.',
      ],
      right: [
        'Say your cousin has to take from a part f and may not take all of it. After t stamps f − t are left. Split that, and let s be its smallest part. If s were more than 2t, all numbers in t would lie at least two places below s. Then f would have a second split without neighbours, but there is only one. So s is at most 2t, and you can take it.',
        'So whoever takes the smallest part can do that again each time, up to the last stamp. Whoever is allowed less than the smallest part is in the place of your cousin and loses. That is why no smaller first tear wins, and why a single part is lost: the first tear may not take it whole.',
      ],
      use: 'For rolls of any length. The same split tells how to write a number with Fibonacci numbers, and how to go through one digit by digit.',
      views: { roll: ROLL, row: { type: 'row', label: 'numbers of the row' } },
      *steps({ stamps }) {
        const row = rowTo(stamps), parts = [], far = row.length > 12, cells = far ? row.slice(-12) : row, off = row.length - cells.length
        let left = stamps
        const show = (tone = {}) => { let from = 0; const span = {}; for (const p of parts) { if (p < stamps / 6 && from + p < stamps) break; span[`${p}`] = [from, from + p]; from += p } return { from: 0, to: stamps, span: { ...span, ...(from < stamps ? { rest: [from, stamps] } : {}) }, tone } }
        yield { at: 'row', say: `Each number is the sum of the two before it. ${row.at(-1)} is the largest one up to ${stamps}.`, vars: {}, row: { cells }, roll: show() }
        for (let i = row.length - 1; i >= 0 && left; i--) {
          if (row[i] > left) continue
          parts.push(row[i])
          left -= row[i]
          yield { at: 'part', say: `${row[i]} is the largest that fits. ${left ? `${left} ${left === 1 ? 'is' : 'are'} left.` : 'Nothing is left, so it is the smallest part.'}`, vars: { left }, row: { cells, tone: { now: i >= off ? [i - off] : [], kept: parts.slice(0, -1).map((p) => row.indexOf(p) - off).filter((x) => x >= 0) } }, roll: show() }
        }
        const last = parts.at(-1), out = last < stamps ? last : 0
        yield { at: 'done', say: out ? `Tear off ${out}. Up to ${2 * out} are allowed then, but the next part has ${parts.at(-2)}. Return ${out}.` : `${stamps} is a number of the row itself. Taking it whole is not allowed, and every other tear can be answered. Return 0.`, vars: {}, row: { cells, tone: { [out ? 'good' : 'bad']: row.indexOf(last) >= off ? [row.indexOf(last) - off] : [] } }, roll: show() }
        return out
      },
      code: {
        python: `
def first_tear(stamps):
    row = [1, 2]
    while row[-1] < stamps:
        row.append(row[-1] + row[-2])            #@ row
    left, last = stamps, 0
    for part in reversed(row):
        if part <= left:
            left -= part                         #@ part
            last = part
            if left == 0:
                break
    return last if last < stamps else 0          #@ done
`,
        js: `
function firstTear(stamps) {
  const row = [1, 2];
  while (row.at(-1) < stamps) {
    row.push(row.at(-1) + row.at(-2));           //@ row
  }
  let left = stamps, last = 0;
  for (const part of row.reverse()) {
    if (part > left || left === 0) continue;
    left -= part;                                //@ part
    last = part;
  }
  return last < stamps ? last : 0;               //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static long firstTear(long stamps) {
    List<Long> row = new ArrayList<>(List.of(1L, 2L));
    while (row.get(row.size() - 1) < stamps) {
      row.add(row.get(row.size() - 1) + row.get(row.size() - 2));   //@ row
    }
    long left = stamps, last = 0;
    for (int i = row.size() - 1; i >= 0; i--) {
      if (row.get(i) > left || left == 0) continue;
      left -= row.get(i);                        //@ part
      last = row.get(i);
    }
    return last < stamps ? last : 0;             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long firstTear(long long stamps) {
  vector<long long> row = {1, 2};
  while (row.back() < stamps) {
    row.push_back(row.back() + row[row.size() - 2]);   //@ row
  }
  long long left = stamps, last = 0;
  for (int i = (int)row.size() - 1; i >= 0; i--) {
    if (row[i] > left || left == 0) continue;
    left -= row[i];                              //@ part
    last = row[i];
  }
  return last < stamps ? last : 0;               //@ done
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Leaves a multiple of three', js: `
function firstTear(stamps) {
  return stamps % 3;
}
` },
    { name: 'Splits into powers of two', js: `
function firstTear(stamps) {
  let part = 1;
  while (stamps % (2 * part) === 0) part *= 2;
  return part < stamps ? part : 0;
}
` },
    { name: 'Leaves the largest part', js: `
function firstTear(stamps) {
  let a = 1, b = 2;
  while (b <= stamps) [a, b] = [b, a + b];
  return stamps - a;
}
` },
    { name: 'Takes the whole roll at once', js: `
function firstTear(stamps) {
  const row = [1, 2];
  while (row.at(-1) < stamps) row.push(row.at(-1) + row.at(-2));
  let left = stamps, last = 0;
  for (const part of row.reverse()) if (left && part <= left) { left -= part; last = part; }
  return last;
}
` },
    { name: 'Counts in 32 bits', js: `
function firstTear(stamps) {
  const row = [1, 2], all = stamps | 0;
  while (row.at(-1) < all) row.push((row.at(-1) + row.at(-2)) | 0);
  let left = all, last = 0;
  for (const part of row.reverse()) if (left && part <= left) { left -= part; last = part; }
  return last < all ? last : 0;
}
` },
  ],
  mistakes: [
    { title: 'Playing as if the limit were fixed', text: 'With a limit that never changes you leave a multiple of something. Here each tear sets the limit for the next one, so a small tear is often the better one, because it allows little.', wrong: 'Leaves a multiple of three', shows: { stamps: 7 } },
    { title: 'Taking the rule of another game', text: 'If nobody may take more than the other one just took, the powers of two decide. With twice as many allowed the row grows more slowly, and 4 stamps are already won.', wrong: 'Splits into powers of two', shows: { stamps: 6 } },
    { title: 'Leaving the largest part at once', text: 'It looks good to go down to a lost length with one tear. But a large tear allows a large answer. With 12 stamps, 4 for you would allow all the other 8 to your cousin.', wrong: 'Leaves the largest part', shows: { stamps: 17 } },
    { title: 'Forgetting the rule for the first tear', text: 'If the roll itself is a number of the row, its only part is the whole roll. Just that is not allowed at the beginning, so the answer is 0.', wrong: 'Takes the whole roll at once', shows: { stamps: 5 } },
  ],
  questions: [
    { q: 'Why do Fibonacci numbers come up here?', a: 'Two parts of a split have to be so far apart that twice the smaller one does not reach the larger one. Numbers that lie two places apart in the row do that: the larger is the sum of the smaller, or something larger, and a number that is larger still.' },
    { q: 'What if three times as many were allowed?', a: 'There is such a row for every factor. It begins in the same way, and each new number is the last one plus the first earlier one that is large enough not to be reached. The list of lengths finds it without any theory.' },
    { q: 'Is the split into these numbers really unique?', a: 'Yes, if no two neighbours are used. The largest sum without neighbours below a number f of the row is f − 1. So the largest number that fits has to be taken, and the same holds for the rest.' },
    { q: 'How do I answer my cousin later on?', a: 'In the same way: split what is left and take the smallest part. You are always allowed to, as long as you have done it from the beginning.' },
    { q: 'What if the last stamp loses?', a: 'With these rules that game is over at once. You tear off all stamps but one, and your cousin has to take the last. It only becomes a game again if the first tear is limited as well.' },
  ],
  related: ['take-up-to-twice-as-many', 'number-from-fibonacci-numbers', 'piles-with-allowed-moves', 'last-stone-loses'],
}
