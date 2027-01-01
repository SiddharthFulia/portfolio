const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const pairsWin = (k) => (k === 1 ? '1 pair wins' : `${k} pairs win`)
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const POINTS = { type: 'row', label: 'points on the cards, sorted' }

// All sums of two sorted cards. Row i is the smaller card, column j - 1 the larger one
const sums = (s) => ({ rows: s.slice(0, -1).map((a, i) => s.slice(1).map((b, j) => (j >= i ? a + b : ''))), left: s.slice(0, -1), top: s.slice(1) })
const without = (cells, out) => cells.filter(([r, c]) => !out.some(([x, y]) => x === r && y === c))

export default {
  rank: 3005,
  title: 'Count pairs whose sum lies between two bounds',
  also: ['pairs with a sum in a range', 'number of pairs with sum between low and high', 'count pairs within a lower and an upper limit'],
  level: 'medium',
  sections: ['sorting', 'binary-search'],
  parts: { 'two-pointers': 'two-three-four-sum' },
  tags: ['two pointers', 'sorting', 'binary search', 'counting'],
  topics: ['sorting', 'searching'],
  about: 'Count the pairs of numbers that add up to at least one bound and at most another, in two walks over a sorted list.',

  task: [
    'Some cards lie face up on a table. `cards` holds their points, in no order. A card with a negative number costs points.',
    'You pick two cards. They win if their points together are at least `low` and at most `high`. A sum equal to one of the two bounds wins as well.',
    'Return how many pairs of cards win. It does not matter which of the two you pick first, and two cards with the same points are still two different cards.',
  ],
  call: {
    name: 'winningPairs',
    takes: {
      cards: { type: 'int[]', label: 'Points on the cards', min: -1000000000, max: 1000000000, least: 2, upTo: 200000, most: 7 },
      low: { type: 'int', label: 'Smallest sum that wins', min: -2000000000, max: 2000000000 },
      high: { type: 'int', label: 'Largest sum that wins', min: -2000000000, max: 2000000000 },
    },
    gives: 'long',
    valid: ({ low, high }) => (low > high ? 'The smallest sum that wins must not lie above the largest one.' : undefined),
  },
  examples: [
    { in: { cards: [5, 11, -1, 2, 9, -4], low: 4, high: 8 }, out: 5, why: '5 wins with 2 and with -1, which makes 7 and 4. The 11 wins with -4, that is 7. The 9 wins with -1 and with -4, that is 8 and 5.' },
    { in: { cards: [7, 0, 7, 0, 7], low: 7, high: 7 }, out: 6, why: 'Only a 7 and a 0 make exactly 7. Each of the three sevens goes with each of the two zeros.' },
    { in: { cards: [-3, -8, 4], low: -11, high: -4 }, out: 2, why: '-3 and -8 make -11, -8 and 4 make -4. Both sums are bounds and win. -3 and 4 make 1, which is too much.' },
  ],
  limits: [
    { is: '2 to 200,000 cards', so: 'There can be 19,999,900,000 pairs. Adding up each of them takes too long, and the count needs 64 bits.' },
    { is: 'Points from -1,000,000,000 to 1,000,000,000, bounds from -2,000,000,000 to 2,000,000,000', so: 'A sum of two cards fits into 32 bits. A bound minus a card can be 3,000,000,000 and does not.' },
  ],
  hints: [
    'Which two cards lie next to each other on the table plays no part. So you may sort them.',
    'Forget the lower bound for a moment. In the sorted row add the smallest and the largest card. If that is not above `high`, how many pairs do you know at once?',
    'Now you can count all pairs up to some limit in one walk. Which of them do you not want, and how do you count those?',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'points on the cards' }, pairs: { type: 'items', label: 'pairs that win' } },
    *steps({ cards, low, high }) {
      const draw = (say, tone, pairs) => ({ say, vars: { low, high }, cards: { cells: cards, tone }, ...(pairs ? { pairs: { cells: pairs } } : {}) })
      yield draw('Six cards. Two of them win if they make at least 4 and at most 8 points together.', {}, [])
      yield draw('5 and 2 make 7. That lies between the bounds, so the pair counts.', { good: [0, 3] }, ['5 + 2'])
      yield draw('5 and -1 make exactly 4. A bound itself is allowed, so this pair counts too.', { good: [0, 2] }, ['5 + 2', '5 − 1'])
      yield draw('11 and -1 make 10. That is above 8, so this pair does not win.', { bad: [1, 2] })
      yield draw('The card with 11 wins only with -4, which costs enough points: 7.', { good: [1, 5] }, ['5 + 2', '5 − 1', '11 − 4'])
      yield draw('These are all pairs that win. Return how many there are: 5.', {}, ['5 + 2', '5 − 1', '11 − 4', '9 − 1', '9 − 4'])
    },
  },
  hidden: [
    { name: 'Two cards', in: { cards: [4, -9], low: -5, high: -5 }, breaks: 'Comparing with `<` in place of `<=`. Both bounds are -5 and so is the only sum, so this pair wins.', catches: ['Leaves out the bounds', 'Takes away the sums equal to low'] },
    { name: 'One card that would fit itself', in: { cards: [20, 5], low: 10, high: 12 }, breaks: 'Pairing a card with itself. 5 + 5 would win, but there is only one card with 5 points.', catches: ['Begins the search at the card itself'] },
    { name: 'The same card five times', in: { cards: [2, 2, 2, 2, 2], low: 0, high: 4 }, breaks: 'Counting different numbers in place of cards. Five cards with 2 points make 10 pairs.', catches: ['Counts the same points only once'] },
    { name: 'Sums on both sides of the bounds', in: { cards: [8, 1, 3], low: 5, high: 8 }, breaks: 'Checking only one of the two bounds. The sums are 4, 9 and 11: each of them keeps one bound and breaks the other.' },
    { name: 'The outer two fit, the inner ones do not', in: { cards: [0, 1, 2, 9], low: 6, high: 9 }, breaks: 'Counting everything between the pointers when the outer pair wins. 0 + 9 does, but 0 + 1 and 0 + 2 lie below 6.', catches: ['Counts for both bounds in one walk'] },
    { name: 'The largest cards and the whole range', in: { cards: [-1000000000, 1000000000, 1000000000, 0], low: -2000000000, high: 2000000000 }, breaks: 'Working out `high - card` in 32 bits. For -1,000,000,000 that is 3,000,000,000 and turns negative there.', catches: ['Works out the partner in 32 bits'] },
    { name: 'Bounds far away from the cards', in: { cards: [600000000, -700000000, 5], low: -1900000000, high: 1900000000 }, breaks: 'Working out `low - card` in 32 bits. For 600,000,000 that is -2,500,000,000, which comes out as a large number above 0.', catches: ['Works out the partner in 32 bits'] },
    { name: 'Nothing but the largest sum', in: { cards: [1000000000, 999999999, 1000000000], low: 2000000000, high: 2000000000 }, breaks: 'Comparing without the bound itself. Only the two largest cards reach 2,000,000,000.', catches: ['Leaves out the bounds', 'Takes away the sums equal to low'] },
    { name: 'Nothing but the smallest sum', in: { cards: [-1000000000, -999999999, -1000000000], low: -2000000000, high: -2000000000 }, breaks: 'Taking away everything up to `low` in place of everything below it. Here that leaves no pair at all.', catches: ['Takes away the sums equal to low'] },
    { name: 'Largest size, all the same', size: 200000, make: (r, n) => ({ cards: Array(n).fill(7), low: 14, high: 14 }), want: ({ cards: { length: n } }) => n * (n - 1) / 2, breaks: 'A count in 32 bits. All 19,999,900,000 pairs make 14, and each of them wins.', catches: ['every-pair', 'Counts in 32 bits', 'Counts the same points only once'] },
    { name: 'Largest size, one partner each', size: 200000, make: (r, n) => ({ cards: range(0, n).map((i) => i - (n >> 1)), low: 0, high: 0 }), want: ({ cards: { length: n } }) => n - 1 - (n >> 1), breaks: 'Adding up every pair. That makes almost 20 billion sums to find the 99,999 that are 0.', catches: ['every-pair', 'Counts for both bounds in one walk'] },
    { name: 'Largest size, every pair wins', size: 200000, make: (r, n) => ({ cards: range(0, n).map((i) => 1000000000 - 5000 * i), low: -2000000000, high: 2000000000 }), want: ({ cards: { length: n } }) => n * (n - 1) / 2, breaks: 'A count in 32 bits, and a partner that is worked out in 32 bits. The cards run from the largest down to almost the smallest.', catches: ['every-pair', 'Counts in 32 bits', 'Works out the partner in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Looking at each pair, and every shortcut that mixes up the two bounds. Large and small sums lie close together here.', catches: ['every-pair'] },
  ],
  random: (r, n = r.int(2, 7)) => {
    if (n > 7) return { cards: r.ints(n, -1000000000, 1000000000), low: r.int(-1000000000, 0), high: r.int(0, 1000000000) }
    const low = r.int(-12, 10)
    return { cards: r.ints(n, -9, 9), low, high: low + r.int(0, 8) }
  },
  worst: (n) => ({ cards: range(0, n), low: n >> 1, high: n }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Add up every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each card is added to every card behind it. That is n · (n − 1) / 2 sums, almost 20 billion for 200,000 cards.',
      idea: [
        'Take the first card and add each card behind it. Count the sums that lie between the bounds. Go on with the second card, and so on to the last but one.',
        'The partner always lies further back in the list. So no card meets itself, and no pair comes up a second time the other way round.',
      ],
      right: 'Two different cards lie at two different places, and one of these comes first. The pair is looked at once, when that card has its turn, and it is counted if both comparisons hold.',
      use: 'For some thousand cards, or when you need the pairs themselves and not only their number.',
      views: { cards: { type: 'row', label: 'points on the cards' }, sums: { type: 'row', label: 'sum with the marked card', index: false } },
      *steps({ cards, low, high }) {
        const n = cards.length
        let count = 0
        yield { at: 'begin', say: `A sum wins from ${low} to ${high}. Add each card to all cards behind it.`, vars: { low, high, count }, cards: { cells: cards }, sums: { cells: cards.map(() => '') } }
        for (let i = 0; i < n - 1; i++) {
          const wins = range(i + 1, n).filter((j) => cards[i] + cards[j] >= low && cards[i] + cards[j] <= high)
          count += wins.length
          yield { at: ['add', ...(wins.length ? ['wins'] : [])], say: `${cards[i]} makes ${list(range(i + 1, n).map((j) => cards[i] + cards[j]))} with the cards behind it. ${wins.length ? `With this card ${pairsWin(wins.length)}, ${count} in all.` : 'None of that wins.'}`, vars: { low, high, i, count }, cards: { cells: cards, tone: { gone: range(0, i), now: [i], good: wins } }, sums: { cells: cards.map((x, j) => (j > i ? cards[i] + x : '')), tone: { good: wins } } }
        }
        yield { at: 'end', say: `Every pair has been added up once. ${pairsWin(count)}.`, vars: { count }, cards: { cells: cards }, sums: { cells: cards.map(() => '') } }
        return count
      },
      code: {
        python: `
def winning_pairs(cards, low, high):
    count = 0                                          #@ begin
    for i in range(len(cards)):
        for j in range(i + 1, len(cards)):
            total = cards[i] + cards[j]                #@ add
            if low <= total <= high:                   #@ add
                count += 1                             #@ wins
    return count                                       #@ end
`,
        js: `
function winningPairs(cards, low, high) {
  let count = 0;                                       //@ begin
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const total = cards[i] + cards[j];               //@ add
      if (low <= total && total <= high) {             //@ add
        count++;                                       //@ wins
      }
    }
  }
  return count;                                        //@ end
}
`,
        java: `
class Solution {
  static long winningPairs(int[] cards, int low, int high) {
    long count = 0;                                    //@ begin
    for (int i = 0; i < cards.length; i++) {
      for (int j = i + 1; j < cards.length; j++) {
        int total = cards[i] + cards[j];               //@ add
        if (low <= total && total <= high) {           //@ add
          count++;                                     //@ wins
        }
      }
    }
    return count;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long winningPairs(const vector<int>& cards, int low, int high) {
  long long count = 0;                                 //@ begin
  for (size_t i = 0; i < cards.size(); i++) {
    for (size_t j = i + 1; j < cards.size(); j++) {
      int total = cards[i] + cards[j];                 //@ add
      if (low <= total && total <= high) {             //@ add
        count++;                                       //@ wins
      }
    }
  }
  return count;                                        //@ end
}
`,
      },
    },
    {
      id: 'search-the-partners',
      name: 'Search where the partners begin and end',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps. Then there are two binary searches for each card, and for 200,000 cards each of them needs about 18 looks.',
      idea: [
        'Sort the cards. For one card the partner has to be at least `low - card` and at most `high - card`. In a sorted row all partners of this kind lie side by side.',
        'So two places say everything: the first card that is large enough, and the first one that is too large. Both are found by binary search, and the distance between them is the number of partners.',
        'Search only behind the card itself. Then each pair is found from its smaller card, and no card is paired with itself.',
      ],
      right: 'In the sorted row the partner of the card at place i is looked for behind i only, so each pair has one card that finds it. The cards that fit are those from the first large enough one up to the last one that is not too large. Nothing in between can fall out, because the values never go down.',
      use: 'When the bounds differ from card to card, or when a list stays as it is and many questions follow.',
      views: { cards: POINTS },
      *steps({ cards, low, high }) {
        const s = inOrder(cards), n = s.length
        let count = 0
        yield { at: 'sort', say: 'Sort the cards. Then all partners that fit one card lie side by side.', vars: { low, high, count }, cards: { cells: s } }
        for (let i = 0; i < n - 1; i++) {
          let start = i + 1, end
          while (start < n && s[start] < low - s[i]) start++
          end = start
          while (end < n && s[end] <= high - s[i]) end++
          count += end - start
          const fit = s.slice(start, end)
          yield { at: ['search', 'add'], say: `${s[i]} needs a partner from ${low - s[i]} to ${high - s[i]}. ${fit.length ? `Behind it ${fit.length === 1 ? `only ${fit[0]} fits` : `${list(fit)} fit`}, so ${count} in all.` : 'There is none behind it.'}`, vars: { low, high, count }, cards: { cells: s, at: { i, start, end }, tone: { gone: range(0, i), now: [i], good: range(start, end) } } }
        }
        yield { at: 'end', say: `The last card has nothing behind it. ${pairsWin(count)}.`, vars: { count }, cards: { cells: s } }
        return count
      },
      code: {
        python: `
from bisect import bisect_left, bisect_right


def winning_pairs(cards, low, high):
    ordered, count = sorted(cards), 0                       #@ sort
    for i, card in enumerate(ordered):
        start = bisect_left(ordered, low - card, i + 1)     #@ search
        end = bisect_right(ordered, high - card, i + 1)     #@ search
        count += end - start                                #@ add
    return count                                            #@ end
`,
        js: `
function winningPairs(cards, low, high) {
  const ordered = [...cards].sort((a, b) => a - b);         //@ sort
  let count = 0;                                            //@ sort
  for (let i = 0; i < ordered.length; i++) {
    const start = firstAtLeast(ordered, low - ordered[i], i + 1);      //@ search
    const end = firstAtLeast(ordered, high - ordered[i] + 1, i + 1);   //@ search
    count += end - start;                                   //@ add
  }
  return count;                                             //@ end
}

function firstAtLeast(ordered, value, place) {
  let left = place, right = ordered.length;
  while (left < right) {
    const middle = (left + right) >> 1;
    if (ordered[middle] >= value) right = middle;
    else left = middle + 1;
  }
  return left;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long winningPairs(int[] cards, int low, int high) {
    int[] ordered = cards.clone();                          //@ sort
    Arrays.sort(ordered);                                   //@ sort
    long count = 0;                                         //@ sort
    for (int i = 0; i < ordered.length; i++) {
      int start = firstAtLeast(ordered, (long) low - ordered[i], i + 1);     //@ search
      int end = firstAtLeast(ordered, (long) high - ordered[i] + 1, i + 1);  //@ search
      count += end - start;                                 //@ add
    }
    return count;                                           //@ end
  }

  static int firstAtLeast(int[] ordered, long value, int place) {
    int left = place, right = ordered.length;
    while (left < right) {
      int middle = (left + right) / 2;
      if (ordered[middle] >= value) right = middle;
      else left = middle + 1;
    }
    return left;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long winningPairs(const vector<int>& cards, int low, int high) {
  vector<int> ordered = cards;                              //@ sort
  sort(ordered.begin(), ordered.end());                     //@ sort
  long long count = 0;                                      //@ sort
  for (size_t i = 0; i < ordered.size(); i++) {
    long long least = (long long) low - ordered[i], most = (long long) high - ordered[i];
    auto behind = ordered.begin() + i + 1;
    auto start = lower_bound(behind, ordered.end(), least); //@ search
    auto end = upper_bound(behind, ordered.end(), most);    //@ search
    count += end - start;                                   //@ add
  }
  return count;                                             //@ end
}
`,
      },
    },
    {
      id: 'two-walks',
      name: 'Count up to high, take away what is below low',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each step of a walk moves one of the two pointers towards the other, so a walk has n − 1 steps. Sorting the cards is what takes the most time.',
      idea: [
        'Two bounds at once are awkward: when a sum fits, neither pointer knows whether it should move. With a single bound they always know.',
        'So ask an easier question first: how many pairs make at most some limit? Sort the cards and begin with the smallest and the largest. If they stay within the limit, the smallest card does so with every card up to there. Count all these pairs at once and leave the smallest card out. If they go beyond it, leave the largest card out.',
        'Ask it twice. Of all pairs up to `high`, those up to `low - 1` are too small. Take them away, and what is left lies between the bounds.',
      ],
      right: 'Say `left` and `right` make at most the limit. Every card between them is at most as large as `right`, so it fits with `left` too, and all pairs of `left` that are still open are counted. If the sum is too large, `right` is too large for the smallest open card, so for every other one as well. Either way one card is settled for good. And a pair up to `high` is either below `low` or between the bounds, never both.',
      use: 'The usual choice. It works for everything that is easy to count up to one limit and hard to count between two.',
      views: { cards: POINTS, sums: { type: 'grid', label: 'sums of two cards' } },
      *steps({ cards, low, high }) {
        const s = inOrder(cards), n = s.length, grid = sums(s), cell = (i, j) => [i, j - 1]
        yield { at: 'sort', say: 'Sort the cards. In the table of all sums, the numbers then grow to the right and downwards.', vars: { low, high }, cards: { cells: s }, sums: { ...grid, tone: {} } }
        const counted = []
        const walk = function* (limit, toneOf) {
          let left = 0, right = n - 1, count = 0
          const mine = [], told = new Set()
          const first = (what) => !told.has(what) && told.add(what)
          while (left < right) {
            const total = s[left] + s[right], sum = `${s[left]} + ${s[right]} = ${total}`, at = { left, right }, gone = [...range(0, left), ...range(right + 1, n)]
            if (total <= limit) {
              const row = range(left + 1, right + 1).map((j) => cell(left, j)), k = right - left
              count += k
              const why = k === 1 ? 'Nothing lies between the two, so that is 1 pair.' : first('fits') ? `With a card in between, ${s[left]} makes at most as much. So ${k} pairs count at once.` : `That settles ${k} pairs at once.`
              yield { at: ['add', 'fits'], say: `${sum} is not above ${limit}. ${why}`, vars: { limit, count }, cards: { cells: s, at, tone: { now: [left, right], gone } }, sums: { ...grid, tone: toneOf(mine, row) } }
              mine.push(...row)
              left++
            } else {
              const why = right - left > 1 && first('tooMuch') ? `is above ${limit}. With any other open card ${s[right]} makes at least as much, so it drops out.` : `is above ${limit}, so ${s[right]} drops out.`
              yield { at: ['add', 'tooMuch'], say: `${sum} ${why}`, vars: { limit, count }, cards: { cells: s, at, tone: { bad: [right], gone } }, sums: { ...grid, tone: toneOf(mine, [], [cell(left, right)]) } }
              right--
            }
          }
          counted.push(mine)
          return count
        }
        const most = yield* walk(high, (mine, now, bad = []) => ({ now, bad, kept: mine }))
        const all = counted[0]
        yield { at: ['end', 'begin'], say: `${most === 1 ? '1 pair makes' : `${most} pairs make`} at most ${high}. Some can be too small, so walk again with ${low - 1} as the limit and take those away.`, vars: { upToHigh: most }, cards: { cells: s, at: { left: 0, right: n - 1 } }, sums: { ...grid, tone: { kept: all } } }
        const few = yield* walk(low - 1, (mine, now, bad = []) => ({ now, bad, gone: mine, kept: without(all, [...mine, ...now, ...bad]) }))
        yield { at: 'end', say: `${most} − ${few} = ${most - few}. The pairs that win are what lies between the two borders.`, vars: { upToHigh: most, belowLow: few }, cards: { cells: s }, sums: { ...grid, tone: { gone: counted[1], good: without(all, counted[1]) } } }
        return most - few
      },
      code: {
        python: `
def winning_pairs(cards, low, high):
    ordered = sorted(cards)                                 #@ sort
    return up_to(ordered, high) - up_to(ordered, low - 1)   #@ end


def up_to(ordered, limit):
    left, right, count = 0, len(ordered) - 1, 0             #@ begin
    while left < right:
        if ordered[left] + ordered[right] <= limit:         #@ add
            count += right - left                           #@ fits
            left += 1                                       #@ fits
        else:
            right -= 1                                      #@ tooMuch
    return count
`,
        js: `
function winningPairs(cards, low, high) {
  const ordered = [...cards].sort((a, b) => a - b);         //@ sort
  return upTo(ordered, high) - upTo(ordered, low - 1);      //@ end
}

function upTo(ordered, limit) {
  let left = 0, right = ordered.length - 1, count = 0;      //@ begin
  while (left < right) {
    if (ordered[left] + ordered[right] <= limit) {          //@ add
      count += right - left;                                //@ fits
      left++;                                               //@ fits
    } else {
      right--;                                              //@ tooMuch
    }
  }
  return count;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long winningPairs(int[] cards, int low, int high) {
    int[] ordered = cards.clone();                          //@ sort
    Arrays.sort(ordered);                                   //@ sort
    return upTo(ordered, high) - upTo(ordered, low - 1);    //@ end
  }

  static long upTo(int[] ordered, int limit) {
    int left = 0, right = ordered.length - 1;               //@ begin
    long count = 0;                                         //@ begin
    while (left < right) {
      if (ordered[left] + ordered[right] <= limit) {        //@ add
        count += right - left;                              //@ fits
        left++;                                             //@ fits
      } else {
        right--;                                            //@ tooMuch
      }
    }
    return count;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long upTo(const vector<int>& ordered, int limit) {
  int left = 0, right = (int) ordered.size() - 1;           //@ begin
  long long count = 0;                                      //@ begin
  while (left < right) {
    if (ordered[left] + ordered[right] <= limit) {          //@ add
      count += right - left;                                //@ fits
      left++;                                               //@ fits
    } else {
      right--;                                              //@ tooMuch
    }
  }
  return count;
}

long long winningPairs(const vector<int>& cards, int low, int high) {
  vector<int> ordered = cards;                              //@ sort
  sort(ordered.begin(), ordered.end());                     //@ sort
  return upTo(ordered, high) - upTo(ordered, low - 1);      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Leaves out the bounds',
      js: `
function winningPairs(cards, low, high) {
  const s = [...cards].sort((a, b) => a - b);
  const below = (limit) => {
    let left = 0, right = s.length - 1, count = 0;
    while (left < right) {
      if (s[left] + s[right] < limit) count += right - left++;
      else right--;
    }
    return count;
  };
  return Math.max(0, below(high) - below(low + 1));
}
`,
    },
    {
      name: 'Counts for both bounds in one walk',
      js: `
function winningPairs(cards, low, high) {
  const s = [...cards].sort((a, b) => a - b);
  let left = 0, right = s.length - 1, count = 0;
  while (left < right) {
    const total = s[left] + s[right];
    if (total > high) right--;
    else if (total < low) left++;
    else count += right - left++;
  }
  return count;
}
`,
    },
    {
      name: 'Takes away the sums equal to low',
      js: `
function winningPairs(cards, low, high) {
  const s = [...cards].sort((a, b) => a - b);
  const upTo = (limit) => {
    let left = 0, right = s.length - 1, count = 0;
    while (left < right) {
      if (s[left] + s[right] <= limit) count += right - left++;
      else right--;
    }
    return count;
  };
  return upTo(high) - upTo(low);
}
`,
    },
    {
      name: 'Begins the search at the card itself',
      js: `
function winningPairs(cards, low, high) {
  const s = [...cards].sort((a, b) => a - b);
  const first = (value, place) => {
    let left = place, right = s.length;
    while (left < right) {
      const middle = (left + right) >> 1;
      if (s[middle] >= value) right = middle;
      else left = middle + 1;
    }
    return left;
  };
  let count = 0;
  for (let i = 0; i < s.length; i++) count += first(high - s[i] + 1, i) - first(low - s[i], i);
  return count;
}
`,
    },
    {
      name: 'Counts the same points only once',
      js: `
function winningPairs(cards, low, high) {
  const s = [...new Set(cards)];
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i + 1; j < s.length; j++) {
      if (s[i] + s[j] >= low && s[i] + s[j] <= high) count++;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Works out the partner in 32 bits',
      js: `
function winningPairs(cards, low, high) {
  const s = [...cards].sort((a, b) => a - b);
  const first = (value, place) => {
    let left = place, right = s.length;
    while (left < right) {
      const middle = (left + right) >> 1;
      if (s[middle] >= value) right = middle;
      else left = middle + 1;
    }
    return left;
  };
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    count += first(((high - s[i]) | 0) + 1, i + 1) - first((low - s[i]) | 0, i + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function winningPairs(cards, low, high) {
  const s = [...cards].sort((a, b) => a - b);
  const upTo = (limit) => {
    let left = 0, right = s.length - 1, count = 0;
    while (left < right) {
      if (s[left] + s[right] <= limit) count = (count + right - left++) | 0;
      else right--;
    }
    return count;
  };
  return (upTo(high) - upTo(low - 1)) | 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Both bounds in one walk', text: 'When the outer two cards win, it is tempting to count every pair up to there. But the smaller partners can fall below `low`. The walk only knows that sums get smaller, not that they stay large enough. Give each bound a walk of its own.', wrong: 'Counts for both bounds in one walk', shows: { cards: [0, 1, 9], low: 8, high: 9 } },
    { title: 'Taking away one sum too many', text: 'What has to go are the sums below `low`, so the second walk needs `low - 1` as its limit. With `low` itself, all pairs that hit the lower bound exactly are lost.', wrong: 'Takes away the sums equal to low', shows: { cards: [3, 2, 4], low: 6, high: 7 } },
    { title: 'A card that is paired with itself', text: 'A search that begins at the card itself finds it as its own partner whenever twice its points lie between the bounds. Begin one place behind it.', wrong: 'Begins the search at the card itself', shows: { cards: [3, 10], low: 6, high: 6 } },
    { title: 'The partner does not fit into an int', text: 'In Java and C++ `high - card` runs over when `high` is 2,000,000,000 and the card costs 1,000,000,000 points. Work it out in 64 bits. The sum of two cards has room enough.' },
  ],
  questions: [
    { q: 'Why not move the pointers so that both bounds are kept in view?', a: 'You can, but then it takes three pointers: one for the smaller card, and for its partner one where the sums begin to be large enough and one where they end. Both move to the left while the smaller card moves to the right. Two walks with one bound each do the same and have fewer places to go wrong.' },
    { q: 'May the cards be sorted at all, when the task speaks of pairs in a list?', a: 'Yes, because only the number of pairs is asked for. A pair stays a pair wherever its two cards lie. If you had to return the places, you would sort the places along with the points.' },
    { q: 'Does this work with numbers that are not whole?', a: 'The walk does, but `low - 1` does not, because sums such as 3.5 can lie between `low - 1` and `low`. Then count the pairs strictly below `low` with a comparison by `<` in the second walk.' },
    { q: 'Is there a way without sorting?', a: 'If the points are small whole numbers, count how often each value occurs and add up over pairs of values. With points up to 1,000,000,000 that table would be far too large, and sorting is the cheaper order.' },
  ],
  related: ['count-pairs-below-a-limit', 'pair-sum-in-a-sorted-list', 'count-possible-triangles', 'k-th-smallest-pair-difference', 'three-numbers-closest-to-a-target'],
}
