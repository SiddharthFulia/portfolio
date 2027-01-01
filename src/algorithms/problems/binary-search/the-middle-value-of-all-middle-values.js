const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const num = (x) => `${x}`.replace('-', '−')
const rising = (list) => [...list].sort((a, b) => a - b)
const middle = (list) => rising(list)[list.length >> 1]
const stretches = (n) => (n === 1 ? '1 stretch' : `${n} stretches`)
const axes = (n) => ({ top: range(0, n).map(String), left: range(0, n).map(String) })
const cellsOf = (n) => range(0, n).flatMap((a) => range(a, n).map((b) => [a, b]))
const triangle = (n, f) => range(0, n).map((a) => range(0, n).map((b) => (b < a ? '' : f(a, b))))
const cardsOf = (points) => triangle(points.length, (a, b) => middle(points.slice(a, b + 1)))
const sumsOf = (points, x) => triangle(points.length, (a, b) => points.slice(a, b + 1).reduce((s, p) => s + (p >= x ? 1 : -1), 0))
const pathOf = (points, x) => { let h = 0; return [[0, 0], ...points.map((p, i) => [i + 1, (h += p >= x ? 1 : -1)])] }
const sides = (points, x) => ({ pair: points.flatMap((p, i) => (p >= x ? [i] : [])), gone: points.flatMap((p, i) => (p >= x ? [] : [i])) })

export default {
  rank: 8023,
  title: 'The middle value of all middle values',
  known: ['binary search on the answer', 'prefix sums of +1 and −1'],
  also: ['median of medians of all subarrays', 'median of subarray medians', 'overall median of every contiguous part'],
  level: 'very hard',
  sections: ['arrays', 'range-queries'],
  parts: { 'binary-search': 'k-th-of-many' },
  tags: ['binary search', 'prefix sums', 'counting'],
  topics: ['searching', 'arrays'],
  about: 'Note the middle value of every stretch of a list, then take the middle one of all notes. Two medians at once turn into one count.',

  task: [
    'A player writes down the points of each game in `points`. Lost games can give negative points. Now every stretch of games in a row gets a card, from single games up to the whole list, and on the card stands the middle value of its points.',
    'The middle value is found by sorting: it is the one in the middle, and when there are two of them, the larger one.',
    'In the end all cards are sorted too, and the middle card is taken by the same rule. Return the number on it.',
  ],
  call: {
    name: 'middleOfMiddles',
    takes: { points: { type: 'int[]', label: 'Points of each game', min: -1000000, max: 1000000, least: 1, upTo: 100000, most: 7 } },
    gives: 'int',
  },
  examples: [
    { in: { points: [1, 6, 3, 9, 4] }, out: 6, why: 'The 15 cards show 1, 3, 3, 4, 4, 4, six times 6 and three times 9. Number 8 of them is a 6, although the middle one of the five games is 4.' },
    { in: { points: [4, 9] }, out: 9, why: 'The cards are 4 and 9 for the single games and 9 for both together, since the larger of two counts. Of 4, 9, 9 the middle one is 9.' },
    { in: { points: [-2, 7, 0, -5] }, out: 0, why: 'The ten cards in order: −5, −2, 0, 0, 0, 0, 0, 7, 7, 7. Two stand in the middle, number 5 and number 6, and both are 0.' },
  ],
  limits: [
    { is: '1 to 100,000 games', so: 'That makes up to 5 billion cards. They can neither be written nor stored, and even their number does not fit into 32 bits.' },
    { is: 'Points from -1,000,000 to 1,000,000', so: 'Every card shows one of the values from the list. So you only ever have to search among these.' },
  ],
  hints: [
    'Do not look for the middle card. Take one value x and ask how many cards show x or more. When are these at least half of all cards?',
    'For the card of one stretch its middle value need not be known either. Write +1 for every game with x or more and −1 for the others. What does the sum of the stretch tell?',
    'Draw the running total of +1 and −1 as a path. A stretch is then two points of this path, and you count pairs in which the later point is not lower. The path moves by one step at a time, and that makes the count quick.',
  ],
  asks: {
    views: { points: { type: 'row', label: 'points' }, cards: { type: 'grid', label: 'cards: row first game, column last game', look: 'table' } },
    *steps({ points }) {
      const n = points.length, all = cardsOf(points), none = triangle(n, () => ''), draw = (cells) => none.map((row, a) => row.map((_, b) => (cells.some(([x, y]) => x === a && y === b) ? all[a][b] : '')))
      yield { say: 'Five games. Each stretch of games in a row gets a card with its middle value.', vars: {}, points: { cells: points }, cards: { ...axes(n), rows: none, tone: {} } }
      yield { say: 'Games 1 to 3, counted from 0, have 6, 3 and 9. Sorted that is 3, 6, 9, so this card shows 6.', vars: {}, points: { cells: points, tone: { now: [1, 2, 3] }, span: { stretch: [1, 3] } }, cards: { ...axes(n), rows: draw([[1, 3]]), tone: { now: [[1, 3]] } } }
      yield { say: 'Games 0 to 3 are four: 1, 3, 6, 9. With 3 and 6 in the middle the larger one counts, 6 again.', vars: {}, points: { cells: points, tone: { now: [0, 1, 2, 3] }, span: { stretch: [0, 3] } }, cards: { ...axes(n), rows: draw([[1, 3], [0, 3]]), tone: { now: [[0, 3]] } } }
      yield { say: 'All five games together have the middle value 4. But that is only one card of 15.', vars: {}, points: { cells: points, tone: { bad: range(0, n) }, span: { stretch: [0, 4] } }, cards: { ...axes(n), rows: draw(cellsOf(n)), tone: { bad: [[0, 4]] } } }
      yield { say: 'Now the cards in order: 1, 3, 3, 4, 4, 4, then six times 6 and three times 9. Number 8 of 15 is a 6. That is the answer.', vars: { answer: 6 }, points: { cells: points, tone: {}, span: {} }, cards: { ...axes(n), rows: all, tone: { good: cellsOf(n).filter(([a, b]) => all[a][b] === 6) } } }
    },
  },
  hidden: [
    { name: 'A single game', in: { points: [-5] }, breaks: 'A search that begins at 0. The only card shows −5.' },
    { name: 'Two games, the better one first', in: { points: [8, 2] }, breaks: 'Taking the lower of two middle values, or the average of both. The cards are 8, 8 and 2.', catches: ['Takes the lower of two middle values', 'Takes the average of two middle values'] },
    { name: 'All points equal', in: { points: [3, 3, 3, 3] }, breaks: 'Asking for more than x instead of x or more. Then no card at all seems to reach 3.' },
    { name: 'Low games at both ends', in: { points: [1, 1, 5, 5, 2] }, breaks: 'Taking the middle of the whole list, which is 2. The two 5s stand further inside and lie in more stretches.', catches: ['Takes the middle value of the whole list', 'Keeps only different cards'] },
    { name: 'One high value behind equal ones', in: { points: [1, 1, 1, 1, 4] }, breaks: 'Keeping equal cards only once. 13 of the 15 cards show 1, and each of them counts.', catches: ['Keeps only different cards'] },
    { name: 'Just short of half', in: { points: [2, 9, 5, 7, 4, 3] }, breaks: 'Pairing a point of the path with itself. 9 of 21 cards show 7 or more and 11 are needed, but six empty stretches would make up for it.', catches: ['Counts each point with itself', 'Counts games instead of cards'] },
    { name: 'Eight hundred games', size: 800, make: (r, n) => ({ points: r.ints(n, -1000000, 1000000) }), breaks: 'Mixing up the number of games and the number of cards. There are 320,400 cards here.', catches: ['Counts games instead of cards', 'Takes the middle value of the whole list'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going through all stretches, even if each takes only one addition. 5 billion for every guess are far too many.', catches: ['every-card', 'plus-and-minus'] },
    { name: 'Largest size, falling', size: 100000, make: 'worst', breaks: 'Keeping the games of each stretch sorted. Every new value is the lowest so far, and all others have to make room.', catches: ['every-card', 'plus-and-minus'] },
    { name: 'Largest size, low and high in turn', size: 100000, make: (r, n) => ({ points: range(0, n).map((i) => (i % 2 ? 1000000 : -1000000)) }), want: () => 1000000, breaks: 'The lower of two middle values. Every stretch with an even number of games has one of each, so it decides all of them.', catches: ['every-card', 'plus-and-minus'] },
    { name: 'Largest size, all alike', size: 100000, make: (r, n) => ({ points: Array(n).fill(r.int(-1000000, 1000000)) }), want: ({ points }) => points[0], breaks: 'Counting the cards in 32 bits. All 5,000,050,000 of them show the same value.', catches: ['every-card', 'plus-and-minus'] },
  ],
  random(r, n = r.int(1, 7)) {
    if (n > 7) return { points: r.ints(n, -1000000, 1000000) }
    return { points: r.ints(n, r.pick([0, 1, -9]), r.pick([3, 9])) }
  },
  // falling: in a sorted list each new value has to go to the very front
  worst(n) { return { points: range(0, n).map((i) => 900000 - 18 * i) } },

  approaches: [
    {
      id: 'every-card',
      name: 'Write every card and sort them',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are n² / 2 stretches, and keeping the values of each one sorted costs up to n moves for every new game. 1,000 games already need some 80 million moves.',
      idea: [
        'Fix the first game and let the last one move on. Keep the points between them in a sorted list and put each new value where it belongs. Then the middle value can be read off at once.',
        'Collect these values for all stretches, sort them, and take the one in the middle by the same rule.',
      ],
      right: 'This follows the task word for word. The sorted list holds exactly the games of the stretch, and at index count / 2, rounded down, stands the middle value or the larger one of two. The same index gives the middle card.',
      use: 'For short lists, and to check a quicker solution.',
      views: { points: { type: 'row', label: 'points' }, cards: { type: 'grid', label: 'cards: row first game, column last game', look: 'table' } },
      *steps({ points }) {
        const n = points.length, all = cardsOf(points), base = axes(n), list = rising(cellsOf(n).map(([a, b]) => all[a][b])), at = list.length >> 1, answer = list[at]
        yield { at: 'begin', say: `${n === 1 ? 'One game gives' : `${n} games give`} ${list.length === 1 ? 'one card' : `${list.length} cards`}. Go through the first games one by one.`, vars: {}, points: { cells: points }, cards: { ...base, rows: triangle(n, () => ''), tone: {} } }
        for (let a = 0; a < n; a++) yield { at: ['put', 'card'], say: `From game ${a}: ${all[a].slice(a).map(num).join(', ')}.${a === 0 && n > 1 ? ` For two games, ${num(points[0])} and ${num(points[1])}, the larger one counts.` : a === n - 1 && n > 1 ? ' The last game stands alone.' : a === 1 ? ` ${n === 3 ? 'Both' : `All ${n - 1}`} together have ${num(all[1][n - 1])} in the middle.` : ''}`, vars: { start: a }, points: { cells: points, tone: { now: range(a, n), gone: range(0, a) } }, cards: { ...base, rows: all.map((row, i) => row.map((x) => (i <= a ? x : ''))), tone: { now: range(a, n).map((b) => [a, b]) } } }
        const less = list.filter((x) => x < answer).length, same = list.filter((x) => x === answer).length
        yield { at: 'sort', say: `Sort the ${list.length === 1 ? 'card' : `${list.length} cards`}. ${list.length % 2 ? `Number ${at + 1} stands in the middle` : `Numbers ${at} and ${at + 1} stand in the middle, and the larger one counts`}.`, vars: { middle: at }, points: { cells: points, tone: {} }, cards: { ...base, rows: all, tone: { gone: cellsOf(n).filter(([a, b]) => all[a][b] < answer) } } }
        yield { at: 'done', say: `${less ? `${less} ${less === 1 ? 'card is' : 'cards are'} lower than ${num(answer)}` : `No card is lower than ${num(answer)}`}, and ${same} ${same === 1 ? 'shows' : 'show'} ${num(answer)}. So number ${at + 1} is ${num(answer)}.`, vars: { middle: at, answer }, cards: { ...base, rows: all, tone: { good: cellsOf(n).filter(([a, b]) => all[a][b] === answer), gone: cellsOf(n).filter(([a, b]) => all[a][b] < answer) } } }
        return answer
      },
      code: {
        python: `
from bisect import insort

def middle_of_middles(points):
    cards = []                                 #@ begin
    for start in range(len(points)):
        window = []
        for end in range(start, len(points)):
            insort(window, points[end])        #@ put
            cards.append(window[len(window) // 2])   #@ card
    cards.sort()                               #@ sort
    return cards[len(cards) // 2]              #@ done
`,
        js: `
function middleOfMiddles(points) {
  const cards = [];                            //@ begin
  for (let start = 0; start < points.length; start++) {
    const window = [];
    for (let end = start; end < points.length; end++) {
      let at = window.length;
      while (at > 0 && window[at - 1] > points[end]) {
        window[at] = window[at - 1];           //@ put
        at--;
      }
      window[at] = points[end];                //@ put
      cards.push(window[window.length >> 1]);  //@ card
    }
  }
  cards.sort((a, b) => a - b);                 //@ sort
  return cards[cards.length >> 1];             //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.Collections;

class Solution {
  static int middleOfMiddles(int[] points) {
    int n = points.length;
    ArrayList<Integer> cards = new ArrayList<>();   //@ begin
    for (int start = 0; start < n; start++) {
      int[] window = new int[n - start];
      for (int end = start; end < n; end++) {
        int at = end - start;
        while (at > 0 && window[at - 1] > points[end]) {
          window[at] = window[at - 1];           //@ put
          at--;
        }
        window[at] = points[end];                //@ put
        cards.add(window[(end - start + 1) / 2]);   //@ card
      }
    }
    Collections.sort(cards);                     //@ sort
    return cards.get(cards.size() / 2);          //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int middleOfMiddles(const vector<int>& points) {
  int n = points.size();
  vector<int> cards;                           //@ begin
  for (int start = 0; start < n; start++) {
    vector<int> window;
    for (int end = start; end < n; end++) {
      window.insert(upper_bound(window.begin(), window.end(), points[end]), points[end]);   //@ put
      cards.push_back(window[window.size() / 2]);   //@ card
    }
  }
  sort(cards.begin(), cards.end());            //@ sort
  return cards[cards.size() / 2];              //@ done
}
`,
      },
    },
    {
      id: 'plus-and-minus',
      name: 'Guess the value and add up plus and minus one',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'Only values from the list can be the answer, so halving needs log n guesses. Each one looks at all n² / 2 stretches, with one addition for each. 1,000 games take 5 million additions.',
      idea: [
        'Guess a value x and count the cards that show x or more. If they are at least half of all, the middle card shows x or more as well. So halve over the sorted values of the list.',
        'For this count nobody has to sort a stretch. Its middle value is x or more exactly when at least as many games reach x as stay below it. So write +1 and −1 and look at the sign of the sum.',
      ],
      right: 'Sort a stretch and take the value in the middle, the larger one of two. It is the lowest of the upper half. So it is x or more when the whole upper half is, and that means at least half of the values are x or more: the sum of +1 and −1 is not below 0. A higher x makes fewer cards reach it, so the answers turn from enough to too few only once. The last value with enough cards is the middle card.',
      use: 'When the list is short, or when another rule decides which stretches count, such as a smallest length. The rule goes into the inner loop.',
      views: { values: { type: 'row', label: 'sorted: the values of the list' }, points: { type: 'row', label: 'points', index: false }, sums: { type: 'grid', label: 'sum of +1 and −1 for each stretch', look: 'table' } },
      *steps({ points }) {
        const n = points.length, sorted = rising(points), total = (n * (n + 1)) / 2, need = total - (total >> 1), base = axes(n)
        let lo = 0, hi = n - 1, tries = 0
        yield { at: 'begin', say: `The answer is one of these values. ${n === 1 ? 'There is only one.' : `It is the highest one that at least ${need} of the ${total} cards reach.`}`, vars: { need, lo, hi }, values: { cells: sorted, at: { lo, hi } }, points: { cells: points }, sums: { ...base, rows: triangle(n, () => ''), tone: {} } }
        while (lo < hi) {
          const guess = (lo + hi + 1) >> 1, x = sorted[guess], sums = sumsOf(points, x), fits = cellsOf(n).filter(([a, b]) => sums[a][b] >= 0), many = fits.length
          if (!tries++) {
            yield { at: 'guess', say: `Guess ${num(x)}. Every game with ${num(x)} or more counts +1, all others −1.`, vars: { x, need }, values: { cells: sorted, at: { guess }, tone: { now: [guess] } }, points: { cells: points, tone: sides(points, x) }, sums: { ...base, rows: triangle(n, () => ''), tone: {} } }
            for (let a = 0; a < n; a++) {
              const row = sums[a].slice(a), good = row.filter((s) => s >= 0).length
              yield { at: ['add', ...(good ? ['fits'] : [])], say: `From game ${a}: ${row.map(num).join(', ')}. ${good === row.length ? `${good === 1 ? 'It is' : 'None is'} ${good === 1 ? 'not ' : ''}below 0, so ${good === 1 ? 'this card counts' : good === 2 ? 'both cards count' : `all ${good} cards count`}` : good ? `${good} of these ${good === 1 ? 'is' : 'are'} not below 0, so ${good === 1 ? 'one card shows' : `${good} cards show`} ${num(x)} or more` : `${row.length === 1 ? 'That is' : 'All are'} below 0, no card counts`}.`, vars: { x, many: fits.filter(([i]) => i <= a).length }, points: { cells: points, tone: sides(points, x), span: { row: [a, n - 1] } }, sums: { ...base, rows: sums.map((r, i) => r.map((s) => (i <= a ? s : ''))), tone: { good: fits.filter(([i]) => i <= a), now: cellsOf(n).filter(([i, b]) => i === a && sums[i][b] < 0) } } }
            }
          }
          const enough = many >= need
          if (enough) lo = guess; else hi = guess - 1
          yield { at: [...(tries === 1 ? [] : ['guess']), enough ? 'enough' : 'few'], say: `${tries === 1 ? '' : `Guess ${num(x)}. `}${many} of ${total} cards show ${num(x)} or more, and ${need} are needed. ${enough ? `So the answer is ${num(x)} or higher.` : `So the answer is lower than ${num(x)}.`}`, vars: { x, many, need, lo, hi }, values: { cells: sorted, at: { lo, hi }, tone: { [enough ? 'good' : 'bad']: [guess], gone: [...range(0, lo), ...range(hi + 1, n)].filter((i) => i !== guess) } }, points: { cells: points, tone: sides(points, x), span: {} }, sums: { ...base, rows: sums, tone: { [enough ? 'good' : 'bad']: fits } } }
        }
        yield { at: 'done', say: `Only one value is left: ${num(sorted[lo])}. It stands on the middle card.`, vars: { answer: sorted[lo] }, values: { cells: sorted, at: { lo }, tone: { good: [lo] } }, points: { cells: points, tone: sides(points, sorted[lo]), span: {} }, sums: { ...base, rows: sumsOf(points, sorted[lo]), tone: { good: cellsOf(n).filter(([a, b]) => sumsOf(points, sorted[lo])[a][b] >= 0) } } }
        return sorted[lo]
      },
      code: {
        python: `
def middle_of_middles(points):
    n, values = len(points), sorted(points)        #@ begin
    total = n * (n + 1) // 2
    need = total - total // 2                      #@ begin
    lo, hi = 0, n - 1
    while lo < hi:
        guess = (lo + hi + 1) // 2                 #@ guess
        if count_cards(points, values[guess]) >= need:
            lo = guess                             #@ enough
        else:
            hi = guess - 1                         #@ few
    return values[lo]                              #@ done

def count_cards(points, x):
    signs = [1 if p >= x else -1 for p in points]
    many = 0
    for start in range(len(points)):
        height = 0
        for end in range(start, len(points)):
            height += signs[end]                   #@ add
            if height >= 0:
                many += 1                          #@ fits
    return many
`,
        js: `
function middleOfMiddles(points) {
  const n = points.length, values = [...points].sort((a, b) => a - b);   //@ begin
  const total = (n * (n + 1)) / 2;
  const need = total - Math.floor(total / 2);      //@ begin
  let lo = 0, hi = n - 1;
  while (lo < hi) {
    const guess = (lo + hi + 1) >> 1;              //@ guess
    if (countCards(points, values[guess]) >= need) lo = guess;   //@ enough
    else hi = guess - 1;                           //@ few
  }
  return values[lo];                               //@ done
}

function countCards(points, x) {
  const signs = points.map((p) => (p >= x ? 1 : -1));
  let many = 0;
  for (let start = 0; start < signs.length; start++) {
    let height = 0;
    for (let end = start; end < signs.length; end++) {
      height += signs[end];                        //@ add
      if (height >= 0) many++;                     //@ fits
    }
  }
  return many;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int middleOfMiddles(int[] points) {
    int n = points.length;
    int[] values = points.clone();                   //@ begin
    Arrays.sort(values);                             //@ begin
    long total = (long) n * (n + 1) / 2;
    long need = total - total / 2;                   //@ begin
    int lo = 0, hi = n - 1;
    while (lo < hi) {
      int guess = (lo + hi + 1) / 2;                 //@ guess
      if (countCards(points, values[guess]) >= need) lo = guess;   //@ enough
      else hi = guess - 1;                           //@ few
    }
    return values[lo];                               //@ done
  }

  static long countCards(int[] points, int x) {
    int n = points.length;
    int[] signs = new int[n];
    for (int i = 0; i < n; i++) signs[i] = points[i] >= x ? 1 : -1;
    long many = 0;
    for (int start = 0; start < n; start++) {
      int height = 0;
      for (int end = start; end < n; end++) {
        height += signs[end];                        //@ add
        if (height >= 0) many++;                     //@ fits
      }
    }
    return many;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countCards(const vector<int>& points, int x) {
  int n = points.size();
  vector<int> signs(n);
  for (int i = 0; i < n; i++) signs[i] = points[i] >= x ? 1 : -1;
  long long many = 0;
  for (int start = 0; start < n; start++) {
    int height = 0;
    for (int end = start; end < n; end++) {
      height += signs[end];                        //@ add
      if (height >= 0) many++;                     //@ fits
    }
  }
  return many;
}

int middleOfMiddles(const vector<int>& points) {
  int n = points.size();
  vector<int> values = points;                     //@ begin
  sort(values.begin(), values.end());              //@ begin
  long long total = (long long)n * (n + 1) / 2;
  long long need = total - total / 2;              //@ begin
  int lo = 0, hi = n - 1;
  while (lo < hi) {
    int guess = (lo + hi + 1) / 2;                 //@ guess
    if (countCards(points, values[guess]) >= need) lo = guess;   //@ enough
    else hi = guess - 1;                           //@ few
  }
  return values[lo];                               //@ done
}
`,
      },
    },
    {
      id: 'walk-the-path',
      name: 'Turn the list into a path and count as you walk',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each guess is a single walk with a few additions per game. 100,000 games need 17 guesses, so fewer than 2 million steps instead of 85 billion.',
      idea: [
        'Draw +1 and −1 as a path that goes up or down by one at each game. The sum of a stretch is the height at its end minus the height before its beginning. So a card counts when the later of two points is **not lower** than the earlier one.',
        'For each new point you need the number of earlier points at its height or below. Keep this number, `below`, and how many points lie at each height, `seen`.',
        'The path moves by a single level. One step up lets in just the points at the new height. One step down loses just those at the old height. So `below` is put right with one addition, where an arbitrary list would need a Fenwick tree.',
      ],
      right: 'Every stretch belongs to one pair of points, its end and the point before its start, and every such pair to one stretch. So counting pairs with the later point not lower counts the cards with x or more. `below` starts out right with the first point. When the height changes by one, exactly the points of one level change sides, and these are added or taken off. So it stays right at every step, and the sum over all points is the count.',
      use: 'Whenever stretches are judged by more of this or more of that: votes, wins and losses, zeros and ones. If steps can be larger than one, take a Fenwick tree for the heights.',
      views: { values: { type: 'row', label: 'sorted: the values of the list' }, points: { type: 'row', label: 'points', index: false }, path: { type: 'plane', label: 'the path: up for x or more, down for less' } },
      *steps({ points }) {
        const n = points.length, sorted = rising(points), total = (n * (n + 1)) / 2, need = total - (total >> 1)
        const lines = (to) => range(0, to).map((i) => [i, i + 1]), lower = (path, j) => range(0, j).filter((i) => path[i][1] <= path[j][1])
        let lo = 0, hi = n - 1, tries = 0
        yield { at: 'begin', say: n === 1 ? 'One game makes one card, so there is nothing to search.' : `${total} cards, so at least ${need} have to show x or more. Look for the highest value x of the list with that many.`, vars: { need, lo, hi }, values: { cells: sorted, at: { lo, hi } }, points: { cells: points }, path: { points: [[0, 0]], lines: [], tone: {} } }
        while (lo < hi) {
          const guess = (lo + hi + 1) >> 1, x = sorted[guess], path = pathOf(points, x)
          let many = 0
          if (!tries++) {
            yield { at: ['guess', 'start'], say: `Guess ${num(x)}. The path begins at height 0. Games with ${num(x)} or more go up, the others down.`, vars: { x, many: 0 }, values: { cells: sorted, at: { guess }, tone: { now: [guess] } }, points: { cells: points, tone: sides(points, x) }, path: { points: path, lines: lines(n), tone: { now: [0] } } }
            for (let j = 1; j <= n; j++) {
              const under = lower(path, j), up = points[j - 1] >= x, m = under.length
              many += m
              yield { at: [up ? 'up' : 'down', 'pairs', 'note'], say: `Game ${j - 1}, ${num(points[j - 1])}: ${up ? 'up' : 'down'} to ${num(path[j][1])}. ${m ? `${m === j ? (m === 1 ? 'The earlier point is' : m === 2 ? 'Both earlier points are' : `All ${m} earlier points are`) : `${m} of ${j} earlier points ${m === 1 ? 'is' : 'are'}`} not higher: ${m} more, ${many} in all.` : `${j === 1 ? 'The earlier point is' : j === 2 ? 'Both earlier points are' : `All ${j} earlier points are`} higher, so no card ends here that counts.`}`, vars: { x, height: path[j][1], below: m, many }, points: { cells: points, tone: sides(points, x), at: { game: j - 1 } }, path: { points: path, lines: lines(n), tone: { now: [j], good: under, gone: range(j + 1, n + 1) } } }
            }
          } else for (let j = 1; j <= n; j++) many += lower(path, j).length
          const enough = many >= need
          if (enough) lo = guess; else hi = guess - 1
          yield { at: [...(tries === 1 ? [] : ['guess']), enough ? 'enough' : 'few'], say: `${tries === 1 ? '' : `Guess ${num(x)} and walk again. `}${many} cards show ${num(x)} or more. ${enough ? `That is not fewer than ${need}, so the answer is ${num(x)} or higher.` : `${need} are needed, so the answer is lower.`}`, vars: { x, many, need, lo, hi }, values: { cells: sorted, at: { lo, hi }, tone: { [enough ? 'good' : 'bad']: [guess], gone: [...range(0, lo), ...range(hi + 1, n)].filter((i) => i !== guess) } }, points: { cells: points, tone: sides(points, x), at: {} }, path: { points: path, lines: lines(n), tone: {} } }
        }
        yield { at: 'done', say: `lo and hi have met at ${num(sorted[lo])}. That is the number on the middle card.`, vars: { answer: sorted[lo] }, values: { cells: sorted, at: { lo }, tone: { good: [lo] } }, points: { cells: points, tone: sides(points, sorted[lo]) }, path: { points: pathOf(points, sorted[lo]), lines: lines(n), tone: {} } }
        return sorted[lo]
      },
      code: {
        python: `
def middle_of_middles(points):
    n, values = len(points), sorted(points)        #@ begin
    total = n * (n + 1) // 2
    need = total - total // 2                      #@ begin
    lo, hi = 0, n - 1
    while lo < hi:
        guess = (lo + hi + 1) // 2                 #@ guess
        if count_cards(points, values[guess]) >= need:
            lo = guess                             #@ enough
        else:
            hi = guess - 1                         #@ few
    return values[lo]                              #@ done

def count_cards(points, x):
    height = len(points)
    seen = [0] * (2 * height + 1)                  #@ start
    seen[height] = 1                               #@ start
    below, many = 1, 0                             #@ start
    for p in points:
        if p >= x:
            height += 1                            #@ up
            below += seen[height]                  #@ up
        else:
            below -= seen[height]                  #@ down
            height -= 1                            #@ down
        many += below                              #@ pairs
        seen[height] += 1                          #@ note
        below += 1                                 #@ note
    return many
`,
        js: `
function middleOfMiddles(points) {
  const n = points.length, values = [...points].sort((a, b) => a - b);   //@ begin
  const total = (n * (n + 1)) / 2;
  const need = total - Math.floor(total / 2);      //@ begin
  let lo = 0, hi = n - 1;
  while (lo < hi) {
    const guess = (lo + hi + 1) >> 1;              //@ guess
    if (countCards(points, values[guess]) >= need) lo = guess;   //@ enough
    else hi = guess - 1;                           //@ few
  }
  return values[lo];                               //@ done
}

function countCards(points, x) {
  let height = points.length, below = 1, many = 0;   //@ start
  const seen = new Uint32Array(2 * height + 1);    //@ start
  seen[height] = 1;                                //@ start
  for (const p of points) {
    if (p >= x) {
      height++;                                    //@ up
      below += seen[height];                       //@ up
    } else {
      below -= seen[height];                       //@ down
      height--;                                    //@ down
    }
    many += below;                                 //@ pairs
    seen[height]++;                                //@ note
    below++;                                       //@ note
  }
  return many;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int middleOfMiddles(int[] points) {
    int n = points.length;
    int[] values = points.clone();                   //@ begin
    Arrays.sort(values);                             //@ begin
    long total = (long) n * (n + 1) / 2;
    long need = total - total / 2;                   //@ begin
    int lo = 0, hi = n - 1;
    while (lo < hi) {
      int guess = (lo + hi + 1) / 2;                 //@ guess
      if (countCards(points, values[guess]) >= need) lo = guess;   //@ enough
      else hi = guess - 1;                           //@ few
    }
    return values[lo];                               //@ done
  }

  static long countCards(int[] points, int x) {
    int height = points.length, below = 1;           //@ start
    int[] seen = new int[2 * height + 1];            //@ start
    seen[height] = 1;                                //@ start
    long many = 0;
    for (int p : points) {
      if (p >= x) {
        height++;                                    //@ up
        below += seen[height];                       //@ up
      } else {
        below -= seen[height];                       //@ down
        height--;                                    //@ down
      }
      many += below;                                 //@ pairs
      seen[height]++;                                //@ note
      below++;                                       //@ note
    }
    return many;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countCards(const vector<int>& points, int x) {
  int height = points.size(), below = 1;           //@ start
  vector<int> seen(2 * height + 1, 0);             //@ start
  seen[height] = 1;                                //@ start
  long long many = 0;
  for (int p : points) {
    if (p >= x) {
      height++;                                    //@ up
      below += seen[height];                       //@ up
    } else {
      below -= seen[height];                       //@ down
      height--;                                    //@ down
    }
    many += below;                                 //@ pairs
    seen[height]++;                                //@ note
    below++;                                       //@ note
  }
  return many;
}

int middleOfMiddles(const vector<int>& points) {
  int n = points.size();
  vector<int> values = points;                     //@ begin
  sort(values.begin(), values.end());              //@ begin
  long long total = (long long)n * (n + 1) / 2;
  long long need = total - total / 2;              //@ begin
  int lo = 0, hi = n - 1;
  while (lo < hi) {
    int guess = (lo + hi + 1) / 2;                 //@ guess
    if (countCards(points, values[guess]) >= need) lo = guess;   //@ enough
    else hi = guess - 1;                           //@ few
  }
  return values[lo];                               //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the middle value of the whole list',
      js: `
function middleOfMiddles(points) {
  const values = [...points].sort((a, b) => a - b);
  return values[values.length >> 1];
}
`,
    },
    {
      name: 'Takes the average of two middle values',
      js: `
function middleOfMiddles(points) {
  const middle = (list) => {
    const sorted = [...list].sort((a, b) => a - b), at = sorted.length >> 1;
    return sorted.length % 2 ? sorted[at] : Math.floor((sorted[at - 1] + sorted[at]) / 2);
  };
  const cards = [];
  for (let start = 0; start < points.length; start++) {
    for (let end = start; end < points.length; end++) cards.push(middle(points.slice(start, end + 1)));
  }
  return middle(cards);
}
`,
    },
    {
      name: 'Takes the lower of two middle values',
      js: `
function middleOfMiddles(points) {
  const middle = (list) => [...list].sort((a, b) => a - b)[(list.length - 1) >> 1];
  const cards = [];
  for (let start = 0; start < points.length; start++) {
    for (let end = start; end < points.length; end++) cards.push(middle(points.slice(start, end + 1)));
  }
  return middle(cards);
}
`,
    },
    {
      name: 'Counts games instead of cards',
      js: `
function middleOfMiddles(points) {
  const n = points.length, values = [...points].sort((a, b) => a - b);
  const need = Math.ceil(n / 2);
  let lo = 0, hi = n - 1;
  while (lo < hi) {
    const guess = (lo + hi + 1) >> 1, seen = new Array(2 * n + 1).fill(0);
    let height = n, below = 1, many = 0;
    seen[n] = 1;
    for (const p of points) {
      if (p >= values[guess]) below += seen[++height];
      else below -= seen[height--];
      many += below++;
      seen[height]++;
    }
    if (many >= need) lo = guess;
    else hi = guess - 1;
  }
  return values[lo];
}
`,
    },
    {
      name: 'Counts each point with itself',
      js: `
function middleOfMiddles(points) {
  const n = points.length, values = [...points].sort((a, b) => a - b);
  const total = (n * (n + 1)) / 2, need = total - Math.floor(total / 2);
  let lo = 0, hi = n - 1;
  while (lo < hi) {
    const guess = (lo + hi + 1) >> 1, seen = new Array(2 * n + 1).fill(0);
    let height = n, below = 1, many = 0;
    seen[n] = 1;
    for (const p of points) {
      if (p >= values[guess]) below += seen[++height];
      else below -= seen[height--];
      many += ++below;
      seen[height]++;
    }
    if (many >= need) lo = guess;
    else hi = guess - 1;
  }
  return values[lo];
}
`,
    },
    {
      name: 'Keeps only different cards',
      js: `
function middleOfMiddles(points) {
  const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
  const cards = new Set();
  for (let start = 0; start < points.length; start++) {
    for (let end = start; end < points.length; end++) cards.add(middle(points.slice(start, end + 1)));
  }
  return middle([...cards]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the middle of the whole list', text: 'The middle of the middles is not the middle of the list. A game in the centre of the list lies in many more stretches than one at the edge, so where a value stands matters.', wrong: 'Takes the middle value of the whole list', shows: { points: [1, 6, 3, 9, 4] } },
    { title: 'Treating an even count wrongly', text: 'With two values in the middle the larger one counts. That is why a sum of exactly 0 belongs to the cards with x or more. Whoever asks for a sum above 0 takes the lower one.', wrong: 'Takes the lower of two middle values', shows: { points: [4, 9] } },
    { title: 'Comparing with the wrong number', text: 'The guess is judged by the number of cards, n · (n + 1) / 2, and half of that. n / 2 is the number you know from the median of a list, and here it is far too small.', wrong: 'Counts games instead of cards', shows: { points: [1, 6, 3, 9, 4] } },
    { title: 'Pairing a point with itself', text: 'A point and itself make an empty stretch, which has no card. Add `below` to the count first, and only then note the new point.', wrong: 'Counts each point with itself', shows: { points: [1, 6, 3, 9, 4] } },
    { title: 'Counting in 32 bits', text: '100,000 games have 5,000,050,000 stretches. In Java and C++ the count, the total and the half of it have to be `long` or `long long`, and n must be converted before it is multiplied.' },
  ],
  questions: [
    { q: 'Why may the search stay within the values of the list?', a: 'Every middle value is one of the values in its stretch, and the middle card is one of the cards. So the answer stands in the list. Halving over the sorted list needs 17 guesses, however large the points are.' },
    { q: 'What changes if the lower of two middle values counts?', a: 'Then a card shows x or more only if more than half of its values do, so the sum has to be above 0. In the walk you count the earlier points that are strictly lower. For the cards themselves the needed number changes as well when their count is even.' },
    { q: 'Where does the Fenwick tree come in?', a: 'Counting earlier points that are not higher is the same task as counting inversions, and for any list of heights a Fenwick tree does it in O(log n) per point. Here neighbouring heights differ by exactly one, so a single number that is kept up to date is enough.' },
    { q: 'Can I get another rank than the middle?', a: 'Yes. Put another number in place of `need`. With the number of cards you get the smallest card, with 1 the largest, and with a tenth of all cards the value that only the best tenth reaches.' },
  ],
  related: ['longest-stretch-with-as-many-zeros-as-ones', 'count-the-inversions', 'sum-of-the-k-smallest-stretch-sums', 'middle-value-of-a-stream'],
}
