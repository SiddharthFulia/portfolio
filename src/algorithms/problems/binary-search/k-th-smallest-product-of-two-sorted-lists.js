const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const nth = (k) => `${k}${k % 10 === 1 && k % 100 !== 11 ? 'st' : k % 10 === 2 && k % 100 !== 12 ? 'nd' : k % 10 === 3 && k % 100 !== 13 ? 'rd' : 'th'}`
const text = (x) => `${x}`.replace('-', '−')
const rising = (list) => [...list].sort((a, b) => a - b)
const score = (x, y) => x * y || 0
const scoresOf = (red, blue) => red.map((x) => blue.map((y) => score(x, y)))
const table = (red, blue) => ({ rows: scoresOf(red, blue).map((row) => row.map(text)), left: red.map(text), top: blue.map(text) })
const cells = (red, blue, fits) => red.flatMap((x, r) => blue.flatMap((y, c) => (fits(x, y, r, c) ? [[r, c]] : [])))
// A long list in lines of eight, with room for `all` entries
const lines = (list, all) => range(0, Math.ceil(all / 8)).map((r) => range(0, 8).map((c) => (list[8 * r + c] === undefined ? '' : text(list[8 * r + c]))))
const at = (i) => [Math.floor(i / 8), i % 8]
const pairs = (n) => (n === 1 ? '1 pair' : `${n} pairs`)

export default {
  rank: 8008,
  title: 'K-th smallest product of two sorted lists',
  known: ['binary search on the answer', 'staircase search'],
  also: ['kth smallest product of two sorted arrays', 'k-th smallest pair product', 'selection among pairwise products'],
  level: 'hard',
  sections: ['two-pointers', 'sorting'],
  parts: { 'binary-search': 'k-th-of-many' },
  tags: ['binary search', 'two pointers', 'counting'],
  topics: ['searching', 'sorting'],
  about: 'Every number of one list is multiplied by every number of another, signs included. Find the k-th smallest product.',

  task: [
    'For a card game there are red cards and blue cards, and on each one stands a whole number that may be negative. `red` and `blue` hold these numbers, each list sorted from small to large.',
    'Every red card is laid beside every blue card once. The score of such a pair is the product of the two numbers. All scores are written down from the smallest to the largest, and equal ones as often as they occur.',
    'Return the score in place `k`. The smallest one has k = 1.',
  ],
  call: {
    name: 'kthScore',
    takes: {
      red: { type: 'int[]', label: 'Red cards, sorted', min: -100000, max: 100000, least: 1, upTo: 50000, most: 5 },
      blue: { type: 'int[]', label: 'Blue cards, sorted', min: -100000, max: 100000, least: 1, upTo: 50000, most: 5 },
      k: { type: 'long', label: 'Which score, k', min: 1, max: 2500000000, most: 25 },
    },
    gives: 'long',
    valid({ red, blue, k }) {
      for (const [name, list] of [['Red', red], ['Blue', blue]]) if (list.some((x, i) => i && list[i - 1] > x)) return `${name} cards: they have to be sorted from small to large.`
      if (k > red.length * blue.length) return `Which score: there are only ${(red.length * blue.length).toLocaleString('en-US')} pairs.`
    },
  },
  examples: [
    { in: { red: [-3, -1, 2, 4], blue: [-2, 0, 3, 5], k: 12 }, out: 6, why: 'The 16 scores are −15, −9, −8, −5, −4, −3, four times 0, then 2, 6, 6, 10, 12 and 20. Number 12 is the first 6.' },
    { in: { red: [-3, -1, 2, 4], blue: [-2, 0, 3, 5], k: 3 }, out: -8, why: 'The same cards. Smaller than −8 are only −15 and −9.' },
    { in: { red: [-5, -3], blue: [-4, -1], k: 1 }, out: 3, why: 'Two negative numbers make a positive score: 20, 5, 12 and 3. The smallest comes from the two cards nearest to 0.' },
  ],
  limits: [
    { is: '1 to 50,000 cards of each colour', so: 'Up to 2.5 billion scores. They cannot be written down, and not even counted one by one.' },
    { is: 'Numbers from -100,000 to 100,000', so: 'A score can be as large as 10 billion, with either sign. That does not fit into 32 bits.' },
    { is: 'k from 1 to 2,500,000,000, never more than there are pairs', so: 'Taking out the smallest score k times is hopeless as well.' },
  ],
  hints: [
    'Turn the question around. Somebody claims that the answer is at most 50. What would you count to check that?',
    'If all numbers were positive, the scores would rise along each row and each column of a table. Then one walk like down a staircase counts all that are at most x. What do the signs change?',
    'Sort the pairs by sign first. Two of the four fields hold no score above 0, the other two none below 0. Inside one field only the sizes matter, and they rise from the middle to the corner.',
  ],
  asks: {
    views: { scores: { type: 'grid', look: 'table', label: 'red cards at the left, blue cards above' } },
    *steps({ red, blue, k }) {
      const draw = (say, tone = {}) => ({ say, vars: { k }, scores: { ...table(red, blue), tone } })
      yield draw('Four red cards and four blue cards. Each red one is laid beside each blue one, that makes 16 scores.')
      yield draw('A score is the product. −3 and 5 make −15, the smallest of all.', { now: [[0, 3]] })
      yield draw('Two negative cards make a positive score: −3 and −2 make 6.', { good: [[0, 0]] })
      yield draw('So the rows do not all rise to the right. The upper two fall, the lower two rise.', { pair: cells(red, blue, (x) => x < 0), kept: cells(red, blue, (x) => x > 0) })
      yield draw('From small to large: ten scores are 0 or less, then 2, 6, 6, 10 and so on. The 6 comes twice and counts twice.', { gone: cells(red, blue, (x, y) => x * y <= 0), now: cells(red, blue, (x, y) => x * y === 6) })
      yield draw('k = 12 asks for the 12th score: ten, then 2, then a 6. The answer is 6.', { gone: cells(red, blue, (x, y) => x * y <= 0), good: cells(red, blue, (x, y) => x * y === 6) })
    },
  },
  hidden: [
    { name: 'One card of each colour', in: { red: [-7], blue: [6], k: 1 }, breaks: 'A search that begins at 0. The only score is −42.', catches: ['Searches only from 0 upwards'] },
    { name: 'Only negative cards', in: { red: [-6, -5, -2], blue: [-4, -3], k: 2 }, breaks: 'Walking through the table as if it rose to the right. With negative cards every row and every column falls.', catches: ['Walks as if every row rises'] },
    { name: 'Red cards that are all 0', in: { red: [0, 0], blue: [-3, 0, 9], k: 4 }, breaks: 'Dividing by the red card. All six scores are 0, whatever the blue card says.' },
    { name: 'The same score many times', in: { red: [1, 1, 2], blue: [1, 2, 2], k: 6 }, breaks: 'Counting each score once. 1, 2 and 4 are only three different ones, but there are nine pairs.', catches: ['Counts equal scores only once'] },
    { name: 'The smallest of all', in: { red: [-4, -1, 3], blue: [-5, 2, 6], k: 1 }, breaks: 'Looking at the smallest cards only. −4 and −5 make 20, and −24 comes from −4 and 6.', catches: ['Searches only from 0 upwards', 'Counts the negative scores from the wrong end'] },
    { name: 'The second from below', in: { red: [-4, -1, 3], blue: [-5, 2, 6], k: 2 }, breaks: 'Counting the negative scores by their size. The largest size is the smallest score, so the count runs backwards.', catches: ['Counts the negative scores from the wrong end'] },
    { name: 'Quotients that do not come out even', in: { red: [-3, 2, 3], blue: [-3, 1, 2], k: 3 }, breaks: 'Dividing a negative score by a card and cutting off the decimals. That rounds up where it has to round down.', catches: ['Cuts off the decimals of negative quotients'] },
    { name: 'Cards at both ends', in: { red: [-100000, 100000], blue: [-100000, 99999], k: 4 }, breaks: 'Middles or products in 32 bits. The answer is 10 billion, about five times as much as fits in there.', catches: ['Halves with a shift of 32 bits'] },
    { name: 'A score far below 0', in: { red: [-100000, 3], blue: [-2, 100000], k: 1 }, breaks: 'A first value for `lo` of −2 billion, as the smallest number of 32 bits. The answer is −10 billion.', catches: ['Halves with a shift of 32 bits'] },
    { name: 'Nothing but large cards', in: { red: [50000, 60000, 70000], blue: [70000, 80000], k: 3 }, breaks: 'Products in 32 bits. All six scores are larger than 3 billion, and the third of them is 4.2 billion.', catches: ['Halves with a shift of 32 bits'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Writing down the scores. There are 2.5 billion of them, which would fill 20 gigabytes.', catches: ['all-scores'] },
    { name: 'Largest size, just below 0', size: 50000, make: (r, n) => { const own = () => rising(r.ints(n, -100000, 100000).map((x) => x || 1)), red = own(), blue = own(), [a, b] = [red, blue].map((l) => l.filter((x) => x < 0).length); return { red, blue, k: Math.max(1, a * (n - b) + b * (n - a) - r.int(2 * n, 3 * n)) } }, breaks: 'Mixing up the two sides of 0. The score is small and negative, and billions of pairs stand on both sides of it.', catches: ['all-scores'] },
    { name: 'Largest size, the very last score', size: 50000, make: 'worst', want: ({ red, blue }) => Math.max(red[0] * blue[0], red.at(-1) * blue.at(-1)), breaks: 'Taking out one score after the other. k is the full 2.5 billion here.', catches: ['all-scores'] },
    { name: 'Largest size, all cards alike', size: 50000, make: (r, n) => ({ red: Array(n).fill(-100000), blue: Array(n).fill(100000), k: r.int(1, n * n) }), want: () => -10000000000, breaks: 'A count that stops at the first equal score. All 2.5 billion scores are the same, the lowest that is possible.', catches: ['all-scores', 'Searches only from 0 upwards'] },
  ],
  random(r, n) {
    if (!n || n <= 8) {
      const wide = r.pick([2, 4, 7]), red = rising(r.ints(n ?? r.int(1, 5), -wide, wide)), blue = rising(r.ints(n ?? r.int(1, 5), -wide, wide))
      return { red, blue, k: r.int(1, red.length * blue.length) }
    }
    return { red: rising(r.ints(n, -100000, 100000)), blue: rising(r.ints(n, -100000, 100000)), k: r.int(1, n * n) }
  },
  worst(n) {
    const list = range(0, n).map((i) => Math.round((i * 200000) / Math.max(1, n - 1)) - 100000)
    return { red: list, blue: [...list], k: n * n }
  },

  approaches: [
    {
      id: 'all-scores',
      name: 'Write down all scores and sort them',
      time: 'O(n · m · log(n · m))', space: 'O(n · m)',
      cost: 'n red and m blue cards make n · m scores. For 1,000 of each that is a million, for 50,000 of each 2.5 billion, and they have to be kept before they can be sorted.',
      idea: ['Lay every red card beside every blue one and write down the product. Sort this long list. The score you look for stands in place k − 1, because places are counted from 0.'],
      right: 'Every pair is written down exactly once, so the sorted list is the list of the task itself, with equal scores as often as they occur. Nothing has to be argued about signs, because the numbers are compared as they are.',
      use: 'For up to about a thousand cards of each colour, and to check the quicker ways against.',
      views: { scores: { type: 'grid', look: 'table', label: 'red cards at the left, blue cards above' }, list: { type: 'grid', label: 'all scores, in lines of eight' } },
      *steps({ red, blue, k }) {
        const all = red.length * blue.length, list = []
        const draw = (name, say, tone, listTone = {}) => ({ at: name, say, vars: { k }, scores: { ...table(red, blue), tone }, list: { rows: lines(list, all), tone: listTone } })
        yield draw('begin', `${red.length} red and ${blue.length} blue cards make ${pairs(all)}. Leave room for all of their scores.`, {})
        for (const [r, x] of red.entries()) {
          const from = list.length
          for (const y of blue) list.push(score(x, y))
          yield draw('collect', `The red ${text(x)} beside ${blue.length === 1 ? 'the blue card' : `all ${blue.length} blue cards`}: ${list.slice(from).map(text).join(', ')}.`, { gone: cells(red, blue, (_, __, i) => i < r), now: cells(red, blue, (_, __, i) => i === r) }, { now: range(from, list.length).map(at) })
        }
        list.sort((a, b) => a - b)
        yield draw('sort', 'All scores are written down. Sort them, the smallest first.', {}, { kept: range(0, all).map(at) })
        yield draw('done', `Number ${k} stands in place ${k - 1}. The score is ${text(list[k - 1])}.`, {}, { kept: range(0, k - 1).map(at), good: [at(k - 1)] })
        return list[k - 1]
      },
      code: {
        python: `
def kth_score(red, blue, k):
    scores = []                      #@ begin
    for x in red:
        for y in blue:
            scores.append(x * y)     #@ collect
    scores.sort()                    #@ sort
    return scores[k - 1]             #@ done
`,
        js: `
function kthScore(red, blue, k) {
  const scores = [];                 //@ begin
  for (const x of red) {
    for (const y of blue) {
      scores.push(x * y);            //@ collect
    }
  }
  scores.sort((a, b) => a - b);      //@ sort
  return scores[k - 1];              //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static long kthScore(int[] red, int[] blue, long k) {
    long[] scores = new long[red.length * blue.length];   //@ begin
    int at = 0;
    for (int x : red) {
      for (int y : blue) {
        scores[at++] = (long) x * y;                      //@ collect
      }
    }
    Arrays.sort(scores);                                  //@ sort
    return scores[(int) k - 1];                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long kthScore(const vector<int>& red, const vector<int>& blue, long long k) {
  vector<long long> scores;                 //@ begin
  for (long long x : red) {
    for (int y : blue) {
      scores.push_back(x * y);              //@ collect
    }
  }
  sort(scores.begin(), scores.end());       //@ sort
  return scores[k - 1];                     //@ done
}
`,
      },
    },
    {
      id: 'guess-and-halve',
      name: 'Guess the score and halve in each row',
      time: 'O(n · log m · log V)', space: 'O(1)',
      cost: 'V is the range of possible scores, 20 billion at most, so 35 guesses are enough. Each one halves in n rows, 16 looks for 50,000 blue cards. That makes 28 million looks.',
      idea: [
        'Do not look for the pair, guess the score. Count how many scores are at most `guess`. If there are at least k, the answer is not larger. If there are fewer, it is larger. Halve the range of guesses until one is left.',
        'For the count, take one red card at a time. Its scores with the blue cards form a sorted row: rising when the red card is 0 or more, falling when it is negative. So one more halving finds where the scores up to `guess` end or begin.',
      ],
      right: 'A larger guess never lets in fewer scores. So there is a smallest guess that lets in at least k. One less lets in fewer than k, so there is a score of exactly this size, and it is number k. In each row the small scores stand together at one end, which is why one place per row describes them all.',
      use: 'When one of the lists is short, or when you do not want to think about the four combinations of signs. Multiplying rounds nothing. Dividing is safe only in Python, where `//` always rounds down. There the library can do the halving.',
      views: { answer: { type: 'line', label: 'the answer: above lo, up to hi' }, scores: { type: 'grid', look: 'table', label: 'red cards at the left, blue cards above' } },
      *steps({ red, blue, k }) {
        const m = blue.length, most = Math.max(Math.abs(red[0]), Math.abs(red.at(-1))) * Math.max(Math.abs(blue[0]), Math.abs(blue.at(-1)))
        let lo = -most - 1, hi = most, first = true
        const scale = { from: lo, to: hi }
        yield { at: 'begin', say: `No score is further from 0 than ${most}. So no score is at most ${text(lo)}, and all ${red.length * m} are at most ${hi}.`, vars: { k, lo, hi }, answer: { ...scale, points: [lo, hi], at: { lo, hi }, span: { open: [lo, hi] } }, scores: table(red, blue) }
        while (hi - lo > 1) {
          const guess = Math.floor((lo + hi) / 2), was = { lo, hi }, small = (x, y) => score(x, y) <= guess
          const line = { ...scale, points: [...new Set([lo, guess, hi])], at: { guess }, span: { open: [lo, hi] }, tone: { now: [guess] } }
          let count = 0
          for (const [r, x] of red.entries()) {
            const own = blue.filter((y) => small(x, y)).length
            count += own
            if (!first) continue
            const way = x > 0 ? 'rises' : x < 0 ? 'falls' : 'is 0 everywhere'
            yield { at: 'row', say: `${r ? '' : `Guess ${text(guess)}. `}The row of ${text(x)} ${way}. ${own === 0 ? `No score in it is at most ${text(guess)}` : own === m ? `${m === 1 ? 'Its score is' : `All ${m} scores are`} at most ${text(guess)}` : `Its ${x < 0 ? 'last' : 'first'} ${own === 1 ? 'score is' : `${own} are`} at most ${text(guess)}`}: ${count} so far.`, vars: { k, guess, count }, answer: line, scores: { ...table(red, blue), tone: { good: cells(red, blue, (a, b, i) => i <= r && small(a, b)), gone: cells(red, blue, (a, b, i) => i <= r && !small(a, b)) } } }
          }
          const enough = count >= k
          if (enough) hi = guess; else lo = guess
          yield { at: enough ? 'enough' : 'few', say: `${first ? '' : `Guess ${text(guess)} and count again. `}${count} ${count === 1 ? 'score is' : 'scores are'} at most ${text(guess)}. ${enough ? `That is ${k} or more, so the answer is ${text(guess)} or smaller.` : `That is fewer than ${k}, so the answer is larger.`}`, vars: { k, lo, hi, guess, count }, answer: { ...line, tone: enough ? { bad: [was.lo], good: [...new Set([guess, was.hi])] } : { bad: [...new Set([was.lo, guess])], good: [was.hi] } }, scores: { ...table(red, blue), tone: { [enough ? 'good' : 'bad']: cells(red, blue, small) } } }
          first = false
        }
        yield { at: 'done', say: `Up to ${text(lo)} there are fewer than ${k} ${k === 1 ? 'score' : 'scores'}, up to ${text(hi)} there are enough. So number ${k} is ${text(hi)}.`, vars: { k, lo, hi }, answer: { ...scale, points: [lo, hi], at: { lo, hi }, tone: { bad: [lo], good: [hi] } }, scores: { ...table(red, blue), tone: { good: cells(red, blue, (x, y) => score(x, y) === hi), kept: cells(red, blue, (x, y) => score(x, y) < hi) } } }
        return hi
      },
      code: {
        python: `
from bisect import bisect_left, bisect_right

def kth_score(red, blue, k):
    most = max(abs(red[0]), abs(red[-1])) * max(abs(blue[0]), abs(blue[-1]))
    lo, hi = -most - 1, most                     #@ begin
    while hi - lo > 1:
        guess = (lo + hi) // 2
        count = sum(small_ones(x, blue, guess) for x in red)   #@ row
        if count >= k:
            hi = guess                           #@ enough
        else:
            lo = guess                           #@ few
    return hi                                    #@ done

def small_ones(x, blue, guess):
    if x == 0:
        return len(blue) if guess >= 0 else 0
    if x > 0:
        return bisect_right(blue, guess // x)
    return len(blue) - bisect_left(blue, -(guess // -x))
`,
        js: `
function kthScore(red, blue, k) {
  const ends = (list) => Math.max(Math.abs(list[0]), Math.abs(list.at(-1)));
  const most = ends(red) * ends(blue);
  let lo = -most - 1, hi = most;                         //@ begin
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);
    let count = 0;
    for (const x of red) count += smallOnes(x, blue, guess);   //@ row
    if (count >= k) hi = guess;                          //@ enough
    else lo = guess;                                     //@ few
  }
  return hi;                                             //@ done
}

function smallOnes(x, blue, guess) {
  let lo = 0, hi = blue.length;
  if (x >= 0) {
    while (lo < hi) {
      const middle = (lo + hi) >> 1;
      if (x * blue[middle] <= guess) lo = middle + 1;
      else hi = middle;
    }
    return lo;
  }
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (x * blue[middle] <= guess) hi = middle;
    else lo = middle + 1;
  }
  return blue.length - lo;
}
`,
        java: `
class Solution {
  static long kthScore(int[] red, int[] blue, long k) {
    long most = ends(red) * ends(blue);
    long lo = -most - 1, hi = most;                      //@ begin
    while (hi - lo > 1) {
      long guess = Math.floorDiv(lo + hi, 2L);
      long count = 0;
      for (int x : red) count += smallOnes(x, blue, guess);   //@ row
      if (count >= k) hi = guess;                        //@ enough
      else lo = guess;                                   //@ few
    }
    return hi;                                           //@ done
  }

  static long ends(int[] list) {
    return Math.max(Math.abs(list[0]), Math.abs(list[list.length - 1]));
  }

  static int smallOnes(long x, int[] blue, long guess) {
    int lo = 0, hi = blue.length;
    if (x >= 0) {
      while (lo < hi) {
        int middle = (lo + hi) / 2;
        if (x * blue[middle] <= guess) lo = middle + 1;
        else hi = middle;
      }
      return lo;
    }
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (x * blue[middle] <= guess) hi = middle;
      else lo = middle + 1;
    }
    return blue.length - lo;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

long long ends(const vector<int>& list) {
  return max(abs(list.front()), abs(list.back()));
}

int smallOnes(long long x, const vector<int>& blue, long long guess) {
  int n = blue.size(), lo = 0, hi = n;
  if (x >= 0) {
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (x * blue[middle] <= guess) lo = middle + 1;
      else hi = middle;
    }
    return lo;
  }
  while (lo < hi) {
    int middle = (lo + hi) / 2;
    if (x * blue[middle] <= guess) hi = middle;
    else lo = middle + 1;
  }
  return n - lo;
}

long long kthScore(const vector<int>& red, const vector<int>& blue, long long k) {
  long long most = ends(red) * ends(blue);
  long long lo = -most - 1, hi = most;                   //@ begin
  while (hi - lo > 1) {
    long long guess = lo + (hi - lo) / 2;
    long long count = 0;
    for (int x : red) count += smallOnes(x, blue, guess);   //@ row
    if (count >= k) hi = guess;                          //@ enough
    else lo = guess;                                     //@ few
  }
  return hi;                                             //@ done
}
`,
      },
    },
    {
      id: 'four-fields',
      name: 'Settle the signs, then walk two staircases',
      time: 'O((n + m) · log V)', space: 'O(n + m)',
      cost: 'V is the largest possible size, 10 billion, so there are 34 guesses. For each of them the walks go once over both lists, 100,000 steps at most. Together 3.4 million steps instead of 2.5 billion scores.',
      idea: [
        'The signs make four fields in the table. Where the signs differ no score is above 0, where they agree none is below 0. So all scores of the first two fields come before those of the other two, and counting cards tells in which pair of fields number k lies.',
        'Inside these two fields only the size without the sign matters. The sizes rise from the middle of the table to its corners, in every row and every column. Among the negative scores the largest size is the smallest score, so count from the other end there.',
        'Now guess a size and count what is at most as large. When the red number grows, fewer blue ones fit. So the border only moves one way, like down a staircase, and one walk does a whole field.',
      ],
      right: 'Every score of a field with different signs is 0 or less, every score of the others 0 or more. So the order between the two groups is right, and a 0 may stand in either, because all zeros are alike. In one field a larger red number makes every score larger in size. A blue number that was too large for the red one before is too large now, so no step back is needed, and each row is counted in full.',
      use: 'For long lists with any signs. When all numbers are positive, a single field is left and the walk alone does the work.',
      views: { scores: { type: 'grid', look: 'table', label: 'red cards at the left, blue cards above' }, size: { type: 'line', label: 'size of the score: above lo, up to hi' } },
      *steps({ red, blue, k }) {
        const n = red.length, m = blue.length, redNeg = red.filter((x) => x < 0).length, blueNeg = blue.filter((x) => x < 0).length
        const differ = (r, c) => r < redNeg !== c < blueNeg, below = redNeg * (m - blueNeg) + (n - redNeg) * blueNeg, negative = k <= below, want = negative ? below - k + 1 : k - below
        const mine = (r, c) => differ(r, c) === negative, view = table(red, blue), most = Math.max(...red.flatMap((x, r) => blue.map((y, c) => (mine(r, c) ? Math.abs(x * y) : 0))))
        const scale = { from: -1, to: Math.max(1, most) }, idle = { ...scale }
        const fields = { pair: cells(red, blue, (_, __, r, c) => differ(r, c)), kept: cells(red, blue, (_, __, r, c) => !differ(r, c)) }
        yield { at: 'split', say: `Look at the signs first. ${redNeg} of ${n} red and ${blueNeg} of ${m} blue cards ${redNeg + blueNeg === 1 ? 'is' : 'are'} negative. That cuts the table into fields.`, vars: { k }, scores: { ...view, tone: fields }, size: idle }
        yield { at: 'below', say: `Different signs: ${redNeg} · ${m - blueNeg} + ${n - redNeg} · ${blueNeg} = ${pairs(below)}, none above 0. They come before all others.`, vars: { k, below }, scores: { ...view, tone: { now: fields.pair } }, size: idle }
        const out = cells(red, blue, (_, __, r, c) => !mine(r, c))
        yield { at: negative ? 'negative' : 'positive', say: negative ? `Number ${k} is one of these ${below}. The largest size is the smallest score, so count from the other end: ${below} − ${k} + 1 = ${want}. Look for the ${nth(want)} smallest size.` : `Number ${k} comes after ${below === 1 ? 'this 1' : `these ${below}`}. ${k} − ${below} = ${want}, so look for the ${nth(want)} smallest among the others.`, vars: { k, below, want }, scores: { ...view, tone: { gone: out } }, size: idle }
        let lo = -1, hi = most, first = true
        yield { at: 'begin', say: `From the middle to the corners the sizes only grow. The largest one here is ${most}. So lo is −1 and hi is ${most}.`, vars: { want, lo, hi }, scores: { ...view, tone: { gone: out, now: cells(red, blue, (x, y, r, c) => mine(r, c) && Math.abs(x * y) === most) } }, size: { ...scale, points: [lo, hi], at: { lo, hi }, span: { open: [lo, hi] } } }
        // Rows from the middle outwards, first those of the negative red cards
        const walks = [[range(0, redNeg).reverse(), negative ? range(blueNeg, m) : range(0, blueNeg).reverse()], [range(redNeg, n), negative ? range(0, blueNeg).reverse() : range(blueNeg, m)]]
        while (hi - lo > 1) {
          const guess = Math.floor((lo + hi) / 2), line = { ...scale, points: [...new Set([lo, guess, hi])], at: { guess }, span: { open: [lo, hi] }, tone: { now: [guess] } }
          let count = 0
          const inside = []
          for (const [rows, cols] of walks) {
            let fit = cols.length
            if (cols.length) for (const [i, r] of rows.entries()) {
              const before = fit
              while (fit > 0 && Math.abs(red[r] * blue[cols[fit - 1]]) > guess) fit--
              count += fit
              inside.push(...range(0, fit).map((j) => [r, cols[j]]))
              if (!first) continue
              const over = range(fit, before).map((j) => cols[j])
              yield { at: over.length ? ['back', 'add'] : 'add', say: `${inside.length === fit && !i ? `Guess ${guess}. ` : ''}Red ${text(red[r])}: ${over.length ? `beside ${over.map((c) => text(blue[c])).join(' and ')} it is more than ${guess}${i + 1 < rows.length ? ', and will be in the next row too' : ''}. ` : ''}${fit ? `${fit} ${fit === 1 ? 'size fits' : 'sizes fit'}, ${count} in all.` : `Nothing fits, it stays at ${count}.`}`, vars: { want, guess, count }, scores: { ...view, tone: { gone: out, good: [...inside], bad: over.map((c) => [r, c]) } }, size: line }
            }
          }
          const enough = count >= want
          if (enough) hi = guess; else lo = guess
          yield { at: enough ? 'enough' : 'few', say: `${first ? '' : `Guess ${guess} and walk again. `}${count} ${count === 1 ? 'size is' : 'sizes are'} at most ${guess}. ${enough ? `We need ${want}, so ${guess} is enough: hi = ${guess}.` : `We need ${want}, so the size is larger: lo = ${guess}.`}`, vars: { want, guess, count, lo, hi }, scores: { ...view, tone: { gone: out, [enough ? 'good' : 'bad']: [...inside] } }, size: { ...scale, points: [lo, hi], at: { lo, hi }, span: { open: [lo, hi] } } }
          first = false
        }
        const answer = negative ? 0 - hi : hi
        yield { at: 'done', say: `No size is left between ${text(lo)} and ${hi}, so it is ${hi}.${negative && hi ? ` These fields are negative: the answer is ${text(answer)}.` : ` That is the answer.`}`, vars: { want, lo, hi }, scores: { ...view, tone: { gone: out, good: cells(red, blue, (x, y, r, c) => mine(r, c) && Math.abs(x * y) === hi) } }, size: { ...scale, points: [lo, hi], at: { lo, hi }, tone: { bad: [lo], good: [hi] } } }
        return answer
      },
      code: {
        python: `
def kth_score(red, blue, k):
    red_neg, red_pos = split(red)                 #@ split
    blue_neg, blue_pos = split(blue)              #@ split
    below = len(red_neg) * len(blue_pos) + len(red_pos) * len(blue_neg)    #@ below
    if k <= below:
        fields = [(red_neg, blue_pos), (red_pos, blue_neg)]
        return -kth_size(fields, below - k + 1)   #@ negative
    fields = [(red_neg, blue_neg), (red_pos, blue_pos)]
    return kth_size(fields, k - below)            #@ positive

def split(cards):
    negative = [-x for x in cards if x < 0]
    return negative[::-1], [x for x in cards if x >= 0]

def kth_size(fields, want):
    lo = -1                                       #@ begin
    hi = max(rows[-1] * cols[-1] for rows, cols in fields if rows and cols)   #@ begin
    while hi - lo > 1:
        guess = (lo + hi) // 2
        if count_up_to(fields, guess) >= want:
            hi = guess                            #@ enough
        else:
            lo = guess                            #@ few
    return hi                                     #@ done

def count_up_to(fields, guess):
    count = 0
    for rows, cols in fields:
        fit = len(cols)
        for x in rows:
            while fit > 0 and x * cols[fit - 1] > guess:
                fit -= 1                          #@ back
            count += fit                          #@ add
    return count
`,
        js: `
function kthScore(red, blue, k) {
  const [redNeg, redPos] = split(red);                 //@ split
  const [blueNeg, bluePos] = split(blue);              //@ split
  const below = redNeg.length * bluePos.length + redPos.length * blueNeg.length;   //@ below
  if (k <= below) {
    const fields = [[redNeg, bluePos], [redPos, blueNeg]];
    return 0 - kthSize(fields, below - k + 1);         //@ negative
  }
  const fields = [[redNeg, blueNeg], [redPos, bluePos]];
  return kthSize(fields, k - below);                   //@ positive
}

function split(cards) {
  const negative = cards.filter((x) => x < 0).map((x) => -x);
  return [negative.reverse(), cards.filter((x) => x >= 0)];
}

function kthSize(fields, want) {
  let lo = -1, hi = 0;                                 //@ begin
  for (const [rows, cols] of fields) {
    if (rows.length && cols.length) hi = Math.max(hi, rows.at(-1) * cols.at(-1));   //@ begin
  }
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);
    if (countUpTo(fields, guess) >= want) hi = guess;  //@ enough
    else lo = guess;                                   //@ few
  }
  return hi;                                           //@ done
}

function countUpTo(fields, guess) {
  let count = 0;
  for (const [rows, cols] of fields) {
    let fit = cols.length;
    for (const x of rows) {
      while (fit > 0 && x * cols[fit - 1] > guess) fit--;   //@ back
      count += fit;                                    //@ add
    }
  }
  return count;
}
`,
        java: `
import java.util.*;

class Solution {
  static long kthScore(int[] red, int[] blue, long k) {
    long[][] r = split(red), b = split(blue);               //@ split
    long below = (long) r[0].length * b[1].length + (long) r[1].length * b[0].length;   //@ below
    if (k <= below) {
      long[][][] fields = {{r[0], b[1]}, {r[1], b[0]}};
      return -kthSize(fields, below - k + 1);               //@ negative
    }
    long[][][] fields = {{r[0], b[0]}, {r[1], b[1]}};
    return kthSize(fields, k - below);                      //@ positive
  }

  // The sizes of the negative cards and the other cards, both rising
  static long[][] split(int[] cards) {
    int n = cards.length, negative = 0;
    while (negative < n && cards[negative] < 0) negative++;
    long[][] parts = {new long[negative], new long[n - negative]};
    for (int i = 0; i < n; i++) {
      if (i < negative) parts[0][negative - 1 - i] = -cards[i];
      else parts[1][i - negative] = cards[i];
    }
    return parts;
  }

  static long kthSize(long[][][] fields, long want) {
    long lo = -1, hi = 0;                                   //@ begin
    for (long[][] f : fields) {
      int n = f[0].length, m = f[1].length;
      if (n > 0 && m > 0) hi = Math.max(hi, f[0][n - 1] * f[1][m - 1]);   //@ begin
    }
    while (hi - lo > 1) {
      long guess = (lo + hi) / 2;
      if (countUpTo(fields, guess) >= want) hi = guess;     //@ enough
      else lo = guess;                                      //@ few
    }
    return hi;                                              //@ done
  }

  static long countUpTo(long[][][] fields, long guess) {
    long count = 0;
    for (long[][] f : fields) {
      int fit = f[1].length;
      for (long x : f[0]) {
        while (fit > 0 && x * f[1][fit - 1] > guess) fit--;   //@ back
        count += fit;                                       //@ add
      }
    }
    return count;
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

using Sizes = vector<long long>;
using Fields = vector<pair<Sizes, Sizes>>;

// The sizes of the negative cards and the other cards, both rising
pair<Sizes, Sizes> split(const vector<int>& cards) {
  pair<Sizes, Sizes> parts;
  for (long long x : cards) {
    if (x < 0) parts.first.push_back(-x);
    else parts.second.push_back(x);
  }
  reverse(parts.first.begin(), parts.first.end());
  return parts;
}

long long countUpTo(const Fields& fields, long long guess) {
  long long count = 0;
  for (const auto& [rows, cols] : fields) {
    int fit = cols.size();
    for (long long x : rows) {
      while (fit > 0 && x * cols[fit - 1] > guess) fit--;   //@ back
      count += fit;                                    //@ add
    }
  }
  return count;
}

long long kthSize(const Fields& fields, long long want) {
  long long lo = -1, hi = 0;                           //@ begin
  for (const auto& [rows, cols] : fields) {
    if (!rows.empty() && !cols.empty()) hi = max(hi, rows.back() * cols.back());   //@ begin
  }
  while (hi - lo > 1) {
    long long guess = (lo + hi) / 2;
    if (countUpTo(fields, guess) >= want) hi = guess;  //@ enough
    else lo = guess;                                   //@ few
  }
  return hi;                                           //@ done
}

long long kthScore(const vector<int>& red, const vector<int>& blue, long long k) {
  auto [redNeg, redPos] = split(red);                  //@ split
  auto [blueNeg, bluePos] = split(blue);               //@ split
  long long n = redNeg.size(), m = blueNeg.size();
  long long below = n * bluePos.size() + redPos.size() * m;   //@ below
  if (k <= below) {
    return -kthSize({{redNeg, bluePos}, {redPos, blueNeg}}, below - k + 1);   //@ negative
  }
  return kthSize({{redNeg, blueNeg}, {redPos, bluePos}}, k - below);   //@ positive
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Walks as if every row rises',
      js: `
function kthScore(red, blue, k) {
  let lo = -10000000001, hi = 10000000000;
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);
    let count = 0, fit = blue.length;
    for (const x of red) {
      while (fit > 0 && x * blue[fit - 1] > guess) fit--;
      count += fit;
    }
    if (count >= k) hi = guess;
    else lo = guess;
  }
  return hi;
}
`,
    },
    {
      name: 'Searches only from 0 upwards',
      js: `
function kthScore(red, blue, k) {
  let lo = 0, hi = 10000000000;
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);
    let count = 0;
    for (const x of red) {
      let a = 0, b = blue.length;
      while (a < b) {
        const middle = (a + b) >> 1;
        if ((x * blue[middle] <= guess) === (x >= 0)) a = middle + 1;
        else b = middle;
      }
      count += x >= 0 ? a : blue.length - a;
    }
    if (count >= k) hi = guess;
    else lo = guess + 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Counts the negative scores from the wrong end',
      js: `
function kthScore(red, blue, k) {
  const size = (fields, want) => {
    let lo = -1, hi = 10000000000;
    while (hi - lo > 1) {
      const guess = Math.floor((lo + hi) / 2);
      let count = 0;
      for (const [rows, cols] of fields) {
        let fit = cols.length;
        for (const x of rows) {
          while (fit > 0 && x * cols[fit - 1] > guess) fit--;
          count += fit;
        }
      }
      if (count >= want) hi = guess;
      else lo = guess;
    }
    return hi;
  };
  const split = (list) => [list.filter((x) => x < 0).map((x) => -x).reverse(), list.filter((x) => x >= 0)];
  const [a, b] = split(red), [c, d] = split(blue);
  const below = a.length * d.length + b.length * c.length;
  if (k <= below) return 0 - size([[a, d], [b, c]], k);
  return size([[a, c], [b, d]], k - below);
}
`,
    },
    {
      name: 'Counts equal scores only once',
      js: `
function kthScore(red, blue, k) {
  const scores = new Set();
  for (const x of red) for (const y of blue) scores.add(x * y + 0);
  const list = [...scores].sort((a, b) => a - b);
  return list[Math.min(k, list.length) - 1];
}
`,
    },
    {
      name: 'Cuts off the decimals of negative quotients',
      js: `
function kthScore(red, blue, k) {
  const upTo = (limit) => {
    let lo = 0, hi = blue.length;
    while (lo < hi) {
      const middle = (lo + hi) >> 1;
      if (blue[middle] <= limit) lo = middle + 1;
      else hi = middle;
    }
    return lo;
  };
  let lo = -10000000001, hi = 10000000000;
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);
    let count = 0;
    for (const x of red) {
      if (x === 0) count += guess >= 0 ? blue.length : 0;
      else if (x > 0) count += upTo(Math.trunc(guess / x));
      else count += blue.length - upTo(Math.trunc(guess / x) - 1);
    }
    if (count >= k) hi = guess;
    else lo = guess;
  }
  return hi;
}
`,
    },
    {
      name: 'Halves with a shift of 32 bits',
      js: `
function kthScore(red, blue, k) {
  const ends = (list) => Math.max(Math.abs(list[0]), Math.abs(list.at(-1)));
  let lo = -ends(red) * ends(blue) - 1, hi = ends(red) * ends(blue);
  while (hi - lo > 1) {
    const guess = (lo + hi) >> 1;
    let count = 0;
    for (const x of red) {
      let a = 0, b = blue.length;
      while (a < b) {
        const middle = (a + b) >> 1;
        if ((x * blue[middle] <= guess) === (x >= 0)) a = middle + 1;
        else b = middle;
      }
      count += x >= 0 ? a : blue.length - a;
    }
    if (count >= k) hi = guess;
    else lo = guess;
  }
  return hi;
}
`,
    },
  ],
  mistakes: [
    { title: 'One staircase through the whole table', text: 'The walk needs rows and columns that rise. A negative red card turns its row around, so the walk leaves scores out or counts too many. Cut the table at 0 first.', wrong: 'Walks as if every row rises', shows: { red: [-3, -1, 2, 4], blue: [-2, 0, 3, 5], k: 12 } },
    { title: 'Dividing negative numbers', text: 'To count the blue cards in a row, many divide the guess by the red card. In Java, C++ and JavaScript with `trunc` the decimals are cut off, and for −5 / 2 that gives −2, not −3. Multiply instead, then nothing is rounded.', wrong: 'Cuts off the decimals of negative quotients', shows: { red: [-3, 2, 3], blue: [-3, 1, 2], k: 3 } },
    { title: 'Turning the negative side around', text: 'By size −8 comes after −5, as a score it comes before. When you search by size, number k from below is number `below - k + 1` from the other end.', wrong: 'Counts the negative scores from the wrong end', shows: { red: [-3, -1, 2, 4], blue: [-2, 0, 3, 5], k: 3 } },
    { title: 'Sums and products in 32 bits', text: 'A score can be 10 billion and the count 2.5 billion, both too large for `int`. Use `long` or `long long` for both. In JavaScript `>> 1` cuts a number down to 32 bits, so halve with `Math.floor`.' },
  ],
  questions: [
    { q: 'How can the search know that the answer is a real score?', a: 'It ends at the smallest number up to which there are at least k scores. One less has fewer than k. So between the two at least one score was added, and it has exactly this value. No list of scores is needed for that.' },
    { q: 'Does it matter in which fields the zeros are counted?', a: 'No. A 0 is never above 0 and never below 0, so it may stand at the end of the first group or at the beginning of the second. All zeros are alike, and the sorted list is the same either way.' },
    { q: 'Would a heap do as well?', a: 'For small k, yes. Each red card offers its smallest score, the heap gives the smallest of them, and that card offers its next one. That takes k rounds, so it does not help when k is in the billions.' },
    { q: 'What is different with the k-th smallest sum?', a: 'Sums are easier. Adding a larger number always gives a larger sum, whatever the signs, so the table rises everywhere and a single staircase is enough.' },
    { q: 'What if the lists are not sorted?', a: 'Sort them first. That costs n · log n steps, far less than the search itself, and everything else stays as it is.' },
  ],
  related: ['k-th-smallest-in-a-sorted-grid', 'k-smallest-pair-sums', 'k-th-smallest-pair-difference', 'count-the-negative-numbers-of-a-sorted-grid'],
}
