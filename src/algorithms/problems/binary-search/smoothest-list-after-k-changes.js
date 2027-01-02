const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sign = (x) => `${x}`.replace('-', '−')
const row = (r, places) => places.map((i) => [r, i])
const jumps = (sound) => sound.slice(1).map((x, i) => Math.abs(x - sound[i]))
const billion = (r, n) => r.ints(n, -1000000000, 1000000000)
// puts noise over `many` numbers in a row, beginning at `from`
const noisy = (r, sound, from, many) => sound.map((x, i) => (i >= from && i < from + many ? r.int(-1000000000, 1000000000) : x))

// numbers and the jump from the one before, as a table. Places are counted from 1
const sheet = (sound, tone = {}) => ({ rows: [sound.map(sign), ['', ...jumps(sound)]], top: range(1, sound.length + 1), left: ['number', 'jump'], tone })
// the guesses on a line from 0 to the largest jump of the list
const line = (end, lo, hi, guess, tone = 'now') => ({ from: 0, to: Math.max(1, end), points: guess === undefined ? [] : [guess], at: guess === undefined ? {} : { guess }, span: hi > lo ? { open: [lo, hi] } : {}, tone: guess === undefined ? {} : { [tone]: [guess] } })

export default {
  rank: 8021,
  title: 'Smoothest list after k changes',
  known: ['maximum adjacent difference after k changes', 'minimise the largest jump'],
  also: ['longest chain in two dimensions', 'patience sorting', 'rotate the plane'],
  level: 'very hard',
  sections: ['dp-sequences'],
  parts: { 'binary-search': 'smallest-and-largest' },
  tags: ['binary search', 'dynamic programming', 'sorting'],
  topics: ['searching', 'dp-lis'],
  about: 'Take the crackle out of a recording. Replace at most k numbers so that the largest jump between two neighbours gets as small as possible.',

  task: [
    'A recording is stored as a list of whole numbers. Where two neighbouring numbers are far apart, the loudspeaker crackles.',
    'You may replace up to `k` numbers of `sound` by any other whole numbers. The order stays as it is, and nothing is added or taken away.',
    'Return the smallest possible value for the largest difference between two neighbours. For a single number this is 0.',
  ],
  call: {
    name: 'smoothestSound',
    takes: {
      sound: { type: 'int[]', label: 'Numbers of the recording', min: -1000000000, max: 1000000000, least: 1, upTo: 20000, most: 8 },
      k: { type: 'int', label: 'Most numbers to replace', min: 0, max: 20000, most: 8 },
    },
    gives: 'int',
    valid: ({ sound, k }) => (k > sound.length ? 'There are fewer numbers than replacements.' : undefined),
  },
  examples: [
    { in: { sound: [5, 8, -1, -1, -4, -3, 3], k: 2 }, out: 3, why: 'Replace the 8 by 2 and the 3 at the end by -2. Then the list is 5, 2, -1, -1, -4, -3, -2, and no jump is larger than 3.' },
    { in: { sound: [40, -7, -6, -9], k: 1 }, out: 3, why: 'The 40 becomes -7 or something near it. The jump of 3 from -6 to -9 stays, because nothing else can be replaced.' },
    { in: { sound: [2, 30, -20, 9], k: 2 }, out: 3, why: 'With 2, 4, 6, 9 the largest jump is 3. From 2 to 9 there are 7 to climb in three steps, and steps of 2 are not enough.' },
    { in: { sound: [-2, 6, 6, 1], k: 0 }, out: 8, why: 'Nothing may be replaced. So it is the largest jump of the list itself, from -2 to 6.' },
  ],
  limits: [
    { is: '1 to 20,000 numbers', so: 'There are 200 million pairs of numbers. They can be compared once, but not again for every guess.' },
    { is: 'Numbers from -1,000,000,000 to 1,000,000,000', so: 'Two neighbours can differ by 2 billion. Multiplied by a distance in the list that no longer fits into 32 bits.' },
  ],
  hints: [
    'Guess the largest jump that is allowed, say 3. Can it be kept with at most `k` replacements? If 3 is enough, 4 is enough as well. So you can halve.',
    'Do not ask what to replace, ask what stays. When everything between two numbers is replaced, they fit if their difference is at most the guess times their distance in the list. You need the longest chain in which each number fits the next.',
    'A difference with its sign taken away hides two conditions: guess · place − number must not fall along the chain, and guess · place + number must not fall either. Sort by the one and look at the other.',
  ],
  asks: {
    views: { sound: { type: 'grid', label: 'the recording, places counted from 1', look: 'table' } },
    *steps({ sound }) {
      const some = [5, 8, -1, -2, -4, -3, -2], better = [5, 2, -1, -1, -4, -3, -2]
      yield { say: 'Seven numbers. Below each one is the jump from the number before it.', sound: sheet(sound) }
      yield { say: 'The largest jump is 9, from 8 to −1. Two numbers may be replaced to make it smaller.', sound: sheet(sound, { bad: [[1, 2]] }) }
      yield { say: 'Replacing numbers in quiet places does not help. The jump of 9 is still there.', sound: sheet(some, { now: [[0, 3], [0, 6]], bad: [[1, 2]] }) }
      yield { say: 'Better: the 8 becomes 2, and the last number becomes −2. Now no jump is larger than 3.', sound: sheet(better, { now: [[0, 1], [0, 6]], good: [[1, 1], [1, 2], [1, 4]] }) }
      yield { say: 'Less than 3 is not possible with two replacements. So the answer is 3.', sound: sheet(better, { good: [[1, 1], [1, 2], [1, 4]] }) }
    },
  },
  hidden: [
    { name: 'A single number', in: { sound: [-4], k: 1 }, breaks: 'Looking for a neighbour that does not exist. The largest difference is 0 then.' },
    { name: 'All but one may be replaced', in: { sound: [30, -12, 9, -25], k: 3 }, breaks: 'Keeping the first and the last number in any case. With three replacements all become equal to the fourth.', catches: ['Keeps the first and the last number', 'Repairs the worst jump first'] },
    { name: 'A jump at each end', in: { sound: [50, 3, 4, 2, -60], k: 2 }, breaks: 'Treating the ends like the middle. A replaced number at an end has one neighbour only and costs no step.', catches: ['Keeps the first and the last number', 'Repairs the worst jump first'] },
    { name: 'Up and down evenly', in: { sound: [5, 9, 13, 17, 13, 9, 5, 40], k: 1 }, breaks: 'Rejecting two numbers that differ by exactly as much as allowed.', catches: ['Wants the bounds to grow'] },
    { name: 'Alike except in the middle', in: { sound: [6, 6, 0, 0, 6, 6], k: 2 }, breaks: 'A guess of 0. It is allowed, and then only equal numbers fit together.', catches: ['Wants the bounds to grow', 'Repairs the worst jump first'] },
    { name: 'The step is no whole number', in: { sound: [4, 90, -90, 47, 15], k: 3 }, breaks: 'Rounding down. From 4 to 15 there are four steps, and 11 : 4 has to become 3.', catches: ['Rounds the step down', 'Forgets the distance in the list'] },
    { name: 'The next one that fits is wrong', in: { sound: [4, 1, 8, 10, -15, 5, -9], k: 3 }, breaks: 'Keeping the next number that fits. A number left out on purpose can make room for two others.', catches: ['Keeps the next number that fits'] },
    { name: 'What stays lies far apart', in: { sound: [5, 7, -15, 11, -3, 7, -9, -12], k: 3 }, breaks: 'Comparing two numbers as if they were neighbours. Across a gap the sound may climb or fall in several steps.', catches: ['Forgets the distance in the list', 'Rounds the step down', 'Keeps the next number that fits'] },
    { name: 'Largest numbers', in: { sound: [1000000000, -1000000000, 1000000000, -1000000000, 1000000000], k: 1 }, breaks: 'Multiplying the guess by a distance in 32 bits. Two times 2 billion does not fit.', catches: ['Multiplies in 32 bits'] },
    { name: 'Four hundred numbers, a noisy part', size: 400, make: (r, n) => { const many = n >> 3; let x = 0; return { sound: noisy(r, range(0, n).map(() => (x += r.int(-2000000, 2000000))), many, many), k: many + Math.floor(n / 20) } }, breaks: 'Looking back at the last few numbers only. Here 50 in a row are noise, and the chain has to go on behind them.', catches: ['Looks only ten numbers back', 'Repairs the worst jump first'] },
    { name: 'Largest size, noise in the middle', size: 20000, make: (r, n) => ({ sound: noisy(r, range(0, n).map((i) => 50000 * i - 500000000), n >> 2, n >> 2), k: n >> 2 }), want: ({ sound }) => (sound.length < 9 ? undefined : 50000), breaks: 'Looking back at the last few numbers only. Between two numbers that stay there are 5,000 that go.', catches: ['changes-in-a-table', 'compare-all-pairs', 'Looks only ten numbers back'] },
    { name: 'Largest size, by chance', size: 20000, make: (r, n) => ({ sound: billion(r, n), k: n >> 2 }), breaks: 'Comparing all pairs for every guess. That makes 200 million pairs, about thirty times.', catches: ['changes-in-a-table', 'compare-all-pairs'] },
    { name: 'Largest size, falling evenly', size: 20000, make: (r, n) => { const some = Math.floor(n / 40), sound = noisy(r, range(0, n).map((i) => 900000000 - 90000 * i), n >> 1, some); for (const i of r.ints(some, 0, n - 1)) sound[i] = r.int(-1000000000, 1000000000); return { sound, k: 2 * some } }, want: ({ sound }) => (sound.length < 9 ? undefined : 90000), breaks: 'Rejecting exact steps. All numbers that stay differ by just 90,000 from one place to the next.', catches: ['changes-in-a-table', 'compare-all-pairs', 'Wants the bounds to grow'] },
    { name: 'Largest size, nothing to replace', size: 20000, make: (r, n) => ({ sound: range(0, n).map((i) => (i % 2 ? 1000000000 : -1000000000)), k: 0 }), want: () => 2000000000, breaks: 'Halving between numbers that are too large. The answer is 2 billion, and the sum of two guesses is twice that.', catches: ['compare-all-pairs'] },
    { name: 'Largest size, half may be replaced', size: 20000, make: 'worst', breaks: 'A table over all numbers and all replacements. With 10,000 replacements it has 200 million fields.', catches: ['changes-in-a-table', 'compare-all-pairs'] },
  ],
  random(r, n) {
    if (n > 8) return { sound: billion(r, n), k: r.int(0, n) }
    const many = n ?? r.int(1, 8), top = r.pick([3, 9, 30])
    return { sound: r.ints(many, -top, top), k: r.int(0, many) }
  },
  worst(n) { return { sound: range(0, n).map((i) => ((i * 618033989) % 2000000001) - 1000000000), k: n >> 1 } },

  approaches: [
    {
      id: 'changes-in-a-table',
      name: 'A table of what stays and what was replaced',
      time: 'O(n · k²)', space: 'O(n · k)',
      cost: 'For every number and every count of replacements up to k + 1 earlier numbers are tried. With 20,000 numbers and 5,000 replacements that is about 250 billion steps.',
      idea: [
        'Look at the last number that stays. If all between it and the one that stayed before it are replaced, they can climb in even steps. The largest of these steps is the difference divided by the distance, rounded up.',
        'So fill a table. Its columns are the places, its rows say how many numbers were replaced so far. A field holds the smallest largest step for a list that ends with this number and keeps it.',
        'Numbers in front of the first one that stays, and behind the last one, become equal to it and cost no step.',
      ],
      right: 'Every result has a first number that stays, a second one and so on. What is best between two of them does not depend on the rest, only the count of replacements is shared. So each field needs only the best fields before it, and all possible ones are compared. In whole steps a difference of 7 over three places needs at least one step of 3, and with 3 it works.',
      use: 'When only a few numbers may be replaced. It needs no guess and would also show which numbers to replace.',
      views: { sound: { type: 'grid', label: 'the recording, places counted from 1', look: 'table' }, table: { type: 'grid', label: 'largest step, by numbers replaced so far', look: 'table' } },
      *steps({ sound, k }) {
        const n = sound.length, table = [], most = Math.min(k, n - 1)
        const show = (tone = {}) => ({ rows: range(0, most + 1).map((c) => range(0, n).map((j) => table[j]?.[c] ?? '')), top: range(1, n + 1), left: range(0, most + 1).map((c) => `${c} new`), tone })
        yield { at: 'begin', say: `One column for each place, one row for each count of replaced numbers, from 0 to ${most}.`, vars: { k }, sound: sheet(sound), table: show() }
        for (const j of range(0, n)) {
          table[j] = []
          for (const c of range(0, Math.min(j, k) + 1)) {
            if (c === j) {
              table[j][c] = 0
              if (j < 5) yield { at: 'first', say: j === 0 ? `Place 1 stays as the first one. No step yet, so 0.` : `Place ${j + 1} stays, and ${j === 1 ? 'the one before it is replaced. It' : `${j === 2 ? 'both' : `all ${j}`} before it are replaced. They`} can be ${sign(sound[j])} as well, so 0.`, vars: {}, sound: sheet(sound, { now: [[0, j]], gone: row(0, range(0, j)) }), table: show({ now: [[c, j]] }) }
              continue
            }
            let low = Infinity, from = 0, step = 0
            for (const d of range(1, c + 2)) {
              const up = Math.ceil(Math.abs(sound[j] - sound[j - d]) / d), all = Math.max(up, table[j - d][c - d + 1])
              if (all < low) { low = all; from = j - d; step = up }
            }
            table[j][c] = low
            yield { at: 'from', say: `Place ${j + 1} stays, ${c ? `${c} before it ${c === 1 ? 'is' : 'are'} replaced` : 'nothing is replaced so far'}. Best is to come from place ${from + 1}: ${Math.abs(sound[j] - sound[from])} in ${j - from === 1 ? 'one step' : `${j - from} steps, so ${step}`}. ${low > step ? `But there was a ${low} before, so ${low}.` : `The field gets ${low}.`}`, vars: {}, sound: sheet(sound, { now: [[0, j]], pair: [[0, from]], gone: row(0, range(from + 1, j)) }), table: show({ now: [[c, j]], pair: [[c - (j - from) + 1, from]] }) }
          }
        }
        const ends = range(0, n).filter((j) => n - 1 - j <= k).flatMap((j) => range(0, Math.min(j, k - (n - 1 - j)) + 1).map((c) => [c, j])), best = Math.min(...ends.map(([c, j]) => table[j][c]))
        yield { at: 'done', say: `The last one that stays may also lie further in front, if the rest can still be replaced. The smallest of these fields is ${best}.`, vars: { best }, sound: sheet(sound), table: show({ kept: ends.filter(([c, j]) => table[j][c] !== best), good: ends.filter(([c, j]) => table[j][c] === best) }) }
        return best
      },
      code: {
        python: `
def smoothest_sound(sound, k):
    n, table = len(sound), []                         #@ begin
    for j in range(n):
        table.append([])
        for c in range(min(j, k) + 1):
            if c == j:
                table[j].append(0)                    #@ first
                continue
            low = None
            for d in range(1, c + 2):
                step = (abs(sound[j] - sound[j - d]) + d - 1) // d
                step = max(step, table[j - d][c - d + 1])
                if low is None or step < low:
                    low = step                        #@ from
            table[j].append(low)                      #@ from
    best = table[-1][0]
    for j in range(n):
        for c in range(min(j, k - (n - 1 - j)) + 1):
            best = min(best, table[j][c])
    return best                                       #@ done
`,
        js: `
function smoothestSound(sound, k) {
  const n = sound.length, table = [];                 //@ begin
  for (let j = 0; j < n; j++) {
    table.push([]);
    for (let c = 0; c <= Math.min(j, k); c++) {
      let low = c === j ? 0 : Infinity;               //@ first
      for (let d = 1; d <= c + 1 && c < j; d++) {
        const step = Math.ceil(Math.abs(sound[j] - sound[j - d]) / d);   //@ from
        low = Math.min(low, Math.max(step, table[j - d][c - d + 1]));    //@ from
      }
      table[j].push(low);                             //@ first from
    }
  }
  let best = Infinity;
  for (let j = 0; j < n; j++) {
    const left = Math.min(j, k - (n - 1 - j));
    for (let c = 0; c <= left; c++) best = Math.min(best, table[j][c]);
  }
  return best;                                        //@ done
}
`,
        java: `
class Solution {
  static int smoothestSound(int[] sound, int k) {
    int n = sound.length;                             //@ begin
    long[][] table = new long[n][];                   //@ begin
    for (int j = 0; j < n; j++) {
      table[j] = new long[Math.min(j, k) + 1];
      for (int c = 0; c < table[j].length; c++) {
        long low = c == j ? 0 : Long.MAX_VALUE;       //@ first
        for (int d = 1; d <= c + 1 && c < j; d++) {
          long step = (Math.abs((long) sound[j] - sound[j - d]) + d - 1) / d;   //@ from
          low = Math.min(low, Math.max(step, table[j - d][c - d + 1]));         //@ from
        }
        table[j][c] = low;                            //@ first from
      }
    }
    long best = Long.MAX_VALUE;
    for (int j = 0; j < n; j++) {
      int left = Math.min(j, k - (n - 1 - j));
      for (int c = 0; c <= left; c++) best = Math.min(best, table[j][c]);
    }
    return (int) best;                                //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

int smoothestSound(const vector<int>& sound, int k) {
  int n = sound.size();                               //@ begin
  vector<vector<long long>> table(n);                 //@ begin
  for (int j = 0; j < n; j++) {
    for (int c = 0; c <= min(j, k); c++) {
      long long low = c == j ? 0 : LLONG_MAX;         //@ first
      for (int d = 1; d <= c + 1 && c < j; d++) {
        long long step = (llabs((long long)sound[j] - sound[j - d]) + d - 1) / d;   //@ from
        low = min(low, max(step, table[j - d][c - d + 1]));                         //@ from
      }
      table[j].push_back(low);                        //@ first from
    }
  }
  long long best = LLONG_MAX;
  for (int j = 0; j < n; j++) {
    for (int c = 0; c <= min(j, k - (n - 1 - j)); c++) best = min(best, table[j][c]);
  }
  return best;                                        //@ done
}
`,
      },
    },
    {
      id: 'compare-all-pairs',
      name: 'Guess the jump and keep as many as possible',
      time: 'O(n² · log m)', space: 'O(n)',
      cost: 'm is the largest jump of the list, up to 2 billion, so there are about 31 guesses. Each compares all pairs of numbers, and for 20,000 numbers that is 200 million pairs.',
      idea: [
        'Guess the largest jump that is allowed. Now the count of replacements does not have to be carried along: keep as many numbers as possible and see whether the rest is at most `k`.',
        'Two numbers can follow each other in the list of those that stay if their difference is at most the guess times their distance. For each number look for the longest chain before it that it fits, and add 1.',
        'If enough numbers stay, try a smaller guess, otherwise a larger one. The largest jump of the list itself always works.',
      ],
      right: 'Between two numbers that fit, the replaced ones climb in steps of at most the guess. If they do not fit, no numbers in between can help. So a list with this largest jump exists exactly when the longest chain leaves out at most `k` numbers. A larger guess allows all the old chains, so halving finds the smallest one.',
      use: 'For up to a few thousand numbers. It also works when the numbers that stay have different weights.',
      views: { guess: { type: 'line', label: 'guess: the largest jump allowed' }, sound: { type: 'grid', label: 'the longest chain that ends at each place', look: 'table' } },
      *steps({ sound, k }) {
        const n = sound.length, end = Math.max(0, ...jumps(sound)), show = (stay, tone = {}) => ({ rows: [sound.map(sign), range(0, n).map((j) => stay[j] ?? '')], top: range(1, n + 1), left: ['number', 'chain'], tone })
        let lo = 0, hi = end, round = 0
        yield { at: 'begin', say: `The largest jump is ${hi}. With that nothing has to be replaced, so the answer lies between 0 and ${hi}.`, vars: { lo, hi }, guess: line(end, lo, hi), sound: show([]) }
        while (lo < hi) {
          const guess = Math.floor((lo + hi) / 2), stay = [], detail = round++ < 3
          yield { at: 'guess', say: `Is a jump of ${guess} enough? At least ${n - k} of ${n} numbers have to stay.`, vars: { lo, hi, guess }, guess: line(end, lo, hi, guess), sound: show([]) }
          for (const j of range(0, n)) {
            let from = -1
            stay[j] = 1
            for (const i of range(0, j)) if (stay[i] >= stay[j] && Math.abs(sound[j] - sound[i]) <= guess * (j - i)) { stay[j] = stay[i] + 1; from = i }
            const gap = from < 0 ? 0 : Math.abs(sound[j] - sound[from])
            if (detail) yield { at: from < 0 ? 'count' : ['fits', 'count'], say: from < 0 ? `Place ${j + 1}, ${sign(sound[j])}: ${j ? 'no earlier number fits' : 'there is nothing before it'}, so its chain is 1 long.` : `Place ${j + 1}, ${sign(sound[j])}: it fits place ${from + 1}, ${gap} away with ${guess * (j - from)} allowed. The chain is ${stay[j]} long.`, vars: { guess }, sound: show(stay, { now: [[0, j], [1, j]], ...(from < 0 ? {} : { pair: [[0, from], [1, from]] }) }) }
          }
          const most = Math.max(...stay), yes = most >= n - k
          if (yes) hi = guess; else lo = guess + 1
          yield { at: yes ? 'yes' : 'no', say: `${most} can stay, ${n - k} are needed. ${yes ? `So ${guess} is enough.` : `So ${guess} is too small.`}`, vars: { lo, hi, guess }, guess: line(end, lo, hi), sound: show(stay, { [yes ? 'good' : 'bad']: [[1, stay.indexOf(most)]] }) }
        }
        yield { at: 'done', say: `Only ${lo} is left. That is the smallest possible largest jump.`, vars: { lo, hi }, guess: line(end, lo, hi, lo, 'good') }
        return lo
      },
      code: {
        python: `
def smoothest_sound(sound, k):
    lo, hi = 0, 0                                     #@ begin
    for a, b in zip(sound, sound[1:]):
        hi = max(hi, abs(b - a))
    while lo < hi:
        guess = (lo + hi) // 2
        if longest_chain(sound, guess) >= len(sound) - k:   #@ guess
            hi = guess                                #@ yes
        else:
            lo = guess + 1                            #@ no
    return lo                                         #@ done

def longest_chain(sound, guess):
    chain = []
    for j, number in enumerate(sound):
        longest = 1
        for i in range(j):
            if chain[i] >= longest and abs(number - sound[i]) <= guess * (j - i):
                longest = chain[i] + 1                #@ fits
        chain.append(longest)                         #@ count
    return max(chain)
`,
        js: `
function smoothestSound(sound, k) {
  let lo = 0, hi = 0;                                 //@ begin
  for (let i = 1; i < sound.length; i++) {
    hi = Math.max(hi, Math.abs(sound[i] - sound[i - 1]));
  }
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);          //@ guess
    if (longestChain(sound, guess) >= sound.length - k) hi = guess;   //@ yes
    else lo = guess + 1;                              //@ no
  }
  return lo;                                          //@ done
}

function longestChain(sound, guess) {
  const chain = [];
  let most = 0;
  for (let j = 0; j < sound.length; j++) {
    let longest = 1;
    for (let i = 0; i < j; i++) {
      const fits = Math.abs(sound[j] - sound[i]) <= guess * (j - i);
      if (fits && chain[i] >= longest) longest = chain[i] + 1;   //@ fits
    }
    chain.push(longest);                              //@ count
    most = Math.max(most, longest);
  }
  return most;
}
`,
        java: `
class Solution {
  static int smoothestSound(int[] sound, int k) {
    long lo = 0, hi = 0;                              //@ begin
    for (int i = 1; i < sound.length; i++) {
      hi = Math.max(hi, Math.abs((long) sound[i] - sound[i - 1]));
    }
    while (lo < hi) {
      long guess = (lo + hi) / 2;                     //@ guess
      if (longestChain(sound, guess) >= sound.length - k) hi = guess;   //@ yes
      else lo = guess + 1;                            //@ no
    }
    return (int) lo;                                  //@ done
  }

  static int longestChain(int[] sound, long guess) {
    int[] chain = new int[sound.length];
    int most = 0;
    for (int j = 0; j < sound.length; j++) {
      int longest = 1;
      for (int i = 0; i < j; i++) {
        boolean fits = Math.abs((long) sound[j] - sound[i]) <= guess * (j - i);
        if (fits && chain[i] >= longest) longest = chain[i] + 1;   //@ fits
      }
      chain[j] = longest;                             //@ count
      most = Math.max(most, longest);
    }
    return most;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int longestChain(const vector<int>& sound, long long guess) {
  int n = sound.size(), most = 0;
  vector<int> chain(n);
  for (int j = 0; j < n; j++) {
    int longest = 1;
    for (int i = 0; i < j; i++) {
      bool fits = llabs((long long)sound[j] - sound[i]) <= guess * (j - i);
      if (fits && chain[i] >= longest) longest = chain[i] + 1;   //@ fits
    }
    chain[j] = longest;                               //@ count
    most = max(most, longest);
  }
  return most;
}

int smoothestSound(const vector<int>& sound, int k) {
  long long lo = 0, hi = 0;                           //@ begin
  int n = sound.size();
  for (int i = 1; i < n; i++) hi = max(hi, llabs((long long)sound[i] - sound[i - 1]));
  while (lo < hi) {
    long long guess = (lo + hi) / 2;                  //@ guess
    if (longestChain(sound, guess) >= n - k) hi = guess;   //@ yes
    else lo = guess + 1;                              //@ no
  }
  return lo;                                          //@ done
}
`,
      },
    },
    {
      id: 'sort-by-one-bound',
      name: 'Make two bounds of it and sort by the first',
      time: 'O(n · log n · log m)', space: 'O(n)',
      cost: 'For each of about 31 guesses the numbers are sorted once, and each of them is then placed by halving. For 20,000 numbers that is about 20 million steps in all.',
      idea: [
        'The difference of two numbers may be at most the guess times their distance. Upwards and downwards these are two conditions. Write for every number `minus` = guess · place − number and `plus` = guess · place + number. Then a later number fits an earlier one exactly when neither its `minus` nor its `plus` is smaller.',
        'Sort by `minus`, and in case of a tie by place. The first condition now holds for everything further right. What is left is the longest list in which `plus` never falls.',
        'For that keep the smallest last `plus` for every length, and place each new one by halving: behind all that are not larger. If it comes to the end, the chain has grown by one.',
      ],
      right: 'If neither `minus` nor `plus` falls from one number to the other, their sum does not fall either, and that is twice the guess times the place. So the places are in order too, without looking at them. For equal numbers and a guess of 0 any order is right. The list of smallest ends always rises, so halving finds the right place, and its length is the longest chain.',
      use: 'Whenever something has to fit in two directions at once, like boxes inside boxes or stops on a road that must be reached in time. Turning the plane by 45 degrees makes two sorted orders out of one absolute value.',
      views: { guess: { type: 'line', label: 'guess: the largest jump allowed' }, bounds: { type: 'grid', label: 'the numbers, sorted by minus', look: 'table' }, ends: { type: 'row', label: 'ends: the smallest last plus for each length' } },
      *steps({ sound, k }) {
        const n = sound.length, end = Math.max(0, ...jumps(sound))
        const show = (order, guess, tone = {}) => ({ rows: [order.map((i) => sign(sound[i])), ...(guess === undefined ? [order.map(() => ''), order.map(() => '')] : [order.map((i) => sign(guess * i - sound[i])), order.map((i) => sign(guess * i + sound[i]))])], top: order.map((i) => i + 1), left: ['number', 'minus', 'plus'], tone })
        let lo = 0, hi = end, round = 0
        yield { at: 'begin', say: `The largest jump is ${hi}. With that nothing has to be replaced, so the answer lies between 0 and ${hi}.`, vars: { lo, hi }, guess: line(end, lo, hi), bounds: show(range(0, n)), ends: { cells: [] } }
        while (lo < hi) {
          const guess = Math.floor((lo + hi) / 2), ends = [], detail = round++ < 3, order = range(0, n).sort((i, j) => guess * i - sound[i] - guess * j + sound[j] || i - j)
          yield { at: ['guess', 'sort'], say: `Is a jump of ${guess} enough? Work out both bounds with it and sort by minus. ${n - k} of ${n} numbers have to stay.`, vars: { lo, hi, guess }, guess: line(end, lo, hi, guess), bounds: show(order, guess), ends: { cells: [] } }
          for (const [c, i] of order.entries()) {
            const plus = guess * i + sound[i], found = ends.findIndex((x) => x > plus), at = found < 0 ? ends.length : found, old = ends[at]
            ends[at] = plus
            if (detail) yield { at: ['place', old === undefined ? 'longer' : 'better'], say: `Place ${i + 1} has the plus ${sign(plus)}. ${old === undefined ? (at ? `Nothing is larger, so it goes to the end: ${at + 1} can stay.` : 'It is the first one: 1 can stay.') : `It takes the place of the ${sign(old)}, because a smaller end is better.`}`, vars: { guess }, bounds: show(order, guess, { gone: [0, 1, 2].flatMap((r) => row(r, range(0, c))), now: [[0, c], [2, c]] }), ends: { cells: ends.map(sign), tone: { [old === undefined ? 'good' : 'now']: [at] } } }
          }
          const yes = ends.length >= n - k
          if (yes) hi = guess; else lo = guess + 1
          yield { at: yes ? 'yes' : 'no', say: `${ends.length} can stay, ${n - k} are needed. ${yes ? `So ${guess} is enough.` : `So ${guess} is too small.`}`, vars: { lo, hi, guess }, guess: line(end, lo, hi), bounds: show(order, guess), ends: { cells: ends.map(sign), tone: { [yes ? 'good' : 'bad']: range(0, ends.length) } } }
        }
        yield { at: 'done', say: `Only ${lo} is left. That is the smallest possible largest jump.`, vars: { lo, hi }, guess: line(end, lo, hi, lo, 'good') }
        return lo
      },
      code: {
        python: `
from bisect import bisect_right

def smoothest_sound(sound, k):
    lo, hi = 0, 0                                     #@ begin
    for a, b in zip(sound, sound[1:]):
        hi = max(hi, abs(b - a))
    while lo < hi:
        guess = (lo + hi) // 2
        if longest_chain(sound, guess) >= len(sound) - k:   #@ guess
            hi = guess                                #@ yes
        else:
            lo = guess + 1                            #@ no
    return lo                                         #@ done

def longest_chain(sound, guess):
    minus = [guess * i - number for i, number in enumerate(sound)]
    ends = []
    for i in sorted(range(len(sound)), key=minus.__getitem__):   #@ sort
        plus = guess * i + sound[i]
        at = bisect_right(ends, plus)                 #@ place
        if at == len(ends):
            ends.append(plus)                         #@ longer
        else:
            ends[at] = plus                           #@ better
    return len(ends)
`,
        js: `
function smoothestSound(sound, k) {
  let lo = 0, hi = 0;                                 //@ begin
  for (let i = 1; i < sound.length; i++) {
    hi = Math.max(hi, Math.abs(sound[i] - sound[i - 1]));
  }
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);          //@ guess
    if (longestChain(sound, guess) >= sound.length - k) hi = guess;   //@ yes
    else lo = guess + 1;                              //@ no
  }
  return lo;                                          //@ done
}

function longestChain(sound, guess) {
  const minus = sound.map((number, i) => guess * i - number), ends = [];
  const order = sound.map((_, i) => i).sort((i, j) => minus[i] - minus[j] || i - j);   //@ sort
  for (const i of order) {
    const plus = guess * i + sound[i];
    let from = 0, to = ends.length;
    while (from < to) {
      const middle = (from + to) >> 1;
      if (ends[middle] <= plus) from = middle + 1;
      else to = middle;
    }
    ends[from] = plus;                                //@ place longer better
  }
  return ends.length;
}
`,
        java: `
import java.util.Arrays;
import java.util.Comparator;

class Solution {
  static int smoothestSound(int[] sound, int k) {
    long lo = 0, hi = 0;                              //@ begin
    for (int i = 1; i < sound.length; i++) {
      hi = Math.max(hi, Math.abs((long) sound[i] - sound[i - 1]));
    }
    while (lo < hi) {
      long guess = (lo + hi) / 2;                     //@ guess
      if (longestChain(sound, guess) >= sound.length - k) hi = guess;   //@ yes
      else lo = guess + 1;                            //@ no
    }
    return (int) lo;                                  //@ done
  }

  static int longestChain(int[] sound, long guess) {
    Integer[] order = new Integer[sound.length];
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, Comparator.comparingLong(i -> guess * i - sound[i]));   //@ sort
    long[] ends = new long[sound.length];
    int length = 0;
    for (int i : order) {
      long plus = guess * i + sound[i];
      int from = 0, to = length;
      while (from < to) {
        int middle = (from + to) / 2;
        if (ends[middle] <= plus) from = middle + 1;
        else to = middle;
      }
      ends[from] = plus;                              //@ place longer better
      length = Math.max(length, from + 1);
    }
    return length;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <utility>
#include <vector>
using namespace std;

int longestChain(const vector<int>& sound, long long guess) {
  vector<pair<long long, long long>> bounds;
  for (long long i = 0; i < (long long)sound.size(); i++) {
    bounds.push_back({guess * i - sound[i], guess * i + sound[i]});
  }
  sort(bounds.begin(), bounds.end());                 //@ sort
  vector<long long> ends;
  for (auto [minus, plus] : bounds) {
    auto at = upper_bound(ends.begin(), ends.end(), plus);   //@ place
    if (at == ends.end()) ends.push_back(plus);       //@ longer
    else *at = plus;                                  //@ better
  }
  return ends.size();
}

int smoothestSound(const vector<int>& sound, int k) {
  long long lo = 0, hi = 0;                           //@ begin
  int n = sound.size();
  for (int i = 1; i < n; i++) hi = max(hi, llabs((long long)sound[i] - sound[i - 1]));
  while (lo < hi) {
    long long guess = (lo + hi) / 2;                  //@ guess
    if (longestChain(sound, guess) >= n - k) hi = guess;   //@ yes
    else lo = guess + 1;                              //@ no
  }
  return lo;                                          //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Repairs the worst jump first',
      js: `
function smoothestSound(sound, k) {
  const list = [...sound], n = list.length;
  const jump = (i) => Math.abs(list[i] - list[i - 1]);
  for (let round = 0; round < k && n > 1; round++) {
    let worst = 1;
    for (let i = 2; i < n; i++) if (jump(i) > jump(worst)) worst = i;
    list[worst] = worst + 1 < n ? Math.floor((list[worst - 1] + list[worst + 1]) / 2) : list[worst - 1];
  }
  let largest = 0;
  for (let i = 1; i < n; i++) largest = Math.max(largest, jump(i));
  return largest;
}
`,
    },
    {
      name: 'Keeps the first and the last number',
      js: `
function smoothestSound(sound, k) {
  let lo = 0, hi = 0;
  for (let i = 1; i < sound.length; i++) hi = Math.max(hi, Math.abs(sound[i] - sound[i - 1]));
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);
    if (longestChain(sound, guess, k) >= sound.length - k) hi = guess;
    else lo = guess + 1;
  }
  return lo;
}

function longestChain(sound, guess) {
  const last = sound.length - 1, ends = [];
  const fits = (i, j) => Math.abs(sound[i] - sound[j]) <= guess * Math.abs(i - j);
  if (!fits(0, last)) return 0;
  const order = sound.map((_, i) => i).filter((i) => fits(0, i) && fits(i, last));
  order.sort((i, j) => guess * i - sound[i] - guess * j + sound[j] || i - j);
  for (const i of order) {
    const plus = guess * i + sound[i];
    let from = 0, to = ends.length;
    while (from < to) {
      const middle = (from + to) >> 1;
      if (ends[middle] <= plus) from = middle + 1;
      else to = middle;
    }
    ends[from] = plus;
  }
  return ends.length;
}
`,
    },
    {
      name: 'Wants the bounds to grow',
      js: `
function smoothestSound(sound, k) {
  let lo = 0, hi = 0;
  for (let i = 1; i < sound.length; i++) hi = Math.max(hi, Math.abs(sound[i] - sound[i - 1]));
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);
    if (longestChain(sound, guess, k) >= sound.length - k) hi = guess;
    else lo = guess + 1;
  }
  return lo;
}

function longestChain(sound, guess) {
  const minus = sound.map((number, i) => guess * i - number), ends = [];
  const order = sound.map((_, i) => i).sort((i, j) => minus[i] - minus[j] || i - j);
  for (const i of order) {
    const plus = guess * i + sound[i];
    let from = 0, to = ends.length;
    while (from < to) {
      const middle = (from + to) >> 1;
      if (ends[middle] < plus) from = middle + 1;
      else to = middle;
    }
    ends[from] = plus;
  }
  return ends.length;
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function smoothestSound(sound, k) {
  let lo = 0, hi = 0;
  for (let i = 1; i < sound.length; i++) hi = Math.max(hi, Math.abs(sound[i] - sound[i - 1]));
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);
    if (longestChain(sound, guess, k) >= sound.length - k) hi = guess;
    else lo = guess + 1;
  }
  return lo;
}

function longestChain(sound, guess) {
  const minus = sound.map((number, i) => (Math.imul(guess, i) - number) | 0), ends = [];
  const order = sound.map((_, i) => i).sort((i, j) => minus[i] - minus[j] || i - j);
  for (const i of order) {
    const plus = (Math.imul(guess, i) + sound[i]) | 0;
    let from = 0, to = ends.length;
    while (from < to) {
      const middle = (from + to) >> 1;
      if (ends[middle] <= plus) from = middle + 1;
      else to = middle;
    }
    ends[from] = plus;
  }
  return ends.length;
}
`,
    },
    {
      name: 'Forgets the distance in the list',
      js: `
function smoothestSound(sound, k) {
  let lo = 0, hi = 0;
  for (let i = 1; i < sound.length; i++) hi = Math.max(hi, Math.abs(sound[i] - sound[i - 1]));
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);
    if (longestChain(sound, guess, k) >= sound.length - k) hi = guess;
    else lo = guess + 1;
  }
  return lo;
}

function longestChain(sound, guess) {
  const chain = [];
  let most = 0;
  for (let j = 0; j < sound.length; j++) {
    let longest = 1;
    for (let i = 0; i < j; i++) {
      if (Math.abs(sound[j] - sound[i]) <= guess && chain[i] >= longest) longest = chain[i] + 1;
    }
    chain.push(longest);
    most = Math.max(most, longest);
  }
  return most;
}
`,
    },
    {
      name: 'Rounds the step down',
      js: `
function smoothestSound(sound, k) {
  let lo = 0, hi = 0;
  for (let i = 1; i < sound.length; i++) hi = Math.max(hi, Math.abs(sound[i] - sound[i - 1]));
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);
    if (longestChain(sound, guess, k) >= sound.length - k) hi = guess;
    else lo = guess + 1;
  }
  return lo;
}

function longestChain(sound, guess) {
  const chain = [];
  let most = 0;
  for (let j = 0; j < sound.length; j++) {
    let longest = 1;
    for (let i = 0; i < j; i++) {
      if (Math.floor(Math.abs(sound[j] - sound[i]) / (j - i)) <= guess && chain[i] >= longest) longest = chain[i] + 1;
    }
    chain.push(longest);
    most = Math.max(most, longest);
  }
  return most;
}
`,
    },
    {
      name: 'Looks only ten numbers back',
      js: `
function smoothestSound(sound, k) {
  let lo = 0, hi = 0;
  for (let i = 1; i < sound.length; i++) hi = Math.max(hi, Math.abs(sound[i] - sound[i - 1]));
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);
    if (longestChain(sound, guess, k) >= sound.length - k) hi = guess;
    else lo = guess + 1;
  }
  return lo;
}

function longestChain(sound, guess) {
  const chain = [];
  let most = 0;
  for (let j = 0; j < sound.length; j++) {
    let longest = 1;
    for (let i = Math.max(0, j - 10); i < j; i++) {
      const fits = Math.abs(sound[j] - sound[i]) <= guess * (j - i);
      if (fits && chain[i] >= longest) longest = chain[i] + 1;
    }
    chain.push(longest);
    most = Math.max(most, longest);
  }
  return most;
}
`,
    },
    {
      name: 'Keeps the next number that fits',
      js: `
function smoothestSound(sound, k) {
  let lo = 0, hi = 0;
  for (let i = 1; i < sound.length; i++) hi = Math.max(hi, Math.abs(sound[i] - sound[i - 1]));
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);
    if (longestChain(sound, guess, k) >= sound.length - k) hi = guess;
    else lo = guess + 1;
  }
  return lo;
}

function longestChain(sound, guess, k) {
  let most = 0;
  for (let start = 0; start <= k && start < sound.length; start++) {
    let last = start, count = 1;
    for (let i = start + 1; i < sound.length; i++) {
      if (Math.abs(sound[i] - sound[last]) <= guess * (i - last)) { count++; last = i; }
    }
    most = Math.max(most, count);
  }
  return most;
}
`,
    },
  ],
  mistakes: [
    { title: 'Mending the worst jump again and again', text: 'The worst place is repaired first, then the next one. But one number in a wrong place makes two jumps, and a slope over many numbers cannot be mended in one place.', wrong: 'Repairs the worst jump first', shows: { sound: [14, 2, 4, 6, 8, 10, -3], k: 2 } },
    { title: 'Taking the next number that fits', text: 'Going from left to right and keeping what fits sounds thrifty. But a number that fits can lead away from all others. So leaving it out has to be a choice as well.', wrong: 'Keeps the next number that fits', shows: { sound: [2, -9, -8, 5, 7], k: 2 } },
    { title: 'Comparing across a gap as if there was none', text: 'If two numbers between are replaced, there are three steps to climb. So three times the guess is allowed and not once.', wrong: 'Forgets the distance in the list', shows: { sound: [1, 17, -8, 7, 9], k: 2 } },
    { title: 'Holding on to both ends', text: 'Mostly the numbers between two others are replaced, and then it is overlooked that the first or the last one may go as well. These are even the best ones to replace, since they have only one neighbour.', wrong: 'Keeps the first and the last number', shows: { sound: [25, 7, 12, -4, 0], k: 2 } },
    { title: 'Searching with the wrong side of a tie', text: 'The list of ends may hold equal values, because two numbers may differ by exactly the guess. A new one belongs behind its equals. A search that stops in front of them throws one away.', wrong: 'Wants the bounds to grow', shows: { sound: [19, 16, 13, 10, 28], k: 1 } },
  ],
  questions: [
    { q: 'What do I write in place of the replaced numbers?', a: 'Take two numbers that stay, and divide the way between them into even steps. Round every value down. Because the guess is a whole number, no step gets larger than the guess by that.' },
    { q: 'Can I halve over the jumps of the list only?', a: 'No, the answer need not be one of them. From 2 to 9 in three steps gives 3, and no two neighbours have to differ by 3. So every whole number from 0 to the largest jump is possible.' },
    { q: 'What about two numbers with the same minus?', a: 'Then the one further right is larger by exactly the guess per place, so its plus is larger too. They fit, and with the smaller place first they also come in the right order.' },
    { q: 'How do I find out which numbers stay?', a: 'When a number is placed, note which one stands at the end one length shorter at that moment. At the last guess that was enough, walk back along these notes from the longest chain. What is not met gets replaced.' },
    { q: 'Could the sorting be saved?', a: 'The numbers could be taken from left to right, and a tree could be asked for the best chain among all with a small enough minus and plus. But then both conditions have to be asked for at once, and the tree gets large. Sorting makes one of them disappear.' },
  ],
  related: ['gentlest-change-that-makes-a-list-rise', 'longest-increasing-subsequence', 'last-value-after-rounds-of-middle-values', 'spread-k-points-on-the-edge-of-a-square'],
}
