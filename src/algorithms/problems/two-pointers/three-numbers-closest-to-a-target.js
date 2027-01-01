const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const plus = (...xs) => xs.map((x, i) => (i && x < 0 ? `(${x})` : x)).join(' + ')
const off = (sum, goal) => (sum === goal ? 'exactly the goal' : `${Math.abs(sum - goal)} ${sum < goal ? 'below' : 'above'} the goal`)
const closer = (sum, best, goal) => { const a = Math.abs(sum - goal), b = Math.abs(best - goal); return a < b || (a === b && sum < best) }
// The sums on a line, from the smallest to the largest that three cards can make
const lineOf = (cards, goal) => {
  const s = inOrder(cards), from = Math.min(goal, s[0] + s[1] + s[2]), to = Math.max(goal, s.at(-1) + s.at(-2) + s.at(-3))
  return (best, sum = null, tone = {}) => ({ from: from === to ? from - 1 : from, to: from === to ? to + 1 : to, points: [...new Set([goal, best, ...(sum === null ? [] : [sum])])], at: { goal, best, ...(sum === null || sum === best ? {} : { sum }) }, tone })
}

export default {
  rank: 200,
  title: 'Three numbers closest to a target',
  also: ['3sum closest', 'three sum closest', 'closest triplet sum'],
  level: 'medium',
  tags: ['two pointers', 'sorting', 'binary search'],
  topics: ['arrays', 'sorting', 'searching'],
  about: 'Choose three numbers of a list so that their sum comes as near as possible to a given number, from above or below.',

  task: [
    'In a card game you lay down exactly three of your `cards`. Each card counts some points, and a few count minus points. You want the sum of the three to come as close as possible to a `goal`.',
    'Return that sum. It may lie below the goal or above it, only the distance counts. If a sum below and one above are equally close, return the smaller one. Each card can be laid only once, but there may be several with the same points.',
  ],
  call: {
    name: 'nearestSum',
    takes: {
      cards: { type: 'int[]', label: 'Cards', min: -100000, max: 100000, least: 3, upTo: 2000, most: 9 },
      goal: { type: 'int', label: 'Goal', min: -300000, max: 300000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { cards: [6, 0, 12, -5, 2, 5], goal: 16 }, out: 17, why: '0 + 12 + 5 = 17 is only 1 away. The best sum that does not go above 16 is 14, and that is 2 away.' },
    { in: { cards: [4, 9, 1, 3], goal: 15 }, out: 14, why: '4 + 9 + 1 = 14 and 4 + 9 + 3 = 16 are both 1 away. With equal distances the smaller sum counts.' },
    { in: { cards: [8, 7, 9, 10], goal: 1 }, out: 24, why: 'Even the three smallest cards make 24. It is far from 1, but there is nothing closer.' },
    { in: { cards: [-2, 5, 5], goal: 4 }, out: 8, why: 'With three cards there is no choice. -2 + 5 + 5 = 8.' },
  ],
  limits: [
    { is: '3 to 2,000 cards', so: 'That makes 1.3 billion groups of three, but only 2 million pairs. The third card should not cost a loop of its own.' },
    { is: 'Each card between -100,000 and 100,000', so: 'A sum of three stays within 300,000 and fits into any type.' },
    { is: 'A goal between -300,000 and 300,000', so: 'The goal may lie outside of everything the cards can reach.' },
  ],
  hints: [
    'Hold one card. Then two others have to come close to what is missing. What helps to search for a pair of numbers?',
    'Put the cards in order. If a sum is too small, which cards can still make it larger? If it is too large, which one is of no use any more?',
    'So the side of the goal tells you which card can go, and the distance tells you whether to remember the sum. Keep these two questions apart, and hold every card once as the smallest.',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'cards' }, sums: { type: 'line', label: 'sums' } },
    *steps({ cards, goal }) {
      const line = lineOf(cards, goal)
      yield { say: `Six cards with their points, one of them with minus points. The goal is ${goal}.`, cards: { cells: cards }, sums: { ...line(goal), at: { goal } } }
      yield { say: '6 + 2 + 5 = 13. That is 3 below the goal, a first idea.', cards: { cells: cards, tone: { pair: [0, 4, 5] } }, sums: { ...line(goal, 13), at: { goal, sum: 13 } } }
      yield { say: '12 and 5 alone would make 17. But exactly three cards have to be laid, so two are not enough.', cards: { cells: cards, tone: { bad: [2, 5] } }, sums: { ...line(goal), at: { goal } } }
      yield { say: '12 + 2 + 0 = 14 is closer, 2 below. No sum of three gets nearer from below.', cards: { cells: cards, tone: { pair: [1, 2, 4] } }, sums: { ...line(goal, 14), at: { goal, sum: 14 } } }
      yield { say: '0 + 12 + 5 = 17 goes above the goal, and that is allowed. It is only 1 away, and nothing is closer.', cards: { cells: cards, tone: { good: [1, 2, 5] } }, sums: { ...line(goal, 17, { good: [17] }), at: { goal, sum: 17 } } }
      yield { say: 'Asked for is the sum, 17. Neither the cards nor the distance.', cards: { cells: cards, tone: { good: [1, 2, 5] } }, sums: { ...line(goal, 17, { good: [17] }), at: { goal, sum: 17 } } }
    },
  },
  cases: [
    { name: 'Goal is reached exactly', in: { cards: [2, 7, 4, 1], goal: 10 } },
    { name: 'Closest sum lies just above', in: { cards: [2, 16, 4, 8], goal: 21 } },
    { name: 'Goal above everything', in: { cards: [1, 2, 3, 4], goal: 50 } },
    { name: 'Goal below everything', in: { cards: [-1, -2, 5, 3], goal: -20 } },
    { name: 'Only minus points', in: { cards: [-9, -4, -6, -1], goal: -12 } },
    { name: 'The larger of two is met first', in: { cards: [10, 4, 2, 7, 5], goal: 15 } },
    { name: 'One card twice would be closer', in: { cards: [1, 10, 20, 40], goal: 41 } },
    { name: 'Best sum comes early', in: { cards: [-10, 1, 2, 30, 31], goal: -6 } },
    { name: 'Largest values', in: { cards: [100000, 100000, -100000, 100000], goal: 300000 } },
    { name: 'Smallest values', in: { cards: [-100000, 5, -100000, -100000], goal: -300000 } },
    { name: '0 is closer than every sum', in: { cards: [50, 60, 70], goal: 20 } },
  ],
  large: [200, 2000],
  random(r, n) {
    if (n) return { cards: r.ints(n, -30000, 30000).map((x) => 3 * x), goal: 3 * r.int(-1000, 1000) + 1 }
    const cards = r.ints(r.int(3, 7), -r.int(1, 10), 15)
    return { cards, goal: r.int(-12, 30) }
  },
  worst: (n) => ({ cards: range(0, n).map((i) => 2 * i - n + (n % 2)), goal: 1 }),

  approaches: [
    {
      id: 'every-triple',
      name: 'Try all groups of three',
      time: 'O(n³)', space: 'O(1)',
      cost: 'Three loops inside each other form n · (n − 1) · (n − 2) / 6 sums. Only the best one is kept.',
      idea: ['Choose a first card, a second one behind it and a third one behind that. Add them up.', 'Compare how far this sum and the best one so far are from the goal. Keep the closer one, and with equal distances the smaller sum.'],
      right: 'Any three places can be put in rising order in one way only, so every choice of three cards comes up exactly once. The comparison keeps the best of all sums seen, and at the end that is all of them.',
      use: 'For a few hundred cards, and to check the faster ways.',
      views: { cards: { type: 'row', label: 'cards' }, sums: { type: 'line', label: 'sums' } },
      *steps({ cards, goal }) {
        const n = cards.length, line = lineOf(cards, goal)
        let best = cards[0] + cards[1] + cards[2], win = [0, 1, 2]
        yield { at: 'begin', say: `Wanted is the sum closest to ${goal}. Begin with the first three cards: ${plus(...cards.slice(0, 3))} = ${best}. That is ${off(best, goal)}.`, vars: { goal, best }, cards: { cells: cards, tone: { good: [0, 1, 2] } }, sums: line(best) }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
          if (k === 2) continue
          const sum = cards[i] + cards[j] + cards[k], better = closer(sum, best, goal), old = best
          if (better) { best = sum; win = [i, j, k] }
          yield {
            at: better ? ['add', 'better'] : 'add',
            say: `${plus(cards[i], cards[j], cards[k])} = ${sum}, ${off(sum, goal)}. ${better ? (Math.abs(sum - goal) === Math.abs(old - goal) ? `As close as ${old}, but smaller. Keep it.` : 'Closer than all before. Keep it.') : sum === best ? 'We have that sum already.' : `${best} stays the best.`}`,
            vars: { goal, best, sum },
            cards: { cells: cards, at: { i, j, k }, tone: { [better ? 'good' : 'bad']: [i, j, k], gone: range(0, i) } },
            sums: line(best, sum, better ? { good: [sum] } : { bad: sum === best ? [] : [sum] }),
          }
        }
        yield { at: 'end', say: `All groups are tried. The closest sum is ${best}.`, vars: { goal, best }, cards: { cells: cards, tone: { good: win } }, sums: line(best, null, { good: [best] }) }
        return best
      },
      code: {
        python: `
def nearest_sum(cards, goal):
    n = len(cards)
    best = cards[0] + cards[1] + cards[2]              #@ begin
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                total = cards[i] + cards[j] + cards[k]  #@ add
                away, record = abs(total - goal), abs(best - goal)
                if away < record or (away == record and total < best):
                    best = total                       #@ better
    return best                                        #@ end
`,
        js: `
function nearestSum(cards, goal) {
  const n = cards.length;
  let best = cards[0] + cards[1] + cards[2];             //@ begin
  let record = Math.abs(best - goal);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const sum = cards[i] + cards[j] + cards[k];      //@ add
        const away = sum < goal ? goal - sum : sum - goal;
        if (away < record || (away === record && sum < best)) {
          best = sum;                                    //@ better
          record = away;
        }
      }
    }
  }
  return best;                                           //@ end
}
`,
        java: `
class Solution {
  static int nearestSum(int[] cards, int goal) {
    int n = cards.length;
    int best = cards[0] + cards[1] + cards[2];           //@ begin
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        for (int k = j + 1; k < n; k++) {
          int sum = cards[i] + cards[j] + cards[k];      //@ add
          int away = Math.abs(sum - goal), record = Math.abs(best - goal);
          if (away < record || (away == record && sum < best)) {
            best = sum;                                  //@ better
          }
        }
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

int nearestSum(const vector<int>& cards, int goal) {
  int n = cards.size();
  int best = cards[0] + cards[1] + cards[2];             //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      for (int k = j + 1; k < n; k++) {
        int sum = cards[i] + cards[j] + cards[k];        //@ add
        int away = abs(sum - goal), record = abs(best - goal);
        if (away < record || (away == record && sum < best)) {
          best = sum;                                    //@ better
        }
      }
    }
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'search-the-third',
      name: 'Hold two, search the third by halving',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'There are n · (n − 1) / 2 pairs, and each of them costs one binary search. The sorted copy takes n places.',
      idea: ['Put the cards in order. Choose two of them. What is missing up to the goal is then one exact number.', 'Search for that number among the cards behind the second one, by halving. If it is not there, the search ends at a gap, and only the two cards beside this gap can be closest.'],
      right: 'With two cards fixed, the sum is closest when the third card is closest to the missing number. In a sorted list that is one of the two neighbours of the place where the number would stand. As the third card is only taken from behind the second, every group comes up once, with its smallest cards held.',
      use: 'When the two held cards follow other rules than the third. Then search the third among all cards allowed for it, not only behind the second. For the plain question the next way saves the search.',
      views: { sorted: { type: 'row', label: 'cards in order' }, sums: { type: 'line', label: 'sums' } },
      *steps({ cards, goal }) {
        const sorted = inOrder(cards), n = sorted.length, line = lineOf(cards, goal)
        let best = sorted[0] + sorted[1] + sorted[2], win = [0, 1, 2]
        yield { at: 'sort', say: `Wanted is the sum closest to ${goal}. Put the cards in order and begin with the first three, ${plus(...sorted.slice(0, 3))} = ${best}. That is ${off(best, goal)}.`, vars: { goal, best }, sorted: { cells: sorted, tone: { good: [0, 1, 2] } }, sums: line(best) }
        for (let i = 0; i < n - 2; i++) for (let j = i + 1; j < n - 1; j++) {
          const need = goal - sorted[i] - sorted[j]
          let k = j + 1
          while (k < n && sorted[k] < need) k++
          const near = [k - 1, k].filter((x) => x > j && x < n), sumOf = (x) => sorted[i] + sorted[j] + sorted[x]
          const pick = near.reduce((a, b) => (closer(sumOf(b), sumOf(a), goal) ? b : a)), sum = sumOf(pick), better = closer(sum, best, goal)
          if (better) { best = sum; win = [i, j, pick] }
          yield {
            at: better ? ['search', 'better'] : 'search',
            say: `${sorted[i]} and ${sorted[j]} need ${need}. ${sorted[pick] === need ? 'It is there' : `Closest is ${sorted[pick]}`}, the sum is ${sum}, ${off(sum, goal)}. ${better ? 'Keep it.' : sum === best ? 'That is no news.' : `${best} stays.`}`,
            vars: { goal, best, need },
            sorted: { cells: sorted, at: { i, j }, tone: { gone: range(0, j).filter((x) => x !== i), now: [i, j], [better ? 'good' : 'bad']: [pick], pair: near.filter((x) => x !== pick) } },
            sums: line(best, sum, better ? { good: [sum] } : { bad: sum === best ? [] : [sum] }),
          }
        }
        yield { at: 'end', say: `Every pair has looked for its third card. The closest sum is ${best}.`, vars: { goal, best }, sorted: { cells: sorted, tone: { good: win } }, sums: line(best, null, { good: [best] }) }
        return best
      },
      code: {
        python: `
from bisect import bisect_left

def nearest_sum(cards, goal):
    cards = sorted(cards)                                   #@ sort
    n, best = len(cards), sum(cards[:3])                    #@ sort
    for i in range(n - 2):
        for j in range(i + 1, n - 1):
            need = goal - cards[i] - cards[j]               #@ search
            k = bisect_left(cards, need, j + 1)             #@ search
            for spot in (k - 1, k):
                if spot <= j or spot >= n:
                    continue
                total = cards[i] + cards[j] + cards[spot]
                away, record = abs(total - goal), abs(best - goal)
                if away < record or (away == record and total < best):
                    best = total                            #@ better
    return best                                             #@ end
`,
        js: `
function nearestSum(cards, goal) {
  const sorted = [...cards].sort((a, b) => a - b);         //@ sort
  const n = sorted.length;
  let best = sorted[0] + sorted[1] + sorted[2];            //@ sort
  for (let i = 0; i < n - 2; i++) {
    for (let j = i + 1; j < n - 1; j++) {
      const need = goal - sorted[i] - sorted[j];           //@ search
      let lo = j + 1, hi = n;
      while (lo < hi) {                                    //@ search
        const mid = (lo + hi) >> 1;
        if (sorted[mid] < need) lo = mid + 1;
        else hi = mid;
      }
      for (let k = Math.max(j + 1, lo - 1); k <= lo && k < n; k++) {
        const sum = sorted[i] + sorted[j] + sorted[k];
        const away = Math.abs(sum - goal), record = Math.abs(best - goal);
        if (away < record || (away === record && sum < best)) {
          best = sum;                                      //@ better
        }
      }
    }
  }
  return best;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int nearestSum(int[] cards, int goal) {
    int[] sorted = cards.clone();
    Arrays.sort(sorted);                                   //@ sort
    int n = sorted.length;
    int best = sorted[0] + sorted[1] + sorted[2];          //@ sort
    for (int i = 0; i < n - 2; i++) {
      for (int j = i + 1; j < n - 1; j++) {
        int need = goal - sorted[i] - sorted[j];           //@ search
        int at = Arrays.binarySearch(sorted, j + 1, n, need);  //@ search
        if (at < 0) at = -at - 1;
        for (int k = Math.max(j + 1, at - 1); k <= at && k < n; k++) {
          int sum = sorted[i] + sorted[j] + sorted[k];
          int away = Math.abs(sum - goal), record = Math.abs(best - goal);
          if (away < record || (away == record && sum < best)) {
            best = sum;                                    //@ better
          }
        }
      }
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int nearestSum(vector<int> cards, int goal) {
  sort(cards.begin(), cards.end());                        //@ sort
  int n = cards.size(), best = cards[0] + cards[1] + cards[2];  //@ sort
  for (int i = 0; i < n - 2; i++) {
    for (int j = i + 1; j < n - 1; j++) {
      int need = goal - cards[i] - cards[j];               //@ search
      int at = lower_bound(cards.begin() + j + 1, cards.end(), need)  //@ search
               - cards.begin();
      for (int k = max(j + 1, at - 1); k <= at && k < n; k++) {
        int sum = cards[i] + cards[j] + cards[k];
        int away = abs(sum - goal), record = abs(best - goal);
        if (away < record || (away == record && sum < best)) {
          best = sum;                                      //@ better
        }
      }
    }
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'close-in',
      name: 'Sort, hold one, close in from both ends',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each held card the two ends take at most n steps together. Sorting before costs less than that. The sorted copy takes n places.',
      idea: [
        'Put the cards in order and hold them one after the other as the smallest of the three. One finger stands right behind the held card, one on the last card.',
        'Add the three. If the sum is closer than the best one, keep it. Then ask on which side of the goal it lies: too small, and the left finger moves up, too large, and the right one moves down.',
        'If the goal is hit exactly, stop at once. Nothing can be closer.',
      ],
      right: 'Say the sum is too small. The left card already has the largest partner that is left. With any other it would make a sum that is as small or smaller, and so not closer. It can go without losing anything. If the sum is too large, the same holds for the right card. So each sum that is skipped is no better than one that was looked at.',
      use: 'The usual choice, and the same walk as for sums that have to fit exactly. Only the comparison is new.',
      views: { sorted: { type: 'row', label: 'cards in order' }, sums: { type: 'line', label: 'sums' } },
      *steps({ cards, goal }) {
        const sorted = inOrder(cards), n = sorted.length, line = lineOf(cards, goal)
        let best = sorted[0] + sorted[1] + sorted[2], win = [0, 1, 2]
        yield { at: 'sort', say: `Wanted is the sum closest to ${goal}. Put the cards in order. The first three make ${best}, ${off(best, goal)}. That is the sum to beat.`, vars: { goal, best }, sorted: { cells: sorted, tone: { good: [0, 1, 2] } }, sums: line(best) }
        for (let i = 0; i < n - 2; i++) {
          let lo = i + 1, hi = n - 1
          while (lo < hi) {
            const sum = sorted[i] + sorted[lo] + sorted[hi], better = closer(sum, best, goal), move = sum < goal ? 'small' : sum > goal ? 'large' : 'exact'
            if (better) { best = sum; win = [i, lo, hi] }
            yield {
              at: ['add', ...(better ? ['better'] : []), move],
              say: `${plus(sorted[i], sorted[lo], sorted[hi])} = ${sum}, ${off(sum, goal)}${better ? ' and the best so far' : ''}. ${move === 'small' ? `Too small even with ${sorted[hi]}, the largest one left, so ${sorted[lo]} goes.` : move === 'large' ? `Too large even with ${sorted[lo]}, the smallest one left, so ${sorted[hi]} goes.` : 'Nothing can be closer.'}`,
              vars: { goal, best, sum },
              sorted: { cells: sorted, at: { i, lo, hi }, tone: { gone: range(0, n).filter((x) => x !== i && (x < lo || x > hi)), now: [i], ...(better ? { good: [lo, hi] } : { pair: [lo, hi] }) } },
              sums: line(best, sum, better ? { good: [sum] } : { bad: sum === best ? [] : [sum] }),
            }
            if (move === 'exact') return sum
            if (move === 'small') lo++
            else hi--
          }
        }
        yield { at: 'end', say: `Every card was held once, as long as two stood behind it. The closest sum is ${best}.`, vars: { goal, best }, sorted: { cells: sorted, tone: { good: win } }, sums: line(best, null, { good: [best] }) }
        return best
      },
      code: {
        python: `
def nearest_sum(cards, goal):
    cards = sorted(cards)                                   #@ sort
    best = cards[0] + cards[1] + cards[2]                   #@ sort
    for i in range(len(cards) - 2):
        lo, hi = i + 1, len(cards) - 1
        while lo < hi:
            total = cards[i] + cards[lo] + cards[hi]        #@ add
            away, record = abs(total - goal), abs(best - goal)
            if away < record or (away == record and total < best):
                best = total                                #@ better
            if total < goal:
                lo += 1                                     #@ small
            elif total > goal:
                hi -= 1                                     #@ large
            else:
                return total                                #@ exact
    return best                                             #@ end
`,
        js: `
function nearestSum(cards, goal) {
  const sorted = [...cards].sort((a, b) => a - b);         //@ sort
  let best = sorted[0] + sorted[1] + sorted[2];            //@ sort
  for (let i = 0; i < sorted.length - 2; i++) {
    let lo = i + 1, hi = sorted.length - 1;
    while (lo < hi) {
      const sum = sorted[i] + sorted[lo] + sorted[hi];     //@ add
      const away = Math.abs(sum - goal), record = Math.abs(best - goal);
      if (away < record || (away === record && sum < best)) {
        best = sum;                                        //@ better
      }
      if (sum < goal) lo++;                                //@ small
      else if (sum > goal) hi--;                           //@ large
      else return sum;                                     //@ exact
    }
  }
  return best;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int nearestSum(int[] cards, int goal) {
    int[] sorted = cards.clone();
    Arrays.sort(sorted);                                   //@ sort
    int best = sorted[0] + sorted[1] + sorted[2];          //@ sort
    for (int i = 0; i < sorted.length - 2; i++) {
      int lo = i + 1, hi = sorted.length - 1;
      while (lo < hi) {
        int sum = sorted[i] + sorted[lo] + sorted[hi];     //@ add
        int away = Math.abs(sum - goal), record = Math.abs(best - goal);
        if (away < record || (away == record && sum < best)) {
          best = sum;                                      //@ better
        }
        if (sum < goal) lo++;                              //@ small
        else if (sum > goal) hi--;                         //@ large
        else return sum;                                   //@ exact
      }
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int nearestSum(vector<int> cards, int goal) {
  sort(cards.begin(), cards.end());                        //@ sort
  int n = cards.size(), best = cards[0] + cards[1] + cards[2];  //@ sort
  for (int i = 0; i < n - 2; i++) {
    int lo = i + 1, hi = n - 1;
    while (lo < hi) {
      int sum = cards[i] + cards[lo] + cards[hi];          //@ add
      int away = abs(sum - goal), record = abs(best - goal);
      if (away < record || (away == record && sum < best)) {
        best = sum;                                        //@ better
      }
      if (sum < goal) lo++;                                //@ small
      else if (sum > goal) hi--;                           //@ large
      else return sum;                                     //@ exact
    }
  }
  return best;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never lets the sum go above the goal',
      js: `
function nearestSum(cards, goal) {
  cards.sort((a, b) => a - b);
  let best = cards[0] + cards[1] + cards[2];
  for (let i = 0; i < cards.length; i++)
    for (let j = i + 1; j < cards.length; j++)
      for (let k = j + 1; k < cards.length; k++) {
        const sum = cards[i] + cards[j] + cards[k];
        if (sum <= goal && sum > best) best = sum;
      }
  return best;
}
`,
    },
    {
      name: 'Begins with 0 as the best sum',
      js: `
function nearestSum(cards, goal) {
  cards.sort((a, b) => a - b);
  let best = 0;
  for (let i = 0; i < cards.length - 2; i++) {
    let lo = i + 1, hi = cards.length - 1;
    while (lo < hi) {
      const sum = cards[i] + cards[lo] + cards[hi];
      const away = Math.abs(sum - goal), record = Math.abs(best - goal);
      if (away < record || (away === record && sum < best)) best = sum;
      if (sum < goal) lo++; else hi--;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the sum that was found first when two are equally close',
      js: `
function nearestSum(cards, goal) {
  cards.sort((a, b) => b - a);
  let best = cards[0] + cards[1] + cards[2];
  for (let i = 0; i < cards.length; i++)
    for (let j = i + 1; j < cards.length; j++)
      for (let k = j + 1; k < cards.length; k++) {
        const sum = cards[i] + cards[j] + cards[k];
        if (Math.abs(sum - goal) < Math.abs(best - goal)) best = sum;
      }
  return best;
}
`,
    },
    {
      name: 'Lays the held card a second time',
      js: `
function nearestSum(cards, goal) {
  cards.sort((a, b) => a - b);
  let best = cards[0] + cards[1] + cards[2];
  for (let i = 0; i < cards.length; i++) {
    let lo = 0, hi = cards.length - 1;
    while (lo < hi) {
      const sum = cards[i] + cards[lo] + cards[hi];
      const away = Math.abs(sum - goal), record = Math.abs(best - goal);
      if (away < record || (away === record && sum < best)) best = sum;
      if (sum < goal) lo++; else hi--;
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Treating the goal as a limit', text: 'Going above the goal is allowed. Compare the distances without their sign, then 1 too much beats 2 too little.', wrong: 'Never lets the sum go above the goal', shows: { cards: [1, 2, 3, 9], goal: 11 } },
    { title: 'A first value that no cards make', text: 'If `best` begins with 0, this 0 may stay to the end, although three cards never add up to it. Begin with the sum of three real cards.', wrong: 'Begins with 0 as the best sum', shows: { cards: [5, 6, 7], goal: 2 } },
    { title: 'Forgetting the rule for a tie', text: 'One sum 3 below and one 3 above are equally close. Which one is met first depends on the order of the cards, so the comparison has to decide it.', wrong: 'Keeps the sum that was found first when two are equally close', shows: { cards: [0, 1, 2, 4], goal: 4 } },
    { title: 'Using a card twice', text: 'The two fingers may only move behind the held card. If they begin at the front of the list, one of them can come to stand on the card you already hold.', wrong: 'Lays the held card a second time', shows: { cards: [1, 5, 20], goal: 7 } },
    { title: 'Stepping over sums that are not better', text: 'A finger moves because of the side on which the sum lies, not because the sum was better or worse. On the way to the best sum there can be worse ones.' },
  ],
  questions: [
    { q: 'Why can the search stop when the goal is hit?', a: 'A distance of 0 cannot be beaten. In all other cases every card has to be held once, because the best sum can come at the very end.' },
    { q: 'Do I have to step over equal cards?', a: 'No. Here only the best sum counts, so it does no harm to see the same one again. You may skip a held card that is equal to the one before, that saves time.' },
    { q: 'What changes if I want the three cards as well?', a: 'Keep them together with `best` each time it changes. If several groups make the same sum, any of them will do, or you need one more rule.' },
    { q: 'Is there a faster way than n²?', a: 'No way is known that is much faster. If the numbers are small, sums can be marked in a table instead, but then the time depends on the size of the numbers.' },
  ],
  related: ['three-numbers-with-sum-zero', 'pair-sum-in-a-sorted-list', 'where-would-it-be-inserted'],
}
